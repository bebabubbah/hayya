"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ChevronDown, Info, Volume2, VolumeX, X } from "lucide-react";
import { chapters, progressOf, TOTAL_CHAPTER_WEIGHT, type Chapter, type Feature } from "@/data/journey";
import { markIntroSeen } from "@/lib/intro";
import { JourneySignIn } from "./JourneySignIn";
import { dubaiAt, dubaiClock, skyAt, type SkyState } from "@/lib/skyClock";
import { SkyChip, SkyTimePanel } from "./SkyTime";
import { cx } from "@/lib/format";
import type { JourneyApi, JourneyFrame } from "./world/journeyEngine";
import type { JourneySound } from "./world/journeySound";
import { tx, txOther } from "@/lib/i18n";

type Phase = "loading" | "ready" | "entered" | "unsupported";
type Panel = { kind: "feature"; chapter: Chapter; feature: Feature } | { kind: "chapter"; chapter: Chapter } | null;

const rmQuery = "(prefers-reduced-motion: reduce)";
const subscribeRM = (cb: () => void) => {
  const m = window.matchMedia(rmQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useReducedMotion = () => useSyncExternalStore(subscribeRM, () => window.matchMedia(rmQuery).matches, () => false);

const glass = "border border-white/10 bg-[#0d0f1a]/60 backdrop-blur-xl";
const SCROLL_VH = 190; // scroll length per unit of chapter weight
const LAST = chapters.length - 1;

export function JourneyExperience() {
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<JourneyApi | null>(null);
  const soundRef = useRef<JourneySound | null>(null);
  const pendingStart = useRef(false);
  const titleRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const frameState = useRef<{ chapter: number; final: boolean; skyAt: number; mixAt: number; focus: string | null }>({ chapter: -1, final: false, skyAt: 0, mixAt: 0, focus: null });
  const onFrameRef = useRef<((f: JourneyFrame) => void) | null>(null);

  const [phase, setPhase] = useState<Phase>("loading");
  const [load, setLoad] = useState(0);
  const [chapter, setChapter] = useState(0);
  const [final, setFinal] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [panel, setPanel] = useState<Panel>(null);
  const [timeOpen, setTimeOpen] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [sky, setSky] = useState<{ st: SkyState; timeLapse: boolean } | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [signIn, setSignIn] = useState(false);

  // seeing the journey once is enough: next time Hayya opens straight on the app
  useEffect(() => markIntroSeen(), []);


  // lock the page behind the journey
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // live clock (for the loader and the time panel)
  useEffect(() => {
    const tick = () => setNow(new Date());
    queueMicrotask(tick);
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, []);

  // build the world
  useEffect(() => {
    const canvas = canvasRef.current;
    const input = scrollRef.current;
    if (!canvas || !input) return;
    let cancelled = false;
    let api: JourneyApi | null = null;
    if (!document.createElement("canvas").getContext("webgl2")) {
      queueMicrotask(() => setPhase("unsupported"));
      return;
    }
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const hi = !coarse && window.innerWidth > 820 && (navigator.hardwareConcurrency ?? 8) >= 4;
    queueMicrotask(() => {
      setPhase("loading");
      setLoad(0);
    });
    import("./world/journeyEngine")
      .then(({ createJourney }) =>
        createJourney(canvas, input, {
          quality: hi ? "high" : "low",
          reducedMotion: reduced,
          onLoad: (p) => !cancelled && setLoad(p),
          onFrame: (f) => !cancelled && onFrameRef.current?.(f),
        }),
      )
      .then((j) => {
        if (cancelled) return j.dispose();
        api = j;
        engineRef.current = j;
        setPhase((ph) => (ph === "entered" ? ph : "ready"));
        if (pendingStart.current) {
          pendingStart.current = false;
          j.start();
        }
      })
      .catch(() => !cancelled && setPhase("unsupported"));
    return () => {
      cancelled = true;
      api?.dispose();
      engineRef.current = null;
    };
  }, [reduced]);

  useEffect(() => () => soundRef.current?.dispose(), []);

  // Escape closes whatever is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setTimeOpen(false);
      setPanel(null);
      engineRef.current?.setInputEnabled(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onFrame = (f: JourneyFrame) => {
    const s = frameState.current;
    // title: fades in around each chapter's hero view
    const el = titleRef.current;
    if (el) {
      const a = f.started ? Math.min(smoothstep(0.14, 0.3, f.local), 1 - smoothstep(0.74, 0.9, f.local)) : 0;
      // the towns chapter shows its title over the opening overview, then each town has its own card
      const show = f.chapter === LAST ? (f.started ? Math.min(smoothstep(0.012, 0.035, f.local), 1 - smoothstep(0.06, 0.09, f.local)) : 0) : a;
      el.style.opacity = String(show);
      el.style.transform = `translate3d(0, ${(1 - show) * 18}px, 0)`;
    }
    if (railRef.current) railRef.current.style.transform = `scaleY(${f.p})`;
    if (hintRef.current) hintRef.current.style.opacity = String(f.started ? 1 - smoothstep(0.01, 0.05, f.p) : 0);
    if (f.chapter !== s.chapter) {
      if (s.chapter >= 0) soundRef.current?.cue();
      s.chapter = f.chapter;
      setChapter(f.chapter);
    }
    const fin = f.chapter === LAST && f.local > 0.95;
    if (f.focus !== s.focus) {
      s.focus = f.focus;
      setFocus(f.focus);
    }
    if (fin !== s.final) {
      s.final = fin;
      setFinal(fin);
    }
    const t = performance.now();
    if (t - s.skyAt > 1000) {
      s.skyAt = t;
      setSky({ st: f.sky, timeLapse: f.timeLapse > 0.02 });
    }
    if (t - s.mixAt > 250 && soundRef.current) {
      s.mixAt = t;
      const w = f.weights;
      const day = smoothstep(-6, 2, f.sky.sun.alt);
      const night = 1 - smoothstep(-10, -2, f.sky.sun.alt);
      soundRef.current.setMix({
        wind: w[0] + w[4] * 0.8 + w[2] * 0.35 + w[3] * 0.3 + w[1] * 0.25 + (w[5] ?? 0) * 0.35,
        birds: (w[1] + w[3] * 0.35 + w[2] * 0.25) * day,
        water: w[2] * smoothstep(0.3, 0.5, f.local) * (f.chapter === 2 ? 1 : 0.3),
        waves: w[3],
        crickets: night * (0.25 + w[4] * 0.75 + w[1] * 0.4) * (1 - (w[5] ?? 0) * 0.6),
      });
    }
  };
  useEffect(() => {
    onFrameRef.current = onFrame;
  });

  const startSound = () => {
    if (soundRef.current) return soundRef.current.setOn(true);
    void import("./world/journeySound").then(({ createJourneySound }) => {
      soundRef.current = createJourneySound();
      soundRef.current?.setOn(true);
    });
  };

  const enter = (withSound: boolean) => {
    setSoundOn(withSound);
    if (withSound) startSound();
    if (engineRef.current) engineRef.current.start();
    else pendingStart.current = true;
    setPhase("entered");
    queueMicrotask(() => scrollRef.current?.focus({ preventScroll: true }));
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (next) startSound();
    else soundRef.current?.setOn(false);
  };

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    engineRef.current?.setScroll(max > 0 ? el.scrollTop / max : 0);
  };

  const goTo = (i: number, where = 0.5) => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    el.scrollTo({ top: progressOf(i, where) * max, behavior: reduced ? "auto" : "smooth" });
  };

  const openPanel = (p: Panel) => {
    setPanel(p);
    setTimeOpen(false);
    engineRef.current?.setInputEnabled(!p);
  };

  const setPreviewMin = (m: number | null) => {
    setPreview(m);
    engineRef.current?.setTimeOverride(m === null || !now ? null : dubaiAt(now, m));
  };

  const hotspotRef = (id: string) => (el: HTMLButtonElement | null) => engineRef.current?.setHotspot(id, el);
  // re-register markers once the engine exists
  const [, forceMarkers] = useState(0);
  useEffect(() => {
    if (phase === "ready" || phase === "entered") queueMicrotask(() => forceMarkers((n) => n + 1));
  }, [phase]);

  const ch = chapters[chapter];
  const loading = phase === "loading" || phase === "ready";

  if (phase === "unsupported") return <Unsupported />;

  return (
    <div className="fixed inset-0 z-[1500] select-none overflow-hidden bg-[#0b0d16] text-white" style={{ height: "100dvh" }}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

      {/* the scroll track that drives the camera */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        tabIndex={phase === "entered" ? 0 : -1}
        aria-label={tx("Journey")}
        className={cx("absolute inset-0 outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", phase === "entered" && !panel ? "overflow-y-auto" : "overflow-hidden", "cursor-grab active:cursor-grabbing")}
        style={{ touchAction: "pan-y", overscrollBehavior: "none" }}
      >
        <div style={{ height: `${TOTAL_CHAPTER_WEIGHT * SCROLL_VH + 100}vh` }} />
      </div>

      {/* in-world markers, positioned by the engine every frame */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden={phase !== "entered"}>
        {chapters.flatMap((c) =>
          c.features.map((f) => (
            <button
              key={f.id}
              ref={hotspotRef(f.id)}
              type="button"
              onClick={() => openPanel({ kind: "feature", chapter: c, feature: f })}
              className="group absolute left-0 top-0 flex items-center gap-2.5 opacity-0 transition-opacity duration-500"
              aria-label={tx("{v0}: learn more", { v0: tx(f.name) })}
              data-near="0"
            >
              <span className="relative grid h-9 w-9 place-items-center">
                {!reduced && <span className="absolute inset-0 animate-ping rounded-full border border-white/50 [animation-duration:2.4s]" />}
                <span className="absolute inset-1 rounded-full border border-white/70 bg-white/10 backdrop-blur-sm transition-transform group-hover:scale-110" />
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
              </span>
              <span className="whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.18em] text-white opacity-0 drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[near=1]:opacity-100">{tx(f.name)}</span>
            </button>
          )),
        )}
      </div>

      {/* ─── HUD ─── */}
      {phase === "entered" && (
        <>
          <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 px-4 pt-[max(14px,env(safe-area-inset-top))] sm:px-8 sm:pt-6">
            <Link href="/" className="pointer-events-auto flex items-center gap-2 text-[13px] font-semibold tracking-[0.02em]" aria-label={tx("Leave the journey and return to Hayya")}>
              <ArrowLeft className="h-4 w-4" />
              <span className="font-display font-semibold text-[20px] leading-none">{tx("hayya.")}</span>
            </Link>
            <div className="pointer-events-auto flex items-center gap-1.5">
              {!final && (
                <button type="button" onClick={() => setSignIn(true)} className={cx("h-9 rounded-full px-3.5 text-[12.5px] font-semibold", glass)}>
                  {tx("Skip")}
                </button>
              )}
              {sky && <SkyChip sky={sky.st} preview={preview !== null} label={sky.timeLapse ? tx("Time-lapse") : undefined} open={timeOpen} onClick={() => setTimeOpen((o) => !o)} />}
              <button type="button" onClick={toggleSound} className={cx("grid h-9 w-9 place-items-center rounded-full", glass)} aria-label={soundOn ? tx("Turn sound off") : tx("Turn sound on")} aria-pressed={soundOn}>
                {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </div>
          </header>

          {/* time panel */}
          {timeOpen && sky && now && <SkyTimePanel now={now} sky={sky.st} preview={preview} onPreview={setPreviewMin} onClose={() => setTimeOpen(false)} className="absolute end-4 top-[62px] sm:end-8 sm:top-[72px]" />}

          {/* chapter rail */}
          <nav className="absolute start-4 top-1/2 hidden -translate-y-1/2 sm:start-8 md:block" aria-label={tx("Chapters")}>
            <div className="relative flex flex-col gap-5 ps-4">
              <span className="absolute start-0 top-1 h-[calc(100%-8px)] w-px bg-white/20" aria-hidden="true" />
              <span ref={railRef} className="absolute start-0 top-1 h-[calc(100%-8px)] w-px origin-top bg-white" aria-hidden="true" />
              {chapters.map((c, i) => (
                <button key={c.id} type="button" onClick={() => goTo(i)} className={cx("text-start text-[11px] font-semibold uppercase tracking-[0.18em] transition-opacity", i === chapter ? "opacity-100" : "opacity-45 hover:opacity-80")} aria-current={i === chapter ? "step" : undefined}>
                  <span className="tabular-nums">{c.num}</span>
                  <span className={cx("ms-2 inline-block transition-all", i === chapter ? "max-w-[200px] opacity-100" : "max-w-0 overflow-hidden opacity-0")}>{tx(c.title)}</span>
                </button>
              ))}
            </div>
          </nav>

          {/* chapter title */}
          <div ref={titleRef} className="pointer-events-none absolute inset-x-0 bottom-[max(88px,calc(env(safe-area-inset-bottom)+80px))] px-5 opacity-0 sm:bottom-24 sm:px-8 md:start-[18%] md:px-0" aria-live="polite">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/70">
              <span className="tabular-nums">{ch.num}</span> / 0{chapters.length} · {tx(ch.kicker)}
            </p>
            <h1 className="mt-3 font-display text-[44px] font-normal leading-[0.95] tracking-[-0.02em] drop-shadow-[0_2px_24px_rgba(0,0,0,0.35)] sm:text-[76px] lg:text-[96px]">{tx(ch.title)}</h1>
            <p lang="ar" dir="rtl" className="mt-2 text-end [[dir=rtl]_&]:text-start font-display font-semibold text-[22px] text-white/80 sm:text-[30px]">
              {txOther(ch.title, ch.titleAr)}
            </p>
            <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-white/85 sm:text-[16px]">{tx(ch.line)}</p>
            <button type="button" onClick={() => openPanel({ kind: "chapter", chapter: ch })} className="pointer-events-auto mt-5 inline-flex items-center gap-2 border-b border-white/40 pb-1 text-[12px] font-semibold uppercase tracking-[0.18em] hover:border-white">
              <Info className="h-3.5 w-3.5" /> {chapter === LAST ? tx("About this region") : tx("About this landscape")}
            </button>
          </div>

          {/* time-lapse note in the night chapter */}
          {sky?.timeLapse && chapter < LAST && (
            <p role="status" className="absolute left-1/2 top-[62px] -translate-x-1/2 rounded-full border border-white/15 bg-black/40 px-3.5 py-1 text-[11.5px] font-semibold text-white/85 backdrop-blur sm:top-[72px]">
              {tx("Time-lapse")}
            </p>
          )}

          {/* scroll hint */}
          <div ref={hintRef} className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">
            <span>{tx("Scroll to travel")}</span>
            <ChevronDown className={cx("h-4 w-4", !reduced && "animate-bounce")} />
          </div>

          {/* mobile chapter dots */}
          <div className="pointer-events-auto absolute bottom-[max(20px,env(safe-area-inset-bottom))] start-5 flex gap-1.5 md:hidden" aria-label={tx("Chapters")}>
            {chapters.map((c, i) => (
              <button key={c.id} type="button" onClick={() => goTo(i)} aria-label={tx("Chapter {v0}: {v1}", { v0: c.num, v1: tx(c.title) })} className={cx("h-1.5 rounded-full transition-all", i === chapter ? "w-6 bg-white" : "w-1.5 bg-white/45")} />
            ))}
          </div>

          <p className="pointer-events-none absolute bottom-[max(14px,env(safe-area-inset-bottom))] end-4 max-w-[60vw] text-end text-[10.5px] italic leading-snug text-white/50 sm:end-8">{tx("Simulation · not a live view")}</p>

          {/* towns: a card for the town in view */}
          {chapter === LAST && !final && !panel && focus && <TownCard id={focus} onMore={(f) => openPanel({ kind: "feature", chapter: chapters[LAST], feature: f })} />}

          {/* the ending: sign in and enter the app */}
          {final && !signIn && (
            <div className="pointer-events-auto absolute inset-0 z-20 flex justify-center overflow-y-auto bg-black/35 px-4 py-[max(16px,env(safe-area-inset-top))]"
              onWheel={(e) => {
                // let the wheel carry on back up the journey when the card itself has nothing to scroll
                if (e.deltaY < 0 && e.currentTarget.scrollTop <= 0) scrollRef.current?.scrollBy({ top: e.deltaY });
              }}
            >
              <JourneySignIn className="my-auto" onAgain={() => scrollRef.current?.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })} />
            </div>
          )}
        </>
      )}

      {/* ─── side panel ─── */}
      {panel && (
        <div className="absolute inset-0 z-10 flex items-end justify-end sm:items-stretch" role="dialog" aria-modal="true" aria-label={tx(panel.kind === "feature" ? panel.feature.name : panel.chapter.title)}>
          <button type="button" className="absolute inset-0 bg-black/30" onClick={() => openPanel(null)} aria-label={tx("Close")} />
          <aside className={cx("relative max-h-[82dvh] w-full overflow-y-auto rounded-t-3xl p-6 sm:max-h-none sm:w-[420px] sm:rounded-none sm:p-8", glass, "bg-[#0d0f1a]/85")}>
            <button type="button" onClick={() => openPanel(null)} className="absolute end-4 top-4 grid h-9 w-9 place-items-center rounded-full hover:bg-white/10" aria-label={tx("Close panel")}>
              <X className="h-4 w-4" />
            </button>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/55">
              {panel.chapter.num} · {tx(panel.chapter.title)}
            </p>
            {panel.kind === "feature" ? (
              <>
                <h2 className="mt-3 font-display font-semibold text-[34px] leading-[1.02]">{tx(panel.feature.name)}</h2>
                <p lang="ar" dir="rtl" className="mt-1 text-end [[dir=rtl]_&]:text-start font-display font-semibold text-[20px] text-white/75">
                  {txOther(panel.feature.name, panel.feature.nameAr)}
                </p>
                <p className="mt-5 text-[15px] leading-relaxed text-white/85">{tx(panel.feature.body)}</p>
                <ul className="mt-5 space-y-2.5 border-t border-white/10 pt-5">
                  {panel.feature.facts.map((f) => (
                    <li key={f} className="flex gap-3 text-[14px] leading-relaxed text-white/80">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-saffron-400" />
                      {tx(f)}
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-[12px] leading-relaxed text-white/50">{tx("Source to check:")} {tx(panel.feature.source)}</p>
              </>
            ) : (
              <>
                <h2 className="mt-3 font-display font-semibold text-[34px] leading-[1.02]">{tx(panel.chapter.title)}</h2>
                <p lang="ar" dir="rtl" className="mt-1 text-end [[dir=rtl]_&]:text-start font-display font-semibold text-[20px] text-white/75">
                  {txOther(panel.chapter.title, panel.chapter.titleAr)}
                </p>
                <p className="mt-5 text-[15px] leading-relaxed text-white/85">{tx(panel.chapter.line)}</p>
                <p className="mt-4 text-[13.5px] leading-relaxed text-white/70">
                  <span className="font-semibold text-white/85">{tx("Where:")} </span>
                  {tx(panel.chapter.where)}
                </p>
                <div className="mt-6 space-y-2 border-t border-white/10 pt-5">
                  {panel.chapter.features.map((f) => (
                    <button key={f.id} type="button" onClick={() => openPanel({ kind: "feature", chapter: panel.chapter, feature: f })} className="flex w-full items-center justify-between gap-3 rounded-xl bg-white/5 px-4 py-3 text-start hover:bg-white/10">
                      <span>
                        <span className="block text-[14px] font-semibold">{tx(f.name)}</span>
                        <span lang="ar" className="block text-[13px] text-white/60">
                          {txOther(f.name, f.nameAr)}
                        </span>
                      </span>
                      <ChevronDown className="h-4 w-4 -rotate-90 text-white/60" />
                    </button>
                  ))}
                </div>
              </>
            )}
            <p className="mt-6 text-[11px] italic text-white/50">{tx("Simulation · not a live view")}</p>
          </aside>
        </div>
      )}

      {/* ─── loader ─── */}
      {loading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0b0d16] px-6 text-center">
          <LineArt progress={load} reduced={reduced} />
          <h1 className="mt-3 font-display font-semibold text-[40px] leading-[0.98] tracking-[-0.02em] sm:text-[64px]">{tx("From sand to stars")}</h1>
          <p dir="auto" className="mt-2 font-display font-semibold text-[22px] text-white/75 sm:text-[28px]">
            {txOther("From sand to stars", "من الرمل إلى النجوم")}
          </p>
          <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-white/65">
            {now ? (
              <>
                {tx("It's")} {dubaiClock(now)} {tx("in Al Dhafra (")}{tx(skyAt(now).period).toLowerCase()}{tx(")")}
              </>
            ) : null}
          </p>
          <div className="mt-8 flex min-h-[48px] flex-wrap items-center justify-center gap-3">
            {phase === "ready" ? (
              <>
                <button type="button" onClick={() => enter(true)} className="rounded-full bg-white px-7 py-3 text-[14px] font-semibold text-[#0b0d16]" autoFocus>
                  {tx("Enter with sound")}
                </button>
                <button type="button" onClick={() => enter(false)} className="rounded-full border border-white/25 px-5 py-3 text-[13px] font-semibold text-white/85 hover:bg-white/10">
                  {tx("Enter silently")}
                </button>
              </>
            ) : (
              <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-white/60" role="status">
                {tx("Building the landscape ·")} {Math.round(load * 100)}%
              </p>
            )}
          </div>
          <button type="button" onClick={() => setSignIn(true)} className="mt-6 text-[12.5px] text-white/55 underline-offset-4 hover:text-white hover:underline">
            {tx("Skip to sign in")}
          </button>
        </div>
      )}

      {/* sign in from Skip, at any point */}
      {signIn && (
        <div className="absolute inset-0 z-30 flex justify-center overflow-y-auto bg-[#0b0d16]/80 px-4 py-6 backdrop-blur-sm">
          <JourneySignIn className="my-auto" onClose={() => setSignIn(false)} />
        </div>
      )}
    </div>
  );
}

/** Caption for the town the camera is looking at in chapter 6. */
function TownCard({ id, onMore }: { id: string; onMore: (f: Feature) => void }) {
  const f = chapters[LAST].features.find((x) => x.id === id);
  if (!f) return null;
  return (
    <div key={id} className={cx("pointer-events-auto absolute bottom-[max(88px,calc(env(safe-area-inset-bottom)+80px))] start-4 end-4 max-w-[400px] rounded-3xl p-5 sm:bottom-10 sm:start-8 md:start-[18%]", glass, "animate-[hy-fade-up_0.5s_ease-out]")} aria-live="polite">
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/60">{tx("Towns of Al Dhafra")}</p>
      <h2 className="mt-2 font-display font-semibold text-[34px] leading-none sm:text-[44px]">{tx(f.name)}</h2>
      <p dir="auto" className="mt-1 font-display font-semibold text-[18px] text-white/70">
        {txOther(f.name, f.nameAr)}
      </p>
      <p className="mt-3 text-[14px] leading-relaxed text-white/85">{tx(f.body)}</p>
      <button type="button" onClick={() => onMore(f)} className="mt-4 inline-flex items-center gap-2 border-b border-white/40 pb-1 text-[12px] font-semibold uppercase tracking-[0.18em] hover:border-white">
        <Info className="h-3.5 w-3.5" /> {tx("More about {v0}", { v0: tx(f.name) })}
      </button>
    </div>
  );
}

function smoothstep(e0: number, e1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** The loader: the whole journey drawn as one line, filling in as the world is built. */
function LineArt({ progress, reduced }: { progress: number; reduced: boolean }) {
  const paths = [
    "M10 120 C 60 92, 90 92, 130 112 S 200 126, 230 104", // dunes
    "M248 120 L248 96 M248 100 C 236 92, 226 90, 216 92 M248 98 C 260 88, 274 88, 284 92 M214 93 C 232 80, 266 78, 286 92", // ghaf
    "M300 120 L330 74 L350 96 L376 58 L410 120", // mountains
    "M420 112 C 432 106, 444 106, 456 112 S 480 118, 492 112 M424 122 C 436 116, 448 116, 460 122 S 484 128, 496 122", // waves
    "M530 64 A 14 14 0 1 0 548 82 A 11 11 0 1 1 530 64", // crescent moon
    "M572 120 V102 H582 V94 H592 V108 H600 V86 H610 V112 H620 V120", // town
  ];
  return (
    <svg viewBox="0 0 640 140" className="h-auto w-[min(640px,88vw)]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M0 128 H640" className="text-white/15" />
      {paths.map((d, i) => {
        const k = Math.min(1, Math.max(0, progress * paths.length - i));
        return <path key={i} d={d} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - k} className={cx("text-white/85", !reduced && "transition-[stroke-dashoffset] duration-500")} />;
      })}
    </svg>
  );
}

function Unsupported() {
  return (
    <div className="fixed inset-0 z-[1500] overflow-y-auto bg-[#0b0d16] px-6 py-16 text-white">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="inline-flex items-center gap-2 text-[13px] font-semibold">
          <ArrowLeft className="h-4 w-4" /> {tx("Back to Hayya")}
        </Link>
        <h1 className="mt-6 font-display font-semibold text-[40px] leading-tight">{tx("From sand to stars")}</h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-white/75">{tx("3D isn't supported on this device.")}</p>
        <ol className="mt-8 space-y-6">
          {chapters.map((c) => (
            <li key={c.id} className="border-t border-white/15 pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/55">
                {c.num} · {tx(c.kicker)}
              </p>
              <h2 className="mt-2 font-display font-semibold text-[28px]">
                {tx(c.title)} <span dir="auto" className="text-white/60">· {txOther(c.title, c.titleAr)}</span>
              </h2>
              <p className="mt-2 text-[14.5px] leading-relaxed text-white/80">{tx(c.line)}</p>
              <ul className="mt-3 space-y-2">
                {c.features.map((f) => (
                  <li key={f.id} className="text-[14px] leading-relaxed text-white/70">
                    <span className="font-semibold text-white/90">{tx(f.name)}.</span> {tx(f.body)}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <div className="mt-12 flex justify-center">
          <JourneySignIn />
        </div>
      </div>
    </div>
  );
}
