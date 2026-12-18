"use client";

import { useState } from "react";
import { Cloud, CloudOff } from "lucide-react";
import { useSyncStatus } from "@/lib/sync/client";
import { tx } from "@/lib/i18n";
import { cx } from "@/lib/format";

/** Honest status of the shared demo data: live, offline (saved on this device) or not available. */
export function SyncBadge({ className }: { className?: string }) {
  const { status, error } = useSyncStatus();
  const [open, setOpen] = useState(false);
  const live = status === "live";
  const label = live ? tx("Shared") : status === "starting" ? tx("Connecting…") : tx("This device only");
  const detail = live
    ? tx("Synced across devices.")
    : status === "starting"
      ? tx("Connecting…")
      : status === "unavailable"
        ? tx("Saved in this browser only.")
        : tx("Offline. Changes will sync when you're back online.");
  return (
    <span className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        aria-label={`${label}. ${detail}`}
        className={cx(
          "inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-[12.5px] font-semibold",
          live ? "border-line bg-white text-ink-2" : "border-amber-300 bg-amber-50 text-amber-900",
          className,
        )}
      >
        {live || status === "starting" ? <Cloud className="h-4 w-4" /> : <CloudOff className="h-4 w-4" />}
        <span className={cx("h-1.5 w-1.5 rounded-full", live ? "bg-emerald-500" : status === "starting" ? "bg-ink-3" : "bg-amber-500")} aria-hidden="true" />
        <span className="hidden md:inline">{label}</span>
      </button>
      {open && (
        <span role="status" className="absolute end-0 top-12 z-50 w-72 rounded-2xl border border-line bg-white p-3 text-[12.5px] leading-relaxed text-ink-2 shadow-card">
          {detail}
          {error && <span className="mt-1.5 block text-amber-800">{tx(error)}</span>}
        </span>
      )}
    </span>
  );
}
