"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { tx } from "@/lib/i18n";
import { isSignedIn } from "@/lib/session";
import { cx } from "@/lib/format";
import { useHayya } from "@/store/useHayya";
import type { Role } from "@/lib/types";
import { TourSurvey, flushSurveys } from "./TourSurvey";

// A guided tour that points at the real interface, one element at a time.
// It starts once for each login (member, organiser, business, admin) on this device, remembers that it was
// finished or skipped, and can be restarted any time with startTour() (menu, sidebar and profile).
// Finishing it (tapping Done on the last step) always opens that login's short feedback survey (see TourSurvey).
//
// Motion: one requestAnimationFrame loop moves the spotlight and the card by writing transforms straight to the DOM
// (no React render per frame). On a new step both glide from where they are to the new element; once the glide is
// over they follow the element exactly, so scrolling never makes them lag or bounce.

const DONE_KEY = "hayya-tour-v1";
const START_EVENT = "hayya:tour";
const GLIDE_MS = 420;
const PAD = 8;

interface Step {
  /** Page the element is on. Omitted: the menu, available everywhere. */
  route?: string;
  /** data-tour names to try in order; the first one visible on screen is used. */
  targets: string[];
  title: string;
  body: string;
  /** Only for these roles. Omitted: everyone. */
  roles?: Role[];
}

const ALL_STEPS: Step[] = [
  { route: "/", targets: ["home-hero"], title: "Welcome to Hayya", body: "Hayya shows what's happening across the UAE and helps you organise your own events with local people and businesses." },
  { targets: ["nav-events"], title: "Discover events", body: "Browse what's on across the UAE, save events and sign up in one tap." },
  { targets: ["nav-map", "nav-more"], title: "Places and community", body: "The live map shows places and events near you. Community has local groups and what residents share. On a phone, some sections sit under More." },
  { roles: ["organiser"], targets: ["nav-organise", "nav-more"], title: "Organise an event", body: "Start from an idea or a template. Hayya walks you through the plan, the people, the budget and updates to your guests." },
  { roles: ["organiser"], route: "/organise", targets: ["idea-box", "organise-new"], title: "Your event assistant", body: "Type an idea and the Co-Pilot drafts a plan you can edit. It runs on rules written for Hayya, not an AI model." },
  { roles: ["organiser"], route: "/organise", targets: ["funding-link"], title: "Funding and sponsors", body: "See real organisations that could support your event, check if you can apply, and get a request ready to send yourself." },
  { targets: ["nav-market", "nav-more"], title: "Follow local makers and organisers", body: "Follow businesses and organisers to get their news. You can message a business from its page." },
  { targets: ["nav-chats"], title: "Chats", body: "In event chats everyone is anonymous except the organiser. In direct messages, people see your name." },
  { targets: ["notifications", "nav-profile"], title: "Updates and your profile", body: "Notifications tell you about replies, followers and events. You can restart this tour from your profile." },
];

const TOUR_ROUTES = [...new Set(ALL_STEPS.map((s) => s.route).filter((r): r is string => !!r))];

export function startTour() {
  window.dispatchEvent(new Event(START_EVENT));
}

function tourDone(role: Role) {
  try {
    return !!localStorage.getItem(`${DONE_KEY}:${role}`);
  } catch {
    return true;
  }
}

function findTarget(names: string[]): HTMLElement | null {
  for (const n of names) {
    for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${n}"]`)) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden") return el;
    }
  }
  return null;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Pt {
  x: number;
  y: number;
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const mixBox = (a: Box, b: Box, p: number): Box => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), w: mix(a.w, b.w, p), h: mix(a.h, b.h, p) });
const mixPt = (a: Pt, b: Pt, p: number): Pt => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p) });

const DIM = "0 0 0 9999px rgb(21 24 38 / 0.55)";
const RING = "0 0 0 2px var(--color-terra-400)";

/** Where the card goes for a spotlight box: below it if there's room, otherwise above; on phones, the half away from it. */
function cardSpot(spot: Box | null, cardW: number, cardH: number, vw: number, vh: number): Pt {
  if (!spot) return { x: (vw - cardW) / 2, y: (vh - cardH) / 2 };
  if (vw < 640) return { x: 12, y: spot.y + spot.h / 2 > vh / 2 ? 68 : Math.max(68, vh - 96 - cardH) };
  const x = Math.max(12, Math.min(vw - cardW - 12, spot.x + spot.w / 2 - cardW / 2));
  const below = spot.y + spot.h + 10;
  if (below + cardH + 12 < vh) return { x, y: below };
  return { x, y: Math.max(12, spot.y - 10 - cardH) };
}

export function Tour() {
  const tourRole = useHayya((s) => s.role);
  const STEPS = useMemo(() => ALL_STEPS.filter((x) => !x.roles || x.roles.includes(tourRole)), [tourRole]);
  const router = useRouter();
  const pathname = usePathname();
  const [step, setStep] = useState<number | null>(null);
  const [surveyFor, setSurveyFor] = useState<Role | null>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  // What is on screen right now, carried across steps so the next step glides from here.
  const shown = useRef<{ spot: Box | null; card: Pt | null }>({ spot: null, card: null });

  // Send any survey answers that couldn't be sent last time.
  useEffect(() => {
    void flushSurveys();
  }, []);

  // First visit: start once the person is signed in and on a normal page.
  useEffect(() => {
    if (step !== null || surveyFor || !isSignedIn() || !pathname || pathname.startsWith("/signin") || pathname.startsWith("/journey") || pathname.startsWith("/ghaf")) return;
    // Read the role when the timer fires: by then the saved persona has been restored.
    const t = setTimeout(() => {
      if (!tourDone(useHayya.getState().role)) setStep(0);
    }, 900);
    return () => clearTimeout(t);
  }, [pathname, step, surveyFor]);

  useEffect(() => {
    const start = () => setStep(0);
    window.addEventListener(START_EVENT, start);
    return () => window.removeEventListener(START_EVENT, start);
  }, []);

  // Load the tour's pages ahead of time so moving to them doesn't stall the spotlight.
  const open = step !== null;
  useEffect(() => {
    if (open) for (const r of TOUR_ROUTES) router.prefetch(r);
  }, [open, router]);

  /** Ends the tour. Finishing the last step (not skipping) always opens the survey, every time the tour is completed. */
  const finish = useCallback((completed = false) => {
    const role = useHayya.getState().role;
    try {
      localStorage.setItem(`${DONE_KEY}:${role}`, new Date().toISOString());
    } catch {}
    setStep(null);
    shown.current = { spot: null, card: null };
    if (completed) setSurveyFor(role);
  }, []);

  const current = step === null ? null : STEPS[step];

  // Go to the step's page if needed.
  useEffect(() => {
    if (current?.route && pathname !== current.route) router.push(current.route);
  }, [current, pathname, router]);

  // Find the step's element and move the spotlight and card to it, then keep them on it.
  useLayoutEffect(() => {
    if (!current) return;
    const spotEl = spotRef.current;
    const cardEl = cardRef.current;
    if (!spotEl || !cardEl) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fromSpot = shown.current.spot;
    const fromCard = shown.current.card;
    let target: HTMLElement | null = null;
    let t0 = 0;
    let lastWrite = "";
    let raf = 0;

    const frame = (now: number) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const onPage = !current.route || window.location.pathname === current.route;
      if (onPage && (!target || !target.isConnected)) {
        target = findTarget(current.targets);
        if (target) {
          t0 = now;
          const r = target.getBoundingClientRect();
          // Only scroll when the element isn't comfortably in view: needless scrolling is what looks jumpy.
          if (r.top < 72 || r.bottom > vh - 24) target.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
        }
      }

      const cardW = Math.min(360, vw - 24);
      if (cardEl.style.width !== `${cardW}px`) cardEl.style.width = `${cardW}px`;
      const cardH = cardEl.offsetHeight;

      let spot: Box | null = shown.current.spot;
      let card: Pt;
      if (target) {
        const r = target.getBoundingClientRect();
        const goal: Box = { x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 };
        const p = reduce ? 1 : ease(Math.min(1, (now - t0) / GLIDE_MS));
        // The very first spotlight opens out from the element's centre.
        const start = fromSpot ?? { x: goal.x + goal.w / 2, y: goal.y + goal.h / 2, w: 0, h: 0 };
        spot = mixBox(start, goal, p);
        const cardGoal = cardSpot(goal, cardW, cardH, vw, vh);
        card = fromCard ? mixPt(fromCard, cardGoal, p) : cardGoal;
      } else {
        // Still waiting for the element (page loading): hold where we are.
        card = shown.current.card ?? cardSpot(null, cardW, cardH, vw, vh);
      }
      shown.current = { spot, card };

      const s = spot ?? { x: vw / 2, y: vh / 2, w: 0, h: 0 };
      const key = `${s.x.toFixed(1)},${s.y.toFixed(1)},${s.w.toFixed(1)},${s.h.toFixed(1)},${card.x.toFixed(1)},${card.y.toFixed(1)},${!!spot}`;
      if (key !== lastWrite) {
        lastWrite = key;
        spotEl.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`;
        spotEl.style.width = `${s.w}px`;
        spotEl.style.height = `${s.h}px`;
        spotEl.style.boxShadow = spot ? `${RING}, ${DIM}` : DIM;
        cardEl.style.transform = `translate3d(${card.x}px, ${card.y}px, 0)`;
        cardEl.style.visibility = "visible";
      }
      raf = requestAnimationFrame(frame);
    };
    // Place everything before the first paint, then keep going every frame.
    frame(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [current, pathname]);

  useEffect(() => {
    if (step === null) return;
    cardRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setStep((s) => (s === null ? s : Math.min(STEPS.length - 1, s + 1)));
      if (e.key === "ArrowLeft") setStep((s) => (s === null ? s : Math.max(0, s - 1)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, finish, STEPS.length]);

  if (surveyFor) return <TourSurvey role={surveyFor} onClose={() => setSurveyFor(null)} />;
  if (!current || step === null) return null;
  const last = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[3000] animate-fade-in motion-reduce:animate-none" aria-live="polite">
      {/* Dims everything except the element being explained. Clicks outside do nothing, so the tour isn't lost by accident. */}
      <div ref={spotRef} className="pointer-events-none fixed left-0 top-0 rounded-2xl will-change-transform" style={{ boxShadow: DIM }} />
      <div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        className="fixed left-0 top-0 rounded-2xl bg-white p-4 text-ink shadow-lift outline-none will-change-transform"
        style={{ visibility: "hidden" }}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-[12px] font-semibold text-ink-3">{tx("{v0} of {v1}", { v0: step + 1, v1: STEPS.length })}</p>
          <button type="button" onClick={() => finish()} aria-label={tx("Skip the tour")} className="-me-1 -mt-1 rounded-lg p-1 text-ink-3 hover:bg-sand-100 hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
        {/* Keyed by step so the new text fades in while the card glides. */}
        <div key={step} className="animate-fade-in motion-reduce:animate-none">
          <h2 id="tour-title" className="mt-1 font-display text-[19px] font-semibold leading-snug">{tx(current.title)}</h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">{tx(current.body)}</p>
        </div>
        <div className="mt-3 flex gap-1" aria-hidden>
          {STEPS.map((_, i) => (
            <span key={i} className={cx("h-1 flex-1 rounded-full transition-colors duration-300", i <= step ? "bg-terra-500" : "bg-sand-200")} />
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={() => finish()} className="text-[13px] font-semibold text-ink-3 hover:text-ink">
            {tx("Skip")}
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)} className="inline-flex h-9 items-center gap-1 rounded-xl border border-line-strong px-3 text-[13px] font-semibold hover:bg-sand-50">
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Back")}
              </button>
            )}
            <button type="button" onClick={() => (last ? finish(true) : setStep(step + 1))} className="inline-flex h-9 items-center gap-1 rounded-xl bg-ink px-4 text-[13px] font-semibold text-ivory hover:bg-black">
              {last ? tx("Done") : tx("Next")} {!last && <ArrowRight className="h-4 w-4 rtl:rotate-180" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
