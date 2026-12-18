import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAdmin } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { businessById, ownerBusiness, productsOf, publicProduct } from "@/lib/server/businesses";
import { audit, notify } from "@/lib/server/notify";
import { filesOfBusiness } from "@/lib/server/files";
import { adminTransition, checklist, STATUS_LABEL, type AdminAction } from "@/lib/business";

type Ctx = { params: Promise<{ id: string }> };

/** Everything about one application, including the private verification details, for an administrator. */
export const GET = handle(async (req: NextRequest, ctx: Ctx) => {
  await requireAdmin(req);
  const { id } = await ctx.params;
  const b = await businessById(id);
  if (!b) throw new HttpError(404, "Not found.");
  const owner = await one<{ name: string; email: string; created_at: string }>(`select name, email, created_at from hayya_accounts where id = $1`, [b.owner_id]);
  const products = await productsOf(b.id);
  return json({
    business: ownerBusiness(b),
    owner,
    products: products.map(publicProduct),
    checklist: checklist(b.profile, b.verification, products.map((p) => p.data)),
    documents: await filesOfBusiness(b),
  });
});

/** Review decisions: start review, approve, request changes or reject (with a note the business sees). */
export const POST = handle(async (req: NextRequest, ctx: Ctx) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const b = await businessById(id);
  if (!b) throw new HttpError(404, "Not found.");
  const body = await readJson(req);
  const action = body.action as AdminAction;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "";
  const t = adminTransition(b.status, action, note);
  if (!t.ok) throw new HttpError(409, t.error);
  if (t.to === "approved") {
    // the same rule as at submission, checked again at approval
    const blockers = checklist(b.profile, b.verification, (await productsOf(b.id)).map((p) => p.data)).filter((c) => !c.done);
    if (blockers.length) throw new HttpError(409, `This application is incomplete: ${blockers.map((c) => c.label).join(", ")}.`);
  }
  const entry = { at: new Date().toISOString(), by: "admin", status: t.to, note: note || undefined, admin: admin.email };
  const rows = await q(
    `update hayya_businesses set status = $3, updated_at = now(), history = history || $4::jsonb,
       approved_at = case when $3 = 'approved' then now() else approved_at end
     where id = $1 and status = $2 returning id`,
    [b.id, b.status, t.to, JSON.stringify([entry])],
  );
  if (!rows.length) throw new HttpError(409, "Someone else changed this application. Reload and try again.");
  const title =
    t.to === "approved" ? "Your business is approved" : t.to === "under_review" ? "Your application is being reviewed" : t.to === "changes_requested" ? "Changes requested on your application" : "Your application was not approved";
  const next =
    t.to === "approved"
      ? "Your storefront is now public on the Marketplace and the Live Map."
      : t.to === "under_review"
        ? "A moderator is checking your details and documents. You'll hear back here."
        : t.to === "changes_requested"
          ? `What to do next: ${note} Then open your business profile, make the changes and submit again.`
          : `Reason: ${note} You can fix your application and submit it again.`;
  await notify(b.owner_id, { role: "business", category: "listing_status", title, body: next, href: t.to === "changes_requested" || t.to === "rejected" ? "/business/setup" : "/business" });
  await audit(admin, `business.${action}`, "business", b.id, note || null, { from: b.status, to: t.to, name: b.profile.name, label: STATUS_LABEL[t.to] });
  return json({ ok: true, status: t.to });
});
