"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { useHayya, currentUserId } from "@/store/useHayya";
import { dubaiDayKey, isDayKey } from "@/lib/ghafSchedule";
import type { GhafProgress } from "@/data/wildlife";
import { storyById } from "@/data/ghaf";

// The real calendar day in Asia/Dubai, read only in the browser (null during server render),
// re-checked every minute so the leaf changes at local midnight without a reload.
const subscribe = (cb: () => void) => {
  const t = setInterval(cb, 60_000);
  return () => clearInterval(t);
};
const getDay = () => dubaiDayKey(new Date());
const getServerDay = () => null;

export function useDubaiToday() {
  return useSyncExternalStore(subscribe, getDay, getServerDay);
}

/**
 * The day the Ghaf page shows. `?date=YYYY-MM-DD` previews another day for QA;
 * it is clearly flagged in the UI and never counts as "today" for daily rewards.
 */
export function useGhafDay() {
  const params = useSearchParams();
  const real = useDubaiToday();
  const q = params.get("date");
  const override = isDayKey(q) ? q : null;
  return { day: override ?? real, realDay: real, qa: !!override && override !== real };
}

/** Progress used by unlock rules for companion items. */
export function useGhafProgress(realDay: string | null): GhafProgress {
  const ghaf = useHayya((s) => s.ghaf);
  const memories = useHayya((s) => s.memories);
  const accountId = useHayya((s) => s.accountId);
  const me = currentUserId("member", accountId);
  return useMemo(() => {
    const cats = new Set<string>();
    ghaf.read.forEach((id) => {
      const st = storyById(id);
      if (st) cats.add(st.category);
    });
    return {
      read: ghaf.read.length,
      readToday: !!realDay && ghaf.readDays.includes(realDay),
      met: ghaf.met.length,
      submitted: memories.filter((m) => m.submittedBy === me).length,
      readCategories: [...cats],
    };
  }, [ghaf, memories, me, realDay]);
}
