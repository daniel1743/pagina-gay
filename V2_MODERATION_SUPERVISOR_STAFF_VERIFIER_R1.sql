-- =============================================================================
-- V2 · MODERACIÓN / SUPERVISOR / STAFF — VERIFICADOR DE SÓLO LECTURA
-- Archivo: V2_MODERATION_SUPERVISOR_STAFF_VERIFIER_R1.sql
-- Clasificación: SUPERSEDED · READ_ONLY_VERIFIER
--                Sustituido por V2_MODERATION_SUPERVISOR_STAFF_VERIFIER_R2.sql
--                NO usar: R2 es el paquete vigente. Se conserva sólo como historia.
-- No crea, no altera, no borra nada: un único SELECT sobre catálogo.
-- Uso: pegar en el editor SQL de QA lbabocnkvdxjuddbaarn DESPUÉS del sustrato.
-- =============================================================================
select * from (

  select 1 as n, 'Identidad del destino' as check_name,
         'lbabocnkvdxjuddbaarn' as expected,
         current_database() || ' @ ' || coalesce(inet_server_addr()::text, 'local') as observed,
         'INFO' as status

  union all
  select 2, 'Tablas de moderación presentes', '9',
         (select count(*)::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' and c.relname in (
             'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
             'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
             'moderation_context_access')),
         case when (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
                     where n.nspname = 'public' and c.relkind = 'r' and c.relname in (
                       'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
                       'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
                       'moderation_context_access')) = 9 then 'PASS' else 'FAIL' end

  union all
  select 3, 'RLS activa en las 9 tablas', '9',
         (select count(*)::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relname in (
             'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
             'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
             'moderation_context_access') and c.relrowsecurity),
         case when (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
                     where n.nspname = 'public' and c.relname in (
                       'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
                       'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
                       'moderation_context_access') and c.relrowsecurity) = 9 then 'PASS' else 'FAIL' end

  union all
  select 4, 'Cero políticas (acceso sólo por RPC)', '0',
         (select count(*)::text from pg_policies
           where schemaname = 'public' and tablename in (
             'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
             'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
             'moderation_context_access')),
         case when (select count(*) from pg_policies
                     where schemaname = 'public' and tablename in (
                       'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
                       'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
                       'moderation_context_access')) = 0 then 'PASS' else 'FAIL' end

  union all
  select 5, 'anon sin SELECT en las 9 tablas', '0',
         (select count(*)::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relname in (
             'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
             'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
             'moderation_context_access')
             and to_regrole('anon') is not null
             and has_table_privilege('anon', c.oid, 'SELECT')),
         case when (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
                     where n.nspname = 'public' and c.relname in (
                       'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
                       'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
                       'moderation_context_access')
                       and to_regrole('anon') is not null
                       and has_table_privilege('anon', c.oid, 'SELECT')) = 0 then 'PASS' else 'FAIL' end

  union all
  select 6, 'authenticated sin SELECT directo en las 9 tablas', '0',
         (select count(*)::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relname in (
             'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
             'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
             'moderation_context_access')
             and to_regrole('authenticated') is not null
             and has_table_privilege('authenticated', c.oid, 'SELECT')),
         case when (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
                     where n.nspname = 'public' and c.relname in (
                       'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
                       'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
                       'moderation_context_access')
                       and to_regrole('authenticated') is not null
                       and has_table_privilege('authenticated', c.oid, 'SELECT')) = 0 then 'PASS' else 'FAIL' end

  union all
  select 7, 'RPC de moderación son SECURITY DEFINER', '0 sin definer',
         (select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public'
             and p.prorettype <> 'trigger'::regtype
             and (p.proname like 'staff\_%' or p.proname like 'moderation\_%')
             and not p.prosecdef) || ' sin definer',
         case when (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public'
                       and p.prorettype <> 'trigger'::regtype
                       and (p.proname like 'staff\_%' or p.proname like 'moderation\_%')
                       and not p.prosecdef) = 0 then 'PASS' else 'FAIL' end

  union all
  select 8, 'RPC con search_path fijado', '0 sin search_path',
         (select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public'
             and p.prorettype <> 'trigger'::regtype
             and (p.proname like 'staff\_%' or p.proname like 'moderation\_%')
             and not exists (select 1 from unnest(coalesce(p.proconfig, array[]::text[])) cfg
                              where cfg like 'search_path=%')) || ' sin search_path',
         case when (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public'
                       and p.prorettype <> 'trigger'::regtype
                       and (p.proname like 'staff\_%' or p.proname like 'moderation\_%')
                       and not exists (select 1 from unnest(coalesce(p.proconfig, array[]::text[])) cfg
                                        where cfg like 'search_path=%')) = 0 then 'PASS' else 'FAIL' end

  union all
  select 9, 'anon no puede ejecutar los RPC', '0',
         (select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public'
             and p.prorettype <> 'trigger'::regtype
             and (p.proname like 'staff\_%' or p.proname like 'moderation\_%')
             and to_regrole('anon') is not null
             and has_function_privilege('anon', p.oid, 'EXECUTE')),
         case when (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                     where n.nspname = 'public'
                       and p.prorettype <> 'trigger'::regtype
                       and (p.proname like 'staff\_%' or p.proname like 'moderation\_%')
                       and to_regrole('anon') is not null
                       and has_function_privilege('anon', p.oid, 'EXECUTE')) = 0 then 'PASS' else 'FAIL' end

  union all
  select 10, 'authenticated puede ejecutar los RPC', 'todos',
         (select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public'
             and p.prorettype <> 'trigger'::regtype
             and (p.proname like 'staff\_%' or p.proname like 'moderation\_%')
             and to_regrole('authenticated') is not null
             and has_function_privilege('authenticated', p.oid, 'EXECUTE')) || ' ejecutables',
         'INFO'

  union all
  select 11, 'owner único (índice parcial)', '1',
         (select count(*)::text from pg_indexes
           where schemaname = 'public' and indexname = 'staff_memberships_one_active_owner'),
         case when (select count(*) from pg_indexes
                     where schemaname = 'public' and indexname = 'staff_memberships_one_active_owner') = 1
              then 'PASS' else 'FAIL' end

  union all
  select 12, 'Triggers append-only', '2',
         (select count(*)::text from pg_trigger
           where not tgisinternal and tgname in ('moderation_audit_no_update','moderation_actions_guard')),
         case when (select count(*) from pg_trigger
                     where not tgisinternal and tgname in ('moderation_audit_no_update','moderation_actions_guard')) = 2
              then 'PASS' else 'FAIL' end

  union all
  select 13, 'notification_emit acepta moderation_decision', 'sí',
         case when pg_get_functiondef(to_regprocedure(
                'public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)')::oid)
                like '%moderation_decision%' then 'sí' else 'no' end,
         case when pg_get_functiondef(to_regprocedure(
                'public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)')::oid)
                like '%moderation_decision%' then 'PASS' else 'FAIL' end

  union all
  select 14, 'notification_emit acepta moderation_appeal_result', 'sí',
         case when pg_get_functiondef(to_regprocedure(
                'public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)')::oid)
                like '%moderation_appeal_result%' then 'sí' else 'no' end,
         case when pg_get_functiondef(to_regprocedure(
                'public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)')::oid)
                like '%moderation_appeal_result%' then 'PASS' else 'FAIL' end

  union all
  select 15, 'reports.case_id existe', 'sí',
         case when exists (select 1 from information_schema.columns
                            where table_schema = 'public' and table_name = 'reports'
                              and column_name = 'case_id') then 'sí' else 'no' end,
         case when exists (select 1 from information_schema.columns
                            where table_schema = 'public' and table_name = 'reports'
                              and column_name = 'case_id') then 'PASS' else 'FAIL' end

  union all
  select 16, 'reports.closed_at existe', 'sí',
         case when exists (select 1 from information_schema.columns
                            where table_schema = 'public' and table_name = 'reports'
                              and column_name = 'closed_at') then 'sí' else 'no' end,
         case when exists (select 1 from information_schema.columns
                            where table_schema = 'public' and table_name = 'reports'
                              and column_name = 'closed_at') then 'PASS' else 'FAIL' end

  union all
  select 17, 'profiles NO tiene columna role', 'no',
         case when exists (select 1 from information_schema.columns
                            where table_schema = 'public' and table_name = 'profiles'
                              and column_name = 'role') then 'sí' else 'no' end,
         case when not exists (select 1 from information_schema.columns
                                where table_schema = 'public' and table_name = 'profiles'
                                  and column_name = 'role') then 'PASS' else 'FAIL' end

  union all
  select 18, 'Sin escalada legacy por profiles.role', 'n/a',
         'no existe la columna; la autoridad sólo vive en staff_memberships', 'INFO'

  union all
  select 19, 'Miembros activos', 'informativo',
         (select count(*)::text from public.staff_memberships where state = 'active'), 'INFO'

  union all
  select 20, 'Owners activos', '1',
         (select count(*)::text from public.staff_memberships where role = 'owner' and state = 'active'),
         case when (select count(*) from public.staff_memberships
                     where role = 'owner' and state = 'active') <= 1 then 'PASS' else 'FAIL' end

  union all
  select 21, 'Snapshot de rollback capturado', '1',
         (select count(*)::text from public.moderation_rollback_snapshot where obj = 'notification_emit'),
         case when (select count(*) from public.moderation_rollback_snapshot
                     where obj = 'notification_emit') = 1 then 'PASS' else 'FAIL' end

) checks
order by n;
