"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Home, Info, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { businessById } from "@/data/businesses";
import type { Enquiry } from "@/lib/types";
import { aed, cx } from "@/lib/format";
import { Photo } from "@/components/ui/Photo";
import { EmptyState, PageHeader, pageClass } from "@/components/ui/primitives";
import { DemoTag } from "@/components/ui/trust";
import { Button, LinkButton } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toast";
import { tx } from "@/lib/i18n";

export function CartView() {
  const cart = useHayya((s) => s.cart);
  const products = useHayya((s) => s.products);
  const setQty = useHayya((s) => s.setQty);
  const submitOrder = useHayya((s) => s.submitOrder);
  const [fulfil, setFulfil] = useState<Record<string, "Collection" | "Delivery">>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<Enquiry[]>([]);

  const lines = cart.map((l) => ({ ...l, product: products.find((p) => p.id === l.productId)! })).filter((l) => l.product);
  const bySeller = lines.reduce<Record<string, typeof lines>>((acc, l) => {
    (acc[l.product.businessId] ??= []).push(l);
    return acc;
  }, {});
  const total = lines.reduce((s, l) => s + l.product.price * l.qty, 0);

  return (
    <div className={pageClass}>
      <PageHeader eyebrow={tx("Marketplace")} title={tx("Your basket")} actions={<DemoTag />} />

      <p className="mb-6 flex items-center gap-1.5 text-[12.5px] text-ink-3">
        <Info className="h-3.5 w-3.5 shrink-0" /> {tx("No payment is taken.")}
      </p>

      {sent.length > 0 && (
        <div className="mb-6 space-y-2">
          {sent.map((e) => (
            <div key={e.id} className="flex animate-fade-up items-start gap-3 rounded-2xl border border-olive-100 bg-olive-50 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-olive-600" />
              <div className="text-[13.5px]">
                <p className="font-semibold text-ink">{tx("Order request sent to")} {businessById(e.businessId)?.name}</p>
                <p className="text-ink-2">
                  {e.lines?.reduce((n, l) => n + l.qty, 0)} {tx("item(s) ·")} {aed(e.total ?? 0)} · {tx(e.fulfilment)}{tx(". Reference")} {e.id.toUpperCase()}{tx(".")}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {lines.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title={sent.length ? tx("All requests sent") : tx("Your basket is empty")}
          action={<LinkButton href="/market">{tx("Browse the marketplace")}</LinkButton>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-5">
            {Object.entries(bySeller).map(([bid, ls]) => {
              const biz = businessById(bid)!;
              const sub = ls.reduce((s, l) => s + l.product.price * l.qty, 0);
              const mode = fulfil[bid] ?? "Collection";
              return (
                <section key={bid} className="rounded-3xl border border-line bg-white p-4 shadow-card sm:p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <Link href={`/market/store/${bid}`} className="flex items-center gap-2 font-semibold hover:underline">
                      {biz.homeBased && <Home className="h-4 w-4 text-terra-500" />} {tx(biz.name)}
                    </Link>
                    <span className="text-[13px] text-ink-3">{tx(biz.area)}</span>
                  </div>
                  <ul className="divide-y divide-line">
                    {ls.map((l) => (
                      <li key={l.productId} className="flex items-center gap-3 py-3">
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-sand-100">
                          <Photo src={l.product.image} alt={tx(l.product.name)} sizes="64px" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link href={`/market/product/${l.productId}`} className="line-clamp-1 text-[14px] font-semibold hover:underline">
                            {tx(l.product.name)}
                          </Link>
                          <p className="text-[12.5px] text-ink-3">
                            {aed(l.product.price)} / {tx(l.product.unit)}
                          </p>
                        </div>
                        <div className="inline-flex h-9 items-center rounded-lg border border-line">
                          <button type="button" aria-label={tx("Decrease {v0}", { v0: tx(l.product.name) })} className="flex h-full w-8 items-center justify-center" onClick={() => setQty(l.productId, l.qty - 1)}>
                            {l.qty === 1 ? <Trash2 className="h-3.5 w-3.5 text-red-600" /> : <Minus className="h-3.5 w-3.5" />}
                          </button>
                          <span className="w-6 text-center text-sm font-semibold tabular-nums">{l.qty}</span>
                          <button type="button" aria-label={tx("Increase {v0}", { v0: tx(l.product.name) })} className="flex h-full w-8 items-center justify-center" onClick={() => setQty(l.productId, l.qty + 1)}>
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="w-20 text-end text-sm font-bold tabular-nums">{aed(l.product.price * l.qty)}</p>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
                    <fieldset>
                      <legend className="mb-1.5 text-[13px] font-semibold">{tx("How would you like it?")}</legend>
                      <div className="grid grid-cols-2 gap-2">
                        {(["Collection", "Delivery"] as const).map((m) => (
                          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setFulfil((f) => ({ ...f, [bid]: m }))} className={cx("rounded-xl border px-3 py-2 text-start text-[12.5px]", mode === m ? "border-terra-400 bg-terra-50 ring-2 ring-terra-100" : "border-line")}>
                            <span className="block font-semibold">{tx(m)}</span>
                            <span className="line-clamp-2 text-ink-3">{m === "Collection" ? biz.collection : biz.delivery}</span>
                          </button>
                        ))}
                      </div>
                    </fieldset>
                    <Textarea label={tx("Note to seller (optional)")} rows={3} placeholder={tx("Collection time, gift wrap, allergies…")} value={notes[bid] ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [bid]: e.target.value }))} maxLength={300} />
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <p className="text-sm">
                      {tx("Subtotal")} <b className="tabular-nums">{aed(sub)}</b>
                    </p>
                    <Button
                      onClick={() => {
                        const e = submitOrder({ businessId: bid, fulfilment: mode, message: notes[bid] ?? "" });
                        setSent((s) => [e, ...s]);
                        toast(tx("Order request sent"));
                      }}
                    >
                      {tx("Send order request")}
                    </Button>
                  </div>
                </section>
              );
            })}
          </div>
          <aside className="h-fit rounded-3xl border border-line bg-paper p-5 lg:sticky lg:top-24">
            <p className="font-display text-xl font-semibold">{tx("Summary")}</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-2">{tx("Items")}</dt>
                <dd className="tabular-nums">{lines.reduce((n, l) => n + l.qty, 0)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-2">{tx("Sellers")}</dt>
                <dd>{Object.keys(bySeller).length}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-2 text-base font-bold">
                <dt>{tx("Estimated total")}</dt>
                <dd className="tabular-nums">{aed(total)}</dd>
              </div>
            </dl>
            <p className="mt-3 text-[12px] text-ink-3">{tx("Delivery fees confirmed by each seller.")}</p>
          </aside>
        </div>
      )}
    </div>
  );
}
