import type { Rarity, Stamp } from "@/lib/types";
import { Glyph } from "@/components/ui/Icon";
import { cx } from "@/lib/format";

const rarityRing: Record<Rarity, string> = {
  Common: "#d9c3a0",
  Uncommon: "#8ea489",
  Rare: "#d07c56",
  Legendary: "#e0ae4a",
};

/** A postage-style passport stamp: perforated edge, rarity ring, glyph. */
export function StampArt({ stamp, size = 96, locked = false, className }: { stamp: Stamp; size?: number; locked?: boolean; className?: string }) {
  const teeth = 28;
  const r = 46;
  const holes = Array.from({ length: teeth }, (_, i) => {
    const a = (i / teeth) * Math.PI * 2;
    return { x: Math.round((50 + Math.cos(a) * r) * 100) / 100, y: Math.round((50 + Math.sin(a) * r) * 100) / 100 };
  });
  return (
    <div className={cx("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <circle cx="50" cy="50" r="47" fill={locked ? "#efe7da" : stamp.color} />
        {holes.map((h, i) => (
          <circle key={i} cx={h.x} cy={h.y} r="2.6" fill="#fbf7f0" />
        ))}
        <circle cx="50" cy="50" r="38" fill="none" stroke={locked ? "#d9c3a0" : rarityRing[stamp.rarity]} strokeWidth="2.5" strokeDasharray={stamp.rarity === "Legendary" ? "0" : "3 2.5"} />
        <circle cx="50" cy="50" r="33" fill={locked ? "#f6efe4" : "rgb(255 255 255 / 0.1)"} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <Glyph name={stamp.glyph} className={cx(locked ? "text-sand-300" : "text-white")} strokeWidth={1.7} style={{ width: size * 0.34, height: size * 0.34 }} />
      </div>
    </div>
  );
}
