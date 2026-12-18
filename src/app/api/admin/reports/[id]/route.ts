import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { audit } from "@/lib/server/notify";

/** Settle a report: { outcome: "resolved" | "dismissed", note }. */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const b = await readJson(req);
  const outcome = b.outcome === "dismissed" ? "dismissed" : "resolved";
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 300) : "";
  if (note.length < 3) throw new HttpError(400, "Write a short note about what you did.");
  const r = await q(`update hayya_reports set status = $2, resolution = $3, resolved_by = $4, resolved_at = now() where id = $1 and status = 'open' returning target_type, target_id`, [id, outcome, note, admin.name]);
  if (!r.length) throw new HttpError(404, "That report is already settled.");
  await audit(admin, `report.${outcome}`, String(r[0].target_type), String(r[0].target_id), note, {});
  return json({ ok: true });
});
