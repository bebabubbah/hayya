"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, ChevronLeft, Eye, Globe, Mail, MapPin, MessageSquare, Navigation, Phone, Store } from "lucide-react";
import { api, ApiError, useAccount } from "@/lib/platform";
import type { PlatformBusiness, PlatformProduct } from "@/lib/platformData";
import { Photo } from "@/components/ui/Photo";
import { EmptyState, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Select, Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { priceLabel } from "@/components/business/platform/ProductManager";
import { directionsUrl } from "@/components/events/hooks";
import { cx } from "@/lib/format";
import { tx } from "@/lib/i18n";

/** A product card for a Hayya business (from the server). */
export function PlatformProductCard({ product, business }: { product: PlatformProduct; business?: PlatformBusiness }) {
  return (
    <Link href={`/market/product/${product.id}`} className="group block overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-card">
      <div className="relative aspect-square bg-sand-100">{product.images[0] && <Photo src={product.images[0]} alt="" className="transition-transform duration-500 group-hover:scale-[1.03]" />}</div>
      <div className="p-3">
        <p className="line-clamp-1 text-[14px] font-semibold text-ink">{product.name}</p>
        <p className="mt-0.5 text-[13px] font-semibold text-ink">{priceLabel(product)}</p>
        {business && <p className="line-clamp-1 text-[12px] text-ink-3">{business.profile.name} · {tx(business.profile.area)}</p>}
      </div>
    </Link>
  );
}

/** A Hayya business in a list. */
export function PlatformBusinessCard({ business }: { business: PlatformBusiness }) {
  const b = business.profile;
  return (
    <Link href={`/market/store/${business.id}`} className="group flex w-[270px] shrink-0 flex-col overflow-hidden rounded-2xl border border-line bg-white hover:shadow-card sm:w-auto">
      <div className="relative aspect-[3/1] bg-sand-100">{b.cover && <Photo src={b.cover} alt="" />}</div>
      <div className="flex items-center gap-3 p-3.5">
        <div className="relative -mt-9 h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-white bg-white shadow-card">{b.logo && <Photo src={b.logo} alt="" />}</div>
        <div className="min-w-0">
          <p className="truncate text-[14.5px] font-semibold text-ink">{b.name}</p>
          <p className="truncate text-[12.5px] text-ink-2">
            {tx(b.category)} · {tx(b.area)}
          </p>
        </div>
      </div>
    </Link>
  );
}

export function ApprovedBadge({ className }: { className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full bg-olive-50 px-2.5 py-1 text-[12px] font-semibold text-olive-600", className)} title={tx("Hayya reviewed this business's details and trade licence.")}>
      <BadgeCheck className="h-3.5 w-3.5" /> {tx("Approved by Hayya")}
    </span>
  );
}

/** Ask a question, request an order or propose an event collaboration. Needs a Hayya account. */
export function EnquiryModal({ open, onClose, business, product, initialKind = "Question" }: { open: boolean; onClose: () => void; business: PlatformBusiness; product?: PlatformProduct; initialKind?: string }) {
  const account = useAccount((s) => s.account);
  const [kind, setKind] = useState(initialKind);
  const [message, setMessage] = useState(product ? tx("Hi, I'm interested in {v0}.", { v0: product.name }) + " " : "");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const send = async () => {
    setSending(true);
    setError("");
    try {
      await api(`/api/businesses/${business.id}/enquiries`, { body: { kind, message, productId: product?.id } });
      toast(tx("Sent to {v0}", { v0: business.profile.name }), tx("They'll reply through Hayya."));
      onClose();
    } catch (e) {
      const err = e as ApiError;
      setError(err.errors?.message ?? err.message);
    } finally {
      setSending(false);
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={tx("Contact {v0}", { v0: business.profile.name })}
      footer={
        account ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              {tx("Cancel")}
            </Button>
            <Button onClick={send} disabled={sending || message.trim().length < 5}>
              {tx("Send")}
            </Button>
          </>
        ) : undefined
      }
    >
      {account ? (
        <div className="grid gap-4">
          <Select label="What is it about?" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="Question">{tx("A question")}</option>
            <option value="Order request">{tx("An order request")}</option>
            <option value="Collaboration">{tx("Event collaboration or sponsorship")}</option>
          </Select>
          <Textarea label="Message" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} error={error} maxLength={1000} hint="No payment is taken through Hayya." />
        </div>
      ) : (
        <div className="text-center">
          <p className="text-[14px] text-ink-2">{tx("Sign in with a Hayya account to contact businesses.")}</p>
          <div className="mt-4 flex justify-center gap-2">
            <LinkButton href={`/signin?next=/market/store/${business.id}`}>{tx("Sign in")}</LinkButton>
            <LinkButton href="/signin?create=resident" variant="secondary">
              {tx("Create account")}
            </LinkButton>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** The storefront of a business registered on Hayya. Public once approved; its owner and reviewers can preview it before. */
export function PlatformStorefront({ id }: { id: string }) {
  const [data, setData] = useState<{ business: PlatformBusiness; products: PlatformProduct[]; preview: boolean } | null>(null);
  const [missing, setMissing] = useState(false);
  const [contact, setContact] = useState<string | null>(null);
  useEffect(() => {
    api<{ business: PlatformBusiness; products: PlatformProduct[]; preview: boolean }>(`/api/businesses/${id}`)
      .then(setData)
      .catch(() => setMissing(true));
  }, [id]);
  if (missing)
    return (
      <div className={pageClass}>
        <EmptyState icon={<Store className="h-5 w-5" />} title={tx("Store not found")} action={<LinkButton href="/market">{tx("Back to marketplace")}</LinkButton>} />
      </div>
    );
  if (!data)
    return (
      <div className={pageClass}>
        <div className="skeleton h-60 rounded-3xl" />
      </div>
    );
  const { business, products, preview } = data;
  const b = business.profile;
  const socials = Object.entries(b.socials).filter(([, v]) => v);
  return (
    <div className="pb-10">
      {preview && (
        <p className="flex items-center justify-center gap-2 bg-saffron-50 px-4 py-2 text-center text-[13px] font-semibold text-ink">
          <Eye className="h-4 w-4" /> {tx("Preview. This storefront isn't public until Hayya approves the business.")}
        </p>
      )}
      <div className="relative h-[200px] overflow-hidden bg-sand-100 sm:h-[280px]">
        {b.cover && <Photo src={b.cover} alt="" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/60 to-transparent" />
        <Link href="/market" className="absolute start-4 top-4 inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-[13px] font-semibold backdrop-blur hover:bg-white sm:start-8">
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {tx("Marketplace")}
        </Link>
      </div>
      <div className={`${pageClass} -mt-16 !pt-0`}>
        <div className="relative rounded-3xl border border-line bg-ivory p-5 shadow-lift sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-card">{b.logo && <Photo src={b.logo} alt="" />}</div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-terra-50 px-2.5 py-1 text-[12px] font-semibold text-terra-700">{tx(b.category)}</span>
                {business.status === "approved" && <ApprovedBadge />}
              </div>
              <h1 className="type-page mt-2">{b.name}</h1>
              <p className="mt-1 flex items-center gap-1.5 text-[14px] text-ink-2">
                <MapPin className="h-4 w-4 text-ink-3" />
                {tx(b.area)}, {tx(b.emirate)}
              </p>
              <p className="user-text mt-3 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{b.description}</p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[13.5px]">
                {b.website && (
                  <a href={b.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 font-semibold text-terra-600">
                    <Globe className="h-4 w-4" /> {tx("Website")}
                  </a>
                )}
                {b.showContact && b.phone && (
                  <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1.5 font-semibold text-ink" dir="ltr">
                    <Phone className="h-4 w-4" /> {b.phone}
                  </a>
                )}
                {b.showContact && b.email && (
                  <a href={`mailto:${b.email}`} className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <Mail className="h-4 w-4" /> {b.email}
                  </a>
                )}
                {socials.map(([k, v]) => (
                  <span key={k} className="text-ink-2" dir="ltr">
                    {k === "x" ? "X" : k[0].toUpperCase() + k.slice(1)}: {v}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
              <Button onClick={() => setContact("Question")} disabled={preview} icon={<MessageSquare className="h-4 w-4" />}>
                {tx("Send an enquiry")}
              </Button>
              <Button variant="secondary" onClick={() => setContact("Collaboration")} disabled={preview}>
                {tx("Propose a collaboration")}
              </Button>
              {b.coords && (
                <a href={directionsUrl(b.coords)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-sm font-semibold text-ink hover:bg-sand-50">
                  <Navigation className="h-4 w-4" /> {tx("Directions")}
                </a>
              )}
            </div>
          </div>
        </div>

        <h2 className="type-section mb-4 mt-8">{tx("Products")}</h2>
        {products.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {products.map((p) => (
              <PlatformProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <p className="text-[14px] text-ink-2">{tx("No products yet.")}</p>
        )}
      </div>
      {contact && <EnquiryModal open onClose={() => setContact(null)} business={business} initialKind={contact} />}
    </div>
  );
}

/** A product of a Hayya business. */
export function PlatformProductDetail({ id }: { id: string }) {
  const [data, setData] = useState<{ product: PlatformProduct; business: PlatformBusiness } | null>(null);
  const [missing, setMissing] = useState(false);
  const [ask, setAsk] = useState<string | null>(null);
  const [img, setImg] = useState(0);
  useEffect(() => {
    api<{ product: PlatformProduct; business: PlatformBusiness }>(`/api/products/${id}`)
      .then(setData)
      .catch(() => setMissing(true));
  }, [id]);
  if (missing)
    return (
      <div className={pageClass}>
        <EmptyState icon={<Store className="h-5 w-5" />} title={tx("Product not found")} action={<LinkButton href="/market">{tx("Back to marketplace")}</LinkButton>} />
      </div>
    );
  if (!data)
    return (
      <div className={pageClass}>
        <div className="skeleton h-96 rounded-3xl" />
      </div>
    );
  const { product: p, business } = data;
  const preview = business.status !== "approved";
  return (
    <div className={pageClass}>
      <Link href={`/market/store/${business.id}`} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {business.profile.name}
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-sand-100">{p.images[img] && <Photo src={p.images[img]} alt={p.name} />}</div>
          {p.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {p.images.map((src, i) => (
                <button key={src} type="button" onClick={() => setImg(i)} aria-label={tx("Photo {v0}", { v0: i + 1 })} className={cx("relative h-16 w-16 overflow-hidden rounded-xl", i === img && "ring-2 ring-terra-500 ring-offset-2")}>
                  <Photo src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="text-[13px] font-semibold text-terra-600">{tx(p.category)}</p>
          <h1 className="type-page mt-1">{p.name}</h1>
          <p className="mt-2 text-[22px] font-semibold text-ink">{priceLabel(p)}</p>
          <p className="mt-1 text-[13.5px] font-semibold text-ink-2">{tx(p.availability)}</p>
          <p className="user-text mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{p.description}</p>
          {p.details && (
            <div className="mt-4 rounded-2xl bg-paper p-4">
              <p className="text-[13px] font-semibold text-ink">{tx("Details")}</p>
              <p className="user-text mt-1 whitespace-pre-line text-[14px] text-ink-2">{p.details}</p>
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <Button size="lg" disabled={preview || p.availability === "Sold out"} onClick={() => setAsk("Order request")}>
              {p.availability === "Sold out" ? tx("Sold out") : tx("Request to order")}
            </Button>
            <Button size="lg" variant="secondary" disabled={preview} onClick={() => setAsk("Question")}>
              {tx("Ask a question")}
            </Button>
          </div>
          <p className="mt-2 text-[12.5px] text-ink-3">{tx("No payment is taken. The business confirms the order with you.")}</p>
          <Link href={`/market/store/${business.id}`} className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-line-strong">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-sand-100">{business.profile.logo && <Photo src={business.profile.logo} alt="" />}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14.5px] font-semibold text-ink">{business.profile.name}</p>
              <p className="text-[12.5px] text-ink-2">
                {tx(business.profile.area)}, {tx(business.profile.emirate)}
              </p>
            </div>
            {business.status === "approved" && <BadgeCheck className="h-5 w-5 text-olive-600" aria-label={tx("Approved by Hayya")} />}
          </Link>
        </div>
      </div>
      {ask && <EnquiryModal open onClose={() => setAsk(null)} business={business} product={p} initialKind={ask} />}
    </div>
  );
}
