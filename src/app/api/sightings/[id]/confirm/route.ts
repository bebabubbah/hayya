import type { NextRequest } from "next/server";
import { handle, HttpError, json, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { sightingFor, viewOf } from "@/lib/server/sightings";

/** "I saw this too": once per account, not on your own sighting. */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  const r = await sightingFor(id, me);
  if (!r || r.status !== "Approved") throw new HttpError(404, "Not found.");
  if (r.owner_id === me.id) throw new HttpError(400, "You can't confirm your own sighting.");
  await q(`insert into hayya_sighting_confirms (sighting_id, account_id) values ($1, $2) on conflict do nothing`, [id, me.id]);
  return json({ sighting: viewOf((await sightingFor(id, me))!, me) });
});
