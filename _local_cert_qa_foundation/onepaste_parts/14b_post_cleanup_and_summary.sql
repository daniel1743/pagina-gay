-- ============================================================================
-- ETAPA 7 · POST-CLEANUP VERIFIER
--
-- Prueba dos cosas a la vez:
--   a) los fixtures sintéticos quedaron en CERO
--   b) la foundation QA sigue exactamente igual (esquema, RLS, ledger, salas)
--
-- No escribe en el esquema: sólo lee catálogo y datos.
-- ============================================================================
create temp table if not exists pg_temp.r1_clean (
  n      serial,
  name   text,
  status text,
  detail text
) on commit preserve rows;

truncate pg_temp.r1_clean;

create or replace function pg_temp.r1_c(p_name text, p_ok boolean, p_detail text default null)
returns void
language plpgsql
as $$
begin
  insert into pg_temp.r1_clean (name, status, detail)
  values (p_name, case when p_ok then 'PASS' else 'FAIL' end, p_detail);
end $$;

do $$
declare
  v_n   int;
  v_ok  boolean;
  v_t   text;
begin
  -- -----------------------------------------------------------------------
  -- a) Fixtures sintéticos: CERO
  -- -----------------------------------------------------------------------
  select count(*) into v_n
    from auth.users
   where id in ('11111111-1111-4111-8111-111111111111',
                '22222222-2222-4222-8222-222222222222')
      or email like 'qa+r1-%@example.invalid';
  perform pg_temp.r1_c('fixture_auth_users_0', v_n = 0, format('rows=%s', v_n));

  select count(*) into v_n
    from public.profiles
   where id in ('11111111-1111-4111-8111-111111111111',
                '22222222-2222-4222-8222-222222222222')
      or username = 'Anónimo histórico';
  perform pg_temp.r1_c('fixture_profiles_0', v_n = 0, format('rows=%s', v_n));

  select count(*) into v_n
    from public.messages
   where import_batch like 'fixtures-r1%'
      or legacy_message_id like 'fixtures/%';
  perform pg_temp.r1_c('fixture_messages_0', v_n = 0, format('rows=%s', v_n));

  select count(*) into v_n
    from public.opin_posts
   where import_batch like 'fixtures-r1%'
      or legacy_post_id like 'fixtures/%';
  perform pg_temp.r1_c('fixture_opin_posts_0', v_n = 0, format('rows=%s', v_n));

  select count(*) into v_n
    from public.opin_comments
   where import_batch like 'fixtures-r1%'
      or legacy_comment_id like 'fixtures/%';
  perform pg_temp.r1_c('fixture_opin_comments_0', v_n = 0, format('rows=%s', v_n));

  select count(*) into v_n
    from public.import_ledger
   where import_batch like 'fixtures-r1%';
  perform pg_temp.r1_c('fixture_ledger_0', v_n = 0, format('rows=%s', v_n));

  select count(*) into v_n
    from public.onboarding_policy_receipts
   where user_id in ('11111111-1111-4111-8111-111111111111',
                     '22222222-2222-4222-8222-222222222222');
  perform pg_temp.r1_c('fixture_policy_receipts_0', v_n = 0, format('rows=%s', v_n));

  -- -----------------------------------------------------------------------
  -- b) Foundation: sigue presente
  -- -----------------------------------------------------------------------
  v_ok := exists (select 1 from information_schema.columns
                   where table_schema='public' and table_name='messages'
                     and column_name='legacy_source' and data_type='text')
          and exists (select 1 from information_schema.columns
                   where table_schema='public' and table_name='messages'
                     and column_name='legacy_message_id' and data_type='text')
          and exists (select 1 from information_schema.columns
                   where table_schema='public' and table_name='messages'
                     and column_name='historical_author' and data_type='jsonb')
          and exists (select 1 from information_schema.columns
                   where table_schema='public' and table_name='messages'
                     and column_name='reply_to_id' and data_type='uuid');
  perform pg_temp.r1_c('foundation_messages_columns', v_ok);

  v_ok := exists (select 1 from information_schema.columns
                   where table_schema='public' and table_name='messages'
                     and column_name='author_id' and is_nullable='YES');
  perform pg_temp.r1_c('foundation_messages_author_nullable', v_ok);

  v_ok := exists (select 1 from pg_constraint
                   where conname='messages_author_or_snapshot_ck'
                     and conrelid='public.messages'::regclass and convalidated)
          and exists (select 1 from pg_constraint
                   where conname='messages_legacy_pair_ck'
                     and conrelid='public.messages'::regclass and convalidated);
  perform pg_temp.r1_c('foundation_historical_author_model', v_ok);

  v_ok := exists (select 1 from information_schema.columns
                   where table_schema='public' and table_name='opin_posts'
                     and column_name='legacy_source' and data_type='text')
          and exists (select 1 from information_schema.columns
                   where table_schema='public' and table_name='opin_posts'
                     and column_name='legacy_post_id' and data_type='text')
          and exists (select 1 from information_schema.columns
                   where table_schema='public' and table_name='opin_posts'
                     and column_name='expires_at' and data_type='timestamp with time zone')
          and exists (select 1 from information_schema.columns
                   where table_schema='public' and table_name='opin_posts'
                     and column_name='is_historical' and data_type='boolean');
  perform pg_temp.r1_c('foundation_opin_columns', v_ok);

  v_ok := to_regclass('public.opin_comments') is not null
          and exists (select 1 from information_schema.columns
                       where table_schema='public' and table_name='opin_comments'
                         and column_name='content');
  perform pg_temp.r1_c('foundation_opin_comments_exists', v_ok);

  v_ok := to_regclass('public.import_ledger') is not null
          and exists (select 1 from pg_constraint
                       where conname='import_ledger_identity_uk'
                         and conrelid='public.import_ledger'::regclass);
  perform pg_temp.r1_c('foundation_import_ledger_exists', v_ok);

  -- Salas
  v_ok := exists (select 1 from public.rooms
                   where id = 'principal' and is_active and is_public);
  perform pg_temp.r1_c('foundation_principal_active', v_ok);

  select count(*) into v_n from public.rooms where is_active = true;
  perform pg_temp.r1_c('foundation_principal_only_active', v_n = 1, format('activas=%s', v_n));

  select count(*) into v_n from public.rooms where id <> 'principal';
  v_ok := v_n >= 1
          and not exists (
            select 1 from public.qa_r1_room_state s
             where s.existed = true
               and not exists (select 1 from public.rooms r where r.id = s.room_id));
  perform pg_temp.r1_c('foundation_other_rooms_preserved', v_ok, format('non_principal_rooms=%s', v_n));

  select count(*) into v_n from public.rooms where id <> 'principal' and is_active;
  perform pg_temp.r1_c('foundation_other_rooms_inactive', v_n = 0, format('activas_no_principal=%s', v_n));

  -- RLS
  select count(*) into v_n
    from pg_policy p
    join pg_class c on c.oid = p.polrelid
    join pg_namespace nsp on nsp.oid = c.relnamespace
   where nsp.nspname = 'public'
     and c.relname in ('messages','opin_posts','opin_comments','rooms')
     and (btrim(coalesce(pg_get_expr(p.polqual, p.polrelid),'')) = 'true'
          or btrim(coalesce(pg_get_expr(p.polwithcheck, p.polrelid),'')) = 'true');
  perform pg_temp.r1_c('foundation_rls_no_true_policies', v_n = 0, format('found=%s', v_n));

  select count(*) into v_n
    from pg_policies
   where schemaname = 'public'
     and tablename in ('messages','opin_posts','opin_comments')
     and policyname in ('messages_select_public','messages_insert_author',
                        'opin_posts_select_active','opin_posts_insert_author','opin_posts_update_author',
                        'opin_comments_select_visible','opin_comments_insert_author','opin_comments_update_author');
  perform pg_temp.r1_c('foundation_rls_expected_policies', v_n = 8, format('found=%s/8', v_n));

  select count(*) into v_n
    from pg_policies
   where schemaname = 'public'
     and tablename in ('messages','opin_posts','opin_comments','rooms')
     and ('anon' = any(roles) or 'public' = any(roles));
  perform pg_temp.r1_c('foundation_rls_anon_no_policies', v_n = 0, format('found=%s', v_n));

  v_ok := not has_table_privilege('anon', 'public.messages', 'INSERT')
          and not has_table_privilege('anon', 'public.messages', 'SELECT')
          and not has_table_privilege('anon', 'public.opin_posts', 'INSERT')
          and not has_table_privilege('anon', 'public.opin_comments', 'INSERT')
          and not has_table_privilege('anon', 'public.rooms', 'SELECT');
  perform pg_temp.r1_c('foundation_rls_anon_no_privileges', v_ok);

  v_ok := not has_table_privilege('authenticated', 'public.messages', 'UPDATE')
          and not has_table_privilege('authenticated', 'public.messages', 'DELETE');
  perform pg_temp.r1_c('foundation_historical_immutable', v_ok);

  v_ok := exists (select 1 from pg_policies
                   where schemaname='public' and tablename='messages'
                     and policyname='messages_insert_author'
                     and coalesce(with_check,'') ilike '%is_eligible%');
  perform pg_temp.r1_c('foundation_ineligible_participation_blocked', v_ok);

  v_ok := not exists (select 1 from pg_policies
                       where schemaname='public'
                         and tablename in ('messages','opin_posts','opin_comments')
                         and cmd in ('INSERT','ALL')
                         and ('anon' = any(roles) or 'public' = any(roles)));
  perform pg_temp.r1_c('foundation_anon_participation_blocked', v_ok);

  raise notice 'ONEPASTE_STAGE_POST_CLEANUP: pass=% fail=%',
    (select count(*) from pg_temp.r1_clean where status='PASS'),
    (select count(*) from pg_temp.r1_clean where status='FAIL');
end $$;

-- Resultado del verificador post-cleanup
select n, name, status, detail
  from pg_temp.r1_clean
 order by n;


-- ============================================================================
-- RESULTADO FINAL
-- ============================================================================
delete from pg_temp.r1_onepaste_out;

insert into pg_temp.r1_onepaste_out (ord, k, v)
with s as (
  select
    max(pass) filter (where stage = 'VERIFIER_PRE')   as ver_pre_pass,
    max(fail) filter (where stage = 'VERIFIER_PRE')   as ver_pre_fail,
    max(pass) filter (where stage = 'PROOFS')         as proofs_pass,
    max(fail) filter (where stage = 'PROOFS')         as proofs_fail,
    max(pass) filter (where stage = 'VERIFIER_FINAL') as ver_pass,
    max(fail) filter (where stage = 'VERIFIER_FINAL') as ver_fail,
    max(pass) filter (where stage = 'CLEANUP')        as cleanup_pass
  from pg_temp.r1_onepaste_stage
), c as (
  select
    (select count(*) from pg_temp.r1_clean)                    as clean_total,
    (select count(*) from pg_temp.r1_clean where status='FAIL') as clean_fail,
    (select count(*) from pg_temp.r1_clean
      where name like 'foundation_%')                          as found_total,
    (select count(*) from pg_temp.r1_clean
      where name like 'foundation_%' and status='PASS')        as found_pass,
    (select count(*) from public.messages
      where import_batch like 'fixtures-r1%'
         or legacy_message_id like 'fixtures/%')               as rem_messages,
    (select count(*) from public.opin_posts
      where import_batch like 'fixtures-r1%'
         or legacy_post_id like 'fixtures/%')                  as rem_posts,
    (select count(*) from public.opin_comments
      where import_batch like 'fixtures-r1%'
         or legacy_comment_id like 'fixtures/%')               as rem_comments,
    (select count(*) from public.import_ledger
      where import_batch like 'fixtures-r1%')                  as rem_ledger,
    (select count(*) from public.onboarding_policy_receipts
      where user_id in ('11111111-1111-4111-8111-111111111111',
                        '22222222-2222-4222-8222-222222222222')) as rem_receipts,
    (select count(*) from auth.users
      where id in ('11111111-1111-4111-8111-111111111111',
                   '22222222-2222-4222-8222-222222222222')
         or email like 'qa+r1-%@example.invalid')              as rem_auth_users,
    (select count(*) from public.profiles
      where id in ('11111111-1111-4111-8111-111111111111',
                   '22222222-2222-4222-8222-222222222222')
         or username = 'Anónimo histórico')                    as rem_profiles
), f as (
  select
    s.*, c.*,
    exists (select 1 from public.rooms
             where id = 'principal' and is_active and is_public) as principal_ok,
    not exists (select 1 from public.rooms
                 where id <> 'principal' and is_active)            as others_inactive,
    (c.rem_messages + c.rem_posts + c.rem_comments + c.rem_ledger
     + c.rem_receipts + c.rem_auth_users + c.rem_profiles)        as rem_total,
    (select count(*) from pg_temp.r1_verify
      where status = 'PASS'
        and name = 'anon_has_no_table_privileges') = 1             as anon_priv_ok,
    (select count(*) from pg_temp.r1_proof
      where status = 'PASS'
        and name = 'P06_anonymous_cannot_send_message') = 1        as anon_proof_ok,
    (select count(*) from pg_temp.r1_proof
      where status = 'PASS'
        and name in ('P07a_ineligible_cannot_send_message',
                     'P07b_ineligible_cannot_post_opin')) = 2      as ineligible_ok,
    (select count(*) from pg_temp.r1_proof
      where status = 'PASS'
        and name in ('P03_historical_author_creates_no_auth_user',
                     'P04b_historical_attribution_is_snapshot_only',
                     'P09_historical_opin_renders_without_account')) = 3 as historical_ok,
    (select count(*) from pg_temp.r1_verify
      where status = 'PASS'
        and name in ('import_ledger_exists_with_unique_identity',
                     'import_ledger_rls_enabled',
                     'import_ledger_no_client_access')) = 3        as ledger_ok
  from s, c
), g as (
  select
    f.*,
    (coalesce(f.cleanup_pass, 0) = 1
      and f.clean_total > 0
      and f.clean_fail = 0
      and f.rem_total = 0)                                          as cleanup_ok,
    (f.found_total > 0 and f.found_pass = f.found_total)            as foundation_ok
  from f
)
select 1, 'APPLY_RESULT', 'COMMITTED' from g
union all select 2, 'VERIFIER_PRE_FIXTURES_PASS_COUNT', g.ver_pre_pass::text from g
union all select 3, 'VERIFIER_PRE_FIXTURES_FAIL_COUNT', g.ver_pre_fail::text from g
union all select 4, 'FIXTURES_RESULT', 'COMMITTED' from g
union all select 5, 'PROOFS_PASS_COUNT', g.proofs_pass::text from g
union all select 6, 'PROOFS_FAIL_COUNT', g.proofs_fail::text from g
union all select 7, 'VERIFIER_PASS_COUNT', g.ver_pass::text from g
union all select 8, 'VERIFIER_FAIL_COUNT', g.ver_fail::text from g
union all select 9, 'PRINCIPAL_ACTIVE',
  case when g.principal_ok then 'YES' else 'NO' end from g
union all select 10, 'OTHER_ROOMS_INACTIVE',
  case when g.others_inactive then 'YES' else 'NO' end from g
union all select 11, 'ANON_PARTICIPATION_BLOCKED',
  case when g.anon_priv_ok and g.anon_proof_ok then 'YES' else 'NO' end from g
union all select 12, 'INELIGIBLE_PARTICIPATION_BLOCKED',
  case when g.ineligible_ok then 'YES' else 'NO' end from g
union all select 13, 'HISTORICAL_AUTHOR_SUPPORTED',
  case when g.historical_ok then 'YES' else 'NO' end from g
union all select 14, 'IMPORT_LEDGER_READY',
  case when g.ledger_ok then 'YES' else 'NO' end from g
union all select 15, 'FIXTURE_CLEANUP_RESULT',
  case when g.cleanup_ok then 'PASS' else 'FAIL' end from g
union all select 16, 'FIXTURE_ROWS_REMAINING', g.rem_total::text from g
union all select 17, 'FIXTURE_RECEIPTS_REMAINING', g.rem_receipts::text from g
union all select 18, 'FOUNDATION_PRESERVED_AFTER_CLEANUP',
  case when g.foundation_ok then 'YES' else 'NO' end from g
union all select 19, 'FINAL_VERDICT',
  case when g.proofs_fail = 0 and g.proofs_pass >= 19
            and g.ver_fail = 0 and g.ver_pass >= 38
            and g.ver_pre_fail = 0
            and g.principal_ok and g.others_inactive
            and g.anon_priv_ok and g.anon_proof_ok
            and g.ineligible_ok and g.historical_ok and g.ledger_ok
            and g.cleanup_ok and g.foundation_ok
       then 'V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_CERTIFIED_CLEAN'
       else 'V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_PARTIAL'
  end
  from g;

-- Resultado legible en el SQL Editor
select ord as "#", k as key, v as value
  from pg_temp.r1_onepaste_out
 order by ord;

do $$
declare
  v_verdict text;
begin
  select o.v into v_verdict
    from pg_temp.r1_onepaste_out o
   where o.k = 'FINAL_VERDICT';

  raise notice 'ONEPASTE_FINAL_VERDICT: %', v_verdict;

  if v_verdict like '%_CERTIFIED_CLEAN' then
    raise notice 'ONEPASTE_OK: foundation aplicada y fixtures eliminados. Pegar el resultado.';
  else
    raise notice 'ONEPASTE_PARTIAL: revisar las claves en NO/FAIL y el verificador post-cleanup.';
  end if;
end $$;

-- ============================================================================
-- FIN DEL ONEPASTE.
-- QA queda con la FOUNDATION aplicada y SIN fixtures sintéticos.
-- Rollback COMPLETO (emergencia, no limpieza normal), por separado:
--   QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_ROLLBACK.sql
-- ============================================================================
