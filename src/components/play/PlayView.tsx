"use client";

import { ServerQuests } from "./ServerQuests";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Check, Gift, Lock, Sparkles, Trophy } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { badges, leaderboardFriends, levelFor, levels, quests, rewards, stamps } from "@/data/play";
import { businessById } from "@/data/businesses";
import { demoAccounts, users, userById } from "@/data/users";
import { placeById } from "@/data/places";
import type { Stamp } from "@/lib/types";
import { cx, fmtDate, timeAgo } from "@/lib/format";
import { Avatar, Badge as Pill, PageHeader, Progress, SectionHeader, Tabs, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Glyph } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { DemoTag } from "@/components/ui/trust";
import { toast } from "@/components/ui/Toast";
import { StampArt } from "./StampArt";
import { tx } from "@/lib/i18n";

const collections: Stamp["collection"][] = ["Desert & Sky", "Heritage", "Coast", "Local Makers", "Community", "Ghaf Tree"];
type Board = "friends" | "community" | "organisers";

export function PlayView() {
  const s = useHayya();
  const me = userById(demoAccounts.member.userId)!;
  const [stampOpen, setStampOpen] = useState<Stamp | null>(null);
  const [board, setBoard] = useState<Board>("friends");
  const [code, setCode] = useState<{ title: string; code: string } | null>(null);
  const lvl = levelFor(s.xp);
  const points = s.xp - s.spent;
  const earned = (id: string) => s.stampsEarned.find((x) => x.stampId === id);

  const badgeState = useMemo(() => {
    const has = (ids: string[]) => ids.every((id) => s.stampsEarned.some((x) => x.stampId === id));
    const inCollection = (c: Stamp["collection"]) => stamps.filter((x) => x.collection === c).map((x) => x.id);
    const nightCheckins = s.checkins.filter((id) => s.events.find((e) => e.id === id)?.tags.includes("evening") || ["ev-geminids", "ev-stargazing", "ev-cinema"].includes(id)).length;
    const gems = s.saved.places.filter((id) => placeById(id)?.gem).length;
    const approvedSightings = s.sightings.filter((x) => x.submittedBy === me.id && x.status === "Approved").length;
    const published = s.stampsEarned.some((x) => x.stampId === "st-host");
    const accepted = s.collaborations.some((c) => c.status === "Accepted");
    const progress: Record<string, [number, number]> = {
      "bd-first": [Math.min(1, s.saved.places.length + s.checkins.length), 1],
      "bd-supporter": [s.supportedBusinesses.length, 3],
      "bd-explorer": [s.checkins.length, 3],
      "bd-contributor": [approvedSightings, 1],
      "bd-organiser": [published ? 1 : 0, 1],
      "bd-culture": [inCollection("Heritage").filter((id) => has([id])).length, inCollection("Heritage").length],
      "bd-gem": [gems, 5],
      "bd-night": [nightCheckins, 2],
      "bd-coast": [inCollection("Coast").filter((id) => has([id])).length, inCollection("Coast").length],
      "bd-connector": [accepted ? 1 : 0, 1],
      "bd-quest": [s.questsDone.length, 3],
      "bd-storyteller": [Math.min(s.ghaf.read.length, 10), 10],
      "bd-naturalist": [Math.min(s.ghaf.met.length, 9), 9],
      "bd-trail": [Math.min(s.xp, 1500), 1500],
    };
    return progress;
  }, [s, me.id]);

  const boardRows = useMemo(() => {
    const pool =
      board === "friends"
        ? leaderboardFriends.map((id) => userById(id)!).filter(Boolean)
        : board === "community"
          ? users.filter((u) => u.role === "member" && u.id !== me.id)
          : users.filter((u) => u.role === "organiser");
    const rows = pool.map((u) => ({ id: u.id, name: u.name, color: u.color, xp: u.xp, you: false, area: u.area }));
    if (board !== "organisers") rows.push({ id: me.id, name: me.name, color: me.color, xp: s.xp, you: true, area: me.area });
    return rows.sort((a, b) => b.xp - a.xp);
  }, [board, me, s.xp]);

  const earnedBadges = badges.filter((b) => badgeState[b.id][0] >= badgeState[b.id][1]).length;

  return (
    <div className={pageClass}>
      <PageHeader eyebrow={tx("Play")} title={tx("Your Hayya passport")} actions={<DemoTag label="Demo rewards" />} />

      {/* Level card */}
      <section className="grain relative overflow-hidden rounded-[28px] bg-night-900 p-6 text-white shadow-lift sm:p-8">
        <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="text-[13px] font-semibold text-saffron-400">{tx("Level")} {lvl.index + 1}</p>
            <h2 className="mt-1 font-display text-4xl font-semibold">{tx(lvl.current.name)}</h2>
            <p className="mt-1 text-white/70">
              {s.xp.toLocaleString()} {tx("XP")}{lvl.next ? ` · ${tx("{v0} XP to {v1}", { v0: (lvl.next.min - s.xp).toLocaleString(), v1: tx(lvl.next.name) })}` : tx(" · top level reached")}
            </p>
            <div className="mt-4 max-w-md">
              <div className="h-2.5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-saffron-400 transition-[width] duration-700" style={{ width: `${Math.round(lvl.progress * 100)}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-[11.5px] text-white/50">
                {levels.map((l) => (
                  <span key={l.name} className={cx(l.name === lvl.current.name && "font-bold text-white")}>
                    {tx(l.name)}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              [s.stampsEarned.length, tx("Stamps")],
              [earnedBadges, tx("Badges")],
              [points, tx("Points")],
            ].map(([v, l]) => (
              <div key={l} className="rounded-2xl bg-white/10 px-4 py-3">
                <p className="text-2xl font-bold tabular-nums">{v}</p>
                <p className="text-[12px] text-white/60">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ServerQuests />

      {/* Quests */}
      <section id="quests" className="mt-12 scroll-mt-24">
        <SectionHeader eyebrow={tx("This week")} title={tx("Weekly quests")} />
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {quests.map((q) => {
            const done = s.questsDone.includes(q.id);
            const n = Math.min(q.target, (s.questLog[q.id] ?? []).length);
            return (
              <div key={q.id} className={cx("flex flex-col rounded-3xl border p-4", done ? "border-olive-100 bg-olive-50" : "border-line bg-white shadow-card")}>
                <div className="flex items-start gap-3">
                  <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-2xl", done ? "bg-olive-500 text-white" : "bg-terra-50 text-terra-600")}>{done ? <Check className="h-5 w-5" /> : <Glyph name={q.glyph} className="h-5 w-5" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{tx(q.title)}</p>
                    <p className="text-[13px] text-ink-2">{tx(q.description)}</p>
                  </div>
                  <Pill tone={done ? "olive" : "saffron"}>+{q.xp} {tx("XP")}</Pill>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <Progress value={n / q.target} tone={done ? "olive" : "terra"} label={`${n} of ${q.target}`} />
                  <span className="shrink-0 text-[12px] font-semibold tabular-nums text-ink-2">
                    {n}/{q.target}
                  </span>
                </div>
                {!done && (
                  <Link href={q.href} className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-terra-600 hover:underline">
                    {tx(q.action)} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Passport */}
      <section className="mt-12">
        <SectionHeader eyebrow={tx("Passport")} title={tx("Stamp collection")} description={tx("{v0} of {v1} collected", { v0: s.stampsEarned.length, v1: stamps.length })} />
        <div className="space-y-8">
          {collections.map((c) => (
            <div key={c}>
              <h3 className="mb-3 text-[13px] font-semibold text-ink-3">{tx(c)}</h3>
              <div className="flex flex-wrap gap-4">
                {stamps
                  .filter((st) => st.collection === c)
                  .map((st) => {
                    const got = earned(st.id);
                    return (
                      <button key={st.id} type="button" onClick={() => setStampOpen(st)} className="group w-[112px] text-center focus-visible:outline-none" aria-label={`${tx(st.name)}${got ? tx(", collected") : tx(", locked")}`}>
                        <span className="block transition-transform group-hover:-translate-y-1 group-focus-visible:-translate-y-1">
                          <StampArt stamp={st} size={104} locked={!got} className="mx-auto" />
                        </span>
                        <span className="mt-1.5 block text-[12.5px] font-semibold leading-tight">{tx(st.name)}</span>
                        <span className="block text-[11px] text-ink-3">{got ? fmtDate(got.at) : tx(st.rarity)}</span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        {/* Badges */}
        <section>
          <SectionHeader eyebrow={tx("Achievements")} title={tx("Badges")} description={tx("{v0} of {v1} earned", { v0: earnedBadges, v1: badges.length })} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {badges.map((b) => {
              const [n, t] = badgeState[b.id];
              const got = n >= t;
              return (
                <div key={b.id} className={cx("rounded-2xl border p-3", got ? "border-saffron-100 bg-saffron-50" : "border-line bg-white")}>
                  <span className={cx("grid h-10 w-10 place-items-center rounded-full", got ? "bg-saffron-400 text-white" : "bg-sand-100 text-ink-3")}>{got ? <Glyph name={b.glyph} className="h-5 w-5" /> : <Lock className="h-4 w-4" />}</span>
                  <p className="mt-2 text-[13.5px] font-semibold leading-tight">{tx(b.name)}</p>
                  <p className="text-[11.5px] text-ink-2">{tx(got ? b.description : b.requirement)}</p>
                  {!got && t > 1 && <Progress className="mt-2" value={n / t} tone="saffron" label={`${n} of ${t}`} />}
                </div>
              );
            })}
          </div>
        </section>

        {/* Leaderboard */}
        <section>
          <SectionHeader eyebrow={tx("Leaderboards")} title={tx("Who's out exploring")} action={<DemoTag label="Fictional demo community members" />} />
          <Tabs
            value={board}
            onChange={setBoard}
            tabs={[
              { id: "friends", label: "Friends" },
              { id: "community", label: "Al Dhafra" },
              { id: "organisers", label: "Organisers" },
            ]}
          />
          <ol className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white">
            {boardRows.map((r, i) => (
              <li key={r.id} className={cx("flex items-center gap-3 px-4 py-3", r.you && "bg-terra-50/60")}>
                <span className={cx("w-6 text-center font-bold tabular-nums", i === 0 ? "text-saffron-500" : "text-ink-3")}>{i === 0 ? <Trophy className="mx-auto h-4 w-4" /> : i + 1}</span>
                <Avatar name={r.name} color={r.color} size={34} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold">
                    {tx(r.name)}
                    {r.you && <span className="ms-1.5 text-[12px] font-normal text-terra-600">{tx("(you)")}</span>}
                  </p>
                  <p className="text-[12px] text-ink-3">{tx(r.area)}</p>
                </div>
                <span className="font-semibold tabular-nums">{r.xp.toLocaleString()} {tx("XP")}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_380px]">
        {/* Rewards */}
        <section>
          <SectionHeader eyebrow={tx("Rewards")} title={tx("Spend your points")} description={tx("You have {v0} points", { v0: points.toLocaleString() })} action={<DemoTag label="Demo rewards from fictional businesses" />} />
          <div className="grid gap-3 sm:grid-cols-2">
            {rewards.map((r) => {
              const b = businessById(r.businessId);
              const got = s.redeemed.find((x) => x.rewardId === r.id);
              return (
                <div key={r.id} className="flex flex-col rounded-2xl border border-line bg-white p-4 shadow-card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold">{tx(r.title)}</p>
                      <p className="text-[12.5px] text-ink-2">
                        {tx(b?.name)} · {tx(r.detail)}
                      </p>
                    </div>
                    <Gift className="h-5 w-5 shrink-0 text-terra-500" />
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="text-[13px] font-bold tabular-nums">{r.cost} {tx("pts")}</span>
                    {got ? (
                      <Button size="sm" variant="soft" onClick={() => setCode({ title: r.title, code: got.code })}>
                        {tx("Show code")}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        disabled={points < r.cost}
                        onClick={() => {
                          const c = s.redeem(r.id, r.cost);
                          if (c) setCode({ title: r.title, code: c });
                          else toast(tx("Not enough points"), undefined, "info");
                        }}
                      >
                        {points < r.cost ? tx("Need {v0} more", { v0: r.cost - points }) : tx("Redeem")}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* XP log */}
        <section>
          <SectionHeader eyebrow={tx("Activity")} title={tx("Recent XP")} />
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {s.xpLog.slice(0, 10).map((l, i) => (
              <li key={i} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13.5px]">
                <div className="min-w-0">
                  <p className="truncate">{logLabel(l.label)}</p>
                  <p className="text-[11.5px] text-ink-3">{timeAgo(l.at)}</p>
                </div>
                <span className="shrink-0 font-semibold text-olive-600">+{l.amount}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Modal open={!!stampOpen} onClose={() => setStampOpen(null)} title={tx(stampOpen?.name)} description={stampOpen ? `${tx(stampOpen.collection)} · ${tx(stampOpen.rarity)}` : null} size="sm">
        {stampOpen && (
          <div className="text-center">
            <StampArt stamp={stampOpen} size={160} locked={!earned(stampOpen.id)} className="mx-auto" />
            <p className="mt-4 text-[14px] text-ink-2">{tx(stampOpen.description)}</p>
            <p className="mt-3 rounded-xl bg-sand-50 p-3 text-[13px]">
              {earned(stampOpen.id) ? (
                <>
                  <Sparkles className="me-1 inline h-4 w-4 text-saffron-500" /> {tx("Collected")} {fmtDate(earned(stampOpen.id)!.at)}
                </>
              ) : (
                <>{tx("How to earn:")} {tx(stampOpen.source.label)}</>
              )}
            </p>
            {!earned(stampOpen.id) && stampOpen.source.id && (
              <LinkButton
                className="mt-4"
                size="sm"
                href={stampOpen.source.kind === "event" ? `/events/${stampOpen.source.id}` : stampOpen.source.kind === "business" ? `/market/store/${stampOpen.source.id}` : `/map?place=${stampOpen.source.id}`}
              >
                {tx("Go there")}
              </LinkButton>
            )}
          </div>
        )}
      </Modal>

      <Modal open={!!code} onClose={() => setCode(null)} title={tx("Reward redeemed")} size="sm">
        {code && (
          <div className="text-center">
            <p className="text-[14px] text-ink-2">{tx(code.title)}</p>
            <p className="mx-auto mt-4 w-fit rounded-2xl border-2 border-dashed border-terra-200 bg-terra-50 px-6 py-4 font-mono text-2xl font-bold tracking-widest">{code.code}</p>
            <p className="mt-4"><DemoTag label="Not valid at real businesses" /></p>
          </div>
        )}
      </Modal>
    </div>
  );
}

/** XP log lines are stored in English ("Checked in: Geminids Meteor Watch"); translate the fixed prefix only. */
function logLabel(label: string) {
  const m = label.match(/^([^:]+): (.+)$/);
  if (m) return `${tx(m[1])}: ${tx(m[2])}`;
  const s = label.match(/^(Supported|Collected|Redeemed|Visited) (.+)$/);
  if (s) return `${tx(s[1])} ${tx(s[2])}`;
  return tx(label);
}
