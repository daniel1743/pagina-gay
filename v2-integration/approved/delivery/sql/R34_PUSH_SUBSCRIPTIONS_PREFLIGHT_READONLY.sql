-- ============================================================================
-- PREFLIGHT SOLO LECTURA · R34 · NOTIFICACIONES Y SUSCRIPCIONES PUSH
-- Proyecto objetivo: lbabocnkvdxjuddbaarn
-- ============================================================================
-- Ejecutar en Supabase SQL Editor (solo lectura, 0 escrituras) ANTES de aplicar
-- `R34_PUSH_SUBSCRIPTIONS_MIGRATION_CANDIDATE.sql`.
-- ============================================================================

-- 1. Inventario de tablas existentes de notificaciones, preferencias y push
select
  to_regclass('public.notifications') is not null as has_notifications,
  to_regclass('public.notification_preferences') is not null as has_notification_preferences,
  to_regclass('public.user_notification_preferences') is not null as has_user_notification_preferences,
  to_regclass('public.push_subscriptions') is not null as has_push_subscriptions;

-- 2. Columnas actuales de tablas existentes
select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in ('notifications', 'notification_preferences', 'user_notification_preferences', 'push_subscriptions')
order by table_name, ordinal_position;

-- 3. Políticas RLS y grants efectivos
select tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('notifications', 'notification_preferences', 'user_notification_preferences', 'push_subscriptions')
order by tablename, policyname;

select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('notifications', 'notification_preferences', 'user_notification_preferences', 'push_subscriptions')
  and grantee in ('anon', 'authenticated', 'service_role')
order by table_name, grantee, privilege_type;

-- 4. RPC existentes relacionadas con notificaciones
select proname, pg_get_function_identity_arguments(oid) as args
from pg_proc
where pronamespace = 'public'::regnamespace
  and proname ilike '%notif%'
order by proname;
