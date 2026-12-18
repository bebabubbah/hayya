import type { NextRequest } from "next/server";
import { handle, HttpError, json, newRecordId, readJson, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { appOf, applicantView } from "@/lib/server/organisers";
import { notifyModerators } from "@/lib/server/notify";
import { canApplicantEdit, emptyOrganiserApplication, normaliseOrganiserApplication, organiserProblems } from "@/lib/roles";

// A person's own application to become an organiser. Saving never grants anything; only a moderator can approve.

function guard(kind: string) {
  if (kind === "business") throw new HttpError(403, "Business accounts can't apply to organise. Create a personal account for that.");
}

export const GET = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const a = await appOf(me.id);
  if (!a) return json({ application: null, prefill: { ...emptyOrganiserApplication(), publicName: me.name, contactEmail: me.email, emirate: me.emirate ?? "", area: me.area ?? "" } });
  return json({ application: applicantView(a), problems: organiserProblems(a.data) });
});

/** Save a draft (or changes after a moderator asked for them). */
export const PUT = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  guard(me.kind);
  const data = normaliseOrganiserApplication((await readJson(req)).data);
  const a = await appOf(me.id);
  if (a && !canApplicantEdit(a.status)) throw new HttpError(409, "Your application is with the moderators. You can change it again once they reply.");
  if (!a) await q(`insert into hayya_organiser_apps (id, account_id, status, data) values ($1, $2, 'draft', $3::jsonb)`, [newRecordId("oa"), me.id, JSON.stringify(data)]);
  else await q(`update hayya_organiser_apps set data = $2::jsonb, updated_at = now() where account_id = $1`, [me.id, JSON.stringify(data)]);
  return json({ application: applicantView((await appOf(me.id))!), problems: organiserProblems(data) });
});

/** Submit for a moderator to review. Checked here, not only in the browser. */
export const POST = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  guard(me.kind);
  const a = await appOf(me.id);
  if (!a) throw new HttpError(400, "Save your application first.");
  if (!canApplicantEdit(a.status)) throw new HttpError(409, a.status === "approved" ? "You're already an approved organiser." : "Your application is already with the moderators.");
  const problems = organiserProblems(a.data);
  if (Object.keys(problems).length) throw new HttpError(422, "Some answers still need attention.", { errors: problems });
  const entry = { at: new Date().toISOString(), by: "applicant", status: "submitted" };
  const rows = await q(
    `update hayya_organiser_apps set status = 'submitted', submitted_at = now(), updated_at = now(), history = history || $2::jsonb
     where account_id = $1 and status in ('draft', 'changes_requested', 'rejected') returning id`,
    [me.id, JSON.stringify([entry])],
  );
  if (!rows.length) throw new HttpError(409, "Your application was already submitted.");
  await notifyModerators({ category: "organiser_applications", title: a.status === "draft" ? "New organiser application" : "Updated organiser application", body: `${a.data.publicName} · ${a.data.area}, ${a.data.emirate}`, href: `/admin/organisers/${a.id}` }, me.id);
  return json({ application: applicantView((await appOf(me.id))!) });
});
