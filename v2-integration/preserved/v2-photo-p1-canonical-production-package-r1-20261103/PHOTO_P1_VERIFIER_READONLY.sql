-- ============================================================================
-- CHACTIVO V2 · PHOTO P1 · READ-ONLY PRODUCTION VERIFIER
-- Gate:    V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
-- Target:  uvggszuvxdrdbaaedqyr (Production) — ONLY AFTER an authorized apply
-- Class:   VERIFIER / PREPARED_NOT_EXECUTED
--
-- READ-ONLY CONTRACT
--   · SELECT only. No INSERT/UPDATE/DELETE/DDL/TRUNCATE/CREATE TEMP.
--   · No object listing, no photo download, no user data read.
--   · Only Photo objects are inspected. rooms, messages, advisor_*, tarot_*,
--     media_objects, profiles columns and general grants are NOT queried.
--   · Each check is isolated: a missing object reports UNREADABLE instead of
--     aborting the whole run.
--
-- HOW TO RUN (owner/DBA, in the authorized window)
--   psql "$PRODUCTION_DB_URL" -v ON_ERROR_STOP=1 -f PHOTO_P1_VERIFIER_READONLY.sql
--   Client notices are the output. `SET client_min_messages = notice` is set
--   below so they are not swallowed.
--
-- RESULT
--   Final notice: PHOTO_P1_VERIFIER_RESULT=PASS | FAIL | INCOMPLETE
--   PASS requires every check green. INCOMPLETE means something could not be
--   read and therefore cannot be approved.
-- ============================================================================

set client_min_messages = notice;

do $$
declare
  v_pass int := 0;
  v_fail int := 0;
  v_unread int := 0;
  v_detail text;
begin
  raise notice 'PHOTO_P1_VERIFIER_BEGIN target-check=fresh_session';

  -- ---------------------------------------------------------------- STORAGE
  begin
    if (select count(*) from storage.buckets
         where id in ('profile-original','profile-blurred')) = 2 then
      v_pass := v_pass + 1; raise notice 'PASS SB1 ambos buckets existen';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SB1 faltan buckets';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SB1 %', sqlerrm; end;

  begin
    if (select count(*) from storage.buckets
         where id in ('profile-original','profile-blurred') and public = false) = 2 then
      v_pass := v_pass + 1; raise notice 'PASS SB2 ambos buckets privados';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SB2 algun bucket es publico';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SB2 %', sqlerrm; end;

  begin
    if exists (select 1 from storage.buckets
                where id = 'profile-original' and public = false
                  and file_size_limit = 10485760
                  and allowed_mime_types @> array['image/jpeg','image/png','image/webp']::text[]) then
      v_pass := v_pass + 1; raise notice 'PASS SB3 profile-original config';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SB3 profile-original config';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SB3 %', sqlerrm; end;

  begin
    if exists (select 1 from storage.buckets
                where id = 'profile-blurred' and public = false
                  and file_size_limit = 4194304
                  and allowed_mime_types @> array['image/webp','image/jpeg']::text[]) then
      v_pass := v_pass + 1; raise notice 'PASS SB4 profile-blurred config';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SB4 profile-blurred config';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SB4 %', sqlerrm; end;

  begin
    if exists (select 1 from pg_policies
                where schemaname = 'storage' and tablename = 'objects'
                  and policyname = 'profile_original_owner_insert' and cmd = 'INSERT') then
      v_pass := v_pass + 1; raise notice 'PASS SB5 policy INSERT del dueno';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SB5 falta policy INSERT del dueno';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SB5 %', sqlerrm; end;

  begin
    if not exists (select 1 from pg_policies
                    where schemaname = 'storage' and tablename = 'objects'
                      and cmd in ('SELECT','ALL')
                      and (coalesce(qual,'') || coalesce(with_check,'')) ~ 'profile-(original|blurred)') then
      v_pass := v_pass + 1; raise notice 'PASS SB6 sin policy SELECT/ALL sobre buckets de foto';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SB6 hay policy SELECT/ALL sobre buckets de foto';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SB6 %', sqlerrm; end;

  begin
    if not exists (select 1 from pg_policies
                    where schemaname = 'storage' and tablename = 'objects'
                      and cmd in ('UPDATE','DELETE')
                      and (coalesce(qual,'') || coalesce(with_check,'')) ~ 'profile-(original|blurred)') then
      v_pass := v_pass + 1; raise notice 'PASS SB7 sin policy UPDATE/DELETE sobre buckets de foto';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SB7 hay policy UPDATE/DELETE sobre buckets de foto';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SB7 %', sqlerrm; end;

  -- ---------------------------------------------------------------- SCHEMA
  begin
    if (select count(*) from (values ('platform_settings'),('profile_photo_versions'),
                                      ('photo_reveal_requests'),('photo_reveal_events')) v(t)
         where to_regclass('public.' || v.t) is not null) = 4 then
      v_pass := v_pass + 1; raise notice 'PASS SC1 las 4 tablas P1 existen';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SC1 faltan tablas P1';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SC1 %', sqlerrm; end;

  begin
    if (select coalesce(array_agg(column_name::text order by column_name::text), '{}'::text[])
          from information_schema.columns
         where table_schema = 'public' and table_name = 'profile_photo_versions')
       = array['blurred_bucket','blurred_bytes','blurred_path','created_at','id',
               'original_bucket','original_bytes','original_mime','original_path',
               'process_error','profile_id','ready_at','retired_at','state','version_no']::text[] then
      v_pass := v_pass + 1; raise notice 'PASS SC2 columnas exactas de profile_photo_versions';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SC2 columnas de profile_photo_versions';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SC2 %', sqlerrm; end;

  begin
    if exists (select 1 from pg_indexes
                where schemaname = 'public' and indexname = 'profile_photo_one_ready') then
      v_pass := v_pass + 1; raise notice 'PASS SC3 indice profile_photo_one_ready';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SC3 falta profile_photo_one_ready';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SC3 %', sqlerrm; end;

  begin
    if exists (select 1 from pg_indexes
                where schemaname = 'public' and indexname = 'profile_photo_one_inflight') then
      v_pass := v_pass + 1; raise notice 'PASS SC4 indice profile_photo_one_inflight';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SC4 falta profile_photo_one_inflight';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SC4 %', sqlerrm; end;

  begin
    if exists (select 1 from pg_constraint
                where conrelid = 'public.profile_photo_versions'::regclass
                  and conname = 'ready_requires_derivative') then
      v_pass := v_pass + 1; raise notice 'PASS SC5 ready_requires_derivative';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SC5 falta ready_requires_derivative';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SC5 %', sqlerrm; end;

  begin
    if to_regclass('public.photo_reveal_events_id_seq') is not null
       and has_sequence_privilege('service_role','public.photo_reveal_events_id_seq','USAGE') then
      v_pass := v_pass + 1; raise notice 'PASS SC6 secuencia de eventos con USAGE';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SC6 secuencia de eventos';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SC6 %', sqlerrm; end;

  begin
    select value->>'revision' into v_detail
      from public.platform_settings where key = 'photo_rules';
    if v_detail = '2026-10-28' then
      v_pass := v_pass + 1; raise notice 'PASS SC7 photo_rules revision 2026-10-28';
    else
      v_fail := v_fail + 1; raise notice 'FAIL SC7 photo_rules revision=%', coalesce(v_detail,'NULL');
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE SC7 %', sqlerrm; end;

  -- -------------------------------------------------------------------- RLS
  begin
    if (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public'
           and c.relname in ('platform_settings','profile_photo_versions',
                             'photo_reveal_requests','photo_reveal_events')
           and c.relrowsecurity) = 4 then
      v_pass := v_pass + 1; raise notice 'PASS RL1 RLS habilitado en las 4 tablas P1';
    else
      v_fail := v_fail + 1; raise notice 'FAIL RL1 RLS no habilitado en las 4 tablas P1';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE RL1 %', sqlerrm; end;

  begin
    if not exists (select 1 from pg_policies
                    where schemaname = 'public'
                      and tablename in ('platform_settings','profile_photo_versions',
                                        'photo_reveal_requests','photo_reveal_events')) then
      v_pass := v_pass + 1; raise notice 'PASS RL2 sin policies de cliente en tablas P1 (fail-closed)';
    else
      v_fail := v_fail + 1; raise notice 'FAIL RL2 hay policies en tablas P1; revisar antes de aprobar';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE RL2 %', sqlerrm; end;

  begin
    if not exists (select 1 from pg_policies
                    where schemaname = 'public'
                      and tablename in ('platform_settings','profile_photo_versions',
                                        'photo_reveal_requests','photo_reveal_events')
                      and (roles::text[] && array['anon','public']::text[])) then
      v_pass := v_pass + 1; raise notice 'PASS RL3 ninguna policy P1 aplica a anon/public';
    else
      v_fail := v_fail + 1; raise notice 'FAIL RL3 policy P1 aplica a anon/public';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE RL3 %', sqlerrm; end;

  -- ----------------------------------------------------------------- GRANTS
  begin
    if has_table_privilege('service_role','public.platform_settings','SELECT,INSERT,UPDATE,DELETE')
       and has_table_privilege('service_role','public.profile_photo_versions','SELECT,INSERT,UPDATE,DELETE')
       and has_table_privilege('service_role','public.photo_reveal_requests','SELECT,INSERT,UPDATE,DELETE')
       and has_table_privilege('service_role','public.photo_reveal_events','SELECT,INSERT,UPDATE,DELETE') then
      v_pass := v_pass + 1; raise notice 'PASS GR1 service_role con DML en las 4 tablas';
    else
      v_fail := v_fail + 1; raise notice 'FAIL GR1 service_role sin DML completo';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE GR1 %', sqlerrm; end;

  begin
    if not has_table_privilege('anon','public.platform_settings','SELECT')
       and not has_table_privilege('anon','public.profile_photo_versions','SELECT')
       and not has_table_privilege('anon','public.photo_reveal_requests','SELECT')
       and not has_table_privilege('anon','public.photo_reveal_events','SELECT') then
      v_pass := v_pass + 1; raise notice 'PASS GR2 anon sin SELECT en tablas P1';
    else
      v_fail := v_fail + 1; raise notice 'FAIL GR2 anon puede leer tablas P1';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE GR2 %', sqlerrm; end;

  begin
    if not has_table_privilege('authenticated','public.profile_photo_versions','SELECT')
       and not has_table_privilege('authenticated','public.photo_reveal_requests','SELECT')
       and not has_table_privilege('authenticated','public.photo_reveal_events','SELECT') then
      v_pass := v_pass + 1; raise notice 'PASS GR3 authenticated sin SELECT en versiones/reveal';
    else
      v_fail := v_fail + 1; raise notice 'FAIL GR3 authenticated puede leer versiones/reveal';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE GR3 %', sqlerrm; end;

  begin
    if has_function_privilege('authenticated','public.photo_begin_upload(integer,text)','EXECUTE')
       and has_function_privilege('authenticated','public.photo_activate(uuid,uuid,text)','EXECUTE')
       and has_function_privilege('authenticated','public.photo_cancel(uuid,text)','EXECUTE')
       and has_function_privilege('authenticated','public.photo_get_operation(uuid)','EXECUTE') then
      v_pass := v_pass + 1; raise notice 'PASS GR4 cliente con las 4 RPC de ciclo de vida';
    else
      v_fail := v_fail + 1; raise notice 'FAIL GR4 cliente sin alguna RPC de ciclo de vida';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE GR4 %', sqlerrm; end;

  begin
    if not has_function_privilege('authenticated','public.photo_set_derivative(uuid,text,integer)','EXECUTE')
       and not has_function_privilege('authenticated','public.photo_fail(uuid,text)','EXECUTE')
       and not has_function_privilege('authenticated','public.photo_operation_vm(public.profile_photo_versions)','EXECUTE') then
      v_pass := v_pass + 1; raise notice 'PASS GR5 RPC de servicio cerradas al cliente';
    else
      v_fail := v_fail + 1; raise notice 'FAIL GR5 RPC de servicio ejecutable por cliente';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE GR5 %', sqlerrm; end;

  begin
    if not has_function_privilege('anon','public.photo_begin_upload(integer,text)','EXECUTE')
       and not has_function_privilege('anon','public.photo_activate(uuid,uuid,text)','EXECUTE')
       and not has_function_privilege('anon','public.photo_cancel(uuid,text)','EXECUTE')
       and not has_function_privilege('anon','public.photo_get_operation(uuid)','EXECUTE')
       and not has_function_privilege('anon','public.photo_get_rules()','EXECUTE')
       and not has_function_privilege('anon','public.photo_rules()','EXECUTE') then
      v_pass := v_pass + 1; raise notice 'PASS GR6 anon sin EXECUTE en RPC Photo';
    else
      v_fail := v_fail + 1; raise notice 'FAIL GR6 anon puede ejecutar RPC Photo';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE GR6 %', sqlerrm; end;

  -- -------------------------------------------------------------------- RPC
  begin
    if (select count(*) from (values
          ('public.photo_get_rules()'),
          ('public.photo_rules()'),
          ('public.photo_begin_upload(integer,text)'),
          ('public.photo_activate(uuid,uuid,text)'),
          ('public.photo_cancel(uuid,text)'),
          ('public.photo_get_operation(uuid)'),
          ('public.photo_operation_vm(public.profile_photo_versions)'),
          ('public.photo_set_derivative(uuid,text,integer)'),
          ('public.photo_fail(uuid,text)')) v(sig)
         where to_regprocedure(v.sig) is not null) = 9 then
      v_pass := v_pass + 1; raise notice 'PASS RP1 las 9 RPC P1 existen';
    else
      v_fail := v_fail + 1; raise notice 'FAIL RP1 faltan RPC P1';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE RP1 %', sqlerrm; end;

  begin
    if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                    where n.nspname = 'public'
                      and p.proname in ('photo_get_rules','photo_rules','photo_begin_upload',
                                        'photo_activate','photo_cancel','photo_get_operation',
                                        'photo_operation_vm','photo_set_derivative','photo_fail')
                      and (p.prosrc ilike '%is_eligible%' or p.prosrc ilike '%person_card%')) then
      v_pass := v_pass + 1; raise notice 'PASS RP2 P1 sin dependencias P2';
    else
      v_fail := v_fail + 1; raise notice 'FAIL RP2 una RPC P1 referencia P2';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE RP2 %', sqlerrm; end;

  -- ------------------------------------------------------------ WORKER REQ
  begin
    if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                where n.nspname = 'public' and p.proname = 'photo_activate'
                  and p.prosrc ilike '%photo_processing%') then
      v_pass := v_pass + 1; raise notice 'PASS WK1 photo_activate emite photo_processing';
    else
      v_fail := v_fail + 1; raise notice 'FAIL WK1 photo_activate sin pg_notify';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE WK1 %', sqlerrm; end;

  begin
    if has_function_privilege('service_role','public.photo_set_derivative(uuid,text,integer)','EXECUTE')
       and has_function_privilege('service_role','public.photo_fail(uuid,text)','EXECUTE') then
      v_pass := v_pass + 1; raise notice 'PASS WK2 service_role puede cerrar trabajos';
    else
      v_fail := v_fail + 1; raise notice 'FAIL WK2 service_role sin RPC de cierre';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE WK2 %', sqlerrm; end;

  begin
    if (select count(*) from public.platform_settings where key = 'photo_rules') = 1 then
      v_pass := v_pass + 1; raise notice 'PASS WK3 una sola fila photo_rules';
    else
      v_fail := v_fail + 1; raise notice 'FAIL WK3 photo_rules ausente o duplicado';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE WK3 %', sqlerrm; end;

  -- ---------------------------------------------------------- CONTROL DAMAGE
  begin
    if to_regclass('public.profiles') is not null and to_regclass('public.blocks') is not null then
      v_pass := v_pass + 1; raise notice 'PASS FX1 profiles y blocks intactos (existencia)';
    else
      v_fail := v_fail + 1; raise notice 'FAIL FX1 falta profiles o blocks';
    end if;
  exception when others then v_unread := v_unread + 1;
    raise notice 'UNREADABLE FX1 %', sqlerrm; end;

  raise notice 'PHOTO_P1_VERIFIER_COUNTS pass=% fail=% unreadable=%', v_pass, v_fail, v_unread;
  if v_fail = 0 and v_unread = 0 then
    raise notice 'PHOTO_P1_VERIFIER_RESULT=PASS';
  elsif v_unread > 0 then
    raise notice 'PHOTO_P1_VERIFIER_RESULT=INCOMPLETE';
  else
    raise notice 'PHOTO_P1_VERIFIER_RESULT=FAIL';
  end if;
end $$;

-- Behavioral checks are OUT OF SCOPE for this file. Proving that a third party
-- cannot read the original requires a real actor and a real object; that is the
-- E2E phase (P1G), not a catalog read.
