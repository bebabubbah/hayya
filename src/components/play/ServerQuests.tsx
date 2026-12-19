"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { api } from "@/lib/platform";
import { QUEST_ACTIVITIES, questActive, type QuestLike } from "@/lib/roles";
import { useHayya } from "@/store/useHayya";
import { Button } from "@/components/ui/Button";
import { Glyph } from "@/components/ui/Icon";
import { Progress, SectionHeader } from "@/components/ui/primitives";
import { cx, fmtDate } from "@/lib/format";
import { tx } from "@/lib/i18n";

const dubaiDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" });

/** Quests moderators publish for set dates. Only actions done between the start and end dates count. */
export function ServerQuests() {
  const [serverList, setList] = useState<QuestLike[] | null>(null);
  const demoQuests = useHayya((s) => s.demoQuests);
  const [today, setToday] = useState("");
  // quests the demo moderator published in the demo world show alongside the server's
  const list = serverList === null ? null : [...serverList, ...demoQuests.filter((q) => questActive(q, today))];
  const activity = useHayya((s) => s.activity);
  const claims = useHayya((s) => s.questClaims);
  const claim = useHayya((s) => s.claimServerQuest);
  const seed = useHayya((s) => s.seedDemoQuests);
  useEffect(() => seed(), [seed]);
  useEffect(() => {
    api<{ quests: QuestLike[] }>("/api/quests")
      .then((r) => setList(r.quests))
      .catch(() => setList([]))
      .finally(() => setToday(dubaiDay.format(new Date())));
  }, []);
  if (!list || list.length === 0) return null;
  return (
    <section id="weekly" className="mt-12 scroll-mt-24">
      <SectionHeader title={tx("This week's quests")} description={tx("Set by the Hayya team. Only what you do between the dates counts.")} />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((q) => {
          const a = QUEST_ACTIVITIES[q.activity];
          const n = Math.min(q.target, (activity[a.tracker] ?? []).filter((x) => { const d = dubaiDay.format(new Date(x.at)); return d >= q.startsOn && d <= q.endsOn; }).length);
          const done = n >= q.target;
          const claimed = claims.includes(q.id);
          return (
            <div key={q.id} className={cx("flex flex-col rounded-3xl border p-4", claimed ? "border-olive-100 bg-olive-50" : "border-saffron-100 bg-white shadow-card")}>
              <div className="flex items-start gap-3">
                <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-2xl", claimed ? "bg-olive-500 text-white" : "bg-saffron-50 text-saffron-500")}>{claimed ? <Check className="h-5 w-5" /> : <Glyph name={a.glyph} className="h-5 w-5" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">{tx(q.title)}</p>
                  <p className="user-text text-[13px] text-ink-2">{tx(q.description)}</p>
                  <p className="mt-0.5 text-[11.5px] text-ink-3">
                    {fmtDate(`${q.startsOn}T12:00:00+04:00`)} – {fmtDate(`${q.endsOn}T12:00:00+04:00`)}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-saffron-50 px-2.5 py-1 text-[12px] font-semibold text-saffron-500">
                  +{q.points} {tx("XP")}
                </span>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <Progress value={n / q.target} tone={done ? "olive" : "saffron"} label={`${n} of ${q.target}`} />
                <span className="shrink-0 text-[12px] font-semibold tabular-nums text-ink-2">
                  {n}/{q.target}
                </span>
              </div>
              {claimed ? (
                <p className="mt-3 text-[13px] font-semibold text-olive-600">{tx("Points added")}</p>
              ) : done ? (
                <Button size="sm" variant="olive" className="mt-3 self-start" onClick={() => claim(q.id, q.title, q.points)}>
                  {tx("Collect {v0} XP", { v0: q.points })}
                </Button>
              ) : (
                <Link href={a.href} className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-terra-600 hover:underline">
                  {tx(a.action)} <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
