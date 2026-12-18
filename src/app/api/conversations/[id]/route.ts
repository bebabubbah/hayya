import type { NextRequest } from "next/server";
import { handle, HttpError, json, requireAccount } from "@/lib/server/auth";
import { logModeratorView, membersOf, messagesOf, readAccess, requireConv } from "@/lib/server/chat";

/** A conversation the person belongs to. (Moderators reviewing a report use /api/admin/chats/[id].) */
export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const me = await requireAccount(req);
  const conv = await requireConv(id);
  const members = await membersOf(id);
  const access = await readAccess(me, conv, members);
  if (!access) throw new HttpError(404, "This conversation doesn't exist.");
  if (access === "moderator") await logModeratorView(me, conv);
  const mine = members.find((m) => m.account_id === me.id);
  const others = members.filter((m) => m.account_id !== me.id && !m.removed_at);
  return json({
    conversation: { id: conv.id, kind: conv.kind, title: conv.title || others.map((m) => m.name).join(", ") || "Conversation", status: conv.status, statusReason: conv.status_reason },
    members: members.filter((m) => !m.removed_at).map((m) => ({ id: m.account_id, name: m.name, moderator: m.member_role === "moderator" })),
    me: { id: me.id, blocked: !!mine?.blocked, canPost: conv.status === "active" || (conv.status === "restricted" && mine?.member_role === "moderator") },
    // someone the person can open a profile of (direct conversations with an organiser)
    other: conv.kind === "direct" && others[0] ? { id: others[0].account_id, name: others[0].name } : null,
    messages: await messagesOf(id),
  });
});
