"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { ChevronLeft, Clock, Home, MessageCircle, Minus, PackageX, Plus, ShoppingBag, Star, Truck } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { businessById } from "@/data/businesses";
import { aed } from "@/lib/format";
import { Photo } from "@/components/ui/Photo";
import { Badge, EmptyState, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { DemoTag } from "@/components/ui/trust";
import { BizLogo } from "@/components/ui/Art";
import { SaveButton } from "@/components/cards/SaveButton";
import { ProductCard } from "@/components/cards/cards";
import { toast } from "@/components/ui/Toast";
import { AskSellerModal } from "./AskSellerModal";
import { tx } from "@/lib/i18n";

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const products = useHayya((s) => s.products);
  const addToCart = useHayya((s) => s.addToCart);
  const [qty, setQty] = useState(1);
  const [ask, setAsk] = useState(false);
  const product = products.find((p) => p.id === id);

  if (!product)
    return (
      <div className={pageClass}>
        <EmptyState icon={<PackageX className="h-5 w-5" />} title={tx("Product not found")} action={<LinkButton href="/market">{tx("Back to marketplace")}</LinkButton>} />
      </div>
    );

  const biz = businessById(product.businessId)!;
  const more = products.filter((p) => p.businessId === biz.id && p.id !== product.id).slice(0, 4);
  const soldOut = product.availability === "Sold out";

  return (
    <div className={pageClass}>
      <Link href="/market" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4" /> {tx("Marketplace")}
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-sand-100 lg:aspect-[5/4]">
          <Photo src={product.image} alt={tx(product.name)} sizes="(max-width:1024px) 100vw, 640px" priority />
          <div className="absolute end-4 top-4">
            <SaveButton kind="products" id={product.id} label={tx(product.name)} />
          </div>
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="terra">{tx(product.category)}</Badge>
            <Badge tone={product.availability === "In stock" ? "olive" : soldOut ? "red" : "saffron"}>{tx(product.availability)}</Badge>
            <DemoTag />
          </div>
          <h1 className="mt-3 font-display text-[30px] font-semibold leading-tight">{tx(product.name)}</h1>
          <Link href={`/market/store/${biz.id}`} className="mt-1 inline-flex items-center gap-1.5 text-[14px] font-semibold text-terra-600 hover:underline">
            {biz.homeBased && <Home className="h-4 w-4" />} {tx(biz.name)}
          </Link>
          <p className="mt-4 font-display text-3xl font-semibold">
            {aed(product.price)} <span className="font-sans text-base font-medium text-ink-3">/ {tx(product.unit)}</span>
          </p>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{tx(product.description)}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex h-12 items-center rounded-xl border border-line-strong bg-white">
              <button type="button" aria-label={tx("Decrease quantity")} className="flex h-full w-11 items-center justify-center text-ink-2 hover:text-ink disabled:opacity-40" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">
                {qty}
              </span>
              <button type="button" aria-label={tx("Increase quantity")} className="flex h-full w-11 items-center justify-center text-ink-2 hover:text-ink" onClick={() => setQty((q) => Math.min(20, q + 1))}>
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <Button
              size="lg"
              disabled={soldOut}
              icon={<ShoppingBag className="h-4 w-4" />}
              onClick={() => {
                addToCart(product.id, qty);
                toast(tx("Added to your basket"), `${qty} × ${product.name}`);
              }}
              className="flex-1 sm:flex-none"
            >
              {tx("Add to basket ·")} {aed(product.price * qty)}
            </Button>
            <Button size="lg" variant="secondary" icon={<MessageCircle className="h-4 w-4" />} onClick={() => setAsk(true)}>
              {tx("Ask the seller")}
            </Button>
          </div>

          <dl className="mt-6 divide-y divide-line rounded-2xl border border-line bg-white">
            {product.leadTime && (
              <div className="flex gap-3 p-4">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" />
                <div>
                  <dt className="text-[13px] font-semibold">{tx("Preparation")}</dt>
                  <dd className="text-[13px] text-ink-2">{tx(product.leadTime)}</dd>
                </div>
              </div>
            )}
            <div className="flex gap-3 p-4">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" />
              <div>
                <dt className="text-[13px] font-semibold">{tx("Delivery & collection")}</dt>
                <dd className="text-[13px] text-ink-2">
                  {tx(biz.delivery)}
                  <br />
                  {tx(biz.collection)}
                </dd>
              </div>
            </div>
          </dl>

          <Link href={`/market/store/${biz.id}`} className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-paper p-3 hover:bg-sand-50">
            <BizLogo business={biz} className="h-14 w-14 text-[19px]" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{tx(biz.name)}</p>
              <p className="flex items-center gap-1 text-[12.5px] text-ink-2">
                <Star className="h-3.5 w-3.5 fill-saffron-400 text-saffron-400" /> {biz.rating} ({biz.reviews}) · {tx(biz.area)} · {tx(biz.responseTime)}
              </p>
            </div>
            <span className="text-sm font-semibold text-terra-600">{tx("Visit store")}</span>
          </Link>
          <p className="mt-4 text-[12px] text-ink-3">{tx("No payment is taken.")}</p>
        </div>
      </div>

      {more.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 font-display text-2xl font-semibold">{tx("More from")} {tx(biz.name)}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {more.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
      <AskSellerModal open={ask} onClose={() => setAsk(false)} businessId={biz.id} about={product.name} />
    </div>
  );
}
