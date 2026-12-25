-- ----------------------------------------------------------------------------
-- Etapa 2 registrada
-- ----------------------------------------------------------------------------
insert into pg_temp.r1_onepaste_stage (stage, pass, fail, skip)
select 'VERIFIER_PRE',
       count(*) filter (where status = 'PASS'),
       count(*) filter (where status = 'FAIL'),
       count(*) filter (where status = 'SKIP')
  from pg_temp.r1_verify
on conflict (stage) do update
   set pass = excluded.pass,
       fail = excluded.fail,
       skip = excluded.skip;

do $$
declare
  r record;
begin
  select * into r from pg_temp.r1_onepaste_stage where stage = 'VERIFIER_PRE';
  raise notice 'ONEPASTE_STAGE_VERIFIER_PRE: pass=% fail=% skip=%', r.pass, r.fail, r.skip;
end $$;


-- ============================================================================
-- ETAPA 3 · FIXTURES
-- Esperado: COMMIT
-- ============================================================================
