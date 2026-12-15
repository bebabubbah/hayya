// Unit tests for event rules: funding maths, permissions, chat aliases and discovery filters.
// Run with: npm test  (uses Node's built-in test runner; no extra dependencies)

import { test } from "node:test";
import assert from "node:assert/strict";
import { byCategory, fundingSummary, requestStatus } from "../src/lib/events/funding.ts";
import { canJoinChat, canManageEvent, canSeeAttendees, canViewProposal, isPublic } from "../src/lib/events/access.ts";
import { aliasFor } from "../src/lib/events/alias.ts";
import { dateRange, filterEvents, noFilters, overlaps, weekendOf } from "../src/lib/events/discover.ts";
import type { BudgetItem, Commitment, HayyaEvent, SupportRequest } from "../src/lib/types.ts";

const item = (p: Partial<BudgetItem>): BudgetItem => ({ id: "i", eventId: "e", category: "Venue", name: "x", unitCost: 0, qty: 1, notes: "", priceStatus: "Estimated", ...p });
const commit = (p: Partial<Commitment>): Commitment => ({ id: "c", eventId: "e", from: "b", type: "Cash", description: "", value: 0, status: "Pledged", at: "", ...p });

test("budget totals keep estimated and confirmed prices apart", () => {
  const s = fundingSummary([item({ unitCost: 500, qty: 2, priceStatus: "Confirmed" }), item({ unitCost: 300, qty: 1 })], []);
  assert.equal(s.total, 1300);
  assert.equal(s.confirmedCosts, 1000);
  assert.equal(s.estimatedCosts, 300);
  assert.equal(s.gap, 1300);
});

test("only confirmed or received support counts as secured; pledges do not", () => {
  const items = [item({ unitCost: 2000 })];
  const s = fundingSummary(items, [
    commit({ value: 500, status: "Pledged" }),
    commit({ value: 400, status: "Confirmed", type: "In-kind" }),
    commit({ value: 300, status: "Received" }),
    commit({ value: 900, status: "Withdrawn" }),
  ]);
  assert.equal(s.secured, 700);
  assert.equal(s.securedInKind, 400);
  assert.equal(s.securedCash, 300);
  assert.equal(s.cashReceived, 300);
  assert.equal(s.pledged, 500);
  assert.equal(s.gap, 1300);
});

test("gap never goes below zero and coverage caps at 100%", () => {
  const s = fundingSummary([item({ unitCost: 100 })], [commit({ value: 400, status: "Confirmed" })]);
  assert.equal(s.gap, 0);
  assert.equal(s.coverage, 1);
});

test("negative costs or quantities are treated as zero", () => {
  assert.equal(fundingSummary([item({ unitCost: -50, qty: 3 }), item({ unitCost: 10, qty: -2 })], []).total, 0);
});

test("budget by category sorts largest first", () => {
  const c = byCategory([item({ category: "Venue", unitCost: 100 }), item({ category: "Equipment", unitCost: 300 }), item({ category: "Venue", unitCost: 250 })]);
  assert.deepEqual(c, [
    { category: "Venue", amount: 350 },
    { category: "Equipment", amount: 300 },
  ]);
});

test("a support request is secured only when confirmed support covers it", () => {
  const r: SupportRequest = { id: "r1", eventId: "e", kind: "Equipment", what: "PA", why: "", qty: 1, neededBy: "", preference: "In-kind", value: 600, status: "Open", createdAt: "" };
  assert.equal(requestStatus(r, []), "Open");
  assert.equal(requestStatus(r, [commit({ requestId: "r1", value: 600, status: "Pledged" })]), "Offered");
  assert.equal(requestStatus(r, [commit({ requestId: "r1", value: 300, status: "Confirmed" })]), "Offered");
  assert.equal(requestStatus(r, [commit({ requestId: "r1", value: 600, status: "Confirmed" })]), "Secured");
});

test("organisers manage only their own events; moderators manage any", () => {
  const ev = { organiserId: "u-omar" };
  assert.equal(canManageEvent({ userId: "u-omar", role: "organiser" }, ev), true);
  assert.equal(canManageEvent({ userId: "u-layla", role: "member" }, ev), false);
  assert.equal(canManageEvent({ userId: "u-noura", role: "organiser" }, ev), false);
  assert.equal(canManageEvent({ userId: "u-aisha", role: "admin" }, ev), true);
  assert.equal(canSeeAttendees({ userId: "u-layla", role: "member" }, ev), false);
});

test("businesses see only proposals sent to them, never drafts", () => {
  const fatima = { userId: "u-fatima", role: "business" as const, businessId: "b-nakhla" };
  assert.equal(canViewProposal(fatima, { organiserId: "u-omar", businessId: "b-nakhla", status: "Sent" }), true);
  assert.equal(canViewProposal(fatima, { organiserId: "u-omar", businessId: "b-nakhla", status: "Draft" }), false);
  assert.equal(canViewProposal(fatima, { organiserId: "u-omar", businessId: "b-qahwa", status: "Sent" }), false);
  assert.equal(canViewProposal({ userId: "u-layla", role: "member" }, { organiserId: "u-omar", businessId: "b-nakhla", status: "Sent" }), false);
});

test("event chat is for registered people and the organiser", () => {
  const ev = { organiserId: "u-omar", status: "Published" as const };
  assert.equal(canJoinChat({ userId: "u-layla", role: "member" }, ev, true), true);
  assert.equal(canJoinChat({ userId: "u-layla", role: "member" }, ev, false), false);
  assert.equal(canJoinChat({ userId: "u-omar", role: "organiser" }, ev, false), true);
  assert.equal(canJoinChat({ userId: "u-layla", role: "member" }, { ...ev, status: "Draft" }, true), false);
  assert.equal(isPublic({ status: "Pending review" }), false);
});

test("chat aliases are stable per event and differ between events", () => {
  const a = aliasFor("ev-1", "u-layla");
  assert.deepEqual(a, aliasFor("ev-1", "u-layla"));
  const others = ["ev-2", "ev-3", "ev-4", "ev-5"].map((e) => aliasFor(e, "u-layla"));
  assert.ok(others.some((o) => `${o.adj}${o.noun}${o.tag}` !== `${a.adj}${a.noun}${a.tag}`));
  assert.ok(!JSON.stringify(a).includes("layla"));
});

const ev = (p: Partial<HayyaEvent>): HayyaEvent =>
  ({ id: "e", title: "Night market", category: "Markets", start: "2026-12-19T17:00:00+04:00", end: "2026-12-19T22:00:00+04:00", area: "Liwa", venue: "Fort", summary: "", tags: [], price: 0, capacity: 100, registered: 10, status: "Published", ...p }) as HayyaEvent;

test("the weekend is Saturday and Sunday in Dubai time", () => {
  // Monday 14 December 2026, noon in Dubai
  assert.deepEqual(weekendOf(new Date("2026-12-14T12:00:00+04:00")), ["2026-12-19", "2026-12-20"]);
  // Saturday late evening Dubai time is still Saturday
  assert.deepEqual(weekendOf(new Date("2026-12-19T23:30:00+04:00")), ["2026-12-19", "2026-12-20"]);
  assert.deepEqual(weekendOf(new Date("2026-12-20T09:00:00+04:00")), ["2026-12-20", "2026-12-20"]);
});

test("multi-day events match every day they run", () => {
  assert.equal(overlaps({ start: "2026-12-18T10:00:00+04:00", end: "2026-12-21T10:00:00+04:00" }, "2026-12-20", "2026-12-20"), true);
  assert.equal(overlaps({ start: "2026-12-18T10:00:00+04:00", end: "2026-12-18T12:00:00+04:00" }, "2026-12-20", "2026-12-20"), false);
});

test("filters combine: category, date, price, format, availability, search", () => {
  const now = new Date("2026-12-14T12:00:00+04:00");
  const list = [
    ev({ id: "a" }),
    ev({ id: "b", category: "Workshops", price: 40 }),
    ev({ id: "c", start: "2027-01-10T10:00:00+04:00", end: "2027-01-10T12:00:00+04:00" }),
    ev({ id: "d", registered: 100, capacity: 100 }),
    ev({ id: "e", registered: 100, capacity: 100, waitlist: true, format: "Online", title: "Coding evening" }),
  ];
  const ids = (f: Partial<typeof noFilters>) => filterEvents(list, { ...noFilters, ...f }, now).map((e) => e.id);
  assert.deepEqual(ids({ date: "weekend" }), ["a", "b", "d", "e"]);
  assert.deepEqual(ids({ category: "Workshops" }), ["b"]);
  assert.deepEqual(ids({ price: "paid" }), ["b"]);
  assert.deepEqual(ids({ available: true }), ["a", "b", "c", "e"]);
  assert.deepEqual(ids({ format: "Online" }), ["e"]);
  assert.deepEqual(ids({ q: "coding" }), ["e"]);
  assert.equal(dateRange("any", now), null);
});
