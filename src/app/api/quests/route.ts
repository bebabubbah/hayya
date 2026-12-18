import { handle, json } from "@/lib/server/auth";
import { dbReady } from "@/lib/server/db";
import { allQuests, dubaiToday } from "@/lib/server/quests";
import { questActive } from "@/lib/roles";

/** The weekly quests moderators have published and that are running today (Asia/Dubai). Public. */
export const GET = handle(async () => {
  if (!dbReady()) return json({ quests: [], today: dubaiToday() });
  const today = dubaiToday();
  const quests = (await allQuests()).filter((x) => questActive(x, today)).map(({ id, title, description, activity, target, points, startsOn, endsOn }) => ({ id, title, description, activity, target, points, startsOn, endsOn }));
  return json({ quests, today });
});
