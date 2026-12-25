-- ============================================================================
-- QA_ROLLBACK_REPAIR.sql
-- Gate: V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1
-- Target: lbabocnkvdxjuddbaarn (QA ONLY)
--
-- Revierte SÓLO los dos repairs de QA_REPAIR_ONEPASTE.sql:
--   1. grants de public.profiles al estado medido antes del repair;
--   2. definición original de public.safety_report(...).
--
-- IMPORTANTE: reabre la lectura directa de email y el target inexistente.
-- Es una medida de emergencia, no un estado recomendado.
-- ============================================================================

begin;

do $$
begin
  if to_regclass('public.qa_r1_room_state') is null then
    raise exception 'ABORT: QA marker public.qa_r1_room_state not found. Refusing to run outside lbabocnkvdxjuddbaarn.';
  end if;
  if not exists (select 1 from public.qa_r1_room_state where room_id like 'qa-room-%') then
    raise exception 'ABORT: QA marker rows not found. Refusing to run.';
  end if;
end $$;

-- 1. Foto QA anterior: SELECT de tabla (incluía email) + UPDATE(display_name).
revoke all privileges on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;

-- 2. Definición original de safety_report (sin validación de target).
create or replace function public.safety_report(
  p_target_type text,
  p_target_id uuid,
  p_category text,
  p_details text,
  p_client_mutation_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor       uuid := auth.uid();
  v_categories  text[];
  v_row         public.reports%rowtype;
  v_details     text := left(btrim(coalesce(p_details, '')), 2000);
  v_target_user uuid;
begin
  if v_actor is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_target_type is null or p_target_type not in ('profile','opin','comment','message') then
    raise exception 'INVALID_INPUT: target_type';
  end if;

  if p_target_id is null then
    raise exception 'INVALID_INPUT: target_id';
  end if;

  select report_categories into v_categories
    from public.product_rules where is_active;

  if v_categories is null or not (p_category = any (v_categories)) then
    raise exception 'INVALID_INPUT: categoria no declarada en product_rules';
  end if;

  if p_client_mutation_id is null or char_length(btrim(p_client_mutation_id)) between 0 and 7 then
    raise exception 'INVALID_INPUT: client_mutation_id';
  end if;

  v_target_user := case when p_target_type = 'profile' then p_target_id else null end;

  insert into public.reports (
    reporter_id, target_type, target_id, target_user_id,
    category, details, client_mutation_id
  ) values (
    v_actor, p_target_type, p_target_id, v_target_user,
    p_category, v_details, btrim(p_client_mutation_id)
  )
  on conflict (reporter_id, client_mutation_id)
    where client_mutation_id is not null
  do update set
    target_type  = excluded.target_type,
    target_id    = excluded.target_id,
    target_user_id = excluded.target_user_id,
    category     = excluded.category,
    details      = excluded.details
  returning * into v_row;

  return jsonb_build_object(
    'id',        v_row.id,
    'createdAt', v_row.created_at,
    'status',    public.safety_report_status(v_row.status)
  );
end;
$$;

revoke all on function public.safety_report(text, uuid, text, text, text) from public, anon;
grant execute on function public.safety_report(text, uuid, text, text, text) to authenticated, service_role;

commit;

notify pgrst, 'reload schema';

-- Post-rollback esperado: PROFILE_AUTHENTICATED_PRIVATE_READ_DENIED vuelve a
-- FAIL y REPORT_INVALID_TARGET_DENIED vuelve a FAIL. No usar como estado final.
