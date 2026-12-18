import type { NextRequest } from "next/server";
import { handle, json, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";

export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  await q(`update hayya_conv_members set last_read_at = now() where conv_id = $1 and account_id = $2`, [id, me.id]);
  return json({ ok: true });
});
