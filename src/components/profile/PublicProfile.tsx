"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useParams } from "next/navigation";
import { Building2, CalendarCheck, Handshake, Star, Store, UserX, Users } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { userById } from "@/data/users";
import { businessById } from "@/data/businesses";
import { levelFor } from "@/data/play";
import { fmtDate } from "@/lib/format";
import { Avatar, Badge, EmptyState, SectionHeader, pageClass } from "@/components/ui/primitives";
import { LinkButton } from "@/components/ui/Button";
import { DemoTag } from "@/components/ui/trust";
import { EventCard } from "@/components/cards/cards";
import { Photo } from "@/components/ui/Photo";
import { tx } from "@/lib/i18n";
import { FollowButton, FollowerCount, MessageButton } from "@/components/social/SocialButtons";

export function PublicProfile() {
  const { id } = useParams<{ id: string }>();
  const user = userById(id);
  const events = useHayya((s) => s.events);
  const feedback = useHayya((s) => s.feedback);
  const collabs = useHayya((s) => s.collaborations);

  const organised = useMemo(() => events.filter((e) => e.organiserId === id && (e.status === "Published" || e.status === "Completed")), [events, id]);
  const partners = useMemo(() => Array.from(new Set(collabs.filter((c) => c.organiserId === id && c.status === "Accepted").map((c) => c.businessId))), [collabs, id]);

  if (!user)
    return (
      <div className={pageClass}>
        <EmptyState icon={<UserX className="h-5 w-5" />} title={tx("Profile not found")} action={<LinkButton href="/">{tx("Back to Discover")}</LinkButton>} />
      </div>
    );

  const people = organised.reduce((n, e) => n + e.registered, 0);
  const upcoming = organised.filter((e) => e.status === "Published");
  const past = organised.filter((e) => e.status === "Completed");
  const isOrganiser = user.role === "organiser" || organised.length > 0;

  return (
    <div className={pageClass}>
      <section className="grain relative overflow-hidden rounded-[28px] bg-sand-100 p-6 sm:p-8">
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar name={user.name} color={user.color} size={96} />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-terra-600">{isOrganiser ? tx("Community organiser") : user.role === "business" ? tx("Local business owner") : tx("{v0} · community member", { v0: levelFor(user.xp).current.name })}</p>
            <h1 className="mt-1 font-display text-[34px] font-semibold leading-tight">{tx(user.name)}</h1>
            <p className="text-[13.5px] text-ink-2">
              {user.handle ? `@${user.handle} · ` : ""}{tx(user.area)}
              {user.age ? ` · ${user.age}` : ""} {tx("· on Hayya since")} {fmtDate(user.joined)}
            </p>
            <p className="mt-2 max-w-2xl text-[15px] text-ink-2">{tx(user.bio)}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(user.skills ?? user.interests).map((s) => (
                <Badge key={s} tone="white">
                  {tx(s)}
                </Badge>
              ))}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            {user.handle ? <DemoTag label="Fictional profile" /> : null}
            {isOrganiser && (
              <div className="flex flex-wrap items-center gap-2">
                <FollowButton type="organiser" targetId={user.id} />
                <MessageButton type="organiser" targetId={user.id} />
              </div>
            )}
            {isOrganiser && <FollowerCount type="organiser" targetId={user.id} />}
          </div>
        </div>
      </section>

      {user.role === "business" && user.businessId && (
        <div className="mt-6">
          <LinkButton href={`/market/store/${user.businessId}`} icon={<Store className="h-4 w-4" />}>
            {tx("Visit")} {businessById(user.businessId)?.name}
          </LinkButton>
        </div>
      )}

      {isOrganiser && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [Users, people.toLocaleString(), tx("People brought together")],
              [CalendarCheck, String(organised.length), tx("Events organised")],
              [Handshake, String(partners.length), tx("Business partners")],
              [Star, user.xp.toLocaleString(), tx("Community XP")],
            ].map(([Icon, v, l]) => {
              const I = Icon as typeof Users;
              return (
                <div key={l as string} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                  <I className="h-5 w-5 text-terra-500" />
                  <p className="mt-2 text-2xl font-bold">{v as string}</p>
                  <p className="text-[12.5px] text-ink-2">{l as string}</p>
                </div>
              );
            })}
          </div>

          <section className="mt-10">
            <SectionHeader eyebrow={tx("Portfolio")} title={tx("Upcoming events")} />
            {upcoming.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
            ) : (
              <p className="rounded-2xl bg-paper p-5 text-[14px] text-ink-2">{tx("No upcoming events")}</p>
            )}
          </section>

          {past.length > 0 && (
            <section className="mt-10">
              <SectionHeader title={tx("Past events")} />
              <div className="grid gap-3 md:grid-cols-2">
                {past.map((e) => {
                  const fb = feedback.filter((f) => f.eventId === e.id);
                  return (
                    <div key={e.id} className="grid gap-2">
                      <EventCard event={e} layout="row" />
                      {(e.outcome || fb.length > 0) && (
                        <div className="rounded-2xl bg-paper px-4 py-3 text-[13.5px] text-ink-2">
                          {e.outcome && <p>“{e.outcome}”</p>}
                          {fb.length > 0 && (
                            <p className="mt-1 text-[12px] text-ink-3">
                              {tx("{v0}/5 · {v1} rating(s)", { v0: (fb.reduce((n, f) => n + f.rating, 0) / fb.length).toFixed(1), v1: fb.length })}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section className="mt-10 pb-10">
            <SectionHeader title={tx("Worked with")} />
            {partners.length ? (
              <div className="flex flex-wrap gap-3">
                {partners.map((bid) => {
                  const b = businessById(bid)!;
                  return (
                    <Link key={bid} href={`/market/store/${bid}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white py-2 ps-2 pe-4 shadow-card hover:shadow-lift">
                      <span className="relative h-10 w-10 overflow-hidden rounded-xl">
                        <Photo src={b.image} alt="" sizes="40px" />
                      </span>
                      <span>
                        <span className="block text-[14px] font-semibold">{tx(b.name)}</span>
                        <span className="block text-[12px] text-ink-3">{tx(b.type)}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="flex items-center gap-2 rounded-2xl bg-paper p-5 text-[14px] text-ink-2">
                <Building2 className="h-4 w-4" /> {tx("None yet")}
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
