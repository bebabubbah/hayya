import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAccount } from "@/lib/server/auth";
import { rolesOf } from "@/lib/server/notify";
import { q } from "@/lib/server/db";
import { NOTIFICATION_CATEGORIES, prefsFor, type PlatformRole } from "@/lib/roles";

export const GET = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const roles = rolesOf(me);
  const rows = await q<{ role: string; prefs: unknown }>(`select role, prefs from hayya_notification_prefs where account_id = $1`, [me.id]);
  const stored = Object.fromEntries(rows.map((r) => [r.role, typeof r.prefs === "string" ? JSON.parse(r.prefs) : r.prefs]));
  return json({ roles, prefs: Object.fromEntries(roles.map((r) => [r, prefsFor(r, stored[r])])), categories: Object.fromEntries(roles.map((r) => [r, NOTIFICATION_CATEGORIES[r]])) });
});

/** Save one role's switches. Settings for the person's other roles are left as they were. */
export const PUT = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const b = await readJson(req);
  const role = b.role as PlatformRole;
  if (!rolesOf(me).includes(role)) throw new HttpError(403, "That isn't one of your roles.");
  const prefs = prefsFor(role, b.prefs);
  await q(
    `insert into hayya_notification_prefs (account_id, role, prefs) values ($1, $2, $3::jsonb)
     on conflict (account_id, role) do update set prefs = $3::jsonb, updated_at = now()`,
    [me.id, role, JSON.stringify(prefs)],
  );
  return json({ role, prefs });
});
