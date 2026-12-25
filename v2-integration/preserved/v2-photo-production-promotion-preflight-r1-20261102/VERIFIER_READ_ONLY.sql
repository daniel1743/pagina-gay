-- ============================================================================
-- V2 · PHOTO CORE · VERIFIER (READ-ONLY)
-- Gate:   V2_PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_R1
-- Target: uvggszuvxdrdbaaedqyr (Production)
--
-- No crea objetos persistentes, no altera filas, no concede privilegios.
-- Sólo usa una tabla TEMPORAL de sesión para reunir resultados.
--
-- Cuándo ejecutarlo:
--   · ANTES de aplicar: V03..V08 deben salir FAIL (nada está promovido).
--   · DESPUÉS de aplicar: V01..V08 deben salir PASS.
--   · V09 documenta los bloqueos P2 que este paquete NO resuelve.
--   · V10 es informativo (baseline de datos).
--
-- Salida: una fila por comprobación + resumen final.
-- ============================================================================

drop table if exists pg_temp.photo_verifier;
create temp table photo_verifier (
  check_id text primary key,
  status   text not null check (status in ('PASS','FAIL','INFO','BLOCKED_EXPECTED')),
  detail   text not null
);

do $$
declare
  v_detail text;
  v_n      integer;
  v_rules  jsonb;
  v_keys   integer;
begin
  -- V01 · ¿Es Production y no QA?
  insert into photo_verifier values (
    'V01_target_production',
    case when exists (select 1 from storage.buckets where id = 'user-media')
              and not exists (select 1 from storage.buckets where id in ('card-media','chat-public','chat-private'))
         then 'PASS' else 'FAIL' end,
    format('user-media=%s · card-media=%s · chat-public=%s',
      exists (select 1 from storage.buckets where id='user-media'),
      exists (select 1 from storage.buckets where id='card-media'),
      exists (select 1 from storage.buckets where id='chat-public')));

  -- V02 · Buckets privados y límites
  select format('original=%s/%s/%s · blurred=%s/%s/%s',
           coalesce((select public::text from storage.buckets where id='profile-original'),'ausente'),
           coalesce((select file_size_limit::text from storage.buckets where id='profile-original'),'-'),
           coalesce((select array_to_string(allowed_mime_types,',') from storage.buckets where id='profile-original'),'-'),
           coalesce((select public::text from storage.buckets where id='profile-blurred'),'ausente'),
           coalesce((select file_size_limit::text from storage.buckets where id='profile-blurred'),'-'),
           coalesce((select array_to_string(allowed_mime_types,',') from storage.buckets where id='profile-blurred'),'-'))
    into v_detail;

  insert into photo_verifier values (
    'V02_buckets_private_limits',
    case when (select count(*) from storage.buckets
                where id in ('profile-original','profile-blurred') and public = false) = 2
              and (select file_size_limit from storage.buckets where id='profile-original') = 10485760
              and (select file_size_limit from storage.buckets where id='profile-blurred') = 4194304
              and (select allowed_mime_types from storage.buckets where id='profile-original')
                  @> array['image/jpeg','image/png','image/webp']
         then 'PASS' else 'FAIL' end,
    v_detail);

  -- V03 · Tablas del núcleo
  select format('platform_settings=%s · versions=%s · reveal_requests=%s · reveal_events=%s',
           to_regclass('public.platform_settings') is not null,
           to_regclass('public.profile_photo_versions') is not null,
           to_regclass('public.photo_reveal_requests') is not null,
           to_regclass('public.photo_reveal_events') is not null)
    into v_detail;
  insert into photo_verifier values (
    'V03_core_tables',
    case when to_regclass('public.platform_settings') is not null
              and to_regclass('public.profile_photo_versions') is not null
              and to_regclass('public.photo_reveal_requests') is not null
              and to_regclass('public.photo_reveal_events') is not null
         then 'PASS' else 'FAIL' end,
    v_detail);

  -- V04 · Forma y garantías de profile_photo_versions
  if to_regclass('public.profile_photo_versions') is null then
    insert into photo_verifier values ('V04_versions_shape','FAIL','tabla ausente');
  else
    select format('ready_check=%s · one_ready=%s · one_inflight=%s · columnas=%s',
             exists (select 1 from pg_constraint
                      where conrelid='public.profile_photo_versions'::regclass
                        and conname='ready_requires_derivative'),
             exists (select 1 from pg_indexes
                      where schemaname='public' and indexname='profile_photo_one_ready'),
             exists (select 1 from pg_indexes
                      where schemaname='public' and indexname='profile_photo_one_inflight'),
             (select count(*) from information_schema.columns
               where table_schema='public' and table_name='profile_photo_versions'))
      into v_detail;
    insert into photo_verifier values (
      'V04_versions_shape',
      case when exists (select 1 from pg_constraint
                         where conrelid='public.profile_photo_versions'::regclass
                           and conname='ready_requires_derivative')
                and exists (select 1 from pg_indexes
                             where schemaname='public' and indexname='profile_photo_one_ready')
                and exists (select 1 from pg_indexes
                             where schemaname='public' and indexname='profile_photo_one_inflight')
           then 'PASS' else 'FAIL' end,
      v_detail);
  end if;

  -- V05 · RLS activa en las cuatro tablas
  --       El cast ::regclass se evalúa sólo dentro de esta rama, ya con las
  --       tablas presentes; en un proyecto sin promoción no debe lanzar error.
  if to_regclass('public.platform_settings') is null
     or to_regclass('public.profile_photo_versions') is null
     or to_regclass('public.photo_reveal_requests') is null
     or to_regclass('public.photo_reveal_events') is null then
    insert into photo_verifier values ('V05_rls_enabled','FAIL','tablas ausentes');
  else
    select format('settings=%s · versions=%s · requests=%s · events=%s',
             (select relrowsecurity from pg_class where oid='public.platform_settings'::regclass),
             (select relrowsecurity from pg_class where oid='public.profile_photo_versions'::regclass),
             (select relrowsecurity from pg_class where oid='public.photo_reveal_requests'::regclass),
             (select relrowsecurity from pg_class where oid='public.photo_reveal_events'::regclass))
      into v_detail;
    insert into photo_verifier values (
      'V05_rls_enabled',
      case when (select bool_and(relrowsecurity) from pg_class
                  where oid in ('public.platform_settings'::regclass,
                                'public.profile_photo_versions'::regclass,
                                'public.photo_reveal_requests'::regclass,
                                'public.photo_reveal_events'::regclass))
           then 'PASS' else 'FAIL' end,
      v_detail);
  end if;

  -- V06 · ACL: cliente sin lectura directa ni ejecución de funciones de servicio
  if to_regclass('public.profile_photo_versions') is null
     or to_regprocedure('public.photo_set_derivative(uuid,text,integer)') is null
     or to_regprocedure('public.photo_fail(uuid,text)') is null
     or to_regprocedure('public.photo_operation_vm(public.profile_photo_versions)') is null then
    insert into photo_verifier values ('V06_client_acl','FAIL','tablas o funciones ausentes');
  else
    select format('anon_select_versions=%s · auth_select_versions=%s · anon_exec_set_derivative=%s · auth_exec_set_derivative=%s · anon_exec_fail=%s · auth_exec_operation_vm=%s',
             has_table_privilege('anon','public.profile_photo_versions','SELECT'),
             has_table_privilege('authenticated','public.profile_photo_versions','SELECT'),
             has_function_privilege('anon','public.photo_set_derivative(uuid,text,integer)','EXECUTE'),
             has_function_privilege('authenticated','public.photo_set_derivative(uuid,text,integer)','EXECUTE'),
             has_function_privilege('anon','public.photo_fail(uuid,text)','EXECUTE'),
             has_function_privilege('authenticated','public.photo_operation_vm(public.profile_photo_versions)','EXECUTE'))
      into v_detail;
    insert into photo_verifier values (
      'V06_client_acl',
      case when not has_table_privilege('anon','public.profile_photo_versions','SELECT')
                and not has_table_privilege('authenticated','public.profile_photo_versions','SELECT')
                and not has_function_privilege('anon','public.photo_set_derivative(uuid,text,integer)','EXECUTE')
                and not has_function_privilege('authenticated','public.photo_set_derivative(uuid,text,integer)','EXECUTE')
                and not has_function_privilege('anon','public.photo_fail(uuid,text)','EXECUTE')
                and not has_function_privilege('authenticated','public.photo_operation_vm(public.profile_photo_versions)','EXECUTE')
           then 'PASS' else 'FAIL' end,
      v_detail);
  end if;

  -- V07 · Storage RLS: sólo INSERT del dueño; ninguna política de lectura/borrado
  select format('owner_insert=%s · forbidden_profiles_policies=%s',
           (select count(*) from pg_policies
             where schemaname='storage' and tablename='objects'
               and policyname='profile_original_owner_insert' and cmd='INSERT'),
           (select count(*) from pg_policies
             where schemaname='storage' and tablename='objects'
               and cmd in ('SELECT','UPDATE','DELETE','ALL')
               and (coalesce(qual,'') like '%profile-original%'
                 or coalesce(qual,'') like '%profile-blurred%'
                 or coalesce(with_check,'') like '%profile-original%'
                 or coalesce(with_check,'') like '%profile-blurred%')))
    into v_detail;
  insert into photo_verifier values (
    'V07_storage_policies',
    case when (select count(*) from pg_policies
                where schemaname='storage' and tablename='objects'
                  and policyname='profile_original_owner_insert' and cmd='INSERT') = 1
              and (select count(*) from pg_policies
                    where schemaname='storage' and tablename='objects'
                      and cmd in ('SELECT','UPDATE','DELETE','ALL')
                      and (coalesce(qual,'') like '%profile-original%'
                        or coalesce(qual,'') like '%profile-blurred%'
                        or coalesce(with_check,'') like '%profile-original%'
                        or coalesce(with_check,'') like '%profile-blurred%')) = 0
         then 'PASS' else 'FAIL' end,
    v_detail);

  -- V08 · Reglas versionadas (llamada dinámica: no rompe si aún no existe)
  if to_regprocedure('public.photo_get_rules()') is null then
    insert into photo_verifier values ('V08_photo_rules','FAIL','photo_get_rules ausente');
  else
    execute 'select public.photo_get_rules()' into v_rules;
    select count(*) into v_keys from jsonb_object_keys(v_rules);
    insert into photo_verifier values (
      'V08_photo_rules',
      case when v_keys = 7
                and (v_rules->>'maxBytes')::int = 10485760
                and (v_rules->>'minWidth')::int = 320
                and (v_rules->>'minHeight')::int = 320
                and (v_rules->>'maxPixels')::int = 40000000
                and (v_rules->>'recipeVersion') = 'blur-v1'
                and (v_rules->>'revision') = '2026-10-28'
           then 'PASS' else 'FAIL' end,
      format('keys=%s · value=%s', v_keys, v_rules::text));
  end if;

  -- V09 · P2: lo que el núcleo NO habilita (bloqueo esperado, no fallo del paquete)
  insert into photo_verifier values (
    'V09_read_reveal_dependencies',
    'BLOCKED_EXPECTED',
    format('product_rules=%s · is_eligible=%s · person_card=%s · profile_privacy=%s · presence_leases=%s · photo_authorize_original=%s · onboarding=%s',
      to_regclass('public.product_rules') is not null,
      to_regprocedure('public.is_eligible(uuid)') is not null,
      to_regprocedure('public.person_card(uuid)') is not null,
      to_regclass('public.profile_privacy') is not null,
      to_regclass('public.presence_leases') is not null,
      to_regprocedure('public.photo_authorize_original(uuid,uuid)') is not null,
      to_regclass('public.onboarding_completions') is not null));

  -- V10 · Baseline de datos (informativo). Sólo se ejecuta si las tablas de
  --       Producción existen; en QA este bloque no aplica y no debe romper.
  if to_regclass('public.profiles') is not null
     and to_regclass('public.rooms') is not null
     and to_regclass('public.blocks') is not null
     and to_regclass('public.auth_identity_links') is not null then
    insert into photo_verifier values (
      'V10_data_baseline',
      'INFO',
      format('profiles=%s (baseline 4) · rooms=%s (baseline 10) · blocks=%s (baseline 0) · auth_identity_links=%s (baseline 2)',
        (select count(*) from public.profiles),
        (select count(*) from public.rooms),
        (select count(*) from public.blocks),
        (select count(*) from public.auth_identity_links)));
  else
    insert into photo_verifier values (
      'V10_data_baseline','INFO','tablas baseline de Producción no disponibles en este proyecto');
  end if;
end $$;

select check_id, status, detail
  from pg_temp.photo_verifier
 order by check_id;

select case
         when count(*) filter (where status = 'FAIL') = 0 then 'VERIFIER_PASS'
         else 'VERIFIER_FAIL'
       end as verdict,
       count(*) filter (where status = 'FAIL') as failures,
       count(*) filter (where status = 'BLOCKED_EXPECTED') as blocked_expected
  from pg_temp.photo_verifier;
