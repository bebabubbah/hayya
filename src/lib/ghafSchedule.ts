// Daily schedule for the Ghaf tree.
//
// Everyone sees the same leaf and the same visitor on the same calendar day in Asia/Dubai.
// Selection is deterministic: day index since the epoch → position in a fixed shuffled order.
// No randomness at runtime, no server needed.

import { ghafStories, type GhafStory } from "@/data/ghaf";
import { animals, type Animal } from "@/data/wildlife";

export const GHAF_EPOCH = "2026-12-01";
const DAY = 86_400_000;

const dubaiFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" });

/** "YYYY-MM-DD" for the given instant in Asia/Dubai. */
export const dubaiDayKey = (d: Date) => dubaiFmt.format(d);

export const isDayKey = (s: string | null | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

const keyToUTC = (key: string) => Date.parse(`${key}T00:00:00Z`);

/** Whole days between the epoch and the day key (can be negative). */
export const dayIndex = (key: string) => Math.round((keyToUTC(key) - keyToUTC(GHAF_EPOCH)) / DAY);

export const addDays = (key: string, n: number) => new Date(keyToUTC(key) + n * DAY).toISOString().slice(0, 10);

/** Small seeded PRNG (mulberry32) so the order is fixed for every user and every build. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const rnd = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// The national tree was named in 2008; the visitor order uses a different seed.
const STORY_ORDER = shuffled(ghafStories, 2008);
const VISITOR_ORDER = shuffled(animals, 1971);

const mod = (n: number, m: number) => ((n % m) + m) % m;

export const storyForDay = (key: string): GhafStory => STORY_ORDER[mod(dayIndex(key), STORY_ORDER.length)];
export const visitorForDay = (key: string): Animal => VISITOR_ORDER[mod(dayIndex(key), VISITOR_ORDER.length)];

/**
 * Leaves that have already fallen up to and including `today`, newest first, without repeats.
 * Before the epoch nothing has fallen except today's leaf.
 */
export function fallenLeaves(today: string): { day: string; story: GhafStory }[] {
  const idx = dayIndex(today);
  const out: { day: string; story: GhafStory }[] = [];
  const seen = new Set<string>();
  for (let i = idx; i >= Math.max(0, idx - STORY_ORDER.length + 1); i--) {
    const day = addDays(GHAF_EPOCH, i);
    const story = storyForDay(day);
    if (seen.has(story.id)) continue;
    seen.add(story.id);
    out.push({ day, story });
  }
  if (!out.length) out.push({ day: today, story: storyForDay(today) });
  return out;
}

export const totalLeaves = STORY_ORDER.length;
