-- =====================================================================
-- CHACTIVO V2 · NOTIFICACIONES · DIAGNÓSTICO 42P01  ·  R4 STATELESS
-- Gate:    V2_NOTIFICATIONS_P0_VERIFIER_42P01_DIAGNOSTIC_R4
-- Modo:    READ_ONLY · SINGLE_STATEMENT · STATELESS · NO EJECUTADO
-- Destino: QA lbabocnkvdxjuddbaarn   ·  NO PRODUCTION
--
-- ---------------------------------------------------------------------
-- QUÉ CAMBIA RESPECTO A R3 (que falló con 42P01 sobre "_diag_r3")
-- ---------------------------------------------------------------------
-- R3 creaba una tabla TEMPORAL y la usaba en sentencias posteriores.
-- El editor ejecutó esas sentencias en SESIONES DISTINTAS, así que la
-- tabla no existía cuando la segunda sentencia llegó. Dato duro: en
-- este editor NO hay estado compartido entre sentencias.
--
-- R4 obedece: UNA sola sentencia, sin CREATE TEMP TABLE, sin pg_temp,
-- sin objetos previos, sin sesión persistente. Todo ocurre dentro de
-- un único bloque DO: ejecuta las probetas, captura SQLSTATE/SQLERRM/
-- PG_EXCEPTION_CONTEXT, acumula en variables y emite el informe.
--
-- ---------------------------------------------------------------------
-- CÓMO SE LEE
-- ---------------------------------------------------------------------
-- Se emite por DOS canales, porque no está claro cuál se ve:
--   1. RAISE NOTICE, una línea por probeta, formato exacto
--        BLOCK=<id> | STATUS=<OK/ERR SQLSTATE> | DETAIL=<...>
--   2. RAISE EXCEPTION final con el RESUMEN y **sólo las anomalías**.
--      Ese mensaje de error NO es un fallo del diagnóstico: es el canal
--      de salida garantizado. Empieza por R4_REPORT.
--
-- Z1 y Z2 FALLAN A PROPÓSITO (calibración): reproducen el mensaje que
-- se busca. Van marcadas EXPECTED y no cuentan como anomalía.
--
-- La probeta V1 es la decisiva: es una réplica compacta y fiel de la
-- forma del verifier R2 (mismos CTE, mismas 17 llamadas de privilegios,
-- pg_policies, pg_publication_tables, format_type, substring, filter,
-- string_agg, subconsulta escalar sobre la CTE y ORDER BY). Si V1 falla,
-- el contexto del error señala la expresión. Si V1 pasa, ninguna
-- construcción de R2 produce 42P01 en esta base.
--
-- AUTOCONTENIDO: no depende de nada creado antes. READ_ONLY: no escribe
-- filas, ni esquema, ni permisos, ni la normalización ya aplicada.
-- =====================================================================

DO $diag$
DECLARE
  r         record;
  v_val     text;
  v_ctx     text;
  v_msg     text;
  v_st      text;
  v_line    text;
  v_bad     text := '';
  v_exp     text := '';
  n_ok      int  := 0;
  n_bad     int  := 0;
  n_exp     int  := 0;
  n_total   int  := 0;
  v_canary  text := '';
  v_report  text;
  v_hdr     text;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES

      -- ------------------------------------------------ CANARIO
      ( 1,'CANARY', false,
        $q$select 'CHACTIVO_R4_CANARY_9c41'$q$),

      -- ------------------------------------------------ A. ESQUEMA
      ( 2,'A1_schema_public', false,
        $q$select coalesce((select oid::text from pg_namespace where nspname = 'public'),'ABSENT')$q$),
      ( 3,'A2_ns_rows', false,
        $q$select count(*)::text from pg_namespace$q$),

      -- ------------------------------------------------ B. pg_class
      ( 4,'B1_notifications', false,
        $q$select coalesce((select c.oid::text || ' kind=' || c.relkind::text || ' rls=' || c.relrowsecurity::text
                              from pg_class c join pg_namespace n on n.oid = c.relnamespace
                             where n.nspname = 'public' and c.relname = 'notifications'),'ABSENT')$q$),
      ( 5,'B2_rels_cte', false,
        $q$select count(*)::text from pg_class c
            where c.relnamespace = (select oid from pg_namespace where nspname = 'public')
              and c.relkind in ('r','p','v','m','f')$q$),
      ( 6,'B3_relation_named_public', false,
        $q$select coalesce((select relkind::text from pg_class where relname = 'public' limit 1),'NONE')$q$),

      -- ------------------------------------------------ C. pg_attribute
      ( 7,'C1_atts_count', false,
        $q$select count(*)::text from pg_attribute a
            where a.attrelid = (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                 where n.nspname = 'public' and c.relname = 'notifications')
              and a.attnum > 0 and not a.attisdropped$q$),
      ( 8,'C2_format_type', false,
        $q$select coalesce((select format_type(a.atttypid, a.atttypmod)
                              from pg_attribute a join pg_class c on c.oid = a.attrelid
                              join pg_namespace n on n.oid = c.relnamespace
                             where n.nspname = 'public' and c.relname = 'notifications'
                               and a.attname = 'intent'),'ABSENT')$q$),
      ( 9,'C3_generated_count', false,
        $q$select count(*)::text from pg_attribute a
            where a.attrelid = (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                 where n.nspname = 'public' and c.relname = 'notifications')
              and a.attgenerated = 's'$q$),

      -- ------------------------------------------------ D. pg_proc
      (10,'D1_proc_count', false,
        $q$select count(*)::text from pg_proc p
            where p.pronamespace = (select oid from pg_namespace where nspname = 'public')$q$),
      (11,'D2_distinct_on', false,
        $q$select count(*)::text from (
             select distinct on (p.proname, p.pronargs) p.proname, p.pronargs
               from pg_proc p
              where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
              order by p.proname, p.pronargs, p.oid) s$q$),
      (12,'D3_emit_10', false,
        $q$select coalesce((select p.oid::text || ' secdef=' || p.prosecdef::text
                              from pg_proc p
                             where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                               and p.proname = 'notification_emit' and p.pronargs = 10),'ABSENT')$q$),

      -- ------------------------------------------------ E. pg_trigger
      (13,'E1_triggers', false,
        $q$select count(*)::text from pg_trigger t
            where not t.tgisinternal
              and t.tgrelid in (select oid from pg_class c
                                 where c.relnamespace = (select oid from pg_namespace where nspname = 'public'))$q$),

      -- ------------------------------------------------ F. pg_policies
      (14,'F1_policies', false,
        $q$select count(*)::text from pg_policies
            where schemaname = 'public' and tablename = 'notifications'$q$),
      (15,'F2_policy_qual_like', false,
        $q$select coalesce((select case when qual like '%auth.uid()%' then 'LIKE_OK' else 'LIKE_NOMATCH' end
                              from pg_policies
                             where schemaname = 'public' and tablename = 'notifications' and cmd = 'SELECT'
                             limit 1),'ABSENT')$q$),

      -- ------------------------------------------------ G. roles + privilegios de tabla
      (16,'G1_roles', false,
        $q$select coalesce(string_agg(rolname, ',' order by rolname),'NONE')
              from pg_roles where rolname in ('anon','authenticated','service_role')$q$),
      (17,'G2_has_table_name_oid_text', false,
        $q$select case when not exists (select 1 from pg_roles where rolname = 'anon') then 'ROLE_MISSING'
                       else coalesce(has_table_privilege('anon'::name,
                              (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                where n.nspname = 'public' and c.relname = 'notifications'), 'SELECT')::text,'NULL') end$q$),
      (18,'G3_has_table_all_privs', false,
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
      (19,'G4_has_table_null_oid', false,
        $q$select coalesce(has_table_privilege('anon'::name, NULL::oid, 'SELECT')::text,'NULL')$q$),
      (20,'G5_has_table_text_name_overload', false,
        $q$select case when not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                                         where n.nspname = 'public' and c.relname = 'notifications')
                       then 'ABSENT'
                       else coalesce(has_table_privilege('anon'::name, 'public.notifications', 'SELECT')::text,'NULL') end$q$),

      -- ------------------------------------------------ H. privilegios de función
      (21,'H1_has_func_name_oid_text', false,
        $q$select case when not exists (select 1 from pg_roles where rolname = 'service_role') then 'ROLE_MISSING'
                       else coalesce(has_function_privilege('service_role'::name,
                              (select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                                where n.nspname = 'public' and p.proname = 'notification_emit' and p.pronargs = 10),
                              'EXECUTE')::text,'NULL') end$q$),
      (22,'H2_has_func_null_oid', false,
        $q$select coalesce(has_function_privilege('authenticated'::name, NULL::oid, 'EXECUTE')::text,'NULL')$q$),

      -- ------------------------------------------------ I. publicación realtime
      (23,'I1_publication_tables', false,
        $q$select count(*)::text from pg_publication_tables where schemaname = 'public'$q$),
      (24,'I2_publication_membership', false,
        $q$select coalesce((select 'INCLUDED' from pg_publication_tables
                             where pubname = 'supabase_realtime' and schemaname = 'public'
                               and tablename = 'notifications' limit 1),'NOT_INCLUDED')$q$),

      -- ------------------------------------------------ J. prosrc / regex / like
      (25,'J1_substring_regex', false,
        $q$select coalesce(substring((select p.prosrc from pg_proc p
                                       where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                                         and p.proname = 'notification_emit' and p.pronargs = 10),
                                     'insert into public\.notifications\s*\(([^)]*)\)'),'NOMATCH')$q$),
      (26,'J2_word_boundary', false,
        $q$select (coalesce((select p.prosrc from pg_proc p
                              where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                                and p.proname = 'notification_emit' and p.pronargs = 10),'')
                   ~ '\m(body|event|entity_type|entity_id)\M')::text$q$),
      (27,'J3_regex_case_insensitive', false,
        $q$select (coalesce((select p.prosrc from pg_proc p
                              where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                                and p.proname like 'notifications\_produce\_%' limit 1),'')
                   ~* 'insert\s+into\s+public\.notifications')::text$q$),
      (28,'J4_proconfig', false,
        $q$select coalesce((select array_to_string(p.proconfig, ',') from pg_proc p
                             where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                               and p.proname = 'notification_emit' and p.pronargs = 10),'NULL')$q$),
      (29,'J5_prosrc_like_public_dot_blocks', false,
        $q$select (coalesce((select p.prosrc from pg_proc p
                              where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
                                and p.proname = 'notification_emit' and p.pronargs = 10),'')
                   like '%public.blocks%')::text$q$),

      -- ------------------------------------------------ K. composición
      (30,'K1_union_shape', false,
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
      (31,'K2_scalar_subquery_over_cte', false,
        $q$with ns as (select oid from pg_namespace where nspname = 'public'),
               rels as (select c.oid, c.relname from pg_class c where c.relnamespace = (select oid from ns)),
               checks as (select 'A'::text as item, 'PASS'::text as status
                          union all select 'B', 'FAIL')
          select (select (count(*) filter (where status = 'BLOCKED'))::text from checks)
                 || 'b/' || (select count(*)::text from checks) from checks limit 1$q$),

      -- ------------------------------------------------ V. RÉPLICA FIEL DE LA FORMA DEL VERIFIER R2
      (32,'V1_verifier_shape', false,
        $q$with ns as (select oid from pg_namespace where nspname = 'public'),
               rels as (select c.oid, c.relname, c.relrowsecurity from pg_class c
                         where c.relnamespace = (select oid from ns)
                           and c.relkind in ('r','p','v','m','f')),
               atts as (select a.attrelid, a.attname, a.attnotnull, a.attgenerated,
                               format_type(a.atttypid, a.atttypmod) as atttype
                          from pg_attribute a
                         where a.attnum > 0 and not a.attisdropped
                           and a.attrelid in (select oid from rels)),
               n_oid as (select oid from rels where relname = 'notifications'),
               fns0 as (select p.oid, p.proname, p.pronargs, p.prosecdef, p.proconfig, p.prosrc
                          from pg_proc p where p.pronamespace = (select oid from ns)),
               fns as (select distinct on (proname, pronargs)
                              proname, pronargs, oid, prosecdef, proconfig, prosrc
                         from fns0 order by proname, pronargs, oid),
               trgs as (select t.tgrelid, t.tgname from pg_trigger t
                         where not t.tgisinternal and t.tgrelid in (select oid from rels)),
               checks as (
                 select 1::int as ord, 'X'::text as section, 'a'::text as item,
                        'v'::text as expected, 'INFO'::text as status
                 union all select 2,'Y','cols',
                        (select count(*)::text from atts),
                        case when exists (select 1 from n_oid) then 'PASS' else 'FAIL' end
                 union all select 3,'Y','g_anon',
                        case when not exists (select 1 from pg_roles where rolname = 'anon') then 'ROLE_MISSING'
                             else coalesce(has_table_privilege('anon'::name, (select oid from n_oid), 'SELECT'), false)::text end,
                        'INFO'
                 union all select 3,'Y','g_auth',
                        case when not exists (select 1 from pg_roles where rolname = 'authenticated') then 'ROLE_MISSING'
                             else coalesce(has_table_privilege('authenticated'::name, (select oid from n_oid), 'INSERT'), false)::text end,
                        'INFO'
                 union all select 3,'Y','g_svc',
                        case when not exists (select 1 from pg_roles where rolname = 'service_role') then 'ROLE_MISSING'
                             else coalesce(has_table_privilege('service_role'::name, (select oid from n_oid), 'INSERT'), false)::text end,
                        'INFO'
                 union all select 4,'Y','h_emit',
                        case when not exists (select 1 from pg_roles where rolname = 'authenticated') then 'ROLE_MISSING'
                             else coalesce(has_function_privilege('authenticated'::name,
                                    (select oid from fns where proname = 'notification_emit' and pronargs = 10),
                                    'EXECUTE'), false)::text end,
                        'INFO'
                 union all select 5,'Y','pol_count',
                        (select count(*)::text from pg_policies
                          where schemaname = 'public' and tablename = 'notifications'), 'INFO'
                 union all select 5,'Y','pol_qual',
                        case when exists (select 1 from pg_policies
                                           where schemaname = 'public' and tablename = 'notifications'
                                             and cmd = 'SELECT' and qual like '%auth.uid()%')
                             then 'PASS' else 'FAIL' end,
                        'INFO'
                 union all select 6,'Y','realtime',
                        case when exists (select 1 from pg_publication_tables
                                           where pubname = 'supabase_realtime'
                                             and schemaname = 'public' and tablename = 'notifications')
                             then 'PASS' else 'FAIL' end,
                        'INFO'
                 union all select 7,'Y','type_ok',
                        coalesce((select atttype from atts where attname = 'intent' limit 1),'ABSENT'), 'INFO'
                 union all select 8,'Y','emit_cols',
                        coalesce(substring((select prosrc from fns
                                             where proname = 'notification_emit' and pronargs = 10),
                                           'insert into public\.notifications\s*\(([^)]*)\)'),'NOMATCH'), 'INFO'
                 union all select 9,'Y','trig_count',
                        (select count(*)::text from trgs), 'INFO'
               )
          select (select (count(*) filter (where status = 'FAIL'))::text from checks) || ' fails / ' ||
                 (select count(*)::text from checks) || ' rows / ' ||
                 (select string_agg(item, ',' order by item) from checks)
            from checks
           order by 1$q$),

      -- ------------------------------------------------ S. sombreado de funciones
      (33,'S1_shadow_system_functions', false,
        $q$select coalesce(string_agg(p.proname || '(' || pg_get_function_arguments(p.oid) || ')', ' | '),'NONE')
              from pg_proc p
             where p.pronamespace = (select oid from pg_namespace where nspname = 'public')
               and p.proname in ('has_table_privilege','has_function_privilege','format_type',
                                 'substring','substr','array_to_string','string_agg','count','coalesce')$q$),

      -- ------------------------------------------------ Z. CALIBRACIÓN (DEBEN FALLAR)
      (34,'Z1_regclass_bare_public', true,
        $q$select 'public'::regclass::text$q$),
      (35,'Z2_has_table_two_text', true,
        $q$select has_table_privilege('public','SELECT')::text$q$),
      (36,'Z3_b14_forms_regression', false,
        $q$select coalesce(to_regclass('public.notifications')::text,'NULL') || ' / ' ||
                 coalesce(to_regclass('public.profiles')::text,'NULL') || ' / ' ||
                 ('pg_class'::regclass)::oid::text || ' / ' ||
                 ('pg_proc'::regclass)::oid::text$q$)

    ) AS v(ord, block, expected_err, sql)
    ORDER BY ord
  LOOP
    n_total := n_total + 1;

    BEGIN
      EXECUTE r.sql INTO v_val;
      v_st  := 'OK';
      v_val := coalesce(v_val, '<null>');
    EXCEPTION WHEN others THEN
      GET STACKED DIAGNOSTICS v_msg = MESSAGE_TEXT, v_ctx = PG_EXCEPTION_CONTEXT;
      v_st  := 'ERR ' || SQLSTATE;
      v_val := 'ERR[' || v_msg || ']'
               || coalesce(' CTX[' || v_ctx || ']', '')
               || ' SQL[' || r.sql || ']';
    END;

    v_val  := replace(replace(v_val, E'\n', ' '), E'\r', ' ');
    IF length(v_val) > 600 THEN v_val := substr(v_val, 1, 600) || '...'; END IF;

    v_line := 'BLOCK=' || r.block || ' | STATUS=' || v_st
              || CASE WHEN r.expected_err THEN ' (EXPECTED)' ELSE '' END
              || ' | DETAIL=' || v_val;

    RAISE NOTICE '%', v_line;

    IF r.block = 'CANARY' THEN
      v_canary := v_val;
    END IF;

    IF v_st = 'OK' THEN
      n_ok := n_ok + 1;
    ELSIF r.expected_err THEN
      n_exp := n_exp + 1;
      v_exp := v_exp || v_line || E'\n';
    ELSE
      n_bad := n_bad + 1;
      v_bad := v_bad || v_line || E'\n';
    END IF;
  END LOOP;

  v_hdr := 'R4_REPORT (canal de salida: esta excepción NO es un fallo del diagnóstico)' || E'\n'
        || 'DB=' || current_database()
        || ' | ROLE=' || current_user || '/' || session_user
        || ' | PG=' || current_setting('server_version')
        || ' | PATH=' || coalesce(current_setting('search_path'), '(null)')
        || ' | SCHEMAS=' || array_to_string(current_schemas(true), ',') || E'\n'
        || 'CANARY=' || coalesce(nullif(v_canary,''), '(NO LLEGÓ)')
        || ' | PROBES=' || n_total::text
        || ' | OK=' || n_ok::text
        || ' | ANOMALIES=' || n_bad::text
        || ' | EXPECTED_ERR=' || n_exp::text || E'\n';

  v_report := v_hdr
           || CASE WHEN n_bad = 0
                   THEN 'ALL_OK_EXCEPT_EXPECTED' || E'\n'
                   ELSE '--- ANOMALIES (aquí está la expresión) ---' || E'\n' || v_bad
              END
           || '--- EXPECTED (fallan a propósito) ---' || E'\n'
           || coalesce(nullif(v_exp,''), '(ninguna)' || E'\n');

  RAISE EXCEPTION '%', v_report;
END
$diag$;
