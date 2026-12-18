import type { NextRequest } from "next/server";
import { handle, json, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { normaliseProfile, validProductCount, normaliseProduct } from "@/lib/business";

/** The review queue for administrators: every application except drafts, newest activity first. */
export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  const rows = await q(
    `select b.id, b.status, b.profile, b.submitted_at, b.approved_at, b.updated_at, a.name as owner_name, a.email as owner_email,
            coalesce((select json_agg(p.data) from hayya_products p where p.business_id = b.id), '[]'::json) as products
     from hayya_businesses b join hayya_accounts a on a.id = b.owner_id
     where b.status <> 'draft' order by b.updated_at desc limit 300`,
  );
  return json({
    applications: rows.map((r) => {
      const profile = normaliseProfile(typeof r.profile === "string" ? JSON.parse(r.profile) : r.profile);
      const products = (typeof r.products === "string" ? JSON.parse(r.products) : r.products) as unknown[];
      return {
        id: r.id,
        status: r.status,
        name: profile.name,
        category: profile.category,
        emirate: profile.emirate,
        area: profile.area,
        logo: profile.logo,
        ownerName: r.owner_name,
        ownerEmail: r.owner_email,
        products: validProductCount(products.map(normaliseProduct)),
        submittedAt: r.submitted_at ? new Date(r.submitted_at as string).toISOString() : null,
        updatedAt: new Date(r.updated_at as string).toISOString(),
      };
    }),
  });
});
