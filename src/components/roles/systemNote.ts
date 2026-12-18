import { tx } from "@/lib/i18n";

// Moderation notes are stored in English with the moderator's reason; shown in the reader's language.
const PATTERNS: [RegExp, string][] = [
  [/^A moderator removed a message from ([^]+)\. Reason: ([^]+)$/, "A moderator removed a message from {v0}. Reason: {v1}"],
  [/^A moderator removed ([^]+) from this conversation\. Reason: ([^]+)$/, "A moderator removed {v0} from this conversation. Reason: {v1}"],
  [/^A moderator added ([^]+)\. Reason: ([^]+)$/, "A moderator added {v0}. Reason: {v1}"],
  [/^A moderator paused this conversation\. Reason: ([^]+)$/, "A moderator paused this conversation. Reason: {v0}"],
  [/^A moderator closed this conversation\. Reason: ([^]+)$/, "A moderator closed this conversation. Reason: {v0}"],
];

export function noteText(body: string) {
  for (const [re, key] of PATTERNS) {
    const m = body.match(re);
    if (m) return tx(key, Object.fromEntries(m.slice(1).map((v, i) => [`v${i}`, v])));
  }
  return tx(body);
}
