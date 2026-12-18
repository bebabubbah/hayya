import type { NextRequest } from "next/server";
import { handle, HttpError, json, requireAccount } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { ideaForAuthor, ideaForOrganiser } from "@/lib/server/ideas";

/** One idea: the author sees their own (with status); approved organisers see published ones, without the author. */
export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  const r = await one(`select * from hayya_ideas where id = $1`, [id]);
  if (!r) throw new HttpError(404, "This idea doesn't exist.");
  if (r.author_id === me.id) return json({ idea: ideaForAuthor(r), mine: true });
  if (!(me.isOrganiser || me.isAdmin) || r.status !== "approved") throw new HttpError(404, "This idea doesn't exist.");
  const mark = await one<{ saved: boolean; considering: boolean }>(`select saved, considering from hayya_idea_marks where idea_id = $1 and organiser_id = $2`, [id, me.id]);
  const n = await q(`select count(*) as n from hayya_idea_marks where idea_id = $1 and considering`, [id]);
  return json({ idea: ideaForOrganiser(r, mark ?? undefined, Number(n[0].n)), mine: false });
});
