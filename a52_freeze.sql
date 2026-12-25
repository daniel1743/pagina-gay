begin;
revoke insert, update, delete, truncate on all tables in schema public from anon, authenticated, service_role;
revoke usage on schema public from public, anon, authenticated, service_role;
revoke execute on function public.record_opin_profile_click(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.record_opin_view(uuid) from public, anon, authenticated, service_role;
create or replace function public.a52_freeze_block_profile_insert() returns trigger language plpgsql as $a52$ begin raise exception 'A52_FREEZE_SIGNUP_BLOCKED'; end $a52$;
drop trigger if exists a52_freeze_block_profile_insert on public.profiles;
create trigger a52_freeze_block_profile_insert before insert on public.profiles for each row execute function public.a52_freeze_block_profile_insert();
commit;
