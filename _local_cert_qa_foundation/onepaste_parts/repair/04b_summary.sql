
-- ============================================================================
-- RESULTADO FINAL (reparación)
-- ============================================================================
delete from pg_temp.r1_onepaste_out;

insert into pg_temp.r1_onepaste_out (ord, k, v)
with s as (
  select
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
select 1, 'REPAIR_RESULT', 'COMMITTED' from g
union all select 2, 'FIXTURES_RESULT', 'COMMITTED' from g
union all select 3, 'PROOFS_PASS_COUNT', g.proofs_pass::text from g
union all select 4, 'PROOFS_FAIL_COUNT', g.proofs_fail::text from g
union all select 5, 'VERIFIER_PASS_COUNT', g.ver_pass::text from g
union all select 6, 'VERIFIER_FAIL_COUNT', g.ver_fail::text from g
union all select 7, 'PRINCIPAL_ACTIVE',
  case when g.principal_ok then 'YES' else 'NO' end from g
union all select 8, 'OTHER_ROOMS_INACTIVE',
  case when g.others_inactive then 'YES' else 'NO' end from g
union all select 9, 'ANON_PARTICIPATION_BLOCKED',
  case when g.anon_priv_ok and g.anon_proof_ok then 'YES' else 'NO' end from g
union all select 10, 'INELIGIBLE_PARTICIPATION_BLOCKED',
  case when g.ineligible_ok then 'YES' else 'NO' end from g
union all select 11, 'HISTORICAL_AUTHOR_SUPPORTED',
  case when g.historical_ok then 'YES' else 'NO' end from g
union all select 12, 'IMPORT_LEDGER_READY',
  case when g.ledger_ok then 'YES' else 'NO' end from g
union all select 13, 'FIXTURE_CLEANUP_RESULT',
  case when g.cleanup_ok then 'PASS' else 'FAIL' end from g
union all select 14, 'FIXTURE_ROWS_REMAINING', g.rem_total::text from g
union all select 15, 'FIXTURE_RECEIPTS_REMAINING', g.rem_receipts::text from g
union all select 16, 'FOUNDATION_PRESERVED_AFTER_CLEANUP',
  case when g.foundation_ok then 'YES' else 'NO' end from g
union all select 17, 'FINAL_VERDICT',
  case when g.proofs_fail = 0 and g.proofs_pass >= 19
            and g.ver_fail = 0 and g.ver_pass >= 38
            and g.principal_ok and g.others_inactive
            and g.anon_priv_ok and g.anon_proof_ok
            and g.ineligible_ok and g.historical_ok and g.ledger_ok
            and g.cleanup_ok and g.foundation_ok
       then 'V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIRED_CLEAN'
       else 'V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_PARTIAL'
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

  raise notice 'REPAIR_FINAL_VERDICT: %', v_verdict;

  if v_verdict like '%_REPAIRED_CLEAN' then
    raise notice 'REPAIR_OK: foundation intacta y fixtures eliminados. Pegar el resultado.';
  else
    raise notice 'REPAIR_PARTIAL: revisar las claves en NO/FAIL y el verificador post-cleanup.';
  end if;
end $$;

-- ============================================================================
-- FIN DEL REPAIR ONEPASTE.
-- QA queda con la FOUNDATION aplicada y SIN fixtures sintéticos ni recibos.
-- Rollback COMPLETO (emergencia, no limpieza normal), por separado:
--   QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_ROLLBACK.sql
-- ============================================================================
