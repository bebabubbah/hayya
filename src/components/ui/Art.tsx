import { kindMeta, type OsmKind } from "@/lib/nearby";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";
import type { Business } from "@/lib/types";

/** Picture for an everyday OpenStreetMap place: a category tile drawn in code (no photo of the real place exists in Hayya). */
export function PlaceArt({ kind, className, iconClass = "h-1/2 w-1/2" }: { kind: OsmKind; className?: string; iconClass?: string }) {
  const m = kindMeta[kind];
  const Icon = m.icon;
  return (
    <span
      aria-hidden="true"
      className={cx("relative flex items-center justify-center overflow-hidden text-white", className)}
      style={{
        backgroundColor: m.color,
        backgroundImage: `radial-gradient(circle at 25% 20%, rgba(255,255,255,0.28), transparent 55%), repeating-linear-gradient(135deg, rgba(255,255,255,0.07) 0 6px, transparent 6px 14px), linear-gradient(160deg, ${m.color}, rgba(0,0,0,0.25))`,
      }}
    >
      <Icon className="absolute -bottom-[18%] -end-[14%] h-[80%] w-[80%] opacity-15" strokeWidth={1.25} />
      <Icon className={cx("relative drop-shadow-sm", iconClass)} strokeWidth={1.75} />
    </span>
  );
}

const PALETTE = ["#b4532a", "#8a5a3b", "#2f6b5b", "#7a5c99", "#3f6f8f", "#a3742a", "#9b3b52", "#4f7a3a"];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function initials(name: string) {
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w && !/^(al|the|and|of|&)$/i.test(w));
  return words.slice(0, 2).map((w) => [...w][0]).join("").toUpperCase() || "•";
}

/** Generated logo for a fictional demo business: a monogram seal in a colour picked from its id. */
export function BizLogo({ business, className }: { business: Pick<Business, "id" | "name">; className?: string }) {
  const c = PALETTE[hash(business.id) % PALETTE.length];
  const name = tx(business.name);
  return (
    <span
      role="img"
      aria-label={tx("{v0} logo", { v0: name })}
      title={tx("{v0} logo", { v0: name })}
      className={cx("relative inline-flex shrink-0 items-center justify-center rounded-2xl font-display font-semibold text-white ring-2 ring-white", className ?? "h-12 w-12 text-[17px]")}
      style={{ background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.3), transparent 60%), ${c}` }}
    >
      <span className="absolute inset-[3px] rounded-[13px] border border-white/35" aria-hidden="true" />
      <span className="relative leading-none">{initials(name)}</span>
    </span>
  );
}
