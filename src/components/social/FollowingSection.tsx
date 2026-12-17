"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Users } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { useViewer, isUpcoming } from "@/components/events/hooks";
import { Avatar, EmptyState, SectionHeader } from "@/components/ui/primitives";
import { BizLogo } from "@/components/ui/Art";
import { LinkButton } from "@/components/ui/Button";
import { EventCard } from "@/components/cards/cards";
import { FollowButton } from "./SocialButtons";
import { isPublic } from "@/lib/events/access";
import { businessById } from "@/data/businesses";
import { userById } from "@/data/users";
import { tx } from "@/lib/i18n";

/** Who I follow, and their upcoming events. */
export function FollowingSection({ className }: { className?: string }) {
  const v = useViewer();
  const all = useHayya((s) => s.follows);
  const events = useHayya((s) => s.events);
  const mine = useMemo(() => all.filter((f) => f.followerId === v.userId), [all, v.userId]);
  const upcoming = useMemo(() => {
    const orgs = new Set(mine.filter((f) => f.targetType === "organiser").map((f) => f.targetId));
    const biz = new Set(mine.filter((f) => f.targetType === "business").map((f) => f.targetId));
    return events
      .filter((e) => isPublic(e) && isUpcoming(e) && (orgs.has(e.organiserId) || (e.sponsors ?? []).some((s) => biz.has(s.businessId))))
      .sort((a, b) => a.start.localeCompare(b.start))
      .slice(0, 6);
  }, [mine, events]);

  return (
    <section id="following" className={className}>
      <SectionHeader title={tx("People you follow")} />
      {mine.length === 0 ? (
        <EmptyState icon={<Users className="h-5 w-5" />} title={tx("Follow local businesses and organisers to hear about their events")} action={<LinkButton href="/market">{tx("Find local makers")}</LinkButton>} />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {mine.map((f) => {
              const biz = f.targetType === "business" ? businessById(f.targetId) : undefined;
              const person = f.targetType === "organiser" ? userById(f.targetId) : undefined;
              const name = tx(biz?.name ?? person?.name ?? "");
              const href = biz ? `/market/store/${f.targetId}` : `/profile/${f.targetId}`;
              return (
                <li key={f.id} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
                  {biz ? <BizLogo business={biz} className="h-10 w-10 text-[14px]" /> : <Avatar name={name} color={person?.color ?? "#6b7446"} size={40} />}
                  <Link href={href} className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-ink hover:underline">{name}</span>
                    <span className="block truncate text-[12.5px] text-ink-2">{biz ? tx("Local business") : tx("Event organiser")}</span>
                  </Link>
                  <FollowButton type={f.targetType} targetId={f.targetId} size="sm" />
                </li>
              );
            })}
          </ul>
          {upcoming.length > 0 && (
            <>
              <h3 className="mb-3 mt-6 text-[15px] font-bold text-ink">{tx("Coming up from people you follow")}</h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {upcoming.map((e) => (
                  <EventCard key={e.id} event={e} layout="row" />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
