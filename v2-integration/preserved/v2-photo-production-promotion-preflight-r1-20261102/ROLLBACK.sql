-- ============================================================================
-- V2 · PHOTO CORE · ROLLBACK
-- Gate:   V2_PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_R1
-- Target: uvggszuvxdrdbaaedqyr (Production)
--
-- Deshace EXACTAMENTE lo que crea PHOTO_CORE_PRODUCTION_CANDIDATE.sql.
-- No toca Chat, OPIN, salas, perfiles ni el bucket user-media.
--
-- SEGURIDAD DE DATOS
--   · Por defecto ABORTA si existen filas en profile_photo_versions,
--     photo_reveal_requests o photo_reveal_events: el rollback no debe borrar
--     fotos de usuarios sin decisión explícita.
--   · Para un rollback pre-lanzamiento con datos de smoke ya limpiados, las
--     tablas están vacías y no hace falta ninguna bandera.
--   · Los buckets SOLO se eliminan si están vacíos. Nunca se borran objetos
--     desde este script.
--   · `select set_config('v2.photo.rollback_force','yes',false);` permite
--     desmontar el esquema con filas presentes, pero NO borra objetos.
-- ============================================================================

select set_config('v2.photo.confirm_target', 'uvggszuvxdrdbaaedqyr', false);
-- No pisa una bandera puesta por el operador en el mismo batch.
select set_config('v2.photo.rollback_force',
                  coalesce(current_setting('v2.photo.rollback_force', true), 'no'), false);

do $$
declare
  v_force boolean := coalesce(current_setting('v2.photo.rollback_force', true), 'no') = 'yes';
  v_rows  bigint := 0;
  v_n     bigint := 0;
begin
  if coalesce(current_setting('v2.photo.confirm_target', true), '') <> 'uvggszuvxdrdbaaedqyr' then
    raise exception 'PHOTO_ABORT[target]: se exige v2.photo.confirm_target=uvggszuvxdrdbaaedqyr';
  end if;
  if not exists (select 1 from storage.buckets where id = 'user-media') then
    raise exception 'PHOTO_ABORT[target]: falta el bucket user-media de Production';
  end if;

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

  if v_rows > 0 and not v_force then
    raise exception 'PHOTO_ABORT[data]: hay % filas de foto. Exporta/limpia primero o usa v2.photo.rollback_force=yes (no borra objetos).', v_rows;
  end if;

  if exists (select 1 from storage.objects
              where bucket_id in ('profile-original','profile-blurred')) then
    raise exception 'PHOTO_ABORT[objects]: los buckets de foto no están vacíos. Purga autorizada primero; el rollback no borra bytes de usuarios.';
  end if;
end $$;

begin;

-- 1 · Triggers
drop trigger if exists photo_invalidate_on_block_trg on public.blocks;
drop trigger if exists photo_invalidate_on_retire_trg on public.profile_photo_versions;
drop trigger if exists photo_reveal_audit_trg on public.photo_reveal_requests;

-- 2 · Funciones (dependencias primero)
drop function if exists public.photo_invalidate_on_block();
drop function if exists public.photo_invalidate_on_version_retire();
drop function if exists public.photo_reveal_audit();

drop function if exists public.photo_get_operation(uuid);
drop function if exists public.photo_cancel(uuid, text);
drop function if exists public.photo_activate(uuid, uuid, text);
drop function if exists public.photo_fail(uuid, text);
drop function if exists public.photo_set_derivative(uuid, text, integer);
drop function if exists public.photo_operation_vm(public.profile_photo_versions);
drop function if exists public.photo_begin_upload(integer, text);
drop function if exists public.photo_rules();
drop function if exists public.photo_get_rules();

-- 3 · Tablas (hijos primero)
drop table if exists public.photo_reveal_events;
drop table if exists public.photo_reveal_requests;
drop table if exists public.profile_photo_versions;
drop table if exists public.platform_settings;

-- 4 · Storage RLS y buckets
drop policy if exists profile_original_owner_insert on storage.objects;

do $$
begin
  if not exists (select 1 from storage.objects
                  where bucket_id in ('profile-original','profile-blurred')) then
    delete from storage.buckets where id in ('profile-original','profile-blurred');
    raise notice 'PHOTO_ROLLBACK_BUCKETS_REMOVED';
  else
    raise notice 'PHOTO_ROLLBACK_BUCKETS_KEPT_NONEMPTY';
  end if;
end $$;

commit;

-- 5 · Postcondición
do $$
declare
  v_left text := '';
begin
  if to_regclass('public.profile_photo_versions') is not null then v_left := v_left || ' profile_photo_versions;'; end if;
  if to_regclass('public.photo_reveal_requests') is not null then v_left := v_left || ' photo_reveal_requests;'; end if;
  if to_regclass('public.photo_reveal_events') is not null then v_left := v_left || ' photo_reveal_events;'; end if;
  if to_regclass('public.platform_settings') is not null then v_left := v_left || ' platform_settings;'; end if;
  if to_regprocedure('public.photo_begin_upload(integer,text)') is not null then v_left := v_left || ' photo_begin_upload;'; end if;
  if exists (select 1 from storage.buckets where id in ('profile-original','profile-blurred')) then
    v_left := v_left || ' buckets;';
  end if;
  if v_left <> '' then
    raise exception 'PHOTO_ROLLBACK_INCOMPLETE:%', v_left;
  end if;
  raise notice 'PHOTO_ROLLBACK_COMPLETE';
end $$;
