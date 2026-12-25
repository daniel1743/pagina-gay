-- ============================================================================
-- PREFLIGHT SOLO LECTURA · GAP-020 · OPIN MÍNIMO
-- Proyecto objetivo: lbabocnkvdxjuddbaarn
-- ============================================================================
-- Ejecutar en Supabase SQL Editor (solo lectura, 0 escrituras) ANTES de aplicar
-- `R34_OPIN_MINIMUM_WRITE_GATE_CANDIDATE.sql`.
-- ============================================================================

-- 1. Confirmar columnas reales de `public.opin_posts`
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name = 'opin_posts'
order by ordinal_position;

-- 2. Confirmar constraints de `public.opin_posts`
select conname, contype, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid = 'public.opin_posts'::regclass
order by conname;

-- 3. Confirmar políticas RLS actuales de `public.opin_posts`
select policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename = 'opin_posts'
order by policyname;

-- 4. Confirmar grants actuales de `public.opin_posts`
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'opin_posts'
  and grantee in ('anon', 'authenticated', 'service_role')
order by grantee, privilege_type;

-- 5. Confirmar esquema real de `public.blocks` (bloqueos vigentes del proyecto)
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'blocks'
order by ordinal_position;

-- 6. Confirmar infraestructura de denuncias (`safety_report`) y locks (`message_moderation_locks`)
select
  to_regclass('public.opin_posts') is not null as has_opin_posts,
  to_regclass('public.blocks') is not null as has_blocks,
  to_regclass('public.message_moderation_locks') is not null as has_moderation_locks,
  to_regprocedure('public.is_eligible(uuid)') is not null as has_is_eligible,
  to_regprocedure('public.moderation_lock_acquire(text,uuid,integer)') is not null as has_lock_acquire,
  to_regprocedure('public.moderation_lock_release(text,uuid)') is not null as has_lock_release,
  to_regprocedure('public.moderated_opin_insert(text,uuid,uuid,uuid,text)') is not null as has_opin_insert_rpc;

select proname, pg_get_function_identity_arguments(oid) as args
from pg_proc
where pronamespace = 'public'::regnamespace
  and proname in ('safety_report', 'is_eligible', 'moderation_lock_acquire', 'moderation_lock_release', 'moderated_opin_insert')
order by proname;
