"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, BookOpenCheck, CalendarRange, ClipboardList, FilePenLine, FileText, Handshake, HandCoins, Lightbulb, MapPinned, Megaphone, Sparkles, Trash2, Users, Wallet } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { businessById } from "@/data/businesses";
import { templates } from "@/lib/events/categories";
import { canManageEvent } from "@/lib/events/access";
import { cx, fmtDate, timeAgo } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { Badge, Card, EmptyState, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { StatusPill } from "@/components/ui/trust";
import { Photo } from "@/components/ui/Photo";
import { toast } from "@/components/ui/Toast";
import type { HayyaEvent } from "@/lib/types";
import { useViewer } from "@/components/events/hooks";
import { useAttention } from "./EventWorkspace";
import { NewEventLink } from "./CreateEvent";
import { OrganiserCard } from "@/components/profile/OrganiserCard";
import { useDismissed } from "@/components/roles/useDismissed";
import { CommunityIdeas } from "@/components/roles/OrganiserIdeas";

/** Events the signed-in persona organises, newest date first. */
export function useMyEvents() {
  const v = useViewer();
  const events = useHayya((s) => s.events);
  return useMemo(() => events.filter((e) => e.organiserId === v.userId).sort((a, b) => b.start.localeCompare(a.start)), [events, v.userId]);
}

export function OrganiseHub() {
  const v = useViewer();
  const mine = useMyEvents();
  const allDrafts = useHayya((s) => s.drafts);
  const drafts = useMemo(() => allDrafts.filter((d) => d.ownerId === v.userId && !d.eventId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [allDrafts, v.userId]);
  const deleteDraft = useHayya((s) => s.deleteDraft);

  // residents organise only if they choose to: they apply from their profile first
  if (v.role === "member") return <ResidentOrganise />;

  return (
    <div className={pageClass}>
      <OrganiseHeader />
      {v.role === "organiser" && <IdeaHero />}
      {v.role === "organiser" && <CommunityIdeas />}

      {/* Create */}
      <section className="mb-10">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="type-section">{tx("Start something")}</h2>
          <div className="hidden sm:block">
            <NewEventLink />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {templates.map((t) => (
            <Link key={t.id} href={`/organise/new?template=${t.id}`} className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl bg-sand-100 p-3 text-ivory sm:aspect-[16/9] sm:p-4">
              <Photo src={templateImage[t.id] ?? "/images/heritage.jpg"} alt="" sizes="(max-width: 768px) 50vw, 300px" className="transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
              <span className="relative">
                <span className="block font-display text-[16px] font-bold leading-tight sm:text-[19px]">{tx(t.title)}</span>
                <span className="mt-0.5 hidden text-[12.5px] text-white/85 sm:block">{tx(t.blurb)}</span>
              </span>
            </Link>
          ))}
        </div>
        <div className="mt-3 sm:hidden">
          <NewEventLink className="w-full" />
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-10">
          {/* My events */}
          <section>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="type-section">{tx("My events")}</h2>
              {mine.length > 3 && (
                <Link href="/organise/events" className="text-sm font-semibold text-ink-2 hover:text-ink">
                  {tx("See all ({v0})", { v0: mine.length })}
                </Link>
              )}
            </div>
            {mine.length ? (
              <div className="space-y-2">
                {mine.slice(0, 3).map((e) => (
                  <EventRow key={e.id} event={e} />
                ))}
              </div>
            ) : (
              <EmptyState icon={<CalendarRange className="h-5 w-5" />} title={tx("You haven't organised anything yet")} />
            )}
          </section>

          {/* Drafts */}
          <section>
            <h2 className="mb-3 type-section">{tx("Drafts")}</h2>
            {drafts.length ? (
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {drafts.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 px-4 py-3">
                    <FilePenLine className="h-4 w-4 shrink-0 text-ink-3" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{d.form.title || tx("Untitled event")}</span>
                      <span className="text-[12px] text-ink-3">{tx("Step {v0} of 6 · saved {v1}", { v0: d.step + 1, v1: timeAgo(d.updatedAt) })}</span>
                    </span>
                    <LinkButton href={`/organise/new?draft=${d.id}`} size="sm" variant="secondary">
                      {tx("Continue")}
                    </LinkButton>
                    <button
                      type="button"
                      aria-label={tx("Delete draft")}
                      onClick={() => {
                        if (!confirm(tx("Delete this draft? This can't be undone."))) return;
                        deleteDraft(d.id);
                        toast(tx("Draft deleted"), undefined, "info");
                      }}
                      className="rounded-lg p-1.5 text-ink-3 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed border-line-strong px-4 py-5 text-sm text-ink-3">{tx("No drafts")}</p>
            )}
          </section>

          <Collaborations />
        </div>

        <div className="grid content-start gap-10">
          <Resources />
          <YouthPath hasEvent={mine.length > 0} />
        </div>
      </div>
    </div>
  );
}

const templateImage: Record<string, string> = {
  event: "/images/nightmarket.jpg",
  workshop: "/images/workshop.jpg",
  gathering: "/images/dallah.jpg",
  cultural: "/images/sadu.jpg",
  volunteering: "/images/cleanup.jpg",
  youth: "/images/exhibition.jpg",
};

/** The page title with the two main ways in: start an event, or find funding for one. */
function OrganiseHeader() {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="type-page">{tx("Organise")}</h1>
        <p className="mt-1 text-[13.5px] text-ink-2">{tx("Plan events, budgets and partners, and see what the community wants.")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <LinkButton href="/organisers" variant="ghost" icon={<Users className="h-4 w-4" />}>
          {tx("Other organisers")}
        </LinkButton>
        <LinkButton href="/organise/funding" variant="secondary" data-tour="funding-link" icon={<HandCoins className="h-4 w-4" />}>
          {tx("Find funding")}
        </LinkButton>
        <LinkButton href="/organise/new" data-tour="organise-new" icon={<Plus className="h-4 w-4" />}>
          {tx("Organise an event")}
        </LinkButton>
      </div>
    </div>
  );
}

/** Organise for a resident: apply to become an organiser, or suggest an idea for organisers to pick up. */
function ResidentOrganise() {
  return (
    <div className={pageClass}>
      <div className="mb-6">
        <h1 className="type-page">{tx("Organise")}</h1>
        <p className="mt-1 max-w-2xl text-[13.5px] text-ink-2">{tx("Want to run events yourself? Apply to become an organiser. Or suggest an idea and let organisers pick it up.")}</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <OrganiserCard className="h-full" />
        <div className="relative overflow-hidden rounded-2xl bg-night-900 p-5 text-ivory sm:p-6">
          <Photo src="/images/milkyway.jpg" alt="" sizes="(max-width: 1024px) 100vw, 560px" className="opacity-50" />
          <span className="absolute inset-0 bg-gradient-to-t from-night-900/90 to-night-900/30" />
          <div className="relative">
            <p className="flex items-center gap-2 text-[14.5px] font-semibold">
              <Lightbulb className="h-5 w-5 text-saffron-100" /> {tx("Suggest an event idea")}
            </p>
            <p className="mt-1 max-w-md text-[13.5px] text-white/85">{tx("Anonymous: organisers see the idea, never your name or account. A moderator checks it first.")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <LinkButton href="/ideas/new">{tx("Suggest an idea")}</LinkButton>
              <Link href="/ideas" className="inline-flex h-10 items-center rounded-full px-3 text-[13.5px] font-semibold text-white/90 hover:text-white">
                {tx("Your ideas")}
              </Link>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-10">
        <Resources />
      </div>
    </div>
  );
}

const ideaExamples = ["A beach clean-up in Mirfa", "Nabati poetry night in Liwa", "Coding club in Ruwais"];

/** The top of the Organise page: type an idea here and the Co-Pilot opens with a plan already made. */
function IdeaHero() {
  const router = useRouter();
  const [idea, setIdea] = useState("");
  const [tooShort, setTooShort] = useState(false);
  const [dismissed, setDismissed] = useDismissed("organise-idea-box");
  const [drag, setDrag] = useState({ x: 0, dragging: false });
  const start = useRef<number | null>(null);
  const go = (text: string) => {
    if (text.trim().length < 8) {
      setTooShort(true);
      return;
    }
    router.push(`/organise/new?idea=${encodeURIComponent(text.trim())}`);
  };
  if (dismissed === null) return <div className="mb-10 h-6" aria-hidden="true" />;
  if (dismissed) return null;
  const hide = (dir: 1 | -1) => {
    setDrag({ x: dir * (window.innerWidth || 800), dragging: false });
    setTimeout(() => setDismissed(true), 220);
  };
  return (
    <section
      className="relative mb-10 touch-pan-y overflow-hidden rounded-3xl bg-night-900 text-ivory"
      style={{ transform: `translateX(${drag.x}px)`, opacity: 1 - Math.min(0.8, Math.abs(drag.x) / 500), transition: drag.dragging ? "none" : "transform 220ms ease, opacity 220ms ease" }}
      onPointerDown={(e) => {
        // drag from anywhere except the form controls
        if ((e.target as HTMLElement).closest("input,button,a,textarea")) return;
        start.current = e.clientX;
        setDrag({ x: 0, dragging: true });
      }}
      onPointerMove={(e) => {
        if (start.current === null) return;
        setDrag({ x: e.clientX - start.current, dragging: true });
      }}
      onPointerUp={() => {
        if (start.current === null) return;
        start.current = null;
        if (Math.abs(drag.x) > 110) hide(drag.x > 0 ? 1 : -1);
        else setDrag({ x: 0, dragging: false });
      }}
      onPointerCancel={() => {
        start.current = null;
        setDrag({ x: 0, dragging: false });
      }}
    >
      <Photo src="/images/sunset.jpg" alt="" priority sizes="(max-width: 1024px) 100vw, 1100px" className="pointer-events-none opacity-70" />
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-night-900/90 via-night-900/60 to-night-900/10 rtl:bg-gradient-to-l" />
      <button type="button" onClick={() => hide(1)} aria-label={tx("Remove the idea box")} className="absolute end-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur hover:bg-white/25">
        <X className="h-4 w-4" />
      </button>
      <p className="pointer-events-none absolute bottom-3 end-4 z-10 hidden text-[11.5px] text-white/60 sm:block">{tx("Slide it away to remove it")}</p>
      <div className="relative max-w-2xl px-5 py-8 sm:px-8 sm:py-10">
        <h2 className="font-display text-[28px] font-bold leading-[1.1] sm:text-[36px]">{tx("Have an idea?")}</h2>
        <p className="mt-2 max-w-md text-[15px] text-white/85 sm:text-[16px]">{tx("Tell us your idea. Hayya drafts a plan, finds local partners and helps people find it.")}</p>
        <form
          data-tour="idea-box"
          className="mt-6 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            go(idea);
          }}
        >
          <label htmlFor="hero-idea" className="sr-only">
            {tx("Your idea")}
          </label>
          <input
            id="hero-idea"
            value={idea}
            maxLength={400}
            onChange={(e) => {
              setIdea(e.target.value);
              if (tooShort) setTooShort(false);
            }}
            placeholder={tx("What do you want to organise?")}
            aria-invalid={tooShort}
            className="h-12 w-full min-w-0 shrink-0 rounded-full sm:w-auto sm:flex-1 border border-white/20 bg-white px-5 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-terra-400"
          />
          <button type="submit" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-terra-500 px-6 text-[15px] font-bold text-white transition-colors hover:bg-terra-600">
            <Sparkles className="h-4 w-4" /> {tx("Start organising")}
          </button>
        </form>
        {tooShort && <p className="mt-2 text-[13px] font-semibold text-saffron-100">{tx("Write a few words about your idea first, or tap an example.")}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[12.5px] text-white/70">{tx("Try:")}</span>
          {ideaExamples.map((x) => (
            <button key={x} type="button" onClick={() => go(tx(x))} className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[12.5px] text-white backdrop-blur transition-colors hover:bg-white/20">
              {tx(x)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function EventRow({ event }: { event: HayyaEvent }) {
  const regs = useHayya((s) => s.registrations);
  const attention = useAttention(event);
  const attended = regs.filter((r) => r.eventId === event.id && r.attended).length;
  const waiting = regs.filter((r) => r.eventId === event.id && r.status === "Waitlist").length;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-3">
      <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl">
        <Photo src={event.image} alt="" sizes="64px" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={`/organise/events/${event.id}`} className="truncate font-semibold hover:underline">
            {tx(event.title)}
          </Link>
          <StatusPill status={event.status} />
        </div>
        <p className="text-[12.5px] text-ink-3">
          {fmtDate(event.start)} · {tx("{v0}/{v1} RSVPs", { v0: event.registered, v1: event.capacity })}
          {waiting > 0 && ` · ${tx("{v0} waiting", { v0: waiting })}`}
          {attended > 0 && ` · ${tx("{v0} attended", { v0: attended })}`}
        </p>
      </div>
      {attention.length > 0 && <Badge tone="saffron">{tx("{v0} to do", { v0: attention.length })}</Badge>}
      <LinkButton href={`/organise/events/${event.id}`} size="sm" variant="secondary">
        {tx("Manage")}
      </LinkButton>
    </div>
  );
}

function Collaborations() {
  const v = useViewer();
  const all = useHayya((s) => s.collaborations);
  const events = useHayya((s) => s.events);
  const list = useMemo(
    () =>
      all
        .filter((c) => {
          const e = events.find((x) => x.id === c.eventId);
          return !!e && canManageEvent(v, e) && e.organiserId === v.userId && !["Suggested", "Saved", "Dismissed"].includes(c.status);
        })
        .sort((a, b) => (b.history.at(-1)?.at ?? "").localeCompare(a.history.at(-1)?.at ?? "")),
    [all, events, v],
  );
  const waitingOnMe = list.filter((c) => ["Interested", "In discussion", "Countered"].includes(c.status) && c.history.at(-1)?.side === "business");
  const pending = list.filter((c) => ["Sent", "Viewed"].includes(c.status));
  return (
    <section>
      <div className="mb-3 flex items-end justify-between">
        <h2 className="type-section">{tx("Collaborations")}</h2>
        <Link href="/organise/partners" className="text-sm font-semibold text-ink-2 hover:text-ink">
          {tx("Find partners")}
        </Link>
      </div>
      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong px-4 py-5 text-sm text-ink-3">{tx("No proposals yet")}</p>
      ) : (
        <>
          <p className="mb-2 text-[13px] text-ink-2">
            {tx("{v0} to reply · {v1} pending · {v2} accepted", { v0: waitingOnMe.length, v1: pending.length, v2: list.filter((c) => c.status === "Accepted").length })}
          </p>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {list.slice(0, 6).map((c) => {
              const b = businessById(c.businessId);
              const e = events.find((x) => x.id === c.eventId);
              const mineToAnswer = waitingOnMe.includes(c);
              return (
                <li key={c.id}>
                  <Link href={`/proposals/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-sand-50">
                    <Handshake className="h-4 w-4 shrink-0 text-ink-3" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{tx(b?.name ?? "Business")}</span>
                      <span className="block truncate text-[12px] text-ink-3">
                        {tx(e?.title ?? "")} · {tx(c.type)}
                      </span>
                    </span>
                    {mineToAnswer && <span className="h-2 w-2 rounded-full bg-saffron-500" aria-label={tx("Needs your reply")} />}
                    <StatusPill status={c.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

function Resources() {
  const tools = [
    { href: "/organise/funding", icon: HandCoins, title: "Funding opportunities", tone: "bg-terra-500 text-white" },
    { href: "/organise/fundraising", icon: Wallet, title: "Fundraising & support", tone: "bg-saffron-100 text-saffron-500" },
    { href: "/organise/partners", icon: Handshake, title: "Partner directory", tone: "bg-terra-100 text-terra-600" },
    { href: "/organise/events", icon: FileText, title: "Sponsorship proposals", tone: "bg-olive-100 text-olive-600" },
    { href: "/organise/copilot", icon: Sparkles, title: "Event Co-Pilot", tone: "bg-night-700 text-ivory" },
    { href: "/map?filter=places", icon: MapPinned, title: "Places on the map", tone: "bg-sage-100 text-sage-500" },
    { href: "/organise/events", icon: Megaphone, title: "Promotion", tone: "bg-sand-200 text-ink-2" },
  ];
  return (
    <section>
      <h2 className="mb-3 type-section">{tx("Organising tools")}</h2>
      <div className="grid grid-cols-2 gap-2">
        {tools.map((t) => (
          <Link key={t.title} href={t.href} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-3.5 transition-colors hover:border-line-strong hover:bg-sand-50">
            <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", t.tone)}>
              <t.icon className="h-[18px] w-[18px]" />
            </span>
            <span className="text-[14px] font-bold leading-snug">{tx(t.title)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

const path = [
  { icon: Lightbulb, label: "Idea", href: "/organise/copilot" },
  { icon: ClipboardList, label: "Plan", href: "/organise/new" },
  { icon: Wallet, label: "Resources and budget", href: "/organise/fundraising" },
  { icon: Handshake, label: "Collaborators and proposals", href: "/organise/partners" },
  { icon: Users, label: "Volunteers", href: "/organise/events" },
  { icon: Megaphone, label: "Publish and promote", href: "/organise/events" },
  { icon: HandCoins, label: "Manage on the day", href: "/organise/events" },
  { icon: BookOpenCheck, label: "Outcomes and portfolio", href: "/profile" },
];

function YouthPath({ hasEvent }: { hasEvent: boolean }) {
  const v = useViewer();
  return (
    <section>
      <h2 className="mb-3 type-section">{tx("Youth-led organising")}</h2>
      <ol className="relative space-y-1 border-s-2 border-line ps-4">
        {path.map((p, i) => (
          <li key={p.label}>
            <Link href={p.label === "Outcomes and portfolio" ? `/profile/${v.userId}` : p.href} className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-sand-50">
              <span className={cx("flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold", i === 0 || hasEvent ? "bg-ink text-ivory" : "bg-sand-100 text-ink-2")}>{i + 1}</span>
              <p.icon className="h-4 w-4 text-ink-3" />
              {tx(p.label)}
            </Link>
          </li>
        ))}
      </ol>
      <LinkButton href={`/profile/${v.userId}`} variant="ghost" size="sm" className="mt-2">
        {tx("View my organiser portfolio")}
      </LinkButton>
    </section>
  );
}

export function MyEvents() {
  const mine = useMyEvents();
  const upcoming = mine.filter((e) => e.status !== "Completed").reverse();
  const past = mine.filter((e) => e.status === "Completed");
  return (
    <div className={cx(pageClass, "max-w-4xl")}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <h1 className="type-page">{tx("My events")}</h1>
        <NewEventLink />
      </div>
      {mine.length === 0 && (
        <Card className="p-6">
          <EmptyState icon={<CalendarRange className="h-5 w-5" />} title={tx("No events yet")} action={<Button variant="secondary" onClick={() => history.back()}>{tx("Back")}</Button>} />
        </Card>
      )}
      {upcoming.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold text-ink-3">{tx("Upcoming and in review")}</h2>
          <div className="space-y-2">
            {upcoming.map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          </div>
        </section>
      )}
      {past.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-ink-3">{tx("Past")}</h2>
          <div className="space-y-2">
            {past.map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
