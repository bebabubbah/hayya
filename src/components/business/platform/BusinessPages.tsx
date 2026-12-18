"use client";

import { useCallback, useEffect, useState } from "react";
import { Inbox } from "lucide-react";
import { api } from "@/lib/platform";
import { pageClass } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { cx, timeAgo } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { BusinessGate } from "./BusinessGate";
import { BusinessNav, Panel } from "./parts";
import { ProductManager } from "./ProductManager";

export function BusinessProductsPage() {
  return (
    <BusinessGate>
      {({ data, reload }) => (
        <div className={cx(pageClass, "pb-24")}>
          <BusinessNav current="/business/products" name={data.business.profile.name} logo={data.business.profile.logo} status={data.business.status} storeId={data.business.id} />
          <ProductManager products={data.products} locked={data.business.status === "submitted" || data.business.status === "under_review"} onChange={() => void reload()} />
        </div>
      )}
    </BusinessGate>
  );
}

interface Enquiry {
  id: string;
  from_name: string;
  kind: string;
  product_id: string | null;
  message: string;
  status: string;
  created_at: string;
}

const STATUSES = ["New", "Replied", "Confirmed", "Closed"];

function EnquiryList({ products }: { products: { id: string; name: string }[] }) {
  const [list, setList] = useState<Enquiry[] | null>(null);
  const load = useCallback(() => {
    api<{ enquiries: Enquiry[] }>("/api/business/me/enquiries")
      .then((r) => setList(r.enquiries))
      .catch(() => setList([]));
  }, []);
  useEffect(load, [load]);
  const setStatus = async (id: string, status: string) => {
    try {
      await api(`/api/business/me/enquiries/${id}`, { method: "PATCH", body: { status } });
      setList((l) => l?.map((e) => (e.id === id ? { ...e, status } : e)) ?? null);
    } catch (e) {
      toast((e as Error).message, undefined, "info");
    }
  };
  if (list === null) return <div className="skeleton h-40 rounded-2xl" />;
  if (!list.length)
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-10 text-center">
        <Inbox className="mx-auto h-8 w-8 text-ink-3" />
        <p className="mt-3 text-[15px] font-semibold text-ink">{tx("No enquiries yet")}</p>
        <p className="mt-1 text-[13px] text-ink-2">{tx("Questions, order requests and event collaboration requests from your storefront appear here.")}</p>
      </div>
    );
  return (
    <ul className="grid gap-3">
      {list.map((e) => (
        <li key={e.id}>
          <Panel>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-terra-700">
                  {tx(e.kind)}
                  {e.product_id && products.find((p) => p.id === e.product_id) ? ` · ${products.find((p) => p.id === e.product_id)!.name}` : ""}
                </p>
                <p className="mt-0.5 text-[15px] font-semibold text-ink">{e.from_name}</p>
                <p className="text-[12px] text-ink-3">{timeAgo(e.created_at)}</p>
              </div>
              <select aria-label={tx("Status")} value={e.status} onChange={(ev) => setStatus(e.id, ev.target.value)} className="h-9 rounded-lg border border-line-strong bg-white px-2 text-[13px] font-semibold">
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {tx(s)}
                  </option>
                ))}
              </select>
            </div>
            <p className="user-text mt-3 whitespace-pre-line text-[14px] leading-relaxed text-ink">{e.message}</p>
          </Panel>
        </li>
      ))}
    </ul>
  );
}

export function BusinessEnquiriesPage() {
  return (
    <BusinessGate>
      {({ data }) => (
        <div className={cx(pageClass, "pb-24")}>
          <BusinessNav current="/business/enquiries" name={data.business.profile.name} logo={data.business.profile.logo} status={data.business.status} storeId={data.business.id} />
          <EnquiryList products={data.products} />
        </div>
      )}
    </BusinessGate>
  );
}
