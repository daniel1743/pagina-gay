-- =====================================================================
-- V2_PRODUCTION_AGE_READONLY_VERIFIER_R1.sql
-- Clase: READ_ONLY_VERIFIER
-- Requisito: R-21 (medición de Producción para la edad)
-- Proyecto: uvggszuvxdrdbaaedqyr  (NO ejecutado; requiere autorización del owner)
-- =====================================================================
--
-- Qué hace: responde seis preguntas sobre el CATÁLOGO de Production.
-- Qué NO hace: DDL, DML, ni lectura de una sola fila de datos personales.
-- Cómo se ejecuta: pegar entero en el SQL Editor. La transacción es de sólo
--   lectura; termina en ROLLBACK, de modo que ni un error parcial deja rastro.
--
-- Cómo leer la salida: una fila por pregunta.
--   observed  = lo que hay
--   expected  = lo que el árbol/QA hace esperar
--   verdict   = MATCH | DIFFERENT | INFO
-- De las filas MATCH/DIFFERENT sale la interpretación de §5 del mapa legal.
-- =====================================================================

begin transaction read only;

with
  rel as (
    select to_regclass('public.profiles') as oid
  ),
  cols as (
    select column_name, data_type, is_nullable, character_maximum_length
      from information_schema.columns
     where table_schema = 'public' and table_name = 'profiles'
  ),
  age_col as (select * from cols where column_name = 'age'),
  vis_col as (select * from cols where column_name in ('show_age','age_visible','show_birth_year')),
  checks as (
    select string_agg(c.conname || ' → ' || pg_get_constraintdef(c.oid), ' | ' order by c.conname) as defs
      from pg_constraint c, rel r
     where c.conrelid = r.oid and c.contype = 'c'
  ),
  trg as (
    select string_agg(t.tgname, ', ' order by t.tgname) as names
      from pg_trigger t, rel r
     where t.tgrelid = r.oid and not t.tgisinternal
  ),
  fns as (
    select count(*) as n
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public','auth','storage')
       and coalesce(p.prosrc,'') ~* '\yage\y'
  ),
  fn_names as (
    select string_agg(n.nspname || '.' || p.proname, ', ' order by 1) as names
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public','auth')
       and p.proname ~* 'age'
  ),
  age_anywhere as (
    select string_agg(table_schema || '.' || table_name || ' (' || data_type || ')', ', ' order by 1) as places
      from information_schema.columns
     where column_name = 'age'
       and table_schema not in ('pg_catalog','information_schema')
  )
select check_id, question, observed, expected, verdict
from (
  -- Q01 ¿existe public.profiles?
  select 1 as n, 'Q01' as check_id,
         '¿Existe public.profiles?' as question,
         coalesce((select oid::text from rel), 'ABSENT') as observed,
         'PRESENT (V1 vive en public.profiles)' as expected,
         case when (select oid from rel) is null then 'DIFFERENT' else 'MATCH' end as verdict

  union all
  -- Q02 ¿existe la columna age, de qué tipo, nullable?
  select 2, 'Q02',
         '¿Existe profiles.age? tipo y nulabilidad',
         coalesce((select data_type || ' · nullable=' || is_nullable from age_col), 'ABSENT'),
         'smallint · nullable=YES (árbol 202608270001)',
         case when not exists (select 1 from age_col) then 'DIFFERENT' else 'INFO' end

  union all
  -- Q03 ¿hay CHECK que acote la edad?
  select 3, 'Q03',
         '¿Hay CHECK que acote age?',
         coalesce((select defs from checks), 'NO CONSTRAINTS'),
         'CHECK (age BETWEEN 18 AND 120)',
         case when coalesce((select defs from checks),'') ~* 'age' then 'MATCH' else 'DIFFERENT' end

  union all
  -- Q04 ¿existe un campo de visibilidad de la edad?
  select 4, 'Q04',
         '¿Existe show_age / equivalente?',
         coalesce((select string_agg(column_name || ' (' || data_type || ')', ', ') from vis_col), 'ABSENT'),
         'show_age boolean (árbol)',
         case when exists (select 1 from vis_col) then 'MATCH' else 'DIFFERENT' end

  union all
  -- Q05 ¿qué funciones mencionan age como palabra?
  select 5, 'Q05',
         '¿Cuántas funciones leen/escriben age?',
         (select n::text from fns),
         'esperado: 0 fuera de perfiles',
         case when (select n from fns) = 0 then 'MATCH' else 'INFO' end

  union all
  -- Q06 nombres de funciones con 'age' en el nombre
  select 6, 'Q06',
         '¿Qué funciones se llaman *age*?',
         coalesce((select names from fn_names), 'NINGUNA'),
         'informativo: homónimos de "language"/"message" excluidos por \y',
         'INFO'

  union all
  -- Q07 columnas llamadas age en cualquier esquema
  select 7, 'Q07',
         '¿Dónde más hay una columna age?',
         coalesce((select places from age_anywhere), 'NINGUNA'),
         'ninguna fuera de public.profiles',
         case when (select places from age_anywhere) is null then 'MATCH' else 'INFO' end

  union all
  -- Q08 triggers sobre profiles
  select 8, 'Q08',
         '¿Triggers sobre public.profiles?',
         coalesce((select names from trg), 'NINGUNO'),
         'informativo: un trigger de alta podría copiar metadatos',
         'INFO'
) t
order by n;

rollback;

-- =====================================================================
-- §R · OPCIONAL — requiere autorización explícita, no forma parte del
-- verificador de catálogo. Lee un CONTEO, nunca un valor, nunca una fila
-- identificable. Descomentar sólo con el visto bueno del owner.
--
-- begin transaction read only;
-- select count(*) filter (where age is not null) as filas_con_edad,
--            count(*)                            as filas_totales
--   from public.profiles;
-- rollback;
--
-- Interpretación de §R:
--   filas_con_edad = 0  → "no recogemos la edad" es escribible (tras medir Firebase)
--   filas_con_edad > 0  → la frase está PROHIBIDA; corregir sustrato o texto
-- =====================================================================
