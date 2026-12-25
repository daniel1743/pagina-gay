-- =====================================================================
-- V2 · NOTIFICACIONES · VERIFICADOR READ-ONLY DE SUSTRATO
-- Gate: V2_NOTIFICATIONS_QA_SUBSTRATE_READONLY_VERIFIER_R1
--
-- PROYECTO ESPERADO:  QA          lbabocnkvdxjuddbaarn
-- NO EJECUTAR EN:     PRODUCTION  uvggszuvxdrdbaaedqyr
--
-- Esta es UNA SOLA sentencia SELECT. Sólo lee catálogos del sistema
-- (pg_catalog, pg_stat_user_tables, pg_publication*). No crea, no altera,
-- no borra, no concede, no inserta, no actualiza, no ejecuta funciones
-- que muten, no crea triggers ni policies.
--
-- No referencia public.notifications por nombre en ningún FROM: la
-- resuelve por catálogo. Si la tabla no existe, la consulta NO falla:
-- devuelve ABSENT.
--
-- Devuelve un único resultado con 4 columnas: ord | section | item | value
-- Copiar la grilla completa y pegarla en la conversación.
-- =====================================================================

WITH
-- ---------------------------------------------------------------------
-- 0. Contexto de sesión (para confirmar que NO estamos en Production)
-- ---------------------------------------------------------------------
ctx AS (
  SELECT
    current_database()                      AS database_name,
    current_user::text                      AS current_user_name,
    session_user::text                      AS session_user_name,
    inet_server_addr()::text                AS server_addr,
    inet_server_port()::text                AS server_port,
    split_part(version(), ' ', 1) || ' ' || split_part(version(), ' ', 2) AS engine,
    (
      SELECT count(*)
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relkind = 'r'
    )::text                                 AS public_table_count
),
-- Nombres de configuración candidatos: si no existen devuelven NULL.
probe AS (
  SELECT * FROM (VALUES
    ('expected_qa_ref',                   'lbabocnkvdxjuddbaarn'),
    ('expected_production_ref',           'uvggszuvxdrdbaaedqyr'),
    ('setting:supabase.project_ref',      current_setting('supabase.project_ref', true)),
    ('setting:app.settings.project_ref',  current_setting('app.settings.project_ref', true)),
    ('setting:app.settings.supabase_project_ref',
                                          current_setting('app.settings.supabase_project_ref', true)),
    ('setting:pgbouncer.project_ref',     current_setting('pgbouncer.project_ref', true))
  ) AS v(item, value)
),
-- ---------------------------------------------------------------------
-- 1. Objeto objetivo resuelto por catálogo (0 filas si no existe)
-- ---------------------------------------------------------------------
t AS (
  SELECT
    c.oid                    AS relid,
    c.relkind                AS relkind,
    c.relrowsecurity         AS relrowsecurity,
    c.relforcerowsecurity    AS relforcerowsecurity,
    c.relacl                 AS relacl,
    pg_get_userbyid(c.relowner) AS owner_name
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relname = 'notifications'
)

-- =====================================================================
-- RESULTADO
-- =====================================================================
SELECT 1::int AS ord, '1_CONTEXT'::text AS section, 'database'::text AS item, database_name::text AS value FROM ctx
UNION ALL SELECT 1, '1_CONTEXT', 'current_user',            current_user_name      FROM ctx
UNION ALL SELECT 1, '1_CONTEXT', 'session_user',            session_user_name      FROM ctx
UNION ALL SELECT 1, '1_CONTEXT', 'server_address',          coalesce(server_addr,'(null)') || ':' || coalesce(server_port,'?') FROM ctx
UNION ALL SELECT 1, '1_CONTEXT', 'engine',                  engine                 FROM ctx
UNION ALL SELECT 1, '1_CONTEXT', 'public_tables_count',     public_table_count     FROM ctx
UNION ALL SELECT 1, '1_CONTEXT', 'notifications_present',   CASE WHEN EXISTS (SELECT 1 FROM t) THEN 'YES' ELSE 'NO' END
UNION ALL SELECT 1, '1_CONTEXT', 'profiles_present',        CASE WHEN to_regclass('public.profiles') IS NULL THEN 'NO' ELSE 'YES' END
UNION ALL SELECT 1, '1_CONTEXT', 'auth_users_present',      CASE WHEN to_regclass('auth.users') IS NULL THEN 'NO' ELSE 'YES' END
UNION ALL SELECT 1, '1_CONTEXT', 'legacy_public_users_present',
       CASE WHEN to_regclass('public.users') IS NULL THEN 'NO' ELSE 'YES' END
UNION ALL SELECT 1, '1_CONTEXT', 'notifications_est_rows',
       coalesce((SELECT n_live_tup::text FROM pg_stat_user_tables s JOIN t ON s.relid = t.relid), 'ABSENT')
UNION ALL SELECT 1, '1_CONTEXT', 'profiles_est_rows',
       coalesce((SELECT n_live_tup::text FROM pg_stat_user_tables s WHERE s.relid = to_regclass('public.profiles')), 'ABSENT')
UNION ALL SELECT 1, '1_CONTEXT', p.item, coalesce(p.value, '(not set)') FROM probe p

-- ---------------------------------------------------------------------
-- 2. Tabla
-- ---------------------------------------------------------------------
UNION ALL SELECT 2, '2_TABLE', 'public.notifications', 'ABSENT'
       WHERE NOT EXISTS (SELECT 1 FROM t)
UNION ALL SELECT 2, '2_TABLE', 'relkind',
       CASE relkind WHEN 'r' THEN 'r (tabla)' WHEN 'p' THEN 'p (particionada)'
                    WHEN 'v' THEN 'v (VISTA, no tabla)' WHEN 'm' THEN 'm (materializada)'
                    ELSE relkind::text END
       FROM t
UNION ALL SELECT 2, '2_TABLE', 'owner', owner_name FROM t
UNION ALL SELECT 2, '2_TABLE', 'rls_enabled',
       CASE WHEN relrowsecurity THEN 'ENABLED' ELSE 'DISABLED' END FROM t
UNION ALL SELECT 2, '2_TABLE', 'rls_forced',
       CASE WHEN relforcerowsecurity THEN 'FORCED' ELSE 'NOT_FORCED' END FROM t
UNION ALL SELECT 2, '2_TABLE', 'relacl_is_null',
       CASE WHEN relacl IS NULL
            THEN 'YES (sin ACL explícita: hereda la ACL por defecto del schema)'
            ELSE 'NO (ACL explícita en la tabla)' END
       FROM t
UNION ALL SELECT 2, '2_TABLE', 'explicit_acl', coalesce(relacl::text, '(null)') FROM t

-- ---------------------------------------------------------------------
-- 3. Columnas
-- ---------------------------------------------------------------------
UNION ALL SELECT 3, '3_COLUMNS', a.attname,
       format_type(a.atttypid, a.atttypmod)
       || CASE WHEN a.attnotnull THEN ' NOT NULL' ELSE '' END
       || CASE WHEN d.adbin IS NOT NULL THEN ' DEFAULT ' || pg_get_expr(d.adbin, d.adrelid) ELSE '' END
  FROM t
  JOIN pg_attribute a ON a.attrelid = t.relid
  LEFT JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
 WHERE a.attnum > 0 AND NOT a.attisdropped

-- ---------------------------------------------------------------------
-- 4. Constraints (PK / FK / UNIQUE / CHECK)
-- ---------------------------------------------------------------------
UNION ALL SELECT 4, '4_CONSTRAINTS', c.conname,
       CASE c.contype WHEN 'p' THEN 'PRIMARY KEY · ' WHEN 'f' THEN 'FOREIGN KEY · '
                      WHEN 'u' THEN 'UNIQUE · ' WHEN 'c' THEN 'CHECK · '
                      WHEN 'x' THEN 'EXCLUDE · ' ELSE c.contype::text || ' · ' END
       || pg_get_constraintdef(c.oid, true)
  FROM t
  JOIN pg_constraint c ON c.conrelid = t.relid
UNION ALL SELECT 4, '4_CONSTRAINTS', '(none found)', '-'
       WHERE NOT EXISTS (SELECT 1 FROM pg_constraint c WHERE c.conrelid = (SELECT relid FROM t))

-- ---------------------------------------------------------------------
-- 5. RLS · Policies
-- ---------------------------------------------------------------------
UNION ALL SELECT 5, '5_RLS_POLICIES', p.policyname,
       p.permissive || ' · ' || p.cmd
       || ' · roles=' || array_to_string(p.roles, ',')
       || ' · USING ' || coalesce(p.qual, '-')
       || ' · CHECK ' || coalesce(p.withcheck, '-')
  FROM pg_policies p
 WHERE p.schemaname = 'public' AND p.tablename = 'notifications'
UNION ALL SELECT 5, '5_RLS_POLICIES', '(none found)', '-'
       WHERE NOT EXISTS (SELECT 1 FROM pg_policies p
                          WHERE p.schemaname = 'public' AND p.tablename = 'notifications')

-- ---------------------------------------------------------------------
-- 6. Grants EFECTIVOS por rol (incluye ACL por defecto del schema)
-- ---------------------------------------------------------------------
UNION ALL SELECT 6, '6_GRANTS', r.role_name || ' ' || p.priv,
       CASE WHEN NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r.role_name)
            THEN 'ROLE_MISSING'
            ELSE has_table_privilege(r.role_name::name, t.relid, p.priv::text)::text
       END
  FROM t
  CROSS JOIN (VALUES ('anon'), ('authenticated'), ('service_role')) AS r(role_name)
  CROSS JOIN (VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE')) AS p(priv)
UNION ALL SELECT 6, '6_GRANTS', '(table absent)', 'ABSENT'
       WHERE NOT EXISTS (SELECT 1 FROM t)

-- ---------------------------------------------------------------------
-- 7. Índices
-- ---------------------------------------------------------------------
UNION ALL SELECT 7, '7_INDEXES', i.indexname, i.indexdef
  FROM pg_indexes i
 WHERE i.schemaname = 'public' AND i.tablename = 'notifications'
UNION ALL SELECT 7, '7_INDEXES', '(none found)', '-'
       WHERE NOT EXISTS (SELECT 1 FROM pg_indexes i
                          WHERE i.schemaname = 'public' AND i.tablename = 'notifications')

-- ---------------------------------------------------------------------
-- 8. Triggers (sólo definidos por el usuario, no internos)
-- ---------------------------------------------------------------------
UNION ALL SELECT 8, '8_TRIGGERS', tg.tgname,
       pg_get_triggerdef(tg.oid) || '  ::  ' || pr.proname
  FROM t
  JOIN pg_trigger tg ON tg.tgrelid = t.relid AND NOT tg.tgisinternal
  JOIN pg_proc pr ON pr.oid = tg.tgfoid
UNION ALL SELECT 8, '8_TRIGGERS', '(none found)', '-'
       WHERE NOT EXISTS (
         SELECT 1 FROM pg_trigger tg WHERE tg.tgrelid = (SELECT relid FROM t) AND NOT tg.tgisinternal
       )

-- ---------------------------------------------------------------------
-- 9. Funciones: dependencia real de catálogo + referencia textual
-- ---------------------------------------------------------------------
UNION ALL SELECT * FROM (
  SELECT DISTINCT 9, '9_FUNCTIONS_DEPENDENCY',
         pr.proname || '(' || pg_get_function_identity_arguments(pr.oid) || ')',
         'DEPENDS_ON_TABLE · secdef=' || pr.prosecdef::text
         || ' · search_path=' || coalesce(array_to_string(pr.proconfig, ','), '(default)')
    FROM t
    JOIN pg_depend d
      ON d.refclassid = 'pg_class'::regclass
     AND d.refobjid   = t.relid
     AND d.classid    = 'pg_proc'::regclass
    JOIN pg_proc pr ON pr.oid = d.objid
) dep
UNION ALL SELECT 9, '9_FUNCTIONS_DEPENDENCY', '(none found)', '-'
       WHERE NOT EXISTS (
         SELECT 1 FROM pg_depend d
          WHERE d.refclassid = 'pg_class'::regclass
            AND d.refobjid   = (SELECT relid FROM t)
            AND d.classid    = 'pg_proc'::regclass
       )
UNION ALL SELECT * FROM (
  SELECT DISTINCT 9, '9_FUNCTIONS_TEXTUAL',
         pr.proname || '(' || pg_get_function_identity_arguments(pr.oid) || ')',
         'TEXTUAL_REFERENCE · schema=' || n.nspname
         || ' · secdef=' || pr.prosecdef::text
         || ' · search_path=' || coalesce(array_to_string(pr.proconfig, ','), '(default)')
    FROM pg_proc pr
    JOIN pg_namespace n ON n.oid = pr.pronamespace
   WHERE pr.prosrc ILIKE '%public.notifications%'
) txt

-- ---------------------------------------------------------------------
-- 10. Realtime / publication
-- ---------------------------------------------------------------------
UNION ALL SELECT 10, '10_REALTIME', 'in_publication:' || pt.pubname, 'INCLUDES_TABLE'
  FROM pg_publication_tables pt
 WHERE pt.schemaname = 'public' AND pt.tablename = 'notifications'
UNION ALL SELECT 10, '10_REALTIME', '(not in any publication)', '-'
       WHERE NOT EXISTS (
         SELECT 1 FROM pg_publication_tables pt
          WHERE pt.schemaname = 'public' AND pt.tablename = 'notifications'
       )
UNION ALL SELECT 10, '10_REALTIME', 'publications_in_db',
       coalesce((SELECT string_agg(pubname, ', ') FROM pg_publication), '(ninguna)')

-- ---------------------------------------------------------------------
-- 11. Tablas relacionadas: preferencias / push / tokens / outbox
-- ---------------------------------------------------------------------
UNION ALL SELECT 11, '11_RELATED_TABLES', c.relname,
       'rows_est=' || coalesce(s.n_live_tup::text, '0')
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  LEFT JOIN pg_stat_user_tables s ON s.relid = c.oid
 WHERE n.nspname = 'public'
   AND c.relkind = 'r'
   AND c.relname ~* '(notif|push|token|outbox|preference|subscript)'
   AND c.relname <> 'notifications'
UNION ALL SELECT 11, '11_RELATED_TABLES', '(none found)', '-'
       WHERE NOT EXISTS (
         SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'public' AND c.relkind = 'r'
            AND c.relname ~* '(notif|push|token|outbox|preference|subscript)'
            AND c.relname <> 'notifications'
       )

-- ---------------------------------------------------------------------
-- 12. Claves foráneas y a qué identidad apuntan
-- ---------------------------------------------------------------------
UNION ALL SELECT 12, '12_FOREIGN_KEYS', c.conname,
       'REFERENCES ' || rn.nspname || '.' || rc.relname
       || ' · on_delete=' || c.confdeltype
       || ' · ' || pg_get_constraintdef(c.oid, true)
  FROM t
  JOIN pg_constraint c ON c.conrelid = t.relid AND c.contype = 'f'
  JOIN pg_class rc      ON rc.oid = c.confrelid
  JOIN pg_namespace rn  ON rn.oid = rc.relnamespace
UNION ALL SELECT 12, '12_FOREIGN_KEYS', 'identity_target',
       CASE
         WHEN NOT EXISTS (SELECT 1 FROM t) THEN 'ABSENT'
         WHEN EXISTS (
           SELECT 1 FROM pg_constraint c
             JOIN pg_class rc     ON rc.oid = c.confrelid
             JOIN pg_namespace rn ON rn.oid = rc.relnamespace
            WHERE c.conrelid = (SELECT relid FROM t) AND c.contype = 'f'
              AND rn.nspname = 'public' AND rc.relname = 'users'
         ) THEN 'LEGACY_PUBLIC_USERS'
         WHEN EXISTS (
           SELECT 1 FROM pg_constraint c
             JOIN pg_class rc     ON rc.oid = c.confrelid
             JOIN pg_namespace rn ON rn.oid = rc.relnamespace
            WHERE c.conrelid = (SELECT relid FROM t) AND c.contype = 'f'
              AND ((rn.nspname = 'auth' AND rc.relname = 'users')
                OR (rn.nspname = 'public' AND rc.relname = 'profiles'))
         ) THEN 'V2_IDENTITY'
         ELSE 'NONE_OR_OTHER'
       END
UNION ALL SELECT 12, '12_FOREIGN_KEYS', '(none found)', '-'
       WHERE NOT EXISTS (SELECT 1 FROM pg_constraint c
                          WHERE c.conrelid = (SELECT relid FROM t) AND c.contype = 'f')

-- ---------------------------------------------------------------------
-- 13. Sondas de columnas: vocabulario legacy vs V2
-- ---------------------------------------------------------------------
UNION ALL SELECT 13, '13_COLUMN_PROBES', p.col,
       CASE WHEN EXISTS (
              SELECT 1 FROM pg_attribute a
               WHERE a.attrelid = (SELECT relid FROM t)
                 AND a.attname  = p.col
                 AND a.attnum > 0
                 AND NOT a.attisdropped
            ) THEN 'PRESENT' ELSE 'ABSENT' END
  FROM (VALUES
    ('user_id'), ('actor_id'), ('type'), ('event'), ('intent'), ('category'),
    ('title'), ('content'), ('message'), ('is_read'), ('read_at'),
    ('created_at'), ('expires_at'), ('entity_type'), ('entity_id')
  ) AS p(col)

-- ---------------------------------------------------------------------
-- 14. Veredicto
-- ---------------------------------------------------------------------
UNION ALL SELECT 14, '14_VERDICT', 'substrate',
       CASE
         WHEN NOT EXISTS (SELECT 1 FROM t) THEN 'ABSENT'

         WHEN EXISTS (
                SELECT 1 FROM pg_attribute a
                 WHERE a.attrelid = (SELECT relid FROM t)
                   AND a.attnum > 0 AND NOT a.attisdropped
                   AND a.attname IN ('is_read', 'message')
              )
           OR EXISTS (
                SELECT 1 FROM pg_constraint c
                  JOIN pg_class rc     ON rc.oid = c.confrelid
                  JOIN pg_namespace rn ON rn.oid = rc.relnamespace
                 WHERE c.conrelid = (SELECT relid FROM t) AND c.contype = 'f'
                   AND rn.nspname = 'public' AND rc.relname = 'users'
              )
         THEN 'PRESENT_LEGACY_INCOMPATIBLE'

         WHEN (
                SELECT count(*) FROM pg_attribute a
                 WHERE a.attrelid = (SELECT relid FROM t)
                   AND a.attnum > 0 AND NOT a.attisdropped
                   AND a.attname IN ('user_id', 'type', 'title', 'content', 'created_at')
              ) = 5
         THEN 'PRESENT_V2_COMPATIBLE'

         ELSE 'PARTIAL'
       END
UNION ALL SELECT 14, '14_VERDICT', 'criteria_v2',
       'user_id=' || (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = (SELECT relid FROM t) AND a.attname = 'user_id' AND a.attnum > 0 AND NOT a.attisdropped)::text
       || ' type='    || (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = (SELECT relid FROM t) AND a.attname = 'type'    AND a.attnum > 0 AND NOT a.attisdropped)::text
       || ' title='   || (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = (SELECT relid FROM t) AND a.attname = 'title'   AND a.attnum > 0 AND NOT a.attisdropped)::text
       || ' content=' || (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = (SELECT relid FROM t) AND a.attname = 'content' AND a.attnum > 0 AND NOT a.attisdropped)::text
       || ' created_at=' || (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = (SELECT relid FROM t) AND a.attname = 'created_at' AND a.attnum > 0 AND NOT a.attisdropped)::text
UNION ALL SELECT 14, '14_VERDICT', 'criteria_legacy',
       'message=' || (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = (SELECT relid FROM t) AND a.attname = 'message' AND a.attnum > 0 AND NOT a.attisdropped)::text
       || ' is_read=' || (SELECT count(*) FROM pg_attribute a WHERE a.attrelid = (SELECT relid FROM t) AND a.attname = 'is_read' AND a.attnum > 0 AND NOT a.attisdropped)::text
UNION ALL SELECT 14, '14_VERDICT', 'read_only_statement',
       'YES · single SELECT · no DDL/DML/grants/triggers/functions executed'

ORDER BY 1, 2, 3;
