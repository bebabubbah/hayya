"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Bell, Bookmark, CalendarCheck, ChevronRight, Lightbulb, Camera, Compass, ExternalLink, Package, Store } from "lucide-react";
import { useHayya, type SaveKind } from "@/store/useHayya";
import { demoAccounts, userById } from "@/data/users";
import { placeById } from "@/data/places";
import { businessById, businesses } from "@/data/businesses";
import { levelFor } from "@/data/play";
import { aed, fmtDate, timeAgo } from "@/lib/format";
import { Avatar, Badge, EmptyState, SectionHeader, Tabs, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { startTour } from "@/components/shell/Tour";
import { LangSwitch } from "@/components/shell/LangSwitch";
import { resetTips } from "@/components/ui/SectionTip";
import { DemoTag, StatusPill, TrustBadge } from "@/components/ui/trust";
import { EventCard, PlaceCard, ProductCard, BusinessCard } from "@/components/cards/cards";
import { ProfileCompanion } from "@/components/ghaf/ProfileCompanion";
import { tx } from "@/lib/i18n";
import { useMe } from "@/components/shell/useMe";
import { FollowingSection } from "@/components/social/FollowingSection";
import { OrganiserCard } from "./OrganiserCard";

const workspace: Record<string, { href: string; label: string }> = {
  member: { href: "/play", label: "Open passport" },
  organiser: { href: "/organise/events", label: "My events" },
  business: { href: "/business", label: "Seller studio" },
  admin: { href: "/admin", label: "Moderation" },
};

export function ProfileView() {
  const role = useHayya((s) => s.role);
  const saved = useHayya((s) => s.saved);
  const rsvps = useHayya((s) => s.rsvps);
  const checkins = useHayya((s) => s.checkins);
  const events = useHayya((s) => s.events);
  const products = useHayya((s) => s.products);
  const enquiries = useHayya((s) => s.enquiries);
  const sightings = useHayya((s) => s.sightings);
  const xp = useHayya((s) => s.xp);
  const stampsEarned = useHayya((s) => s.stampsEarned);
  const [tab, setTab] = useState<SaveKind>("places");

  const me = useMe();
  const user = userById(me.id) ?? userById(demoAccounts[role].userId)!;
  const lvl = levelFor(xp);
  const going = useMemo(() => events.filter((e) => rsvps.includes(e.id)), [events, rsvps]);
  const orders = useMemo(() => enquiries.filter((e) => e.from.includes("(you)")), [enquiries]);
  const mySightings = useMemo(() => sightings.filter((s) => s.submittedBy === demoAccounts.member.userId), [sightings]);

  const savedItems = {
    places: saved.places.map(placeById).filter((x) => !!x),
    events: events.filter((e) => saved.events.includes(e.id)),
    products: products.filter((p) => saved.products.includes(p.id)),
    businesses: businesses.filter((b) => saved.businesses.includes(b.id)),
  };

  return (
    <div className={pageClass}>
      <section className="flex flex-col gap-5 rounded-[28px] border border-line bg-white p-5 shadow-card sm:flex-row sm:items-center sm:p-7">
        <Avatar name={user.name} color={user.color} size={84} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="type-page">{tx(user.name)}</h1>
            <Badge tone="terra">{me.label}</Badge>
          </div>
          <p className="text-[13.5px] text-ink-2">
            {user.handle ? `@${user.handle} · ` : ""}{tx(user.area)} {tx("· joined")} {fmtDate(user.joined)}
          </p>
          {user.bio && <p className="mt-2 max-w-2xl text-[14.5px] text-ink-2">{tx(user.bio)}</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {user.interests.map((i) => (
              <Badge key={i}>{tx(i)}</Badge>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <LinkButton href={workspace[role].href}>{tx(workspace[role].label)}</LinkButton>
          {role === "organiser" && (
            <LinkButton href={`/profile/${user.id}`} variant="secondary" icon={<ExternalLink className="h-4 w-4" />}>
              {tx("Public portfolio")}
            </LinkButton>
          )}
          {role === "business" && user.businessId && (
            <LinkButton href={`/market/store/${user.businessId}`} variant="secondary" icon={<Store className="h-4 w-4" />}>
              {tx("View storefront")}
            </LinkButton>
          )}
        </div>
      </section>

      {!me.own && <p className="mt-2"><DemoTag label="Fictional demo persona" /></p>}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [lvl.current.name, `${xp.toLocaleString()} XP`],
          [String(stampsEarned.length), tx("Passport stamps")],
          [String(checkins.length), tx("Events attended")],
          [String(orders.length), tx("Order requests")],
        ].map(([v, l]) => (
          <div key={l} className="rounded-2xl border border-line bg-paper p-4">
            <p className="text-xl font-bold">{tx(v)}</p>
            <p className="text-[12.5px] text-ink-2">{tx(l)}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {role !== "business" && role !== "admin" ? <OrganiserCard /> : <div className="hidden lg:block" />}
        <nav aria-label={tx("Shortcuts")} className="grid content-start gap-2">
          {role !== "business" && role !== "admin" && (
            <>
              <Shortcut href="/ideas/new" icon={<Lightbulb className="h-4 w-4" />} label="Suggest an event idea" hint="Anonymous to organisers" />
              <Shortcut href="/ideas" icon={<Bookmark className="h-4 w-4" />} label="Your ideas" />
            </>
          )}
          <Shortcut href="/settings/notifications" icon={<Bell className="h-4 w-4" />} label="Notification settings" />
        </nav>
      </div>

      <ProfileCompanion className="mt-6" />

      <FollowingSection className="mt-10 scroll-mt-24" />

      <section id="going" className="mt-10 scroll-mt-24">
        <SectionHeader title={tx("You're going")} href="/events" />
        {going.length ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {going.map((e) => (
              <EventCard key={e.id} event={e} layout="row" />
            ))}
          </div>
        ) : (
          <EmptyState icon={<CalendarCheck className="h-5 w-5" />} title={tx("No plans yet")} action={<LinkButton href="/events">{tx("What's happening")}</LinkButton>} />
        )}
      </section>

      <section id="saved" className="mt-10 scroll-mt-24">
        <SectionHeader title={tx("Saved")} />
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "places", label: "Places", count: savedItems.places.length },
            { id: "events", label: "Events", count: savedItems.events.length },
            { id: "products", label: "Products", count: savedItems.products.length },
            { id: "businesses", label: "Businesses", count: savedItems.businesses.length },
          ]}
        />
        <div className="mt-4">
          {savedItems[tab].length === 0 ? (
            <EmptyState icon={<Bookmark className="h-5 w-5" />} title={tx("No saved {v0} yet", { v0: tab })} />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {tab === "places" && savedItems.places.map((p) => <PlaceCard key={p.id} place={p} />)}
              {tab === "events" && savedItems.events.map((e) => <EventCard key={e.id} event={e} />)}
              {tab === "products" && savedItems.products.map((p) => <ProductCard key={p.id} product={p} />)}
              {tab === "businesses" && savedItems.businesses.map((b) => <BusinessCard key={b.id} business={b} />)}
            </div>
          )}
        </div>
      </section>

      <section id="settings" className="mt-10 scroll-mt-24">
        <SectionHeader title={tx("Settings")} />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={<Compass className="h-4 w-4" />} onClick={startTour}>
            {tx("Take the tour")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              resetTips();
              toast(tx("Tips will show again"));
            }}
          >
            {tx("Show page tips again")}
          </Button>
          <LangSwitch />
        </div>
      </section>

      <div className="mt-10 grid gap-8 pb-10 lg:grid-cols-2">
        <section id="orders" className="scroll-mt-24">
          <SectionHeader title={tx("Order requests")} description={tx("No payment is taken.")} />
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {orders.map((o) => (
              <li key={o.id} className="flex items-center gap-3 p-3">
                <Package className="h-5 w-5 shrink-0 text-ink-3" />
                <div className="min-w-0 flex-1">
                  <Link href={`/market/store/${o.businessId}`} className="truncate text-[14px] font-semibold hover:text-terra-600">
                    {businessById(o.businessId)?.name}
                  </Link>
                  <p className="text-[12.5px] text-ink-3">
                    {o.lines?.reduce((n, l) => n + l.qty, 0) ?? 0} {tx("items ·")} {tx(o.fulfilment)} · {timeAgo(o.at)}
                  </p>
                </div>
                <span className="text-[13px] font-semibold tabular-nums">{o.total != null ? aed(o.total) : ""}</span>
                <StatusPill status={o.status} />
              </li>
            ))}
            {orders.length === 0 && <li className="p-4 text-[13.5px] text-ink-2">{tx("No order requests yet.")}</li>}
          </ul>
        </section>
        <section id="sightings" className="scroll-mt-24">
          <SectionHeader title={tx("Your sightings")} href="/map?layer=sightings" />
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {mySightings.map((s) => (
              <li key={s.id}>
                <Link href={`/map?sighting=${s.id}`} className="flex items-center gap-3 p-3 hover:bg-sand-50">
                  <Camera className="h-5 w-5 shrink-0 text-ink-3" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">{tx(s.title)}</p>
                    <p className="text-[12.5px] text-ink-3">{timeAgo(s.submittedAt)}</p>
                  </div>
                  {s.status === "Approved" ? <TrustBadge trust={s.trust} /> : <StatusPill status={s.status} />}
                </Link>
              </li>
            ))}
            {mySightings.length === 0 && <li className="p-4 text-[13.5px] text-ink-2">{tx("Nothing submitted yet.")}</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Shortcut({ href, icon, label, hint }: { href: string; icon: React.ReactNode; label: string; hint?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 hover:border-line-strong">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-terra-50 text-terra-600">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-ink">{tx(label)}</span>
        {hint && <span className="block text-[12px] text-ink-3">{tx(hint)}</span>}
      </span>
      <ChevronRight className="h-4 w-4 text-ink-3 rtl:rotate-180" />
    </Link>
  );
}
