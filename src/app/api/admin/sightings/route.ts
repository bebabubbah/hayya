import type { NextRequest } from "next/server";
import { handle, json, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { SIGHTING_SELECT, viewOf } from "@/lib/server/sightings";

export const GET = handle(async (req: NextRequest) => {
  const me = await requireAdmin(req);
  const rows = await q(`${SIGHTING_SELECT} order by (s.status = 'Pending review') desc, s.created_at desc limit 200`, [me.id]);
  return json({ sightings: rows.map((r) => viewOf(r, me)) });
});
