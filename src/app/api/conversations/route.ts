import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAccount, requireOrganiser } from "@/lib/server/auth";
import { one, q } from "@/lib/server/db";
import { addMember, createConversation, displayName, postMessage } from "@/lib/server/chat";
import { messageProblem } from "@/lib/roles";

/** The signed-in person's conversations, most recent first, with the last message and unread count. */
export const GET = handle(async (req: NextRequest) => {
  const me = await requireAccount(req);
  const rows = await q(
    `select c.id, c.kind, c.title, c.status, c.updated_at, m.last_read_at, m.blocked,
       (select body from hayya_messages x where x.conv_id = c.id and x.removed_at is null order by created_at desc limit 1) as last_body,
       (select sender_name from hayya_messages x where x.conv_id = c.id order by created_at desc limit 1) as last_sender,
       (select count(*) from hayya_messages x where x.conv_id = c.id and (m.last_read_at is null or x.created_at > m.last_read_at) and coalesce(x.sender_id, '') <> $1) as unread,
       (select string_agg(coalesce(case when o.status = 'approved' then o.data->>'publicName' end, a.name), ', ')
          from hayya_conv_members om join hayya_accounts a on a.id = om.account_id left join hayya_organiser_apps o on o.account_id = a.id
          where om.conv_id = c.id and om.account_id <> $1 and om.removed_at is null and om.member_role = 'member') as others
     from hayya_conv_members m join hayya_conversations c on c.id = m.conv_id
     where m.account_id = $1 and m.removed_at is null order by c.updated_at desc limit 100`,
    [me.id],
  );
  return json({
    conversations: rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      title: (r.title as string) || (r.others as string) || "Conversation",
      status: r.status,
      blocked: !!r.blocked,
      last: r.last_body ? { body: r.last_body, sender: r.last_sender } : null,
      unread: Number(r.unread),
      updatedAt: new Date(r.updated_at as string).toISOString(),
    })),
  });
});

/** Start (or reopen) a direct conversation between two approved organisers, with a first message. */
export const POST = handle(async (req: NextRequest) => {
  const me = await requireOrganiser(req);
  const b = await readJson(req);
  const to = String(b.to ?? "");
  const body = typeof b.body === "string" ? b.body.trim() : "";
  if (to === me.id) throw new HttpError(400, "You can't message yourself.");
  const target = await one(`select account_id from hayya_organiser_apps where account_id = $1 and status = 'approved'`, [to]);
  if (!target) throw new HttpError(404, "Organisers can message other approved organisers only.");
  const problem = messageProblem(body);
  if (problem) throw new HttpError(400, problem, { errors: { body: problem } });
  const existing = await one<{ id: string }>(
    `select c.id from hayya_conversations c
     join hayya_conv_members a on a.conv_id = c.id and a.account_id = $1
     join hayya_conv_members b on b.conv_id = c.id and b.account_id = $2
     where c.kind = 'direct' limit 1`,
    [me.id, to],
  );
  let conv = existing ? (await q(`select * from hayya_conversations where id = $1`, [existing.id]))[0] : null;
  if (conv) {
    const blocked = await one(`select 1 from hayya_conv_members where conv_id = $1 and account_id = $2 and blocked`, [existing!.id, to]);
    if (blocked) throw new HttpError(403, "This organiser isn't accepting messages from you.");
    if (conv.status !== "active") throw new HttpError(403, "This conversation has been closed by a moderator.");
    await addMember(existing!.id, me.id);
  } else {
    conv = (await createConversation("direct", "", me.id)) as unknown as Record<string, unknown>;
    await addMember(conv.id as string, me.id);
    await addMember(conv.id as string, to);
  }
  await postMessage(conv as never, me, await displayName(me), body, false);
  return json({ id: conv.id }, 201);
});
