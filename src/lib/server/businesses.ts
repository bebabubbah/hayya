import "server-only";
import { HttpError, newRecordId, type Me } from "./auth";
import { one, q } from "./db";
import {
  normaliseProduct,
  normaliseProfile,
  normaliseVerification,
  type BusinessProfile,
  type BusinessStatus,
  type ProductInput,
  type Verification,
} from "@/lib/business";

export interface HistoryEntry {
  at: string;
  by: "business" | "admin";
  status: BusinessStatus;
  note?: string;
}

export interface BusinessRow {
  id: string;
  owner_id: string;
  status: BusinessStatus;
  profile: BusinessProfile;
  verification: Verification;
  history: HistoryEntry[];
  submitted_at: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  business_id: string;
  data: ProductInput;
  created_at: string;
  updated_at: string;
}

const parse = <T>(v: unknown): T => (typeof v === "string" ? (JSON.parse(v) as T) : (v as T));

function toBusiness(r: Record<string, unknown> | null): BusinessRow | null {
  if (!r) return null;
  return {
    ...(r as unknown as BusinessRow),
    profile: normaliseProfile(parse(r.profile)),
    verification: normaliseVerification(parse(r.verification)),
    history: parse<HistoryEntry[]>(r.history) ?? [],
    submitted_at: r.submitted_at ? new Date(r.submitted_at as string).toISOString() : null,
    approved_at: r.approved_at ? new Date(r.approved_at as string).toISOString() : null,
    created_at: new Date(r.created_at as string).toISOString(),
    updated_at: new Date(r.updated_at as string).toISOString(),
  };
}

const toProduct = (r: Record<string, unknown>): ProductRow => ({
  id: r.id as string,
  business_id: r.business_id as string,
  data: normaliseProduct(parse(r.data)),
  created_at: new Date(r.created_at as string).toISOString(),
  updated_at: new Date(r.updated_at as string).toISOString(),
});

export async function businessById(id: string) {
  return toBusiness(await one(`select * from hayya_businesses where id = $1`, [id]));
}

export async function businessOf(ownerId: string) {
  return toBusiness(await one(`select * from hayya_businesses where owner_id = $1`, [ownerId]));
}

/** The signed-in business's own application. Only business accounts have one. */
export async function requireMyBusiness(me: Me): Promise<BusinessRow> {
  if (me.kind !== "business") throw new HttpError(403, "Only business accounts have a business profile.");
  let b = await businessOf(me.id);
  if (!b) {
    // an older business account without a draft: make one
    await q(`insert into hayya_businesses (id, owner_id) values ($1, $2) on conflict (owner_id) do nothing`, [newRecordId("biz"), me.id]);
    b = await businessOf(me.id);
  }
  return b!;
}

export async function productsOf(businessId: string): Promise<ProductRow[]> {
  return (await q(`select * from hayya_products where business_id = $1 order by created_at asc`, [businessId])).map(toProduct);
}

export async function productsOfMany(ids: string[]): Promise<ProductRow[]> {
  if (!ids.length) return [];
  return (await q(`select * from hayya_products where business_id = any($1) order by created_at asc`, [ids])).map(toProduct);
}

/** Every uploaded file a record points at must belong to its author; licences must be private uploads. */
export async function assertOwnFiles(ownerId: string, urls: { url: string; licence?: boolean }[]) {
  const list = urls.filter((u) => u.url);
  if (!list.length) return;
  const ids = list.map((u) => u.url.split("/").pop()!);
  const rows = await q<{ id: string; purpose: string }>(`select id, purpose from hayya_files where owner_id = $1 and id = any($2)`, [ownerId, ids]);
  const found = new Map(rows.map((r) => [r.id, r.purpose]));
  for (const u of list) {
    const purpose = found.get(u.url.split("/").pop()!);
    if (!purpose) throw new HttpError(400, "One of the files isn't yours or no longer exists. Upload it again.");
    if (!!u.licence !== (purpose === "licence")) throw new HttpError(400, "That file can't be used here.");
  }
}

export async function addInbox(accountId: string, title: string, body: string, href: string) {
  await q(`insert into hayya_inbox (id, account_id, title, body, href) values ($1, $2, $3, $4, $5)`, [newRecordId("n"), accountId, title, body, href]);
}

// ── What each viewer may see ─────────────────────────────────

export interface PublicProduct extends ProductInput {
  id: string;
  businessId: string;
}

export const publicProduct = (p: ProductRow): PublicProduct => ({ ...p.data, id: p.id, businessId: p.business_id });

/** Never includes verification details. Contact details only when the business chose to show them. */
export function publicBusiness(b: BusinessRow) {
  const { email, phone, showContact, ...rest } = b.profile;
  return {
    id: b.id,
    status: b.status,
    approvedAt: b.approved_at,
    profile: { ...rest, email: showContact ? email : "", phone: showContact ? phone : "", showContact },
  };
}

/** The owner's view: everything, including their own verification details and the review history. */
export function ownerBusiness(b: BusinessRow) {
  return { id: b.id, status: b.status, profile: b.profile, verification: b.verification, history: b.history.map(({ at, by, status, note }) => ({ at, by, status, note })), submittedAt: b.submitted_at, approvedAt: b.approved_at, updatedAt: b.updated_at };
}
