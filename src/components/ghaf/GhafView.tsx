"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, FlaskConical, Lock, PawPrint, PenLine, Plus } from "lucide-react";
import { useHayya, currentUserId } from "@/store/useHayya";
import { GHAF_CATEGORIES, displayAuthor, type GhafCategory, type GhafMemory, type GhafStory } from "@/data/ghaf";
import { animals } from "@/data/wildlife";
import { addDays, fallenLeaves, storyForDay, totalLeaves, visitorForDay } from "@/lib/ghafSchedule";
import { cx, fmtDate, fmtDateLong } from "@/lib/format";
import { Badge, Chip, EmptyState, SectionHeader, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { DemoTag, StatusPill } from "@/components/ui/trust";
import { GhafLeaf } from "./GhafLeaf";
import { CompanionAvatar } from "@/components/companion/CompanionAvatar";
import { speciesById } from "@/data/companions";
import { MemoryDialog, StoryDialog, VisitorDialog } from "./StoryDialogs";
import { MemoryForm } from "./MemoryForm";
import { useGhafDay } from "./useGhafDay";
import { tx, txOther } from "@/lib/i18n";

const dayLabel = (key: string) => fmtDateLong(`${key}T12:00:00+04:00`);

export function GhafView() {
  const { day, realDay, qa } = useGhafDay();
  const params = useSearchParams();
  const role = useHayya((s) => s.role);
  const ghaf = useHayya((s) => s.ghaf);
  const memories = useHayya((s) => s.memories);
  const companion = useHayya((s) => s.companion3d[currentUserId(s.role)]);
  const readGhafStory = useHayya((s) => s.readGhafStory);
  const meetVisitor = useHayya((s) => s.meetVisitor);
  const me = currentUserId("member");

  const story = day ? storyForDay(day) : null;
  const visitor = day ? visitorForDay(day) : null;
  const leafRead = !!story && ghaf.read.includes(story.id);

  const [openStory, setOpenStory] = useState<{ story: GhafStory; day: string | null; today: boolean } | null>(null);
  const [openVisitor, setOpenVisitor] = useState(false);
  const [openMemory, setOpenMemory] = useState<GhafMemory | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<GhafMemory | null>(null);
  const [filter, setFilter] = useState<GhafCategory | "All">("All");

  // ?share=1 (from the Play quest) opens the memory form once.
  const share = params.get("share");
  const [seenShare, setSeenShare] = useState<string | null>(null);
  if (share !== seenShare) {
    setSeenShare(share);
    if (share === "1") setFormOpen(true);
  }

  const fallen = useMemo(() => (day ? fallenLeaves(day) : []), [day]);
  const approved = useMemo(() => memories.filter((m) => m.status === "Approved" && m.privacy === "Public after review"), [memories]);
  const mine = useMemo(() => memories.filter((m) => m.submittedBy === me), [memories, me]);

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    fallen.forEach(({ story: s }) => c.set(s.category, (c.get(s.category) ?? 0) + 1));
    approved.forEach((m) => c.set(m.category, (c.get(m.category) ?? 0) + 1));
    return c;
  }, [fallen, approved]);
  const shownLeaves = fallen.filter(({ story: s }) => filter === "All" || s.category === filter);
  const shownMemories = approved.filter((m) => filter === "All" || m.category === filter);

  const openLeaf = (s: GhafStory, d: string | null) => {
    const today = !!d && d === realDay && s.id === (realDay ? storyForDay(realDay).id : "");
    readGhafStory(s.id, today ? realDay : null);
    setOpenStory({ story: s, day: d, today: !!d && d === day && s.id === story?.id });
  };

  const meet = () => {
    if (!visitor) return;
    meetVisitor(visitor.id);
    setOpenVisitor(true);
  };

  return (
    <div className={pageClass}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-terra-600">
            <GhafLeaf className="h-5 w-5" /> {tx("The Ghaf Tree ·")}{" "}
            <span lang="ar" dir="rtl" className="normal-case tracking-normal">
              حكاية غافة
            </span>
          </p>
          <h1 className="mt-1.5 font-display text-[32px] font-semibold leading-[1.1] text-ink sm:text-[40px]">{tx("The Ghaf journal")}</h1>
        </div>
        <DemoTag label="Prototype content" />
      </header>

      {qa && day && (
        <div role="status" className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-saffron-400 bg-saffron-50 px-4 py-3 text-[13.5px] text-ink">
          <FlaskConical className="h-4 w-4 text-saffron-500" />
          <span>
            <strong>{tx("QA date preview:")}</strong> {tx("showing")} {dayLabel(day)}
          </span>
          <Link href="/ghaf/journal" className="ms-auto font-semibold text-terra-600 hover:underline">
            {tx("Back to today")}
          </Link>
        </div>
      )}

      <Link
        href={qa && day ? `/ghaf?date=${day}` : "/ghaf"}
        className="group relative mt-6 block h-[220px] overflow-hidden rounded-[28px] bg-[#141020] text-white sm:h-[280px]"
      >
        <Image src="/ghaf/scene.jpg" alt="" fill sizes="(max-width: 768px) 100vw, 1200px" className="object-cover object-[66%_55%] opacity-70 transition-transform duration-700 group-hover:scale-[1.03]" />
        <span className="absolute inset-0 bg-gradient-to-r from-[#141020]/85 via-[#141020]/40 to-transparent" />
        <span className="absolute inset-y-0 start-0 flex max-w-md flex-col justify-center p-6 sm:p-10">
          <span className="w-fit rounded-sm bg-[#e0ff6a] px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#141020]">{tx("Ghaf mode · 3D")}</span>
          <span className="mt-3 text-[26px] font-semibold uppercase leading-[1.05] sm:text-[34px]">{tx("Walk the desert and collect the leaves")}</span>
          <span className="mt-3 inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.16em]">
            {tx("Enter")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
        </span>
      </Link>

      {/* Today strip */}
      <section aria-label={tx("Today at the Ghaf tree")} className="mt-4 grid divide-y divide-line rounded-[24px] border border-line bg-white md:grid-cols-[1.4fr_1fr_1fr] md:divide-x md:divide-y-0">
        <div className="flex items-start gap-3 p-4 sm:p-5">
          <GhafLeaf className="mt-0.5 h-8 w-8 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-3">{day ? (qa ? tx("Leaf for {v0}", { v0: fmtDate(`${day}T12:00:00+04:00`) }) : tx("Today's leaf · {v0}", { v0: fmtDate(`${day}T12:00:00+04:00`) })) : tx("Today's leaf")}</p>
            {story ? (
              <>
                <p className="mt-0.5 font-display text-[18px] font-semibold leading-snug">{tx(story.title)}</p>
                <p dir="auto" className="text-[14px] text-ink-2">
                  {txOther(story.title, story.titleAr)}
                </p>
                <Button size="sm" className="mt-2.5" variant={leafRead ? "secondary" : "primary"} onClick={() => day && openLeaf(story, day)} icon={leafRead ? <Check className="h-3.5 w-3.5" /> : undefined}>
                  {leafRead ? tx("Read again") : tx("Read today's story")}
                </Button>
              </>
            ) : (
              <div className="mt-2 h-12 w-3/4 animate-pulse rounded-lg bg-sand-100" />
            )}
          </div>
        </div>
        <div className="flex items-start gap-3 p-4 sm:p-5">
          <PawPrint className="mt-1 h-6 w-6 shrink-0 text-terra-500" />
          <div className="min-w-0">
            <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-3">{tx("Today's visitor")}</p>
            {visitor ? (
              <>
                <p className="mt-0.5 font-display text-[18px] font-semibold leading-snug">{tx(visitor.name)}</p>
                <p className="text-[14px] text-ink-2">
                  {txOther(visitor.name, visitor.nameAr)}
                </p>
                <Button size="sm" variant="secondary" className="mt-2.5" onClick={meet}>
                  {ghaf.met.includes(visitor.id) ? tx("See facts") : tx("Meet the visitor")}
                </Button>
              </>
            ) : (
              <div className="mt-2 h-12 w-2/3 animate-pulse rounded-lg bg-sand-100" />
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 p-4 sm:p-5">
          {companion ? (
            <>
              <CompanionAvatar companion={companion} size={80} ring={false} />
              <div className="min-w-0">
                <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-3">{tx("Your companion")}</p>
                <p className="font-semibold">
                  {tx(companion.name)} <span className="font-normal text-ink-3">· {speciesById(companion.speciesId)?.name}</span>
                </p>
                <Link href="/ghaf/companion" className="text-[13px] font-semibold text-terra-600 hover:underline">
                  {tx("Customise")}
                </Link>
              </div>
            </>
          ) : (
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.1em] text-ink-3">{tx("Your companion")}</p>
              <LinkButton href="/ghaf/companion" size="sm" variant="soft" className="mt-2" iconRight={<ArrowRight className="h-3.5 w-3.5" />}>
                {tx("Choose a companion")}
              </LinkButton>
            </div>
          )}
        </div>
      </section>
      <p className="mt-2 text-[12px] text-ink-3">
        {role === "member" && <span>{tx("Stories read:")} {ghaf.read.length} {tx("· Species met:")} {ghaf.met.length} {tx("of")} {animals.length}.</span>}
      </p>

      {/* Archive */}
      <section id="archive" className="mt-12 scroll-mt-24">
        <SectionHeader
          eyebrow={tx("Archive")}
          title={tx("Leaves that have fallen")}
          description={day ? tx("{v0} fallen · {v1} to come", { v0: fallen.length, v1: Math.max(0, totalLeaves - fallen.length) }) : tx("Loading the tree…")}
        />
        <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label={tx("Filter by category")}>
          <Chip active={filter === "All"} onClick={() => setFilter("All")} count={fallen.length + approved.length}>
            {tx("All")}
          </Chip>
          {GHAF_CATEGORIES.filter((c) => counts.get(c)).map((c) => (
            <Chip key={c} active={filter === c} onClick={() => setFilter(c)} count={counts.get(c)}>
              {tx(c)}
            </Chip>
          ))}
        </div>

        {shownLeaves.length === 0 ? (
          <EmptyState icon={<GhafLeaf className="h-6 w-6" />} title={tx("No leaves in this category yet")} />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-[24px] border border-line bg-white">
            {shownLeaves.map(({ day: d, story: s }) => {
              const read = ghaf.read.includes(s.id);
              const isToday = d === day;
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => openLeaf(s, d)} className="flex w-full items-center gap-3 px-3 py-3 text-start hover:bg-sand-50 sm:gap-4 sm:px-4">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sand-100 sm:h-16 sm:w-20">
                      <Image src={s.image} alt="" fill sizes="80px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-3">
                        {isToday ? <Badge tone="terra">{qa ? tx("This day") : tx("Today")}</Badge> : <span>{tx("Fell")} {fmtDate(`${d}T12:00:00+04:00`)}</span>}
                        <span aria-hidden="true">·</span>
                        <span>{tx(s.category)}</span>
                      </span>
                      <span className="mt-0.5 block truncate font-semibold text-ink">{tx(s.title)}</span>
                      <span dir="auto" className="block truncate text-start text-[13px] text-ink-2 sm:text-end">
                        {txOther(s.title, s.titleAr)}
                      </span>
                    </span>
                    <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold", read ? "bg-olive-50 text-olive-600" : "bg-terra-50 text-terra-700")}>{read ? tx("Read") : tx("New")}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {day && totalLeaves - fallen.length > 0 && (
          <p className="mt-3 flex items-center gap-2 text-[13px] text-ink-3">
            <span className="flex -space-x-2" aria-hidden="true">
              {Array.from({ length: Math.min(6, totalLeaves - fallen.length) }, (_, i) => (
                <GhafLeaf key={i} className="h-5 w-5 opacity-40" />
              ))}
            </span>
            {totalLeaves - fallen.length} {tx("to come")}
          </p>
        )}
      </section>

      {/* Community memories */}
      <section id="memories" className="mt-12 scroll-mt-24">
        <SectionHeader
          eyebrow={tx("Community")}
          title={tx("Memories under the tree")}
          action={
            <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => { setEditing(null); setFormOpen(true); }}>
              {tx("Share a memory")}
            </Button>
          }
        />
        {shownMemories.length === 0 ? (
          <EmptyState icon={<PenLine className="h-6 w-6" />} title={tx("No approved memories in this category")} />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {shownMemories.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => setOpenMemory(m)} className="block h-full w-full rounded-[22px] border border-line bg-white p-4 text-start hover:border-sand-400">
                  <span className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-3">
                    {m.kind} · {tx(m.category)}
                    {m.fictional && <DemoTag label="Fictional demo" />}
                  </span>
                  <span className="mt-1 block font-display text-[18px] font-semibold leading-snug">{tx(m.title)}</span>
                  <span className="mt-1 line-clamp-2 block text-[14px] text-ink-2">{tx(m.body)}</span>
                  <span className="mt-2 block text-[12.5px] text-ink-3">— {tx(displayAuthor(m))}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {role === "member" && (
          <div className="mt-8">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-ink-3">{tx("Your submissions")}</h3>
            {mine.length === 0 ? (
              <p className="mt-2 text-[14px] text-ink-2">{tx("Nothing shared yet")}</p>
            ) : (
              <ul className="mt-2 divide-y divide-line rounded-[22px] border border-line bg-white">
                {mine.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-start gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{tx(m.title)}</p>
                      <p className="text-[12.5px] text-ink-3">
                        {m.kind} {tx("· sent")} {fmtDate(m.at)} · {m.privacy === "Moderators only" ? <><Lock className="inline h-3 w-3" /> {tx("moderators only")}</> : tx("public after review")}
                      </p>
                      {m.moderatorNote && <p className="mt-1.5 rounded-xl bg-sand-50 p-2.5 text-[13px] text-ink-2">{tx("Moderator:")} {m.moderatorNote}</p>}
                    </div>
                    <StatusPill status={m.status} />
                    {m.status === "Needs changes" && (
                      <Button size="sm" variant="secondary" onClick={() => { setEditing(m); setFormOpen(true); }}>
                        {tx("Edit and resubmit")}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      <section className="mt-12 flex flex-wrap items-start justify-between gap-4 border-t border-line pb-12 pt-6">
          {day && (
            <details className="mt-4 text-[13px] text-ink-3">
              <summary className="cursor-pointer font-semibold">{tx("For testers: preview another day")}</summary>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link className="rounded-full border border-line px-3 py-1 hover:bg-sand-50" href={`/ghaf/journal?date=${addDays(day, -1)}`}>
                  {tx("Previous day")}
                </Link>
                <Link className="rounded-full border border-line px-3 py-1 hover:bg-sand-50" href={`/ghaf/journal?date=${addDays(day, 1)}`}>
                  {tx("Next day")}
                </Link>
                {qa && (
                  <Link className="rounded-full border border-line px-3 py-1 hover:bg-sand-50" href="/ghaf/journal">
                    {tx("Today")}
                  </Link>
                )}
              </div>
            </details>
          )}
        <Link href="/credits" className="text-[13px] font-semibold text-ink-3 hover:text-ink">{tx("Photo credits")}</Link>
      </section>

      {openStory && <StoryDialog story={openStory.story} day={openStory.day} isToday={openStory.today && !qa} onClose={() => setOpenStory(null)} />}
      {openVisitor && <VisitorDialog animal={visitor} qa={qa} onClose={() => setOpenVisitor(false)} />}
      {openMemory && <MemoryDialog memory={openMemory} onClose={() => setOpenMemory(null)} />}
      {formOpen && <MemoryForm open key={editing?.id ?? "new"} editing={editing} onClose={() => { setFormOpen(false); setEditing(null); }} />}
    </div>
  );
}
