"use client";

import { useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { useDismissed } from "@/components/roles/useDismissed";
import { useHayya } from "@/store/useHayya";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

/**
 * A box the person can remove for good: slide it sideways on a phone, or press the close button on a laptop.
 * Once removed it stays removed (saved per account, or on this device for demo personas).
 */
export function SwipeAway({ id, className, dark = true, children }: { id: string; className?: string; dark?: boolean; children: ReactNode }) {
  // each demo persona keeps its own choice on a shared device
  const role = useHayya((s) => s.role);
  const [dismissed, setDismissed] = useDismissed(`${id}:${role}`);
  const [drag, setDrag] = useState({ x: 0, dragging: false });
  const start = useRef<{ x: number; y: number } | null>(null);
  if (dismissed === null || dismissed) return null;
  const hide = (dir: 1 | -1) => {
    setDrag({ x: dir * (window.innerWidth || 800), dragging: false });
    setTimeout(() => setDismissed(true), 220);
  };
  const end = () => {
    if (!start.current) return;
    start.current = null;
    if (Math.abs(drag.x) > 90) hide(drag.x > 0 ? 1 : -1);
    else setDrag({ x: 0, dragging: false });
  };
  return (
    <div
      className={cx("relative touch-pan-y select-none", className)}
      style={{ transform: `translateX(${drag.x}px)`, opacity: 1 - Math.min(0.8, Math.abs(drag.x) / 400), transition: drag.dragging ? "none" : "transform 220ms ease, opacity 220ms ease" }}
      onPointerDown={(e) => {
        // slide from anywhere except the controls inside
        if ((e.target as HTMLElement).closest("input,button,a,textarea,select")) return;
        start.current = { x: e.clientX, y: e.clientY };
        setDrag({ x: 0, dragging: true });
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        const dx = e.clientX - start.current.x;
        // a mostly vertical move is scrolling, not sliding
        if (Math.abs(e.clientY - start.current.y) > 40 && Math.abs(dx) < 30) {
          start.current = null;
          return setDrag({ x: 0, dragging: false });
        }
        setDrag({ x: dx, dragging: true });
      }}
      onPointerUp={end}
      onPointerLeave={end}
      onPointerCancel={() => {
        start.current = null;
        setDrag({ x: 0, dragging: false });
      }}
    >
      {children}
      <button
        type="button"
        onClick={() => hide(1)}
        aria-label={tx("Remove this box")}
        className={cx("absolute end-3 top-3 z-10 hidden h-9 w-9 place-items-center rounded-full backdrop-blur sm:grid", dark ? "bg-white/15 text-white hover:bg-white/25" : "bg-ink/5 text-ink-2 hover:bg-ink/10")}
      >
        <X className="h-4 w-4" />
      </button>
      <p className={cx("pointer-events-none absolute bottom-2.5 end-4 z-10 flex items-center gap-1 text-[11.5px] sm:hidden", dark ? "text-white/70" : "text-ink-3")}>
        {tx("Slide sideways to remove")} <span aria-hidden="true">⇆</span>
      </p>
    </div>
  );
}
