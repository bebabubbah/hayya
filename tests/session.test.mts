// Demo sign-in: only the four demo accounts sign in, and the return address stays on this site.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkSignIn, roleForEmail, safeNext } from "../src/lib/session.ts";

test("each demo email signs in as its persona", () => {
  assert.equal(roleForEmail("omar@hayya.demo"), "organiser");
  assert.equal(roleForEmail("  Layla@Hayya.Demo "), "member");
  assert.deepEqual(checkSignIn("fatima@hayya.demo", "anything"), { ok: true, role: "business" });
});

test("sign-in refuses a bad email, an empty password and unknown accounts", () => {
  assert.deepEqual(checkSignIn("not-an-email", "x"), { ok: false, error: "email" });
  assert.deepEqual(checkSignIn("aisha@hayya.demo", ""), { ok: false, error: "password" });
  assert.deepEqual(checkSignIn("someone@example.com", "x"), { ok: false, error: "account" });
});

test("only same-site paths are used after sign-in", () => {
  assert.equal(safeNext("/organise/new"), "/organise/new");
  assert.equal(safeNext("https://evil.example"), null);
  assert.equal(safeNext("//evil.example"), null);
  assert.equal(safeNext("/signin"), null);
  assert.equal(safeNext(null), null);
});
