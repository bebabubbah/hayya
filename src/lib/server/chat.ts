import "server-only";
import { one, q } from "./db";
import { HttpError, newRecordId, type Me } from "./auth";
import { audit, notify } from "./notify";
import { parseApp } from "./organisers";

// Conversations between accounts: direct messages between organisers, official conversations a moderator opens
// with someone, and announcement groups. Moderators can read a conversation they're not part of only when it has
// been reported, and every such look is written to the audit log.

export type ConvKind = "direct" | "official" | "announcement";
export type ConvStatus = "active" | "restricted" | "closed";

export interface ConvRow {
  id: string;
  kind: ConvKind;
  title: string;
  status: ConvStatus;
  status_reason: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MemberRow {
  conv_id: string;
  account_id: string;
  member_role: "member" | "moderator";
  joined_at: string;
  removed_at: string | null;
  last_read_at: string | null;
  blocked: boolean;
  name: string;
}

export const MODERATION_NAME = "Hayya moderation";

export const convById = (id: string) => one<ConvRow>(`select * from hayya_conversations where id = $1`, [id]);

/** Members with the name others see: an organiser's public name, otherwise the account name. */
export async function membersOf(convId: string): Promise<MemberRow[]> {
  const rows = await q(
    `select m.*, a.name as account_name, o.data as org_data, o.status as org_status
     from hayya_conv_members m join hayya_accounts a on a.id = m.account_id left join hayya_organiser_apps o on o.account_id = a.id
     where m.conv_id = $1 order by m.joined_at`,
    [convId],
  );
  return rows.map((r) => ({
    ...(r as unknown as MemberRow),
    name: r.member_role === "moderator" ? MODERATION_NAME : r.org_status === "approved" ? parseApp({ data: r.org_data }).data.publicName || (r.account_name as string) : (r.account_name as string),
  }));
}

export const isActiveMember = (members: MemberRow[], accountId: string) => members.some((m) => m.account_id === accountId && !m.removed_at);

export async function openReportCount(convId: string) {
  const r = await q(`select count(*) as n from hayya_reports where conv_id = $1 and status = 'open'`, [convId]);
  return Number(r[0].n);
}

/** May this person read the conversation? Members always; a moderator only for a reported or moderator-run one. */
export async function readAccess(me: Me, conv: ConvRow, members: MemberRow[]): Promise<"member" | "moderator" | null> {
  if (isActiveMember(members, me.id)) return "member";
  if (!me.isAdmin) return null;
  const everReported = await q(`select 1 from hayya_reports where conv_id = $1 limit 1`, [conv.id]);
  if (everReported.length || conv.kind !== "direct") return "moderator";
  return null;
}

/** Log a moderator opening a conversation they're not in (at most once every 30 minutes per conversation). */
export async function logModeratorView(me: Me, conv: ConvRow) {
  const recent = await q(`select 1 from hayya_audit where actor_id = $1 and action = 'chat.view' and target_id = $2 and created_at > now() - interval '30 minutes'`, [me.id, conv.id]);
  if (!recent.length) await audit(me, "chat.view", "conversation", conv.id, "Reviewing a reported conversation", { title: conv.title });
}

export async function messagesOf(convId: string) {
  const rows = await q(`select id, sender_id, sender_name, body, official, removed_at, removed_reason, created_at from hayya_messages where conv_id = $1 order by created_at limit 500`, [convId]);
  return rows.map((r) => ({
    id: r.id as string,
    senderId: (r.sender_id as string) ?? null,
    senderName: r.sender_name as string,
    // a removed message keeps its place but not its words
    body: r.removed_at ? "" : (r.body as string),
    official: !!r.official,
    removed: !!r.removed_at,
    removedReason: (r.removed_reason as string) ?? null,
    at: new Date(r.created_at as string).toISOString(),
  }));
}

/** A visible note from moderation inside the conversation, so changes are never silent. */
export async function systemNote(convId: string, text: string) {
  await q(`insert into hayya_messages (id, conv_id, sender_id, sender_name, body, official) values ($1, $2, null, $3, $4, true)`, [newRecordId("msg"), convId, MODERATION_NAME, text]);
  await q(`update hayya_conversations set updated_at = now() where id = $1`, [convId]);
}

/** Add a message and tell the other members (by their role and settings). */
export async function postMessage(conv: ConvRow, sender: Me, senderName: string, body: string, official: boolean) {
  const id = newRecordId("msg");
  await q(`insert into hayya_messages (id, conv_id, sender_id, sender_name, body, official) values ($1, $2, $3, $4, $5, $6)`, [id, conv.id, sender.id, senderName, body, official]);
  await q(`update hayya_conversations set updated_at = now() where id = $1`, [conv.id]);
  await q(`update hayya_conv_members set last_read_at = now() where conv_id = $1 and account_id = $2`, [conv.id, sender.id]);
  const members = await membersOf(conv.id);
  for (const m of members) {
    if (m.account_id === sender.id || m.removed_at || m.blocked || m.member_role === "moderator") continue;
    const acct = await one<{ kind: string; org: string | null }>(`select a.kind, o.status as org from hayya_accounts a left join hayya_organiser_apps o on o.account_id = a.id where a.id = $1`, [m.account_id]);
    const organiser = acct?.org === "approved";
    const role = acct?.kind === "business" ? "business" : organiser ? "organiser" : "resident";
    const category = official ? (organiser ? "moderator_decisions" : "messages") : role === "organiser" ? "organiser_messages" : "messages";
    await notify(m.account_id, { role, category, title: official ? `Message from ${MODERATION_NAME}` : `New message from ${senderName}`, body: body.slice(0, 140), href: `/messages/${conv.id}` });
  }
  return id;
}

export async function addMember(convId: string, accountId: string, role: "member" | "moderator" = "member") {
  await q(
    `insert into hayya_conv_members (conv_id, account_id, member_role) values ($1, $2, $3)
     on conflict (conv_id, account_id) do update set removed_at = null, member_role = case when hayya_conv_members.member_role = 'moderator' then 'moderator' else $3 end`,
    [convId, accountId, role],
  );
}

export async function createConversation(kind: ConvKind, title: string, createdBy: string) {
  const id = newRecordId("cv");
  await q(`insert into hayya_conversations (id, kind, title, created_by) values ($1, $2, $3, $4)`, [id, kind, title, createdBy]);
  return (await convById(id))!;
}

export async function requireConv(id: string) {
  const c = await convById(id);
  if (!c) throw new HttpError(404, "This conversation doesn't exist.");
  return c;
}

/** The name an account shows in chats. */
export async function displayName(me: Me) {
  if (!me.isOrganiser) return me.name;
  const r = await one(`select data from hayya_organiser_apps where account_id = $1`, [me.id]);
  return (r && parseApp(r).data.publicName) || me.name;
}
