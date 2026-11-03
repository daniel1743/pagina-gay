-- Chactivo / Supabase migration 037
-- Alinear public.opin_posts con el esquema que la app ya usa.
--
-- POR QUÉ EXISTE ESTE ARCHIVO
--   La migración 003 declara `create table if not exists public.opin_posts (...)`.
--   En el proyecto desplegado la tabla ya existía (creada antes, con menos
--   columnas), así que ese `create table` fue un no-op silencioso y la tabla
--   quedó incompleta.
--
--   Consecuencia real, no teórica:
--     - `opin_posts_select_active` (migración 004) usa `deleted_at` -> falla.
--     - `opin_media_visible_read` (migración 036) usa `deleted_at` -> falla con
--       ERROR 42703: column p.deleted_at does not exist.
--     - La app también lo usa: supabaseOpinService.getOpinFeed() hace
--       `.is('deleted_at', null)`, así que el feed de OPIN no puede leer nada.
--
--   Esto es lo que hay detrás del «0 OPIN nuevos» de la auditoría: la tabla
--   existe, pero le faltan columnas que el código ya da por sentadas.
--
-- QUÉ HACE
--   Agrega las columnas que falten, una por una, con `if not exists`.
--   Es idempotente: si una columna ya está, no hace nada.
--   Es seguro sobre tabla con filas: toda columna `not null` que se agrega
--   lleva default, así que Postgres rellena las filas existentes.
--   La única excepción es `content`, que se agrega nullable a propósito: un
--   `not null` sin default fallaría si la tabla tuviera filas. La app siempre
--   envía `content` al insertar, así que en la práctica nunca queda nulo.
--
-- ORDEN DE EJECUCIÓN
--   1) este archivo (037)
--   2) 202608270038_opin_posts_status_pausado.sql
--   3) 202608270036_opin_media_read_policies.sql  <- el que dio el error
--
--   Ejecutar por partes está bien: cada uno es independiente.

-- ─────────────────────────────────────────────────────────────
-- 1. Columnas que falten
-- ─────────────────────────────────────────────────────────────

alter table public.opin_posts
  add column if not exists title              text not null default '' check (char_length(title) <= 160),
  add column if not exists content            text,
  add column if not exists color              text not null default 'purple' check (char_length(color) between 1 and 40),
  add column if not exists status             text not null default 'buscando' check (status in ('buscando', 'hablando', 'quiero_mas', 'cerrado', 'active', 'hidden', 'deleted', 'expired')),
  add column if not exists type               text not null default 'crush' check (char_length(type) between 1 and 60),
  add column if not exists intent_type        text check (intent_type is null or char_length(intent_type) between 1 and 60),
  add column if not exists intent_expires_at  timestamptz,
  add column if not exists expires_at         timestamptz,
  add column if not exists contact_method     text not null default 'chactivo' check (char_length(contact_method) between 1 and 40),
  add column if not exists contact_value      text check (contact_value is null or char_length(contact_value) <= 200),
  add column if not exists image_url          text,
  add column if not exists is_guest           boolean not null default false,
  add column if not exists is_active          boolean not null default true,
  add column if not exists is_stable          boolean not null default false,
  add column if not exists like_count         integer not null default 0 check (like_count >= 0),
  add column if not exists comment_count      integer not null default 0 check (comment_count >= 0),
  add column if not exists view_count         integer not null default 0 check (view_count >= 0),
  add column if not exists profile_click_count integer not null default 0 check (profile_click_count >= 0),
  add column if not exists reaction_counts    jsonb not null default '{}'::jsonb,
  add column if not exists last_comment_at    timestamptz,
  add column if not exists last_interaction_at timestamptz,
  add column if not exists created_at         timestamptz not null default now(),
  add column if not exists updated_at         timestamptz not null default now(),
  add column if not exists deleted_at         timestamptz;

-- ─────────────────────────────────────────────────────────────
-- 2. Índices y trigger (idempotentes, igual que en 003)
-- ─────────────────────────────────────────────────────────────

create index if not exists opin_posts_feed_idx
  on public.opin_posts (status, created_at desc);

create index if not exists opin_posts_author_idx
  on public.opin_posts (author_id, created_at desc);

drop trigger if exists opin_posts_set_updated_at on public.opin_posts;
create trigger opin_posts_set_updated_at
before update on public.opin_posts
for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 3. Comprobación
--    Debe listar 26 columnas, con deleted_at y is_active entre ellas.
-- ─────────────────────────────────────────────────────────────

select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'opin_posts'
order by ordinal_position;

-- ─────────────────────────────────────────────────────────────
-- 4. Revisar si opin_comments tiene el mismo problema
--    La app hace `.eq('status','active').is('deleted_at', null)` sobre ella
--    (supabaseOpinService.getPostComments), así que si le falta deleted_at
--    los comentarios tampoco cargan. Ejecutar y mirar:
-- ─────────────────────────────────────────────────────────────

select column_name
from information_schema.columns
where table_schema = 'public' and table_name = 'opin_comments'
  and column_name in ('status', 'deleted_at', 'post_id', 'author_id', 'content');
-- Se esperan 5 filas. Si falta alguna, repetir el bloque 1 adaptado a esa tabla.
