-- ============================================================================
-- POST-VERIFY SOLO LECTURA · GAP-020 · OPIN MÍNIMO
-- Proyecto objetivo: lbabocnkvdxjuddbaarn
-- Ejecutar únicamente después de aplicar la migración OPIN autorizada.
-- No consulta contenido de publicaciones, conversaciones ni datos personales.
-- ============================================================================

begin;
set transaction read only;

-- 1. Identidad técnica del servidor y estado de la tabla.
select
  current_database() as database_name,
  current_setting('server_version') as postgres_version,
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('opin_posts', 'message_moderation_locks')
order by c.relname;

-- 2. El endpoint protegido debe existir y ser ejecutable únicamente por service_role.
select
  to_regprocedure('public.moderated_opin_insert(text,uuid,uuid,uuid,text)') is not null
    as has_moderated_opin_insert,
  case when to_regprocedure('public.moderated_opin_insert(text,uuid,uuid,uuid,text)') is not null
    then has_function_privilege(
      'service_role',
      to_regprocedure('public.moderated_opin_insert(text,uuid,uuid,uuid,text)')::oid,
      'EXECUTE'
    ) else false end as service_role_can_execute,
  case when to_regprocedure('public.moderated_opin_insert(text,uuid,uuid,uuid,text)') is not null
    then has_function_privilege(
      'authenticated',
      to_regprocedure('public.moderated_opin_insert(text,uuid,uuid,uuid,text)')::oid,
      'EXECUTE'
    ) else false end as authenticated_can_execute,
  case when to_regprocedure('public.moderated_opin_insert(text,uuid,uuid,uuid,text)') is not null
    then has_function_privilege(
      'anon',
      to_regprocedure('public.moderated_opin_insert(text,uuid,uuid,uuid,text)')::oid,
      'EXECUTE'
    ) else false end as anon_can_execute;

-- 3. No debe quedar escritura directa para anon/authenticated.
select
  has_table_privilege('anon', 'public.opin_posts', 'INSERT') as anon_insert,
  has_table_privilege('authenticated', 'public.opin_posts', 'INSERT') as authenticated_insert,
  has_table_privilege('anon', 'public.opin_posts', 'UPDATE') as anon_update,
  has_table_privilege('authenticated', 'public.opin_posts', 'UPDATE') as authenticated_update,
  has_table_privilege('anon', 'public.opin_posts', 'DELETE') as anon_delete,
  has_table_privilege('authenticated', 'public.opin_posts', 'DELETE') as authenticated_delete,
  has_table_privilege('authenticated', 'public.opin_posts', 'SELECT') as authenticated_select;

-- 4. Políticas efectivas de OPIN, sin leer filas de publicaciones.
select schemaname, tablename, policyname, permissive, roles, cmd
from pg_policies
where schemaname = 'public'
  and tablename = 'opin_posts'
order by policyname;

-- 5. Idempotencia estructural y seguridad del lease.
select
  exists (
    select 1 from pg_constraint
    where conrelid = 'public.opin_posts'::regclass
      and contype in ('p', 'u')
      and conkey is not null
  ) as opin_posts_has_primary_or_unique_constraint,
  to_regprocedure('public.moderation_lock_acquire(text,uuid,integer)') is not null
    as has_lock_acquire,
  to_regprocedure('public.moderation_lock_release(text,uuid)') is not null
    as has_lock_release,
  has_table_privilege('service_role', 'public.message_moderation_locks', 'SELECT')
    as service_role_can_read_locks;

-- 6. No deben quedar leases vigentes al cerrar la ventana de activación.
select count(*) as active_lease_count
from public.message_moderation_locks
where expires_at > clock_timestamp();

rollback;
