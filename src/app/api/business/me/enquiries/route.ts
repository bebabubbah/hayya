import type { NextRequest } from "next/server";
import { handle, json, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { requireMyBusiness } from "@/lib/server/businesses";

export const GET = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const b = await requireMyBusiness(me);
  const rows = await q(`select id, from_name, kind, product_id, message, status, created_at from hayya_enquiries where business_id = $1 order by created_at desc limit 200`, [b.id]);
  return json({ enquiries: rows.map((r) => ({ ...r, created_at: new Date(r.created_at as string).toISOString() })) });
});
