import "server-only";
import { one } from "./db";
import { normaliseOrganiserApplication, type OrganiserApplication, type ReviewStatus } from "@/lib/roles";

export interface OrganiserAppRow {
  id: string;
  account_id: string;
  status: ReviewStatus;
  data: OrganiserApplication;
  history: { at: string; by: "applicant" | "moderator"; status: ReviewStatus; note?: string }[];
  review_note: string | null;
  submitted_at: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}

export function parseApp(r: Record<string, unknown>): OrganiserAppRow {
  const j = (v: unknown) => (typeof v === "string" ? JSON.parse(v) : v);
  return { ...(r as unknown as OrganiserAppRow), data: normaliseOrganiserApplication(j(r.data)), history: (j(r.history) as OrganiserAppRow["history"]) ?? [] };
}

export async function appOf(accountId: string) {
  const r = await one(`select * from hayya_organiser_apps where account_id = $1`, [accountId]);
  return r ? parseApp(r) : null;
}

export async function appById(id: string) {
  const r = await one(`select * from hayya_organiser_apps where id = $1`, [id]);
  return r ? parseApp(r) : null;
}

const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);

/** What the applicant sees about their own application. */
export const applicantView = (a: OrganiserAppRow) => ({
  id: a.id,
  status: a.status,
  data: a.data,
  reviewNote: a.review_note,
  history: a.history,
  submittedAt: iso(a.submitted_at),
  updatedAt: iso(a.updated_at),
});

/** The public face of an approved organiser: no contact details, no application answers except the introduction. */
export const publicOrganiser = (accountId: string, a: OrganiserApplication, since: string | null) => ({
  id: accountId,
  name: a.publicName,
  emirate: a.emirate,
  area: a.area,
  intro: a.intro,
  eventTypes: a.eventTypes,
  since: iso(since),
});
