"use client";

import { useMemo, useState } from "react";
import { EMIRATES, type Emirate } from "@/data/uae";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, List, MapPin, Search, SlidersHorizontal, Sparkles, Users, X } from "lucide-react";
import { userById } from "@/data/users";
import type { Area, EventCategory, EventFormat, HayyaEvent } from "@/lib/types";
import { DEMO_NOW, aed, cx, dayKey, fmtDateLong, fmtRange, relDays } from "@/lib/format";
import { Badge, Chip, EmptyState, SectionHeader, Tabs, pageClass } from "@/components/ui/primitives";
import { Photo } from "@/components/ui/Photo";
import { LinkButton } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { EventCard, Rail } from "@/components/cards/cards";
import { tx } from "@/lib/i18n";
import { createCategories } from "@/lib/events/categories";
import { dateRange, filterEvents, isFiltering, shelves, type DateFilter, type EventFilters } from "@/lib/events/discover";
import { isUpcoming, usePublicEvents } from "./hooks";

const areaChoices: (Area | Emirate)[] = EMIRATES.flatMap((e) => [e.id, ...e.areas.map((a) => a.name as Area)]);
const dates: { id: DateFilter; label: string }[] = [
  { id: "any", label: "Any date" },
  { id: "today", label: "Today" },
  { id: "tomorrow", label: "Tomorrow" },
  { id: "weekend", label: "This weekend" },
  { id: "week", label: "Next 7 days" },
  { id: "month", label: "Next 30 days" },
];

/** Filters live in the URL so a filtered view can be shared or bookmarked. */
function readFilters(sp: URLSearchParams): EventFilters {
  const pick = <T extends string>(k: string, ok: readonly T[], d: T): T => (ok.includes(sp.get(k) as T) ? (sp.get(k) as T) : d);
  return {
    q: sp.get("q") ?? "",
    category: pick<EventCategory | "All">("category", ["All", ...createCategories], "All"),
    date: pick<DateFilter>("date", dates.map((d) => d.id), "any"),
    area: pick<Area | Emirate | "All">("area", ["All", ...areaChoices], "All"),
    price: pick("price", ["any", "free", "paid"] as const, "any"),
    format: pick<EventFormat | "any">("format", ["any", "In person", "Online", "Hybrid"], "any"),
    available: sp.get("available") === "1",
  };
}

export function EventsView() {
  const sp = useSearchParams();
  const router = useRouter();
  const f = useMemo(() => readFilters(new URLSearchParams(sp.toString())), [sp]);
  const all = usePublicEvents();
  const [view, setView] = useState<"browse" | "calendar">("browse");
  const [moreOpen, setMoreOpen] = useState(false);

  const set = (patch: Partial<EventFilters>) => {
    const next = { ...f, ...patch };
    const p = new URLSearchParams();
    if (next.q) p.set("q", next.q);
    if (next.category !== "All") p.set("category", next.category);
    if (next.date !== "any") p.set("date", next.date);
    if (next.area !== "All") p.set("area", next.area);
    if (next.price !== "any") p.set("price", next.price);
    if (next.format !== "any") p.set("format", next.format);
    if (next.available) p.set("available", "1");
    router.replace(p.size ? `/events?${p}` : "/events", { scroll: false });
  };

  const upcoming = all.filter(isUpcoming);
  const past = all.filter((e) => !isUpcoming(e)).reverse();
  const filtering = isFiltering(f);
  const results = filterEvents(upcoming, f, DEMO_NOW, tx);
  const extra = [f.area !== "All", f.price !== "any", f.format !== "any", f.available].filter(Boolean).length;

  const inRange = (d: DateFilter) => {
    const r = dateRange(d, DEMO_NOW)!;
    return upcoming.filter((e) => dayKey(e.start) <= r[1] && dayKey(e.end) >= r[0]);
  };
  const featured = upcoming.find((e) => e.featured) ?? upcoming[0];

  return (
    <div className={pageClass}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="type-page">{tx("Events")}</h1>
          <p className="mt-1 text-sm text-ink-2">{tx("{v0} upcoming", { v0: upcoming.length })}</p>
        </div>
        <Tabs
          value={view}
          onChange={setView}
          tabs={[
            { id: "browse", label: tx("Browse") },
            { id: "calendar", label: tx("Calendar") },
          ]}
        />
      </div>

      {/* Search and filters */}
      <div className="sticky top-16 z-20 -mx-4 mb-6 border-b border-line bg-ivory/95 px-4 pb-3 pt-1 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0 lg:-mx-8 lg:px-8">
        <div className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">{tx("Search events")}</span>
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <input
              type="search"
              value={f.q}
              onChange={(e) => set({ q: e.target.value })}
              placeholder={tx("Search by name, place or interest")}
              className="h-11 w-full rounded-xl border border-line-strong bg-white ps-9 pe-3 text-[15px] outline-none focus:border-ink"
            />
          </label>
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            className={cx("inline-flex h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold", moreOpen || extra ? "border-ink bg-ink text-ivory" : "border-line-strong bg-white")}
          >
            <SlidersHorizontal className="h-4 w-4" /> <span className="hidden sm:inline">{tx("Filters")}</span>
            {extra > 0 && <span className="tabular-nums">{extra}</span>}
          </button>
        </div>
        <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1">
          {dates.map((d) => (
            <Chip key={d.id} active={f.date === d.id} onClick={() => set({ date: d.id })} className="h-8">
              {tx(d.label)}
            </Chip>
          ))}
        </div>
        {moreOpen && (
          <div className="mt-3 grid gap-3 rounded-2xl border border-line bg-white p-3 sm:grid-cols-2 lg:grid-cols-5">
            <Select label={tx("Category")} value={f.category} onChange={(e) => set({ category: e.target.value as EventCategory | "All" })}>
              <option value="All">{tx("All categories")}</option>
              {createCategories.map((c) => (
                <option key={c} value={c}>{tx(c)}</option>
              ))}
            </Select>
            <Select label={tx("Location")} value={f.area} onChange={(e) => set({ area: e.target.value as Area | Emirate | "All" })}>
              <option value="All">{tx("Anywhere in the UAE")}</option>
              {EMIRATES.map((em) => (
                <optgroup key={em.id} label={tx(em.id)}>
                  <option value={em.id}>{tx("All of {v0}", { v0: tx(em.id) })}</option>
                  {em.areas.map((a) => (
                    <option key={a.name} value={a.name}>{tx(a.name)}</option>
                  ))}
                </optgroup>
              ))}
            </Select>
            <Select label={tx("Price")} value={f.price} onChange={(e) => set({ price: e.target.value as EventFilters["price"] })}>
              <option value="any">{tx("Free or paid")}</option>
              <option value="free">{tx("Free")}</option>
              <option value="paid">{tx("Paid")}</option>
            </Select>
            <Select label={tx("Format")} value={f.format} onChange={(e) => set({ format: e.target.value as EventFormat | "any" })}>
              <option value="any">{tx("Any format")}</option>
              <option value="In person">{tx("In person")}</option>
              <option value="Online">{tx("Online")}</option>
              <option value="Hybrid">{tx("Hybrid")}</option>
            </Select>
            <label className="flex items-center gap-2 self-end rounded-xl border border-line px-3 py-2.5 text-sm font-semibold">
              <input type="checkbox" checked={f.available} onChange={(e) => set({ available: e.target.checked })} className="h-4 w-4 accent-ink" />
              {tx("Places still available")}
            </label>
          </div>
        )}
        {filtering && (
          <button type="button" onClick={() => router.replace("/events", { scroll: false })} className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2 hover:text-ink">
            <X className="h-3.5 w-3.5" /> {tx("Clear filters")}
          </button>
        )}
      </div>

      {view === "calendar" ? (
        <CalendarView events={filtering ? results : upcoming} />
      ) : filtering ? (
        <section>
          <p className="mb-4 text-sm font-semibold text-ink-2">{tx("{v0} event(s) found", { v0: results.length })}</p>
          {results.length ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((e) => (
                <EventCard key={e.id} event={e} layout="wide" />
              ))}
            </div>
          ) : (
            <EmptyState icon={<Search className="h-5 w-5" />} title={tx("No events match")} />
          )}
        </section>
      ) : (
        <>
          {featured && <Featured event={featured} />}
          <Shelf title={tx("Today")} list={inRange("today")} empty={tx("Nothing scheduled for today.")} />
          <Shelf title={tx("This weekend")} list={inRange("weekend")} href="/events?date=weekend" empty={tx("Nothing this weekend.")} />
          <section className="mb-10">
            <SectionHeader title={tx("Coming up")} />
            <DayGroups events={upcoming.slice(0, 8)} />
            {upcoming.length > 8 && (
              <button type="button" onClick={() => set({ date: "month" })} className="mt-4 text-sm font-semibold text-ink underline-offset-2 hover:underline">
                {tx("See all {v0} upcoming events", { v0: upcoming.length })}
              </button>
            )}
          </section>
          {shelves.map((s) => (
            <Shelf key={s.id} title={tx(s.title)} list={upcoming.filter(s.test)} />
          ))}
          {past.length > 0 && (
            <section className="mb-10">
              <SectionHeader title={tx("Recently ended")} />
              <Rail>
                {past.slice(0, 6).map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </Rail>
            </section>
          )}
          <OrganiseNudge />
        </>
      )}
    </div>
  );
}

function Shelf({ title, list, href, empty }: { title: string; list: HayyaEvent[]; href?: string; empty?: string }) {
  if (!list.length && !empty) return null;
  return (
    <section className="mb-10">
      <SectionHeader title={title} href={list.length > 3 ? href : undefined} />
      {list.length ? (
        <Rail>
          {list.map((e) => (
            <EventCard key={e.id} event={e} />
          ))}
        </Rail>
      ) : (
        <p className="rounded-2xl border border-dashed border-line-strong px-4 py-5 text-sm text-ink-3">{empty}</p>
      )}
    </section>
  );
}

function OrganiseNudge() {
  return (
    <section className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center">
      <div>
        <p className="font-semibold">{tx("Can't find what you're looking for?")}</p>
      </div>
      <LinkButton href="/organise/new" variant="dark" icon={<Sparkles className="h-4 w-4" />}>
        {tx("Create an event")}
      </LinkButton>
    </section>
  );
}

function Featured({ event }: { event: HayyaEvent }) {
  const org = userById(event.organiserId);
  return (
    <section className="relative mb-8 overflow-hidden rounded-[28px] bg-night-900 text-ivory">
      <Photo src={event.image} alt={tx(event.title)} sizes="100vw" priority className="opacity-75" />
      <div className="absolute inset-0 bg-gradient-to-r from-night-900 via-night-900/70 to-transparent" />
      <div className="relative max-w-xl p-6 sm:p-10">
        <Badge tone="saffron">{tx("Featured ·")} {relDays(event.start)}</Badge>
        <h2 className="mt-3 font-display text-[34px] font-semibold leading-[1.05] sm:text-[44px]">{tx(event.title)}</h2>
        <p className="mt-3 text-[15px] text-ivory/85">{tx(event.summary)}</p>
        <div className="mt-4 space-y-1 text-[14px] text-ivory/90">
          <p className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-saffron-400" /> {fmtDateLong(event.start)} · {fmtRange(event.start, event.end).split(" · ")[1]}
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-saffron-400" /> {tx(event.venue)}, {tx(event.area)}
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 text-saffron-400" /> {event.registered} {tx("of")} {event.capacity} {tx("going · by")} {tx(org?.name)}
          </p>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <LinkButton href={`/events/${event.id}`} size="lg" variant="secondary">
            {event.price ? tx("Register · {v0}", { v0: aed(event.price) }) : tx("RSVP — it's free")}
          </LinkButton>
          <LinkButton href={`/map?event=${event.id}`} size="lg" variant="ghost" className="text-ivory hover:bg-white/10 hover:text-white">
            {tx("See on map")}
          </LinkButton>
        </div>
      </div>
    </section>
  );
}

function DayGroups({ events }: { events: HayyaEvent[] }) {
  const groups = events.reduce<Record<string, HayyaEvent[]>>((acc, e) => {
    (acc[dayKey(e.start)] ??= []).push(e);
    return acc;
  }, {});
  return (
    <div className="space-y-6">
      {Object.entries(groups).map(([k, evs]) => (
        <div key={k} className="grid gap-3 md:grid-cols-[160px_1fr]">
          <div className="md:pt-3">
            <p className="font-semibold text-ink">{relDays(evs[0].start)}</p>
            <p className="text-[13px] text-ink-3">{fmtDateLong(evs[0].start).replace(/ \d{4}$/, "")}</p>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {evs.map((e) => (
              <EventCard key={e.id} event={e} layout="row" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CalendarView({ events }: { events: HayyaEvent[] }) {
  const [month, setMonth] = useState(() => new Date(2026, 11, 1));
  const [day, setDay] = useState<string | null>(dayKey(DEMO_NOW));
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday-first
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((offset + daysIn) / 7) * 7 }, (_, i) => {
    const d = i - offset + 1;
    return d >= 1 && d <= daysIn ? `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null;
  });
  // Multi-day events appear on every day they run
  const onDay = (k: string) => events.filter((e) => dayKey(e.start) <= k && dayKey(e.end) >= k);
  const selected = day ? onDay(day) : [];
  const label = month.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <div className="rounded-3xl border border-line bg-white p-4 shadow-card sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <button type="button" aria-label={tx("Previous month")} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded-lg p-2 hover:bg-sand-100">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <p className="font-display text-xl font-semibold">{tx(label)}</p>
          <button type="button" aria-label={tx("Next month")} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded-lg p-2 hover:bg-sand-100">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[12px] font-semibold text-ink-3">
          {[tx("Mon"), tx("Tue"), tx("Wed"), tx("Thu"), tx("Fri"), tx("Sat"), tx("Sun")].map((d) => (
            <div key={d} className="py-1">
              {tx(d)}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((k, i) => {
            if (!k) return <div key={i} />;
            const evs = onDay(k);
            const isToday = k === dayKey(DEMO_NOW);
            return (
              <button
                key={k}
                type="button"
                onClick={() => setDay(k)}
                aria-label={tx("{v0}, {v1} events", { v0: k, v1: evs.length })}
                aria-pressed={day === k}
                className={cx(
                  "flex aspect-square flex-col items-center justify-start rounded-xl p-1 text-sm transition-colors sm:aspect-[1.1]",
                  day === k ? "bg-ink text-ivory" : evs.length ? "bg-terra-50 hover:bg-terra-100" : "hover:bg-sand-50",
                  isToday && day !== k && "ring-2 ring-terra-400",
                )}
              >
                <span className="mt-0.5 font-semibold">{Number(k.slice(-2))}</span>
                {evs.length > 0 && (
                  <span className="mt-auto mb-1 flex gap-0.5">
                    {evs.slice(0, 3).map((e) => (
                      <span key={e.id} className={cx("h-1.5 w-1.5 rounded-full", day === k ? "bg-saffron-400" : "bg-terra-500")} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <p className="mb-3 font-semibold">{day ? `${fmtDateLong(`${day}T12:00:00+04:00`)}` : tx("Choose a day")}</p>
        {selected.length ? (
          <div className="space-y-3">
            {selected.map((e) => (
              <EventCard key={e.id} event={e} layout="row" />
            ))}
          </div>
        ) : (
          <EmptyState icon={<List className="h-5 w-5" />} title={tx("Nothing on this day")} />
        )}
      </div>
    </div>
  );
}
