"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { storyForDay, visitorForDay } from "@/lib/ghafSchedule";
import { LinkButton } from "@/components/ui/Button";
import { GhafLeaf } from "./GhafLeaf";
import { useDubaiToday } from "./useGhafDay";
import { tx, txOther } from "@/lib/i18n";

/** Discover-page band: today's leaf and visitor from the Ghaf tree. */
export function GhafBand() {
  const day = useDubaiToday();
  const read = useHayya((s) => s.ghaf.read);
  const story = day ? storyForDay(day) : null;
  const visitor = day ? visitorForDay(day) : null;

  return (
    <section aria-labelledby="ghaf-band-h" className="overflow-hidden rounded-[28px] border border-line bg-paper">
      <div className="grid md:grid-cols-[1.1fr_1fr]">
        <Link href="/ghaf" className="relative block min-h-[200px] md:min-h-[260px]" aria-label={tx("Open the Ghaf tree")}>
          <Image src="/ghaf/scene.jpg" alt={tx("A lone ghaf tree on a sand dune")} fill sizes="(max-width: 768px) 100vw, 600px" className="object-cover object-[66%_50%]" />
          {visitor && (
            <span className="absolute bottom-3 start-3 flex items-center gap-2 rounded-full bg-ivory/90 py-1 ps-1 pe-3 text-[12.5px] font-semibold text-ink shadow-card">
              <span className="relative h-7 w-7 overflow-hidden rounded-full bg-sand-100">
                <Image src={visitor.image} alt="" fill sizes="28px" className="object-contain" />
              </span>
              {tx("Today's visitor:")} {tx(visitor.name)}
            </span>
          )}
        </Link>
        <div className="flex flex-col justify-center p-6 sm:p-8">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-terra-500">
            <GhafLeaf className="h-4 w-4" /> {tx("From the Ghaf tree ·")}{" "}
            <span lang="ar" className="normal-case tracking-normal">
              حكاية غافة
            </span>
          </p>
          <h2 id="ghaf-band-h" className="mt-2 font-display text-[26px] font-semibold leading-tight">
            {story ? tx(story.title) : <span className="block h-8 w-3/4 animate-pulse rounded-lg bg-sand-100" />}
          </h2>
          {story && (
            <p dir="auto" className="mt-1 text-[16px] text-ink-2">
              {txOther(story.title, story.titleAr)}
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <LinkButton href="/ghaf" iconRight={<ArrowRight className="h-4 w-4" />}>
              {story && read.includes(story.id) ? tx("Back to the tree") : tx("Catch today's leaf")}
            </LinkButton>
            <Link href="/ghaf/companion" className="text-[13.5px] font-semibold text-terra-600 hover:underline">
              {tx("Choose a wildlife companion")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
