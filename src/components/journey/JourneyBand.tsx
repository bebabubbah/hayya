import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { tx } from "@/lib/i18n";

/** Entry to the 3D journey from Discover. */
export function JourneyBand() {
  return (
    <Link
      href="/journey"
      className="group relative block overflow-hidden rounded-[28px] bg-[linear-gradient(180deg,#141a3a_0%,#5a4878_38%,#e0906a_72%,#efb27a_100%)] text-white"
      aria-label={tx("From sand to stars: a 3D journey through five UAE landscapes")}
    >
      <svg viewBox="0 0 800 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[55%] w-full" aria-hidden="true">
        <path d="M0 150 C 120 110, 200 120, 300 140 S 470 170, 560 128 S 720 100, 800 120 V220 H0Z" fill="#b8693c" opacity="0.75" />
        <path d="M0 180 C 140 150, 260 160, 380 178 S 600 200, 800 165 V220 H0Z" fill="#8f4a2a" />
        <g className="transition-transform duration-[1200ms] group-hover:-translate-y-1" fill="#2a1a14">
          <path d="M618 166 L620 130 C 612 124, 596 122, 584 126 C 600 112, 640 110, 660 124 C 650 124, 636 126, 624 132 L626 166Z" />
        </g>
      </svg>
      <span className="absolute end-[12%] top-[16%] h-10 w-10 rounded-full bg-[#fff4d8] shadow-[0_0_60px_20px_rgba(255,220,170,0.35)]" aria-hidden="true" />
      <div className="relative flex min-h-[260px] flex-col justify-between gap-6 p-6 sm:min-h-[300px] sm:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/75">{tx("3D journey")}</p>
        <div>
          <h2 className="font-display font-semibold text-[40px] leading-[0.95] tracking-[-0.02em] sm:text-[64px]">{tx("From sand to stars")}</h2>
          <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-[#141a3a]">
            {tx("Begin the journey")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
