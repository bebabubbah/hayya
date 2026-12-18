import "server-only";
import type { Role } from "@/lib/types";
import { FACE_LABELS, ROLE_TABS, SURVEYS } from "./questions";

// Tour survey answers can go to a Google Sheet. Set SURVEY_SHEET_URL on the server (Vercel environment
// variables, or .env.local) to the Apps Script "Web app" URL. Keep it out of the code: the repository is public
// and anyone with the URL can add rows. Reading the answers needs access to the sheet itself.
export const SURVEY_SHEET_URL = process.env.SURVEY_SHEET_URL || "";

export const sheetConfigured = () => SURVEY_SHEET_URL.startsWith("https://script.google.com/");

export interface SheetRow {
  id: string;
  role: Role;
  faces: (number | null)[];
  sliders: (number | null)[];
  text: string;
  lang: string;
}

const face = (v: number | null) => (v === null ? "—" : `${FACE_LABELS[v].emoji} ${FACE_LABELS[v].label} (${v})`);
const slider = (v: number | null) => (v === null ? "—" : `${v} / 10`);

/**
 * What the sheet receives: the tab for this login, that login's questions as column headers, and the answers
 * written out in words. The Apps Script (scripts/survey-google-sheet.gs) just adds the row.
 */
export function sheetPayload(r: SheetRow) {
  const q = SURVEYS[r.role];
  return {
    id: r.id,
    tab: ROLE_TABS[r.role],
    headers: [
      "Submitted",
      "Language",
      `Q1 😄–😠 ${q.faces[0]}`,
      `Q2 😄–😠 ${q.faces[1]}`,
      `Q3 😄–😠 ${q.faces[2]}`,
      `Q4 (0 = ${q.sliders[0].low}, 10 = ${q.sliders[0].high}) ${q.sliders[0].q}`,
      `Q5 (0 = ${q.sliders[1].low}, 10 = ${q.sliders[1].high}) ${q.sliders[1].q}`,
      `Q6 ${q.text.q}`,
      "Response id",
    ],
    values: [r.lang === "ar" ? "Arabic" : "English", face(r.faces[0]), face(r.faces[1]), face(r.faces[2]), slider(r.sliders[0]), slider(r.sliders[1]), r.text || "—", r.id],
  };
}

/** Adds one response as a row. Throws if Google doesn't accept it, so the app retries later. */
export async function saveToSheet(r: SheetRow) {
  const res = await fetch(SURVEY_SHEET_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(sheetPayload(r)),
    redirect: "follow",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Sheet answered ${res.status}`);
  const out = (await res.json().catch(() => null)) as { ok?: boolean } | null;
  if (!out?.ok) throw new Error("Sheet did not save the row");
}
