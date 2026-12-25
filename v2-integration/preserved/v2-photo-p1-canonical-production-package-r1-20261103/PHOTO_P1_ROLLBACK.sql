-- ============================================================================
-- CHACTIVO V2 · PHOTO P1 · ROLLBACK
-- Gate:    V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
-- Target:  uvggszuvxdrdbaaedqyr (Production)
-- Class:   ROLLBACK / PREPARED_NOT_EXECUTED
--
-- Undoes EXACTLY what PHOTO_P1_CANONICAL_CANDIDATE.sql creates.
--
-- HARD RULES
--   · NO DROP TABLE IF REAL DATA EXISTS.
--   · NO DELETE OF USER OBJECTS.
--   · NO GLOBAL STORAGE PURGE.
--   · NO DESTRUCTIVE OVERRIDE FLAG.
--   If any photo row or any stored object is found:
--       ABORT_AND_REQUIRE_OWNER_DECISION
--   The owner must decide what happens to those bytes and rows outside this
--   script. There is deliberately no `force` switch.
--
-- SAFE WHEN NOT APPLIED
--   If none of the P1 objects exist, the script is a no-op and says so.
--
-- DOES NOT TOUCH
--   user-media, rooms, messages, advisor_*, tarot_*, media_objects, profiles,
--   blocks, Chat/OPIN data or any other Production object.
-- ============================================================================

select set_config('v2.photo.confirm_target', 'uvggszuvxdrdbaaedqyr', false);

begin;

do $$
declare
  v_applied   boolean := false;
  v_rows      bigint  := 0;
  v_n         bigint  := 0;
  v_objects   bigint  := 0;
  v_buckets   int     := 0;
begin
  if coalesce(current_setting('v2.photo.confirm_target', true), '') <> 'uvggszuvxdrdbaaedqyr' then
    raise exception 'PHOTO_ABORT[target]: se exige v2.photo.confirm_target=uvggszuvxdrdbaaedqyr';
  end if;
  if not exists (select 1 from storage.buckets where id = 'user-media') then
    raise exception 'PHOTO_ABORT[target]: falta el bucket user-media de Production';
  end if;

  select count(*) into v_buckets
    from storage.buckets where id in ('profile-original','profile-blurred');

  v_applied := v_buckets > 0
               or to_regclass('public.profile_photo_versions') is not null
               or to_regclass('public.platform_settings') is not null
               or to_regclass('public.photo_reveal_requests') is not null
               or to_regclass('public.photo_reveal_events') is not null;

  if not v_applied then
    raise notice 'PHOTO_ROLLBACK_NOOP_NOT_APPLIED';
    return;
  end if;

  -- ---- GUARD 1: filas de foto -------------------------------------------
  if to_regclass('public.profile_photo_versions') is not null then
    execute 'select count(*) from public.profile_photo_versions' into v_n;
    v_rows := v_rows + v_n;
  end if;
  if to_regclass('public.photo_reveal_requests') is not null then
    execute 'select count(*) from public.photo_reveal_requests' into v_n;
    v_rows := v_rows + v_n;
  end if;
  if to_regclass('public.photo_reveal_events') is not null then
    execute 'select count(*) from public.photo_reveal_events' into v_n;
    v_rows := v_rows + v_n;
  end if;

  if v_rows > 0 then
    raise exception 'PHOTO_ROLLBACK_ABORT_AND_REQUIRE_OWNER_DECISION: hay % filas de foto. Este script no borra datos de usuarios.', v_rows;
  end if;

  -- ---- GUARD 2: objetos almacenados -------------------------------------
  if v_buckets > 0 then
    select count(*) into v_objects
      from storage.objects
     where bucket_id in ('profile-original','profile-blurred');
    if v_objects > 0 then
      raise exception 'PHOTO_ROLLBACK_ABORT_AND_REQUIRE_OWNER_DECISION: hay % objetos en los buckets de foto. No se borran bytes de usuarios desde aqui.', v_objects;
    end if;
  end if;

  -- ---- 1: triggers -------------------------------------------------------
  if to_regclass('public.photo_reveal_requests') is not null then
    drop trigger if exists photo_reveal_audit_trg on public.photo_reveal_requests;
  end if;
  if to_regclass('public.profile_photo_versions') is not null then
    drop trigger if exists photo_invalidate_on_retire_trg on public.profile_photo_versions;
  end if;
  if to_regclass('public.blocks') is not null then
    drop trigger if exists photo_invalidate_on_block_trg on public.blocks;
  end if;

  -- ---- 2: funciones ------------------------------------------------------
  drop function if exists public.photo_invalidate_on_block();
  drop function if exists public.photo_invalidate_on_version_retire();
  drop function if exists public.photo_reveal_audit();

  drop function if exists public.photo_get_operation(uuid);
  drop function if exists public.photo_cancel(uuid, text);
  drop function if exists public.photo_activate(uuid, uuid, text);
  drop function if exists public.photo_fail(uuid, text);
  drop function if exists public.photo_set_derivative(uuid, text, integer);
  -- La firma referencia el tipo compuesto de la tabla: sólo si existe.
  if to_regclass('public.profile_photo_versions') is not null then
    drop function if exists public.photo_operation_vm(public.profile_photo_versions);
  end if;
  drop function if exists public.photo_begin_upload(integer, text);
  drop function if exists public.photo_rules();
  drop function if exists public.photo_get_rules();

  -- ---- 3: tablas (hijos primero) ----------------------------------------
  drop table if exists public.photo_reveal_events;
  drop table if exists public.photo_reveal_requests;
  drop table if exists public.profile_photo_versions;
  drop table if exists public.platform_settings;

  -- ---- 4: policy y buckets (sólo si quedaron vacíos) --------------------
  drop policy if exists profile_original_owner_insert on storage.objects;

  if v_buckets > 0 then
    delete from storage.buckets b
     where b.id in ('profile-original','profile-blurred')
       and not exists (select 1 from storage.objects o where o.bucket_id = b.id);
    raise notice 'PHOTO_ROLLBACK_BUCKETS_REMOVED_IF_EMPTY';
  end if;

  raise notice 'PHOTO_ROLLBACK_APPLIED';
end $$;

commit;

-- ---------------------------------------------------------------------------
-- Postcondición
-- ---------------------------------------------------------------------------
do $$
declare
  v_left text := '';
begin
  if to_regclass('public.profile_photo_versions') is not null then v_left := v_left || ' profile_photo_versions;'; end if;
  if to_regclass('public.photo_reveal_requests') is not null then v_left := v_left || ' photo_reveal_requests;'; end if;
  if to_regclass('public.photo_reveal_events') is not null then v_left := v_left || ' photo_reveal_events;'; end if;
  if to_regclass('public.platform_settings') is not null then v_left := v_left || ' platform_settings;'; end if;
  if to_regprocedure('public.photo_begin_upload(integer,text)') is not null then v_left := v_left || ' photo_begin_upload;'; end if;
  if to_regprocedure('public.photo_set_derivative(uuid,text,integer)') is not null then v_left := v_left || ' photo_set_derivative;'; end if;
  if exists (select 1 from storage.buckets where id in ('profile-original','profile-blurred')) then
    v_left := v_left || ' buckets;';
  end if;
  if v_left <> '' then
    raise exception 'PHOTO_ROLLBACK_INCOMPLETE:%', v_left;
  end if;
  raise notice 'PHOTO_ROLLBACK_COMPLETE';
end $$;
