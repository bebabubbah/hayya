"use client";

import { useCallback, useEffect, useState } from "react";
import { api, useAccount } from "@/lib/platform";

const LOCAL = "hayya-dismissed-v1";
const readLocal = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL) ?? "[]") as string[];
  } catch {
    return [];
  }
};

/**
 * A box the person closed stays closed. Own accounts keep this on the server (so it survives signing out and
 * other devices); demo personas keep it on this device.
 * Returns null while unknown, so nothing flashes before it's read.
 */
export function useDismissed(id: string): [boolean | null, (dismissed: boolean) => void] {
  const account = useAccount((s) => s.account);
  const status = useAccount((s) => s.status);
  const [dismissed, setDismissed] = useState<boolean | null>(null);
  useEffect(() => {
    if (status !== "ready") return;
    let live = true;
    if (account) {
      api<{ dismissed: string[] }>("/api/me/ui")
        .then((r) => live && setDismissed(r.dismissed.includes(id)))
        .catch(() => live && setDismissed(false));
    } else {
      queueMicrotask(() => live && setDismissed(readLocal().includes(id)));
    }
    return () => {
      live = false;
    };
  }, [account, status, id]);
  const set = useCallback(
    (d: boolean) => {
      setDismissed(d);
      if (account) {
        void api("/api/me/ui", { method: "PUT", body: { id, dismissed: d } }).catch(() => undefined);
      } else {
        const s = new Set(readLocal());
        if (d) s.add(id);
        else s.delete(id);
        localStorage.setItem(LOCAL, JSON.stringify([...s]));
      }
    },
    [account, id],
  );
  return [dismissed, set];
}
