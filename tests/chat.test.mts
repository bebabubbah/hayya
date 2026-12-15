// Event chat keeps personal contact details out of messages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasPersonalInfo } from "../src/lib/moderation.ts";

test("chat blocks phone numbers and email addresses", () => {
  assert.ok(hasPersonalInfo("Call me on 050 123 4567"));
  assert.ok(hasPersonalInfo("email me: someone@example.com"));
});

test("chat allows ordinary messages, times and numbers", () => {
  assert.ok(!hasPersonalInfo("Hi everyone, looking forward to cooking together!"));
  assert.ok(!hasPersonalInfo("See you at 17:00, we need 2 more volunteers"));
});
