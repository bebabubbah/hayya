"use client";

import { useMemo } from "react";
import { Clock, Moon, Sun, Sunrise, Sunset, X } from "lucide-react";
import { dubaiAt, dubaiClock, dubaiMinutes, skyAt, type SkyState } from "@/lib/skyClock";
import { cx } from "@/lib/format";

const glass = "border border-white/10 bg-[#0d0f1a]/60 backdrop-blur-xl";

/** Today's sunrise, solar noon, sunset and a night time, in UAE minutes since midnight. */
export function dayMarks(now: Date) {
  let rise = 390;
  let set = 1050;
  let noon = 720;
  let best = -90;
  let prev = skyAt(dubaiAt(now, 0)).sun.alt;
  for (let m = 5; m < 1440; m += 5) {
    const a = skyAt(dubaiAt(now, m)).sun.alt;
    if (prev < 0 && a >= 0) rise = m;
    if (prev >= 0 && a < 0) set = m;
    if (a > best) {
      best = a;
      noon = m;
    }
    prev = a;
  }
  return { rise, noon, set, night: Math.min(1435, set + 150) };
}

export const fmtMin = (m: number) => {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${h % 12 || 12}:${String(mm).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

export function SkyChip({ sky, preview, label, open, onClick }: { sky: SkyState; preview: boolean; label?: string; open: boolean; onClick: () => void }) {
  const night = sky.sun.alt < -6;
  return (
    <button type="button" onClick={onClick} aria-expanded={open} className={cx("flex h-9 items-center gap-2 rounded-full px-3.5 text-[12px] font-semibold text-white", glass, preview && "border-saffron-400/70 text-saffron-100")}>
      {night ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
      <span className="hidden sm:inline">{label ?? (preview ? "Preview" : "Al Dhafra")} ·</span>
      <span className="tabular-nums">{dubaiClock(sky.date)}</span>
      <span className="hidden text-white/60 md:inline">· {sky.period}</span>
    </button>
  );
}

export function SkyTimePanel({ now, sky, preview, onPreview, onClose, className }: { now: Date; sky: SkyState; preview: number | null; onPreview: (m: number | null) => void; onClose: () => void; className?: string }) {
  const marks = useMemo(() => dayMarks(now), [now]);
  return (
    <div className={cx("w-[min(340px,calc(100vw-32px))] rounded-2xl p-4 text-white", glass, className)} role="dialog" aria-label="Time of day">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/55">{preview === null ? "Live sky over Al Dhafra" : "Preview mode · not the real time"}</p>
          <p className="mt-1 text-[13px] leading-snug text-white/80">
            {preview === null
              ? `It's ${dubaiClock(now)} in the UAE. The sun, moon (${sky.moon.phase.toLowerCase()}, ${Math.round(sky.moon.illum * 100)}% lit) and stars are where they really are right now.`
              : `Showing ${fmtMin(preview)} today. The real clock is ${dubaiClock(now)}.`}
          </p>
        </div>
        <button type="button" onClick={onClose} className="-me-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-white/10" aria-label="Close time panel">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {[
          { l: "Sunrise", m: marks.rise, I: Sunrise },
          { l: "Midday", m: marks.noon, I: Sun },
          { l: "Sunset", m: marks.set, I: Sunset },
          { l: "Night", m: marks.night, I: Moon },
        ].map(({ l, m, I }) => (
          <button key={l} type="button" onClick={() => onPreview(m)} className={cx("flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold", preview === m ? "bg-white text-[#0d0f1a]" : "bg-white/10 hover:bg-white/15")}>
            <I className="h-4 w-4" />
            {l}
          </button>
        ))}
      </div>
      <label className="mt-3 block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55" htmlFor="tod">
        Scrub the day {preview !== null && <span className="normal-case tracking-normal text-saffron-100">· {fmtMin(preview)}</span>}
      </label>
      <input id="tod" type="range" min={0} max={1435} step={5} value={preview ?? dubaiMinutes(now)} onChange={(e) => onPreview(Number(e.target.value))} className="mt-2 w-full accent-saffron-400" />
      <button type="button" disabled={preview === null} onClick={() => onPreview(null)} className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/20 px-3.5 py-1.5 text-[12px] font-semibold disabled:opacity-40">
        <Clock className="h-3.5 w-3.5" /> Back to live time
      </button>
    </div>
  );
}
