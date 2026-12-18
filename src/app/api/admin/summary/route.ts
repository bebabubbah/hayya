import type { NextRequest } from "next/server";
import { handle, json, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { dubaiToday } from "@/lib/server/quests";

/** What needs a moderator right now. Counts of real records only. */
export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  const today = dubaiToday();
  const [r] = await q(
    `select
       (select count(*) from hayya_businesses where status = 'submitted') as businesses_new,
       (select count(*) from hayya_businesses where status = 'under_review') as businesses_reviewing,
       (select count(*) from hayya_organiser_apps where status = 'submitted') as organisers_new,
       (select count(*) from hayya_organiser_apps where status = 'under_review') as organisers_reviewing,
       (select count(*) from hayya_sightings where status = 'Pending review') as sightings,
       (select count(*) from hayya_ideas where status = 'pending') as ideas,
       (select count(*) from hayya_reports where status = 'open' and conv_id is not null) as chat_reports,
       (select count(*) from hayya_reports where status = 'open' and conv_id is null) as other_reports,
       (select count(*) from hayya_quests where status = 'published' and data->>'startsOn' <= $1 and data->>'endsOn' >= $1) as quests_live`,
    [today],
  );
  const counts = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Number(v)]));
  const recent = await q(`select id, actor_name, action, target_type, target_id, reason, details, created_at from hayya_audit where action <> 'chat.view' order by created_at desc limit 8`);
  return json({ counts, recent: recent.map(auditRow) });
});

function auditRow(r: Record<string, unknown>) {
  return { id: r.id, actor: r.actor_name, action: r.action, targetType: r.target_type, targetId: r.target_id, reason: r.reason, details: typeof r.details === "string" ? JSON.parse(r.details) : r.details, at: new Date(r.created_at as string).toISOString() };
}
