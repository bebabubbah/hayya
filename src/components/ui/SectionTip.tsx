"use client";

import { useSyncExternalStore } from "react";
import { Lightbulb, X } from "lucide-react";
import { tx } from "@/lib/i18n";
import { cx } from "@/lib/format";

// A short tip shown the first time someone opens a section, until they dismiss it.
// "Show page tips again" on the profile brings them all back.

const PREFIX = "hayya-tip-";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function seen(id: string) {
  try {
    return !!localStorage.getItem(PREFIX + id);
  } catch {
    return true;
  }
}

export function resetTips() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {}
  notify();
}

export function SectionTip({ id, title, children, className }: { id: string; title: string; children: string; className?: string }) {
  // Hidden on the server and until the browser says it hasn't been dismissed, so it never flashes.
  const hidden = useSyncExternalStore(subscribe, () => seen(id), () => true);
  if (hidden) return null;
  const dismiss = () => {
    try {
      localStorage.setItem(PREFIX + id, "1");
    } catch {}
    notify();
  };
  return (
    <div role="note" className={cx("flex items-start gap-3 rounded-2xl border border-saffron-100 bg-saffron-50 p-3.5", className)}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-saffron-500">
        <Lightbulb className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold">{tx(title)}</p>
        <p className="mt-0.5 text-[13.5px] text-ink-2">{tx(children)}</p>
      </div>
      <button type="button" onClick={dismiss} className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-semibold text-ink-2 hover:bg-white hover:text-ink">
        <span className="sr-only">{tx("Dismiss tip")}</span>
        <span aria-hidden className="hidden sm:inline">{tx("Got it")}</span>
        <X aria-hidden className="h-4 w-4 sm:hidden" />
      </button>
    </div>
  );
}
