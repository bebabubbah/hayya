// Record and account ids. Ids are made on the device that creates the record and then shared through
// /api/sync, so they must be unique across every device, not only within one page load.

function randomPart(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID().replace(/-/g, "").slice(0, 16);
  if (c?.getRandomValues) return Array.from(c.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  return Math.random().toString(16).slice(2, 10) + Math.random().toString(16).slice(2, 10);
}

/** A new id such as `cm-mfx2k1-9f3c0a7b12de4f60`: time first (so ids sort roughly by age), then 64 random bits. */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${randomPart()}`;
}

/** A permanent person id: `u-` and a full UUID. Made once, when the account is created, and never changed. */
export function newUserId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return `u-${c.randomUUID()}`;
  const h = randomPart() + randomPart();
  return `u-${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const USER_ID = /^u-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Ids of people who made their own account (the demo personas use readable ids like `u-layla`). */
export const isAccountId = (id: string) => USER_ID.test(id);
