import type { NextRequest } from "next/server";
import { currentAccount, handle, HttpError, json } from "@/lib/server/auth";
import { one } from "@/lib/server/db";
import { businessById, publicBusiness, type ProductRow } from "@/lib/server/businesses";
import { isPublic, normaliseProduct } from "@/lib/business";

/** One product, with its business. Public only when the business is approved (owner and administrators can preview). */
export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const p = await one<ProductRow & { data: unknown }>(`select id, business_id, data from hayya_products where id = $1`, [id]);
  if (!p) throw new HttpError(404, "This product doesn't exist.");
  const b = await businessById(p.business_id);
  if (!b) throw new HttpError(404, "This product doesn't exist.");
  if (!isPublic(b.status)) {
    const me = await currentAccount(req);
    if (!me || (me.id !== b.owner_id && !me.isAdmin)) throw new HttpError(404, "This product doesn't exist.");
  }
  const data = normaliseProduct(typeof p.data === "string" ? JSON.parse(p.data) : p.data);
  return json({ product: { ...data, id: p.id, businessId: p.business_id }, business: publicBusiness(b) });
});
