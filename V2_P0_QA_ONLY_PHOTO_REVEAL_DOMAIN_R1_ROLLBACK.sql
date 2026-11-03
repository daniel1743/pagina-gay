-- ============================================================================
-- ROLLBACK de V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1
-- QA lbabocnkvdxjuddbaarn — sólo tras autorización explícita del owner.
-- NO toca profile_photo_versions, buckets, platform_settings ni photo_get_rules:
-- esos objetos son de R4/ART03 y preexisten a este artefacto.
-- ============================================================================
select set_config('p0.confirm_target', 'lbabocnkvdxjuddbaarn', false);

do $$
begin
  if current_setting('p0.confirm_target', true) <> 'lbabocnkvdxjuddbaarn' then
    raise exception 'P0_ABORT[interlock]: fija p0.confirm_target=lbabocnkvdxjuddbaarn en el mismo batch';
  end if;
end $$;

begin;

drop trigger if exists photo_invalidate_on_block_trg on public.blocks;
drop trigger if exists photo_invalidate_on_retire_trg on public.profile_photo_versions;
drop trigger if exists photo_reveal_audit_trg on public.photo_reveal_requests;

drop function if exists public.photo_invalidate_on_block();
drop function if exists public.photo_invalidate_on_version_retire();
drop function if exists public.photo_reveal_audit();

drop function if exists public.photo_authorize_original(uuid, uuid);
drop function if exists public.photo_list_reveal_requests(text, integer, text);
drop function if exists public.photo_revoke_reveal(uuid, integer, text);
drop function if exists public.photo_cancel_reveal(uuid, integer, text);
drop function if exists public.photo_respond_reveal(uuid, integer, text, text, timestamptz);
drop function if exists public.photo_request_reveal(uuid, uuid, text, text);
drop function if exists public.photo_reveal_vm(public.photo_reveal_requests, uuid, text);

drop table if exists public.photo_reveal_events;
drop table if exists public.photo_reveal_requests;

drop function if exists public.photo_get_operation(uuid);
drop function if exists public.photo_operation_vm(public.profile_photo_versions);
drop function if exists public.photo_cancel(uuid, text);
drop function if exists public.photo_fail(uuid, text);
drop function if exists public.photo_set_derivative(uuid, text, integer);
drop function if exists public.photo_activate(uuid, uuid, text);
drop function if exists public.photo_begin_upload(integer, text);
drop function if exists public.photo_rules();

drop index if exists public.profile_photo_one_inflight;

commit;

do $$ begin raise notice 'P0_PHOTO_ROLLBACK_OK'; end $$;
