import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAccount, requireOrganiser } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { parseApp } from "@/lib/server/organisers";
import { notify } from "@/lib/server/notify";

/** ?list=following|followers — the signed-in person's lists (public names only). */
export const GET = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const list = req.nextUrl.searchParams.get("list") === "followers" ? "followers" : "following";
  const rows =
    list === "following"
      ? await q(`select o.* from hayya_follows f join hayya_organiser_apps o on o.account_id = f.target_id and o.status = 'approved' where f.follower_id = $1 order by f.created_at desc`, [me.id])
      : await q(`select o.* from hayya_follows f join hayya_organiser_apps o on o.account_id = f.follower_id and o.status = 'approved' where f.target_id = $1 order by f.created_at desc`, [me.id]);
  return json({ list, people: rows.map((r) => ({ id: r.account_id as string, name: parseApp(r).data.publicName, area: parseApp(r).data.area, emirate: parseApp(r).data.emirate })) });
});

/** { targetId, follow: boolean } — approved organisers follow other approved organisers. */
export const POST = handle(async (req: NextRequest) => {
  const me = await requireOrganiser(req);
  const b = await readJson(req);
  const target = String(b.targetId ?? "");
  if (target === me.id) throw new HttpError(400, "You can't follow yourself.");
  const t = await one(`select data from hayya_organiser_apps where account_id = $1 and status = 'approved'`, [target]);
  if (!t) throw new HttpError(404, "This organiser doesn't exist.");
  if (b.follow === false) {
    await q(`delete from hayya_follows where follower_id = $1 and target_id = $2`, [me.id, target]);
  } else {
    const ins = await q(`insert into hayya_follows (follower_id, target_id) values ($1, $2) on conflict do nothing returning target_id`, [me.id, target]);
    // only a new follow is news (no repeat notices for follow/unfollow/follow)
    if (ins.length) {
      const mine = await one(`select data from hayya_organiser_apps where account_id = $1`, [me.id]);
      const name = mine ? parseApp(mine).data.publicName : me.name;
      await notify(target, { role: "organiser", category: "followers", title: `${name} started following you`, href: `/organisers/${me.id}` });
    }
  }
  const n = await q(`select count(*) as n from hayya_follows where target_id = $1`, [target]);
  return json({ following: b.follow !== false, followers: Number(n[0].n) });
});
