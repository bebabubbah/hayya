import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { requireConv } from "@/lib/server/chat";

/** { blocked: boolean } — stop (or allow again) messages from the other person in a direct conversation. */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  const conv = await requireConv(id);
  if (conv.kind !== "direct") throw new HttpError(400, "Only direct conversations can be blocked. Report it instead.");
  const blocked = (await readJson(req)).blocked !== false;
  const rows = await q(`update hayya_conv_members set blocked = $3 where conv_id = $1 and account_id = $2 and removed_at is null returning conv_id`, [id, me.id, blocked]);
  if (!rows.length) throw new HttpError(404, "This conversation doesn't exist.");
  return json({ blocked });
});
