import "server-only";
import { q } from "./db";
import { newRecordId, type Me } from "./auth";
import { prefsFor, type PlatformRole } from "@/lib/roles";

// One way to tell someone something. Each notification belongs to a role and a category, and is only stored
// when the person has that category switched on. Nothing is sent for things that didn't happen.

const adminEmails = () =>
  (process.env.HAYYA_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

async function wants(accountId: string, role: PlatformRole, category: string) {
  const rows = await q<{ prefs: unknown }>(`select prefs from hayya_notification_prefs where account_id = $1 and role = $2`, [accountId, role]);
  return prefsFor(role, rows[0]?.prefs)[category] !== false;
}

export interface Notice {
  role: PlatformRole;
  category: string;
  title: string;
  body?: string;
  href: string;
}

/** Notify one account, if they want this category. Returns whether it was stored. */
export async function notify(accountId: string, n: Notice) {
  if (!(await wants(accountId, n.role, n.category))) return false;
  await q(`insert into hayya_inbox (id, account_id, title, body, href, category, role) values ($1, $2, $3, $4, $5, $6, $7)`, [newRecordId("n"), accountId, n.title, n.body ?? "", n.href, n.category, n.role]);
  return true;
}

/** Notify every moderator account (emails in HAYYA_ADMIN_EMAILS that have signed up), except the one acting. */
export async function notifyModerators(n: Omit<Notice, "role">, except?: string) {
  const emails = adminEmails();
  if (!emails.length) return 0;
  const rows = await q<{ id: string }>(`select id from hayya_accounts where lower(email) = any($1::text[])`, [emails]);
  let sent = 0;
  for (const r of rows) if (r.id !== except && (await notify(r.id, { ...n, role: "moderator" }))) sent++;
  return sent;
}

/** Notify approved organisers (for community ideas). Capped so one action can't fan out without limit. */
export async function notifyOrganisers(n: Omit<Notice, "role">, except?: string) {
  const rows = await q<{ account_id: string }>(`select account_id from hayya_organiser_apps where status = 'approved' limit 500`);
  for (const r of rows) if (r.account_id !== except) await notify(r.account_id, { ...n, role: "organiser" });
}

/** The role a notification about an account's own activity belongs to. */
export const roleOf = (me: Pick<Me, "kind" | "isOrganiser">): PlatformRole => (me.kind === "business" ? "business" : me.isOrganiser ? "organiser" : "resident");

// ── Audit and moderation history ─────────────────────────

/** Record a moderator action: who, what, on which record, when and why. */
export async function audit(actor: Pick<Me, "id" | "name">, action: string, targetType: string, targetId: string, reason?: string | null, details: Record<string, unknown> = {}) {
  await q(`insert into hayya_audit (id, actor_id, actor_name, action, target_type, target_id, reason, details) values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`, [
    newRecordId("au"),
    actor.id,
    actor.name,
    action,
    targetType,
    targetId,
    reason || null,
    JSON.stringify(details),
  ]);
}

/** A status change on a community submission, shown as its history. */
export async function addHistory(targetType: string, targetId: string, status: string, note: string | null, actorName: string) {
  await q(`insert into hayya_moderation_history (id, target_type, target_id, status, note, actor_name) values ($1, $2, $3, $4, $5, $6)`, [newRecordId("mh"), targetType, targetId, status, note, actorName]);
}

export async function historyOf(targetType: string, targetId: string) {
  const rows = await q(`select status, note, actor_name, created_at from hayya_moderation_history where target_type = $1 and target_id = $2 order by created_at`, [targetType, targetId]);
  return rows.map((r) => ({ status: r.status as string, note: (r.note as string) ?? "", by: r.actor_name as string, at: new Date(r.created_at as string).toISOString() }));
}

/** The roles this account actually has, so only relevant settings and notifications are offered. */
export function rolesOf(me: Pick<Me, "kind" | "isOrganiser" | "isAdmin">): PlatformRole[] {
  const r: PlatformRole[] = [me.kind === "business" ? "business" : "resident"];
  if (me.isOrganiser) r.push("organiser");
  if (me.isAdmin) r.push("moderator");
  return r;
}
