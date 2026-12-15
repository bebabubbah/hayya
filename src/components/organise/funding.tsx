"use client";

import { useMemo, useState } from "react";
import { Check, HandCoins, Info, Pencil, Plus, Trash2, X } from "lucide-react";
import { uid, useHayya } from "@/store/useHayya";
import { byCategory, fundingSummary, lineTotal } from "@/lib/events/funding";
import { aed, cx, fmtDate } from "@/lib/format";
import { tx } from "@/lib/i18n";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Badge, Card, Progress } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toast";
import type { BudgetCategory, BudgetItem, Commitment, SupportKind, SupportRequest } from "@/lib/types";

export const budgetCats: BudgetCategory[] = ["Venue", "Equipment", "Materials", "Food and refreshments", "Transportation", "Marketing and printing", "Decorations", "Permits and requirements", "Accessibility", "Other"];
export const peopleKinds: SupportKind[] = ["Volunteers", "Speakers", "Workshop instructors", "Professional services"];

/** Everything the funding views need for one event, from the store. */
export function useFunding(eventId: string) {
  const items = useHayya((s) => s.budgetItems);
  const reqs = useHayya((s) => s.supportRequests);
  const cms = useHayya((s) => s.commitments);
  return useMemo(() => {
    const budget = items.filter((b) => b.eventId === eventId);
    const requests = reqs.filter((r) => r.eventId === eventId);
    const commitments = cms.filter((c) => c.eventId === eventId);
    return { budget, requests, commitments, summary: fundingSummary(budget, commitments, requests) };
  }, [items, reqs, cms, eventId]);
}

export function FundingSummaryCard({ eventId, compact }: { eventId: string; compact?: boolean }) {
  const { summary: s, budget } = useFunding(eventId);
  const cells: [string, string, string?][] = [
    ["Total budget", aed(s.total), budget.length ? tx("{v0} confirmed · {v1} estimated", { v0: aed(s.confirmedCosts), v1: aed(s.estimatedCosts) }) : tx("No costs added yet")],
    ["Secured support", aed(s.secured), tx("{v0} cash · {v1} in-kind", { v0: aed(s.securedCash), v1: aed(s.securedInKind) })],
    ["Remaining gap", aed(s.gap), s.pledged ? tx("{v0} pledged, not yet confirmed", { v0: aed(s.pledged) }) : undefined],
  ];
  return (
    <Card className={cx("p-4", compact && "shadow-none")}>
      <div className="grid gap-3 sm:grid-cols-3">
        {cells.map(([k, v, hint]) => (
          <div key={k}>
            <p className="text-[12px] font-semibold text-ink-3">{tx(k)}</p>
            <p className="font-display text-[24px] font-semibold tabular-nums">{v}</p>
            {hint && <p className="text-[12px] text-ink-3">{hint}</p>}
          </div>
        ))}
      </div>
      {s.total > 0 && <Progress className="mt-3" tone="olive" value={s.coverage} label={tx("Budget covered by confirmed support")} />}
      {s.cashReceived > 0 && <p className="mt-2 text-[11.5px] text-ink-3">{tx("Received: {v0}", { v0: aed(s.cashReceived) })}</p>}
    </Card>
  );
}

const blankItem = (eventId: string): BudgetItem => ({ id: uid("bi"), eventId, category: "Equipment", name: "", unitCost: 0, qty: 1, notes: "", priceStatus: "Estimated" });

export function BudgetPlanner({ eventId, canEdit }: { eventId: string; canEdit: boolean }) {
  const { budget } = useFunding(eventId);
  const save = useHayya((s) => s.saveBudgetItem);
  const remove = useHayya((s) => s.removeBudgetItem);
  const [edit, setEdit] = useState<BudgetItem | null>(null);
  const groups = byCategory(budget).map((g) => ({ category: g.category, total: g.amount, items: budget.filter((b) => b.category === g.category) }));

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-semibold">{tx("Budget planner")}</h3>
        </div>
        {canEdit && (
          <Button size="sm" variant="dark" icon={<Plus className="h-4 w-4" />} onClick={() => setEdit(blankItem(eventId))}>
            {tx("Add a cost")}
          </Button>
        )}
      </div>
      {budget.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-ink-3">{tx("No costs yet")}</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          {groups.map((g) => (
            <div key={g.category} className="border-b border-line last:border-0">
              <div className="flex items-center justify-between bg-sand-50 px-4 py-2 text-[13px] font-semibold">
                <span>{tx(g.category)}</span>
                <span className="tabular-nums">{aed(g.total)}</span>
              </div>
              <ul className="divide-y divide-line">
                {g.items.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="font-medium">{tx(b.name)}</span>
                      <span className="text-ink-3"> · {b.qty} × {aed(b.unitCost)}</span>
                      {b.notes && <span className="block text-[12px] text-ink-3">{tx(b.notes)}</span>}
                    </span>
                    <Badge tone={b.priceStatus === "Confirmed" ? "olive" : "neutral"}>{tx(b.priceStatus)}</Badge>
                    <span className="w-24 text-end font-semibold tabular-nums">{aed(lineTotal(b))}</span>
                    {canEdit && (
                      <span className="flex gap-1">
                        <button type="button" aria-label={tx("Edit {v0}", { v0: tx(b.name) })} onClick={() => setEdit(b)} className="rounded-lg p-1.5 text-ink-3 hover:bg-sand-100 hover:text-ink">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" aria-label={tx("Remove {v0}", { v0: tx(b.name) })} onClick={() => remove(b.id)} className="rounded-lg p-1.5 text-ink-3 hover:bg-red-50 hover:text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        size="sm"
        title={edit && budget.some((b) => b.id === edit.id) ? tx("Edit cost") : tx("Add a cost")}
        footer={
          <Button
            variant="dark"
            disabled={!edit?.name.trim()}
            onClick={() => {
              if (edit && save(edit)) {
                setEdit(null);
              }
            }}
          >
            {tx("Save")}
          </Button>
        }
      >
        {edit && (
          <div className="grid gap-3">
            <Select label="Category" value={budgetCats.includes(edit.category) ? edit.category : "Other"} onChange={(e) => setEdit({ ...edit, category: e.target.value as BudgetCategory })}>
              {budgetCats.map((c) => (
                <option key={c} value={c}>{tx(c)}</option>
              ))}
            </Select>
            <Input label="Item" value={edit.name} maxLength={120} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder={tx("e.g. Seating for 60")} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Cost per unit (AED)" type="number" min={0} value={edit.unitCost} onChange={(e) => setEdit({ ...edit, unitCost: Math.max(0, Number(e.target.value)) })} />
              <Input label="Quantity" type="number" min={1} value={edit.qty} onChange={(e) => setEdit({ ...edit, qty: Math.max(1, Number(e.target.value)) })} />
            </div>
            <Input label="Notes (optional)" value={edit.notes} maxLength={160} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={edit.priceStatus === "Confirmed"} onChange={(e) => setEdit({ ...edit, priceStatus: e.target.checked ? "Confirmed" : "Estimated" })} />
              {tx("The supplier has confirmed this price")}
            </label>
            {<p className="text-[12px] text-ink-3">{tx("Line total: {v0}", { v0: aed(lineTotal(edit)) })}</p>}
          </div>
        )}
      </Modal>
    </section>
  );
}

const blankRequest = (eventId: string, kind: SupportKind): SupportRequest => ({ id: uid("sr"), eventId, kind, what: "", why: "", qty: 1, neededBy: "", preference: "In-kind", value: 0, status: "Open", createdAt: new Date().toISOString() });

export function RequestsPanel({ eventId, canEdit, kinds, title }: { eventId: string; canEdit: boolean; kinds: SupportKind[]; title: string }) {
  const { requests, commitments } = useFunding(eventId);
  const save = useHayya((s) => s.saveRequest);
  const remove = useHayya((s) => s.removeRequest);
  const [edit, setEdit] = useState<SupportRequest | null>(null);
  const list = requests.filter((r) => kinds.includes(r.kind));
  const people = kinds.every((k) => peopleKinds.includes(k));

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-semibold">{tx(title)}</h3>
        </div>
        {canEdit && (
          <Button size="sm" variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setEdit(blankRequest(eventId, kinds[0]))}>
            {tx("Add a request")}
          </Button>
        )}
      </div>
      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong px-4 py-5 text-center text-sm text-ink-3">{tx("Nothing requested yet.")}</p>
      ) : (
        <ul className="space-y-2">
          {list.map((r) => {
            const offers = commitments.filter((c) => c.requestId === r.id && c.status !== "Withdrawn");
            return (
              <li key={r.id} className="rounded-2xl border border-line bg-white p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {tx(r.what)} {r.qty > 1 && <span className="font-normal text-ink-3">× {r.qty}</span>}
                    </p>
                    <p className="text-[12.5px] text-ink-3">
                      {tx(r.kind)}
                      {!people && ` · ${tx(r.preference)}`}
                      {r.value > 0 && ` · ${tx("about {v0}", { v0: aed(r.value) })}`}
                      {r.neededBy && ` · ${tx("needed by {v0}", { v0: fmtDate(`${r.neededBy}T12:00:00+04:00`) })}`}
                    </p>
                    {r.why && <p className="mt-1 text-[13px] text-ink-2">{tx(r.why)}</p>}
                  </div>
                  <Badge tone={r.status === "Secured" ? "olive" : r.status === "Offered" ? "saffron" : "neutral"}>{tx(r.status)}</Badge>
                </div>
                {offers.length > 0 && (
                  <ul className="mt-2 space-y-1 text-[12.5px]">
                    {offers.map((c) => (
                      <li key={c.id} className="flex items-center gap-1.5 text-ink-2">
                        <HandCoins className="h-3.5 w-3.5" /> {tx(c.from)}: {tx(c.description)} · <b>{tx(c.status)}</b>
                      </li>
                    ))}
                  </ul>
                )}
                {canEdit && (
                  <div className="mt-2 flex gap-3 text-[12.5px] font-semibold text-ink-2">
                    <button type="button" className="hover:text-ink" onClick={() => setEdit(r)}>{tx("Edit")}</button>
                    <button type="button" className="hover:text-red-700" onClick={() => remove(r.id)}>{tx("Remove")}</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        size="sm"
        title={tx(people ? "A role to fill" : "A support request")}
        footer={
          <Button variant="dark" disabled={!edit?.what.trim()} onClick={() => edit && save(edit) && setEdit(null)}>
            {tx("Save")}
          </Button>
        }
      >
        {edit && (
          <div className="grid gap-3">
            <Select label="Type" value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value as SupportKind })}>
              {kinds.map((k) => (
                <option key={k} value={k}>{tx(k)}</option>
              ))}
            </Select>
            <Input label="What you need" value={edit.what} maxLength={140} onChange={(e) => setEdit({ ...edit, what: e.target.value })} />
            <Textarea label="Why it matters" rows={2} value={edit.why} maxLength={300} onChange={(e) => setEdit({ ...edit, why: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="How many" type="number" min={1} value={edit.qty} onChange={(e) => setEdit({ ...edit, qty: Math.max(1, Number(e.target.value)) })} />
              <Input label="Needed by" type="date" value={edit.neededBy} onChange={(e) => setEdit({ ...edit, neededBy: e.target.value })} />
            </div>
            {!people && (
              <div className="grid grid-cols-2 gap-3">
                <Select label="Cash or in-kind" value={edit.preference} onChange={(e) => setEdit({ ...edit, preference: e.target.value as SupportRequest["preference"] })}>
                  <option value="In-kind">{tx("In-kind")}</option>
                  <option value="Cash">{tx("Cash")}</option>
                  <option value="Either">{tx("Either")}</option>
                </Select>
                <Input label="Estimated value (AED)" type="number" min={0} value={edit.value} onChange={(e) => setEdit({ ...edit, value: Math.max(0, Number(e.target.value)) })} />
              </div>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}

export function CommitmentsPanel({ eventId, canEdit }: { eventId: string; canEdit: boolean }) {
  const { commitments, requests } = useFunding(eventId);
  const save = useHayya((s) => s.saveCommitment);
  const setStatus = useHayya((s) => s.setCommitmentStatus);
  const [edit, setEdit] = useState<Commitment | null>(null);
  const live = commitments.filter((c) => c.status !== "Withdrawn");
  const next: Record<Commitment["status"], Commitment["status"] | null> = { Pledged: "Confirmed", Confirmed: "Received", Received: null, Withdrawn: null };

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-semibold">{tx("Support received and promised")}</h3>
        </div>
        {canEdit && (
          <Button
            size="sm"
            variant="secondary"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => setEdit({ id: uid("cm"), eventId, from: "", type: "In-kind", description: "", value: 0, status: "Pledged", at: new Date().toISOString() })}
          >
            {tx("Record support")}
          </Button>
        )}
      </div>
      {live.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line-strong px-4 py-5 text-center text-sm text-ink-3">{tx("No support recorded yet.")}</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {live.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="font-semibold">{tx(c.from)}</span> <span className="text-ink-2">· {tx(c.description)}</span>
                <span className="block text-[12px] text-ink-3">
                  {tx(c.type)} · {c.value ? tx("valued at {v0}", { v0: aed(c.value) }) : tx("no value given")}
                </span>
              </span>
              <Badge tone={c.status === "Pledged" ? "saffron" : "olive"}>{tx(c.status)}</Badge>
              {canEdit && next[c.status] && (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Check className="h-3.5 w-3.5" />}
                  onClick={() => {
                    setStatus(c.id, next[c.status]!);
                    toast(next[c.status] === "Confirmed" ? tx("Marked as confirmed") : tx("Marked as received"));
                  }}
                >
                  {next[c.status] === "Confirmed" ? tx("Mark confirmed") : c.type === "Cash" ? tx("Mark received") : tx("Mark delivered")}
                </Button>
              )}
              {canEdit && (
                <button type="button" aria-label={tx("Withdraw")} title={tx("Withdrawn")} onClick={() => setStatus(c.id, "Withdrawn")} className="rounded-lg p-1.5 text-ink-3 hover:bg-red-50 hover:text-red-600">
                  <X className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        size="sm"
        title={tx("Record support")}
        footer={
          <Button variant="dark" disabled={!edit?.from.trim() || !edit?.description.trim()} onClick={() => edit && save(edit) && setEdit(null)}>
            {tx("Save")}
          </Button>
        }
      >
        {edit && (
          <div className="grid gap-3">
            <Input label="From" value={edit.from} maxLength={80} onChange={(e) => setEdit({ ...edit, from: e.target.value })} placeholder={tx("Person, business or group")} />
            <Input label="What they're giving" value={edit.description} maxLength={160} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Type" value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as Commitment["type"] })}>
                <option value="In-kind">{tx("In-kind")}</option>
                <option value="Cash">{tx("Cash")}</option>
              </Select>
              <Input label="Value (AED)" type="number" min={0} value={edit.value} onChange={(e) => setEdit({ ...edit, value: Math.max(0, Number(e.target.value)) })} />
            </div>
            <Select label="Covers request (optional)" value={edit.requestId ?? ""} onChange={(e) => setEdit({ ...edit, requestId: e.target.value || undefined })}>
              <option value="">{tx("None")}</option>
              {requests.map((r) => (
                <option key={r.id} value={r.id}>{tx(r.what)}</option>
              ))}
            </Select>
            <Select label="Status" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as Commitment["status"] })}>
              <option value="Pledged">{tx("Pledged")}</option>
              <option value="Confirmed">{tx("Confirmed")}</option>
              <option value="Received">{tx("Received")}</option>
            </Select>
          </div>
        )}
      </Modal>
    </section>
  );
}

export function NoMoneyNote() {
  return (
    <p className="flex items-center gap-1.5 text-[12px] text-ink-3">
      <Info className="h-3.5 w-3.5 shrink-0" />
      {tx("No money moves through Hayya.")}
    </p>
  );
}
