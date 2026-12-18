import type { NextRequest } from "next/server";
import { handle, json, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";

/** The audit log: every moderator action, including opening reported conversations. ?target= narrows to one record. */
export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  const target = req.nextUrl.searchParams.get("target");
  const rows = target
    ? await q(`select * from hayya_audit where target_id = $1 or details->>'conversation' = $1 order by created_at desc limit 200`, [target])
    : await q(`select * from hayya_audit order by created_at desc limit 300`);
  return json({
    entries: rows.map((r) => ({ id: r.id, actor: r.actor_name, action: r.action, targetType: r.target_type, targetId: r.target_id, reason: r.reason, details: typeof r.details === "string" ? JSON.parse(r.details as string) : r.details, at: new Date(r.created_at as string).toISOString() })),
  });
});
