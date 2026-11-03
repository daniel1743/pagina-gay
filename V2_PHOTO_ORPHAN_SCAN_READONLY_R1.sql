-- ===========================================================================
-- V2_PHOTO_ORPHAN_SCAN_READONLY_R1.sql
-- ===========================================================================
-- STATUS        = READ_ONLY_NOT_EXECUTED
-- GATE_ID       = V2_PHOTO_DERIVATIVE_PROCESSOR_AND_ORPHAN_SCAN_LOCAL_IMPLEMENTATION_R1
-- FECHA         = 2026-10-30
-- ROL           = AGENTE 2 MORADO (BACKEND / SUPABASE / PHOTO PIPELINE)
-- TARGET        = proyecto QA canónico (dominio de foto). NO Production.
-- MODO          = READ_ONLY. Ocho clases de hallazgo. NO borra. NO repara.
--
-- POR QUÉ EXISTE ESTE ARCHIVO
--   El escaneo de huérfanos implementado en `src/server/photo/derivative/`
--   necesita un runner con service_role, que todavía no existe. Este artefacto
--   mide lo mismo desde el SQL del proyecto, donde `storage.objects` es una
--   tabla más, y es lo único ejecutable hoy por el owner.
--
-- CÓMO GARANTIZA QUE NO MUTA
--   1. `set transaction read only` como PRIMERA sentencia de la transacción:
--      el servidor rechaza cualquier escritura, no depende de auditoría.
--   2. Cierre en `rollback`. Todas las sentencias son SELECT.
--   3. Ninguna función de la aplicación se invoca: cero `public.*(...)`,
--      cero `pg_notify`, cero RPC.
--
-- CÓMO GARANTIZA QUE ES EL TARGET CORRECTO (y no Production)
--   El guard exige que existan el dominio de foto (`profile_photo_versions`)
--   y los dos buckets del contrato. En Production esas tres cosas NO existen
--   (es el marcador de QA del preflight de identidad), así que el guard no
--   puede pasar por accidente en el proyecto equivocado. Si falla, aborta
--   antes de medir.
--
-- QUÉ NO HACE
--   * No borra objetos ni filas. No hay un solo DELETE.
--   * No repara rutas, ni estados, ni filas `processing`.
--   * No abre los bytes de ningún objeto: mide existencia y ruta.
--   * No imprime claves, tokens ni identidades de usuario.
--
-- LECTURA DEL RESULTADO
--   Cada bloque es independiente. Cero filas en un bloque significa «no hay
--   candidatos de esa clase», no «todo está bien»: el agregado se lee con los
--   nueve bloques juntos. Los bloques 6 y 7 son informativos: no existe regla
--   de producto que diga si esos objetos deben purgarse.
--
--   Si el guard aborta, DETENERSE. Las sentencias siguientes fallarán con
--   «current transaction is aborted»: eso no añade información. La transacción
--   queda abortada y no se mide ningún bloque.
--
-- VALIDADO LOCALMENTE
--   PostgreSQL 17.11, clúster desechable, esquema simulado (sin `auth`, sin
--   Supabase). Positivo: los nueve bloques devuelven lo esperado con 9 filas y
--   9 objetos ficticios, y el resultado termina en ROLLBACK. Negativo: el
--   candado rechaza un DELETE (`cannot execute DELETE in a read-only
--   transaction`) y el guard aborta en una base sin dominio de foto.
-- ===========================================================================

begin;

-- Garantía dura de sólo lectura. Primera sentencia de la transacción.
set transaction read only;

-- ---------------------------------------------------------------------------
-- 0b. GUARD DE TARGET — aborta si no es el proyecto con dominio de foto.
-- ---------------------------------------------------------------------------
do $guard$
declare
  faltantes text[] := array[]::text[];
  buckets integer;
begin
  if to_regclass('public.profile_photo_versions') is null then
    faltantes := array_append(faltantes, 'public.profile_photo_versions');
  end if;
  if to_regclass('storage.objects') is null then
    faltantes := array_append(faltantes, 'storage.objects');
  end if;

  if array_length(faltantes, 1) is null then
    select count(*) into buckets
      from storage.buckets
     where id in ('profile-original', 'profile-blurred');
    if buckets <> 2 then
      faltantes := array_append(faltantes, format('storage.buckets (faltan buckets: %s de 2)', buckets));
    end if;
  end if;

  if array_length(faltantes, 1) is not null then
    raise exception 'SCAN_TARGET_NOT_READY: faltan invariantes del dominio de foto: %',
      array_to_string(faltantes, ' | ')
      using hint = 'NO CONTINUAR. Este escaneo sólo aplica al proyecto que tiene el dominio de foto (QA), no a Production.';
  end if;

  raise notice 'SCAN_TARGET_OK: dominio de foto presente (profile_photo_versions + 2 buckets)';
end
$guard$;

-- ---------------------------------------------------------------------------
-- 0. CONTEXTO — recuentos por estado y objetos por bucket.
-- ---------------------------------------------------------------------------
select '0_CONTEXTO' as bloque, 'versiones_por_estado' as metrica, state as detalle, count(*) as valor
  from public.profile_photo_versions
 group by state
union all
select '0_CONTEXTO', 'objetos_por_bucket', bucket_id, count(*)::bigint
  from storage.objects
 where bucket_id in ('profile-original', 'profile-blurred')
 group by bucket_id
order by 2, 3;

-- ---------------------------------------------------------------------------
-- 1. FILA SIN EL OBJETO QUE DECLARA
--    `processing` / `ready`: el original debería estar. `pending_upload`
--    antiguo: el cliente nunca subió.
-- ---------------------------------------------------------------------------
select '1_DB_ROW_WITHOUT_OBJECT' as bloque,
       v.id as version_id,
       v.profile_id,
       v.state,
       v.original_bucket,
       v.original_path,
       round(extract(epoch from (now() - v.created_at)) / 60)::bigint as minutos_desde_creacion,
       case when v.state = 'pending_upload' then 'low' else 'high' end as severidad
  from public.profile_photo_versions v
  left join storage.objects o
         on o.bucket_id = v.original_bucket
        and o.name = v.original_path
 where o.name is null
   and v.state in ('processing', 'ready', 'pending_upload')
   and (v.state <> 'pending_upload' or v.created_at < now() - interval '30 minutes')
 order by 8 desc, 7 desc, 2;

-- ---------------------------------------------------------------------------
-- 2. OBJETO SIN NINGUNA FILA QUE LO RECLAME
--    Ni como original, ni como derivado registrado, ni como derivado canónico.
-- ---------------------------------------------------------------------------
select '2_OBJECT_WITHOUT_DB_ROW' as bloque,
       o.bucket_id,
       o.name,
       (o.metadata ->> 'size')::bigint as bytes,
       o.created_at,
       case when o.bucket_id = 'profile-original' then 'high' else 'medium' end as severidad
  from storage.objects o
 where o.bucket_id in ('profile-original', 'profile-blurred')
   and not exists (
         select 1
           from public.profile_photo_versions v
          where (o.bucket_id = v.original_bucket and o.name = v.original_path)
             or (o.bucket_id = 'profile-blurred'
                 and array_length(string_to_array(v.original_path, '/'), 1) = 3
                 and o.name = split_part(v.original_path, '/', 1) || '/'
                            || split_part(v.original_path, '/', 2) || '/blurred.webp')
       )
 order by 6 desc, 2, 3;

-- ---------------------------------------------------------------------------
-- 3. VIVO SIN DERIVADO — `processing` o `ready` sin objeto en la ruta canónica.
-- ---------------------------------------------------------------------------
with v as (
  select p.id, p.profile_id, p.state, p.created_at,
         split_part(p.original_path, '/', 1) || '/'
         || split_part(p.original_path, '/', 2) || '/blurred.webp' as derivada_canonica
    from public.profile_photo_versions p
   where p.state in ('processing', 'ready')
     and array_length(string_to_array(p.original_path, '/'), 1) = 3
)
select '3_ORIGINAL_WITHOUT_DERIVATIVE' as bloque,
       v.id as version_id,
       v.profile_id,
       v.state,
       v.derivada_canonica,
       round(extract(epoch from (now() - v.created_at)) / 60)::bigint as minutos_desde_creacion,
       'high' as severidad
  from v
  left join storage.objects o
         on o.bucket_id = 'profile-blurred'
        and o.name = v.derivada_canonica
 where o.name is null
 order by 2;

-- ---------------------------------------------------------------------------
-- 4. DERIVADO SIN VERSIÓN VIVA
--    Objeto en la ruta canónica de una o varias versiones, ninguna viva.
-- ---------------------------------------------------------------------------
with v as (
  select p.id, p.state,
         split_part(p.original_path, '/', 1) || '/'
         || split_part(p.original_path, '/', 2) || '/blurred.webp' as derivada_canonica
    from public.profile_photo_versions p
   where array_length(string_to_array(p.original_path, '/'), 1) = 3
),
reclamos as (
  select derivada_canonica as ruta,
         count(*) as versiones,
         count(*) filter (where state in ('processing', 'ready')) as vivas
    from v
   group by derivada_canonica
)
select '4_DERIVATIVE_WITHOUT_LIVE_VERSION' as bloque,
       o.name,
       r.versiones,
       r.vivas,
       (o.metadata ->> 'size')::bigint as bytes,
       'medium' as severidad
  from storage.objects o
  join reclamos r on r.ruta = o.name
 where o.bucket_id = 'profile-blurred'
   and r.vivas = 0
 order by 2;

-- ---------------------------------------------------------------------------
-- 5. `processing` QUE NO AVANZA
--    Umbral operativo 30 min. OJO: no existe `processing_since`; `created_at`
--    es una cota superior, no el instante de entrada en `processing`.
-- ---------------------------------------------------------------------------
select '5_STALE_PROCESSING' as bloque,
       v.id as version_id,
       v.profile_id,
       round(extract(epoch from (now() - v.created_at)) / 60)::bigint as minutos_desde_creacion,
       v.process_error,
       'medium' as severidad
  from public.profile_photo_versions v
 where v.state = 'processing'
   and v.created_at < now() - interval '30 minutes'
 order by 4 desc, 2;

-- ---------------------------------------------------------------------------
-- 6. `failed` CON OBJETOS RESIDUALES — informativo, sin regla de purga.
-- ---------------------------------------------------------------------------
with v as (
  select p.id, p.profile_id, p.original_bucket, p.original_path,
         split_part(p.original_path, '/', 1) || '/'
         || split_part(p.original_path, '/', 2) || '/blurred.webp' as derivada_canonica
    from public.profile_photo_versions p
   where p.state = 'failed'
)
select '6_FAILED_WITH_RESIDUAL_OBJECTS' as bloque,
       v.id as version_id,
       v.profile_id,
       case when orig.name is not null then 'profile-original' else '' end
       || case when orig.name is not null and blr.name is not null then ', ' else '' end
       || case when blr.name is not null then 'profile-blurred' else '' end as buckets_con_objeto,
       v.original_path,
       v.derivada_canonica,
       'medium' as severidad
  from v
  left join storage.objects orig
         on orig.bucket_id = v.original_bucket and orig.name = v.original_path
  left join storage.objects blr
         on blr.bucket_id = 'profile-blurred'
        and blr.name = v.derivada_canonica
        and array_length(string_to_array(v.original_path, '/'), 1) = 3
 where orig.name is not null or blr.name is not null
 order by 2;

-- ---------------------------------------------------------------------------
-- 7. `retired` CON OBJETOS — informativo, política UNKNOWN.
-- ---------------------------------------------------------------------------
with v as (
  select p.id, p.profile_id, p.original_bucket, p.original_path, p.blurred_path,
         split_part(p.original_path, '/', 1) || '/'
         || split_part(p.original_path, '/', 2) || '/blurred.webp' as derivada_canonica
    from public.profile_photo_versions p
   where p.state = 'retired'
)
select '7_RETIRED_WITH_OBJECTS' as bloque,
       v.id as version_id,
       v.profile_id,
       case when orig.name is not null then 'profile-original' else '' end
       || case when orig.name is not null and (blr.name is not null or reg.name is not null) then ', ' else '' end
       || case when coalesce(blr.name, reg.name) is not null then 'profile-blurred' else '' end as buckets_con_objeto,
       v.original_path,
       coalesce(v.blurred_path, v.derivada_canonica) as derivada_esperada,
       'UNKNOWN' as politica
  from v
  left join storage.objects orig
         on orig.bucket_id = v.original_bucket and orig.name = v.original_path
  left join storage.objects reg
         on reg.bucket_id = 'profile-blurred' and reg.name = v.blurred_path
  left join storage.objects blr
         on blr.bucket_id = 'profile-blurred'
        and blr.name = v.derivada_canonica
        and array_length(string_to_array(v.original_path, '/'), 1) = 3
 where orig.name is not null or reg.name is not null or blr.name is not null
 order by 2;

-- ---------------------------------------------------------------------------
-- 8. RUTAS INCONSISTENTES
--    Forma distinta de `<uuid-perfil>/<carpeta-opaca>/<fichero>`, prefijo que
--    no es el perfil de la fila, bucket fuera de contrato, o `blurred_path`
--    registrado que no es la ruta canónica (drift del esqueleto antiguo).
-- ---------------------------------------------------------------------------
select '8_INCONSISTENT_PATH' as bloque,
       v.id as version_id,
       v.profile_id,
       v.state,
       v.original_path,
       v.blurred_path,
       case
         when v.original_bucket <> 'profile-original' then 'original_bucket fuera de contrato'
         when array_length(string_to_array(v.original_path, '/'), 1) is distinct from 3 then 'forma de ruta no canonica'
         when v.original_path !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/' then 'primer segmento no es uuid'
         when lower(split_part(v.original_path, '/', 1)) <> lower(v.profile_id::text) then 'prefijo distinto del perfil de la fila'
         when v.blurred_path is not null
              and v.blurred_path <> split_part(v.original_path, '/', 1) || '/'
                                  || split_part(v.original_path, '/', 2) || '/blurred.webp' then 'blurred_path no es la ruta canonica'
         else null
       end as motivo,
       case when v.original_bucket <> 'profile-original'
              or lower(split_part(v.original_path, '/', 1)) <> lower(v.profile_id::text)
            then 'high' else 'medium' end as severidad
  from public.profile_photo_versions v
 where v.original_bucket <> 'profile-original'
    or array_length(string_to_array(v.original_path, '/'), 1) is distinct from 3
    or v.original_path !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/'
    or lower(split_part(v.original_path, '/', 1)) <> lower(v.profile_id::text)
    or (v.blurred_path is not null
        and v.blurred_path <> split_part(v.original_path, '/', 1) || '/'
                            || split_part(v.original_path, '/', 2) || '/blurred.webp')
 order by 8 desc, 2;

-- ---------------------------------------------------------------------------
-- 9. DOS VERSIONES QUE RECLAMAN LA MISMA RUTA DERIVADA
--    Una pisaría a la otra: el objeto no puede pertenecer a las dos.
-- ---------------------------------------------------------------------------
with v as (
  select p.id, p.state,
         split_part(p.original_path, '/', 1) || '/'
         || split_part(p.original_path, '/', 2) || '/blurred.webp' as derivada_canonica
    from public.profile_photo_versions p
   where array_length(string_to_array(p.original_path, '/'), 1) = 3
)
select '9_SHARED_DERIVATIVE_PATH' as bloque,
       derivada_canonica as ruta,
       count(*) as versiones,
       string_agg(id::text, ', ' order by id) as version_ids,
       'high' as severidad
  from v
 group by derivada_canonica
having count(*) > 1
 order by 2;

rollback;
