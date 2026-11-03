-- Local-only post-rollback assertion (NOT a deliverable).
do $$
declare
  v_n int;
begin
  if exists (select 1 from information_schema.columns
              where table_schema='public' and table_name='messages'
                and column_name in ('legacy_source','historical_author','reply_to_id')) then
    raise exception 'POST_ROLLBACK_FAIL: columnas R1 siguen en messages';
  end if;

  if to_regclass('public.import_ledger') is not null
     or to_regclass('public.opin_comments') is not null then
    raise exception 'POST_ROLLBACK_FAIL: tablas R1 siguen existiendo';
  end if;

  select count(*) into v_n from public.messages where author_id is null;
  if v_n > 0 then
    raise exception 'POST_ROLLBACK_FAIL: quedan mensajes sin autor';
  end if;

  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='messages'
                    and column_name='author_id' and is_nullable='NO') then
    raise exception 'POST_ROLLBACK_FAIL: messages.author_id no volvió a NOT NULL';
  end if;

  if exists (select 1 from public.rooms where id='principal') then
    raise exception 'POST_ROLLBACK_FAIL: principal debía eliminarse';
  end if;

  if not exists (select 1 from public.rooms where id='qa-room-1' and is_active) then
    raise exception 'POST_ROLLBACK_FAIL: qa-room-1 no recuperó is_active';
  end if;

  if not exists (select 1 from pg_policies
                  where schemaname='public' and tablename='messages'
                    and policyname='messages_legacy_true_select') then
    raise exception 'POST_ROLLBACK_FAIL: policy permisiva original no restaurada';
  end if;

  if exists (select 1 from pg_policies
              where schemaname='public' and tablename='messages'
                and policyname like '%__r1_backup') then
    raise exception 'POST_ROLLBACK_FAIL: quedaron policies __r1_backup';
  end if;

  if exists (select 1 from public.messages where content like '%fixture R1%') then
    raise exception 'POST_ROLLBACK_FAIL: fixtures de mensajes sin borrar';
  end if;

  raise notice 'POST_ROLLBACK_PASS';
end $$;
