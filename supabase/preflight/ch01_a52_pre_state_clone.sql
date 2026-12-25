-- CH-01 A5.2 — Pre-estado DESCARTABLE reconstruido desde el manifiesto exacto.
--
-- Objetos DELTA (columnas/índices/constraints/policies/RLS/realtime/ACL):
--   exactamente los declarados en CH01_A52_PRE_STEP2_MANIFEST.json.
-- Columnas NO-delta (no capturadas por el manifiesto): reconstruidas desde el
--   inventario OpenAPI + contrato local (documentado; tipos inferidos).
-- Función is_conversation_member(uuid): DEDUCIDA. La policy pre-existente
--   private_messages_member_insert la invoca con 1 argumento y el manifiesto
--   declara ausente la firma (uuid, uuid) ⇒ existe la sobrecarga de 1 arg.
--   Su cuerpo no está capturado; se modela equivalente sin left_at (la columna
--   left_at no existe en el pre-estado). Suposición documentada.

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema if not exists auth;
create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

create table public.profiles (
  id uuid primary key,
  username text not null,
  email text,
  avatar_url text,
  display_name text,
  bio text,
  age smallint,
  profile_role text,
  comuna text,
  is_guest boolean not null default false,
  verified_state text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.rooms (
  id text primary key,
  name text,
  slug text,
  description text,
  category text,
  rules text,
  is_active boolean not null default true,
  is_indexable boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id text not null references public.rooms(id) on delete cascade,
  author_id uuid,
  client_id text,
  content text,
  message_type text default 'text',
  media jsonb,
  created_at timestamptz not null default now()
);

create table public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, reaction)
);

create table public.message_receipts (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  delivered_at timestamptz,
  read_at timestamptz,
  primary key (message_id, user_id)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  conversation_type text,
  created_by uuid references public.profiles(id) on delete set null,
  title text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text default 'member',
  last_read_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table public.private_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete cascade,
  content text,
  message_type text default 'text',
  media jsonb,
  status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.private_requests (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  message text,
  status text not null default 'pending',
  source_id text,
  source_type text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text,
  notification_type text,
  title text,
  message text,
  body text,
  resource_type text,
  resource_id uuid,
  is_read boolean default false,
  read boolean default false,
  created_at timestamptz not null default now()
);

create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table public.room_presence (
  room_id text not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  is_online boolean not null default false,
  last_seen_at timestamptz,
  primary key (room_id, user_id)
);

-- Función pre-existente deducida (ver cabecera): sobrecarga de 1 argumento.
create or replace function public.is_conversation_member(target_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.conversation_members cm
     where cm.conversation_id = target_conversation_id
       and cm.user_id = auth.uid()
  )
$$;

-- Índices pre-existentes exactos (manifiesto).
CREATE INDEX conversation_members_user_idx ON public.conversation_members USING btree (user_id, joined_at DESC);
CREATE INDEX messages_author_created_idx ON public.messages USING btree (author_id, created_at DESC);
CREATE INDEX messages_room_created_idx ON public.messages USING btree (room_id, created_at DESC);
CREATE INDEX private_messages_conversation_created_idx ON public.private_messages USING btree (conversation_id, created_at DESC);

-- RLS pre-existente (7 tablas; receipts no existe).
alter table public.conversation_members enable row level security;
alter table public.conversations enable row level security;
alter table public.message_reactions enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.private_messages enable row level security;
alter table public.room_presence enable row level security;

-- Policies pre-existentes exactas (manifiesto).
create policy conversation_members_self_insert on public.conversation_members
  as permissive for insert to authenticated
  with check (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM conversations c
  WHERE ((c.id = conversation_members.conversation_id) AND (c.created_by = auth.uid()))))));

create policy conversation_members_self_update on public.conversation_members
  as permissive for update to authenticated
  using (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM conversations c
  WHERE ((c.id = conversation_members.conversation_id) AND (c.created_by = auth.uid()))))))
  with check (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM conversations c
  WHERE ((c.id = conversation_members.conversation_id) AND (c.created_by = auth.uid()))))));

create policy conversations_owner_update on public.conversations
  as permissive for update to authenticated
  using ((created_by = auth.uid()))
  with check ((created_by = auth.uid()));

create policy private_messages_member_insert on public.private_messages
  as permissive for insert to authenticated
  with check (((author_id = auth.uid()) AND is_conversation_member(conversation_id)));

-- ACL pre-existentes exactas (manifiesto: anon/authenticated/service_role con
-- INSERT,SELECT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN).
grant INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
  on table public.messages, public.conversations, public.conversation_members
  to anon, authenticated, service_role;

-- Default privileges de PRODUCCIÓN (pg_default_acl): todo objeto creado por
-- postgres en public hereda estos grants. Reproducirlos es obligatorio para que
-- el snapshot post y los guards del rollback representen producción.
alter default privileges for role postgres in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant usage, select, update on sequences to anon, authenticated, service_role;

-- Realtime pre-existente exacto: solo messages y private_messages.
create publication supabase_realtime;
alter publication supabase_realtime add table public.messages, public.private_messages;

-- Fixtures mínimos (0 filas de negocio en el snapshot remoto).
insert into public.profiles (id, username, email, display_name)
values
  ('11111111-1111-1111-1111-111111111111', 'alice', 'alice@example.test', 'Alice'),
  ('22222222-2222-2222-2222-222222222222', 'bob', 'bob@example.test', 'Bob');

insert into public.rooms (id, name, slug, is_active, is_indexable)
values ('room-general', 'General', 'general', true, true);
