-- ============================================================================
-- ROLLBACK PROTEGIDO (NO APLICADO) · R34 · SUSCRIPCIONES WEB PUSH
-- Proyecto objetivo: lbabocnkvdxjuddbaarn
-- ============================================================================

begin;

do $guard$
declare
  v_active bigint := 0;
begin
  if to_regclass('public.push_subscriptions') is null then
    return;
  end if;
  select count(*) into v_active from public.push_subscriptions where revoked_at is null;
  if v_active > 0 then
    raise exception 'ABORT_ROLLBACK: % active push subscriptions exist; revoke before dropping', v_active;
  end if;
end $guard$;

drop table if exists public.push_subscriptions;

commit;
