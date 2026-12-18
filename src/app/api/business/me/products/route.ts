import type { NextRequest } from "next/server";
import { handle, HttpError, json, newRecordId, readJson, requireAccount } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { assertOwnFiles, productsOf, publicProduct, requireMyBusiness } from "@/lib/server/businesses";
import { normaliseProduct, productProblems } from "@/lib/business";

const MAX_PRODUCTS = 60;

export const GET = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const b = await requireMyBusiness(me);
  return json({ products: (await productsOf(b.id)).map(publicProduct) });
});

/** Add a product. Only complete products are saved, so an empty placeholder can never count towards the four. */
export const POST = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const b = await requireMyBusiness(me);
  if (b.status === "submitted" || b.status === "under_review") throw new HttpError(409, "Your application is with the reviewers. You can add products again once they reply.");
  const p = normaliseProduct(await readJson(req));
  const problems = productProblems(p);
  if (Object.keys(problems).length) throw new HttpError(400, "Check the highlighted fields.", { errors: problems });
  await assertOwnFiles(me.id, p.images.map((url) => ({ url })));
  const n = await one<{ n: number }>(`select count(*)::int as n from hayya_products where business_id = $1`, [b.id]);
  if (Number(n?.n ?? 0) >= MAX_PRODUCTS) throw new HttpError(409, `A shop can list up to ${MAX_PRODUCTS} products.`);
  const id = newRecordId("p");
  await q(`insert into hayya_products (id, business_id, data) values ($1, $2, $3::jsonb)`, [id, b.id, JSON.stringify(p)]);
  return json({ product: { ...p, id, businessId: b.id } }, 201);
});
