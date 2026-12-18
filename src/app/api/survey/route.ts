import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { allSurveys, saveSurvey, surveyDbConfigured } from "@/lib/survey/db";
import { saveToSheet, sheetConfigured } from "@/lib/survey/sheet";

// Tour survey answers.
// POST { id, role, faces, sliders, text, lang } → saves one response to the team's Google Sheet (src/lib/survey/sheet.ts)
// and/or the database. Anyone using the app can send one; nobody can read answers through the app.
// GET with the team's key (?key=… or header x-survey-key) → every response as CSV (add &format=json for JSON).
// Without SURVEY_ADMIN_KEY set on the server, GET answers 404, so the answers can't be read at all from the web.

const noStore = { "Cache-Control": "no-store" };

const face = z.number().int().min(1).max(5).nullable();
const slider = z.number().int().min(0).max(10).nullable();
const Body = z.object({
  id: z.string().regex(/^[\w-]{4,64}$/),
  role: z.enum(["member", "organiser", "business", "admin"]),
  faces: z.array(face).length(3),
  sliders: z.array(slider).length(2),
  text: z.string().max(2000),
  lang: z.enum(["en", "ar"]),
});

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 20;
}

export async function POST(req: Request) {
  if (!surveyDbConfigured() && !sheetConfigured()) return NextResponse.json({ error: "Survey storage is not configured" }, { status: 503, headers: noStore });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return NextResponse.json({ error: "Too many responses, slow down" }, { status: 429, headers: noStore });
  let parsed;
  try {
    parsed = Body.safeParse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400, headers: noStore });
  }
  if (!parsed.success) return NextResponse.json({ error: "Malformed response" }, { status: 400, headers: noStore });
  const row = { ...parsed.data, text: parsed.data.text.trim() };
  try {
    // The Google Sheet and/or the database, whichever is set up. Both are safe to retry: a repeated id is skipped.
    await Promise.all([sheetConfigured() ? saveToSheet(row) : null, surveyDbConfigured() ? saveSurvey(row) : null]);
    return NextResponse.json({ ok: true }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Survey storage is unavailable" }, { status: 503, headers: noStore });
  }
}

function keyMatches(given: string | null) {
  const want = process.env.SURVEY_ADMIN_KEY;
  if (!want || want.length < 12 || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Quote everything; a leading = + - @ is prefixed so spreadsheets don't run it as a formula.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (!keyMatches(req.headers.get("x-survey-key") ?? q.get("key"))) return new NextResponse("Not found", { status: 404, headers: noStore });
  if (!surveyDbConfigured()) return NextResponse.json({ error: "Survey storage is not configured" }, { status: 503, headers: noStore });
  let rows;
  try {
    rows = await allSurveys();
  } catch {
    return NextResponse.json({ error: "Survey storage is unavailable" }, { status: 503, headers: noStore });
  }
  if (q.get("format") === "json") return NextResponse.json({ count: rows.length, responses: rows }, { headers: noStore });
  const header = ["submitted_at", "login", "lang", "q1_face", "q2_face", "q3_face", "q4_slider", "q5_slider", "q6_text", "id"];
  const lines = rows.map((r) => [r.created_at, r.role, r.lang, ...r.faces, ...r.sliders, r.text, r.id].map(csvCell).join(","));
  // The BOM lets Excel open Arabic answers correctly.
  return new NextResponse("﻿" + [header.join(","), ...lines].join("\r\n"), {
    headers: { ...noStore, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="hayya-survey-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
