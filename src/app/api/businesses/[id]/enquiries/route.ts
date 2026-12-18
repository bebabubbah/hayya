import type { NextRequest } from "next/server";
import { handle, HttpError, json, newRecordId, rateLimit, readJson, requireAccount } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { businessById } from "@/lib/server/businesses";
import { notify } from "@/lib/server/notify";
import { isPublic } from "@/lib/business";
import { autoCheck } from "@/lib/moderation";

const KINDS = ["Order request", "Question", "Collaboration"];

/** Send an approved business a question, an order request or a collaboration/sponsorship enquiry. */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  rateLimit(req, "enquiry", 15);
  const b = await businessById(id);
  if (!b || !isPublic(b.status)) throw new HttpError(404, "This shop doesn't exist.");
  if (b.owner_id === me.id) throw new HttpError(400, "This is your own shop.");
  const body = await readJson(req);
  const kind = KINDS.includes(body.kind as string) ? (body.kind as string) : "Question";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < 5 || message.length > 1000) throw new HttpError(400, "Write a message of 5 to 1,000 characters.", { errors: { message: "Write a message of 5 to 1,000 characters." } });
  if (autoCheck({ title: "", description: message, hasPhoto: false, hasAudio: false }).some((f) => ["language", "harassment", "hate"].includes(f)))
    throw new HttpError(400, "Please keep messages respectful.", { errors: { message: "Please keep messages respectful." } });
  let productId: string | null = null;
  if (typeof body.productId === "string" && body.productId) {
    const p = await one(`select id from hayya_products where id = $1 and business_id = $2`, [body.productId, b.id]);
    productId = p ? body.productId : null;
  }
  const eid = newRecordId("enq");
  await q(`insert into hayya_enquiries (id, business_id, from_id, from_name, kind, product_id, message) values ($1, $2, $3, $4, $5, $6, $7)`, [eid, b.id, me.id, me.name, kind, productId, message]);
  const category = kind === "Order request" ? "order_requests" : kind === "Collaboration" ? "collab_requests" : "enquiries";
  await notify(b.owner_id, { role: "business", category, title: `New ${kind.toLowerCase()} from ${me.name}`, body: message.slice(0, 140), href: "/business/enquiries" });
  return json({ ok: true, id: eid }, 201);
});
