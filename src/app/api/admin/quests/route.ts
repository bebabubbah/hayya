import type { NextRequest } from "next/server";
import { handle, HttpError, json, newRecordId, readJson, requireAdmin } from "@/lib/server/auth";
import { q } from "@/lib/server/db";
import { allQuests, dubaiToday } from "@/lib/server/quests";
import { audit } from "@/lib/server/notify";
import { checkQuest } from "@/lib/roles";

export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  return json({ quests: await allQuests(), today: dubaiToday() });
});

/** Create a quest as a draft, or straight away as published. */
export const POST = handle(async (req: NextRequest) => {
  const admin = await requireAdmin(req);
  const b = await readJson(req);
  const publish = b.status === "published";
  const c = checkQuest(b, await allQuests(), publish);
  if (!c.ok) throw new HttpError(400, "Check the highlighted fields.", { errors: c.errors });
  const id = newRecordId("qst");
  await q(`insert into hayya_quests (id, status, data, created_by) values ($1, $2, $3::jsonb, $4)`, [id, publish ? "published" : "draft", JSON.stringify(c.value), admin.id]);
  await audit(admin, publish ? "quest.publish" : "quest.create", "quest", id, null, { title: c.value.title });
  return json({ ok: true, id }, 201);
});
