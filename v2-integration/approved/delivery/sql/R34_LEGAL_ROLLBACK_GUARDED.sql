-- CHACTIVO V2 · R34 · ROLLBACK GUARDADO
-- Nunca ejecutar automáticamente. Requiere autorización explícita.
-- Se niega si existe cualquier recibo o versión legal declarada.

begin;

do $guard$
begin
  if to_regclass('public.legal_acceptances') is null
     or to_regclass('public.legal_documents') is null then
    raise exception 'ROLLBACK_ABORT: legal receipt objects are not both present';
  end if;
  if exists (select 1 from public.legal_acceptances limit 1) then
    raise exception 'ROLLBACK_ABORT: legal evidence exists; preserve receipts';
  end if;
  if exists (select 1 from public.legal_documents where current_version is not null) then
    raise exception 'ROLLBACK_ABORT: a legal version is declared';
  end if;
end $guard$;

revoke all on function public.legal_acceptance_state() from authenticated, service_role;
revoke all on function public.legal_accept_document(text, text, text) from authenticated, service_role;
drop function public.legal_acceptance_state();
drop function public.legal_accept_document(text, text, text);
drop policy if exists legal_acceptances_owner_read on public.legal_acceptances;
drop policy if exists legal_documents_authenticated_read on public.legal_documents;
drop table public.legal_acceptances;
drop table public.legal_documents;

commit;
