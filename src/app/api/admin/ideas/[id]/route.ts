import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { addHistory, audit, notify, notifyOrganisers } from "@/lib/server/notify";

const NEXT: Record<string, { from: string[]; to: string; note: boolean }> = {
  approve: { from: ["pending", "rejected"], to: "approved", note: false },
  reject: { from: ["pending"], to: "rejected", note: true },
  remove: { from: ["approved"], to: "removed", note: true },
};

/** Publish an idea to organisers, decline it, or take it down later. The author is told; organisers never learn who it was. */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const b = await readJson(req);
  const rule = NEXT[b.action as string];
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 500) : "";
  if (!rule) throw new HttpError(400, "Unknown action.");
  if (rule.note && note.length < 3) throw new HttpError(400, "Write a short reason the person will see.");
  const rows = await q(`update hayya_ideas set status = $2, review_note = $3, updated_at = now() where id = $1 and status = any($4::text[]) returning author_id, title`, [id, rule.to, note || null, rule.from]);
  if (!rows.length) throw new HttpError(409, "This idea has changed or doesn't exist. Reload and try again.");
  const title = rows[0].title as string;
  await addHistory("idea", id, rule.to, note || null, "Moderator");
  await audit(admin, `idea.${b.action}`, "idea", id, note || null, { title });
  // reports about it are settled by this decision
  await q(`update hayya_reports set status = 'resolved', resolution = $2, resolved_by = $3, resolved_at = now() where target_type = 'idea' and target_id = $1 and status = 'open'`, [id, `Idea ${rule.to}`, admin.name]);
  await notify(rows[0].author_id as string, {
    role: "resident",
    category: "my_submissions",
    title: rule.to === "approved" ? "Your idea is now visible to organisers" : rule.to === "removed" ? "Your idea was taken down" : "Your idea wasn't published",
    body: rule.to === "approved" ? `“${title}”. Organisers can see it but never who suggested it.` : note,
    href: "/ideas",
  });
  if (rule.to === "approved") await notifyOrganisers({ category: "ideas_new", title: "New idea from the community", body: title, href: `/organise/ideas/${id}` });
  return json({ ok: true, status: rule.to });
});
