"use client";

import { useState } from "react";
import { Package, PenLine, Plus, Trash2 } from "lucide-react";
import { AVAILABILITY, MIN_PRODUCTS, PRODUCT_CATEGORIES, emptyProduct, normaliseProduct, productProblems, type ProductInput } from "@/lib/business";
import { api, ApiError } from "@/lib/platform";
import type { PlatformProduct } from "@/lib/platformData";
import type { Availability } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Photo } from "@/components/ui/Photo";
import { toast } from "@/components/ui/Toast";
import { aed, cx } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { PhotosField } from "./parts";

export const priceLabel = (p: Pick<ProductInput, "price" | "priceOnRequest" | "unit">) => (p.priceOnRequest || p.price === null ? tx("Price on request") : `${aed(p.price)}${p.unit ? ` / ${tx(p.unit)}` : ""}`);

/** Add, edit and remove products; the count towards the four needed to submit is always visible. */
export function ProductManager({ products, locked, onChange }: { products: PlatformProduct[]; locked: boolean; onChange: () => void }) {
  const [editing, setEditing] = useState<PlatformProduct | "new" | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const n = products.length;

  const setAvailability = async (p: PlatformProduct, availability: Availability) => {
    setBusy(p.id);
    try {
      const { id: _id, businessId: _b, ...rest } = p;
      void _id;
      void _b;
      await api(`/api/business/me/products/${p.id}`, { method: "PUT", body: { ...rest, availability } });
      onChange();
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    } finally {
      setBusy(null);
    }
  };

  const remove = async (p: PlatformProduct) => {
    setBusy(p.id);
    try {
      await api(`/api/business/me/products/${p.id}`, { method: "DELETE" });
      toast(tx("Product removed"));
      onChange();
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className={cx("text-[14px] font-semibold", n >= MIN_PRODUCTS ? "text-olive-600" : "text-ink")}>
          {tx("Products added")}: <span className="tabular-nums">{Math.min(n, MIN_PRODUCTS)}/{MIN_PRODUCTS}</span>
          {n > MIN_PRODUCTS && <span className="font-medium text-ink-3"> · {tx("{v0} in total", { v0: n })}</span>}
        </p>
        <Button onClick={() => setEditing("new")} disabled={locked} icon={<Plus className="h-4 w-4" />}>
          {tx("Add product")}
        </Button>
      </div>
      {locked && <p className="mb-4 rounded-xl bg-saffron-50 px-3 py-2 text-[13px] text-ink">{tx("Your application is with the reviewers. You can change products again once they reply.")}</p>}
      {n === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-10 text-center">
          <Package className="mx-auto h-8 w-8 text-ink-3" />
          <p className="mt-3 text-[15px] font-semibold text-ink">{tx("No products yet")}</p>
          <p className="mt-1 text-[13px] text-ink-2">{tx("Add at least {v0} products with a photo, a description and a price (or price on request).", { v0: MIN_PRODUCTS })}</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((p) => (
            <li key={p.id} className="overflow-hidden rounded-2xl border border-line bg-white">
              <div className="relative aspect-[4/3] bg-sand-100">{p.images[0] && <Photo src={p.images[0]} alt="" />}</div>
              <div className="p-3.5">
                <p className="truncate text-[14.5px] font-semibold text-ink">{p.name}</p>
                <p className="text-[13px] text-ink-2">
                  {tx(p.category)} · <span className="font-semibold text-ink">{priceLabel(p)}</span>
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <select
                    aria-label={tx("Availability")}
                    value={p.availability}
                    disabled={locked || busy === p.id}
                    onChange={(e) => setAvailability(p, e.target.value as Availability)}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-line-strong bg-white px-2 text-[13px] font-semibold"
                  >
                    {AVAILABILITY.map((a) => (
                      <option key={a} value={a}>
                        {tx(a)}
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={() => setEditing(p)} disabled={locked} aria-label={tx("Edit {v0}", { v0: p.name })} className="grid h-9 w-9 place-items-center rounded-lg border border-line text-ink-2 hover:text-ink disabled:opacity-50">
                    <PenLine className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => remove(p)} disabled={locked || busy === p.id} aria-label={tx("Remove {v0}", { v0: p.name })} className="grid h-9 w-9 place-items-center rounded-lg border border-line text-ink-2 hover:text-red-700 disabled:opacity-50">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <ProductEditor
          product={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onChange();
          }}
        />
      )}
    </div>
  );
}

function ProductEditor({ product, onClose, onSaved }: { product: PlatformProduct | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<ProductInput>(() => (product ? normaliseProduct(product) : emptyProduct()));
  const [priceText, setPriceText] = useState(product?.price != null ? String(product.price) : "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<ProductInput>) => setF((x) => ({ ...x, ...p }));

  const save = async () => {
    const input = normaliseProduct({ ...f, price: f.priceOnRequest ? null : priceText });
    const problems = productProblems(input);
    setErrors(problems);
    if (Object.keys(problems).length) return;
    setSaving(true);
    try {
      if (product) await api(`/api/business/me/products/${product.id}`, { method: "PUT", body: input });
      else await api("/api/business/me/products", { body: input });
      toast(product ? tx("Product updated") : tx("Product added"));
      onSaved();
    } catch (e) {
      setErrors((e as ApiError).errors ?? {});
      toast((e as Error).message, undefined, "info");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={product ? tx("Edit product") : tx("Add product")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {tx("Cancel")}
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? tx("Saving…") : tx("Save product")}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <PhotosField value={f.images} onChange={(images) => set({ images })} error={errors.images} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Product name" value={f.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} maxLength={80} />
          <Select label="Category" value={f.category} onChange={(e) => set({ category: e.target.value as ProductInput["category"] })} error={errors.category}>
            <option value="">{tx("Choose…")}</option>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {tx(c)}
              </option>
            ))}
          </Select>
        </div>
        <Textarea label="Description" rows={3} value={f.description} onChange={(e) => set({ description: e.target.value })} error={errors.description} maxLength={800} hint="What it is, what's in it, how it's made." />
        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Price (AED)" inputMode="decimal" value={f.priceOnRequest ? "" : priceText} onChange={(e) => setPriceText(e.target.value.replace(/[^\d.]/g, ""))} disabled={f.priceOnRequest} error={errors.price} dir="ltr" />
          <Input label="Per (optional)" placeholder={tx("e.g. box of 12")} value={f.unit} onChange={(e) => set({ unit: e.target.value })} maxLength={30} />
          <Select label="Availability" value={f.availability} onChange={(e) => set({ availability: e.target.value as Availability })}>
            {AVAILABILITY.map((a) => (
              <option key={a} value={a}>
                {tx(a)}
              </option>
            ))}
          </Select>
        </div>
        <label className="flex items-center gap-2.5 text-[13.5px] font-medium text-ink">
          <input type="checkbox" className="h-4 w-4 accent-terra-500" checked={f.priceOnRequest} onChange={(e) => set({ priceOnRequest: e.target.checked })} />
          {tx("Price on request")}
        </label>
        <Textarea label="Variations or other details (optional)" rows={2} value={f.details} onChange={(e) => set({ details: e.target.value })} maxLength={400} placeholder={tx("Sizes, flavours, colours, lead time…")} />
      </div>
    </Modal>
  );
}
