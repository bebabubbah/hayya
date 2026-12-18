import type { NextRequest } from "next/server";
import { handle, json } from "@/lib/server/auth";
import { dbReady, q } from "@/lib/server/db";
import { parseApp, publicOrganiser } from "@/lib/server/organisers";

/** Approved organisers, public information only. */
export const GET = handle(async (req: NextRequest) => {
  if (!dbReady()) return json({ organisers: [] });
  void req;
  const rows = await q(
    `select o.*, (select count(*) from hayya_follows f where f.target_id = o.account_id) as followers
     from hayya_organiser_apps o where o.status = 'approved' order by o.decided_at desc nulls last limit 300`,
  );
  return json({ organisers: rows.map((r) => ({ ...publicOrganiser(r.account_id as string, parseApp(r).data, r.decided_at as string), followers: Number(r.followers) })) });
});
