import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

// Tables for the admin CRM are created on first use, since migrations are not
// run on deploy. Every statement is idempotent.
const STATEMENTS = [
  sql`CREATE TABLE IF NOT EXISTS studios (
    id serial PRIMARY KEY,
    name text NOT NULL,
    location text NOT NULL DEFAULT '',
    language text NOT NULL DEFAULT 'en',
    priority integer NOT NULL DEFAULT 2,
    services text NOT NULL DEFAULT '',
    what_they_do text NOT NULL DEFAULT '',
    offer_note text NOT NULL DEFAULT '',
    contact text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'pending',
    notes text NOT NULL DEFAULT '',
    last_contact_at timestamp,
    created_at timestamp NOT NULL DEFAULT now(),
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
  sql`ALTER TABLE studios ADD COLUMN IF NOT EXISTS interest text NOT NULL DEFAULT ''`,
  sql`ALTER TABLE studios ADD COLUMN IF NOT EXISTS interest_summary text NOT NULL DEFAULT ''`,
  sql`ALTER TABLE studios ADD COLUMN IF NOT EXISTS interest_checked_at timestamp`,
  sql`CREATE TABLE IF NOT EXISTS studio_messages (
    id text PRIMARY KEY,
    studio_id integer NOT NULL,
    direction text NOT NULL,
    sent_at timestamp NOT NULL,
    subject text NOT NULL DEFAULT '',
    snippet text NOT NULL DEFAULT '',
    thread_id text NOT NULL DEFAULT '',
    counterpart text NOT NULL DEFAULT ''
  )`,
  sql`CREATE INDEX IF NOT EXISTS studio_messages_studio_idx ON studio_messages (studio_id, sent_at)`,
  sql`ALTER TABLE studios ADD COLUMN IF NOT EXISTS proposed_meeting text NOT NULL DEFAULT ''`,
  sql`CREATE TABLE IF NOT EXISTS meetings (
    id serial PRIMARY KEY,
    studio_id integer,
    title text NOT NULL,
    starts_at timestamp NOT NULL,
    duration_min integer NOT NULL DEFAULT 30,
    link text NOT NULL DEFAULT '',
    notes text NOT NULL DEFAULT '',
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  sql`ALTER TABLE studios ADD COLUMN IF NOT EXISTS next_follow_up timestamp`,
  sql`ALTER TABLE studios ADD COLUMN IF NOT EXISTS segment text NOT NULL DEFAULT 'studio'`,
  sql`ALTER TABLE studios ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT ''`,
  sql`ALTER TABLE studios ADD COLUMN IF NOT EXISTS instagram text NOT NULL DEFAULT ''`,
  sql`ALTER TABLE meetings ADD COLUMN IF NOT EXISTS google_event_id text NOT NULL DEFAULT ''`,
  sql`CREATE TABLE IF NOT EXISTS tracked_links (
    code text PRIMARY KEY,
    studio_id integer NOT NULL,
    url text NOT NULL,
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  sql`CREATE TABLE IF NOT EXISTS link_clicks (
    id serial PRIMARY KEY,
    code text NOT NULL,
    studio_id integer NOT NULL,
    url text NOT NULL,
    clicked_at timestamp NOT NULL DEFAULT now(),
    user_agent text NOT NULL DEFAULT '',
    suspect boolean NOT NULL DEFAULT false
  )`,
  sql`CREATE TABLE IF NOT EXISTS clients (
    id serial PRIMARY KEY,
    name text NOT NULL,
    studio_id integer,
    contact text NOT NULL DEFAULT '',
    hourly_rate integer NOT NULL DEFAULT 25,
    notes text NOT NULL DEFAULT '',
    active boolean NOT NULL DEFAULT true,
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  sql`CREATE TABLE IF NOT EXISTS client_jobs (
    id serial PRIMARY KEY,
    client_id integer NOT NULL,
    title text NOT NULL,
    status text NOT NULL DEFAULT 'in_progress',
    hours real NOT NULL DEFAULT 0,
    rate integer NOT NULL DEFAULT 25,
    due_date timestamp,
    delivered_at timestamp,
    invoiced_at timestamp,
    paid_at timestamp,
    notes text NOT NULL DEFAULT '',
    created_at timestamp NOT NULL DEFAULT now()
  )`,
  sql`CREATE TABLE IF NOT EXISTS admin_kv (
    key text PRIMARY KEY,
    value jsonb NOT NULL,
    updated_at timestamp NOT NULL DEFAULT now()
  )`,
];

let ready: Promise<void> | null = null;

export function ensureCrmTables() {
  ready ??= (async () => {
    for (const stmt of STATEMENTS) await db.execute(stmt);
  })().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}
