import "server-only";
import { neon } from "@neondatabase/serverless";
import type { Change } from "./records";

// The shared demo world: one row per record. `seq` increases on every write so clients can ask "what changed since N".
const url = process.env.DATABASE_URL;
const sql = url ? neon(url) : null;

export const dbConfigured = () => !!sql;

let ready: Promise<void> | null = null;
function init() {
  if (!sql) throw new Error("DATABASE_URL is not set");
  ready ??= (async () => {
    await sql.query(`create sequence if not exists hayya_seq`);
    await sql.query(
      `create table if not exists hayya_records (
        coll text not null,
        id text not null,
        data jsonb,
        deleted boolean not null default false,
        seq bigint not null,
        updated_at timestamptz not null default now(),
        primary key (coll, id)
      )`,
    );
    await sql.query(`create index if not exists hayya_records_seq on hayya_records (seq)`);
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export interface Row extends Change {
  seq: number;
}

/** Latest sequence number (0 when empty). */
export async function head(): Promise<number> {
  await init();
  const rows = (await sql!.query(`select coalesce(max(seq), 0)::bigint as seq from hayya_records`)) as { seq: string }[];
  return Number(rows[0]?.seq ?? 0);
}

/**
 * Records written after `since`, oldest first. Rows written in the last few seconds are always included as well,
 * so a write that committed slightly out of order is never skipped.
 */
export async function since(after: number, limit = 500): Promise<{ rows: Row[]; head: number; more: boolean }> {
  await init();
  const rows = (await sql!.query(
    `select coll, id, data, deleted, seq::bigint as seq from hayya_records
     where seq > $1 or updated_at > now() - interval '5 seconds'
     order by seq asc limit $2`,
    [after, limit + 1],
  )) as { coll: string; id: string; data: unknown; deleted: boolean; seq: string }[];
  const more = rows.length > limit;
  const list = rows.slice(0, limit).map((r) => ({ coll: r.coll as Row["coll"], id: r.id, data: r.data, deleted: r.deleted, seq: Number(r.seq) }));
  const h = list.length ? Math.max(after, ...list.map((r) => r.seq)) : after;
  return { rows: list, head: h, more };
}

/** Write a batch of changes (already validated and de-duplicated). Returns the new head. */
export async function write(changes: Change[]): Promise<number> {
  await init();
  if (!changes.length) return head();
  const payload = JSON.stringify(changes.map((c) => ({ coll: c.coll, id: c.id, data: c.deleted ? null : c.data, deleted: c.deleted })));
  const rows = (await sql!.query(
    `insert into hayya_records (coll, id, data, deleted, seq, updated_at)
     select r.coll, r.id, r.data, coalesce(r.deleted, false), nextval('hayya_seq'), now()
     from jsonb_to_recordset($1::jsonb) as r(coll text, id text, data jsonb, deleted boolean)
     on conflict (coll, id) do update
       set data = excluded.data, deleted = excluded.deleted, seq = excluded.seq, updated_at = excluded.updated_at
     returning seq::bigint as seq`,
    [payload],
  )) as { seq: string }[];
  return rows.reduce((m, r) => Math.max(m, Number(r.seq)), 0);
}
