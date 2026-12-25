-- ============================================================================
-- M02_MESSAGES_COMPAT_CANDIDATE.sql
-- Gate: V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1
--
-- PREPARATION ONLY. NOT APPLIED. NOT AUTHORIZED IN THIS GATE.
--
-- Objective:
--   1. Add only the provenance columns demonstrated absent:
--        messages.legacy_source      text
--        messages.historical_author  jsonb
--   2. Resolve the legacy messages.username requirement without removing the
--      column and without a blind backfill.
--
-- Username decision: KEEP_AND_POPULATE
--   - QA certified messages has no username column; Production requires it
--     and V1 may still write it.
--   - Dropping or blindly making it nullable would change the legacy contract
--     without evidence. Removing it is out of scope.
--   - A BEFORE INSERT trigger keeps the column and fills it server-side from
--     profiles.username when the caller omits it. V1 callers that send a value
--     keep their value. V2 callers only send author_id, so the trigger satisfies
--     the legacy NOT NULL requirement without changing the V2 contract.
--   - If the column is already nullable or has a default, the trigger remains
--     harmless and defensive.
--   - Historical rows are not written here. messages is empty at the baseline.
--
-- Not included in this unit:
--   - legacy_message_id, import_batch, imported_at (not demonstrated as
--     required by the Principal contract);
--   - reply FK/trigger/index (require catalog confirmation);
--   - RLS or grants (BLOCKED_BY_CATALOG_CAPTURE).
-- ============================================================================

begin;

-- 1. Fail if the target table is absent.
do $$
begin
  if not exists (
    select 1
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname = 'messages'
       and c.relkind = 'r'
  ) then
    raise exception 'M02_ABORT: public.messages does not exist';
  end if;
end $$;

-- 2. Add only demonstrated provenance columns. No rows are generated here.
alter table public.messages
  add column if not exists legacy_source text;

alter table public.messages
  add column if not exists historical_author jsonb;

-- 3. Username compatibility: keep the column and populate it server-side.
do $$
begin
  if exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'messages'
       and column_name = 'username'
  ) then
    execute $ddl$
      create or replace function public.m02_messages_fill_username()
      returns trigger
      language plpgsql
      security definer
      set search_path = public, pg_temp
      as $body$
      declare
        v_username text;
      begin
        if new.username is null or btrim(new.username) = '' then
          select p.username
            into v_username
            from public.profiles p
           where p.id = new.author_id;

          if v_username is null or btrim(v_username) = '' then
            -- Fail closed: do not invent an author label. The insert will be
            -- rejected if the legacy column is NOT NULL and no profile exists.
            raise exception 'M02_USERNAME_UNAVAILABLE: author_id has no profile username';
          end if;

          new.username := v_username;
        end if;

        return new;
      end;
      $body$;
    $ddl$;

    execute 'revoke all on function public.m02_messages_fill_username() from public, anon, authenticated';
    execute 'grant execute on function public.m02_messages_fill_username() to service_role';

    execute 'drop trigger if exists m02_messages_fill_username on public.messages';
    execute '
      create trigger m02_messages_fill_username
      before insert on public.messages
      for each row
      execute function public.m02_messages_fill_username()';
  else
    raise notice 'M02: messages.username is absent; no population trigger is needed';
  end if;
end $$;

-- 4. Structural postcondition.
do $$
begin
  if not exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'messages'
       and column_name = 'legacy_source'
       and data_type = 'text'
  ) then
    raise exception 'M02_ABORT: messages.legacy_source was not created as text';
  end if;

  if not exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'messages'
       and column_name = 'historical_author'
       and data_type = 'jsonb'
  ) then
    raise exception 'M02_ABORT: messages.historical_author was not created as jsonb';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';

-- Rollback: M02_ROLLBACK.sql
-- Verifier: M02_VERIFIER.sql
