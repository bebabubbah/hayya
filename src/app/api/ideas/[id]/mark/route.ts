import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireOrganiser } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";

/** An organiser saves an idea or marks it as under consideration (others see only how many are considering it). */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireOrganiser(req);
  const idea = await one(`select id from hayya_ideas where id = $1 and status = 'approved'`, [id]);
  if (!idea) throw new HttpError(404, "This idea doesn't exist.");
  const b = await readJson(req);
  const cur = (await one<{ saved: boolean; considering: boolean }>(`select saved, considering from hayya_idea_marks where idea_id = $1 and organiser_id = $2`, [id, me.id])) ?? { saved: false, considering: false };
  const saved = typeof b.saved === "boolean" ? b.saved : cur.saved;
  const considering = typeof b.considering === "boolean" ? b.considering : cur.considering;
  await q(
    `insert into hayya_idea_marks (idea_id, organiser_id, saved, considering) values ($1, $2, $3, $4)
     on conflict (idea_id, organiser_id) do update set saved = $3, considering = $4, updated_at = now()`,
    [id, me.id, saved, considering],
  );
  const n = await q(`select count(*) as n from hayya_idea_marks where idea_id = $1 and considering`, [id]);
  return json({ saved, considering, consideringCount: Number(n[0].n) });
});
