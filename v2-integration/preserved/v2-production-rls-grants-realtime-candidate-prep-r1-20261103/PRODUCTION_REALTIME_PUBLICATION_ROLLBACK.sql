-- ============================================================================
-- CHACTIVO V2 — PRODUCTION REALTIME PUBLICATION ROLLBACK
-- GATE: V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
-- STEP: P05 ROLLBACK
--
-- CLASIFICACIÓN: MANUAL_REVIEW_REQUIRED
--
-- POR QUÉ NO ES AUTOMÁTICO
--   `messages` pudo ser miembro de `supabase_realtime` antes de P05. Quitarla
--   sin saber el estado previo (captura P00) apagaría un canal que no abrió
--   este candidato. El rollback exige DOS confirmaciones:
--     set local v2.rollback_confirmation = 'AUTHORIZED_BY_OWNER';
--     set local v2.confirm_messages_was_added_by_p05 = 'YES';
--   Sólo entonces retira `messages`. No toca ninguna otra tabla.
--
-- NO hace: DROP TABLE, tocar RLS/grants, tocar message_reactions, blocks,
--          notifications, presence, private chat ni Storage.
-- ============================================================================

begin;

do $$
declare
  v_pub_all boolean;
begin
  if current_setting('v2.rollback_confirmation', true) is distinct from 'AUTHORIZED_BY_OWNER' then
    raise exception 'P05_ROLLBACK_ABORT[set v2.rollback_confirmation = AUTHORIZED_BY_OWNER]';
  end if;
  if current_setting('v2.confirm_messages_was_added_by_p05', true) is distinct from 'YES' then
    raise exception 'P05_ROLLBACK_ABORT[set v2.confirm_messages_was_added_by_p05 = YES after P00 review]';
  end if;

  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise exception 'P05_ROLLBACK_ABORT[publication supabase_realtime missing]';
  end if;
  select puballtables into v_pub_all
    from pg_publication where pubname = 'supabase_realtime';
  if coalesce(v_pub_all, false) then
    raise exception 'P05_ROLLBACK_ABORT[publication is FOR ALL TABLES; manual review required]';
  end if;

  if exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'messages'
  ) then
    execute 'alter publication supabase_realtime drop table public.messages';
  end if;
end $$;

commit;

-- ============================================================================
-- POST-ROLLBACK ESPERADO
--   messages: no member. Ninguna otra membresía cambia.
--   Si P00 demuestra que messages ya era miembro antes de P05, NO ejecutar
--   este rollback: se atribuiría al candidato un cambio que no hizo.
-- ============================================================================
