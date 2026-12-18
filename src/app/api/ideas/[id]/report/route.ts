import type { NextRequest } from "next/server";
import { handle, HttpError, json, newRecordId, rateLimit, readJson, requireAccount } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { notifyModerators } from "@/lib/server/notify";

/** Report an idea as spam or inappropriate. It stays up until a moderator decides. */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  rateLimit(req, "report", 10);
  const idea = await one(`select title from hayya_ideas where id = $1 and status = 'approved'`, [id]);
  if (!idea) throw new HttpError(404, "This idea doesn't exist.");
  const b = await readJson(req);
  const why = typeof b.reason === "string" ? b.reason.trim().slice(0, 300) : "";
  if (why.length < 3) throw new HttpError(400, "Say what's wrong.");
  const dupe = await one(`select id from hayya_reports where reporter_id = $1 and target_type = 'idea' and target_id = $2 and status = 'open'`, [me.id, id]);
  if (dupe) return json({ ok: true });
  await q(`insert into hayya_reports (id, reporter_id, target_type, target_id, reason) values ($1, $2, 'idea', $3, $4)`, [newRecordId("rp"), me.id, id, why]);
  await notifyModerators({ category: "reported_content", title: "An idea was reported", body: `${idea.title}: ${why}`, href: `/admin/community?open=idea:${id}` }, me.id);
  return json({ ok: true }, 201);
});
