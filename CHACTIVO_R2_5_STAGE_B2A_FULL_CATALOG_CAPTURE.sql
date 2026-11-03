-- CHACTIVO V2 · R2_5 Stage B2A
-- FULL PRODUCTION CATALOG CAPTURE — READ ONLY
-- Project ref expected: uvggszuvxdrdbaaedqyr
--
-- Run ONLY in the Supabase SQL Editor of the CHACTIVO production project.
-- This script reads PostgreSQL catalog metadata only. It does not read business rows
-- and performs no DDL/DML/RPC. The transaction is explicitly READ ONLY.

BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

WITH
target_tables(schema_name, table_name) AS (
  VALUES
    ('public','profiles'),
    ('public','room_presence'),
    ('public','blocks'),
    ('public','messages'),
    ('public','conversations'),
    ('public','conversation_members'),
    ('public','private_requests'),
    ('public','private_messages'),
    ('public','private_message_receipts'),
    ('public','notifications')
),
target_functions(name, identity_args) AS (
  VALUES
    ('r25_safe_profile_read', 'viewer_id uuid, target_id uuid'),
    ('r25_safe_presence_read', 'viewer_id uuid'),
    ('respond_private_request', 'target_request_id uuid, accept_request boolean'),
    ('send_private_message', 'target_conversation_id uuid, target_client_id text, target_content text, target_message_type text, target_media_path text, target_media_bucket text, target_media_mime text, target_media_size integer, target_reply_to jsonb'),
    ('send_private_request', 'target_user_id uuid, request_message text'),
    ('is_conversation_member', 'target_conversation_id uuid, target_user_id uuid')
),
client_roles(role_name) AS (
  VALUES ('anon'), ('authenticated'), ('service_role')
),
relation_privileges(privilege_name) AS (
  VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')
),
column_privileges(privilege_name) AS (
  VALUES ('SELECT'), ('INSERT'), ('UPDATE'), ('REFERENCES')
),
header AS (
  SELECT jsonb_build_object(
    'captured_at', clock_timestamp(),
    'project_ref', 'uvggszuvxdrdbaaedqyr',
    'database', current_database(),
    'database_oid', (SELECT oid FROM pg_database WHERE datname = current_database()),
    'server_version', current_setting('server_version'),
    'server_version_num', current_setting('server_version_num'),
    'current_user', current_user,
    'session_user', session_user,
    'transaction_isolation', current_setting('transaction_isolation'),
    'transaction_read_only', current_setting('transaction_read_only'),
    'backend_pid', pg_backend_pid(),
    'server_addr', inet_server_addr(),
    'server_port', inet_server_port(),
    'capture_channel', 'SUPABASE_SQL_EDITOR_OWNER_MANUAL'
  ) AS value
),
ssl_evidence AS (
  SELECT COALESCE(
    (
      SELECT jsonb_build_object(
        'pid', s.pid,
        'ssl', s.ssl,
        'version', s.version,
        'cipher', s.cipher,
        'bits', s.bits,
        'client_dn', s.client_dn,
        'client_serial', s.client_serial,
        'issuer_dn', s.issuer_dn
      )
      FROM pg_stat_ssl s
      WHERE s.pid = pg_backend_pid()
    ),
    '{}'::jsonb
  ) AS value
),
tables_json AS (
  SELECT COALESCE(jsonb_agg(tbl ORDER BY tbl->>'schema', tbl->>'name'), '[]'::jsonb) AS value
  FROM (
    SELECT jsonb_build_object(
      'schema', n.nspname,
      'name', c.relname,
      'oid', c.oid,
      'owner', pg_get_userbyid(c.relowner),
      'relkind', c.relkind,
      'rls_enabled', c.relrowsecurity,
      'rls_forced', c.relforcerowsecurity,
      'acl', c.relacl,
      'columns', (
        SELECT COALESCE(jsonb_agg(
          jsonb_build_object(
            'attnum', a.attnum,
            'name', a.attname,
            'type', pg_catalog.format_type(a.atttypid, a.atttypmod),
            'not_null', a.attnotnull,
            'identity', a.attidentity,
            'generated', a.attgenerated,
            'default', pg_get_expr(ad.adbin, ad.adrelid),
            'acl', a.attacl
          )
          ORDER BY a.attnum
        ), '[]'::jsonb)
        FROM pg_attribute a
        LEFT JOIN pg_attrdef ad
          ON ad.adrelid = a.attrelid AND ad.adnum = a.attnum
        WHERE a.attrelid = c.oid
          AND a.attnum > 0
          AND NOT a.attisdropped
      ),
      'constraints', (
        SELECT COALESCE(jsonb_agg(
          jsonb_build_object(
            'oid', con.oid,
            'name', con.conname,
            'type', con.contype,
            'validated', con.convalidated,
            'deferrable', con.condeferrable,
            'deferred', con.condeferred,
            'definition', pg_get_constraintdef(con.oid, true)
          )
          ORDER BY con.conname
        ), '[]'::jsonb)
        FROM pg_constraint con
        WHERE con.conrelid = c.oid
      ),
      'indexes', (
        SELECT COALESCE(jsonb_agg(
          jsonb_build_object(
            'index_oid', i.indexrelid,
            'name', ic.relname,
            'unique', i.indisunique,
            'primary', i.indisprimary,
            'valid', i.indisvalid,
            'ready', i.indisready,
            'definition', pg_get_indexdef(i.indexrelid)
          )
          ORDER BY ic.relname
        ), '[]'::jsonb)
        FROM pg_index i
        JOIN pg_class ic ON ic.oid = i.indexrelid
        WHERE i.indrelid = c.oid
      )
    ) AS tbl
    FROM target_tables t
    JOIN pg_namespace n ON n.nspname = t.schema_name
    JOIN pg_class c ON c.relnamespace = n.oid AND c.relname = t.table_name
  ) q
),
functions_json AS (
  SELECT COALESCE(jsonb_agg(fn ORDER BY fn->>'name', fn->>'identity_args'), '[]'::jsonb) AS value
  FROM (
    SELECT jsonb_build_object(
      'oid', p.oid,
      'schema', n.nspname,
      'name', p.proname,
      'identity_args', pg_get_function_identity_arguments(p.oid),
      'result', pg_get_function_result(p.oid),
      'owner', pg_get_userbyid(p.proowner),
      'security_definer', p.prosecdef,
      'volatility', p.provolatile,
      'parallel', p.proparallel,
      'config', p.proconfig,
      'acl', p.proacl,
      'prosrc', p.prosrc,
      'definition', pg_get_functiondef(p.oid),
      'effective_execute', (
        SELECT jsonb_object_agg(r.role_name, has_function_privilege(r.role_name, p.oid, 'EXECUTE'))
        FROM client_roles r
      )
    ) AS fn
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    JOIN target_functions tf
      ON tf.name = p.proname
     AND tf.identity_args = pg_get_function_identity_arguments(p.oid)
    WHERE n.nspname = 'public'
  ) q
),
policies_json AS (
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'schemaname', schemaname,
      'tablename', tablename,
      'policyname', policyname,
      'permissive', permissive,
      'roles', roles,
      'cmd', cmd,
      'qual', qual,
      'with_check', with_check
    )
    ORDER BY tablename, policyname
  ), '[]'::jsonb) AS value
  FROM pg_policies
  WHERE schemaname = 'public'
),
triggers_json AS (
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'oid', tg.oid,
      'schema', n.nspname,
      'table', c.relname,
      'name', tg.tgname,
      'enabled', tg.tgenabled,
      'internal', tg.tgisinternal,
      'function_oid', tg.tgfoid,
      'definition', pg_get_triggerdef(tg.oid, true)
    )
    ORDER BY c.relname, tg.tgname
  ), '[]'::jsonb) AS value
  FROM pg_trigger tg
  JOIN pg_class c ON c.oid = tg.tgrelid
  JOIN pg_namespace n ON n.oid = c.relnamespace
  JOIN target_tables tt ON tt.schema_name = n.nspname AND tt.table_name = c.relname
  WHERE NOT tg.tgisinternal
),
effective_relation_privileges_json AS (
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'role', r.role_name,
      'schema', tt.schema_name,
      'table', tt.table_name,
      'privilege', p.privilege_name,
      'has_privilege',
        has_table_privilege(
          r.role_name,
          format('%I.%I', tt.schema_name, tt.table_name),
          p.privilege_name
        )
    )
    ORDER BY r.role_name, tt.table_name, p.privilege_name
  ), '[]'::jsonb) AS value
  FROM client_roles r
  CROSS JOIN target_tables tt
  CROSS JOIN relation_privileges p
),
effective_column_privileges_json AS (
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'role', r.role_name,
      'schema', n.nspname,
      'table', c.relname,
      'column', a.attname,
      'privilege', cp.privilege_name,
      'has_privilege',
        has_column_privilege(
          r.role_name,
          c.oid,
          a.attnum,
          cp.privilege_name
        )
    )
    ORDER BY r.role_name, c.relname, a.attnum, cp.privilege_name
  ), '[]'::jsonb) AS value
  FROM client_roles r
  CROSS JOIN target_tables tt
  JOIN pg_namespace n ON n.nspname = tt.schema_name
  JOIN pg_class c ON c.relnamespace = n.oid AND c.relname = tt.table_name
  JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum > 0 AND NOT a.attisdropped
  CROSS JOIN column_privileges cp
),
default_acl_json AS (
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'oid', d.oid,
      'role', pg_get_userbyid(d.defaclrole),
      'namespace', COALESCE(n.nspname, ''),
      'object_type', d.defaclobjtype,
      'acl', d.defaclacl
    )
    ORDER BY pg_get_userbyid(d.defaclrole), COALESCE(n.nspname, ''), d.defaclobjtype
  ), '[]'::jsonb) AS value
  FROM pg_default_acl d
  LEFT JOIN pg_namespace n ON n.oid = d.defaclnamespace
),
role_memberships_json AS (
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'role', role_r.rolname,
      'member', member_r.rolname,
      'grantor', grantor_r.rolname,
      'admin_option', m.admin_option,
      'inherit_option', m.inherit_option,
      'set_option', m.set_option
    )
    ORDER BY role_r.rolname, member_r.rolname
  ), '[]'::jsonb) AS value
  FROM pg_auth_members m
  JOIN pg_roles role_r ON role_r.oid = m.roleid
  JOIN pg_roles member_r ON member_r.oid = m.member
  JOIN pg_roles grantor_r ON grantor_r.oid = m.grantor
  WHERE role_r.rolname IN ('anon','authenticated','service_role','postgres')
     OR member_r.rolname IN ('anon','authenticated','service_role','postgres')
),
b2a_absence_json AS (
  SELECT jsonb_build_object(
    'r25_safe_profile_list_count', (
      SELECT count(*)
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = 'r25_safe_profile_list'
    ),
    'r25_safe_top_participants_count', (
      SELECT count(*)
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = 'r25_safe_top_participants'
    )
  ) AS value
)
SELECT jsonb_pretty(
  jsonb_build_object(
    'header', (SELECT value FROM header),
    'ssl_evidence', (SELECT value FROM ssl_evidence),
    'catalog', jsonb_build_object(
      'tables', (SELECT value FROM tables_json),
      'functions', (SELECT value FROM functions_json),
      'policies', (SELECT value FROM policies_json),
      'triggers', (SELECT value FROM triggers_json),
      'effective_relation_privileges', (SELECT value FROM effective_relation_privileges_json),
      'effective_column_privileges', (SELECT value FROM effective_column_privileges_json),
      'default_acl', (SELECT value FROM default_acl_json),
      'role_memberships', (SELECT value FROM role_memberships_json)
    ),
    'b2a_expected_absence', (SELECT value FROM b2a_absence_json)
  )
) AS r25_b2a_full_catalog_capture;

ROLLBACK;
