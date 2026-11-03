-- ----------------------------------------------------------------------------
-- Etapa 4 registrada
-- ----------------------------------------------------------------------------
insert into pg_temp.r1_onepaste_stage (stage, pass, fail, skip)
select 'PROOFS',
       count(*) filter (where status = 'PASS'),
       count(*) filter (where status = 'FAIL'),
       count(*) filter (where status = 'SKIP')
  from pg_temp.r1_proof
on conflict (stage) do update
   set pass = excluded.pass,
       fail = excluded.fail,
       skip = excluded.skip;

do $$
declare
  r record;
begin
  select * into r from pg_temp.r1_onepaste_stage where stage = 'PROOFS';
  raise notice 'ONEPASTE_STAGE_PROOFS: pass=% fail=% skip=%', r.pass, r.fail, r.skip;
end $$;


-- ============================================================================
-- ETAPA 5 · VERIFIER READ-ONLY (final)
-- Esperado: R1_VERIFY_PASS: 38 comprobaciones (0 SKIP)
-- ============================================================================
