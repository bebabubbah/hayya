"use client";

// Hayya's language layer: English and Arabic with real right-to-left layout.
// The choice persists in localStorage ("hayya-lang") and is applied to <html lang dir> before first paint
// by the inline script in app/layout.tsx, then kept in sync by <LangSync />.

import { useMemo } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { en, type Key } from "./en";
import { ar } from "./ar";
import { arUi } from "./ar-ui";
import { setFormatLang } from "@/lib/format";
import { EMIRATES } from "@/data/uae";

/** Arabic names of the emirates and every listed area (src/data/uae.ts), keyed by their English names. */
const placeAr: Record<string, string> = Object.fromEntries(EMIRATES.flatMap((e) => [[e.id, e.ar] as const, ...e.areas.map((a) => [a.name, a.ar] as const)]));
const placeEn = (key: string) => (key.startsWith("area.") ? key.slice(5) : undefined);

export type Lang = "en" | "ar";
export type { Key };

const dicts: Record<Lang, Record<Key, string>> = { en, ar };

interface LangState {
  lang: Lang;
  setLang: (l: Lang) => void;
}

export const useLang = create<LangState>()(
  persist((set) => ({ lang: "en", setLang: (lang) => set({ lang }) }), {
    name: "hayya-lang",
    storage: createJSONStorage(() => localStorage),
    skipHydration: true,
  }),
);

export const dirOf = (l: Lang) => (l === "ar" ? "rtl" : "ltr");

/** Fill {name} placeholders. */
function fill(s: string, vars?: Record<string, string | number>) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>) {
  const place = dicts[lang][key] ?? en[key] ? undefined : placeEn(key);
  if (place !== undefined) return lang === "ar" ? (placeAr[place] ?? place) : place;
  return fill(dicts[lang][key] ?? en[key] ?? key, vars);
}

/** Arabic plural forms for counts (1, 2, 3–10, 11+). */
export function plural(lang: Lang, n: number, forms: { en: [string, string]; ar: [string, string, string, string] }) {
  if (lang === "en") return `${n} ${n === 1 ? forms.en[0] : forms.en[1]}`;
  const [one, two, few, many] = forms.ar;
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n.toLocaleString("ar-AE")} ${few}`;
  return `${n.toLocaleString("ar-AE")} ${many}`;
}

/**
 * Translate an English interface string written in place in a component: tx("Save").
 * Reads the current language directly; AppShell remounts the page when the language changes,
 * so every tx() call re-runs. Unknown strings show in English.
 */
export function tx(english: string, vars?: Record<string, string | number | null | undefined>): string;
export function tx(english: string | null | undefined, vars?: Record<string, string | number | null | undefined>): string;
export function tx(english: string | null | undefined, vars?: Record<string, string | number | null | undefined>): string {
  if (english == null) return "";
  const l = useLang.getState().lang;
  const v = vars && Object.fromEntries(Object.entries(vars).map(([k, x]) => [k, x ?? ""]));
  return fill(l === "ar" ? (arUi[english] ?? (ar as Record<string, string>)[`val.${english}`] ?? placeAr[english] ?? generated(english) ?? english) : english, v);
}

/** True while the interface is in Arabic (pages remount on a switch, so this is safe in render). */
export const isArNow = () => useLang.getState().lang === "ar";

/** The other-language name for a bilingual label: Arabic in English mode, English in Arabic mode. */
export function txOther(english: string, arabic: string) {
  return useLang.getState().lang === "ar" ? english : arabic;
}

let lowerAr: Map<string, string> | null = null;
/** Arabic for a word or name, ignoring case (generated sentences lower-case category names). */
const arOf = (x: string) => {
  if (arUi[x]) return arUi[x];
  if (!lowerAr) {
    lowerAr = new Map();
    for (const [k, v] of Object.entries(ar as Record<string, string>)) if (k.startsWith("val.")) lowerAr.set(k.slice(4).toLowerCase(), v);
    for (const [k, v] of Object.entries(arUi)) lowerAr.set(k.toLowerCase(), v);
  }
  return lowerAr.get(x.toLowerCase()) ?? x;
};
const joinAr = (a: string[]) => (a.length <= 1 ? a.join("") : `${a.slice(0, -1).join("، ")} و${a[a.length - 1]}`);

/**
 * Arabic for sentences the demo engine builds from parts (src/lib/ai/demo.ts, matchBusinesses),
 * which cannot be looked up whole. Returns undefined when the text is not one of them.
 */
function generated(text: string): string | undefined {
  const none = /^(.+) could support this event\.$/.exec(text);
  if (none) return `${arOf(none[1])} ممكن يدعم هذه الفعالية.`;
  const m = /^(.+?) is a strong match because (.+)\.$/.exec(text);
  if (!m) return undefined;
  const part = /its focus on (.+?) fits an? (.+?) event|it's (\d+) km from the venue|it's within an hour's drive \((\d+) km\)|a home business would gain new customers|it has sponsored community events before \(typically AED ([\d,]+)–([\d,]+)\)/g;
  const parts: string[] = [];
  for (const p of m[2].matchAll(part)) {
    if (p[1]) parts.push(`تركيزه على ${joinAr(p[1].split(", ").map(arOf))} يناسب فعالية ${arOf(p[2])}`);
    else if (p[3]) parts.push(`يبعد ${p[3]} كم عن المكان`);
    else if (p[4]) parts.push(`على بعد أقل من ساعة بالسيارة (${p[4]} كم)`);
    else if (p[5]) parts.push(`رعى فعاليات مجتمعية قبل (عادةً ${p[5]}–${p[6]} درهم)`);
    else parts.push("مشروع منزلي بيكسب زبائن جدد");
  }
  return parts.length ? `${arOf(m[1])} مناسب لأن ${joinAr(parts)}.` : undefined;
}

export function useT() {
  const lang = useLang((s) => s.lang);
  setFormatLang(lang);
  return useMemo(() => {
    const t = (key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars);
    /** Choose between a field's English and Arabic versions (falls back to English). */
    const pick = (enText: string, arText?: string | null) => (lang === "ar" && arText ? arText : enText);
    const num = (n: number) => n.toLocaleString(lang === "ar" ? "ar-AE" : "en-GB");
    const date = (iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
      new Date(iso).toLocaleDateString(lang === "ar" ? "ar-AE" : "en-GB", { timeZone: "Asia/Dubai", ...opts });
    /** Translate a fixed English value (a category, type or status) via its "val.<value>" key; unknown values pass through. */
    const tv = (value: string) => (lang === "ar" ? ((dicts.ar as Record<string, string>)[`val.${value}`] ?? arUi[value] ?? placeAr[value] ?? value) : value);
    return { t, tv, pick, num, date, lang, dir: dirOf(lang), isAr: lang === "ar" };
  }, [lang]);
}

/** Inline script for <head>: apply the saved language before React hydrates (prevents a left-to-right flash). */
export const langBootScript = `try{var s=JSON.parse(localStorage.getItem("hayya-lang")||"{}");var l=s&&s.state&&s.state.lang;if(l==="ar"){document.documentElement.lang="ar";document.documentElement.dir="rtl"}}catch(e){}`;
