"use client";

import Link from "next/link";
import { ArrowUpRight, Eye, HandHeart } from "lucide-react";
import { useHayya, publicContributions } from "@/store/useHayya";
import { tx } from "@/lib/i18n";
import { pageClass } from "@/components/ui/primitives";
import { Photo } from "@/components/ui/Photo";
import { LinkButton } from "@/components/ui/Button";

const spaces = [
  { href: "/ghaf", title: "Ghaf Tree", img: "/images/ghaf.jpg" },
  { href: "/ghaf/sharing", title: "Sharing Circle", img: "/images/basket.jpg" },
  { href: "/journey", title: "Sand to Stars", img: "/images/milkyway.jpg" },
  { href: "/play", title: "Play", img: "/images/falcon.jpg" },
];

export function CommunityView() {
  const contributions = useHayya((s) => s.contributions);
  const memories = useHayya((s) => s.memories);
  const sightings = useHayya((s) => s.sightings);
  const shared = publicContributions({ contributions, memories }).length;
  const seen = sightings.filter((x) => x.status === "Approved").length;
  return (
    <div className={pageClass}>
      <h1 className="font-display text-[30px] font-semibold tracking-tight sm:text-[34px]">{tx("Community")}</h1>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {spaces.map((x) => (
          <Link key={x.href} href={x.href} className="group flex overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-shadow hover:shadow-lift">
            <div className="relative w-32 shrink-0 bg-sand-100 sm:w-40">
              <Photo src={x.img} alt="" sizes="160px" className="transition-transform duration-700 group-hover:scale-105" />
            </div>
            <div className="flex items-center p-4">
              <p className="flex items-center gap-1.5 font-display text-[20px] font-semibold">
                {tx(x.title)} <ArrowUpRight className="h-4 w-4 text-ink-3 rtl:-scale-x-100" />
              </p>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-paper p-4">
          <p className="flex items-center gap-2 text-sm">
            <HandHeart className="h-4 w-4" /> {tx("{v0} shared", { v0: shared })}
          </p>
          <LinkButton href="/ghaf/sharing/new" size="sm" variant="secondary">
            {tx("Share something")}
          </LinkButton>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-paper p-4">
          <p className="flex items-center gap-2 text-sm">
            <Eye className="h-4 w-4" /> {tx("{v0} sighting(s)", { v0: seen })}
          </p>
          <LinkButton href="/map?submit=1" size="sm" variant="secondary">
            {tx("Report a sighting")}
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
