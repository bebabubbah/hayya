import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAdmin } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { addMember, logModeratorView, MODERATION_NAME, membersOf, messagesOf, postMessage, readAccess, requireConv, systemNote } from "@/lib/server/chat";
import { audit } from "@/lib/server/notify";
import { messageProblem } from "@/lib/roles";

type Ctx = { params: Promise<{ id: string }> };

/** A reported or moderator-run conversation, with its reports. Viewing is logged. */
export const GET = handle(async (req: NextRequest, ctx: Ctx) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const conv = await requireConv(id);
  const members = await membersOf(id);
  const access = await readAccess(admin, conv, members);
  if (!access) throw new HttpError(403, "Moderators can open a private conversation only after someone reports it.");
  if (access === "moderator") await logModeratorView(admin, conv);
  const reports = await q(`select r.*, a.name as reporter from hayya_reports r left join hayya_accounts a on a.id = r.reporter_id where r.conv_id = $1 order by r.created_at desc`, [id]);
  return json({
    conversation: { id: conv.id, kind: conv.kind, title: conv.title || "Direct conversation", status: conv.status, statusReason: conv.status_reason, createdAt: new Date(conv.created_at).toISOString() },
    members: members.map((m) => ({ id: m.account_id, name: m.name, moderator: m.member_role === "moderator", removed: !!m.removed_at, blocked: m.blocked, me: m.account_id === admin.id })),
    messages: await messagesOf(id),
    reports: reports.map((r) => ({
      id: r.id,
      targetType: r.target_type,
      targetId: r.target_id,
      reason: r.reason,
      reporter: r.reporter ?? "A member",
      status: r.status,
      resolution: r.resolution,
      resolvedBy: r.resolved_by,
      at: new Date(r.created_at as string).toISOString(),
    })),
    joined: members.some((m) => m.account_id === admin.id && !m.removed_at),
  });
});

const NEEDS_REASON = ["remove_message", "remove_member", "add_member", "restrict", "close", "reopen", "resolve_report"];

/**
 * Moderator actions. Each one needs a reason, leaves a visible note in the conversation, and is audited.
 * remove_message {messageId} · remove_member {accountId} · add_member {accountId} · restrict · close · reopen ·
 * resolve_report {reportId, outcome: resolved|dismissed} · post {body} (an official message; joins as moderator)
 */
export const POST = handle(async (req: NextRequest, ctx: Ctx) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const conv = await requireConv(id);
  const members = await membersOf(id);
  if (!(await readAccess(admin, conv, members))) throw new HttpError(403, "Moderators can act on a private conversation only after someone reports it.");
  const b = await readJson(req);
  const action = String(b.action ?? "");
  const reason = typeof b.reason === "string" ? b.reason.trim().slice(0, 300) : "";
  if (NEEDS_REASON.includes(action) && reason.length < 5) throw new HttpError(400, "Write a short reason. It's kept in the audit log.", { errors: { reason: "Write a short reason." } });

  switch (action) {
    case "remove_message": {
      const m = await one<{ sender_name: string; body: string }>(`update hayya_messages set removed_at = now(), removed_reason = $3 where id = $1 and conv_id = $2 and removed_at is null returning sender_name, body`, [b.messageId, id, reason]);
      if (!m) throw new HttpError(404, "That message doesn't exist or was already removed.");
      await systemNote(id, `A moderator removed a message from ${m.sender_name}. Reason: ${reason}`);
      await audit(admin, "chat.remove_message", "message", String(b.messageId), reason, { conversation: id, from: m.sender_name, excerpt: m.body.slice(0, 80) });
      break;
    }
    case "remove_member": {
      const target = members.find((m) => m.account_id === b.accountId && !m.removed_at && m.member_role === "member");
      if (!target) throw new HttpError(404, "That person isn't in this conversation.");
      await q(`update hayya_conv_members set removed_at = now() where conv_id = $1 and account_id = $2`, [id, target.account_id]);
      await systemNote(id, `A moderator removed ${target.name} from this conversation. Reason: ${reason}`);
      await audit(admin, "chat.remove_member", "account", target.account_id, reason, { conversation: id, name: target.name });
      break;
    }
    case "add_member": {
      if (conv.kind === "direct") throw new HttpError(400, "People can't be added to a private conversation between two people.");
      const a = await one<{ id: string; name: string }>(`select id, name from hayya_accounts where id = $1`, [b.accountId]);
      if (!a) throw new HttpError(404, "That person doesn't have a Hayya account.");
      await addMember(id, a.id);
      await systemNote(id, `A moderator added ${a.name}. Reason: ${reason}`);
      await audit(admin, "chat.add_member", "account", a.id, reason, { conversation: id, name: a.name });
      break;
    }
    case "restrict":
    case "close":
    case "reopen": {
      const status = action === "restrict" ? "restricted" : action === "close" ? "closed" : "active";
      await q(`update hayya_conversations set status = $2, status_reason = $3, updated_at = now() where id = $1`, [id, status, status === "active" ? null : reason]);
      await systemNote(id, action === "restrict" ? `A moderator paused this conversation. Reason: ${reason}` : action === "close" ? `A moderator closed this conversation. Reason: ${reason}` : `A moderator reopened this conversation.`);
      await audit(admin, `chat.${action}`, "conversation", id, reason, { title: conv.title });
      break;
    }
    case "resolve_report": {
      const outcome = b.outcome === "dismissed" ? "dismissed" : "resolved";
      const r = await q(`update hayya_reports set status = $3, resolution = $4, resolved_by = $5, resolved_at = now() where id = $1 and conv_id = $2 and status = 'open' returning id`, [b.reportId, id, outcome, reason, admin.name]);
      if (!r.length) throw new HttpError(404, "That report is already settled.");
      await audit(admin, `report.${outcome}`, "report", String(b.reportId), reason, { conversation: id });
      break;
    }
    case "post": {
      const body = typeof b.body === "string" ? b.body.trim() : "";
      const problem = messageProblem(body, true);
      if (problem) throw new HttpError(400, problem, { errors: { body: problem } });
      if (!members.some((m) => m.account_id === admin.id && !m.removed_at)) {
        await addMember(id, admin.id, "moderator");
        await systemNote(id, "A moderator joined this conversation.");
      }
      await postMessage(conv, admin, MODERATION_NAME, body, true);
      await audit(admin, "chat.post", "conversation", id, null, { excerpt: body.slice(0, 80) });
      break;
    }
    default:
      throw new HttpError(400, "Unknown action.");
  }
  return json({ ok: true });
});
