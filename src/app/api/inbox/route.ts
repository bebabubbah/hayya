import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";

const ROLES = ["resident", "organiser", "business", "moderator"];

/** Notifications for the signed-in account. ?role= keeps only that role's (older items without a role are always shown). */
export const GET = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const role = req.nextUrl.searchParams.get("role");
  const rows = ROLES.includes(role ?? "")
    ? await q(`select id, title, body, href, read, category, role, created_at from hayya_inbox where account_id = $1 and (role = $2 or role is null) order by created_at desc limit 100`, [me.id, role])
    : await q(`select id, title, body, href, read, category, role, created_at from hayya_inbox where account_id = $1 order by created_at desc limit 100`, [me.id]);
  return json({ items: rows.map((r) => ({ ...r, created_at: new Date(r.created_at as string).toISOString() })) });
});

/** Mark read: { id } for one, { role } for all of one role's, or nothing for all. */
export const POST = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const b = await req.json().catch(() => ({}));
  if (typeof b?.id === "string") await q(`update hayya_inbox set read = true where account_id = $1 and id = $2`, [me.id, b.id]);
  else if (ROLES.includes(b?.role)) await q(`update hayya_inbox set read = true where account_id = $1 and read = false and (role = $2 or role is null)`, [me.id, b.role]);
  else await q(`update hayya_inbox set read = true where account_id = $1 and read = false`, [me.id]);
  return json({ ok: true });
});

/** Dismiss: { id } removes one; { clear: "read" } removes everything already read. */
export const DELETE = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const b = await readJson(req);
  if (typeof b.id === "string") await q(`delete from hayya_inbox where account_id = $1 and id = $2`, [me.id, b.id]);
  else if (b.clear === "read") await q(`delete from hayya_inbox where account_id = $1 and read = true`, [me.id]);
  else throw new HttpError(400, "Say which notification to dismiss.");
  return json({ ok: true });
});
