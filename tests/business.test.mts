// Unit tests for business onboarding rules: the four-product minimum, the checklist and the review workflow.
// Run with: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MIN_PRODUCTS,
  adminTransition,
  canEdit,
  canSubmitFrom,
  checklist,
  emptyProduct,
  emptyProfile,
  emptyVerification,
  isFileUrl,
  isPublic,
  isUaePhone,
  normaliseProduct,
  submitBlockers,
  validProductCount,
  type BusinessProfile,
  type ProductInput,
  type Verification,
} from "../src/lib/business.ts";

const img = (n: number) => `/api/files/f-${n.toString(16).padStart(16, "0")}`;

const profile = (): BusinessProfile => ({
  ...emptyProfile(),
  name: "Liwa Date Kitchen",
  category: "Food & drink",
  description: "Family recipes with dates from our own farm in Liwa, baked fresh every morning.",
  email: "hello@liwadates.ae",
  phone: "050 123 4567",
  emirate: "Abu Dhabi",
  area: "Liwa",
  address: "Shop 4, Mezairaa market, Liwa",
  coords: [23.12, 53.77],
  logo: img(1),
  cover: img(2),
});

const verification = (): Verification => ({
  licenceNumber: "CN-1234567",
  issuingEmirate: "Abu Dhabi",
  authority: "Abu Dhabi Department of Economic Development",
  licenceFile: img(3),
  contactName: "Mariam",
  contactPhone: "+971 50 123 4567",
  contactEmail: "mariam@liwadates.ae",
  termsAccepted: true,
});

const product = (n: number, p: Partial<ProductInput> = {}): ProductInput => ({
  ...emptyProduct(),
  name: `Date box ${n}`,
  category: "Traditional food",
  description: "Twelve stuffed dates with almonds and saffron.",
  images: [img(10 + n)],
  price: 45,
  ...p,
});

const four = () => [1, 2, 3, 4].map((n) => product(n));

test("the minimum is four products", () => {
  assert.equal(MIN_PRODUCTS, 4);
});

test("empty or half-filled products don't count", () => {
  assert.equal(validProductCount([emptyProduct(), emptyProduct(), emptyProduct(), emptyProduct()]), 0);
  assert.equal(validProductCount([product(1, { images: [] })]), 0, "a photo is required");
  assert.equal(validProductCount([product(1, { description: "short" })]), 0, "a real description is required");
  assert.equal(validProductCount([product(1, { price: null })]), 0, "price or price on request");
  assert.equal(validProductCount([product(1, { price: null, priceOnRequest: true })]), 1);
  assert.equal(validProductCount([product(1, { images: ["https://example.com/x.jpg"] })]), 0, "only uploaded files count as photos");
});

test("the checklist shows product progress out of four", () => {
  const items = checklist(profile(), verification(), four().slice(0, 3));
  const p = items.find((i) => i.id === "products")!;
  assert.equal(p.progress, "3/4");
  assert.equal(p.done, false);
  const all = checklist(profile(), verification(), four());
  assert.ok(all.every((i) => i.done));
  assert.equal(all.find((i) => i.id === "products")!.progress, "4/4");
});

test("submit is blocked until everything is complete", () => {
  assert.deepEqual(submitBlockers("draft", profile(), verification(), four()), []);
  const three = submitBlockers("draft", profile(), verification(), four().slice(0, 3));
  assert.equal(three.length, 1);
  assert.match(three[0], /3\/4/);
  assert.equal(submitBlockers("draft", emptyProfile(), emptyVerification(), []).length, 5);
  assert.ok(submitBlockers("draft", profile(), { ...verification(), termsAccepted: false }, four()).length === 1, "terms must be accepted");
  assert.ok(submitBlockers("draft", profile(), { ...verification(), licenceFile: "" }, four()).length === 1, "licence copy required");
});

test("an application already with reviewers can't be resubmitted or edited", () => {
  assert.ok(submitBlockers("submitted", profile(), verification(), four()).length > 0);
  assert.ok(submitBlockers("approved", profile(), verification(), four()).length > 0);
  assert.equal(canEdit("submitted"), false);
  assert.equal(canEdit("under_review"), false);
  assert.equal(canEdit("changes_requested"), true);
  assert.equal(canSubmitFrom("rejected"), true);
  assert.equal(canSubmitFrom("approved"), false);
});

test("review workflow: draft → submitted → under review → approved / changes / rejected", () => {
  assert.deepEqual(adminTransition("submitted", "start_review", ""), { ok: true, to: "under_review" });
  assert.deepEqual(adminTransition("under_review", "approve", ""), { ok: true, to: "approved" });
  assert.deepEqual(adminTransition("submitted", "approve", ""), { ok: true, to: "approved" });
  assert.equal(adminTransition("draft", "approve", "").ok, false, "drafts can't be approved");
  assert.equal(adminTransition("under_review", "request_changes", "").ok, false, "changes need a note");
  assert.deepEqual(adminTransition("under_review", "request_changes", "Add a clearer cover photo"), { ok: true, to: "changes_requested" });
  assert.deepEqual(adminTransition("approved", "reject", "Licence expired"), { ok: true, to: "rejected" });
  assert.equal(adminTransition("rejected", "start_review", "").ok, false);
});

test("only approved businesses are public", () => {
  for (const s of ["draft", "submitted", "under_review", "changes_requested", "rejected"] as const) assert.equal(isPublic(s), false, s);
  assert.equal(isPublic("approved"), true);
});

test("UAE phone numbers and file URLs", () => {
  assert.ok(isUaePhone("050 123 4567"));
  assert.ok(isUaePhone("+971 50 123 4567"));
  assert.ok(isUaePhone("02 123 4567"));
  assert.equal(isUaePhone("12345"), false);
  assert.equal(isFileUrl(img(1)), true);
  assert.equal(isFileUrl("/api/files/../secret"), false);
  assert.deepEqual(normaliseProduct({ images: ["javascript:alert(1)", img(5)] }).images, [img(5)]);
});
