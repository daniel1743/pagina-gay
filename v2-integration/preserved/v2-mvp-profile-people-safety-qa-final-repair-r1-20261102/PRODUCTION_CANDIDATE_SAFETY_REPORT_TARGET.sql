-- ============================================================================
-- PRODUCTION_CANDIDATE — safety_report target validation
-- Gate: V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1 (2026-11-02)
--
-- NO APLICAR EN PRODUCTION DENTRO DE ESTE GATE.
-- Preparation only. Requisitos antes de aplicar:
--   1. QA_REPAIR_ONEPASTE.sql aplicado en QA y runner QA verde.
--   2. READ_ONLY_VERIFIER.sql ejecutado en Production: deben existir
--      reports(..., client_mutation_id), product_rules.report_categories,
--      profiles(profile_visible, access_restricted),
--      opin_posts(status, deleted_at), opin_comments(status, deleted_at),
--      messages(deleted_at, room_id), rooms(is_active, is_public),
--      private_messages(deleted_at, sender_id, conversation_id),
--      conversation_members(user_id, left_at).
--   3. Rollback capturado contra la definición real de Production.
--
-- Cambio: antes de insertar una denuncia, valida tipo, existencia y
-- visibilidad mínima del target. reporter sale SIEMPRE de auth.uid().
-- Mantiene firma, retorno jsonb, categoría, idempotencia y estado inicial.
-- Idempotente. Guard: aborta si detecta el marcador QA.
-- ============================================================================

begin;

do $$
begin
  if to_regclass('public.qa_r1_room_state') is not null then
    raise exception 'ABORT: QA marker detected. Use QA_REPAIR_ONEPASTE.sql, not the Production candidate.';
  end if;
end $$;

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

  if p_target_type = 'profile' then
    if p_target_id = v_actor then
      raise exception 'INVALID_INPUT: no puedes denunciarte a ti mismo';
    end if;
    if not exists (
      select 1
        from public.profiles p
       where p.id = p_target_id
         and coalesce(p.profile_visible, false)
         and not coalesce(p.access_restricted, false)
    ) then
      raise exception 'INVALID_INPUT: target profile not found or not visible';
    end if;

  elsif p_target_type = 'opin' then
    if not exists (
      select 1
        from public.opin_posts p
       where p.id = p_target_id
         and p.deleted_at is null
         and coalesce(p.status, '') not in ('deleted','hidden')
    ) then
      raise exception 'INVALID_INPUT: target opin not found or not visible';
    end if;

  elsif p_target_type = 'comment' then
    if not exists (
      select 1
        from public.opin_comments c
       where c.id = p_target_id
         and c.deleted_at is null
         and coalesce(c.status, '') not in ('deleted','hidden')
    ) then
      raise exception 'INVALID_INPUT: target comment not found or not visible';
    end if;

  elsif p_target_type = 'message' then
    if not exists (
      select 1
        from public.messages m
        join public.rooms r on r.id = m.room_id
       where m.id = p_target_id
         and m.deleted_at is null
         and coalesce(r.is_active, false)
         and coalesce(r.is_public, false)
    ) and not exists (
      select 1
        from public.private_messages pm
       where pm.id = p_target_id
         and pm.deleted_at is null
         and (
           pm.sender_id = v_actor
           or exists (
             select 1
               from public.conversation_members cm
              where cm.conversation_id = pm.conversation_id
                and cm.user_id = v_actor
                and cm.left_at is null
           )
         )
    ) then
      raise exception 'INVALID_INPUT: target message not found or not visible';
    end if;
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

do $$
declare
  v_def text := pg_get_functiondef('public.safety_report(text,uuid,text,text,text)'::regprocedure);
begin
  if position('target profile not found or not visible' in v_def) = 0
     or position('target opin not found or not visible' in v_def) = 0
     or position('target comment not found or not visible' in v_def) = 0
     or position('target message not found or not visible' in v_def) = 0 then
    raise exception 'PRODUCTION_CANDIDATE: safety_report sin validación completa de targets';
  end if;
  if has_function_privilege('anon', 'public.safety_report(text,uuid,text,text,text)', 'EXECUTE') then
    raise exception 'PRODUCTION_CANDIDATE: anon conserva EXECUTE de safety_report';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';
