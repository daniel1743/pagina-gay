-- ============================================================================
-- CH-01 B01 — RLS RECURSION HOTFIX · EXECUTION PACKET (Supabase SQL Editor)
-- project_ref : uvggszuvxdrdbaaedqyr
-- hotfix      : 75E4F669936D020185976909721D60B1629BB547A66ECD18322083CB88696E65
-- rollback    : A8C76FD0644C9BC01FF5D88348A13E74BB49C41D55C87DE38B5B90D75EFA4FD7
-- window      : <= 10 minutes · single transaction · 1 function · 0 policies
-- ============================================================================
-- INSTRUCCIONES
--   1. Ejecutar STEP 0 y copiar el JSON "pre_state".
--   2. Ejecutar STEP 1 completo (BEGIN..COMMIT). Si algo falla, NO se commitea.
--   3. Ejecutar STEP 2 y copiar el JSON "post_state".
--   4. Enviar ambos JSON para certificar el delta (1 función / 0 en el resto).
--   5. STEP 3 (rollback) sólo si se ordena explícitamente.
-- ============================================================================

-- ── STEP 0 · PRE-STATE CAPTURE (read-only) ──────────────────────────────────
select jsonb_pretty(jsonb_build_object(
  'captured_at', now(),
  'function', (
    select jsonb_build_object(
      'name', p.proname,
      'args', pg_get_function_identity_arguments(p.oid),
      'returns', pg_get_function_result(p.oid),
      'secdef', p.prosecdef,
      'config', p.proconfig,
      'acl', p.proacl::text,
      'body_md5', md5(p.prosrc)
    )
    from pg_proc p
    where p.oid = 'public.is_conversation_member(uuid, uuid)'::regprocedure
  ),
  'policies', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'table', tablename, 'name', policyname, 'cmd', cmd, 'roles', roles,
      'qual', qual, 'check', with_check
    ) order by tablename, policyname), '[]'::jsonb)
    from pg_policies
    where schemaname = 'public'
      and policyname in (
        'conversations_member_select',
        'conversation_members_member_select',
        'private_messages_member_select',
        'private_messages_member_insert',
        'private_message_receipts_member_select'
      )
  ),
  'table_grants', (
    select coalesce(jsonb_agg(jsonb_build_object('rel', c.relname, 'acl', c.relacl::text) order by c.relname), '[]'::jsonb)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and c.relname in ('conversations', 'conversation_members', 'private_messages', 'private_message_receipts')
  )
)) as pre_state;

-- ── STEP 1 · APPLY + VERIFY (single transaction) ────────────────────────────
begin;

-- 1.1 Guarda de pre-estado: aborta si el remoto no está en el baseline certificado.
do $$
declare
  cur_secdef boolean;
  cur_cfg text[];
begin
  select p.prosecdef, p.proconfig into cur_secdef, cur_cfg
  from pg_proc p
  where p.oid = 'public.is_conversation_member(uuid, uuid)'::regprocedure;

  if cur_secdef is distinct from false then
    raise exception 'B01_PRE_STATE_MISMATCH: function is already SECURITY DEFINER';
  end if;
  if cur_cfg is distinct from array['search_path=public'] then
    raise exception 'B01_PRE_STATE_MISMATCH: unexpected search_path %', cur_cfg;
  end if;
end $$;

-- 1.2 Hotfix exacto (bytes del artefacto congelado)
create or replace function public.is_conversation_member(
  target_conversation_id uuid,
  target_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = coalesce(target_user_id, auth.uid())
      and cm.left_at is null
  )
  and (
    target_user_id is null
    or target_user_id = auth.uid()
    or exists (
      select 1
      from public.conversation_members self_m
      where self_m.conversation_id = target_conversation_id
        and self_m.user_id = auth.uid()
        and self_m.left_at is null
    )
  );
$$;

revoke all on function public.is_conversation_member(uuid, uuid) from public, anon;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated, service_role;

-- 1.3 Post-verificación dentro de la MISMA transacción (aborta y revierte si falla)
do $$
declare
  v_secdef boolean;
  v_cfg text[];
  v_acl_public boolean;
  v_policies integer;
begin
  select p.prosecdef, p.proconfig into v_secdef, v_cfg
  from pg_proc p
  where p.oid = 'public.is_conversation_member(uuid, uuid)'::regprocedure;

  if v_secdef is not true then
    raise exception 'B01_POST_VERIFY_FAILED: not SECURITY DEFINER';
  end if;
  if v_cfg is distinct from array['search_path=public, pg_temp'] then
    raise exception 'B01_POST_VERIFY_FAILED: search_path=%', v_cfg;
  end if;
  if has_function_privilege('anon', 'public.is_conversation_member(uuid, uuid)', 'EXECUTE') then
    raise exception 'B01_POST_VERIFY_FAILED: anon still has EXECUTE';
  end if;
  if not has_function_privilege('authenticated', 'public.is_conversation_member(uuid, uuid)', 'EXECUTE') then
    raise exception 'B01_POST_VERIFY_FAILED: authenticated lost EXECUTE';
  end if;
  if not has_function_privilege('service_role', 'public.is_conversation_member(uuid, uuid)', 'EXECUTE') then
    raise exception 'B01_POST_VERIFY_FAILED: service_role lost EXECUTE';
  end if;

  select exists (
    select 1
    from aclexplode((select proacl from pg_proc where oid = 'public.is_conversation_member(uuid, uuid)'::regprocedure)) a
    where a.grantee = 0 and a.privilege_type = 'EXECUTE'
  ) into v_acl_public;
  if v_acl_public then
    raise exception 'B01_POST_VERIFY_FAILED: PUBLIC still has EXECUTE';
  end if;

  select count(*) into v_policies
  from pg_policies
  where schemaname = 'public'
    and policyname in (
      'conversations_member_select',
      'conversation_members_member_select',
      'private_messages_member_select',
      'private_messages_member_insert',
      'private_message_receipts_member_select'
    );
  if v_policies <> 5 then
    raise exception 'B01_POST_VERIFY_FAILED: expected 5 policies, found %', v_policies;
  end if;
end $$;

commit;

-- ── STEP 2 · POST-STATE CAPTURE (read-only) ─────────────────────────────────
select jsonb_pretty(jsonb_build_object(
  'captured_at', now(),
  'function', (
    select jsonb_build_object(
      'name', p.proname,
      'args', pg_get_function_identity_arguments(p.oid),
      'returns', pg_get_function_result(p.oid),
      'secdef', p.prosecdef,
      'config', p.proconfig,
      'acl', p.proacl::text,
      'body_md5', md5(p.prosrc)
    )
    from pg_proc p
    where p.oid = 'public.is_conversation_member(uuid, uuid)'::regprocedure
  ),
  'policies', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'table', tablename, 'name', policyname, 'cmd', cmd, 'roles', roles,
      'qual', qual, 'check', with_check
    ) order by tablename, policyname), '[]'::jsonb)
    from pg_policies
    where schemaname = 'public'
      and policyname in (
        'conversations_member_select',
        'conversation_members_member_select',
        'private_messages_member_select',
        'private_messages_member_insert',
        'private_message_receipts_member_select'
      )
  ),
  'table_grants', (
    select coalesce(jsonb_agg(jsonb_build_object('rel', c.relname, 'acl', c.relacl::text) order by c.relname), '[]'::jsonb)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and c.relname in ('conversations', 'conversation_members', 'private_messages', 'private_message_receipts')
  )
)) as post_state;

-- ── STEP 3 · ROLLBACK (sólo si se ordena explícitamente) ────────────────────
-- Equivalente byte-a-byte a CH01_B01_RLS_RECURSION_HOTFIX_ROLLBACK.sql
-- begin;
-- create or replace function public.is_conversation_member(
--   target_conversation_id uuid,
--   target_user_id uuid
-- )
-- returns boolean
-- language sql
-- stable
-- security invoker
-- set search_path = public
-- as $$
--   select exists (
--     select 1
--     from public.conversation_members cm
--     where cm.conversation_id = target_conversation_id
--       and cm.user_id = coalesce(target_user_id, auth.uid())
--       and cm.left_at is null
--   );
-- $$;
-- grant execute on function public.is_conversation_member(uuid, uuid) to public;
-- grant execute on function public.is_conversation_member(uuid, uuid) to anon;
-- grant execute on function public.is_conversation_member(uuid, uuid) to authenticated;
-- grant execute on function public.is_conversation_member(uuid, uuid) to service_role;
-- commit;

