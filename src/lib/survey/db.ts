import "server-only";
import { neon } from "@neondatabase/serverless";

// Tour survey answers, kept in their own table. Nothing in the app reads this table: the team reads it
// through GET /api/survey with SURVEY_ADMIN_KEY, or directly in the database console.

const url = process.env.DATABASE_URL;
const sql = url ? neon(url) : null;

export const surveyDbConfigured = () => !!sql;

export interface SurveyRow {
  id: string;
  role: string;
  faces: (number | null)[];
  sliders: (number | null)[];
  text: string;
  lang: string;
  created_at: string;
}

let ready: Promise<void> | null = null;
function init() {
  if (!sql) throw new Error("DATABASE_URL is not set");
  ready ??= (async () => {
    await sql.query(
      `create table if not exists hayya_survey (
        id text primary key,
        role text not null,
        faces jsonb not null,
        sliders jsonb not null,
        text text not null default '',
        lang text not null default 'en',
        created_at timestamptz not null default now()
      )`,
    );
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

/** Saves one response. Sending the same id twice (a retry) keeps the first copy. */
export async function saveSurvey(r: Omit<SurveyRow, "created_at">) {
  await init();
  await sql!.query(
    `insert into hayya_survey (id, role, faces, sliders, text, lang) values ($1, $2, $3, $4, $5, $6) on conflict (id) do nothing`,
    [r.id, r.role, JSON.stringify(r.faces), JSON.stringify(r.sliders), r.text, r.lang],
  );
}

export async function allSurveys(): Promise<SurveyRow[]> {
  await init();
  const rows = (await sql!.query(
    `select id, role, faces, sliders, text, lang, created_at from hayya_survey order by created_at desc limit 10000`,
  )) as SurveyRow[];
  return rows.map((r) => ({ ...r, created_at: new Date(r.created_at).toISOString() }));
}
