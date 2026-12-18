// Record-level sync between this browser's store and the shared demo database.
// Pure functions only (no browser or server APIs) so they can be unit-tested.

/** Collections shared between everyone using the demo. "list" = array of records with an id; "map" = object keyed by id. */
export const SYNCED = {
  events: "list",
  plans: "map",
  draftMeta: "map",
  registrations: "list",
  announcements: "list",
  chat: "list",
  chatReports: "list",
  collaborations: "list",
  commitments: "list",
  budgetItems: "list",
  supportRequests: "list",
  feedback: "list",
  notifications: "list",
  profiles: "list",
  follows: "list",
  dmThreads: "list",
  dms: "list",
  dmReports: "list",
  organiserRequests: "list",
} as const;

export type Coll = keyof typeof SYNCED;
export const COLLS = Object.keys(SYNCED) as Coll[];
export const isColl = (c: string): c is Coll => Object.prototype.hasOwnProperty.call(SYNCED, c);

/** One change to one record. `data` is null when the record was deleted. */
export interface Change {
  coll: Coll;
  id: string;
  data: unknown;
  deleted: boolean;
}

type Rec = { id: string };
type Snapshot = Partial<Record<Coll, unknown>>;

function entries(kind: "list" | "map", value: unknown): Map<string, unknown> {
  const out = new Map<string, unknown>();
  if (kind === "list") {
    for (const r of (value as Rec[] | undefined) ?? []) if (r && typeof r.id === "string") out.set(r.id, r);
  } else {
    for (const [k, v] of Object.entries((value as Record<string, unknown> | undefined) ?? {})) out.set(k, v);
  }
  return out;
}

/**
 * What changed between two snapshots. Records are compared by reference (the store never mutates in place),
 * so only records an action actually touched are sent.
 */
export function diff(prev: Snapshot, next: Snapshot): Change[] {
  const out: Change[] = [];
  for (const coll of COLLS) {
    if (prev[coll] === next[coll]) continue;
    const kind = SYNCED[coll];
    const a = entries(kind, prev[coll]);
    const b = entries(kind, next[coll]);
    for (const [id, rec] of b) if (a.get(id) !== rec) out.push({ coll, id, data: rec, deleted: false });
    for (const id of a.keys()) if (!b.has(id)) out.push({ coll, id, data: null, deleted: true });
  }
  return out;
}

/** Keep only the last change per record (a batch can't touch the same row twice). */
export function dedupe(changes: Change[]): Change[] {
  const m = new Map<string, Change>();
  for (const c of changes) {
    const k = `${c.coll}\u0000${c.id}`;
    m.delete(k);
    m.set(k, c);
  }
  return [...m.values()];
}

const time = (r: unknown) => {
  const t = (r as { at?: string } | null)?.at;
  return typeof t === "string" ? t : "";
};
/** Display order the app expects for collections that grow over time. */
const ORDER: Partial<Record<Coll, "asc" | "desc">> = { chat: "asc", dms: "asc", notifications: "desc", announcements: "desc" };

/**
 * Apply records from the server to a snapshot. Returns only the collections that changed, or null if nothing did.
 * `skip` holds "coll\0id" keys with local changes not yet sent: those keep the local version.
 */
export function apply(state: Snapshot, incoming: Change[], skip: Set<string> = new Set()): Snapshot | null {
  const patch: Snapshot = {};
  const by = new Map<Coll, Change[]>();
  for (const c of incoming) if (isColl(c.coll) && !skip.has(`${c.coll}\u0000${c.id}`)) (by.get(c.coll) ?? by.set(c.coll, []).get(c.coll)!).push(c);
  for (const [coll, list] of by) {
    const kind = SYNCED[coll];
    let changed = false;
    if (kind === "map") {
      const cur = { ...((state[coll] as Record<string, unknown> | undefined) ?? {}) };
      for (const c of list) {
        if (c.deleted) {
          if (c.id in cur) {
            delete cur[c.id];
            changed = true;
          }
        } else if (JSON.stringify(cur[c.id]) !== JSON.stringify(c.data)) {
          cur[c.id] = c.data;
          changed = true;
        }
      }
      if (changed) patch[coll] = cur;
    } else {
      const cur = [...((state[coll] as Rec[] | undefined) ?? [])];
      const index = new Map(cur.map((r, i) => [r.id, i]));
      const removed = new Set<string>();
      const added: Rec[] = [];
      for (const c of list) {
        const i = index.get(c.id);
        if (c.deleted) {
          if (i !== undefined) {
            removed.add(c.id);
            changed = true;
          }
          continue;
        }
        const rec = c.data as Rec;
        if (!rec || rec.id !== c.id) continue;
        if (i === undefined) {
          added.push(rec);
          index.set(c.id, -1);
          changed = true;
        } else if (i >= 0 && JSON.stringify(cur[i]) !== JSON.stringify(rec)) {
          cur[i] = rec;
          changed = true;
        }
      }
      if (!changed) continue;
      let next = [...added.reverse(), ...cur].filter((r) => !removed.has(r.id));
      const order = ORDER[coll];
      if (order) next = next.sort((x, y) => (order === "asc" ? time(x).localeCompare(time(y)) : time(y).localeCompare(time(x))));
      patch[coll] = next;
    }
  }
  return Object.keys(patch).length ? patch : null;
}

/** Limits the server enforces on each record. */
export const LIMITS = { batch: 50, recordBytes: 40_000, dataUrlChars: 2_000 };

/** Why a record would be refused, or null if it's acceptable. Text checks run on the server too. */
export function invalid(c: Change): string | null {
  if (!isColl(c.coll)) return "unknown collection";
  if (typeof c.id !== "string" || !c.id || c.id.length > 120) return "bad id";
  if (c.deleted) return null;
  if (!c.data || typeof c.data !== "object") return "bad record";
  if (SYNCED[c.coll] === "list" && (c.data as Rec).id !== c.id) return "id mismatch";
  const json = JSON.stringify(c.data);
  if (json.length > LIMITS.recordBytes) return "too large";
  if (new RegExp(`data:[^"]{${LIMITS.dataUrlChars},}`).test(json)) return "embedded file";
  return null;
}
