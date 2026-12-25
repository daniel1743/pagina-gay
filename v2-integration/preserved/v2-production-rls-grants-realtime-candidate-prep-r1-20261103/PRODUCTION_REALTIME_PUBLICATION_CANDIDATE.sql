-- ============================================================================
-- CHACTIVO V2 — PRODUCTION REALTIME PUBLICATION CANDIDATE
-- GATE: V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
-- STEP: P05 (después de P04; antes de P06)
-- MODE: CANDIDATE_SQL_ONLY — NO EJECUTADO — NO PRODUCTION CONTACT
--
-- AÑADE SÓLO: public.messages a la publication `supabase_realtime`.
--
-- POR QUÉ SÓLO messages
--   El chat de la sala Principal usa `postgres_changes` sobre `messages`
--   (INSERT y UPDATE filtrados por room_id) en
--   src/services/supabaseChatService.js:295-331. Es la única tabla cuyo
--   Realtime es requisito funcional del MVP Principal y cuyo RLS/grants
--   quedan certificados por P04.
--
-- NO AÑADE
--   - message_reactions: el frontend se suscribe, pero su RLS no tiene
--     certificación QA equivalente; queda DEFERRED y nombrada como gap.
--   - blocks: el frontend se suscribe, pero no es requisito del chat MVP y
--     su DELETE filtrado exigiría REPLICA IDENTITY FULL, no certificado.
--   - notifications, room_presence, private_messages,
--     private_message_receipts, conversations, private_typing: fuera del MVP
--     Principal o no certificados.
--   - Ninguna tabla V2.1.
--
-- PRECONDICIONES
--   P04 aplicado y verificado (messages RLS + SELECT authenticated + policy
--   messages_select_public). La publication `supabase_realtime` existe y NO
--   es FOR ALL TABLES.
--
-- FAIL-CLOSED
--   - Si la publication no existe, ABORTA.
--   - Si es FOR ALL TABLES, ABORTA: publica todas las tablas, incluidas las
--     diferidas, y exige revisión manual.
--   - Si messages no tiene RLS/policy/grant, ABORTA.
--   - Si messages ya es miembro, NO duplica: no-op.
--   - Todo en una transacción.
--
-- NO CONTIENE: fixtures, datos, QA, secretos, DDL de tablas, RLS, grants,
--              replica identity, Storage.
-- ============================================================================

begin;

do $$
declare
  v_pub_exists boolean;
  v_pub_all boolean;
  v_member boolean;
begin
  select exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    into v_pub_exists;
  if not v_pub_exists then
    raise exception 'P05_ABORT[publication supabase_realtime missing]';
  end if;

  select puballtables into v_pub_all
    from pg_publication where pubname = 'supabase_realtime';
  if coalesce(v_pub_all, false) then
    raise exception 'P05_ABORT[supabase_realtime is FOR ALL TABLES; manual review required]';
  end if;

  if to_regclass('public.messages') is null then
    raise exception 'P05_ABORT[missing public.messages]';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'messages' and c.relrowsecurity
  ) then
    raise exception 'P05_ABORT[messages RLS not enabled; apply P04 first]';
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'messages'
       and policyname = 'messages_select_public' and cmd = 'r'
       and 'authenticated' = any (roles)
  ) then
    raise exception 'P05_ABORT[messages_select_public missing; apply P04 first]';
  end if;
  if not has_table_privilege('authenticated', 'public.messages', 'SELECT') then
    raise exception 'P05_ABORT[authenticated lacks SELECT on messages; apply P04 first]';
  end if;

  select exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'messages'
  ) into v_member;

  if not v_member then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
end $$;

-- Postflight dentro de la transacción: si no quedó miembro, revierte todo.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'messages'
  ) then
    raise exception 'P05_POST_ABORT[messages is not a member of supabase_realtime]';
  end if;
end $$;

commit;

-- ============================================================================
-- FIN — NO EJECUTADO EN ESTE GATE
-- ============================================================================
