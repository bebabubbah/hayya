"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { tx } from "@/lib/i18n";
import { isSignedIn } from "@/lib/session";
import { cx } from "@/lib/format";

// A guided tour that points at the real interface, one element at a time.
// It starts once for a signed-in first-time visitor, remembers that it was finished or skipped,
// and can be restarted any time with startTour() (menu, sidebar and profile).

const DONE_KEY = "hayya-tour-v1";
const START_EVENT = "hayya:tour";

interface Step {
  /** Page the element is on. Omitted: the menu, available everywhere. */
  route?: string;
  /** data-tour names to try in order; the first one visible on screen is used. */
  targets: string[];
  title: string;
  body: string;
}

const STEPS: Step[] = [
  { route: "/", targets: ["home-hero"], title: "Welcome to Hayya", body: "Hayya shows what's happening in Al Dhafra and helps you organise your own events with local people and businesses." },
  { targets: ["nav-events"], title: "Discover events", body: "Browse what's on across Al Dhafra, save events and sign up in one tap." },
  { targets: ["nav-map", "nav-more"], title: "Places and community", body: "The live map shows places and events near you. Community has local groups and what residents share. On a phone, some sections sit under More." },
  { targets: ["nav-organise"], title: "Organise an event", body: "Start from an idea or a template. Hayya walks you through the plan, the people, the budget and updates to your guests." },
  { route: "/organise", targets: ["idea-box"], title: "Your event assistant", body: "Type an idea and the Co-Pilot drafts a plan you can edit. It runs on rules written for Hayya, not an AI model." },
  { route: "/organise", targets: ["funding-link"], title: "Funding and sponsors", body: "See real organisations that could support your event, check if you can apply, and get a request ready to send yourself." },
  { targets: ["nav-market", "nav-more"], title: "Follow local makers and organisers", body: "Follow businesses and organisers to get their news. You can message a business from its page." },
  { targets: ["nav-chats"], title: "Chats", body: "In event chats everyone is anonymous except the organiser. In direct messages, people see your name." },
  { targets: ["notifications", "nav-profile"], title: "Updates and your profile", body: "Notifications tell you about replies, followers and events. You can restart this tour from your profile." },
];

export function startTour() {
  window.dispatchEvent(new Event(START_EVENT));
}

function tourDone() {
  try {
    return !!localStorage.getItem(DONE_KEY);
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

export function Tour() {
  const router = useRouter();
  const pathname = usePathname();
  const [step, setStep] = useState<number | null>(null);
  // The highlighted element's box, tagged with its step so a new step never shows the old box.
  const [pos, setPos] = useState<{ step: number; r: { left: number; top: number; width: number; height: number; bottom: number } } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // First visit: start once the person is signed in and on a normal page.
  useEffect(() => {
    if (step !== null || tourDone() || !isSignedIn() || !pathname || pathname.startsWith("/signin") || pathname.startsWith("/journey") || pathname.startsWith("/ghaf")) return;
    const t = setTimeout(() => setStep(0), 900);
    return () => clearTimeout(t);
  }, [pathname, step]);

  useEffect(() => {
    const start = () => setStep(0);
    window.addEventListener(START_EVENT, start);
    return () => window.removeEventListener(START_EVENT, start);
  }, []);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(DONE_KEY, new Date().toISOString());
    } catch {}
    setStep(null);
    setPos(null);
  }, []);

  const current = step === null ? null : STEPS[step];

  // Go to the step's page if needed, then find and follow its element.
  useEffect(() => {
    if (!current) return;
    if (current.route && pathname !== current.route) {
      router.push(current.route);
      return;
    }
    let raf = 0;
    let found: HTMLElement | null = null;
    let last = "";
    const at = step;
    const track = () => {
      if (!found || !found.isConnected) {
        found = findTarget(current.targets);
        if (found) found.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      if (found && at !== null) {
        const b = found.getBoundingClientRect();
        const key = `${Math.round(b.left)},${Math.round(b.top)},${Math.round(b.width)},${Math.round(b.height)}`;
        if (key !== last) {
          last = key;
          setPos({ step: at, r: { left: b.left, top: b.top, width: b.width, height: b.height, bottom: b.bottom } });
        }
      }
      raf = requestAnimationFrame(track);
    };
    raf = requestAnimationFrame(track);
    return () => cancelAnimationFrame(raf);
  }, [current, pathname, router, step]);

  useEffect(() => {
    if (step === null) return;
    cardRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setStep((s) => (s === null ? s : Math.min(STEPS.length - 1, s + 1)));
      if (e.key === "ArrowLeft") setStep((s) => (s === null ? s : Math.max(0, s - 1)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, finish]);

  if (!current || step === null) return null;
  const rect = pos?.step === step ? pos.r : null;
  const last = step === STEPS.length - 1;
  const pad = 8;
  const vw = typeof window === "undefined" ? 1024 : window.innerWidth;
  const vh = typeof window === "undefined" ? 768 : window.innerHeight;
  const narrow = vw < 640;
  const cardW = Math.min(360, vw - 24);
  // Card below the element if there's room, otherwise above; on phones pinned to the side away from it.
  let style: React.CSSProperties;
  if (!rect) style = { left: (vw - cardW) / 2, top: vh / 2 - 120, width: cardW };
  else if (narrow) style = rect.top + rect.height / 2 > vh / 2 ? { left: 12, top: 12 + 56, width: cardW } : { left: 12, bottom: 96, width: cardW };
  else {
    const below = rect.bottom + pad + 220 < vh;
    const left = Math.max(12, Math.min(vw - cardW - 12, rect.left + rect.width / 2 - cardW / 2));
    style = below ? { left, top: rect.bottom + pad + 10, width: cardW } : { left, top: Math.max(12, rect.top - pad - 10 - 210), width: cardW };
  }

  return (
    <div className="fixed inset-0 z-[3000]" aria-live="polite">
      {/* Dim everything except the element being explained. Clicks outside do nothing, so the tour isn't lost by accident. */}
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-2xl ring-2 ring-terra-400 transition-all duration-200 motion-reduce:transition-none"
          style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: "0 0 0 9999px rgb(21 24 38 / 0.55)" }}
        />
      ) : (
        <div className="fixed inset-0 bg-night-900/55" />
      )}
      <div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        className="fixed rounded-2xl bg-white p-4 text-ink shadow-lift outline-none"
        style={style}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-[12px] font-semibold text-ink-3">{tx("{v0} of {v1}", { v0: step + 1, v1: STEPS.length })}</p>
          <button type="button" onClick={finish} aria-label={tx("Skip the tour")} className="-me-1 -mt-1 rounded-lg p-1 text-ink-3 hover:bg-sand-100 hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
        <h2 id="tour-title" className="mt-1 font-display text-[19px] font-semibold leading-snug">{tx(current.title)}</h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">{tx(current.body)}</p>
        <div className="mt-3 flex gap-1" aria-hidden>
          {STEPS.map((_, i) => (
            <span key={i} className={cx("h-1 flex-1 rounded-full", i <= step ? "bg-terra-500" : "bg-sand-200")} />
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={finish} className="text-[13px] font-semibold text-ink-3 hover:text-ink">
            {tx("Skip")}
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)} className="inline-flex h-9 items-center gap-1 rounded-xl border border-line-strong px-3 text-[13px] font-semibold hover:bg-sand-50">
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Back")}
              </button>
            )}
            <button type="button" onClick={() => (last ? finish() : setStep(step + 1))} className="inline-flex h-9 items-center gap-1 rounded-xl bg-ink px-4 text-[13px] font-semibold text-ivory hover:bg-black">
              {last ? tx("Done") : tx("Next")} {!last && <ArrowRight className="h-4 w-4 rtl:rotate-180" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
