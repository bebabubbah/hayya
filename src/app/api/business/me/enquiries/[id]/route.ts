import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { requireMyBusiness } from "@/lib/server/businesses";
import { notify } from "@/lib/server/notify";

const STATUSES = ["New", "Replied", "Confirmed", "Closed"];

export const PATCH = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  const b = await requireMyBusiness(me);
  const { status } = await readJson(req);
  if (!STATUSES.includes(status as string)) throw new HttpError(400, "Unknown status.");
  const rows = await q(`update hayya_enquiries set status = $3 where id = $1 and business_id = $2 and status <> $3 returning from_id, kind`, [id, b.id, status]);
  if (!rows.length) {
    const exists = await q(`select 1 from hayya_enquiries where id = $1 and business_id = $2`, [id, b.id]);
    if (!exists.length) throw new HttpError(404, "Enquiry not found.");
    return json({ ok: true });
  }
  // the customer hears about real changes only (not "New" or "Closed")
  if (status === "Replied" || status === "Confirmed")
    await notify(rows[0].from_id as string, { role: "resident", category: "orders", title: `${b.profile.name} ${status === "Confirmed" ? "confirmed your request" : "replied to you"}`, body: `Your ${(rows[0].kind as string).toLowerCase()} is now: ${status}.`, href: `/market/store/${b.id}` });
  return json({ ok: true });
});
