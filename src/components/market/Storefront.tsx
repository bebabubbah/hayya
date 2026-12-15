"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CalendarHeart, ChevronLeft, Clock, Handshake, Home, MapPin, MessageCircle, Star, Store, Truck } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { businessById } from "@/data/businesses";
import { DEMO_NOW } from "@/lib/format";
import { Photo } from "@/components/ui/Photo";
import { Badge, EmptyState, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { DemoTag } from "@/components/ui/trust";
import { BizLogo } from "@/components/ui/Art";
import { SaveButton } from "@/components/cards/SaveButton";
import { EventCard, ProductCard } from "@/components/cards/cards";
import { AskSellerModal } from "./AskSellerModal";
import { tx } from "@/lib/i18n";

export function Storefront() {
  const { id } = useParams<{ id: string }>();
  const products = useHayya((s) => s.products);
  const events = useHayya((s) => s.events);
  const progressQuest = useHayya((s) => s.progressQuest);
  const [ask, setAsk] = useState(false);
  const biz = businessById(id);

  // Visiting a storefront counts toward the "Discover two independent businesses" quest.
  useEffect(() => {
    if (biz) progressQuest("q-biz", biz.id);
  }, [biz, progressQuest]);

  if (!biz)
    return (
      <div className={pageClass}>
        <EmptyState icon={<Store className="h-5 w-5" />} title={tx("Store not found")} action={<LinkButton href="/market">{tx("Back to marketplace")}</LinkButton>} />
      </div>
    );

  const list = products.filter((p) => p.businessId === biz.id);
  const supporting = events.filter((e) => e.sponsors.some((s) => s.businessId === biz.id) && e.status === "Published" && new Date(e.end) >= DEMO_NOW);

  return (
    <div className="pb-6">
      <div className="relative h-[220px] overflow-hidden sm:h-[300px]">
        <Photo src={biz.image} alt={tx(biz.name)} sizes="100vw" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
        <div className="absolute start-4 top-4 sm:start-8">
          <Link href="/market" className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-[13px] font-semibold backdrop-blur hover:bg-white">
            <ChevronLeft className="h-4 w-4" /> {tx("Marketplace")}
          </Link>
        </div>
      </div>
      <div className={`${pageClass} -mt-24 !pt-0`}>
        <div className="relative rounded-3xl border border-line bg-ivory p-5 shadow-lift sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="terra">{tx(biz.type)}</Badge>
                {biz.homeBased && (
                  <Badge tone="saffron" icon={<Home className="h-3 w-3" />}>
                    {tx("Home business")}
                  </Badge>
                )}
                <DemoTag label="Demo seller" />
              </div>
              <h1 className="mt-2 flex items-center gap-3 font-display text-[32px] font-semibold leading-tight"><BizLogo business={biz} className="h-14 w-14 text-[20px]" />{tx(biz.name)}</h1>
              <p className="mt-1 text-[15px] text-ink-2">{tx(biz.tagline)}</p>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-2">
                <span className="flex items-center gap-1 font-semibold text-ink">
                  <Star className="h-4 w-4 fill-saffron-400 text-saffron-400" /> {biz.rating} <span className="font-normal text-ink-3">({biz.reviews} {tx("reviews)")}</span>
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> {tx(biz.area)} {tx("(approximate)")}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" /> {tx(biz.responseTime)}
                </span>
                <span>{tx("Since")} {biz.since}</span>
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button variant="secondary" icon={<MessageCircle className="h-4 w-4" />} onClick={() => setAsk(true)}>
                {tx("Message")}
              </Button>
              <SaveButton kind="businesses" id={biz.id} label={tx(biz.name)} variant="inline" />
            </div>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="text-[13px] font-bold uppercase tracking-[0.12em] text-ink-3">{tx("Our story")}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{tx(biz.story)}</p>
              <p className="mt-2 text-[13px] text-ink-3">{tx("Run by")} {tx(biz.ownerName)}</p>
            </div>
            <div className="space-y-3">
              <div className="rounded-2xl border border-line bg-white p-4 text-[13px]">
                <p className="flex items-center gap-2 font-semibold">
                  <Truck className="h-4 w-4 text-ink-3" /> {tx("Delivery & collection")}
                </p>
                <p className="mt-1 text-ink-2">{tx(biz.delivery)}</p>
                <p className="text-ink-2">{tx(biz.collection)}</p>
              </div>
              <div className="rounded-2xl border border-line bg-white p-4 text-[13px]">
                <p className="flex items-center gap-2 font-semibold">
                  <Handshake className="h-4 w-4 text-ink-3" /> {tx("Open to event collaborations")}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {biz.collabTypes.map((t) => (
                    <Badge key={t} tone="olive">
                      {tx(t)}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="mb-4 font-display text-2xl font-semibold">{tx("Products ·")} {list.length}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {list.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>

        {supporting.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-1 flex items-center gap-2 font-display text-2xl font-semibold">
              <CalendarHeart className="h-6 w-6 text-terra-500" /> {tx("Find them at")}
            </h2>
            <p className="mb-4 text-sm text-ink-2">{tx("Community events")} {tx(biz.name)} {tx("is supporting.")}</p>
            <div className="grid gap-3 md:grid-cols-2">
              {supporting.map((e) => (
                <EventCard key={e.id} event={e} layout="row" />
              ))}
            </div>
          </section>
        )}
      </div>
      <AskSellerModal open={ask} onClose={() => setAsk(false)} businessId={biz.id} />
    </div>
  );
}
