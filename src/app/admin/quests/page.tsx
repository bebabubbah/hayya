import type { Metadata } from "next";
import { QuestManager } from "@/components/admin/QuestManager";

export const metadata: Metadata = { title: "Weekly quests" };

export default function Page() {
  return <QuestManager />;
}
