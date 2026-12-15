import Image from "next/image";
import { cx } from "@/lib/format";
import { animalById, itemById, type Companion } from "@/data/wildlife";
import { GhafLeaf } from "./GhafLeaf";
import { tx } from "@/lib/i18n";

// Sadu-style band: red ground, black and white stepped triangles (a common Sadu motif).
const SADU = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="#8f2d1f"/><path d="M0 16 L8 8 L16 16Z" fill="#1d1612"/><path d="M4 0 L8 4 L12 0Z" fill="#f3eadb"/><rect x="7" y="10" width="2" height="2" fill="#f3eadb"/></svg>',
)}")`;
// Talli-style braid: alternating silver and gold threads.
const TALLI = "repeating-linear-gradient(135deg, #d8c27a 0 3px, #f5f1e6 3px 5px, #b9bec4 5px 8px, #f5f1e6 8px 10px)";

export function DallahGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M12 2.5v1.5" />
        <path d="M9.5 6.5 Q12 3.8 14.5 6.5" />
        <path d="M9.6 6.6 L9 10 Q6.6 13 7.2 17.5 Q7.6 20.5 12 20.8 Q16.4 20.5 16.8 17.5 Q17.4 13 15 10 L14.4 6.6" />
        <path d="M8.3 11.5 Q4.6 9.5 2.8 5.8 Q4.4 7.2 6 7.4" />
        <path d="M16.2 11 Q19.6 11.6 19 15.4 Q18.6 17.2 16.9 17.6" />
        <path d="M7.4 15.4 H16.6" />
      </g>
    </svg>
  );
}

export function CharmMark({ id, className }: { id: string; className?: string }) {
  if (id === "ch-leaf") return <GhafLeaf className={className} />;
  if (id === "ch-dallah") return <DallahGlyph className={cx("text-saffron-500", className)} />;
  if (id === "ch-pearl")
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="pearl-g" cx="38%" cy="35%" r="65%">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.6" stopColor="#ece6dc" />
            <stop offset="1" stopColor="#c9bfae" />
          </radialGradient>
        </defs>
        <circle cx="12" cy="12" r="7.5" fill="url(#pearl-g)" />
      </svg>
    );
  return null;
}

export function FrameSwatch({ id, className }: { id: string; className?: string }) {
  return (
    <span
      className={cx("block rounded-md", className)}
      style={id === "fr-sadu" ? { backgroundImage: SADU, backgroundSize: "10px 10px" } : id === "fr-talli" ? { backgroundImage: TALLI } : { background: "#e8d9c0" }}
      aria-hidden="true"
    />
  );
}

/** Portrait of a companion: backdrop photo, the animal, a woven frame and one small charm. */
export function CompanionPortrait({ companion, className, sizes = "240px", priority }: { companion: Companion; className?: string; sizes?: string; priority?: boolean }) {
  const animal = animalById(companion.animalId);
  const backdrop = itemById(companion.backdrop);
  if (!animal) return null;
  const frame = companion.frame;
  const charm = companion.charm;
  const tall = animal.ratio < 1;
  return (
    <div
      className={cx("relative aspect-square overflow-hidden rounded-[22px]", frame === "fr-plain" && "ring-1 ring-sand-300", className)}
      style={frame === "fr-sadu" ? { backgroundImage: SADU, backgroundSize: "14px 14px", padding: 7 } : frame === "fr-talli" ? { backgroundImage: TALLI, padding: 5 } : undefined}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[17px] bg-sand-100">
        {backdrop?.image && <Image src={backdrop.image} alt="" fill sizes={sizes} className="object-cover" />}
        <div className={cx("absolute inset-0", companion.backdrop === "bg-night" ? "bg-gradient-to-t from-night-900/30 to-transparent" : "bg-gradient-to-t from-sand-200/60 via-transparent to-transparent")} />
        {/* soft contact shadow */}
        <div className="absolute bottom-[7%] left-1/2 h-[7%] w-[62%] -translate-x-1/2 rounded-[50%] bg-black/30 blur-md" aria-hidden="true" />
        <div className={cx("absolute bottom-[8%] left-1/2 -translate-x-1/2", tall ? "h-[80%] w-[70%]" : "h-[66%] w-[86%]")}>
          <Image
            src={animal.image}
            alt={tx("{v0}, your companion", { v0: tx(animal.name) })}
            fill
            sizes={sizes}
            priority={priority}
            className={cx("object-contain object-bottom drop-shadow-[0_6px_10px_rgb(0_0_0/0.18)]", animal.facing === "left" && "-scale-x-100")}
            style={{ filter: "saturate(0.95) sepia(0.06)" }}
          />
        </div>
        {charm !== "ch-none" && (
          <span className="absolute end-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-ivory/90 shadow-card ring-1 ring-sand-300" title={itemById(charm)?.name}>
            <CharmMark id={charm} className="h-6 w-6" />
          </span>
        )}
      </div>
    </div>
  );
}
