-- =====================================================================
-- CHACTIVO V2 · NOTIFICACIONES · DIAGNÓSTICO 42P01  ·  R3
-- Gate:    V2_NOTIFICATIONS_P0_VERIFIER_42P01_ROOT_CAUSE_R3
-- Modo:    READ_ONLY (ver nota)  ·  NO EJECUTADO POR EL AGENTE
-- Destino: QA lbabocnkvdxjuddbaarn   ·  NO PRODUCTION
--
-- QUÉ ES
--   No vuelve a certificar el sustrato. No repite el verifier. Ejecuta
--   cada construcción de R2 POR SEPARADO, con el error capturado, y
--   devuelve block | status | detail. El bloque que falle es el que
--   contiene la expresión responsable del 42P01.
--
-- NOTA DE ESCRITURA
--   La única escritura es una tabla TEMPORAL de sesión (pg_temp).
--   No toca el esquema public, ni filas, ni permisos, ni la
--   normalización ya aplicada. Desaparece al cerrar la conexión.
--   Se usa porque PostgreSQL no permite capturar errores por bloque
--   dentro de una sola sentencia SQL.
--
-- CÓMO SE LEE   (ver ..._ROOT_CAUSE_R3.md, árbol de decisión)
--   status = 'OK'        el bloque funciona en este servidor
--   status = 'ERR 42P01' el bloque produce el error buscado
--   BLOCKS Z1 y Z2 SON DE CALIBRACIÓN: DEBEN FALLAR, a propósito.
--   Si Z1/Z2 no fallan, el mensaje del owner no es reproducible aquí.
--   OPT_STAT puede fallar (pg_stat_statements ausente): es esperado.
-- =====================================================================

drop table if exists _diag_r3;

create temp table _diag_r3 (
  ord    int,
  block  text,
  status text,
  detail text
);

do $diag$
declare
  r     record;
  v     text;
  v_ctx text;
begin
  for r in
    select * from (values
      -- ---------------------------------------------------- CANARIO
      ( 1,'CANARY',        $q$select 'CHACTIVO_R3_CANARY_7f3a'$q$),

      -- ---------------------------------------------------- A. ESQUEMA
      ( 2,'A1_schema_public',
        $q$select coalesce((select oid::text from pg_namespace where nspname = 'public'),'ABSENT')$q$),
      ( 3,'A2_ns_rows',
        $q$select count(*)::text from pg_namespace$q$),

      -- ---------------------------------------------------- B. pg_class
      ( 4,'B1_notifications',
        $q$select coalesce((select c.oid::text || ' kind=' || c.relkind::text || ' rls=' || c.relrowsecurity::text
                              from pg_class c join pg_namespace n on n.oid = c.relnamespace
                             where n.nspname = 'public' and c.relname = 'notifications'),'ABSENT')$q$),
      ( 5,'B2_rels_cte',
        $q$select count(*)::text from pg_class c
            where c.relnamespace = (select oid from pg_namespace where nspname = 'public')
              and c.relkind in ('r','p','v','m','f')$q$),
      ( 6,'B3_relation_named_public',
        $q$select coalesce((select relkind::text from pg_class where relname = 'public' limit 1),'NONE')$q$),

      -- ---------------------------------------------------- C. pg_attribute
      ( 7,'C1_atts_count',
        $q$select count(*)::text from pg_attribute a
            where a.attrelid = (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                 where n.nspname = 'public' and c.relname = 'notifications')
              and a.attnum > 0 and not a.attisdropped$q$),
      ( 8,'C2_format_type',
        $q$select coalesce((select format_type(a.atttypid, a.atttypmod)
                              from pg_attribute a join pg_class c on c.oid = a.attrelid
                              join pg_namespace n on n.oid = c.relnamespace
                             where n.nspname = 'public' and c.relname = 'notifications'
                               and a.attname = 'intent'),'ABSENT')$q$),
      ( 9,'C3_generated_count',
        $q$select count(*)::text from pg_attribute a
            where a.attrelid = (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                 where n.nspname = 'public' and c.relname = 'notifications')
              and a.attgenerated = 's'$q$),

      -- ---------------------------------------------------- D. pg_proc
      (10,'D1_proc_count',
        $q$select count(*)::text from pg_proc p
            where p.pronamespace = (select oid from pg_namespace where nspname = 'public')$q$),
      (11,'D2_distinct_on',
        $q$select count(*)::text from (
             select distinct on (p.proname, p.pronargs) p.proname, p.pronargs
               from pg_proc p
              where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
              order by p.proname, p.pronargs, p.oid) s$q$),
      (12,'D3_emit_10',
        $q$select coalesce((select p.oid::text || ' secdef=' || p.prosecdef::text
                              from pg_proc p
                             where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                               and p.proname = 'notification_emit' and p.pronargs = 10),'ABSENT')$q$),

      -- ---------------------------------------------------- E. pg_trigger
      (13,'E1_triggers',
        $q$select count(*)::text from pg_trigger t
            where not t.tgisinternal
              and t.tgrelid in (select oid from pg_class c
                                 where c.relnamespace = (select oid from pg_namespace where nspname = 'public'))$q$),

      -- ---------------------------------------------------- F. pg_policies
      (14,'F1_policies',
        $q$select count(*)::text from pg_policies
            where schemaname = 'public' and tablename = 'notifications'$q$),
      (15,'F2_policy_qual_like',
        $q$select coalesce((select case when qual like '%auth.uid()%' then 'LIKE_OK' else 'LIKE_NOMATCH' end
                              from pg_policies
                             where schemaname = 'public' and tablename = 'notifications' and cmd = 'SELECT'
                             limit 1),'ABSENT')$q$),

      -- ---------------------------------------------------- G. roles + privilegios de tabla
      (16,'G1_roles',
        $q$select coalesce(string_agg(rolname, ',' order by rolname),'NONE')
              from pg_roles where rolname in ('anon','authenticated','service_role')$q$),
      (17,'G2_has_table_name_oid_text',
        $q$select case when not exists (select 1 from pg_roles where rolname = 'anon') then 'ROLE_MISSING'
                       else coalesce(has_table_privilege('anon'::name,
                              (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                where n.nspname = 'public' and c.relname = 'notifications'), 'SELECT')::text,'NULL') end$q$),
      (18,'G3_has_table_all_privs',
        $q$select case when not exists (select 1 from pg_roles where rolname = 'authenticated') then 'ROLE_MISSING'
                       else has_table_privilege('authenticated'::name,
                              (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                where n.nspname = 'public' and c.relname = 'notifications'), 'INSERT')::text || '/' ||
                            has_table_privilege('authenticated'::name,
                              (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                where n.nspname = 'public' and c.relname = 'notifications'), 'UPDATE')::text || '/' ||
                            has_table_privilege('authenticated'::name,
                              (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                where n.nspname = 'public' and c.relname = 'notifications'), 'DELETE')::text end$q$),
      (19,'G4_has_table_null_oid',
        $q$select coalesce(has_table_privilege('anon'::name, NULL::oid, 'SELECT')::text,'NULL')$q$),
      (20,'G5_has_table_text_name_overload',
        $q$select case when not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                         where n.nspname = 'public' and c.relname = 'notifications')
                       then 'ABSENT'
                       else coalesce(has_table_privilege('anon'::name, 'public.notifications', 'SELECT')::text,'NULL') end$q$),

      -- ---------------------------------------------------- H. privilegios de función
      (21,'H1_has_func_name_oid_text',
        $q$select case when not exists (select 1 from pg_roles where rolname = 'service_role') then 'ROLE_MISSING'
                       else coalesce(has_function_privilege('service_role'::name,
                              (select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                                where n.nspname = 'public' and p.proname = 'notification_emit' and p.pronargs = 10),
                              'EXECUTE')::text,'NULL') end$q$),
      (22,'H2_has_func_null_oid',
        $q$select coalesce(has_function_privilege('authenticated'::name, NULL::oid, 'EXECUTE')::text,'NULL')$q$),

      -- ---------------------------------------------------- I. publicación realtime
      (23,'I1_publication_tables',
        $q$select count(*)::text from pg_publication_tables where schemaname = 'public'$q$),
      (24,'I2_publication_membership',
        $q$select coalesce((select 'INCLUDED' from pg_publication_tables
                             where pubname = 'supabase_realtime' and schemaname = 'public'
                               and tablename = 'notifications' limit 1),'NOT_INCLUDED')$q$),

      -- ---------------------------------------------------- J. prosrc / regex / like
      (25,'J1_substring_regex',
        $q$select coalesce(substring((select p.prosrc from pg_proc p
                                       where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                                         and p.proname = 'notification_emit' and p.pronargs = 10),
                                     'insert into public\.notifications\s*\(([^)]*)\)'),'NOMATCH')$q$),
      (26,'J2_word_boundary',
        $q$select (coalesce((select p.prosrc from pg_proc p
                              where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                                and p.proname = 'notification_emit' and p.pronargs = 10),'')
                   ~ '\m(body|event|entity_type|entity_id)\M')::text$q$),
      (27,'J3_regex_case_insensitive',
        $q$select (coalesce((select p.prosrc from pg_proc p
                              where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                                and p.proname like 'notifications\_produce\_%' limit 1),'')
                   ~* 'insert\s+into\s+public\.notifications')::text$q$),
      (28,'J4_proconfig',
        $q$select coalesce((select array_to_string(p.proconfig, ',') from pg_proc p
                             where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                               and p.proname = 'notification_emit' and p.pronargs = 10),'NULL')$q$),
      (29,'J5_prosrc_like_public_dot_blocks',
        $q$select (coalesce((select p.prosrc from pg_proc p
                              where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                                and p.proname = 'notification_emit' and p.pronargs = 10),'')
                   like '%public.blocks%')::text$q$),

      -- ---------------------------------------------------- K. composición (forma del verifier)
      (30,'K1_union_shape',
        $q$with ns as (select oid from pg_namespace where nspname = 'public'),
               rels as (select c.oid, c.relname from pg_class c where c.relnamespace = (select oid from ns)),
               checks as (
                 select 1::int as ord, 'X'::text as section, 'a'::text as item, 'v'::text as expected, 'PASS'::text as status
                 union all
                 select 2, 'Y', 'b', (select count(*)::text from rels),
                        case when exists (select 1 from rels where relname = 'notifications') then 'PASS' else 'FAIL' end
               )
          select (count(*) filter (where status = 'FAIL'))::text || ' fails / ' ||
                 (select string_agg(item, '|') from checks) from checks$q$),
      (31,'K2_scalar_subquery_over_cte',
        $q$with ns as (select oid from pg_namespace where nspname = 'public'),
               rels as (select c.oid, c.relname from pg_class c where c.relnamespace = (select oid from ns)),
               checks as (select 'A'::text as item, 'PASS'::text as status
                          union all select 'B', 'FAIL')
          select (select (count(*) filter (where status = 'BLOCKED'))::text from checks)
                 || 'b/' || (select count(*)::text from checks) from checks limit 1$q$),

      -- ---------------------------------------------------- S. sombreado de funciones
      (32,'S1_shadow_system_functions',
        $q$select coalesce(string_agg(p.proname || '(' || pg_get_function_arguments(p.oid) || ')', ' | '),'NONE')
              from pg_proc p
             where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
               and p.proname in ('has_table_privilege','has_function_privilege','format_type',
                                 'substring','substr','array_to_string','string_agg','count','coalesce')$q$),

      -- ---------------------------------------------------- Z. CALIBRACIÓN (DEBEN FALLAR)
      (33,'Z1_regclass_bare_public_EXPECTED_ERR',   $q$select 'public'::regclass::text$q$),
      (34,'Z2_has_table_two_text_EXPECTED_ERR',     $q$select has_table_privilege('public','SELECT')::text$q$),

      -- ---------------------------------------------------- Z3. regresión de lo que YA funcionó en QA
      (35,'Z3_b14_forms_regression',
        $q$select coalesce(to_regclass('public.notifications')::text,'NULL') || ' / ' ||
                 ('pg_class'::regclass)::oid::text || ' / ' ||
                 coalesce(to_regprocedure('public.notification_emit(uuid,uuid,text,text,text,text,uuid,text,jsonb,text)')::text,'NULL')$q$),

      -- ---------------------------------------------------- OPT. evidencia de lo ejecutado
      (36,'OPT_STAT_may_fail_if_ext_absent',
        $q$select coalesce((select left(string_agg(distinct left(query, 120), ' || '), 3000)
                              from pg_stat_statements
                             where query ilike '%has_table_privilege%'
                                or query ilike '%regclass%'
                                or (query ilike '%notifications%' and query ilike '%public%')),'NO_MATCH')$q$)
    ) as v(ord, block, sql)
    order by ord
  loop
    begin
      execute r.sql into v;
      insert into _diag_r3 values (r.ord, r.block, 'OK', coalesce(v, '<null>'));
    exception when others then
      get stacked diagnostics v_ctx = pg_exception_context;
      insert into _diag_r3 values (r.ord, r.block, 'ERR ' || sqlstate,
                                   sqlerrm || coalesce(' | context: ' || v_ctx, ''));
    end;
  end loop;
end
$diag$;

select ord, block, status, detail
  from _diag_r3
 order by ord;

drop table if exists _diag_r3;
