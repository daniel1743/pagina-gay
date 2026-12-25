-- Local-only harness step (NOT a deliverable, NOT for QA).
--
-- Reproduce the EXACT residual state the QA run left behind on 2026-10-31:
-- the foundation is applied and FIXTURES ran with the OLD file, which
--   * never wrote a row into public.onboarding_policy_receipts, and
--   * hardcoded profiles.age_rule_version = '2026-10-28'
--     (the policy version, not the age-rule version '18_PLUS_V1').
--
-- Running the repaired FIXTURES and then undoing exactly those two effects
-- yields the same rows QA has today: 20/10/2/32 fixture rows, 0 receipts,
-- U1 ineligible (age=false, policy=false) with auth_confirmation=true and
-- photo ready. Nothing else is touched.
begin;

delete from public.onboarding_policy_receipts
 where user_id in ('11111111-1111-4111-8111-111111111111',
                   '22222222-2222-4222-8222-222222222222');

update public.profiles
   set age_rule_version = '2026-10-28'
 where id in ('11111111-1111-4111-8111-111111111111',
              '22222222-2222-4222-8222-222222222222');

commit;

-- Residual state measurements, for the evidence log.
\echo '--- RESIDUAL QA STATE (expected 20/10/2/32/0) ---'
select 'messages'      as k, count(*) as n from public.messages      where import_batch = 'fixtures-r1-messages'
union all
select 'opin_posts',         count(*) from public.opin_posts         where import_batch = 'fixtures-r1-opin'
union all
select 'opin_comments',      count(*) from public.opin_comments      where import_batch = 'fixtures-r1-comments'
union all
select 'import_ledger',      count(*) from public.import_ledger      where import_batch like 'fixtures-r1%'
union all
select 'policy_receipts',    count(*) from public.onboarding_policy_receipts
 where user_id in ('11111111-1111-4111-8111-111111111111',
                   '22222222-2222-4222-8222-222222222222')
union all
select 'auth_users',         count(*) from auth.users
 where id in ('11111111-1111-4111-8111-111111111111',
              '22222222-2222-4222-8222-222222222222');

\echo '--- ELIGIBILITY + REQUIREMENT STATE (expected: U1 not eligible) ---'
select p.id, p.age_rule_version,
       public.is_eligible(p.id) as is_eligible
  from public.profiles p
 where p.id in ('11111111-1111-4111-8111-111111111111',
                '22222222-2222-4222-8222-222222222222')
 order by p.id;
