import type { NextRequest } from "next/server";
import { handle, json, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { ideaForModerator } from "@/lib/server/ideas";
import { historyOf } from "@/lib/server/notify";
import { SIGHTING_SELECT, viewOf } from "@/lib/server/sightings";

/** The server-side community queue: shared sightings and event ideas, each with its history and open reports. */
export const GET = handle(async (req: NextRequest) => {
  const me = await requireAdmin(req);
  const sightings = await q(`${SIGHTING_SELECT} where s.status in ('Pending review', 'Approved', 'Rejected', 'Removed') order by s.created_at desc limit 150`, [me.id]);
  const ideas = await q(
    `select i.*,
       (select count(*) from hayya_ideas x where x.author_id = i.author_id) as author_ideas,
       (select count(*) from hayya_ideas x where x.author_id = i.author_id and x.status in ('removed', 'rejected')) as author_removed,
       (select count(*) from hayya_reports r where r.target_type = 'idea' and r.target_id = i.id and r.status = 'open') as open_reports
     from hayya_ideas i order by i.created_at desc limit 150`,
  );
  return json({
    sightings: await Promise.all(sightings.map(async (s) => ({ ...viewOf(s, me), history: await historyOf("sighting", s.id as string) }))),
    ideas: await Promise.all(ideas.map(async (r) => ({ ...ideaForModerator(r, Number(r.author_ideas), Number(r.author_removed)), openReports: Number(r.open_reports), history: await historyOf("idea", r.id as string) }))),
  });
});
