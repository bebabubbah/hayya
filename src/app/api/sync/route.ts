import { NextResponse } from "next/server";
import { dbConfigured, head, since, write } from "@/lib/sync/db";
import { dedupe, invalid, LIMITS, type Change } from "@/lib/sync/records";
import { autoCheck, hasPersonalInfo } from "@/lib/moderation";
import { isValidProfile } from "@/lib/account";
import { isValidDm, isValidFollow, isValidThread } from "@/lib/social";
import { isValidRequest } from "@/lib/organisers";

// Shared demo world. GET ?head=1 → { head }; GET ?since=N → { rows, head, more }; POST { changes } → { head }.
// There are no real accounts in the prototype, so anyone with the link can write; the server limits size and
// refuses abusive text and personal contact details in messages.

const noStore = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ error: "Shared data is not configured" }, { status: 503, headers: noStore });
  const q = new URL(req.url).searchParams;
  try {
    if (q.has("head")) {
      // Cached at the edge for a moment so many open tabs cost the database one query every couple of seconds.
      return NextResponse.json(
        { head: await head() },
        { headers: { "Cache-Control": "public, max-age=0, must-revalidate", "CDN-Cache-Control": "max-age=2, stale-while-revalidate=4" } },
      );
    }
    const after = Math.max(0, Number(q.get("since") ?? 0) || 0);
    return NextResponse.json(await since(after), { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Shared data is unavailable" }, { status: 503, headers: noStore });
  }
}

// Very small per-instance rate limit: enough to stop a runaway script, generous for people using the app.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 120;
}

const BAD_TEXT = new Set(["language", "harassment", "hate"]);
const MESSAGE_COLLS = new Set(["chat", "announcements", "feedback", "dms", "profiles", "organiserRequests"]);

/** Shape checks for the people collections: a record that is not well formed is refused. */
const SHAPE: Partial<Record<string, (d: unknown) => boolean>> = { profiles: isValidProfile, follows: isValidFollow, dmThreads: isValidThread, dms: isValidDm, organiserRequests: isValidRequest };

/** Text people wrote in this record, for the automatic checks. */
function textOf(c: Change): string {
  const d = c.data as Record<string, unknown>;
  const pick = (k: string) => (typeof d[k] === "string" ? (d[k] as string) : "");
  return [pick("text"), pick("title"), pick("summary"), pick("description"), pick("message"), pick("name"), pick("reason"), pick("about"), pick("note")].join("\n");
}

function refuse(c: Change): string | null {
  const why = invalid(c);
  if (why) return why;
  if (c.deleted) return null;
  const shape = SHAPE[c.coll];
  if (shape && !shape(c.data)) return "malformed record";
  const text = textOf(c);
  if (!text.trim()) return null;
  if (autoCheck({ title: "", description: text, hasPhoto: false, hasAudio: false }).some((f) => BAD_TEXT.has(f))) return "text breaks the guidelines";
  if (MESSAGE_COLLS.has(c.coll) && hasPersonalInfo(text)) return "personal contact details";
  return null;
}

export async function POST(req: Request) {
  if (!dbConfigured()) return NextResponse.json({ error: "Shared data is not configured" }, { status: 503, headers: noStore });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return NextResponse.json({ error: "Too many changes, slow down" }, { status: 429, headers: noStore });
  let body: { changes?: Change[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400, headers: noStore });
  }
  const list = Array.isArray(body.changes) ? body.changes : [];
  if (!list.length || list.length > LIMITS.batch) return NextResponse.json({ error: `Send 1 to ${LIMITS.batch} changes` }, { status: 400, headers: noStore });
  const accepted: Change[] = [];
  const rejected: { coll: string; id: string; reason: string }[] = [];
  for (const c of list) {
    const reason = refuse(c);
    if (reason) rejected.push({ coll: String(c?.coll), id: String(c?.id), reason });
    else accepted.push({ coll: c.coll, id: c.id, data: c.deleted ? null : c.data, deleted: !!c.deleted });
  }
  try {
    const h = accepted.length ? await write(dedupe(accepted)) : await head();
    return NextResponse.json({ head: h, accepted: accepted.length, rejected }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Shared data is unavailable" }, { status: 503, headers: noStore });
  }
}
