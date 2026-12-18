import type { NextRequest } from "next/server";
import { handle, HttpError, json, rateLimit, readJson, requireAccount } from "@/lib/server/auth";
import { displayName, MODERATION_NAME, membersOf, postMessage, requireConv } from "@/lib/server/chat";
import { messageProblem } from "@/lib/roles";

/** Send a message. Members only; paused or closed conversations and blocks are respected. */
export const POST = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  rateLimit(req, "message", 30);
  const conv = await requireConv(id);
  const members = await membersOf(id);
  const mine = members.find((m) => m.account_id === me.id && !m.removed_at);
  if (!mine) throw new HttpError(404, "This conversation doesn't exist.");
  const moderator = mine.member_role === "moderator" && me.isAdmin;
  if (conv.status === "closed") throw new HttpError(403, "A moderator closed this conversation.");
  if (conv.status === "restricted" && !moderator) throw new HttpError(403, "A moderator has paused this conversation.");
  if (conv.kind === "announcement" && !moderator) throw new HttpError(403, "Only moderators post in announcement conversations.");
  if (conv.kind === "direct" && members.some((m) => m.account_id !== me.id && m.blocked && !m.removed_at)) throw new HttpError(403, "This person isn't accepting messages from you.");
  const b = await readJson(req);
  const body = typeof b.body === "string" ? b.body.trim() : "";
  const problem = messageProblem(body, moderator);
  if (problem) throw new HttpError(400, problem, { errors: { body: problem } });
  const mid = await postMessage(conv, me, moderator ? MODERATION_NAME : await displayName(me), body, moderator);
  return json({ id: mid }, 201);
});
