import type { NextRequest } from "next/server";
import { currentAccount, handle, HttpError, json } from "@/lib/server/auth";
import { businessById, productsOf, publicBusiness, publicProduct } from "@/lib/server/businesses";
import { isPublic } from "@/lib/business";

/** One storefront. Public only once approved; before that only its owner and administrators can preview it. */
export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const b = await businessById(id);
  if (!b) throw new HttpError(404, "This shop doesn't exist.");
  let preview = false;
  if (!isPublic(b.status)) {
    const me = await currentAccount(req);
    if (!me || (me.id !== b.owner_id && !me.isAdmin)) throw new HttpError(404, "This shop doesn't exist.");
    preview = true;
  }
  return json({ business: publicBusiness(b), products: (await productsOf(b.id)).map(publicProduct), preview });
});
