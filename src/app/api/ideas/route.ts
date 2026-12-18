import type { NextRequest } from "next/server";
import { currentAccount, handle, HttpError, json, newRecordId, rateLimit, readJson, requireAccount } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { ideaForAuthor, ideaForOrganiser } from "@/lib/server/ideas";
import { addHistory, notifyModerators } from "@/lib/server/notify";
import { checkIdea } from "@/lib/roles";

/**
 * ?mine=1: the signed-in person's own ideas with their status.
 * Otherwise approved organisers get the published ideas (anonymous), with their own saved/considering marks.
 */
export const GET = handle(async (req: NextRequest) => {
  const me = await currentAccount(req);
  if (!me) throw new HttpError(401, "Sign in first.");
  if (req.nextUrl.searchParams.get("mine") === "1") {
    const rows = await q(`select * from hayya_ideas where author_id = $1 order by created_at desc limit 100`, [me.id]);
    return json({ ideas: rows.map(ideaForAuthor) });
  }
  if (!me.isOrganiser && !me.isAdmin) throw new HttpError(403, "Community ideas are for approved organisers.");
  const rows = await q(
    `select i.*, m.saved, m.considering,
       (select count(*) from hayya_idea_marks c where c.idea_id = i.id and c.considering) as considering_count
     from hayya_ideas i left join hayya_idea_marks m on m.idea_id = i.id and m.organiser_id = $1
     where i.status = 'approved' order by i.created_at desc limit 300`,
    [me.id],
  );
  return json({ ideas: rows.map((r) => ideaForOrganiser(r, { saved: !!r.saved, considering: !!r.considering }, Number(r.considering_count))) });
});

/** Suggest an idea. Anonymous to organisers; a moderator checks it before organisers see it. */
export const POST = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  rateLimit(req, "idea", 5);
  const c = checkIdea(await readJson(req));
  if (!c.ok) throw new HttpError(400, "Check the highlighted fields.", { errors: c.errors });
  // a light limit per person, so one account can't flood the list
  const recent = await q(`select count(*) as n from hayya_ideas where author_id = $1 and created_at > now() - interval '1 day'`, [me.id]);
  if (Number(recent[0].n) >= 5) throw new HttpError(429, "You've shared five ideas today. Try again tomorrow.");
  const v = c.value;
  const id = newRecordId("idea");
  await q(`insert into hayya_ideas (id, author_id, title, description, emirate, area, category, details) values ($1, $2, $3, $4, $5, $6, $7, $8)`, [id, me.id, v.title, v.description, v.emirate, v.area, v.category, v.details]);
  await addHistory("idea", id, "pending", null, "Submitted");
  await notifyModerators({ category: "idea_submissions", title: "New event idea to review", body: v.title, href: `/admin/community?open=idea:${id}` }, me.id);
  return json({ ok: true, id }, 201);
});
