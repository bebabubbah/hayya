"use client";

import { Heart } from "lucide-react";
import { useHayya, type SaveKind } from "@/store/useHayya";
import { toast } from "@/components/ui/Toast";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

export function SaveButton({ kind, id, label, className, variant = "overlay" }: { kind: SaveKind; id: string; label: string; className?: string; variant?: "overlay" | "inline" }) {
  const saved = useHayya((s) => s.saved[kind].includes(id));
  const toggle = useHayya((s) => s.toggleSave);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? tx("Remove {v0} from saved", { v0: tx(label) }) : tx("Save {v0}", { v0: tx(label) })}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const now = toggle(kind, id);
        toast(now ? "Saved" : "Removed from saved", now ? tx("{v0} is in your Profile → Saved.", { v0: tx(label) }) : undefined, now ? "success" : "info");
      }}
      className={cx(
        "inline-flex items-center justify-center transition-all active:scale-90",
        variant === "overlay"
          ? "h-9 w-9 rounded-full bg-white/90 text-ink shadow-card backdrop-blur hover:bg-white"
          : "h-10 gap-2 rounded-xl border border-line-strong bg-white px-3.5 text-sm font-semibold text-ink hover:bg-sand-50",
        className,
      )}
    >
      <Heart className={cx("h-[17px] w-[17px] transition-colors", saved ? "fill-terra-500 text-terra-500" : "text-ink-2")} />
      {variant === "inline" && (saved ? tx("Saved") : tx("Save"))}
    </button>
  );
}
