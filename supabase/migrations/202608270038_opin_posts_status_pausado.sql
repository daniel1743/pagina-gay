-- Chactivo / Supabase migration 038  (v2)
-- Agregar 'pausado' a los estados válidos de public.opin_posts.
--
-- POR QUÉ EXISTE ESTE ARCHIVO
--   La app ofrece y usa el estado 'pausado':
--     - opinService.OPIN_STATUS_OPTIONS incluye { value: 'pausado' }
--     - OpinComposerPage.jsx:553 recorre TODAS las opciones y las pinta como
--       botones seleccionables, así que el usuario puede elegir «Pausado»
--     - isValidOpinStatus('pausado') devuelve true -> el cliente lo deja pasar
--     - OpinFeedPage separa pausedOwnPosts filtrando por status === 'pausado'
--     - OpinCard pinta STATUS_BADGE_CLASS.pausado y lo usa para el
--       saturate-[0.6] del prototipo
--
--   Si el CHECK de la base no lo admite, quien elige «Pausado» recibe un
--   rechazo al guardar. Se agrega a la base en vez de quitarse de la app porque
--   el estado ya está integrado en la lectura y es el que corresponde al
--   `paused` del prototipo.
--
-- POR QUÉ HAY UNA v2
--   La v1 buscaba un único CHECK cuya definición contuviera 'buscando' y luego
--   creaba uno llamado `opin_posts_status_check`. Falló con
--   ERROR 42710: constraint "opin_posts_status_check" for relation
--   "opin_posts" already exists.
--   Eso prueba que el CHECK desplegado NO es el de la migración 003 (aquel sí
--   contiene 'buscando'): es otro anterior, con ese nombre y otra definición.
--
--   La v2 no depende de nombres ni de cuántos CHECK haya. Localiza los que
--   tocan la columna `status` por catálogo (pg_constraint + pg_attribute),
--   los borra todos, y crea el canónico.
--
-- ORDEN: ejecutar después de 037. Independiente de 036.

-- ─────────────────────────────────────────────────────────────
-- 1. Diagnóstico: qué CHECK existen hoy sobre opin_posts
--    Ejecutar esto primero. La consulta devuelve la definición REAL del
--    constraint desplegado, que hasta ahora no conocíamos.
-- ─────────────────────────────────────────────────────────────

select
  con.conname                                        as nombre,
  pg_get_constraintdef(con.oid)                      as definicion,
  (select string_agg(att.attname, ', ' order by att.attname)
     from pg_attribute att
    where att.attrelid = con.conrelid
      and att.attnum = any(con.conkey))              as columnas
from pg_constraint con
join pg_class rel on rel.oid = con.conrelid
join pg_namespace nsp on nsp.oid = rel.relnamespace
where nsp.nspname = 'public'
  and rel.relname = 'opin_posts'
  and con.contype = 'c'
order by con.conname;

-- ─────────────────────────────────────────────────────────────
-- 2. Reemplazar el/los CHECK que gobiernan `status`
-- ─────────────────────────────────────────────────────────────

do $$
declare
  c record;
  borrados int := 0;
begin
  -- Todos los CHECK que referencian la columna `status`, sea cual sea su
  -- nombre y aunque haya más de uno.
  for c in
    select distinct con.conname
    from pg_constraint con
    join pg_class rel on rel.oid = con.conrelid
    join pg_namespace nsp on nsp.oid = rel.relnamespace
    join pg_attribute att on att.attrelid = con.conrelid
                         and att.attnum = any(con.conkey)
    where nsp.nspname = 'public'
      and rel.relname = 'opin_posts'
      and con.contype = 'c'
      and att.attname = 'status'
  loop
    execute format('alter table public.opin_posts drop constraint %I', c.conname);
    borrados := borrados + 1;
    raise notice 'CHECK eliminado: %', c.conname;
  end loop;

  raise notice 'CHECK eliminados sobre status: %', borrados;

  alter table public.opin_posts
    add constraint opin_posts_status_check
    check (status in ('buscando', 'hablando', 'quiero_mas', 'pausado', 'cerrado', 'active', 'hidden', 'deleted', 'expired'));

  raise notice 'CHECK creado: opin_posts_status_check (con pausado)';
end $$;

-- ─────────────────────────────────────────────────────────────
-- 3. Comprobación: debe mostrar el CHECK con 'pausado' dentro
-- ─────────────────────────────────────────────────────────────

select pg_get_constraintdef(oid) as definicion
from pg_constraint
where conrelid = 'public.opin_posts'::regclass
  and contype = 'c'
  and pg_get_constraintdef(oid) like '%pausado%';

-- Si esta consulta no devuelve ninguna fila, el CHECK no se aplicó: pegar el
-- resultado del bloque 1 para ver qué constraint había.
