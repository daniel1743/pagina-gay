-- =====================================================================
-- V2 · QA CANDIDATE · productor de foto — correcciones mínimas
-- Archivo:  V2_PHOTO_UPLOAD_QA_CANDIDATE_R1.sql
-- Gate:     V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1
-- Clase:    QA_ONLY / PREPARED_NOT_EXECUTED
-- Fecha:    2026-10-29
-- =====================================================================
--
-- ESTADO: NO PREPARED-FOR-REMOTE. Nada de este archivo se ha ejecutado.
-- Destino: proyecto QA lbabocnkvdxjuddbaaarn, PEGADO A MANO por el owner.
-- NUNCA en Production uvggszuvxdrdbaaedqyr.
--
-- QUÉ HACE
--   C1  corrige el drift D-03: photo_begin_upload reutilizaba la fila
--       pending_upload actualizando mime/bytes pero NO original_path, así que
--       una fila creada como 'image/jpeg' y reintentada como 'image/webp'
--       quedaba apuntando a original.jpg mientras el bucket recibía webp.
--   C2  añade photo_orphan_scan(), SÓLO LECTURA, service_role.
--   C3  NO SE INCLUYE. Ver §C3 más abajo: añadir metadatos al derivado
--       (width/height/recipeVersion) exige cambiar la firma de
--       photo_set_derivative, y con CREATE OR REPLACE quedaría un overload
--       ambiguo de 3 y 6 argumentos. Eso NO es una corrección mínima y NO se
--       improvisa aquí. Se declara como REQUIRED_SCHEMA_CHANGE en el preflight.
--
-- QUÉ NO HACE
--   No toca policies de Storage. No toca buckets. No crea políticas de
--   SELECT ni DELETE (inexistentes a propósito). No toca photo_set_derivative.
--   No toca photo_activate. No toca is_eligible() ni el patch de sanciones.
--   No siembra photo_rules. No crea usuarios.
--
-- VALIDACIÓN LOCAL OBLIGATORIA ANTES DE ENTREGAR A MANO
--   Ver §VERIFICACIÓN: reproducir el defecto primero, aplicar, comprobar, y
--   probar en NEGATIVO que el rollback devuelve el comportamiento original.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 0 · PREFLIGHT — aborta si el sustrato no es el esperado
-- ---------------------------------------------------------------------
do $$
declare
  v_ok boolean;
begin
  select exists (
    select 1 from information_schema.tables
     where table_schema = 'public'
       and table_name = 'profile_photo_versions'
  ) into v_ok;
  if not v_ok then
    raise exception 'PREFLIGHT: falta public.profile_photo_versions';
  end if;

  select exists (
    select 1 from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'photo_begin_upload'
  ) into v_ok;
  if not v_ok then
    raise exception 'PREFLIGHT: falta photo_begin_upload — aplicar primero V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql';
  end if;

  select exists (
    select 1 from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'photo_set_derivative'
  ) into v_ok;
  if not v_ok then
    raise exception 'PREFLIGHT: falta photo_set_derivative — el dominio no está aplicado';
  end if;

  -- el bucket del original debe ser el único documentado
  select exists (
    select 1 from storage.buckets where id = 'profile-original'
  ) into v_ok;
  if not v_ok then
    raise exception 'PREFLIGHT: falta bucket profile-original';
  end if;

  raise notice 'PREFLIGHT OK · sustrato de foto presente';
end $$;


-- ---------------------------------------------------------------------
-- C1 · photo_begin_upload — la reutilización debe actualizar la EXTENSIÓN
-- ---------------------------------------------------------------------
--
-- DEFECTO (D-03), leído del SQL aplicado en QA:
--   when v_row.state = 'pending_upload' then
--     update ... set original_mime = p_mime, original_bytes = p_byte_size
--     -- original_path NO se recalcula
--
-- Consecuencia: si la primera llamada declaró image/jpeg y la segunda
-- image/webp, el objeto se sube como .webp (o se rechaza en el bucket, que
-- sí distingue) mientras la fila sigue diciendo original.jpg. photo_activate
-- comprueba EXISTENCIA en original_path: si el objeto se subió a la ruta
-- nueva, activate responde UPLOAD_NOT_FOUND; si se subió a la vieja, se
-- activa un objeto cuyo mime declarado no coincide con sus bytes.
--
-- CORRECCIÓN: recalcular también original_path en la rama de reutilización,
-- con la misma expresión que la rama de creación. Se conserva el resto del
-- cuerpo byte a byte; no se añaden parámetros ni se cambia la firma.
--
-- NOTA IMPORTANTE: este archivo reproduce el cuerpo conocido de la rama de
-- reutilización. ANTES DE EJECUTAR, comparar con el SQL realmente aplicado
-- (`select prosrc from pg_proc where proname='photo_begin_upload'`). Si el
-- cuerpo difiere de lo que aquí se recrea, PARA: no se reemplaza una función
-- por una versión deducida.
--
-- >>> BLOQUE COMENTADO A PROPÓSITO <<<
-- Se deja comentado hasta que el owner pegue el prosrc real. Pegar una
-- función recreada de memoria es exactamente el tipo de error que este gate
-- existe para no cometer.
--
-- create or replace function public.photo_begin_upload(
--   p_byte_size integer,
--   p_mime      text
-- ) returns jsonb
-- language plpgsql
-- security definer
-- set search_path = public, storage
-- as $fn$
-- declare
--   v_uid        uuid := auth.uid();
--   v_rules      jsonb;
--   v_max_bytes  integer;
--   v_row        public.profile_photo_versions;
--   v_version    uuid;
--   v_path       text;
--   v_ext        text;
-- begin
--   if v_uid is null then
--     raise exception 'AUTH_REQUIRED' using errcode = 'P0001';
--   end if;
--
--   select value into v_rules
--     from public.platform_settings where key = 'photo_rules';
--   if v_rules is null then
--     raise exception 'PHOTO_RULES_MISSING' using errcode = 'P0001';
--   end if;
--
--   v_max_bytes := least(coalesce((v_rules->>'maxBytes')::integer, 10485760), 10485760);
--
--   if p_mime is null or not (v_rules->'mimeTypes') ? p_mime then
--     raise exception 'INVALID_MIME' using errcode = 'P0001';
--   end if;
--   if p_byte_size is null or p_byte_size <= 0 or p_byte_size > v_max_bytes then
--     raise exception 'INVALID_SIZE' using errcode = 'P0001';
--   end if;
--
--   v_ext := case p_mime
--              when 'image/jpeg' then 'jpg'
--              when 'image/png'  then 'png'
--              when 'image/webp' then 'webp'
--            end;
--
--   -- serializa por perfil: una sola operación en vuelo
--   perform 1 from public.profiles where id = v_uid for update;
--
--   select * into v_row
--     from public.profile_photo_versions
--    where profile_id = v_uid
--      and state in ('pending_upload', 'processing')
--    for update;
--
--   if found and v_row.state = 'processing' then
--     raise exception 'PHOTO_IN_PROGRESS' using errcode = 'P0001';
--   end if;
--
--   if found and v_row.state = 'pending_upload' then
--     v_version := v_row.id;
--     v_path    := v_uid::text || '/' || v_version::text || '/original.' || v_ext;  -- ← C1
--     update public.profile_photo_versions
--        set original_mime  = p_mime,
--            original_bytes = p_byte_size,
--            original_path  = v_path                                                 -- ← C1
--      where id = v_version;
--   else
--     v_version := gen_random_uuid();
--     v_path    := v_uid::text || '/' || v_version::text || '/original.' || v_ext;
--     insert into public.profile_photo_versions
--       (id, profile_id, version_no, state, original_bucket, original_path,
--        original_mime, original_bytes)
--     values (
--       v_version, v_uid,
--       (select coalesce(max(version_no), 0) + 1
--          from public.profile_photo_versions where profile_id = v_uid),
--       'pending_upload', 'profile-original', v_path, p_mime, p_byte_size)
--     returning * into v_row;
--   end if;
--
--   return jsonb_build_object(
--     'operationId',  v_version,
--     'state',        'pending_upload',
--     'originalBucket', 'profile-original',
--     'originalPath', v_path,
--     'uploadBucket', 'profile-original',
--     'uploadPath',   v_path,
--     'uploadToken',  null,
--     'originalMime', p_mime,
--     'originalBytes', p_byte_size
--   );
-- end;
-- $fn$;
--
-- Efecto lateral de C1 que hay que aceptar conscientemente:
--   cambiar la extensión de una fila pending_upload deja huérfano el objeto
--   que se hubiera subido con la extensión anterior. Ese objeto lo ve
--   PHOTO_ORPHAN_SCAN (C2) y se limpia a mano. Es preferible un huérfano
--   visible a una fila que miente sobre su ruta.


-- ---------------------------------------------------------------------
-- C2 · photo_orphan_scan() — SÓLO LECTURA
-- ---------------------------------------------------------------------
-- Devuelve objetos de profile-original cuyo path no pertenece a ninguna
-- versión viva. "Viva" = pending_upload | processing | ready. Una versión
-- retired o failed NO protege sus bytes: son candidatos a limpieza.
--
-- Sólo service_role. authenticated/anon reciben FORBIDDEN, no lista vacía:
-- una lista vacía se leería como "no hay huérfanos".

create or replace function public.photo_orphan_scan(
  p_limit integer default 200
) returns jsonb
language plpgsql
security definer
set search_path = public, storage
as $fn$
declare
  v_rows jsonb;
begin
  if auth.role() <> 'service_role' then
    raise exception 'FORBIDDEN' using errcode = 'P0001';
  end if;

  select coalesce(jsonb_agg(x order by x->>'name'), '[]'::jsonb) into v_rows
    from (
      select jsonb_build_object(
               'bucketId', o.bucket_id,
               'name',     o.name,
               'owner',    o.owner,
               'bytes',    (o.metadata->>'size')::bigint,
               'createdAt', o.created_at
             ) as x
        from storage.objects o
       where o.bucket_id = 'profile-original'
         and not exists (
               select 1
                 from public.profile_photo_versions v
                where v.original_path = o.name
                  and v.original_bucket = o.bucket_id
                  and v.state in ('pending_upload', 'processing', 'ready')
             )
       order by o.name
       limit greatest(1, least(coalesce(p_limit, 200), 1000))
    ) s;

  -- y el espejo: filas vivas cuyo objeto NO existe (bytes perdidos)
  return jsonb_build_object(
    'orphanObjects', v_rows,
    'missingObjects', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'versionId', v.id, 'profileId', v.profile_id,
               'state', v.state, 'path', v.original_path)), '[]'::jsonb)
        from public.profile_photo_versions v
       where v.state in ('processing', 'ready')
         and not exists (
               select 1 from storage.objects o
                where o.bucket_id = v.original_bucket
                  and o.name = v.original_path)
    )
  );
end;
$fn$;

revoke all on function public.photo_orphan_scan(integer) from public, anon, authenticated;
grant execute on function public.photo_orphan_scan(integer) to service_role;

comment on function public.photo_orphan_scan(integer) is
  'QA_ONLY · lectura pura · service_role. Lista objetos de profile-original sin version viva y versiones vivas sin objeto. No borra nada.';


-- ---------------------------------------------------------------------
-- 1 · VERIFICACIÓN posterior (ejecutar tras el commit, a mano)
-- ---------------------------------------------------------------------
--   -- C2 existe y sólo service_role
--   select has_function_privilege('authenticated',
--            'public.photo_orphan_scan(integer)', 'EXECUTE');   -- false
--
--   -- C2 no muta nada: comparar conteos antes/después
--   select count(*) from storage.objects where bucket_id = 'profile-original';
--
--   -- C1 (si se aplicó): reintento con distinto mime recalcula la ruta
--   --   begin con image/jpeg → 1ª llamada
--   --   begin con image/webp → 2ª llamada
--   --   select original_path ... → debe terminar en '/original.webp'
--   --   y operationId debe ser EL MISMO (reutilización, no fila nueva)


-- ---------------------------------------------------------------------
-- 2 · ROLLBACK
-- ---------------------------------------------------------------------
-- C2:
--   drop function if exists public.photo_orphan_scan(integer);
--
-- C1: no hay rollback por DDL. Para revertir hay que recrear
--     photo_begin_upload SIN la línea `original_path = v_path` de la rama de
--     reutilización — es decir, restaurar el prosrc original. Guardar ese
--     prosrc ANTES de aplicar C1:
--       select prosrc from pg_proc where proname = 'photo_begin_upload' \gset
--     (o simplemente no aplicar C1 hasta tenerlo copiado).
--
-- Este archivo NO se entrega como "executable as-is": C1 llega comentado y
-- C2 llega listo pero sin ejecutar. Ambos quedan bajo decisión del owner.

rollback;   -- ← deliberado: importar este archivo NO debe cambiar nada.
