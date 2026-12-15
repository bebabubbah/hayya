// Formatting helpers. All dates render in Gulf Standard Time with a fixed
// locale so server and client output match.

/** The prototype's "today". Relative labels ("in 5 days") are computed from this. */
export const DEMO_NOW = new Date("2026-12-14T12:00:00+04:00");

const TZ = "Asia/Dubai";

// The interface language for dates, prices and distances. Set by useT() (lib/i18n) whenever it renders,
// so formatted values follow the English/Arabic switch. Latin digits are kept in Arabic, as is common in the UAE.
let fmtLang: "en" | "ar" = "en";
const build = (l: "en" | "ar") => {
  const loc = l === "ar" ? "ar-AE-u-nu-latn" : "en-GB";
  return {
    d: new Intl.DateTimeFormat(loc, { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }),
    long: new Intl.DateTimeFormat(loc, { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    t: new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }),
    day: new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric" }),
    mon: new Intl.DateTimeFormat(loc, { timeZone: TZ, month: "short" }),
  };
};
let F = build("en");
export function setFormatLang(l: "en" | "ar") {
  if (l === fmtLang) return;
  fmtLang = l;
  F = build(l);
}
export const getFormatLang = () => fmtLang;
const keyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

export const fmtDate = (iso: string) => F.d.format(new Date(iso));
export const fmtDateLong = (iso: string) => F.long.format(new Date(iso));
export const fmtTime = (iso: string) => F.t.format(new Date(iso));
export const fmtDay = (iso: string) => F.day.format(new Date(iso));
export const fmtMonth = (iso: string) => F.mon.format(new Date(iso)).toUpperCase();
/** YYYY-MM-DD in Gulf time — used to group by day. */
export const dayKey = (iso: string | Date) => keyFmt.format(typeof iso === "string" ? new Date(iso) : iso);

export function fmtRange(start: string, end: string) {
  const sameDay = dayKey(start) === dayKey(end) || new Date(end).getTime() - new Date(start).getTime() < 12 * 3600e3;
  if (sameDay) return `${fmtDate(start)} · ${fmtTime(start)}–${fmtTime(end)}`;
  return `${fmtDate(start)} – ${fmtDate(end)} · ${fmtLang === "ar" ? "من" : "from"} ${fmtTime(start)}`;
}

export function relDays(iso: string, now = DEMO_NOW) {
  const diff = Math.round((new Date(dayKey(iso)).getTime() - new Date(dayKey(now)).getTime()) / 86400e3);
  if (fmtLang === "ar") {
    const rtf = new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" });
    return Math.abs(diff) < 7 ? rtf.format(diff, "day") : rtf.format(Math.round(diff / 7), "week");
  }
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return `In ${diff} days`;
  if (diff < 0) return `${-diff} days ago`;
  return `In ${Math.round(diff / 7)} week${Math.round(diff / 7) > 1 ? "s" : ""}`;
}

export function timeAgo(iso: string, now = DEMO_NOW): string {
  if (fmtLang === "ar") return timeAgoIn(iso, "ar", now);
  const real = Date.parse(iso);
  const ms = Math.max(0, now.getTime() - real);
  const m = Math.round(ms / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return fmtDate(iso);
}

/** Relative time in English or Arabic (uses the same demo clock as timeAgo). */
export function timeAgoIn(iso: string, lang: "en" | "ar", now = DEMO_NOW): string {
  if (lang === "en") return timeAgo(iso, now);
  const ms = Math.max(0, now.getTime() - Date.parse(iso));
  const m = Math.round(ms / 60000);
  const rtf = new Intl.RelativeTimeFormat("ar", { numeric: "auto" });
  if (m < 1) return "الآن";
  if (m < 60) return rtf.format(-m, "minute");
  const h = Math.round(m / 60);
  if (h < 24) return rtf.format(-h, "hour");
  const d = Math.round(h / 24);
  if (d < 7) return rtf.format(-d, "day");
  return new Date(iso).toLocaleDateString("ar-AE", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dubai" });
}

export const aed = (n: number) => (fmtLang === "ar" ? `${n.toLocaleString("en-US")} درهم` : `AED ${n.toLocaleString("en-US")}`);

export function distanceKm(a: [number, number], b: [number, number]) {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

/** Demo "you are here": Madinat Zayed town centre. */
export const HOME: [number, number] = [23.652, 53.7046];
export const fmtKm = (km: number) => {
  const ar = fmtLang === "ar";
  return km < 1 ? `${Math.round(km * 1000)} ${ar ? "م" : "m"}` : `${km < 10 ? km.toFixed(1) : Math.round(km)} ${ar ? "كم" : "km"}`;
};
export const kmFromHome = (c: [number, number]) => fmtKm(distanceKm(HOME, c));

export const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
