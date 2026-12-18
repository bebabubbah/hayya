import "server-only";
import { q } from "./db";
import type { QuestInput, QuestLike, QuestStatus } from "@/lib/roles";

export async function allQuests(): Promise<(QuestLike & { createdAt: string; updatedAt: string })[]> {
  const rows = await q(`select id, status, data, created_at, updated_at from hayya_quests order by created_at desc`);
  return rows.map((r) => ({
    ...((typeof r.data === "string" ? JSON.parse(r.data) : r.data) as QuestInput),
    id: r.id as string,
    status: r.status as QuestStatus,
    createdAt: new Date(r.created_at as string).toISOString(),
    updatedAt: new Date(r.updated_at as string).toISOString(),
  }));
}

/** Today in Asia/Dubai, as YYYY-MM-DD. */
export const dubaiToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
