"use client";

import Link from "next/link";
import { Sparkles, Trophy } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { buttonClass } from "@/components/ui/Button";
import { Badge } from "@/components/ui/primitives";
import { StampArt } from "@/components/play/StampArt";
import { useHayya } from "@/store/useHayya";
import { stamps } from "@/data/play";
import { tx } from "@/lib/i18n";

export function Celebration() {
  const c = useHayya((s) => s.celebration);
  const dismiss = useHayya((s) => s.dismissCelebration);
  const stamp = c?.stampId ? stamps.find((s) => s.id === c.stampId) : undefined;

  return (
    <Modal open={!!c} onClose={dismiss} title={c?.kind === "stamp" ? tx("New passport stamp") : c?.title ?? ""} size="sm">
      {c && (
        <div className="flex flex-col items-center py-2 text-center">
          {stamp ? (
            <div className="animate-pop">
              <StampArt stamp={stamp} size={140} />
            </div>
          ) : (
            <div className="flex h-24 w-24 animate-pop items-center justify-center rounded-full bg-saffron-50 text-saffron-500">
              <Trophy className="h-11 w-11" />
            </div>
          )}
          {stamp && (
            <>
              <p className="mt-5 font-display text-2xl font-semibold">{tx(stamp.name)}</p>
              <div className="mt-2 flex gap-1.5">
                <Badge tone="saffron">{tx(stamp.rarity)}</Badge>
                <Badge>{tx(stamp.collection)}</Badge>
              </div>
            </>
          )}
          <p className="mt-3 max-w-xs text-sm text-ink-2">{c.subtitle}</p>
          {c.xp ? (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-terra-50 px-3 py-1.5 text-sm font-bold text-terra-700">
              <Sparkles className="h-4 w-4" /> +{c.xp} {tx("XP")}
            </p>
          ) : null}
          <div className="mt-6 flex w-full gap-2">
            <button type="button" onClick={dismiss} className={buttonClass("secondary", "md", "flex-1")}>
              {tx("Keep exploring")}
            </button>
            <Link href="/play" onClick={dismiss} className={buttonClass("primary", "md", "flex-1")}>
              {tx("Open passport")}
            </Link>
          </div>
        </div>
      )}
    </Modal>
  );
}
