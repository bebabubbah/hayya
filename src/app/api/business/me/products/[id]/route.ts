import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { assertOwnFiles, requireMyBusiness } from "@/lib/server/businesses";
import { normaliseProduct, productProblems } from "@/lib/business";

type Ctx = { params: Promise<{ id: string }> };

/** Edit one of your own products (the business id comes from the session, never from the request). */
export const PUT = handle(async (req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  const b = await requireMyBusiness(me);
  if (b.status === "submitted" || b.status === "under_review") throw new HttpError(409, "Your application is with the reviewers. You can edit products again once they reply.");
  const p = normaliseProduct(await readJson(req));
  const problems = productProblems(p);
  if (Object.keys(problems).length) throw new HttpError(400, "Check the highlighted fields.", { errors: problems });
  await assertOwnFiles(me.id, p.images.map((url) => ({ url })));
  const rows = await q(`update hayya_products set data = $3::jsonb, updated_at = now() where id = $1 and business_id = $2 returning id`, [id, b.id, JSON.stringify(p)]);
  if (!rows.length) throw new HttpError(404, "Product not found.");
  return json({ product: { ...p, id, businessId: b.id } });
});

export const DELETE = handle(async (req: NextRequest, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  const b = await requireMyBusiness(me);
  if (b.status === "submitted" || b.status === "under_review") throw new HttpError(409, "Your application is with the reviewers. You can remove products again once they reply.");
  const rows = await q(`delete from hayya_products where id = $1 and business_id = $2 returning id`, [id, b.id]);
  if (!rows.length) throw new HttpError(404, "Product not found.");
  return json({ ok: true });
});
