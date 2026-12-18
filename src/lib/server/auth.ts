import "server-only";
import { createHash, createHmac, randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { NextResponse, type NextRequest } from "next/server";
import { DbUnavailable, one } from "./db";
import { unstable_rethrow } from "next/navigation";

// Accounts on the server. Passwords are hashed with scrypt and a per-account salt. A session is a signed,
// http-only cookie holding the account id and an expiry; nothing else is trusted from the browser.
// Administrators are the accounts whose email is listed in HAYYA_ADMIN_EMAILS (comma-separated).

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export type AccountKind = "resident" | "business" | "organiser";
export const ACCOUNT_KINDS: AccountKind[] = ["resident", "business", "organiser"];

export interface Account {
  id: string;
  email: string;
  kind: AccountKind;
  name: string;
  emirate: string | null;
  area: string | null;
  created_at: string;
}

export interface Me extends Account {
  isAdmin: boolean;
  /** Status of their organiser application, if they made one. Only "approved" grants organiser rights. */
  organiserStatus: string | null;
  isOrganiser: boolean;
}

const COOKIE = "hayya_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  // Without a dedicated secret, derive one from the database URL (itself a server-only secret).
  if (process.env.DATABASE_URL) return createHash("sha256").update(`hayya-session:${process.env.DATABASE_URL}`).digest("hex");
  return "hayya-dev-only-session-secret";
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function sessionToken(accountId: string, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ a: accountId, e: Math.floor(now / 1000) + MAX_AGE })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readToken(token: string | undefined, now = Date.now()): string | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const want = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const { a, e } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { a: string; e: number };
    if (typeof a !== "string" || typeof e !== "number" || e * 1000 < now) return null;
    return a;
  } catch {
    return null;
  }
}

export function setSession(res: NextResponse, accountId: string) {
  res.cookies.set(COOKIE, sessionToken(accountId), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE });
}

export function clearSession(res: NextResponse) {
  res.cookies.set(COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
}

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 32);
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(pw: string, stored: string) {
  const [alg, salt, key] = stored.split("$");
  if (alg !== "scrypt" || !salt || !key) return false;
  const want = Buffer.from(key, "base64url");
  const got = await scrypt(pw, Buffer.from(salt, "base64url"), want.length);
  return timingSafeEqual(want, got);
}

export const newAccountId = () => `u-${randomUUID()}`;
/** Random ids for platform records: a prefix and 64 random bits. */
export const newRecordId = (prefix: string) => `${prefix}-${randomBytes(8).toString("hex")}`;

const adminEmails = () =>
  (process.env.HAYYA_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

export const isAdminEmail = (email: string) => adminEmails().includes(email.toLowerCase());

const COLS = "id, email, kind, name, emirate, area, created_at";

/** The signed-in account for this request, or null. */
export async function currentAccount(req: NextRequest): Promise<Me | null> {
  const id = readToken(req.cookies.get(COOKIE)?.value);
  if (!id) return null;
  const a = await one<Account & { org_status: string | null }>(
    `select ${COLS.split(", ").map((c) => `a.${c}`).join(", ")}, o.status as org_status from hayya_accounts a left join hayya_organiser_apps o on o.account_id = a.id where a.id = $1`,
    [id],
  );
  if (!a) return null;
  const { org_status, ...rest } = a;
  return { ...rest, isAdmin: isAdminEmail(a.email), organiserStatus: org_status, isOrganiser: org_status === "approved" };
}

export async function accountByEmail(email: string) {
  return one<Account & { pass_hash: string }>(`select ${COLS}, pass_hash from hayya_accounts where email = $1`, [email.trim().toLowerCase()]);
}

export const publicMe = (a: Me) => ({
  id: a.id,
  email: a.email,
  kind: a.kind,
  name: a.name,
  emirate: a.emirate,
  area: a.area,
  isAdmin: a.isAdmin,
  organiserStatus: a.organiserStatus,
  isOrganiser: a.isOrganiser,
  joined: new Date(a.created_at).toISOString().slice(0, 10),
});

// ── Responses and guards ───────────────────────────────

export const noStore = { "Cache-Control": "no-store" };
export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: noStore });
export const fail = (error: string, status: number, extra?: Record<string, unknown>) => json({ error, ...extra }, status);

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export async function requireAccount(req: NextRequest): Promise<Me> {
  const me = await currentAccount(req);
  if (!me) throw new HttpError(401, "Sign in first.");
  return me;
}

export async function requireAdmin(req: NextRequest): Promise<Me> {
  const me = await requireAccount(req);
  if (!me.isAdmin) throw new HttpError(403, "Only Hayya administrators can do this.");
  return me;
}

/** Approved organisers only (granted by a moderator, never by the person themselves). */
export async function requireOrganiser(req: NextRequest): Promise<Me> {
  const me = await requireAccount(req);
  if (!me.isOrganiser) throw new HttpError(403, "Only approved organisers can do this.");
  return me;
}

/** Wraps a handler: turns thrown HttpErrors and a missing database into proper JSON responses. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      // Let Next.js's own signals through (e.g. "this route reads cookies, so don't prerender it").
      unstable_rethrow(e);
      if (e instanceof HttpError) return fail(e.message, e.status, e.extra);
      if (e instanceof DbUnavailable) return fail("Accounts are not available right now (no database configured).", 503);
      console.error(e);
      return fail("Something went wrong on our side. Please try again.", 500);
    }
  };
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    if (b && typeof b === "object" && !Array.isArray(b)) return b as Record<string, unknown>;
  } catch {}
  throw new HttpError(400, "Send a JSON object.");
}

// A small per-instance rate limit for sign-in, sign-up and uploads.
const hits = new Map<string, number[]>();
export function rateLimit(req: Request, bucket: string, max: number, windowMs = 60_000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 10_000) hits.clear();
  if (list.length > max) throw new HttpError(429, "Too many attempts. Wait a minute and try again.");
}
