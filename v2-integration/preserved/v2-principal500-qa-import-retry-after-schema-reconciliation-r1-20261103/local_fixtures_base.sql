-- Local-only fixture schema and canonical batch data.
-- Target: scratch PostgreSQL on 127.0.0.1:55432. NEVER QA/Production.

drop table if exists public.messages;
drop table if exists public.profiles;
drop table if exists public.opin_posts;
drop table if exists public.opin_comments;
drop table if exists public.import_ledger;

create table public.messages (
  id uuid primary key,
  room_id text not null,
  author_id uuid,
  content text not null,
  message_type text not null default 'text',
  client_id text,
  media_path text,
  media_bucket text,
  media_mime text,
  media_size bigint,
  created_at timestamptz not null,
  edited_at timestamptz,
  deleted_at timestamptz,
  historical_author jsonb,
  legacy_source text,
  legacy_message_id text,
  reply_to_id uuid,
  import_batch text,
  imported_at timestamptz
);

create table public.profiles (
  id uuid primary key,
  username text
);

create table public.opin_posts (
  id uuid primary key,
  import_batch text
);

create table public.opin_comments (
  id uuid primary key,
  import_batch text
);

create table public.import_ledger (
  source_system text,
  source_project text,
  entity_type text,
  legacy_id text,
  target_table text,
  target_id uuid,
  payload_hash text,
  import_batch text,
  status text,
  imported_at timestamptz
);

-- 36 preexisting profiles (PRE snapshot parity).
insert into public.profiles (id, username)
select
  ('10000000-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid,
  'fixture-profile-' || g
from generate_series(1, 36) as g;

-- 500 canonical historical rows in room principal.
insert into public.messages (
  id, room_id, author_id, content, message_type, client_id,
  media_path, media_bucket, media_mime, media_size,
  created_at, edited_at, deleted_at, historical_author,
  legacy_source, legacy_message_id, reply_to_id, import_batch, imported_at
)
select
  ('00000000-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid,
  'principal',
  null,
  'fixture row ' || g,
  'text',
  null,
  null, null, null, null,
  '2026-10-15T13:14:42.548Z'::timestamptz + (g - 1) * interval '1 second',
  null,
  null,
  jsonb_build_object('identity_status', 'LEGACY_UNOWNED', 'profile_available', false),
  'firebase',
  'legacy-' || lpad(g::text, 4, '0'),
  case when g between 1 and 33
       then ('00000000-0000-4000-8000-' || lpad((g + 100)::text, 12, '0'))::uuid
       else null end,
  'principal500-qa-retry-r1-20261103-1210',
  '2026-11-03T15:10:00Z'::timestamptz
from generate_series(1, 500) as g;

-- 500 ledger receipts, one per imported row.
insert into public.import_ledger (
  source_system, source_project, entity_type, legacy_id, target_table,
  target_id, payload_hash, import_batch, status, imported_at
)
select
  'firebase',
  'chactivo-legacy',
  'message',
  'legacy-' || lpad(g::text, 4, '0'),
  'messages',
  ('00000000-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid,
  md5('fixture row ' || g) || md5('ledger ' || g),
  'principal500-qa-retry-r1-20261103-1210',
  'imported',
  '2026-11-03T15:10:00Z'::timestamptz
from generate_series(1, 500) as g;
