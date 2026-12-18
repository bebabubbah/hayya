import "server-only";
import { neon } from "@neondatabase/serverless";

// The platform database: accounts, businesses, products, files, enquiries and sightings.
// Production uses the free Neon Postgres attached to the Vercel project (DATABASE_URL), over Neon's HTTP driver.
// Any other Postgres URL (a local database while developing and testing) goes through `pg`.
// The older shared demo world (hayya_records, /api/sync) lives in the same database and is untouched.

type Row = Record<string, unknown>;
type Runner = (text: string, params?: unknown[]) => Promise<Row[]>;

const url = process.env.DATABASE_URL;

export const dbReady = () => !!url;

let runner: Promise<Runner> | null = null;
function getRunner(): Promise<Runner> {
  if (!url) throw new DbUnavailable();
  runner ??= (async () => {
    if (/neon\.tech|neon\.build/.test(url)) {
      const sql = neon(url);
      return (text, params = []) => sql.query(text, params) as Promise<Row[]>;
    }
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    return async (text, params = []) => (await pool.query(text, params)).rows as Row[];
  })();
  return runner;
}

export class DbUnavailable extends Error {
  constructor() {
    super("The database is not configured");
  }
}

const SCHEMA = [
  `create table if not exists hayya_accounts (
    id text primary key,
    email text not null unique,
    pass_hash text not null,
    kind text not null,
    name text not null,
    emirate text,
    area text,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists hayya_businesses (
    id text primary key,
    owner_id text not null unique references hayya_accounts(id) on delete cascade,
    status text not null default 'draft',
    profile jsonb not null default '{}'::jsonb,
    verification jsonb not null default '{}'::jsonb,
    history jsonb not null default '[]'::jsonb,
    submitted_at timestamptz,
    approved_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists hayya_products (
    id text primary key,
    business_id text not null references hayya_businesses(id) on delete cascade,
    data jsonb not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create index if not exists hayya_products_business on hayya_products (business_id)`,
  `create table if not exists hayya_files (
    id text primary key,
    owner_id text not null references hayya_accounts(id) on delete cascade,
    purpose text not null,
    private boolean not null,
    mime text not null,
    size integer not null,
    b64 text not null,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists hayya_files_owner on hayya_files (owner_id)`,
  `create table if not exists hayya_enquiries (
    id text primary key,
    business_id text not null references hayya_businesses(id) on delete cascade,
    from_id text not null references hayya_accounts(id) on delete cascade,
    from_name text not null,
    kind text not null,
    product_id text,
    message text not null,
    status text not null default 'New',
    created_at timestamptz not null default now()
  )`,
  `create index if not exists hayya_enquiries_business on hayya_enquiries (business_id)`,
  `create table if not exists hayya_inbox (
    id text primary key,
    account_id text not null references hayya_accounts(id) on delete cascade,
    title text not null,
    body text not null default '',
    href text not null default '',
    read boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists hayya_inbox_account on hayya_inbox (account_id)`,
  `create table if not exists hayya_sightings (
    id text primary key,
    owner_id text not null references hayya_accounts(id) on delete cascade,
    status text not null default 'Pending review',
    title text not null,
    category text not null,
    description text not null,
    image text not null,
    lat double precision not null,
    lon double precision not null,
    public_lat double precision not null,
    public_lon double precision not null,
    precision text not null,
    emirate text not null,
    area text not null,
    flags jsonb not null default '[]'::jsonb,
    review_note text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create index if not exists hayya_sightings_status on hayya_sightings (status)`,
  `create table if not exists hayya_sighting_confirms (
    sighting_id text not null references hayya_sightings(id) on delete cascade,
    account_id text not null references hayya_accounts(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (sighting_id, account_id)
  )`,
  // ── Roles, moderation and notifications (19 Dec 2026). Additive only: nothing existing is changed or dropped. ──
  `alter table hayya_inbox add column if not exists category text`,
  `alter table hayya_inbox add column if not exists role text`,
  `alter table hayya_files add column if not exists name text`,
  `alter table hayya_accounts add column if not exists ui_prefs jsonb not null default '{}'::jsonb`,
  `create table if not exists hayya_notification_prefs (
    account_id text not null references hayya_accounts(id) on delete cascade,
    role text not null,
    prefs jsonb not null default '{}'::jsonb,
    updated_at timestamptz not null default now(),
    primary key (account_id, role)
  )`,
  `create table if not exists hayya_organiser_apps (
    id text primary key,
    account_id text not null unique references hayya_accounts(id) on delete cascade,
    status text not null default 'draft',
    data jsonb not null default '{}'::jsonb,
    history jsonb not null default '[]'::jsonb,
    review_note text,
    submitted_at timestamptz,
    decided_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists hayya_ideas (
    id text primary key,
    author_id text not null references hayya_accounts(id) on delete cascade,
    status text not null default 'pending',
    title text not null,
    description text not null,
    emirate text not null,
    area text not null default '',
    category text not null,
    details text not null default '',
    review_note text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create index if not exists hayya_ideas_status on hayya_ideas (status)`,
  `create table if not exists hayya_idea_marks (
    idea_id text not null references hayya_ideas(id) on delete cascade,
    organiser_id text not null references hayya_accounts(id) on delete cascade,
    saved boolean not null default false,
    considering boolean not null default false,
    updated_at timestamptz not null default now(),
    primary key (idea_id, organiser_id)
  )`,
  `create table if not exists hayya_follows (
    follower_id text not null references hayya_accounts(id) on delete cascade,
    target_id text not null references hayya_accounts(id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (follower_id, target_id)
  )`,
  `create table if not exists hayya_conversations (
    id text primary key,
    kind text not null,
    title text not null default '',
    status text not null default 'active',
    status_reason text,
    created_by text references hayya_accounts(id) on delete set null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists hayya_conv_members (
    conv_id text not null references hayya_conversations(id) on delete cascade,
    account_id text not null references hayya_accounts(id) on delete cascade,
    member_role text not null default 'member',
    joined_at timestamptz not null default now(),
    removed_at timestamptz,
    last_read_at timestamptz,
    blocked boolean not null default false,
    primary key (conv_id, account_id)
  )`,
  `create index if not exists hayya_conv_members_account on hayya_conv_members (account_id)`,
  `create table if not exists hayya_messages (
    id text primary key,
    conv_id text not null references hayya_conversations(id) on delete cascade,
    sender_id text references hayya_accounts(id) on delete set null,
    sender_name text not null,
    body text not null,
    official boolean not null default false,
    removed_at timestamptz,
    removed_reason text,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists hayya_messages_conv on hayya_messages (conv_id, created_at)`,
  `create table if not exists hayya_reports (
    id text primary key,
    reporter_id text references hayya_accounts(id) on delete set null,
    target_type text not null,
    target_id text not null,
    conv_id text,
    reason text not null,
    status text not null default 'open',
    resolution text,
    resolved_by text,
    created_at timestamptz not null default now(),
    resolved_at timestamptz
  )`,
  `create index if not exists hayya_reports_status on hayya_reports (status)`,
  `create table if not exists hayya_quests (
    id text primary key,
    status text not null default 'draft',
    data jsonb not null,
    created_by text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists hayya_audit (
    id text primary key,
    actor_id text,
    actor_name text not null,
    action text not null,
    target_type text not null,
    target_id text not null,
    reason text,
    details jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists hayya_audit_created on hayya_audit (created_at desc)`,
  `create table if not exists hayya_moderation_history (
    id text primary key,
    target_type text not null,
    target_id text not null,
    status text not null,
    note text,
    actor_name text not null,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists hayya_moderation_history_target on hayya_moderation_history (target_type, target_id)`,
];

let ready: Promise<void> | null = null;
function init(run: Runner) {
  ready ??= (async () => {
    for (const s of SCHEMA) await run(s);
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

/** Run a statement without creating the platform tables (used by the older shared-records sync). */
export async function raw<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await (await getRunner())(text, params)) as T[];
}

/** Run one parameterised statement ($1, $2…). The schema is created on first use. */
export async function q<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  const run = await getRunner();
  await init(run);
  return (await run(text, params)) as T[];
}

export async function one<T = Row>(text: string, params: unknown[] = []): Promise<T | null> {
  return (await q<T>(text, params))[0] ?? null;
}
