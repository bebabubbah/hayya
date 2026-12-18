import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAdmin } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { appById } from "@/lib/server/organisers";
import { audit, notify } from "@/lib/server/notify";
import { organiserProblems, REVIEW_LABEL, reviewTransition, type ReviewAction } from "@/lib/roles";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (req: NextRequest, ctx: Ctx) => {
  await requireAdmin(req);
  const { id } = await ctx.params;
  const a = await appById(id);
  if (!a || a.status === "draft") throw new HttpError(404, "Not found.");
  const account = await one<{ name: string; email: string; kind: string; created_at: string }>(`select name, email, kind, created_at from hayya_accounts where id = $1`, [a.account_id]);
  return json({ application: { ...a, accountId: a.account_id }, account, problems: organiserProblems(a.data) });
});

/** start_review, approve, request_changes or reject. Approving is what grants organiser rights. */
export const POST = handle(async (req: NextRequest, ctx: Ctx) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const a = await appById(id);
  if (!a) throw new HttpError(404, "Not found.");
  const body = await readJson(req);
  const action = body.action as ReviewAction;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "";
  const t = reviewTransition(a.status, action, note);
  if (!t.ok) throw new HttpError(409, t.error);
  if (a.account_id === admin.id && t.to === "approved") throw new HttpError(403, "Another moderator must approve your own application.");
  const entry = { at: new Date().toISOString(), by: "moderator", status: t.to, note: note || undefined };
  const rows = await q(
    `update hayya_organiser_apps set status = $3, review_note = $4, updated_at = now(), history = history || $5::jsonb,
       decided_at = case when $3 in ('approved', 'rejected', 'changes_requested') then now() else decided_at end
     where id = $1 and status = $2 returning id`,
    [a.id, a.status, t.to, note || null, JSON.stringify([entry])],
  );
  if (!rows.length) throw new HttpError(409, "Someone else changed this application. Reload and try again.");
  const title = t.to === "approved" ? "You're now an approved organiser" : t.to === "under_review" ? "A moderator is reviewing your organiser application" : t.to === "changes_requested" ? "Changes requested on your organiser application" : "Your organiser application was not approved";
  const body2 = t.to === "approved" ? "Open Organise to create your first event and see ideas from the community." : t.to === "under_review" ? "You'll hear back here." : t.to === "changes_requested" ? `What to change: ${note}` : `Reason: ${note}`;
  await notify(a.account_id, { role: "resident", category: "organiser_application", title, body: body2, href: t.to === "approved" ? "/organise" : "/profile/organiser" });
  await audit(admin, `organiser.${action}`, "organiser_application", a.id, note || null, { name: a.data.publicName, to: t.to, label: REVIEW_LABEL[t.to] });
  return json({ ok: true, status: t.to });
});
