// Unit tests for community sightings: validation, wildlife protection, UAE areas and navigation links.
// Run with: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { blur, checkSighting, googleMapsDirections, isSensitive, placeSighting, wazeNavigate } from "../src/lib/sightingRules.ts";
import { EMIRATES, emirateOfArea, inUae, nearestArea } from "../src/data/uae.ts";

const ok = { title: "Flamingos at the lagoon", category: "Photo spot", description: "A flock feeding in the shallows at low tide.", image: "/images/flamingo.jpg", lat: 25.2048, lon: 55.2708 };

test("a complete sighting in the UAE passes", () => {
  const r = checkSighting(ok);
  assert.equal(r.ok, true);
});

test("missing fields and places outside the UAE are refused", () => {
  const r = checkSighting({ ...ok, title: "x", image: "https://evil.example/x.jpg", lat: 51.5, lon: -0.12 });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.ok(r.errors.title);
    assert.ok(r.errors.image);
    assert.ok(r.errors.location);
  }
  const none = checkSighting({ ...ok, lat: undefined, lon: undefined });
  assert.equal(none.ok, false);
});

test("wildlife is always shown as an approximate area", () => {
  assert.ok(isSensitive("Wildlife", ""));
  assert.ok(isSensitive("Photo spot", "found a nest by the road"));
  const r = checkSighting({ ...ok, category: "Wildlife" });
  assert.ok(r.ok);
  if (r.ok) {
    const p = placeSighting(r.value);
    assert.equal(p.precision, "approximate");
    assert.deepEqual(p.exact, [25.2048, 55.2708], "the exact point is kept for the owner");
    assert.deepEqual(p.shown, blur([25.2048, 55.2708]));
    assert.notDeepEqual(p.shown, p.exact);
  }
});

test("the person can choose an approximate area for anything", () => {
  const r = checkSighting({ ...ok, approximate: true });
  assert.ok(r.ok && placeSighting(r.value).precision === "approximate");
  const exact = checkSighting(ok);
  assert.ok(exact.ok && placeSighting(exact.value).precision === "exact");
});

test("blurring snaps to a ~5 km grid", () => {
  assert.deepEqual(blur([24.4539, 54.3773]), [24.45, 54.4]);
});

test("a sighting is matched to the nearest area and emirate", () => {
  const dubai = nearestArea([25.2048, 55.2708]);
  assert.equal(dubai.emirate, "Dubai");
  const liwa = nearestArea([23.13, 53.79]);
  assert.equal(liwa.emirate, "Abu Dhabi");
  assert.equal(liwa.area.name, "Liwa");
  assert.equal(emirateOfArea("Liwa"), "Abu Dhabi");
  assert.equal(EMIRATES.length, 7);
  assert.ok(inUae([25.12, 56.33]), "Fujairah is inside");
  assert.equal(inUae([21.0, 39.0]), false);
});

test("navigation links go to the sighting's coordinates, not the visitor", () => {
  const c: [number, number] = [24.1234, 55.5678];
  const g = new URL(googleMapsDirections(c));
  assert.equal(g.hostname, "www.google.com");
  assert.equal(g.searchParams.get("api"), "1");
  assert.equal(g.searchParams.get("destination"), "24.1234,55.5678");
  assert.equal(g.searchParams.get("origin"), null);
  const w = new URL(wazeNavigate(c));
  assert.equal(w.hostname, "waze.com");
  assert.equal(w.searchParams.get("ll"), "24.1234,55.5678");
  assert.equal(w.searchParams.get("navigate"), "yes");
});
