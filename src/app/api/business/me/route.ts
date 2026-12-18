import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { assertOwnFiles, ownerBusiness, productsOf, publicProduct, requireMyBusiness } from "@/lib/server/businesses";
import { canEdit, checklist, normaliseProfile, normaliseVerification, submitBlockers } from "@/lib/business";

/** The signed-in business's application, products and checklist. */
export const GET = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const b = await requireMyBusiness(me);
  const products = await productsOf(b.id);
  const list = products.map((p) => p.data);
  return json({ business: ownerBusiness(b), products: products.map(publicProduct), checklist: checklist(b.profile, b.verification, list), blockers: submitBlockers(b.status, b.profile, b.verification, list) });
});

/** Save the draft (any part of it). Saving never submits. */
export const PUT = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const b = await requireMyBusiness(me);
  if (!canEdit(b.status)) throw new HttpError(409, "Your application is with the reviewers. You can edit it again once they reply.");
  const body = await readJson(req);
  let profile = body.profile !== undefined ? normaliseProfile({ ...b.profile, ...(body.profile as object) }) : b.profile;
  let verification = body.verification !== undefined ? normaliseVerification({ ...b.verification, ...(body.verification as object) }) : b.verification;
  if (b.status === "approved") {
    // the name and the licence were what Hayya approved: changing them needs a new review
    profile = { ...profile, name: b.profile.name };
    verification = b.verification;
  }
  await assertOwnFiles(me.id, [{ url: profile.logo }, { url: profile.cover }, { url: verification.licenceFile, licence: true }]);
  await q(`update hayya_businesses set profile = $2::jsonb, verification = $3::jsonb, updated_at = now() where id = $1`, [b.id, JSON.stringify(profile), JSON.stringify(verification)]);
  const products = (await productsOf(b.id)).map((p) => p.data);
  return json({ ok: true, checklist: checklist(profile, verification, products), blockers: submitBlockers(b.status, profile, verification, products) });
});
