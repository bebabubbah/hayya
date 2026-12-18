import type { NextRequest } from "next/server";
import { handle, HttpError, json, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { productsOf, requireMyBusiness } from "@/lib/server/businesses";
import { submitBlockers } from "@/lib/business";
import { notifyModerators } from "@/lib/server/notify";

/** Submit for approval. Checked here, not just in the browser: every section complete and at least four valid products. */
export const POST = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const b = await requireMyBusiness(me);
  const products = (await productsOf(b.id)).map((p) => p.data);
  const blockers = submitBlockers(b.status, b.profile, b.verification, products);
  if (blockers.length) throw new HttpError(422, "Your application isn't ready to submit yet.", { blockers });
  const entry = { at: new Date().toISOString(), by: "business", status: "submitted" };
  // only move from a state that can be submitted (guards against two submits at once)
  const rows = await q(
    `update hayya_businesses set status = 'submitted', submitted_at = now(), updated_at = now(), history = history || $2::jsonb
     where id = $1 and status in ('draft', 'changes_requested', 'rejected') returning id`,
    [b.id, JSON.stringify([entry])],
  );
  if (!rows.length) throw new HttpError(409, "Your application was already submitted.");
  await notifyModerators({
    category: "business_applications",
    title: b.status === "draft" ? "New business application" : "Updated business application",
    body: `${b.profile.name} · ${b.profile.area}, ${b.profile.emirate}${b.status === "draft" ? "" : " (resubmitted with changes)"}`,
    href: `/admin/businesses/${b.id}`,
  });
  return json({ ok: true, status: "submitted" });
});
