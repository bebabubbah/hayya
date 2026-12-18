import { handle, json } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { productsOfMany, publicBusiness, publicProduct, type BusinessRow } from "@/lib/server/businesses";
import { normaliseProfile } from "@/lib/business";

/** Approved businesses and their products: the only businesses anyone else can see. */
export const GET = handle(async () => {
  const rows = await q(`select id, status, profile, approved_at from hayya_businesses where status = 'approved' order by approved_at desc limit 500`);
  const list = rows.map((r) => ({
    id: r.id as string,
    status: "approved" as const,
    approved_at: r.approved_at ? new Date(r.approved_at as string).toISOString() : null,
    profile: normaliseProfile(typeof r.profile === "string" ? JSON.parse(r.profile) : r.profile),
  }));
  const products = await productsOfMany(list.map((b) => b.id));
  return json(
    {
      businesses: list.map((b) => publicBusiness(b as unknown as BusinessRow)),
      products: products.map(publicProduct),
    },
  );
});
