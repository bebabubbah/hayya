import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { addHistory, audit, notify } from "@/lib/server/notify";

const NEXT: Record<string, { from: string[]; to: string; note: boolean }> = {
  approve: { from: ["Pending review", "Rejected"], to: "Approved", note: false },
  reject: { from: ["Pending review"], to: "Rejected", note: true },
  remove: { from: ["Approved"], to: "Removed", note: true },
};

/** Publish, decline or take down a shared sighting. Declining or removing needs a reason the person sees. */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const body = await readJson(req);
  const rule = NEXT[body.action as string];
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
  if (!rule) throw new HttpError(400, "Unknown action.");
  if (rule.note && note.length < 3) throw new HttpError(400, "Say why it wasn't published.");
  const rows = await q(`update hayya_sightings set status = $2, review_note = $3, updated_at = now() where id = $1 and status = any($4::text[]) returning owner_id, title`, [id, rule.to, note || null, rule.from]);
  if (!rows.length) throw new HttpError(409, "This sighting has changed or doesn't exist. Reload and try again.");
  const title = rows[0].title as string;
  await addHistory("sighting", id, rule.to, note || null, "Moderator");
  await audit(admin, `sighting.${body.action}`, "sighting", id, note || null, { title });
  await notify(rows[0].owner_id as string, {
    role: "resident",
    category: "my_submissions",
    title: rule.to === "Approved" ? "Your sighting is on the map" : rule.to === "Removed" ? "Your sighting was taken down" : "Your sighting wasn't published",
    body: rule.to === "Approved" ? `“${title}” is now public.` : note,
    href: `/sightings/${id}`,
  });
  if (rule.to === "Approved") {
    // people who asked to hear about new sightings (off by default); capped
    const fans = await q<{ account_id: string }>(`select account_id from hayya_notification_prefs where role = 'resident' and (prefs->>'sightings_new') = 'true' and account_id <> $1 limit 500`, [rows[0].owner_id]);
    for (const f of fans) await notify(f.account_id, { role: "resident", category: "sightings_new", title: "New sighting on the map", body: title, href: `/sightings/${id}` });
  }
  return json({ ok: true, status: rule.to });
});
