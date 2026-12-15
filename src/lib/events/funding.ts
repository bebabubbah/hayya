// Budget and support arithmetic for an event. Pure functions, no app imports, so they can be unit-tested.
// Rules: estimated and confirmed prices are kept apart; support only counts once it is confirmed;
// cash that has actually been received is reported separately from cash that has been promised.

import type { BudgetItem, Commitment, SupportRequest } from "../types";

export interface FundingSummary {
  /** everything in the budget, at the organiser's current prices */
  total: number;
  /** items whose price the organiser has confirmed with a supplier */
  confirmedCosts: number;
  /** items that are still the organiser's estimate */
  estimatedCosts: number;
  /** support agreed in writing or already received (cash + in-kind) */
  secured: number;
  securedCash: number;
  securedInKind: number;
  /** of the secured cash, how much has actually been received */
  cashReceived: number;
  /** offered but not yet confirmed: never counted as secured */
  pledged: number;
  /** what is still needed: total minus secured, never below zero */
  gap: number;
  /** share of the budget covered by secured support, 0..1 */
  coverage: number;
  openRequests: number;
}

export const lineTotal = (i: Pick<BudgetItem, "unitCost" | "qty">) => Math.max(0, i.unitCost) * Math.max(0, i.qty);

const counts = (c: Commitment) => c.status === "Confirmed" || c.status === "Received";

export function fundingSummary(items: BudgetItem[], commitments: Commitment[], requests: SupportRequest[] = []): FundingSummary {
  const total = items.reduce((s, i) => s + lineTotal(i), 0);
  const confirmedCosts = items.filter((i) => i.priceStatus === "Confirmed").reduce((s, i) => s + lineTotal(i), 0);
  const live = commitments.filter((c) => c.status !== "Withdrawn");
  const securedCash = live.filter((c) => counts(c) && c.type === "Cash").reduce((s, c) => s + c.value, 0);
  const securedInKind = live.filter((c) => counts(c) && c.type === "In-kind").reduce((s, c) => s + c.value, 0);
  const cashReceived = live.filter((c) => c.status === "Received" && c.type === "Cash").reduce((s, c) => s + c.value, 0);
  const pledged = live.filter((c) => c.status === "Pledged").reduce((s, c) => s + c.value, 0);
  const secured = securedCash + securedInKind;
  return {
    total,
    confirmedCosts,
    estimatedCosts: total - confirmedCosts,
    secured,
    securedCash,
    securedInKind,
    cashReceived,
    pledged,
    gap: Math.max(0, total - secured),
    coverage: total > 0 ? Math.min(1, secured / total) : 0,
    openRequests: requests.filter((r) => r.status !== "Secured").length,
  };
}

/** Budget totals per category, largest first. */
export function byCategory(items: BudgetItem[]) {
  const m = new Map<string, number>();
  for (const i of items) m.set(i.category, (m.get(i.category) ?? 0) + lineTotal(i));
  return [...m.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
}

/** A request is secured when confirmed support linked to it covers its value (or it has no value and any support is confirmed). */
export function requestStatus(r: SupportRequest, commitments: Commitment[]): SupportRequest["status"] {
  const linked = commitments.filter((c) => c.requestId === r.id && c.status !== "Withdrawn");
  const confirmed = linked.filter(counts).reduce((s, c) => s + c.value, 0);
  if (linked.some(counts) && (r.value <= 0 || confirmed >= r.value)) return "Secured";
  if (linked.length) return "Offered";
  return r.status === "Secured" ? "Secured" : "Open";
}
