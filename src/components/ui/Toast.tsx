"use client";

import { create } from "zustand";
import { CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

type ToastTone = "success" | "info" | "warn";
interface ToastItem {
  id: number;
  title: string;
  body?: string;
  tone: ToastTone;
}

const useToasts = create<{ items: ToastItem[]; push: (t: Omit<ToastItem, "id">) => void; remove: (id: number) => void }>((set) => ({
  items: [],
  push: (t) => {
    const id = Date.now() + Math.random();
    set((s) => ({ items: [...s.items.slice(-2), { ...t, id }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((x) => x.id !== id) })), 3800);
  },
  remove: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}));

export function toast(title: string, body?: string, tone: ToastTone = "success") {
  useToasts.getState().push({ title, body, tone });
}

export function Toaster() {
  const { items, remove } = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[3000] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pe-6">
      {items.map((t) => {
        const Icon = t.tone === "success" ? CheckCircle2 : t.tone === "warn" ? TriangleAlert : Info;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => remove(t.id)}
            className="pointer-events-auto flex w-full max-w-sm animate-sheet-up items-start gap-3 rounded-2xl bg-ink px-4 py-3 text-start text-ivory shadow-pop"
          >
            <Icon className={cx("mt-0.5 h-5 w-5 shrink-0", t.tone === "success" ? "text-sage-400" : t.tone === "warn" ? "text-saffron-400" : "text-sand-300")} />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{tx(t.title)}</span>
              {t.body && <span className="mt-0.5 block text-[13px] text-ivory/70">{tx(t.body)}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
