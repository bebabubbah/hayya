"use client";

import { useEffect, useState } from "react";
import { speciesById, type CompanionLook, type WildCompanion } from "@/data/companions";
import { cx } from "@/lib/format";

/** A rendered portrait of a species and look (cached). Falls back to the species' initial without WebGL. */
export function SpeciesThumb({ speciesId, look, className, alt = "" }: { speciesId: string; look: CompanionLook; className?: string; alt?: string }) {
  const s = speciesById(speciesId);
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!s) return;
    let live = true;
    // three.js loads only when a portrait actually has to be drawn
    import("./stage")
      .then(({ thumbnail, webglAvailable }) => (live && webglAvailable() ? thumbnail(s, look) : null))
      .then((u) => live && u && setSrc(u))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [s, look]);
  if (!s) return null;
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={cx("object-contain", className)} draggable={false} />
  ) : (
    <span className={cx("grid place-items-center", className)} aria-hidden={!alt}>
      <span className="h-1/2 w-1/2 animate-pulse rounded-full bg-sand-200/80" />
    </span>
  );
}

/** A person's companion as a round avatar: saved portrait if there is one, otherwise rendered on the fly. */
export function CompanionAvatar({ companion, size = 40, className, ring = true }: { companion: WildCompanion; size?: number; className?: string; ring?: boolean }) {
  const s = speciesById(companion.speciesId);
  return (
    <span
      className={cx("relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-b from-[#f6ead6] to-[#e7d3b0]", ring && "ring-2 ring-white", className)}
      style={{ width: size, height: size }}
      title={companion.name || s?.name}
    >
      {companion.thumb ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={companion.thumb} alt="" className="h-[118%] w-[118%] max-w-none object-contain" draggable={false} />
      ) : (
        <SpeciesThumb speciesId={companion.speciesId} look={companion.look} className="h-[118%] w-[118%] max-w-none" />
      )}
    </span>
  );
}
