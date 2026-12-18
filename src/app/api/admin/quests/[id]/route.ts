import type { NextRequest } from "next/server";
import { handle, HttpError, json, readJson, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { allQuests } from "@/lib/server/quests";
import { audit } from "@/lib/server/notify";
import { checkQuest, type QuestStatus } from "@/lib/roles";

type Ctx = { params: Promise<{ id: string }> };
const STATUSES: QuestStatus[] = ["draft", "published", "archived"];

/** Edit a quest and/or change its status (publish, unpublish to draft, archive). */
export const PUT = handle(async (req: NextRequest, ctx: Ctx) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const all = await allQuests();
  const cur = all.find((x) => x.id === id);
  if (!cur) throw new HttpError(404, "Not found.");
  const b = await readJson(req);
  const status = STATUSES.includes(b.status as QuestStatus) ? (b.status as QuestStatus) : cur.status;
  const input = { ...cur, ...b };
  const c = checkQuest(input, all, status === "published", id);
  if (!c.ok) throw new HttpError(400, "Check the highlighted fields.", { errors: c.errors });
  await q(`update hayya_quests set status = $2, data = $3::jsonb, updated_at = now() where id = $1`, [id, status, JSON.stringify(c.value)]);
  const action = status !== cur.status ? (status === "published" ? "quest.publish" : status === "archived" ? "quest.archive" : "quest.unpublish") : "quest.edit";
  await audit(admin, action, "quest", id, null, { title: c.value.title });
  return json({ ok: true });
});

/** Archive (quests are kept for the record rather than deleted). */
export const DELETE = handle(async (req: NextRequest, ctx: Ctx) => {
  const admin = await requireAdmin(req);
  const { id } = await ctx.params;
  const rows = await q(`update hayya_quests set status = 'archived', updated_at = now() where id = $1 returning data`, [id]);
  if (!rows.length) throw new HttpError(404, "Not found.");
  const d = typeof rows[0].data === "string" ? JSON.parse(rows[0].data as string) : rows[0].data;
  await audit(admin, "quest.archive", "quest", id, null, { title: d.title });
  return json({ ok: true });
});
