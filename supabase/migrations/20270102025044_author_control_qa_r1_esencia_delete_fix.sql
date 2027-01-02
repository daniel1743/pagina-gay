create or replace function public.delete_esencia_mvp(target_essence_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.esencias%rowtype;
  v_deleted_id uuid;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not public.esencias_actor_eligible(v_actor) then raise exception 'ESSENCES_NOT_ELIGIBLE' using errcode = '42501'; end if;
  select * into v_row from public.esencias e where e.id = target_essence_id;
  if not found then raise exception 'ESSENCE_NOT_FOUND' using errcode = 'P0002'; end if;
  if v_row.user_id is distinct from v_actor then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if v_row.deleted_at is null then
    update public.esencias as e
       set deleted_at = now()
     where e.id = v_row.id and e.user_id = v_row.user_id and e.deleted_at is null
     returning e.id into v_deleted_id;
    if v_deleted_id is null then raise exception 'ESSENCE_DELETE_NOT_APPLIED' using errcode = '40001'; end if;
  end if;
  return jsonb_build_object('ok', true, 'essenceId', v_row.id);
end;
$$;

revoke all on function public.delete_esencia_mvp(uuid) from public, anon, authenticated;
grant execute on function public.delete_esencia_mvp(uuid) to authenticated, service_role;
