"use client";

import { DemoBusinesses } from "./DemoModeration";
import { useModMode } from "./kit";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { STATUS_LABEL, type BusinessStatus } from "@/lib/business";
import { BusinessStatusBadge } from "@/components/business/platform/parts";
import { Photo } from "@/components/ui/Photo";
import { Tabs } from "@/components/ui/primitives";
import { ModPage, ago, useAdmin, useApiData } from "./kit";
import { tx } from "@/lib/i18n";

interface Application {
  id: string;
  status: BusinessStatus;
  name: string;
  category: string;
  emirate: string;
  area: string;
  logo: string;
  ownerName: string;
  products: number;
  submittedAt: string | null;
  updatedAt: string;
}

type Filter = "new" | "under_review" | "changes_requested" | "approved" | "rejected" | "all";

/** Business applications, by where they are in review. */
function ServerBusinessQueue() {
  const { isAdmin } = useAdmin();
  const { data, error } = useApiData<{ applications: Application[] }>(isAdmin ? "/api/admin/businesses" : null);
  const [filter, setFilter] = useState<Filter>("new");
  const list = data?.applications ?? [];
  const count = (f: Filter) => list.filter((a) => match(a.status, f)).length;
  const shown = list.filter((a) => match(a.status, filter));
  return (
    <ModPage title="Business applications" description="Open an application to see its details, products and verification documents, then approve, ask for changes or decline.">
      <Tabs
        className="mb-4"
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: "new", label: "Submitted", count: count("new") },
          { id: "under_review", label: "Under review", count: count("under_review") },
          { id: "changes_requested", label: "Changes requested", count: count("changes_requested") },
          { id: "approved", label: "Approved", count: count("approved") },
          { id: "rejected", label: "Declined", count: count("rejected") },
          { id: "all", label: "All", count: list.length },
        ]}
      />
      {error ? (
        <p className="rounded-2xl bg-red-50 p-4 text-[13.5px] text-red-700">{tx(error)}</p>
      ) : !data ? (
        <div className="skeleton h-24 rounded-2xl" />
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong bg-white p-6 text-center text-[13.5px] text-ink-2">{tx("Nothing here.")}</p>
      ) : (
        <ul className="grid gap-2">
          {shown.map((a) => (
            <li key={a.id}>
              <Link href={`/admin/businesses/${a.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3 hover:border-line-strong">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-sand-100">{a.logo && <Photo src={a.logo} alt="" sizes="48px" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-semibold text-ink">{a.name || tx("Unnamed business")}</p>
                  <p className="truncate text-[12.5px] text-ink-2">
                    {a.category ? tx(a.category) : "—"} · {a.area ? `${tx(a.area)}, ` : ""}
                    {a.emirate ? tx(a.emirate) : ""} · {tx("{v0} products", { v0: a.products })} · {a.ownerName}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-ink-3 sm:hidden">
                    {tx(STATUS_LABEL[a.status])} · {ago(a.updatedAt)}
                  </p>
                </div>
                <div className="hidden text-end sm:block">
                  <BusinessStatusBadge status={a.status} />
                  <p className="mt-1 text-[11.5px] text-ink-3">{ago(a.updatedAt)}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-3 rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ModPage>
  );
}

const match = (s: BusinessStatus, f: Filter) => (f === "all" ? s !== "draft" : f === "new" ? s === "submitted" : s === f);

export function BusinessQueue() {
  const mode = useModMode();
  return mode === "demo" ? <DemoBusinesses /> : <ServerBusinessQueue />;
}
