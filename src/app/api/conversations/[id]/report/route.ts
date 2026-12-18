import type { NextRequest } from "next/server";
import { handle, HttpError, json, newRecordId, rateLimit, readJson, requireAccount } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { membersOf, requireConv } from "@/lib/server/chat";
import { notifyModerators } from "@/lib/server/notify";
import { REPORT_REASONS } from "@/lib/roles";

/** A member reports a message (or the whole conversation). This is what lets a moderator read it. */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  rateLimit(req, "report", 10);
  const conv = await requireConv(id);
  if (!(await membersOf(id)).some((m) => m.account_id === me.id && !m.removed_at)) throw new HttpError(404, "This conversation doesn't exist.");
  const b = await readJson(req);
  const reason = REPORT_REASONS.includes(b.reason as string) ? (b.reason as string) : "";
  const details = typeof b.details === "string" ? b.details.trim().slice(0, 300) : "";
  if (!reason) throw new HttpError(400, "Choose a reason.");
  let targetType = "conversation";
  let targetId = id;
  if (typeof b.messageId === "string" && b.messageId) {
    const m = await one(`select id from hayya_messages where id = $1 and conv_id = $2`, [b.messageId, id]);
    if (!m) throw new HttpError(404, "That message doesn't exist.");
    targetType = "message";
    targetId = b.messageId;
  }
  await q(`insert into hayya_reports (id, reporter_id, target_type, target_id, conv_id, reason) values ($1, $2, $3, $4, $5, $6)`, [newRecordId("rp"), me.id, targetType, targetId, id, details ? `${reason}: ${details}` : reason]);
  await notifyModerators({ category: "reported_chats", title: targetType === "message" ? "A message was reported" : "A conversation was reported", body: `${reason}${conv.title ? ` · ${conv.title}` : ""}`, href: `/admin/chats/${id}` }, me.id);
  return json({ ok: true }, 201);
});
