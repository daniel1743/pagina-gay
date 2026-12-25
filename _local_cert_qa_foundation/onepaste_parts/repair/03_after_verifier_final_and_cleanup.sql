-- ----------------------------------------------------------------------------
-- Etapa 3 registrada
-- ----------------------------------------------------------------------------
insert into pg_temp.r1_onepaste_stage (stage, pass, fail, skip)
select 'VERIFIER_FINAL',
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
  select * into r from pg_temp.r1_onepaste_stage where stage = 'VERIFIER_FINAL';
  raise notice 'REPAIR_STAGE_VERIFIER_FINAL: pass=% fail=% skip=%', r.pass, r.fail, r.skip;
end $$;


-- ============================================================================
-- ETAPA 4 · FIXTURE CLEANUP
--
-- Sólo se ejecuta si PROOFS y VERIFIER final pasaron y la reparación quedó
-- cumplida. Borra EXCLUSIVAMENTE filas creadas por FIXTURES.sql, identificadas
-- por su import_batch y por los dos UUID fijos de usuario sintético.
--
-- NO borra: esquema, columnas, ledger (tabla), políticas RLS, sala principal,
-- otras salas, qa_r1_room_state, qa_r1_policy_backup ni contenido histórico real.
-- ============================================================================
do $$
declare
  v_certified boolean;
  v_m int := 0;
  v_o int := 0;
  v_c int := 0;
  v_l int := 0;
  v_r int := 0;
  v_u int := 0;
begin
  select coalesce(max(pass) filter (where stage = 'PROOFS'), 0) >= 19
     and coalesce(max(fail) filter (where stage = 'PROOFS'), 1) = 0
     and coalesce(max(fail) filter (where stage = 'VERIFIER_FINAL'), 1) = 0
     and coalesce(max(pass) filter (where stage = 'VERIFIER_FINAL'), 0) >= 38
    into v_certified
    from pg_temp.r1_onepaste_stage;

  if not coalesce(v_certified, false) then
    insert into pg_temp.r1_onepaste_stage (stage, pass, fail, skip)
    values ('CLEANUP', 0, 1, 0)
    on conflict (stage) do update
       set pass = excluded.pass, fail = excluded.fail, skip = excluded.skip;

    raise notice 'REPAIR_STAGE_CLEANUP: SKIPPED (reparación incompleta, no se borra nada)';
    return;
  end if;

  delete from public.opin_comments where import_batch like 'fixtures-r1%';
  get diagnostics v_c = row_count;

  delete from public.opin_posts where import_batch like 'fixtures-r1%';
  get diagnostics v_o = row_count;

  delete from public.messages where import_batch like 'fixtures-r1%';
  get diagnostics v_m = row_count;

  delete from public.import_ledger where import_batch like 'fixtures-r1%';
  get diagnostics v_l = row_count;

  -- Recibos de onboarding de los usuarios sintéticos. Van ANTES que
  -- auth.users: la FK cuelga de profiles, y el orden explícito no depende
  -- del cascado. Sólo toca los dos UUID fijos.
  delete from public.onboarding_policy_receipts
   where user_id in ('11111111-1111-4111-8111-111111111111',
                     '22222222-2222-4222-8222-222222222222');
  get diagnostics v_r = row_count;

  -- UUID fijos creados por FIXTURES.sql. El borrado en cascada retira sus
  -- profiles, profile_photo_versions, onboarding_completions y recibos.
  delete from auth.users
   where id in ('11111111-1111-4111-8111-111111111111',
                '22222222-2222-4222-8222-222222222222');
  get diagnostics v_u = row_count;

  insert into pg_temp.r1_onepaste_stage (stage, pass, fail, skip)
  values ('CLEANUP', 1, 0, 0)
  on conflict (stage) do update
     set pass = excluded.pass, fail = excluded.fail, skip = excluded.skip;

  raise notice 'REPAIR_STAGE_CLEANUP: comments=% posts=% messages=% ledger=% receipts=% auth_users=%',
    v_c, v_o, v_m, v_l, v_r, v_u;
end $$;


-- ============================================================================
-- ETAPA 5 · POST-CLEANUP VERIFIER
--
-- Prueba dos cosas a la vez:
--   a) los fixtures sintéticos quedaron en CERO
--   b) la foundation QA sigue exactamente igual (esquema, RLS, ledger, salas)
--
-- No escribe en el esquema: sólo lee catálogo y datos.
-- ============================================================================
