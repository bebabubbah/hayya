"use client";

import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { Angry, Frown, Laugh, Meh, Smile, X } from "lucide-react";
import type { Role } from "@/lib/types";
import { isArNow, tx } from "@/lib/i18n";
import { cx } from "@/lib/format";
import { newId } from "@/lib/ids";
import { toast } from "@/components/ui/Toast";
import { SURVEYS } from "@/lib/survey/questions";

// A six-question survey shown once per login (member, organiser, business, admin) at the end of the guided tour.
// Three smiley-to-angry questions, two sliders and one written answer, worded from that login's point of view.
// Answers are sent to POST /api/survey and stored in a private table only the team can read; nothing in the app
// shows them. Until the server accepts a response it waits in a small queue on this device and is retried.

/** Five faces, very happy (5) to angry (1). */
export const FACES = [
  { value: 5, label: "Love it", Icon: Laugh, on: "bg-sage-100 text-olive-600 ring-sage-500" },
  { value: 4, label: "Good", Icon: Smile, on: "bg-sage-50 text-olive-600 ring-sage-400" },
  { value: 3, label: "Okay", Icon: Meh, on: "bg-sand-100 text-ink ring-sand-400" },
  { value: 2, label: "Not great", Icon: Frown, on: "bg-terra-50 text-terra-700 ring-terra-400" },
  { value: 1, label: "Frustrated", Icon: Angry, on: "bg-terra-100 text-terra-700 ring-terra-600" },
] as const;

export interface SurveyResponse {
  id: string;
  role: Role;
  at: string;
  faces: (number | null)[];
  /** null when the person didn't move that slider. */
  sliders: (number | null)[];
  text: string;
  lang: "en" | "ar";
}

interface SurveyState {
  /** Responses not yet accepted by the server. */
  outbox: SurveyResponse[];
  /** Logins that answered or dismissed the survey, so it is asked only once each. */
  seen: Partial<Record<Role, string>>;
  submit: (r: Omit<SurveyResponse, "id" | "at">) => void;
  dismiss: (role: Role) => void;
}

export const useSurvey = create<SurveyState>()(
  persist(
    (set) => ({
      outbox: [],
      seen: {},
      submit: (r) => {
        const at = new Date().toISOString();
        set((s) => ({ outbox: [...s.outbox, { ...r, id: newId("sv"), at }].slice(-20), seen: { ...s.seen, [r.role]: at } }));
      },
      dismiss: (role) => set((s) => ({ seen: { ...s.seen, [role]: new Date().toISOString() } })),
    }),
    {
      name: "hayya-survey-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({ outbox: s.outbox, seen: s.seen }),
    },
  ),
);

let hydrated: Promise<void> | null = null;
/** Loads the saved state once; safe to call from any component. */
export function rehydrateSurvey() {
  hydrated ??= Promise.resolve(useSurvey.persist.rehydrate());
  return hydrated;
}

let flushing = false;
/** Sends queued responses. A response leaves the queue once the server saves it or refuses it as malformed. */
export async function flushSurveys() {
  if (flushing) return;
  flushing = true;
  try {
    await rehydrateSurvey();
    for (const r of useSurvey.getState().outbox) {
      let res: Response;
      try {
        res = await fetch("/api/survey", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: r.id, role: r.role, faces: r.faces, sliders: r.sliders, text: r.text, lang: r.lang }),
          keepalive: true,
        });
      } catch {
        return; // offline: try again next time
      }
      if (res.ok || res.status === 400) useSurvey.setState((s) => ({ outbox: s.outbox.filter((x) => x.id !== r.id) }));
      else return; // not configured, busy or down: keep it for later
    }
  } finally {
    flushing = false;
  }
}

export function surveySeen(role: Role) {
  return !!useSurvey.getState().seen[role];
}

export function TourSurvey({ role, onClose }: { role: Role; onClose: () => void }) {
  const s = SURVEYS[role];
  const [faces, setFaces] = useState<(number | null)[]>([null, null, null]);
  const [sliders, setSliders] = useState<number[]>([5, 5]);
  const [moved, setMoved] = useState([false, false]);
  const [text, setText] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);
  const answered = faces.some((f) => f !== null) || moved.some(Boolean) || text.trim().length > 0;

  const dismiss = () => {
    useSurvey.getState().dismiss(role);
    onClose();
  };
  const send = () => {
    useSurvey.getState().submit({
      role,
      faces,
      sliders: sliders.map((v, i) => (moved[i] ? v : null)),
      text: text.trim().slice(0, 2000),
      lang: isArNow() ? "ar" : "en",
    });
    void flushSurveys();
    toast(tx("Thank you for your feedback"), tx("It helps us make Hayya better for your community."));
    onClose();
  };

  useEffect(() => {
    cardRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-[3000] flex items-end justify-center bg-night-900/55 p-3 sm:items-center" aria-live="polite">
      <div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="survey-title"
        className="flex max-h-[calc(100dvh-24px)] w-full max-w-[520px] flex-col rounded-2xl bg-white text-ink shadow-lift outline-none"
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div>
            <p className="text-[12px] font-semibold text-ink-3">{tx("Tour complete")}</p>
            <h2 id="survey-title" className="mt-1 font-display text-[21px] font-semibold leading-snug">{tx("How was it?")}</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{tx(s.intro)}</p>
          </div>
          <button type="button" onClick={dismiss} aria-label={tx("Close the survey")} className="-me-1 -mt-1 rounded-lg p-1 text-ink-3 hover:bg-sand-100 hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-5 overflow-y-auto px-5 pb-2">
          {s.faces.map((q, i) => (
            <fieldset key={q}>
              <legend className="text-[14px] font-semibold leading-snug">
                <span className="text-ink-3">{i + 1}. </span>
                {tx(q)}
              </legend>
              <div className="mt-2 grid grid-cols-5 gap-1.5">
                {FACES.map(({ value, label, Icon, on }) => {
                  const active = faces[i] === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFaces((f) => f.map((x, j) => (j === i ? (active ? null : value) : x)))}
                      className={cx(
                        "flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-semibold transition-colors",
                        active ? cx("ring-2", on) : "text-ink-3 hover:bg-sand-50 hover:text-ink-2",
                      )}
                    >
                      <Icon className="h-7 w-7" strokeWidth={1.75} />
                      {tx(label)}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}

          {s.sliders.map((q, i) => (
            <div key={q.q}>
              <label htmlFor={`survey-slider-${i}`} className="flex items-start justify-between gap-3 text-[14px] font-semibold leading-snug">
                <span>
                  <span className="text-ink-3">{i + 4}. </span>
                  {tx(q.q)}
                </span>
                <span className={cx("shrink-0 rounded-full px-2 py-0.5 text-[12px] tabular-nums", moved[i] ? "bg-terra-50 text-terra-700" : "bg-sand-100 text-ink-3")}>
                  {sliders[i]}/10
                </span>
              </label>
              <input
                id={`survey-slider-${i}`}
                type="range"
                min={0}
                max={10}
                step={1}
                value={sliders[i]}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setSliders((sl) => sl.map((x, j) => (j === i ? v : x)));
                  setMoved((m) => m.map((x, j) => (j === i ? true : x)));
                }}
                aria-valuetext={`${sliders[i]} / 10`}
                className="mt-2 w-full accent-terra-500"
              />
              <div className="flex justify-between text-[12px] text-ink-3">
                <span>{tx(q.low)}</span>
                <span>{tx(q.high)}</span>
              </div>
            </div>
          ))}

          <div>
            <label htmlFor="survey-text" className="text-[14px] font-semibold leading-snug">
              <span className="text-ink-3">6. </span>
              {tx(s.text.q)}
            </label>
            <textarea
              id="survey-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={2000}
              rows={3}
              placeholder={tx(s.text.placeholder)}
              className="mt-2 w-full resize-y rounded-xl border border-line-strong bg-white px-3 py-2 text-[14px] outline-none placeholder:text-ink-3 focus:border-terra-400 focus:ring-2 focus:ring-terra-100"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line px-5 py-3">
          <button type="button" onClick={dismiss} className="text-[13px] font-semibold text-ink-3 hover:text-ink">
            {tx("Not now")}
          </button>
          <button
            type="button"
            onClick={send}
            disabled={!answered}
            className="inline-flex h-9 items-center rounded-xl bg-ink px-4 text-[13px] font-semibold text-ivory hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
          >
            {tx("Send feedback")}
          </button>
        </div>
      </div>
    </div>
  );
}
