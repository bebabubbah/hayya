import type { NextRequest } from "next/server";
import { handle, HttpError, json, newRecordId, rateLimit, readJson, requireAccount } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { notifyModerators } from "@/lib/server/notify";
import { REPORT_REASONS } from "@/lib/roles";

/** Report a person (from their profile). Ideas and chats have their own report buttons. */
export const POST = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  rateLimit(req, "report", 10);
  const b = await readJson(req);
  if (b.targetType !== "user") throw new HttpError(400, "Unknown report.");
  const target = await one<{ id: string; name: string }>(`select id, name from hayya_accounts where id = $1`, [b.targetId]);
  if (!target || target.id === me.id) throw new HttpError(404, "Not found.");
  const reason = REPORT_REASONS.includes(b.reason as string) ? (b.reason as string) : "";
  if (!reason) throw new HttpError(400, "Choose a reason.");
  const details = typeof b.details === "string" ? b.details.trim().slice(0, 300) : "";
  const dupe = await one(`select id from hayya_reports where reporter_id = $1 and target_type = 'user' and target_id = $2 and status = 'open'`, [me.id, target.id]);
  if (!dupe) {
    await q(`insert into hayya_reports (id, reporter_id, target_type, target_id, reason) values ($1, $2, 'user', $3, $4)`, [newRecordId("rp"), me.id, target.id, details ? `${reason}: ${details}` : reason]);
    await notifyModerators({ category: "reported_content", title: "A person was reported", body: `${target.name}: ${reason}`, href: "/admin/reports" }, me.id);
  }
  return json({ ok: true }, 201);
});
