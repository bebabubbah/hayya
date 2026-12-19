// Unit tests for role workflows: application review, organiser applications, anonymous ideas, weekly quests,
// notification preferences and chat messages.
// Run with: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  NOTIFICATION_CATEGORIES,
  canApplicantEdit,
  checkIdea,
  checkQuest,
  emptyOrganiserApplication,
  localCategory,
  messageProblem,
  normaliseOrganiserApplication,
  organiserProblems,
  prefsFor,
  questActive,
  reviewTransition,
  type QuestLike,
} from "../src/lib/roles.ts";

// ── Review workflow ───────────────────────────

test("an application moves submitted → under review → approved", () => {
  const a = reviewTransition("submitted", "start_review", "");
  assert.deepEqual(a, { ok: true, to: "under_review" });
  const b = reviewTransition("under_review", "approve", "");
  assert.deepEqual(b, { ok: true, to: "approved" });
});

test("asking for changes or declining needs a note", () => {
  assert.equal(reviewTransition("submitted", "request_changes", "").ok, false);
  assert.equal(reviewTransition("under_review", "reject", "  ").ok, false);
  assert.deepEqual(reviewTransition("under_review", "request_changes", "Add a photo of your last event."), { ok: true, to: "changes_requested" });
});

test("drafts can't be approved and approved ones can only be taken back", () => {
  assert.equal(reviewTransition("draft", "approve", "").ok, false);
  assert.equal(reviewTransition("approved", "approve", "").ok, false);
  assert.deepEqual(reviewTransition("approved", "reject", "Repeated no-shows at events."), { ok: true, to: "rejected" });
});

test("applicants can edit only when it isn't with a moderator", () => {
  assert.equal(canApplicantEdit(null), true);
  assert.equal(canApplicantEdit("draft"), true);
  assert.equal(canApplicantEdit("changes_requested"), true);
  assert.equal(canApplicantEdit("submitted"), false);
  assert.equal(canApplicantEdit("under_review"), false);
  assert.equal(canApplicantEdit("approved"), false);
});

// ── Organiser application ─────────────────────

const goodApp = {
  ...emptyOrganiserApplication(),
  publicName: "Liwa Youth Sports",
  contactEmail: "Coach@Example.ae",
  contactPhone: "050 123 4567",
  emirate: "Abu Dhabi",
  area: "Liwa",
  intro: "I coach a weekend football group for teenagers in Liwa and help at school events.",
  eventTypes: ["Sports"],
  why: "Teenagers here have few organised activities in winter and I want to run regular matches.",
};

test("a complete organiser application has no problems", () => {
  const a = normaliseOrganiserApplication(goodApp);
  assert.equal(a.contactEmail, "coach@example.ae");
  assert.deepEqual(organiserProblems(a), {});
});

test("short answers, missing event types and wrong areas are flagged", () => {
  const a = normaliseOrganiserApplication({ ...goodApp, intro: "Hi", why: "", eventTypes: ["Not a category"], area: "Deira" });
  const p = organiserProblems(a);
  assert.ok(p.intro);
  assert.ok(p.why);
  assert.ok(p.eventTypes);
  assert.ok(p.area);
});

test("contact details stay in the private fields", () => {
  const a = normaliseOrganiserApplication({ ...goodApp, why: "Call me on 0501234567 any time, I want to run matches for teens here." });
  assert.ok(organiserProblems(a).why);
  assert.ok(organiserProblems(normaliseOrganiserApplication({ ...goodApp, contactPhone: "12345" })).contactPhone);
});

// ── Anonymous ideas ───────────────────────────

const idea = { title: "Family stargazing night", description: "An evening in the desert with telescopes and a short talk about the winter sky.", emirate: "Abu Dhabi", area: "Liwa", category: "Sports", details: "" };

test("a complete idea is accepted, and the area is optional", () => {
  const r = checkIdea({ ...idea, category: "Culture & heritage" });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(checkIdea({ ...idea, category: "Culture & heritage", area: "" }).ok, true);
});

test("ideas refuse anything that would identify someone", () => {
  const r = checkIdea({ ...idea, category: "Culture & heritage", details: "Message me at someone@example.com" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.errors.details);
  const link = checkIdea({ ...idea, category: "Culture & heritage", description: "See https://example.com for the full plan and pictures." });
  assert.equal(link.ok, false);
});

test("ideas need a title, description, emirate and category", () => {
  const r = checkIdea({ title: "x", description: "short", emirate: "Atlantis", category: "" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(Object.keys(r.errors).sort(), ["category", "description", "emirate", "title"]);
});

// ── Weekly quests ─────────────────────────────

const quest = { title: "Support home businesses", description: "Send order requests to two home businesses.", activity: "home", target: 2, points: 100, startsOn: "2026-12-14", endsOn: "2026-12-20" };
const published = (over: Partial<QuestLike>): QuestLike => ({ ...(quest as QuestLike), id: "qst-1", status: "published", ...over });

test("a valid quest passes", () => {
  assert.equal(checkQuest(quest, [], true).ok, true);
});

test("end dates before the start, long quests and bad numbers are refused", () => {
  const r = checkQuest({ ...quest, startsOn: "2026-12-20", endsOn: "2026-12-14", points: 5, target: 0 }, [], false);
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.ok(r.errors.endsOn);
    assert.ok(r.errors.points);
    assert.ok(r.errors.target);
  }
  const long = checkQuest({ ...quest, endsOn: "2027-02-01" }, [], false);
  assert.equal(long.ok, false);
  assert.equal(checkQuest({ ...quest, startsOn: "2026-02-30" }, [], false).ok, false);
});

test("two published quests can't share a title or an activity at the same time", () => {
  const sameTitle = checkQuest({ ...quest, activity: "events" }, [published({})], true);
  assert.equal(sameTitle.ok, false);
  if (!sameTitle.ok) assert.ok(sameTitle.errors.title);
  const sameActivity = checkQuest({ ...quest, title: "Shop local" }, [published({})], true);
  assert.equal(sameActivity.ok, false);
  if (!sameActivity.ok) assert.ok(sameActivity.errors.activity);
});

test("duplicates are fine as drafts, after the other ends, or when editing the same quest", () => {
  assert.equal(checkQuest(quest, [published({})], false).ok, true);
  assert.equal(checkQuest({ ...quest, startsOn: "2026-12-21", endsOn: "2026-12-27" }, [published({})], true).ok, true);
  assert.equal(checkQuest(quest, [published({})], true, "qst-1").ok, true);
  assert.equal(checkQuest(quest, [published({ status: "archived" })], true).ok, true);
});

test("a quest is live only when published and today is within its dates", () => {
  assert.equal(questActive(published({}), "2026-12-14"), true);
  assert.equal(questActive(published({}), "2026-12-20"), true);
  assert.equal(questActive(published({}), "2026-12-21"), false);
  assert.equal(questActive(published({ status: "draft" }), "2026-12-15"), false);
});

// ── Notification preferences ──────────────────

test("defaults come from the category list and unknown keys are dropped", () => {
  const p = prefsFor("resident", { messages: false, nonsense: true, orders: "yes" });
  assert.equal(p.messages, false);
  assert.equal(p.orders, true);
  assert.equal(p.sightings_new, false);
  assert.equal("nonsense" in p, false);
  assert.equal(Object.keys(p).length, NOTIFICATION_CATEGORIES.resident.length);
});

test("each role only has its own categories", () => {
  assert.ok(NOTIFICATION_CATEGORIES.moderator.some((c) => c.id === "business_applications"));
  assert.ok(!NOTIFICATION_CATEGORIES.resident.some((c) => c.id === "business_applications"));
  assert.ok(NOTIFICATION_CATEGORIES.organiser.some((c) => c.id === "ideas_new"));
  // moderators don't handle funding
  assert.ok(!NOTIFICATION_CATEGORIES.moderator.some((c) => /fund/.test(c.id)));
});

test("demo notifications map to a switchable category", () => {
  assert.equal(localCategory("moderator", "system", "/admin/community?tab=sharing"), "sharing_submissions");
  assert.equal(localCategory("moderator", "system", "/admin/chats"), "reported_chats");
  assert.equal(localCategory("moderator", "system", "/admin/community?tab=ideas"), "idea_submissions");
  assert.equal(localCategory("moderator", "system", "/admin/community?tab=sightings"), "sighting_submissions");
  assert.equal(localCategory("moderator", "system", "/admin/community?tab=events"), "event_submissions");
  assert.equal(localCategory("moderator", "system", "/admin/organisers"), "organiser_applications");
  assert.equal(localCategory("moderator", "system", "/admin/businesses/la-1"), "business_applications");
  assert.equal(localCategory("resident", "sighting", "/map?sighting=s-1&new=1"), "sightings_new");
  assert.equal(localCategory("resident", "sighting", "/map?sighting=s-1"), "my_submissions");
  assert.equal(localCategory("organiser", "collab", "/proposals/c-2"), "collab_requests");
  assert.equal(localCategory("business", "market", "/business#enquiries"), "order_requests");
  assert.equal(localCategory("resident", "event", "/events/ev-1"), "events_joined");
  assert.equal(localCategory("resident", "stamp", "/play"), "passport");
});

// ── Chat messages ─────────────────────────────

test("messages must be non-empty, short and free of contact details", () => {
  assert.ok(messageProblem("   "));
  assert.ok(messageProblem("x".repeat(1001)));
  assert.ok(messageProblem("call me on 0501234567"));
  assert.equal(messageProblem("See you at the cup final on Saturday!"), null);
  // official moderator messages may include contact details (e.g. a help line)
  assert.equal(messageProblem("Contact support at help@hayya.ae", true), null);
});
