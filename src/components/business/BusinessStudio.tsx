"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Bookmark, Check, Copy, Eye, Handshake, Inbox, MessageSquare, Package, PenLine, Plus, Sparkles, Store, Wand2, X } from "lucide-react";
import { useHayya, uid } from "@/store/useHayya";
import { businessById } from "@/data/businesses";
import { demoAccounts, userById } from "@/data/users";
import { productById } from "@/data/products";
import { callAI } from "@/lib/ai/client";
import { matchBusinesses, sellerCopy, type CopyTask } from "@/lib/ai/demo";
import { eventToMatchInput } from "@/lib/organise";
import type { AISource, Availability, Enquiry, Product, ProductCategory } from "@/lib/types";
import { DEMO_NOW, aed, cx, fmtDate, timeAgo } from "@/lib/format";
import { Badge, EmptyState, PageHeader, SectionHeader, Stat, pageClass } from "@/components/ui/primitives";
import { Button, LinkButton } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { AIBadge, DemoTag, StatusPill } from "@/components/ui/trust";
import { BizLogo } from "@/components/ui/Art";
import { Photo } from "@/components/ui/Photo";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import { RoleHint } from "@/components/organise/RoleGate";
import { OfferSummary } from "@/components/organise/PartnersPanel";
import { tx } from "@/lib/i18n";

const availability: Availability[] = ["In stock", "Limited", "Pre-order", "Seasonal", "Sold out"];
const categories: ProductCategory[] = ["Homemade food", "Traditional food", "Coffee & beverages", "Farm & fresh produce", "Handmade crafts", "Clothing & accessories", "Local products", "Gifts & speciality", "Event rentals"];
const categoryImage: Record<ProductCategory, string> = {
  "Homemade food": "/images/luqaimat.jpg",
  "Traditional food": "/images/bread.jpg",
  "Coffee & beverages": "/images/dallah.jpg",
  "Farm & fresh produce": "/images/tomatoes.jpg",
  "Handmade crafts": "/images/sadu.jpg",
  "Clothing & accessories": "/images/embroidery.jpg",
  "Local products": "/images/dates.jpg",
  "Gifts & speciality": "/images/saffron.jpg",
  "Event rentals": "/images/camping.jpg",
};
const copyTasks: { id: CopyTask; label: string }[] = [
  { id: "description", label: "Product description" },
  { id: "title", label: "Better title" },
  { id: "translate", label: "Arabic translation" },
  { id: "promo", label: "Promo post" },
  { id: "faq", label: "Customer FAQ" },
];

const nav = [
  ["products", "Products"],
  ["enquiries", "Enquiries"],
  ["requests", "Collaboration requests"],
  ["opportunities", "Opportunities"],
  ["assistant", "AI assistant"],
] as const;

export function BusinessStudio() {
  const owner = userById(demoAccounts.business.userId)!;
  const biz = businessById(owner.businessId!)!;
  const allProducts = useHayya((s) => s.products);
  const allEnquiries = useHayya((s) => s.enquiries);
  const allCollabs = useHayya((s) => s.collaborations);
  const events = useHayya((s) => s.events);
  const upsertProduct = useHayya((s) => s.upsertProduct);
  const setEnquiryStatus = useHayya((s) => s.setEnquiryStatus);
  const upsertCollab = useHayya((s) => s.upsertCollab);
  const notify = useHayya((s) => s.notify);

  const products = useMemo(() => allProducts.filter((p) => p.businessId === biz.id), [allProducts, biz.id]);
  const enquiries = useMemo(() => allEnquiries.filter((e) => e.businessId === biz.id), [allEnquiries, biz.id]);
  const requests = useMemo(() => allCollabs.filter((c) => c.businessId === biz.id && !["Suggested", "Saved", "Dismissed"].includes(c.status)), [allCollabs, biz.id]);
  const opportunities = useMemo(
    () =>
      events
        .filter((e) => e.status === "Published" && new Date(e.start) > DEMO_NOW && !allCollabs.some((c) => c.eventId === e.id && c.businessId === biz.id && c.status !== "Suggested"))
        .map((e) => ({ e, m: matchBusinesses(eventToMatchInput(e), [biz])[0] }))
        .filter((x) => x.m && x.m.score >= 55 && x.e.status === "Published")
        .sort((a, b) => b.m.score - a.m.score)
        .slice(0, 4),
    [events, allCollabs, biz],
  );
  const sponsoring = events.filter((e) => e.sponsors.some((s) => s.businessId === biz.id) && e.status === "Published");

  const [editing, setEditing] = useState<Product | null>(null);
  const [reply, setReply] = useState<Enquiry | null>(null);

  const views = products.reduce((n, p) => n + (p.views ?? 0), 0);
  const saves = products.reduce((n, p) => n + (p.saves ?? 0), 0);
  const openEnq = enquiries.filter((e) => e.status === "New").length;

  return (
    <div className={pageClass}>
      <RoleHint role="business" message="View only" />
      <PageHeader
        eyebrow={tx("Seller studio")}
        title={<span className="flex items-center gap-3"><BizLogo business={biz} className="h-11 w-11 text-[16px]" />{tx(biz.name)}</span>}
        description={tx(biz.area)}
        actions={
          <>
            <LinkButton href={`/market/store/${biz.id}`} variant="secondary" icon={<Eye className="h-4 w-4" />}>
              {tx("View storefront")}
            </LinkButton>
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing(newProduct(biz.id))}>
              {tx("Add product")}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={tx("Product views")} value={views.toLocaleString()} hint={<DemoTag />} icon={<Eye className="h-4 w-4" />} />
        <Stat label={tx("Saves")} value={saves} icon={<Bookmark className="h-4 w-4" />} />
        <Stat label={tx("Open enquiries")} value={openEnq} hint={tx("{v0} total", { v0: enquiries.length })} icon={<Inbox className="h-4 w-4" />} />
        <Stat label={tx("Collaborations")} value={requests.length} hint={tx("{v0} accepted", { v0: requests.filter((r) => r.status === "Accepted").length })} icon={<Handshake className="h-4 w-4" />} />
      </div>

      <nav className="no-scrollbar sticky top-16 z-10 -mx-4 mt-6 flex gap-1 overflow-x-auto bg-ivory/90 px-4 py-2 backdrop-blur sm:mx-0 sm:px-0" aria-label={tx("Studio sections")}>
        {nav.map(([id, label]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-ink-2 hover:bg-sand-100 hover:text-ink">
            {tx(label)}
          </a>
        ))}
      </nav>

      {/* Storefront preview + products */}
      <section id="products" className="mt-6 scroll-mt-32">
        <div className="mb-6 flex flex-col gap-4 overflow-hidden rounded-3xl border border-line bg-white shadow-card sm:flex-row">
          <div className="relative h-36 sm:h-auto sm:w-64">
            <Photo src={biz.image} alt={tx(biz.name)} sizes="260px" />
            <BizLogo business={biz} className="absolute bottom-3 start-3 h-12 w-12 text-[17px] shadow-card" />
          </div>
          <div className="flex-1 p-5">
            <p className="text-[12px] font-bold uppercase tracking-wide text-ink-3">{tx("Storefront preview")}</p>
            <p className="mt-1 font-display text-xl font-semibold">{tx(biz.name)}</p>
            <p className="mt-1 line-clamp-2 text-[13.5px] text-ink-2">{tx(biz.story)}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {biz.homeBased && <Badge tone="olive">{tx("Home business")}</Badge>}
              <Badge>{tx(biz.collection)}</Badge>
              <Badge>{tx(biz.delivery)}</Badge>
            </div>
          </div>
        </div>

        <SectionHeader title={tx("Products")} description={tx("{v0} listings", { v0: products.length })} />
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <table className="w-full text-[14px]">
            <thead className="hidden bg-sand-50 text-start text-[12px] uppercase tracking-wide text-ink-3 sm:table-header-group">
              <tr>
                <th className="px-4 py-2 font-semibold">{tx("Product")}</th>
                <th className="px-4 py-2 font-semibold">{tx("Price")}</th>
                <th className="px-4 py-2 font-semibold">{tx("Availability")}</th>
                <th className="px-4 py-2 font-semibold">{tx("Views")}</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((p) => (
                <tr key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3 sm:table-row sm:p-0">
                  <td className="w-full sm:w-auto sm:px-4 sm:py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                        <Photo src={p.image} alt="" sizes="44px" />
                      </span>
                      <span className="min-w-0">
                        <Link href={`/market/product/${p.id}`} className="block truncate font-semibold hover:text-terra-600">
                          {tx(p.name)}
                        </Link>
                        <span className="text-[12px] text-ink-3">{tx(p.category)}</span>
                      </span>
                    </div>
                  </td>
                  <td className="tabular-nums sm:px-4">
                    {aed(p.price)} <span className="text-[12px] text-ink-3">/ {tx(p.unit)}</span>
                  </td>
                  <td className="sm:px-4">
                    <select
                      aria-label={tx("Availability of {v0}", { v0: tx(p.name) })}
                      value={p.availability}
                      onChange={(e) => {
                        upsertProduct({ ...p, availability: e.target.value as Availability });
                        toast(tx("Availability updated"), `${p.name}: ${e.target.value}`);
                      }}
                      className={cx("rounded-lg border px-2 py-1 text-[13px] font-semibold", p.availability === "Sold out" ? "border-red-200 bg-red-50 text-red-700" : "border-line bg-white")}
                    >
                      {availability.map((a) => (
                        <option key={a}>{tx(a)}</option>
                      ))}
                    </select>
                  </td>
                  <td className="text-[13px] tabular-nums text-ink-2 sm:px-4">{p.views ?? 0}</td>
                  <td className="ms-auto sm:px-4 sm:text-end">
                    <Button size="sm" variant="ghost" icon={<PenLine className="h-4 w-4" />} onClick={() => setEditing(p)}>
                      {tx("Edit")}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Enquiries */}
      <section id="enquiries" className="mt-12 scroll-mt-32">
        <SectionHeader title={tx("Enquiries & order requests")} description={tx("No payment through Hayya.")} />
        <ul className="space-y-3">
          {enquiries.map((q) => (
            <li key={q.id} className={cx("rounded-2xl border bg-white p-4 shadow-card", q.status === "New" ? "border-terra-200" : "border-line")}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={q.kind === "Order request" ? "terra" : "neutral"} icon={q.kind === "Order request" ? <Package className="h-3 w-3" /> : <MessageSquare className="h-3 w-3" />}>
                  {tx(q.kind)}
                </Badge>
                <span className="text-[14px] font-semibold">{tx(q.from)}</span>
                <span className="text-[12px] text-ink-3">{timeAgo(q.at)}</span>
                <StatusPill status={q.status} className="ms-auto" />
              </div>
              {q.lines && q.lines.length > 0 && (
                <ul className="mt-2 text-[13.5px]">
                  {q.lines.map((l) => {
                    const p = allProducts.find((x) => x.id === l.productId) ?? productById(l.productId);
                    return (
                      <li key={l.productId}>
                        {l.qty} × {tx(p?.name)}
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="mt-2 text-[13.5px] text-ink-2">“{tx(q.message)}”</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {q.total != null && (
                  <span className="me-2 text-[13px]">
                    <b>{aed(q.total)}</b> · {tx(q.fulfilment ?? "")}
                  </span>
                )}
                {q.status !== "Closed" && (
                  <Button size="sm" variant="secondary" onClick={() => setReply(q)}>
                    {tx("Reply")}
                  </Button>
                )}
                {q.kind === "Order request" && q.status !== "Confirmed" && q.status !== "Closed" && (
                  <Button
                    size="sm"
                    variant="olive"
                    icon={<Check className="h-4 w-4" />}
                    onClick={() => {
                      setEnquiryStatus(q.id, "Confirmed");
                      toast(tx("Order confirmed"));
                    }}
                  >
                    {tx("Confirm")}
                  </Button>
                )}
                {q.status !== "Closed" && (
                  <Button size="sm" variant="ghost" onClick={() => setEnquiryStatus(q.id, "Closed")}>
                    {tx("Close")}
                  </Button>
                )}
              </div>
            </li>
          ))}
          {enquiries.length === 0 && <EmptyState icon={<Inbox className="h-5 w-5" />} title={tx("No enquiries yet")} />}
        </ul>
      </section>

      {/* Collaboration requests */}
      <section id="requests" className="mt-12 scroll-mt-32">
        <SectionHeader title={tx("Collaboration requests")} />
        <div className="grid gap-4 md:grid-cols-2">
          {requests.map((c) => {
            const ev = events.find((e) => e.id === c.eventId);
            const org = userById(c.organiserId);
            const pending = ["Sent", "Viewed", "Interested", "In discussion"].includes(c.status) && c.history.at(-1)?.side !== "business";
            return (
              <article key={c.id} className="flex flex-col rounded-3xl border border-line bg-white p-4 shadow-card">
                <div className="flex items-start gap-3">
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl">{ev && <Photo src={ev.image} alt="" sizes="56px" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-tight">{tx(ev?.title)}</p>
                    <p className="text-[12.5px] text-ink-2">
                      {ev && fmtDate(ev.start)} {tx("· from")}{" "}
                      <Link href={`/profile/${c.organiserId}`} className="font-semibold hover:text-terra-600">
                        {tx(org?.name)}
                      </Link>
                    </p>
                  </div>
                  <StatusPill status={c.status} />
                </div>
                <p className="mt-3 text-[12px] font-bold uppercase tracking-wide text-ink-3">{tx(c.type)}</p>
                {c.message && <p className="mt-1 text-[13.5px] text-ink-2">“{tx(c.message)}”</p>}
                <OfferSummary offer={c.offer} />
                <p className="mt-2 rounded-xl bg-sand-50 p-2.5 text-[12.5px] text-ink-2">
                  <b>{tx("Why you:")}</b> {tx(c.reason)}
                </p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                  <LinkButton size="sm" variant={pending ? "dark" : "secondary"} href={`/proposals/${c.id}`}>
                    {pending ? tx("Review and respond") : tx("Open thread")}
                  </LinkButton>
                  <span className="text-[12px] text-ink-3">{tx("Last update")} {timeAgo(c.history[c.history.length - 1]?.at ?? DEMO_NOW.toISOString())}</span>
                </div>
              </article>
            );
          })}
        </div>
        {requests.length === 0 && <EmptyState icon={<Handshake className="h-5 w-5" />} title={tx("No requests yet")} />}
      </section>

      {/* Opportunities & promotion */}
      <section id="opportunities" className="mt-12 grid scroll-mt-32 gap-8 lg:grid-cols-2">
        <div>
          <SectionHeader title={tx("Collaboration opportunities")} />
          <ul className="space-y-3">
            {opportunities.map(({ e, m }) => (
              <li key={e.id} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/events/${e.id}`} className="font-semibold hover:text-terra-600">
                    {tx(e.title)}
                  </Link>
                  <Badge tone="olive">{m.score} {tx("match")}</Badge>
                </div>
                <p className="text-[12.5px] text-ink-3">
                  {fmtDate(e.start)} · {tx(e.venue)}
                </p>
                <p className="mt-2 text-[13px] text-ink-2">{tx(m.reason)}</p>
                <Button
                  size="sm"
                  variant="soft"
                  className="mt-3"
                  onClick={() => {
                    const cid = uid("c");
                    upsertCollab({ id: cid, eventId: e.id, businessId: biz.id, organiserId: e.organiserId, type: m.type, reason: m.reason, score: m.score, message: tx("{v0} would like to support this event: {v1}.", { v0: tx(biz.name), v1: m.contribution.toLowerCase() }), offer: { contribution: m.contribution }, status: "Interested", history: [{ at: new Date().toISOString(), by: biz.name, text: "Offered to support the event", kind: "status", side: "business" }] });
                    notify({ kind: "collab", title: "A business offered to support your event", body: `${biz.name} · ${e.title}`, href: `/proposals/${cid}`, roles: ["organiser"] });
                    toast(tx("Offer sent"));
                  }}
                >
                  {tx("Offer to support")}
                </Button>
              </li>
            ))}
            {opportunities.length === 0 && <li className="rounded-2xl bg-paper p-4 text-[13.5px] text-ink-2">{tx("No new matches right now.")}</li>}
          </ul>
        </div>
        <div>
          <SectionHeader title={tx("Promote events you support")} />
          <ul className="space-y-3">
            {sponsoring.map((e) => (
              <li key={e.id} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-card">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                  <Photo src={e.image} alt="" sizes="48px" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold">{tx(e.title)}</p>
                  <p className="text-[12px] text-ink-3">{fmtDate(e.start)}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Copy className="h-4 w-4" />}
                  onClick={async () => {
                    const text = `We're proud to support ${e.title} on ${fmtDate(e.start)} — see you there! ${window.location.origin}/events/${e.id}`;
                    try {
                      await navigator.clipboard.writeText(text);
                      toast(tx("Post copied"));
                    } catch {
                      toast(tx("Couldn't copy"), text, "info");
                    }
                  }}
                >
                  {tx("Copy post")}
                </Button>
              </li>
            ))}
            {sponsoring.length === 0 && <li className="rounded-2xl bg-paper p-4 text-[13.5px] text-ink-2">{tx("None yet")}</li>}
          </ul>
        </div>
      </section>

      <section id="assistant" className="mt-12 scroll-mt-32 pb-12">
        <CopyAssistant products={products} businessName={biz.name} area={biz.area} onApply={(p) => upsertProduct(p)} />
      </section>

      {editing && <ProductModal product={editing} onClose={() => setEditing(null)} onSave={(p) => { upsertProduct(p); setEditing(null); toast(products.some((x) => x.id === p.id) ? "Product updated" : "Product added", p.name); }} />}

      <Modal open={!!reply} onClose={() => setReply(null)} title={tx("Reply to {v0}", { v0: reply?.from ?? "" })}>
        {reply && (
          <ReplyForm
            onSend={() => {
              setEnquiryStatus(reply.id, "Replied");
              setReply(null);
              toast(tx("Reply sent"));
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function newProduct(businessId: string): Product {
  return { id: "", businessId, name: "", category: "Homemade food", price: 0, unit: "box", image: categoryImage["Homemade food"], description: "", availability: "In stock", tags: [], views: 0, saves: 0 };
}

function ProductModal({ product, onClose, onSave }: { product: Product; onClose: () => void; onSave: (p: Product) => void }) {
  const [p, setP] = useState(product);
  const [tried, setTried] = useState(false);
  const isNew = !product.id;
  const errors = { name: p.name.trim().length < 3 ? "Name needs at least 3 characters." : undefined, price: p.price <= 0 ? "Enter a price above zero." : undefined, description: p.description.trim().length < 20 ? "Describe it in at least 20 characters." : undefined };
  const valid = !errors.name && !errors.price && !errors.description;
  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? tx("Add a product") : tx("Edit {v0}", { v0: tx(product.name) })}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tx("Cancel")}
          </Button>
          <Button
            onClick={() => {
              setTried(true);
              if (valid) onSave({ ...p, id: p.id || uid("pr"), name: p.name.trim(), description: p.description.trim() });
            }}
          >
            {isNew ? tx("Add product") : tx("Save changes")}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <Input label={tx("Name")} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} error={tried ? errors.name : undefined} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label={tx("Price (AED)")} type="number" min={0} value={p.price || ""} onChange={(e) => setP({ ...p, price: Math.max(0, Number(e.target.value)) })} error={tried ? errors.price : undefined} />
          <Input label={tx("Unit")} value={p.unit} onChange={(e) => setP({ ...p, unit: e.target.value })} />
          <Select label={tx("Availability")} value={p.availability} onChange={(e) => setP({ ...p, availability: e.target.value as Availability })}>
            {availability.map((a) => (
              <option key={a}>{tx(a)}</option>
            ))}
          </Select>
        </div>
        <Select label={tx("Category")} value={p.category} onChange={(e) => { const c = e.target.value as ProductCategory; setP({ ...p, category: c, image: isNew ? categoryImage[c] : p.image }); }}>
          {categories.map((c) => (
            <option key={c}>{tx(c)}</option>
          ))}
        </Select>
        <Textarea label={tx("Description")} rows={4} value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} error={tried ? errors.description : undefined} />
        <Input label={tx("Lead time (optional)")} value={p.leadTime ?? ""} onChange={(e) => setP({ ...p, leadTime: e.target.value || undefined })} placeholder={tx("e.g. Order 24 hours ahead")} />
      </div>
    </Modal>
  );
}
function ReplyForm({ onSend }: { onSend: () => void }) {
  const [text, setText] = useState("Thank you! That works — I'll have it ready for you.");
  return (
    <div className="grid gap-4">
      <Textarea label={tx("Message")} rows={4} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex justify-end">
        <Button onClick={onSend} disabled={text.trim().length < 2}>
          {tx("Send reply")}
        </Button>
      </div>
    </div>
  );
}

function CopyAssistant({ products, businessName, area, onApply }: { products: Product[]; businessName: string; area: string; onApply: (p: Product) => void }) {
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [task, setTask] = useState<CopyTask>("description");
  const [out, setOut] = useState<{ text: string; source: AISource; model?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const product = products.find((p) => p.id === productId);

  const run = async () => {
    if (!product) return;
    setBusy(true);
    const input = { name: product.name, description: product.description, category: product.category, price: product.price, unit: product.unit, businessName, area };
    const res = await callAI<{ text: string }>({ task: "copy", copyTask: task, product: input }, () => ({ text: sellerCopy(task, input) }));
    setOut({ text: res.data.text, source: res.source, model: res.model });
    setBusy(false);
  };

  return (
    <div className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
            <Wand2 className="h-5 w-5 text-terra-500" /> {tx("Listing assistant")}
          </h2>
        </div>
        {out && <AIBadge source={out.source} model={out.model} />}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Select label={tx("Product")} value={productId} onChange={(e) => { setProductId(e.target.value); setOut(null); }}>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {tx(p.name)}
            </option>
          ))}
        </Select>
        <Select label={tx("What do you need?")} value={task} onChange={(e) => { setTask(e.target.value as CopyTask); setOut(null); }}>
          {copyTasks.map((t) => (
            <option key={t.id} value={t.id}>
              {tx(t.label)}
            </option>
          ))}
        </Select>
        <Button onClick={run} disabled={busy || !product} icon={<Sparkles className="h-4 w-4" />}>
          {busy ? tx("Writing…") : tx("Generate")}
        </Button>
      </div>
      {out && product && (
        <div className="mt-4 rounded-2xl bg-sand-50 p-4">
          <p dir={task === "translate" ? "auto" : undefined} className="whitespace-pre-wrap text-[14px] leading-relaxed">
            {tx(out.text)}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(task === "description" || task === "title") && (
              <Button
                size="sm"
                variant="olive"
                icon={<Check className="h-4 w-4" />}
                onClick={() => {
                  onApply(task === "title" ? { ...product, name: out.text.replace(/^["“]|["”]$/g, "").trim() } : { ...product, description: out.text });
                  toast(tx("Applied to listing"), product.name);
                }}
              >
                {tx("Use this")} {tx(task)}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              icon={<Copy className="h-4 w-4" />}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(out.text);
                  toast(tx("Copied"));
                } catch {
                  toast(tx("Couldn't copy"), undefined, "info");
                }
              }}
            >
              {tx("Copy")}
            </Button>
            <Button size="sm" variant="ghost" icon={<X className="h-4 w-4" />} onClick={() => setOut(null)}>
              {tx("Discard")}
            </Button>
          </div>
        </div>
      )}
      {products.length === 0 && <EmptyState className="mt-4" icon={<Store className="h-5 w-5" />} title={tx("Add a product first")} />}
    </div>
  );
}
