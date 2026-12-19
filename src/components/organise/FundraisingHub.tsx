"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, FileText, Wallet } from "lucide-react";
import { useHayya } from "@/store/useHayya";
import { businessById } from "@/data/businesses";
import { cx, fmtDate } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { Card, EmptyState, pageClass } from "@/components/ui/primitives";
import { LinkButton } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { StatusPill } from "@/components/ui/trust";
import { BudgetPlanner, CommitmentsPanel, FundingSummaryCard, NoMoneyNote, RequestsPanel, budgetCats } from "./funding";
import { useMyEvents } from "./OrganiseHub";
import { NewEventLink } from "./CreateEvent";

const pipeline = ["Draft", "Sent", "Viewed", "Interested", "In discussion", "Accepted", "Declined", "Withdrawn"] as const;

export function FundraisingHub() {
  const sp = useSearchParams();
  const router = useRouter();
  const mine = useMyEvents();
  const active = mine.filter((e) => e.status !== "Completed");
  const budgetItems = useHayya((s) => s.budgetItems);
  // Without a chosen event, open the one that already has a budget.
  const selected = active.find((e) => e.id === sp.get("event")) ?? active.find((e) => budgetItems.some((b) => b.eventId === e.id)) ?? active[0];
  const all = useHayya((s) => s.collaborations);
  const sid = selected?.id;
  const proposals = sid ? all.filter((c) => c.eventId === sid && !["Suggested", "Saved", "Dismissed"].includes(c.status)) : [];

  return (
    <div className={pageClass}>
      <Link href="/organise" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {tx("Organise")}
      </Link>
      <h1 className="type-page">{tx("Fundraising & support")}</h1>
      <div className="mt-3 max-w-3xl">
        <NoMoneyNote />
      </div>

      {!selected ? (
        <div className="mt-8">
          <EmptyState icon={<Wallet className="h-5 w-5" />} title={tx("Create an event to plan its budget")} action={<NewEventLink />} />
        </div>
      ) : (
        <div className="mt-8 grid gap-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <Select label="Event" value={selected.id} onChange={(e) => router.replace(`/organise/fundraising?event=${e.target.value}`, { scroll: false })} className="min-w-[260px]">
              {active.map((e) => (
                <option key={e.id} value={e.id}>{tx(e.title)} · {fmtDate(e.start)}</option>
              ))}
            </Select>
            <LinkButton href={`/organise/events/${selected.id}/proposal`} variant="dark" icon={<FileText className="h-4 w-4" />}>
              {tx("Write a proposal")}
            </LinkButton>
          </div>
          <FundingSummaryCard eventId={selected.id} />
          <div className="grid gap-8 xl:grid-cols-2">
            <BudgetPlanner eventId={selected.id} canEdit />
            <RequestsPanel eventId={selected.id} canEdit kinds={budgetCats} title="Resource requests" />
          </div>
          <CommitmentsPanel eventId={selected.id} canEdit />

          <section>
            <h2 className="mb-1 font-display text-xl font-semibold">{tx("Proposals for this event")}</h2>
            <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto text-[12px]">
              {pipeline.map((st) => {
                const n = proposals.filter((c) => c.status === st).length;
                return (
                  <span key={st} className={cx("shrink-0 rounded-full border px-2.5 py-1", n ? "border-ink bg-ink text-ivory" : "border-line text-ink-3")}>
                    {tx(st)} {n}
                  </span>
                );
              })}
            </div>
            {proposals.length ? (
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {proposals.map((c) => (
                  <li key={c.id}>
                    <Link href={`/proposals/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-sand-50">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{tx(businessById(c.businessId)?.name ?? "")}</span>
                        <span className="block truncate text-[12px] text-ink-3">
                          {tx(c.type)} · {tx(c.history.at(-1)?.text ?? "")}
                        </span>
                      </span>
                      <StatusPill status={c.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Card className="p-4 text-sm text-ink-3">{tx("No proposals yet for this event.")}</Card>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
