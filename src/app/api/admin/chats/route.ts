import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAdmin } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { addMember, createConversation, MODERATION_NAME, postMessage } from "@/lib/server/chat";
import { audit } from "@/lib/server/notify";
import { messageProblem } from "@/lib/roles";

/** Conversations that need a moderator (reported), and the ones moderators run (official and announcements). */
export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  const rows = await q(
    `select c.*,
       (select count(*) from hayya_reports r where r.conv_id = c.id and r.status = 'open') as open_reports,
       (select count(*) from hayya_reports r where r.conv_id = c.id) as all_reports,
       (select max(created_at) from hayya_reports r where r.conv_id = c.id) as last_report,
       (select count(*) from hayya_conv_members m where m.conv_id = c.id and m.removed_at is null and m.member_role = 'member') as members
     from hayya_conversations c
     where c.kind <> 'direct' or exists (select 1 from hayya_reports r where r.conv_id = c.id)
     order by (select count(*) from hayya_reports r where r.conv_id = c.id and r.status = 'open') desc, c.updated_at desc limit 200`,
  );
  return json({
    conversations: rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      title: (r.title as string) || "Direct conversation",
      status: r.status,
      openReports: Number(r.open_reports),
      reports: Number(r.all_reports),
      members: Number(r.members),
      lastReport: r.last_report ? new Date(r.last_report as string).toISOString() : null,
      updatedAt: new Date(r.updated_at as string).toISOString(),
    })),
  });
});

/**
 * Open an official conversation with one person (e.g. an event's organiser), or an announcement group.
 * { kind: "official", to, title, body, reason } | { kind: "announcement", title, members: [], body, reason }
 */
export const POST = handle(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  const b = await readJson(req);
  const kind = b.kind === "announcement" ? "announcement" : "official";
  const title = typeof b.title === "string" ? b.title.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  const body = typeof b.body === "string" ? b.body.trim() : "";
  const reason = typeof b.reason === "string" ? b.reason.trim().slice(0, 300) : "";
  const ids = kind === "official" ? [String(b.to ?? "")] : Array.isArray(b.members) ? [...new Set(b.members.map(String))].slice(0, 50) : [];
  if (title.length < 3) throw new HttpError(400, "Give the conversation a short title.", { errors: { title: "Give the conversation a short title." } });
  if (reason.length < 5) throw new HttpError(400, "Write why you're opening it (kept in the audit log).", { errors: { reason: "Write why you're opening it (kept in the audit log)." } });
  const problem = messageProblem(body, true);
  if (problem) throw new HttpError(400, problem, { errors: { body: problem } });
  if (!ids.length || ids.some((x) => !x)) throw new HttpError(400, "Choose who to include.");
  for (const id of ids) if (!(await one(`select id from hayya_accounts where id = $1`, [id]))) throw new HttpError(404, "One of those people doesn't have a Hayya account.");
  const conv = await createConversation(kind, title, admin.id);
  await addMember(conv.id, admin.id, "moderator");
  for (const id of ids) if (id !== admin.id) await addMember(conv.id, id);
  await postMessage(conv, admin, MODERATION_NAME, body, true);
  await audit(admin, kind === "official" ? "chat.contact" : "chat.announce", "conversation", conv.id, reason, { title, members: ids.length });
  return json({ id: conv.id }, 201);
});
