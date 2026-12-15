// Keeps this browser's store in step with the shared demo database (see /api/sync).
// Local changes are diffed record by record and sent; other people's changes are pulled every few seconds.
// If the server can't be reached, everything keeps working on this device and is sent once it's back.

import { useSyncExternalStore } from "react";
import { useHayya } from "@/store/useHayya";
import { apply, COLLS, dedupe, diff, LIMITS, type Change } from "./records";

export type SyncStatus = "starting" | "live" | "offline" | "unavailable";

type Snapshot = Parameters<typeof diff>[0];
type Queued = Change & { k: string };

const OUTBOX = "hayya-sync-outbox";
const CURSOR = "hayya-sync-seq";

let status: SyncStatus = "starting";
let lastError: string | null = null;
const listeners = new Set<() => void>();
function setStatus(s: SyncStatus, err: string | null = null) {
  if (s === status && err === lastError) return;
  status = s;
  lastError = err;
  listeners.forEach((l) => l());
}
export function useSyncStatus(): { status: SyncStatus; error: string | null } {
  const s = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => "starting" as SyncStatus,
  );
  return { status: s, error: lastError };
}

const pick = (s: Record<string, unknown>): Snapshot => Object.fromEntries(COLLS.map((c) => [c, s[c]])) as Snapshot;

let snapshot: Snapshot = {};
let quiet = 0;
let cursor = 0;
let started = false;

/** Run a store update that must not be sent to the server (applying remote data, rehydrating, resetting). */
export function withoutPush<T>(fn: () => T): T {
  quiet++;
  try {
    return fn();
  } finally {
    snapshot = pick(useHayya.getState() as unknown as Record<string, unknown>);
    quiet--;
  }
}
export async function withoutPushAsync(fn: () => unknown | Promise<unknown>) {
  quiet++;
  try {
    await fn();
  } finally {
    snapshot = pick(useHayya.getState() as unknown as Record<string, unknown>);
    quiet--;
  }
}

function readOutbox(): Queued[] {
  try {
    return JSON.parse(localStorage.getItem(OUTBOX) ?? "[]") as Queued[];
  } catch {
    return [];
  }
}
function writeOutbox(list: Queued[]) {
  try {
    localStorage.setItem(OUTBOX, JSON.stringify(list));
  } catch {}
}
function saveCursor() {
  try {
    localStorage.setItem(CURSOR, String(cursor));
  } catch {}
}

// ---- push ----
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let pushing = false;
let backoff = 0;
function schedulePush(delay = 250) {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void push(), delay);
}
async function push() {
  pushTimer = null;
  if (pushing) return schedulePush(500);
  const out = readOutbox();
  if (!out.length) return;
  pushing = true;
  const batch = out.slice(0, LIMITS.batch);
  try {
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ changes: batch.map(({ coll, id, data, deleted }) => ({ coll, id, data, deleted })) }),
    });
    if (res.status === 503 && (await res.clone().json().catch(() => ({}))).error === "Shared data is not configured") {
      setStatus("unavailable");
      return;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as { rejected?: { reason: string }[] };
    const sent = new Set(batch.map((b) => b.k));
    writeOutbox(readOutbox().filter((q) => !sent.has(q.k)));
    backoff = 0;
    setStatus("live", body.rejected?.length ? `Not shared: ${body.rejected[0].reason}` : null);
    if (readOutbox().length) schedulePush(50);
  } catch {
    setStatus("offline");
    backoff = Math.min(60_000, backoff ? backoff * 2 : 4_000);
    schedulePush(backoff);
  } finally {
    pushing = false;
  }
}

function enqueue(changes: Change[]) {
  const list = readOutbox();
  for (const c of changes) list.push({ ...c, k: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` });
  writeOutbox(list);
  schedulePush();
}

// ---- pull ----
let pulling = false;
async function pull(force = false) {
  if (pulling) return;
  pulling = true;
  try {
    if (!force) {
      const h = await fetch("/api/sync?head=1");
      if (h.status === 503) {
        const e = (await h.json().catch(() => ({}))) as { error?: string };
        setStatus(e.error === "Shared data is not configured" ? "unavailable" : "offline");
        return;
      }
      if (!h.ok) throw new Error(`HTTP ${h.status}`);
      const { head } = (await h.json()) as { head: number };
      if (head <= cursor) {
        setStatus("live", lastError);
        return;
      }
    }
    for (let page = 0; page < 20; page++) {
      const res = await fetch(`/api/sync?since=${cursor}`, { cache: "no-store" });
      if (res.status === 503) {
        const e = (await res.json().catch(() => ({}))) as { error?: string };
        setStatus(e.error === "Shared data is not configured" ? "unavailable" : "offline");
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { rows: Change[]; head: number; more: boolean };
      const pending = new Set(readOutbox().map((q) => `${q.coll}\u0000${q.id}`));
      const patch = apply(pick(useHayya.getState() as unknown as Record<string, unknown>), body.rows, pending);
      if (patch) withoutPush(() => useHayya.setState(patch as never));
      cursor = Math.max(cursor, body.head);
      saveCursor();
      if (!body.more) break;
    }
    setStatus("live", lastError);
  } catch {
    setStatus("offline");
  } finally {
    pulling = false;
  }
}

// ---- polling ----
let pollTimer: ReturnType<typeof setTimeout> | null = null;
let lastActive = Date.now();
function schedulePoll() {
  if (pollTimer) clearTimeout(pollTimer);
  if (document.visibilityState === "hidden") return;
  const idle = Date.now() - lastActive > 10 * 60_000;
  pollTimer = setTimeout(async () => {
    await pull();
    schedulePoll();
  }, idle ? 30_000 : status === "offline" ? 10_000 : 3_000);
}

/** Start syncing. Call once, after the store has been rehydrated from this browser. */
export function startSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  try {
    cursor = Number(localStorage.getItem(CURSOR) ?? 0) || 0;
  } catch {}
  snapshot = pick(useHayya.getState() as unknown as Record<string, unknown>);
  useHayya.subscribe((s) => {
    const next = pick(s as unknown as Record<string, unknown>);
    if (quiet) {
      snapshot = next;
      return;
    }
    const changes = dedupe(diff(snapshot, next));
    snapshot = next;
    if (changes.length) enqueue(changes);
  });
  const wake = () => {
    lastActive = Date.now();
  };
  ["pointerdown", "keydown", "scroll"].forEach((e) => window.addEventListener(e, wake, { passive: true }));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      wake();
      void pull().then(schedulePoll);
    }
  });
  window.addEventListener("online", () => {
    void push();
    void pull();
  });
  void pull(true).then(() => {
    schedulePoll();
    void push();
  });
}

/** "Reset demo data": put this device back to the starting data, then load what everyone has shared. */
export async function resetAndResync() {
  writeOutbox([]);
  cursor = 0;
  saveCursor();
  withoutPush(() => useHayya.getState().resetDemo());
  await pull(true);
}
