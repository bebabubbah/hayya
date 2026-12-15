// Shared-data sync: only touched records are sent, remote records merge without losing local edits.
import { test } from "node:test";
import assert from "node:assert/strict";
import { apply, dedupe, diff, invalid } from "../src/lib/sync/records.ts";
import { clockTime } from "../src/lib/events/discover.ts";

const a = { id: "a", at: "2026-12-14T10:00:00Z", text: "one" };
const b = { id: "b", at: "2026-12-14T11:00:00Z", text: "two" };

test("diff sends only the records an action touched, and deletions", () => {
  const prev = { chat: [a, b], plans: { e1: { x: 1 } } };
  const b2 = { ...b, text: "edited" };
  const changes = diff(prev, { chat: [a, b2], plans: {} });
  assert.deepEqual(
    changes.map((c) => [c.coll, c.id, c.deleted]).sort((x, y) => String(x[0]).localeCompare(String(y[0]))),
    [
      ["chat", "b", false],
      ["plans", "e1", true],
    ],
  );
  assert.equal(diff(prev, prev).length, 0);
});

test("dedupe keeps the last change per record", () => {
  const out = dedupe([
    { coll: "chat", id: "a", data: a, deleted: false },
    { coll: "chat", id: "a", data: null, deleted: true },
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].deleted, true);
});

test("apply merges remote records, keeps chat in time order and skips records with local edits", () => {
  const c = { id: "c", at: "2026-12-14T10:30:00Z", text: "three" };
  const patch = apply({ chat: [a, b] }, [{ coll: "chat", id: "c", data: c, deleted: false }]);
  assert.deepEqual((patch!.chat as { id: string }[]).map((x) => x.id), ["a", "c", "b"]);
  const kept = apply({ chat: [a] }, [{ coll: "chat", id: "a", data: { ...a, text: "remote" }, deleted: false }], new Set(["chat\u0000a"]));
  assert.equal(kept, null);
  assert.equal(apply({ chat: [a] }, [{ coll: "chat", id: "a", data: a, deleted: false }]), null, "identical data changes nothing");
  const gone = apply({ chat: [a, b] }, [{ coll: "chat", id: "a", data: null, deleted: true }]);
  assert.deepEqual((gone!.chat as { id: string }[]).map((x) => x.id), ["b"]);
});

test("the server refuses malformed, oversized and embedded-file records", () => {
  assert.equal(invalid({ coll: "chat", id: "a", data: a, deleted: false }), null);
  assert.ok(invalid({ coll: "sightings" as never, id: "a", data: a, deleted: false }));
  assert.ok(invalid({ coll: "chat", id: "x", data: a, deleted: false }));
  assert.ok(invalid({ coll: "chat", id: "a", data: { ...a, text: "x".repeat(50_000) }, deleted: false }));
  assert.ok(invalid({ coll: "events", id: "a", data: { id: "a", image: `data:image/png;base64,${"A".repeat(3000)}` }, deleted: false }));
});

test("Co-Pilot offsets become clock times from the event start", () => {
  assert.equal(clockTime("+30 min", "17:00"), "17:30");
  assert.equal(clockTime("+90 min", "23:00"), "00:30");
  assert.equal(clockTime("18:15", "17:00"), "18:15");
});
