// Follows, direct-message rules and the account form.
import { test } from "node:test";
import assert from "node:assert/strict";
import { canFollow, canSend, canStartThread, canUnblock, followId, isParticipant, isValidDm, isValidFollow, isValidThread, threadId, type DmThread } from "../src/lib/social.ts";
import { isValidProfile, validateNewAccount } from "../src/lib/account.ts";
import { isAccountId, newId, newUserId } from "../src/lib/ids.ts";

const resident = { userId: "u-layla", role: "member" as const };
const organiser = { userId: "u-omar", role: "organiser" as const };
const business = { userId: "u-fatima", role: "business" as const, businessId: "b-nakhla" };
const moderator = { userId: "u-aisha", role: "admin" as const };

test("ids are unique and account ids are permanent UUIDs", () => {
  const many = new Set(Array.from({ length: 2000 }, () => newId("cm")));
  assert.equal(many.size, 2000);
  const u = newUserId();
  assert.ok(isAccountId(u), u);
  assert.ok(!isAccountId("u-layla"));
});

test("people follow others but not themselves", () => {
  assert.ok(canFollow(resident, "business", "b-nakhla"));
  assert.ok(canFollow(resident, "organiser", "u-omar"));
  assert.ok(!canFollow(business, "business", "b-nakhla"));
  assert.ok(!canFollow(organiser, "organiser", "u-omar"));
  assert.equal(followId("u-layla", "business", "b-nakhla"), followId("u-layla", "business", "b-nakhla"));
});

test("only residents start a conversation", () => {
  assert.ok(canStartThread(resident, "business", "b-nakhla"));
  assert.ok(canStartThread(resident, "organiser", "u-omar"));
  assert.ok(!canStartThread(business, "organiser", "u-omar"));
  assert.ok(!canStartThread(organiser, "business", "b-nakhla"));
  assert.ok(!canStartThread(moderator, "business", "b-nakhla"));
});

test("organisers can message other organisers, moderators can message an organiser", () => {
  assert.ok(canStartThread(organiser, "organiser", "u-maryam"));
  assert.ok(!canStartThread(organiser, "organiser", organiser.userId));
  assert.ok(canStartThread(moderator, "organiser", "u-omar"));
});

test("only the two participants read and send; a block stops both until the blocker lifts it", () => {
  const t: DmThread = { id: threadId("u-layla", "business", "b-nakhla"), residentId: "u-layla", targetType: "business", targetId: "b-nakhla", at: "x", lastAt: "x" };
  assert.ok(isParticipant(resident, t) && isParticipant(business, t));
  assert.ok(!isParticipant(organiser, t) && !isParticipant(moderator, t));
  assert.ok(canSend(business, t));
  const blocked = { ...t, blockedBy: "u-fatima" };
  assert.ok(!canSend(resident, blocked) && !canSend(business, blocked));
  assert.ok(canUnblock(business, blocked) && !canUnblock(resident, blocked));
});

test("the server's record checks", () => {
  assert.ok(isValidFollow({ id: followId("u-layla", "organiser", "u-omar"), followerId: "u-layla", targetType: "organiser", targetId: "u-omar", at: "t" }));
  assert.ok(!isValidFollow({ id: "f-x", followerId: "u-layla", targetType: "organiser", targetId: "u-omar", at: "t" }));
  assert.ok(isValidThread({ id: threadId("u-layla", "organiser", "u-omar"), residentId: "u-layla", targetType: "organiser", targetId: "u-omar", at: "t", lastAt: "t" }));
  assert.ok(!isValidThread({ id: threadId("u-layla", "organiser", "u-omar"), residentId: "u-layla", targetType: "people", targetId: "u-omar", at: "t", lastAt: "t" }));
  assert.ok(isValidDm({ id: "m", threadId: "dm-a", senderId: "u-layla", text: "Hello", at: "t" }));
  assert.ok(!isValidDm({ id: "m", threadId: "dm-a", senderId: "u-layla", text: "  ", at: "t" }));
});

test("new accounts need a name without contact details, an email, a 6+ character password and a home in the UAE", () => {
  assert.deepEqual(validateNewAccount({ name: "Sara", email: "sara@example.com", password: "secret1", area: "Liwa" }), []);
  assert.deepEqual(validateNewAccount({ name: "S", email: "nope", password: "123", area: "Paris" }), ["name", "email", "password", "area"]);
  assert.deepEqual(validateNewAccount({ name: "Call 050 123 4567", email: "a@b.co", password: "secret1", area: "Liwa" }), ["nameDetails"]);
  const id = newUserId();
  assert.ok(isValidProfile({ id, name: "Sara", area: "Liwa", color: "#c2643f", joined: "2026-12-17" }));
  assert.ok(!isValidProfile({ id, name: "Sara", area: "Liwa", color: "#c2643f", joined: "2026-12-17", email: "sara@example.com" }));
});
