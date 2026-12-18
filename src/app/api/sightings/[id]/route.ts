import type { NextRequest } from "next/server";
import { currentAccount, handle, HttpError, json, readJson, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { sightingFor, viewOf } from "@/lib/server/sightings";
import { blur } from "@/lib/sightingRules";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await currentAccount(req);
  const r = await sightingFor(id, me);
  if (!r || (r.status !== "Approved" && r.owner_id !== me?.id && !me?.isAdmin)) throw new HttpError(404, "This sighting doesn't exist or isn't public.");
  return json({ sighting: viewOf(r, me) });
});

/** The person who shared it can switch the public pin to an approximate area at any time. */
export const PATCH = handle(async (req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  const body = await readJson(req);
  if (body.approximate !== true) throw new HttpError(400, "Only hiding the exact location can be changed.");
  const r = await sightingFor(id, me);
  if (!r || r.owner_id !== me.id) throw new HttpError(404, "Not found.");
  const [lat, lon] = blur([Number(r.lat), Number(r.lon)]);
  await q(`update hayya_sightings set precision = 'approximate', public_lat = $2, public_lon = $3, updated_at = now() where id = $1`, [id, lat, lon]);
  return json({ sighting: viewOf((await sightingFor(id, me))!, me) });
});

/** Remove your own sighting, with its location. */
export const DELETE = handle(async (req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  const rows = await q(`delete from hayya_sightings where id = $1 and owner_id = $2 returning image`, [id, me.id]);
  if (!rows.length) throw new HttpError(404, "Not found.");
  const img = rows[0].image as string;
  if (img.startsWith("/api/files/")) await q(`delete from hayya_files where id = $1 and owner_id = $2`, [img.split("/").pop(), me.id]);
  return json({ ok: true });
});
