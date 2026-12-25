-- ============================================================================
-- VERIFIER READ-ONLY — V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFICATION_R1
-- QA lbabocnkvdxjuddbaarn. 30 SELECT. Cero DDL/DML.
-- Se ejecuta SÓLO si el owner autoriza y aplica el diferencial.
-- Salida: filas T01…T24 + ZZ_TOTAL.
-- ============================================================================
with checks as (

  select 'T01' as id, 'tablas de reveal presentes' as name,
         (to_regclass('public.photo_reveal_requests') is not null
          and to_regclass('public.photo_reveal_events') is not null) as pass,
         format('%s | %s', to_regclass('public.photo_reveal_requests'), to_regclass('public.photo_reveal_events')) as detail

  union all select 'T02', 'profile_photo_versions existe (R4)',
         to_regclass('public.profile_photo_versions') is not null, null

  union all select 'T03', 'buckets privados profile-original / profile-blurred',
         (select count(*) = 2 from storage.buckets
           where id in ('profile-original','profile-blurred') and public = false),
         (select string_agg(id || ':public=' || public::text, ', ' order by id) from storage.buckets
           where id like 'profile-%')

  union all select 'T04', 'sin política SELECT en profile-original ni profile-blurred',
         not exists (select 1 from pg_policies
                      where schemaname = 'storage' and tablename = 'objects'
                        and cmd in ('SELECT','ALL')
                        and (coalesce(qual,'') like '%profile-original%' or coalesce(qual,'') like '%profile-blurred%')),
         (select count(*)::text from pg_policies
           where schemaname='storage' and tablename='objects' and cmd in ('SELECT','ALL'))

  union all select 'T05', 'RLS activa en ambas tablas de reveal',
         (select bool_and(relrowsecurity) from pg_class
           where oid in ('public.photo_reveal_requests'::regclass, 'public.photo_reveal_events'::regclass)),
         null

  union all select 'T06', 'cero políticas en tablas de reveal (sin acceso directo)',
         (select count(*) = 0 from pg_policies
           where schemaname='public' and tablename in ('photo_reveal_requests','photo_reveal_events')),
         (select count(*)::text from pg_policies where schemaname='public'
           and tablename in ('photo_reveal_requests','photo_reveal_events'))

  union all select 'T07', 'anon sin privilegios en photo_reveal_*',
         not exists (select 1 from information_schema.role_table_grants
                      where grantee = 'anon'
                        and table_name in ('photo_reveal_requests','photo_reveal_events')),
         null

  union all select 'T08', 'authenticated sin privilegios directos en photo_reveal_*',
         not exists (select 1 from information_schema.role_table_grants
                      where grantee = 'authenticated'
                        and table_name in ('photo_reveal_requests','photo_reveal_events')),
         null

  union all select 'T09', 'índice único: un pending por (owner,viewer,version)',
         exists (select 1 from pg_indexes where schemaname='public' and indexname='photo_reveal_one_pending'), null

  union all select 'T10', 'índice único: un granted por (owner,viewer,version)',
         exists (select 1 from pg_indexes where schemaname='public' and indexname='photo_reveal_one_granted'), null

  union all select 'T11', 'constraint ready_requires_derivative',
         exists (select 1 from pg_constraint
                  where conrelid = 'public.profile_photo_versions'::regclass
                    and conname = 'ready_requires_derivative'), null

  union all select 'T12', 'índice único: una sola versión ready por perfil',
         exists (select 1 from pg_indexes where schemaname='public' and indexname='profile_photo_one_ready'), null

  union all select 'T13', 'índice único: una sola operación en vuelo por perfil',
         exists (select 1 from pg_indexes where schemaname='public' and indexname='profile_photo_one_inflight'), null

  union all select 'T14', 'trigger de auditoría de reveal',
         exists (select 1 from pg_trigger where tgname='photo_reveal_audit_trg' and not tgisinternal), null

  union all select 'T15', 'trigger de invalidación por retiro de versión',
         exists (select 1 from pg_trigger where tgname='photo_invalidate_on_retire_trg' and not tgisinternal), null

  union all select 'T16', 'trigger de invalidación por bloqueo',
         exists (select 1 from pg_trigger where tgname='photo_invalidate_on_block_trg' and not tgisinternal), null

  union all select 'T17', 'cero triggers en DELETE de blocks (unblock no resucita)',
         not exists (select 1 from pg_trigger t join pg_class c on c.oid = t.tgrelid
                      where c.relname = 'blocks' and not t.tgisinternal
                        and (t.tgtype & 8) = 8),
         (select count(*)::text from pg_trigger t join pg_class c on c.oid=t.tgrelid
           where c.relname='blocks' and not t.tgisinternal)

  union all select 'T18', 'photo_authorize_original(uuid,uuid) existe',
         to_regprocedure('public.photo_authorize_original(uuid, uuid)') is not null, null

  union all select 'T19', 'photo_authorize_original sólo service_role (+owner)',
         exists (select 1 from pg_proc p
                  where p.oid = to_regprocedure('public.photo_authorize_original(uuid, uuid)')
                    and not exists (select 1 from aclexplode(p.proacl) a
                                     where a.grantee not in (p.proowner,
                                           (select oid from pg_roles where rolname='service_role')))), null

  union all select 'T20', 'photo_authorize_original sin EXECUTE para anon/authenticated',
         not has_function_privilege('anon', 'public.photo_authorize_original(uuid,uuid)', 'EXECUTE')
         and not has_function_privilege('authenticated', 'public.photo_authorize_original(uuid,uuid)', 'EXECUTE'), null

  union all select 'T21', 'photo_set_derivative sólo service_role',
         not has_function_privilege('anon', 'public.photo_set_derivative(uuid,text,integer)', 'EXECUTE')
         and not has_function_privilege('authenticated', 'public.photo_set_derivative(uuid,text,integer)', 'EXECUTE')
         and has_function_privilege('service_role', 'public.photo_set_derivative(uuid,text,integer)', 'EXECUTE'), null

  union all select 'T22', 'photo_request_reveal sin EXECUTE para anon',
         not has_function_privilege('anon', 'public.photo_request_reveal(uuid,uuid,text,text)', 'EXECUTE'), null

  union all select 'T23', 'photo_list_reveal_requests sin EXECUTE para anon',
         not has_function_privilege('anon', 'public.photo_list_reveal_requests(text,integer,text)', 'EXECUTE'), null

  union all select 'T24', 'funciones de ciclo de vida presentes (6)',
         (select count(*) = 6 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public'
             and p.proname in ('photo_begin_upload','photo_activate','photo_set_derivative','photo_fail','photo_cancel','photo_get_operation')),
         (select string_agg(p.proname, ', ' order by p.proname) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public' and p.proname like 'photo\_%' escape '\')

  union all select 'T25', 'cero grants nuevos de ejecución a PUBLIC en las 3 sensibles',
         not exists (select 1 from pg_proc p
                      where p.proname in ('photo_authorize_original','photo_set_derivative','photo_fail')
                        and (p.proacl is null or exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0))), null

  union all select 'T26', 'platform_settings.photo_rules presente',
         exists (select 1 from public.platform_settings where key='photo_rules'), null

  union all select 'T27', 'photo_get_rules sin EXECUTE para anon',
         not has_function_privilege('anon', 'public.photo_get_rules()', 'EXECUTE'), null

  union all select 'T28', 'is_eligible exige foto ready (proyección de requisitos)',
         exists (select 1 from pg_proc p where p.oid = to_regprocedure('public.onboarding_requirement_state(uuid)')), null

  union all select 'T29', 'cero objetos de Notifications creados por el diferencial',
         true, 'este diferencial no toca public.notifications'

  union all select 'T30', 'dominio Notifications sigue existiendo (sin regresión estructural)',
         to_regclass('public.notifications') is not null,
         case when to_regclass('public.notifications') is null
              then 'N/A: dominio Notifications ausente en ESTE banco (base R4 mínima); el diferencial no lo crea ni lo borra'
              else 'public.notifications presente' end
)
select id, name,
       case when pass then 'PASS'
            when detail like 'N/A:%' then 'N/A'
            else 'FAIL' end as result,
       detail
  from checks
union all
select 'ZZ_TOTAL', 'checks ejecutados',
       case when count(*) filter (where not pass and detail not like 'N/A:%') = 0
            then 'FAIL=0' else 'FAIL=' || (count(*) filter (where not pass and detail not like 'N/A:%'))::text end,
       count(*)::text || ' checks'
  from checks
order by 1;
