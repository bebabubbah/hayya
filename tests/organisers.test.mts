// Visitors from across the UAE, and moderator-approved organisers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidProfile, livesInDhafra, validateNewAccount } from "../src/lib/account.ts";
import { checkAbout, isApprovedOrganiser, isValidRequest, requestId, type OrganiserRequest } from "../src/lib/organisers.ts";
import { canSubmitEvent } from "../src/lib/events/access.ts";

const uid = "u-0b6c3a8e-1d2f-4a5b-9c7d-112233445566";
const base = { name: "Mariam", email: "m@example.com", password: "secret1" };

test("people from anywhere in the UAE can sign up; Al Dhafra towns mark a resident", () => {
  assert.deepEqual(validateNewAccount({ ...base, area: "Dubai" }), []);
  assert.deepEqual(validateNewAccount({ ...base, area: "Liwa" }), []);
  assert.deepEqual(validateNewAccount({ ...base, area: "Paris" }), ["area"]);
  assert.equal(livesInDhafra("Liwa"), true);
  assert.equal(livesInDhafra("Sharjah"), false);
  assert.equal(isValidProfile({ id: uid, name: "Mariam", area: "Al Ain", color: "#c2643f", joined: "2026-12-18" }), true);
});

const req = (over: Partial<OrganiserRequest> = {}): OrganiserRequest => ({
  id: requestId(uid),
  userId: uid,
  name: "Mariam",
  area: "Dubai",
  about: "A monthly beach clean-up at Mirfa with friends.",
  status: "Pending",
  at: "2026-12-18T10:00:00Z",
  ...over,
});

test("organiser requests are checked before they are shared", () => {
  assert.equal(isValidRequest(req()), true);
  assert.equal(isValidRequest(req({ id: "or-someone-else" })), false);
  assert.equal(isValidRequest(req({ about: "too short" })), false);
  assert.equal(isValidRequest(req({ status: "Maybe" as never })), false);
  assert.equal(isValidRequest({ ...req(), extra: 1 }), false);
  assert.equal(checkAbout("Call me on 050 123 4567 to plan a football night"), "personal");
});

test("a full application (without contact details) can travel with the request, also from the demo resident", () => {
  const details = { publicName: "Mariam S.", emirate: "Abu Dhabi", area: "Liwa", intro: "I run a reading circle for teenagers in Liwa every month.", experience: "", eventTypes: ["Culture & heritage"], why: "There are few weekend activities for teens nearby.", supporting: "" };
  assert.equal(isValidRequest(req({ details })), true);
  assert.equal(isValidRequest(req({ details: { ...details, contactEmail: "m@example.com" } as never })), false);
  assert.equal(isValidRequest(req({ details: { ...details, intro: "x".repeat(601) } })), false);
  assert.equal(isValidRequest(req({ userId: "u-layla", id: requestId("u-layla") })), true);
  assert.equal(isValidRequest(req({ userId: "u-LAYLA!", id: requestId("u-LAYLA!") })), false);
});

test("only approved organisers (and businesses, moderators) can submit new events", () => {
  assert.equal(isApprovedOrganiser([req()], uid), false);
  assert.equal(isApprovedOrganiser([req({ status: "Approved" })], uid), true);
  assert.equal(isApprovedOrganiser([req({ status: "Approved" })], "u-other"), false);
  assert.equal(canSubmitEvent({ userId: uid, role: "member" }), false);
  assert.equal(canSubmitEvent({ userId: uid, role: "organiser" }), true);
  assert.equal(canSubmitEvent({ userId: "u-aisha", role: "admin" }), true);
});
