import type { NextRequest } from "next/server";
import { currentAccount, handle, HttpError, json } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { parseApp, publicOrganiser } from "@/lib/server/organisers";

/** An approved organiser's public profile, with follow counts and what the viewer can do. */
export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const r = await one(`select * from hayya_organiser_apps where account_id = $1 and status = 'approved'`, [id]);
  if (!r) throw new HttpError(404, "This organiser doesn't exist.");
  const me = await currentAccount(req);
  const [followers, following, mine] = await Promise.all([
    q(`select count(*) as n from hayya_follows where target_id = $1`, [id]),
    q(`select count(*) as n from hayya_follows where follower_id = $1`, [id]),
    me ? q(`select 1 from hayya_follows where follower_id = $1 and target_id = $2`, [me.id, id]) : Promise.resolve([]),
  ]);
  return json({
    organiser: publicOrganiser(id, parseApp(r).data, r.decided_at as string),
    followers: Number(followers[0].n),
    following: Number(following[0].n),
    isFollowing: mine.length > 0,
    isMe: me?.id === id,
    // organisers can follow and message other organisers
    canConnect: !!me?.isOrganiser && me.id !== id,
  });
});
