import type { NextRequest } from "next/server";
import { addHistory, notifyModerators } from "@/lib/server/notify";
import { currentAccount, handle, HttpError, json, newRecordId, rateLimit, readJson, requireAccount } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { SIGHTING_SELECT, viewOf } from "@/lib/server/sightings";
import { checkSighting, placeSighting } from "@/lib/sightingRules";
import { autoCheck, hasPersonalInfo } from "@/lib/moderation";

/** Approved sightings for everyone, plus the signed-in person's own (any status). */
export const GET = handle(async (req: NextRequest) => {
  const me = await currentAccount(req);
  const rows = await q(`${SIGHTING_SELECT} where s.status = 'Approved' or s.owner_id = $1 order by s.created_at desc limit 500`, [me?.id ?? ""]);
  return json({ sightings: rows.map((r) => viewOf(r, me)) });
});

/** Share a sighting. The location is saved only now, with the submission; it goes to moderators first. */
export const POST = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  rateLimit(req, "sighting", 10);
  const c = checkSighting(await readJson(req));
  if (!c.ok) throw new HttpError(400, "Check the highlighted fields.", { errors: c.errors });
  const v = c.value;
  if (v.image.startsWith("/api/files/")) {
    const f = await one(`select id from hayya_files where id = $1 and owner_id = $2 and purpose = 'sighting'`, [v.image.split("/").pop(), me.id]);
    if (!f) throw new HttpError(400, "Upload the photo again.", { errors: { image: "Upload the photo again." } });
  }
  const text = `${v.title}\n${v.description}`;
  const flags = autoCheck({ title: v.title, description: v.description, hasPhoto: true, hasAudio: false });
  if (flags.some((f) => ["language", "harassment", "hate"].includes(f))) throw new HttpError(400, "Please keep it respectful.", { errors: { description: "Please keep it respectful." } });
  if (hasPersonalInfo(text)) throw new HttpError(400, "Leave phone numbers and emails out.", { errors: { description: "Leave phone numbers and emails out." } });
  const p = placeSighting(v);
  const id = newRecordId("sg");
  await q(
    `insert into hayya_sightings (id, owner_id, title, category, description, image, lat, lon, public_lat, public_lon, precision, emirate, area, flags)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14::jsonb)`,
    [id, me.id, v.title, v.category, v.description, v.image, p.exact[0], p.exact[1], p.shown[0], p.shown[1], p.precision, p.emirate, p.area, JSON.stringify(flags)],
  );
  await addHistory("sighting", id, "Pending review", null, me.name);
  await notifyModerators({ category: "sighting_submissions", title: "New sighting to review", body: `${v.title} · ${p.area}, ${p.emirate}`, href: `/admin/community?open=sighting:${id}` }, me.id);
  const row = (await q(`${SIGHTING_SELECT} where s.id = $2`, [me.id, id]))[0];
  return json({ sighting: viewOf(row, me) }, 201);
});
