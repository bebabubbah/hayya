"use client";

import Link from "next/link";
import { CalendarDays, Clock, Gem, Home, MapPin, Star, Users } from "lucide-react";
import type { Business, HayyaEvent, Place, Product } from "@/lib/types";
import { BizLogo } from "@/components/ui/Art";
import { Photo } from "@/components/ui/Photo";
import { Badge } from "@/components/ui/primitives";
import { ProvenanceTag, StatusPill } from "@/components/ui/trust";
import { aed, cx, fmtDay, fmtMonth, fmtRange, fmtTime, kmFromHome, relDays } from "@/lib/format";
import { businessById } from "@/data/businesses";
import { SaveButton } from "./SaveButton";
import { tx } from "@/lib/i18n";

export const placeCategoryLabel: Record<Place["category"], string> = {
  nature: "Nature",
  heritage: "Heritage",
  outdoor: "Outdoors",
  food: "Food & coffee",
  farm: "Farm",
  market: "Market",
  photography: "Photo spot",
  family: "Family",
  beach: "Beach",
  venue: "Venue",
};

export function PlaceCard({ place, why, size = "md", href }: { place: Place; why?: string[]; size?: "md" | "wide"; href?: string }) {
  return (
    <Link
      href={href ?? `/map?place=${place.id}`}
      className={cx("group block shrink-0 overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift", size === "wide" ? "w-full" : "w-[264px] sm:w-[280px]")}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-sand-100">
        <Photo src={place.image} alt={tx(place.name)} className="transition-transform duration-500 group-hover:scale-[1.04]" sizes="300px" />
        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
          <ProvenanceTag provenance={place.provenance} approximate={place.approximate} />
          <SaveButton kind="places" id={place.id} label={tx(place.name)} />
        </div>
        {place.gem && (
          <span className="absolute bottom-2.5 start-2.5 inline-flex items-center gap-1 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-semibold text-ivory backdrop-blur">
            <Gem className="h-3 w-3 text-saffron-400" /> {tx("Local gem")}
          </span>
        )}
      </div>
      <div className="p-3.5">
        <div className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-ink-3">
          <span className="text-terra-600">{tx(placeCategoryLabel[place.category])}</span>·<span>{tx(place.area)}</span>·<span>{kmFromHome(place.coords)}</span>
        </div>
        <h3 className="line-clamp-1 font-semibold text-ink">{tx(place.name)}</h3>
        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink-2">{tx(place.summary)}</p>
        {(place.hours || place.bestTime) && (
          <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-3">
            <Clock className="h-3.5 w-3.5" /> {place.hours ? tx(place.hours) : tx("Best: {v0}", { v0: tx(place.bestTime) })}
          </p>
        )}
        {why && why.length > 0 && <WhyChips why={why} />}
      </div>
    </Link>
  );
}

export function WhyChips({ why }: { why: string[] }) {
  return (
    <div className="mt-2.5 flex flex-wrap gap-1">
      {why.map((w) => (
        <span key={w} className="rounded-md bg-olive-50 px-1.5 py-0.5 text-[11px] font-semibold text-olive-600">
          ✓ {tx(w)}
        </span>
      ))}
    </div>
  );
}

export function DateBlock({ iso, className, dark }: { iso: string; className?: string; dark?: boolean }) {
  return (
    <div className={cx("flex w-12 shrink-0 flex-col items-center rounded-xl py-1.5", dark ? "bg-white/95 text-ink" : "bg-terra-50 text-terra-700", className)}>
      <span className="text-[10px] font-bold tracking-wider">{fmtMonth(iso)}</span>
      <span className="font-display text-xl font-semibold leading-none">{fmtDay(iso)}</span>
    </div>
  );
}

export function EventCard({ event, why, layout = "card" }: { event: HayyaEvent; why?: string[]; layout?: "card" | "row" | "wide" }) {
  const spotsLeft = event.capacity - event.registered;
  if (layout === "row") {
    return (
      <Link href={`/events/${event.id}`} className="group flex gap-3.5 rounded-2xl border border-line bg-white p-3 shadow-card transition-all hover:shadow-lift">
        <div className="relative h-[86px] w-[104px] shrink-0 overflow-hidden rounded-xl bg-sand-100">
          <Photo src={event.image} alt={tx(event.title)} sizes="120px" />
        </div>
        <div className="min-w-0 flex-1 py-0.5">
          <p className="text-[12px] font-semibold text-terra-600">
            {relDays(event.start)} · {fmtTime(event.start)}
          </p>
          <h3 className="mt-0.5 line-clamp-1 font-semibold text-ink">{tx(event.title)}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-ink-2">
            <MapPin className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{tx(event.venue)}, {tx(event.area)}</span>
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1">
            <Badge tone={event.price === 0 ? "olive" : "neutral"}>{event.price === 0 ? tx("Free") : aed(event.price)}</Badge>
            {event.status !== "Published" && <StatusPill status={event.status} />}
          </div>
        </div>
      </Link>
    );
  }
  return (
    <Link
      href={`/events/${event.id}`}
      className={cx("group block shrink-0 overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift", layout === "wide" ? "w-full" : "w-[280px] sm:w-[300px]")}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-sand-100">
        <Photo src={event.image} alt={tx(event.title)} className="transition-transform duration-500 group-hover:scale-[1.04]" sizes="320px" />
        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between">
          <DateBlock iso={event.start} dark />
          <SaveButton kind="events" id={event.id} label={tx(event.title)} />
        </div>
        <div className="absolute bottom-2.5 start-2.5 flex gap-1">
          <Badge tone="white">{tx(event.category)}</Badge>
          {event.price === 0 && <Badge tone="olive">{tx("Free")}</Badge>}
        </div>
      </div>
      <div className="p-3.5">
        <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-3">
          <CalendarDays className="h-3.5 w-3.5" /> {fmtRange(event.start, event.end)}
        </p>
        <h3 className="mt-1 line-clamp-1 font-semibold text-ink">{tx(event.title)}</h3>
        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink-2">{tx(event.summary)}</p>
        <div className="mt-2.5 flex items-center justify-between text-[12px] text-ink-3">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" /> {tx(event.area)}
          </span>
          {event.status === "Published" && (
            <span className={cx("flex items-center gap-1 font-semibold", spotsLeft < event.capacity * 0.2 ? "text-terra-600" : "")}>
              <Users className="h-3.5 w-3.5" /> {spotsLeft > 0 ? tx("{v0} spots left", { v0: spotsLeft }) : event.waitlist ? tx("Waitlist") : tx("Full")}
            </span>
          )}
        </div>
        {why && why.length > 0 && <WhyChips why={why} />}
      </div>
    </Link>
  );
}

export function ProductCard({ product, why }: { product: Product; why?: string[] }) {
  const biz = businessById(product.businessId);
  return (
    <Link href={`/market/product/${product.id}`} className="group block overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lift">
      <div className="relative aspect-square overflow-hidden bg-sand-100">
        <Photo src={product.image} alt={tx(product.name)} className="transition-transform duration-500 group-hover:scale-[1.04]" sizes="(max-width: 640px) 50vw, 260px" />
        <div className="absolute end-2.5 top-2.5">
          <SaveButton kind="products" id={product.id} label={tx(product.name)} />
        </div>
        {product.availability !== "In stock" && (
          <span className="absolute bottom-2.5 start-2.5">
            <Badge tone={product.availability === "Sold out" ? "red" : "white"}>{tx(product.availability)}</Badge>
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="flex items-center gap-1 truncate text-[12px] font-semibold text-ink-3">
          {biz?.homeBased && <Home className="h-3 w-3 text-terra-500" />}
          {tx(biz?.name)}
        </p>
        <h3 className="mt-0.5 line-clamp-2 min-h-[2.6em] text-[14px] font-semibold leading-snug text-ink">{tx(product.name)}</h3>
        <div className="mt-1.5 flex items-baseline justify-between gap-2">
          <p className="font-bold text-ink">
            {aed(product.price)} <span className="text-[12px] font-medium text-ink-3">/ {tx(product.unit)}</span>
          </p>
        </div>
        {why && why.length > 0 && <WhyChips why={why} />}
      </div>
    </Link>
  );
}

export function BusinessCard({ business }: { business: Business }) {
  return (
    <Link href={`/market/store/${business.id}`} className="group flex w-[280px] shrink-0 gap-3 rounded-2xl border border-line bg-white p-3 shadow-card transition-all hover:shadow-lift sm:w-auto">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-sand-100">
        <Photo src={business.image} alt={tx(business.name)} sizes="90px" />
        <BizLogo business={business} className="absolute bottom-1 end-1 h-8 w-8 rounded-lg text-[11px] ring-1" />
      </div>
      <div className="min-w-0">
        <p className="text-[12px] font-semibold text-terra-600">{tx(business.type)}</p>
        <h3 className="truncate font-semibold text-ink">{tx(business.name)}</h3>
        <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-ink-2">{tx(business.tagline)}</p>
        <p className="mt-1 flex items-center gap-2 text-[12px] text-ink-3">
          <span className="flex items-center gap-0.5 font-semibold text-ink-2">
            <Star className="h-3 w-3 fill-saffron-400 text-saffron-400" /> {business.rating}
          </span>
          · {tx(business.area)}
          {business.homeBased && <>{tx("· Home business")}</>}
        </p>
      </div>
    </Link>
  );
}

export function Rail({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 [&>*]:snap-start", className)}>{children}</div>;
}
