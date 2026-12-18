// Event discovery filters. Dates are compared as calendar days in Asia/Dubai.
// The UAE weekend is Saturday and Sunday.

import type { Area, EventCategory, EventFormat, HayyaEvent } from "../types";
import { emirateOfArea, type Emirate } from "../../data/uae.ts";

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" });
const wdFmt = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dubai", weekday: "short" });

export const dubaiDay = (d: string | Date) => dayFmt.format(typeof d === "string" ? new Date(d) : d);
const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00+04:00`);
  d.setUTCDate(d.getUTCDate() + n);
  return dubaiDay(d);
};
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Does the event run on any day in [from, to] (inclusive, Dubai calendar days)? */
export const overlaps = (e: Pick<HayyaEvent, "start" | "end">, from: string, to: string) => dubaiDay(e.start) <= to && dubaiDay(e.end) >= from;

/** The coming weekend: this Saturday–Sunday, or the current one if today is Saturday or Sunday. */
export function weekendOf(now: Date): [string, string] {
  const today = dubaiDay(now);
  const wd = WD.indexOf(wdFmt.format(now));
  if (wd === 6) return [today, addDays(today, 1)];
  if (wd === 0) return [today, today];
  return [addDays(today, 6 - wd), addDays(today, 7 - wd)];
}

export type DateFilter = "any" | "today" | "tomorrow" | "weekend" | "week" | "month";

export function dateRange(f: DateFilter, now: Date): [string, string] | null {
  const today = dubaiDay(now);
  if (f === "today") return [today, today];
  if (f === "tomorrow") return [addDays(today, 1), addDays(today, 1)];
  if (f === "weekend") return weekendOf(now);
  if (f === "week") return [today, addDays(today, 6)];
  if (f === "month") return [today, addDays(today, 30)];
  return null;
}

export interface EventFilters {
  q: string;
  category: EventCategory | "All";
  date: DateFilter;
  /** A town or area, a whole emirate, or everywhere. */
  area: Area | Emirate | "All";
  price: "any" | "free" | "paid";
  format: EventFormat | "any";
  /** only events that still have places (or a waiting list) */
  available: boolean;
}

export const noFilters: EventFilters = { q: "", category: "All", date: "any", area: "All", price: "any", format: "any", available: false };

export const formatOf = (e: Pick<HayyaEvent, "format">): EventFormat => e.format ?? "In person";

export function isFiltering(f: EventFilters) {
  return f.q.trim() !== "" || f.category !== "All" || f.date !== "any" || f.area !== "All" || f.price !== "any" || f.format !== "any" || f.available;
}

export function filterEvents(list: HayyaEvent[], f: EventFilters, now: Date, translate: (s: string) => string = (s) => s) {
  const range = dateRange(f.date, now);
  const words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((e) => {
    if (f.category !== "All" && e.category !== f.category) return false;
    if (f.area !== "All" && e.area !== f.area && emirateOfArea(e.area) !== f.area) return false;
    if (f.price === "free" && e.price > 0) return false;
    if (f.price === "paid" && e.price === 0) return false;
    if (f.format !== "any" && formatOf(e) !== f.format) return false;
    if (f.available && e.registered >= e.capacity && !e.waitlist) return false;
    if (range && !overlaps(e, range[0], range[1])) return false;
    if (words.length) {
      const hay = `${e.title} ${translate(e.title)} ${e.summary} ${e.venue} ${translate(e.venue)} ${e.area} ${translate(e.area)} ${e.category} ${translate(e.category)} ${e.tags.join(" ")}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
}

/** Themed shelves on the Events page. */
export const shelves: { id: string; title: string; test: (e: HayyaEvent) => boolean }[] = [
  { id: "workshops", title: "Community workshops", test: (e) => e.category === "Workshops" || e.tags.includes("workshop") },
  { id: "youth", title: "Youth activities", test: (e) => e.category === "Youth" || e.category === "Entrepreneurship" || e.tags.includes("youth") },
  { id: "culture", title: "Cultural events", test: (e) => e.category === "Culture & heritage" },
  { id: "family", title: "Family activities", test: (e) => e.familyFriendly || e.category === "Family" },
  { id: "outdoors", title: "Outdoor experiences", test: (e) => ["Outdoors", "Sports", "Photography", "Sustainability"].includes(e.category) },
];

/** "+30 min" (a Co-Pilot offset) → "17:30" from the event's start time ("HH:MM"). Other values are returned unchanged. */
export function clockTime(at: string, start: string): string {
  const m = /^\+\s*(\d{1,3})\s*min$/i.exec(at.trim());
  const s = /^(\d{1,2}):(\d{2})$/.exec(start.trim());
  if (!m || !s) return at;
  const total = Number(s[1]) * 60 + Number(s[2]) + Number(m[1]);
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
