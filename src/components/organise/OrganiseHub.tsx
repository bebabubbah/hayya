"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, BookOpenCheck, CalendarRange, ClipboardList, FilePenLine, FileText, Handshake, HandCoins, Lightbulb, MapPinned, Megaphone, Sparkles, Trash2, Users, Wallet } from "lucide-react";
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

  return (
    <div className={pageClass}>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[30px] font-semibold tracking-tight sm:text-[34px]">{tx("Organise")}</h1>
        </div>
        <NewEventLink />
      </div>

      {/* Create */}
      <section className="mb-10">
        <h2 className="mb-3 font-display text-xl font-semibold">{tx("Start something")}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Link href="/organise/copilot" className="group col-span-2 flex flex-col justify-between rounded-2xl bg-ink p-4 text-ivory md:col-span-1 md:row-span-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
              <Lightbulb className="h-4 w-4" />
            </span>
            <span className="mt-6">
              <span className="block font-display text-[20px] font-semibold leading-tight">{tx("Start from an idea")}</span>
              <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold">
                {tx("Open Co-Pilot")} <ArrowRight className="h-4 w-4" />
              </span>
            </span>
          </Link>
          {templates.map((t) => (
            <Link key={t.id} href={`/organise/new?template=${t.id}`} className="rounded-2xl border border-line bg-white p-4 transition-shadow hover:shadow-card">
              <p className="font-semibold">{tx(t.title)}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid content-start gap-10">
          {/* My events */}
          <section>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="font-display text-xl font-semibold">{tx("My events")}</h2>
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
            <h2 className="mb-3 font-display text-xl font-semibold">{tx("Drafts")}</h2>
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
        <h2 className="font-display text-xl font-semibold">{tx("Collaborations")}</h2>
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
    { href: "/organise/fundraising", icon: Wallet, title: "Fundraising & support" },
    { href: "/organise/partners", icon: Handshake, title: "Partner directory" },
    { href: "/organise/events", icon: FileText, title: "Sponsorship proposals" },
    { href: "/organise/copilot", icon: Sparkles, title: "Event Co-Pilot" },
    { href: "/map?filter=places", icon: MapPinned, title: "Places on the map" },
    { href: "/organise/events", icon: Megaphone, title: "Promotion" },
  ];
  return (
    <section>
      <h2 className="mb-3 font-display text-xl font-semibold">{tx("Organising tools")}</h2>
      <div className="grid gap-2">
        {tools.map((t) => (
          <Link key={t.title} href={t.href} className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 transition-shadow hover:shadow-card">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand-100">
              <t.icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold">{tx(t.title)}</span>
            </span>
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
      <h2 className="mb-3 font-display text-xl font-semibold">{tx("Youth-led organising")}</h2>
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
        <h1 className="font-display text-[30px] font-semibold tracking-tight">{tx("My events")}</h1>
        <NewEventLink />
      </div>
      {mine.length === 0 && (
        <Card className="p-6">
          <EmptyState icon={<CalendarRange className="h-5 w-5" />} title={tx("No events yet")} action={<Button variant="secondary" onClick={() => history.back()}>{tx("Back")}</Button>} />
        </Card>
      )}
      {upcoming.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-ink-3">{tx("Upcoming and in review")}</h2>
          <div className="space-y-2">
            {upcoming.map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          </div>
        </section>
      )}
      {past.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-ink-3">{tx("Past")}</h2>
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
