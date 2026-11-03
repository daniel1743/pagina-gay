-- CHACTIVO V2 / AF2-R1 / owner-run catalog packet 1.0
-- PREPARE ONLY: the agent has not executed this SQL, locally or remotely.
-- Owner must first verify project uvggszuvxdrdbaaedqyr in the Dashboard URL.
-- Run this ENTIRE file once, in one SQL Editor request; do not select fragments.
-- Automatic guards stop capture unless READ ONLY + REPEATABLE READ are active.
-- No fallback to READ WRITE, no business functions, no Auth/product rows.
-- PostgreSQL >= 12. Optional newer catalog fields use to_jsonb or version guards.
-- Export the FINAL SELECT result (all rows, including 99_footer) without editing.
-- Definitions are evidence TEXT, never executed. Protect the raw export: a
-- pre-existing SQL definition/default might itself contain a hardcoded secret.
-- Null fields can mean unsupported/not configured; never silently mean absent.

BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SHOW transaction_read_only;
SHOW transaction_isolation;
SELECT pg_catalog.current_database() AS database_name,
       CURRENT_USER AS execution_role,
       pg_catalog.version() AS postgres_version,
       pg_catalog.current_setting('transaction_read_only') AS transaction_read_only,
       pg_catalog.current_setting('transaction_isolation') AS transaction_isolation
ORDER BY database_name, execution_role;

-- Division by zero intentionally aborts if the required boundary is missing.
SELECT 1 / CASE WHEN
    pg_catalog.current_setting('transaction_read_only') = 'on'
    AND pg_catalog.current_setting('transaction_isolation') = 'repeatable read'
    AND pg_catalog.current_setting('server_version_num')::integer >= 120000
    AND (pg_catalog.current_setting('app.settings.project_ref', true) IS NULL
         OR pg_catalog.current_setting('app.settings.project_ref', true) = ''
         OR pg_catalog.current_setting('app.settings.project_ref', true) = 'uvggszuvxdrdbaaedqyr')
    THEN 1 ELSE 0 END AS readonly_boundary_verified
ORDER BY readonly_boundary_verified;

WITH RECURSIVE
guard AS MATERIALIZED (
    SELECT 1 / CASE WHEN
        pg_catalog.current_setting('transaction_read_only') = 'on'
        AND pg_catalog.current_setting('transaction_isolation') = 'repeatable read'
        AND pg_catalog.current_setting('server_version_num')::integer >= 120000
        AND (pg_catalog.current_setting('app.settings.project_ref', true) IS NULL
             OR pg_catalog.current_setting('app.settings.project_ref', true) = ''
             OR pg_catalog.current_setting('app.settings.project_ref', true) = 'uvggszuvxdrdbaaedqyr')
        THEN 1 ELSE 0 END AS proof
),
namespaces AS MATERIALIZED (
    SELECT n.* FROM pg_catalog.pg_namespace n
),
application_schemas AS MATERIALIZED (
    SELECT n.* FROM namespaces n
    WHERE n.nspname <> 'information_schema' AND n.nspname !~ '^pg_'
      AND n.nspname <> 'auth'
),
base_relations AS MATERIALIZED (
    SELECT c.* FROM pg_catalog.pg_class c
    JOIN application_schemas n ON n.oid=c.relnamespace
),
-- Auth metadata is limited to FK/dependency neighbours of non-system objects.
-- Auth helpers' definitions are security metadata; no Auth row is queried.
auth_neighbours(oid) AS (
    SELECT k.confrelid FROM pg_catalog.pg_constraint k
    WHERE k.conrelid IN (SELECT oid FROM base_relations) AND k.confrelid<>0
    UNION
    SELECT k.conrelid FROM pg_catalog.pg_constraint k
    WHERE k.confrelid IN (SELECT oid FROM base_relations)
    UNION
    SELECT d.refobjid FROM pg_catalog.pg_depend d
    WHERE d.refclassid='pg_catalog.pg_class'::regclass
      AND (
        (d.classid='pg_catalog.pg_proc'::regclass AND d.objid IN (
            SELECT p.oid FROM pg_catalog.pg_proc p JOIN application_schemas n ON n.oid=p.pronamespace))
        OR (d.classid='pg_catalog.pg_rewrite'::regclass AND d.objid IN (
            SELECT w.oid FROM pg_catalog.pg_rewrite w WHERE w.ev_class IN (SELECT oid FROM base_relations)))
        OR (d.classid='pg_catalog.pg_policy'::regclass AND d.objid IN (
            SELECT p.oid FROM pg_catalog.pg_policy p WHERE p.polrelid IN (SELECT oid FROM base_relations)))
        OR (d.classid='pg_catalog.pg_class'::regclass AND d.objid IN (SELECT oid FROM base_relations))
      )
),
auth_relations AS MATERIALIZED (
    SELECT c.* FROM pg_catalog.pg_class c JOIN namespaces n ON n.oid=c.relnamespace
    WHERE n.nspname='auth' AND c.oid IN (SELECT oid FROM auth_neighbours)
),
relations AS MATERIALIZED (
    SELECT * FROM base_relations UNION SELECT * FROM auth_relations
),
functions AS MATERIALIZED (
    SELECT p.* FROM pg_catalog.pg_proc p JOIN namespaces n ON n.oid=p.pronamespace
    WHERE n.nspname <> 'information_schema' AND n.nspname !~ '^pg_'
),
columns AS MATERIALIZED (
    SELECT a.* FROM pg_catalog.pg_attribute a JOIN relations c ON c.oid=a.attrelid
    WHERE a.attnum>0 AND NOT a.attisdropped
),
type_seeds AS MATERIALIZED (
    SELECT t.* FROM pg_catalog.pg_type t JOIN namespaces n ON n.oid=t.typnamespace
    WHERE (n.nspname <> 'information_schema' AND n.nspname !~ '^pg_' AND n.nspname<>'auth')
       OR t.oid IN (SELECT atttypid FROM columns)
       OR t.oid IN (SELECT prorettype FROM functions)
       OR t.oid IN (SELECT pg_catalog.unnest(p.proargtypes::oid[]) FROM functions p)
       OR t.oid IN (SELECT pg_catalog.unnest(p.proallargtypes) FROM functions p)
),
type_ids(oid) AS (
    SELECT oid FROM type_seeds
    UNION
    SELECT t2.oid FROM type_ids x JOIN pg_catalog.pg_type t ON t.oid=x.oid
    JOIN pg_catalog.pg_type t2 ON t2.oid=t.typbasetype OR t2.oid=t.typelem
),
types AS MATERIALIZED (
    SELECT t.* FROM pg_catalog.pg_type t WHERE t.oid IN (SELECT oid FROM type_ids)
),
constraints AS MATERIALIZED (
    SELECT k.* FROM pg_catalog.pg_constraint k
    WHERE k.conrelid IN (SELECT oid FROM relations)
       OR k.confrelid IN (SELECT oid FROM relations)
       OR k.contypid IN (SELECT oid FROM types)
),
roles_of_interest AS MATERIALIZED (
    SELECT r.oid,r.rolname FROM pg_catalog.pg_roles r
    WHERE r.rolname IN ('anon','authenticated','service_role')
),
-- Scope OIDs support dependencies and shared ownership/role dependencies.
scope_objects(classid,objid) AS MATERIALIZED (
    SELECT 'pg_catalog.pg_class'::regclass::oid,oid FROM relations
    UNION SELECT 'pg_catalog.pg_proc'::regclass::oid,oid FROM functions
    UNION SELECT 'pg_catalog.pg_type'::regclass::oid,oid FROM types
    UNION SELECT 'pg_catalog.pg_constraint'::regclass::oid,oid FROM constraints
    UNION SELECT 'pg_catalog.pg_policy'::regclass::oid,oid FROM pg_catalog.pg_policy WHERE polrelid IN (SELECT oid FROM relations)
    UNION SELECT 'pg_catalog.pg_trigger'::regclass::oid,oid FROM pg_catalog.pg_trigger WHERE tgrelid IN (SELECT oid FROM relations)
    UNION SELECT 'pg_catalog.pg_rewrite'::regclass::oid,oid FROM pg_catalog.pg_rewrite WHERE ev_class IN (SELECT oid FROM relations)
    UNION SELECT 'pg_catalog.pg_namespace'::regclass::oid,oid FROM application_schemas
),
role_paths(root_oid,role_oid,path) AS (
    SELECT r.oid,r.oid,ARRAY[r.oid]::oid[] FROM roles_of_interest r
    UNION ALL
    SELECT p.root_oid,m.roleid,p.path||m.roleid
    FROM role_paths p JOIN pg_catalog.pg_auth_members m ON m.member=p.role_oid
    WHERE NOT m.roleid=ANY(p.path)
),
catalog_rows AS MATERIALIZED (
SELECT 10 AS section_order, '10_schema_scope'::text AS section, (n.nspname)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'schema',n.nspname,'oid',n.oid,'owner',pg_catalog.pg_get_userbyid(n.nspowner),
    'scope',CASE WHEN n.nspname='auth' THEN 'SELECTED_SECURITY_FK_DEPENDENCY_METADATA'
                 WHEN a.oid IS NOT NULL THEN 'FULL_NON_SYSTEM_METADATA' ELSE 'EXCLUDED_SYSTEM_METADATA' END,
    'reason',CASE WHEN n.nspname='auth' THEN 'No user rows; only selected relations and security helpers'
                  WHEN a.oid IS NULL THEN 'System namespace; referenced identities/types may still appear' ELSE 'Complete metadata in application/platform namespace' END,
    'raw_acl',pg_catalog.to_jsonb(n.nspacl),'resolved_acl',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'grantor_oid', x.grantor, 'grantor', pg_catalog.pg_get_userbyid(x.grantor),
        'grantee_oid', x.grantee, 'grantee', CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee)::text END,
        'privilege', x.privilege_type, 'grantable', x.is_grantable)
        ORDER BY x.grantee, x.grantor, x.privilege_type, x.is_grantable)
        FROM pg_catalog.aclexplode(COALESCE(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) x), '[]'::jsonb),
    'effective_roles',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('role',r.rolname,
      'usage',pg_catalog.has_schema_privilege(r.oid,n.oid,'USAGE'),
      'create',pg_catalog.has_schema_privilege(r.oid,n.oid,'CREATE')) ORDER BY r.rolname) FROM roles_of_interest r),'[]'::jsonb)) AS payload
FROM namespaces n LEFT JOIN application_schemas a ON a.oid=n.oid
UNION ALL
SELECT 11 AS section_order, '11_relations'::text AS section, (pg_catalog.format('%I.%I',n.nspname,c.relname))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',c.oid,'schema',n.nspname,'relation',c.relname,'relkind',c.relkind,
    'owner',pg_catalog.pg_get_userbyid(c.relowner),'rls_enabled',c.relrowsecurity,
    'rls_forced',c.relforcerowsecurity,'reloptions',pg_catalog.to_jsonb(c.reloptions),
    'is_partition',c.relispartition,'persistence',c.relpersistence,'replica_identity',c.relreplident,
    'partition_key',CASE WHEN c.relkind='p' THEN pg_catalog.pg_get_partkeydef(c.oid) ELSE NULL END,
    'partition_bound',pg_catalog.pg_get_expr(c.relpartbound,c.oid,false),
    'raw_acl',pg_catalog.to_jsonb(c.relacl),'resolved_acl',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'grantor_oid', x.grantor, 'grantor', pg_catalog.pg_get_userbyid(x.grantor),
        'grantee_oid', x.grantee, 'grantee', CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee)::text END,
        'privilege', x.privilege_type, 'grantable', x.is_grantable)
        ORDER BY x.grantee, x.grantor, x.privilege_type, x.is_grantable)
        FROM pg_catalog.aclexplode(COALESCE(c.relacl,pg_catalog.acldefault(CASE WHEN c.relkind='S' THEN 's'::"char" ELSE 'r'::"char" END,c.relowner))) x), '[]'::jsonb)) AS payload
FROM relations c JOIN namespaces n ON n.oid=c.relnamespace
UNION ALL
SELECT 12 AS section_order, '12_columns'::text AS section, (pg_catalog.format('%I.%I.%s.%I',n.nspname,c.relname,pg_catalog.lpad(a.attnum::text,5,'0'),a.attname))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'relation_oid',c.oid,'schema',n.nspname,'relation',c.relname,'ordinal',a.attnum,'column',a.attname,
    'type_oid',a.atttypid,'complete_type',pg_catalog.format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'nullable',NOT a.attnotnull,
    'domain_not_null',t.typnotnull,'domain_base_type',CASE WHEN t.typtype='d' THEN pg_catalog.format_type(t.typbasetype,t.typtypmod) END,
    'default_expression',pg_catalog.pg_get_expr(d.adbin,d.adrelid,false),
    'identity',a.attidentity,'generated',a.attgenerated,
    'is_local',a.attislocal,'inheritance_count',a.attinhcount,
    'collation',CASE WHEN a.attcollation<>0 THEN a.attcollation::regcollation::text END,
    'enum_values',COALESCE((SELECT pg_catalog.jsonb_agg(e.enumlabel ORDER BY e.enumsortorder,e.oid)
      FROM pg_catalog.pg_enum e WHERE e.enumtypid=CASE WHEN t.typtype='d' THEN t.typbasetype WHEN t.typelem<>0 THEN t.typelem ELSE t.oid END),'[]'::jsonb),
    'raw_acl',pg_catalog.to_jsonb(a.attacl),'explicit_column_acl',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'grantor_oid', x.grantor, 'grantor', pg_catalog.pg_get_userbyid(x.grantor),
        'grantee_oid', x.grantee, 'grantee', CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee)::text END,
        'privilege', x.privilege_type, 'grantable', x.is_grantable)
        ORDER BY x.grantee, x.grantor, x.privilege_type, x.is_grantable)
        FROM pg_catalog.aclexplode(COALESCE(a.attacl,'{}'::aclitem[])) x), '[]'::jsonb)) AS payload
FROM columns a JOIN relations c ON c.oid=a.attrelid JOIN namespaces n ON n.oid=c.relnamespace
JOIN pg_catalog.pg_type t ON t.oid=a.atttypid
LEFT JOIN pg_catalog.pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
UNION ALL
SELECT 13 AS section_order, '13_types'::text AS section, (t.oid::text)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',t.oid,'schema',n.nspname,'name',t.typname,'kind',t.typtype,'category',t.typcategory,
    'formatted_type',pg_catalog.format_type(t.oid,NULL),'owner',pg_catalog.pg_get_userbyid(t.typowner),
    'base_type_oid',t.typbasetype,'element_type_oid',t.typelem,'array_type_oid',t.typarray,
    'relation_oid',t.typrelid,'domain_not_null',t.typnotnull,'domain_default',t.typdefault,
    'domain_default_expression',pg_catalog.pg_get_expr(t.typdefaultbin,0,false),
    'enum_values',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('label',e.enumlabel,'sort',e.enumsortorder)
      ORDER BY e.enumsortorder,e.oid) FROM pg_catalog.pg_enum e WHERE e.enumtypid=t.oid),'[]'::jsonb),
    'range_metadata',(SELECT pg_catalog.to_jsonb(g) FROM pg_catalog.pg_range g WHERE g.rngtypid=t.oid),
    'raw_acl',pg_catalog.to_jsonb(t.typacl),'resolved_acl',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'grantor_oid', x.grantor, 'grantor', pg_catalog.pg_get_userbyid(x.grantor),
        'grantee_oid', x.grantee, 'grantee', CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee)::text END,
        'privilege', x.privilege_type, 'grantable', x.is_grantable)
        ORDER BY x.grantee, x.grantor, x.privilege_type, x.is_grantable)
        FROM pg_catalog.aclexplode(COALESCE(t.typacl,pg_catalog.acldefault('T',t.typowner))) x), '[]'::jsonb)) AS payload
FROM types t JOIN namespaces n ON n.oid=t.typnamespace
UNION ALL
SELECT 14 AS section_order, '14_constraints'::text AS section, (k.oid::text)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',k.oid,'schema',n.nspname,'relation_oid',k.conrelid,'relation',c.relname,
    'domain_type_oid',k.contypid,'name',k.conname,'type',k.contype,'validated',k.convalidated,
    'deferrable',k.condeferrable,'initially_deferred',k.condeferred,'is_local',k.conislocal,
    'inheritance_count',k.coninhcount,'no_inherit',k.connoinherit,
    'definition',pg_catalog.pg_get_constraintdef(k.oid,false),'source_columns',pg_catalog.to_jsonb(k.conkey),
    'destination_schema',dn.nspname,'destination_relation',dc.relname,'destination_oid',k.confrelid,
    'destination_columns',pg_catalog.to_jsonb(k.confkey),'match_type',k.confmatchtype,
    'on_update',CASE k.confupdtype WHEN 'a' THEN 'NO ACTION' WHEN 'r' THEN 'RESTRICT' WHEN 'c' THEN 'CASCADE' WHEN 'n' THEN 'SET NULL' WHEN 'd' THEN 'SET DEFAULT' END,
    'on_delete',CASE k.confdeltype WHEN 'a' THEN 'NO ACTION' WHEN 'r' THEN 'RESTRICT' WHEN 'c' THEN 'CASCADE' WHEN 'n' THEN 'SET NULL' WHEN 'd' THEN 'SET DEFAULT' END,
    'supporting_index_oid',k.conindid,'parent_constraint_oid',pg_catalog.to_jsonb(k)->'conparentid') AS payload
FROM constraints k JOIN namespaces n ON n.oid=k.connamespace
LEFT JOIN pg_catalog.pg_class c ON c.oid=k.conrelid
LEFT JOIN pg_catalog.pg_class dc ON dc.oid=k.confrelid
LEFT JOIN namespaces dn ON dn.oid=dc.relnamespace
UNION ALL
SELECT 15 AS section_order, '15_indexes'::text AS section, (pg_catalog.format('%I.%I',ni.nspname,ci.relname))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',i.indexrelid,'schema',n.nspname,'relation',c.relname,'index_schema',ni.nspname,'name',ci.relname,
    'unique',i.indisunique,'primary',i.indisprimary,'exclusion',i.indisexclusion,
    'valid',i.indisvalid,'ready',i.indisready,'live',i.indislive,'replica_identity',i.indisreplident,
    'key_attribute_count',i.indnkeyatts,'total_attribute_count',i.indnatts,
    'nulls_not_distinct',pg_catalog.to_jsonb(i)->'indnullsnotdistinct',
    'predicate',pg_catalog.pg_get_expr(i.indpred,i.indrelid,false),
    'expressions',pg_catalog.pg_get_expr(i.indexprs,i.indrelid,false),
    'definition',pg_catalog.pg_get_indexdef(i.indexrelid,0,false),'view_definition',v.indexdef,
    'attributes',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('position',s.pos,
      'definition',pg_catalog.pg_get_indexdef(i.indexrelid,s.pos,false),'included',s.pos>i.indnkeyatts)
      ORDER BY s.pos) FROM pg_catalog.generate_series(1,i.indnatts) s(pos)),'[]'::jsonb)) AS payload
FROM pg_catalog.pg_index i JOIN relations c ON c.oid=i.indrelid
JOIN namespaces n ON n.oid=c.relnamespace JOIN pg_catalog.pg_class ci ON ci.oid=i.indexrelid
JOIN namespaces ni ON ni.oid=ci.relnamespace
LEFT JOIN pg_catalog.pg_indexes v ON v.schemaname=ni.nspname AND v.indexname=ci.relname
UNION ALL
SELECT 16 AS section_order, '16_views'::text AS section, (pg_catalog.format('%I.%I',n.nspname,c.relname))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',c.oid,'schema',n.nspname,'name',c.relname,'kind',c.relkind,
    'owner',pg_catalog.pg_get_userbyid(c.relowner),'definition',pg_catalog.pg_get_viewdef(c.oid,false),
    'pg_views_definition',v.definition,'pg_matviews_definition',m.definition,
    'populated',CASE WHEN c.relkind='m' THEN c.relispopulated END,
    'reloptions',pg_catalog.to_jsonb(c.reloptions),
    'security_invoker',CASE WHEN pg_catalog.current_setting('server_version_num')::integer>=150000
      THEN COALESCE('security_invoker=true'=ANY(c.reloptions),false) END,
    'security_barrier',COALESCE('security_barrier=true'=ANY(c.reloptions),false),
    'raw_acl',pg_catalog.to_jsonb(c.relacl),'resolved_acl',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'grantor_oid', x.grantor, 'grantor', pg_catalog.pg_get_userbyid(x.grantor),
        'grantee_oid', x.grantee, 'grantee', CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee)::text END,
        'privilege', x.privilege_type, 'grantable', x.is_grantable)
        ORDER BY x.grantee, x.grantor, x.privilege_type, x.is_grantable)
        FROM pg_catalog.aclexplode(COALESCE(c.relacl,pg_catalog.acldefault('r',c.relowner))) x), '[]'::jsonb)) AS payload
FROM relations c JOIN namespaces n ON n.oid=c.relnamespace
LEFT JOIN pg_catalog.pg_views v ON v.schemaname=n.nspname AND v.viewname=c.relname
LEFT JOIN pg_catalog.pg_matviews m ON m.schemaname=n.nspname AND m.matviewname=c.relname
WHERE c.relkind IN ('v','m')
UNION ALL
SELECT 17 AS section_order, '17_functions'::text AS section, (pg_catalog.format('%I.%I(%s)',n.nspname,p.proname,pg_catalog.pg_get_function_identity_arguments(p.oid)))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',p.oid,'schema',n.nspname,'name',p.proname,'kind',p.prokind,
    'identity_arguments',pg_catalog.pg_get_function_identity_arguments(p.oid),
    'arguments',pg_catalog.pg_get_function_arguments(p.oid),'return_type',pg_catalog.pg_get_function_result(p.oid),
    'owner',pg_catalog.pg_get_userbyid(p.proowner),'language',l.lanname,
    'security_mode',CASE WHEN p.prosecdef THEN 'DEFINER' ELSE 'INVOKER' END,
    'volatility',p.provolatile,'parallel',p.proparallel,'strict',p.proisstrict,'leakproof',p.proleakproof,
    'proconfig',pg_catalog.to_jsonb(p.proconfig),
    'search_path',COALESCE((SELECT pg_catalog.jsonb_agg(x ORDER BY x) FROM pg_catalog.unnest(p.proconfig) x WHERE x LIKE 'search_path=%'),'[]'::jsonb),
    'search_path_explicit',EXISTS(SELECT 1 FROM pg_catalog.unnest(p.proconfig) x WHERE x LIKE 'search_path=%'),
    'raw_acl',pg_catalog.to_jsonb(p.proacl),'resolved_acl',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'grantor_oid', x.grantor, 'grantor', pg_catalog.pg_get_userbyid(x.grantor),
        'grantee_oid', x.grantee, 'grantee', CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee)::text END,
        'privilege', x.privilege_type, 'grantable', x.is_grantable)
        ORDER BY x.grantee, x.grantor, x.privilege_type, x.is_grantable)
        FROM pg_catalog.aclexplode(COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner))) x), '[]'::jsonb),
    'definition',CASE WHEN p.prokind IN ('f','p','w') THEN pg_catalog.pg_get_functiondef(p.oid) END,
    'definition_status',CASE WHEN p.prokind='a' THEN 'AGGREGATE_NOT_PASSED_TO_PG_GET_FUNCTIONDEF' ELSE 'DECOMPILED_DEFINITION' END,
    'extension',(SELECT e.extname FROM pg_catalog.pg_depend d JOIN pg_catalog.pg_extension e ON e.oid=d.refobjid
      WHERE d.classid='pg_catalog.pg_proc'::regclass AND d.objid=p.oid
        AND d.refclassid='pg_catalog.pg_extension'::regclass AND d.deptype='e' ORDER BY e.extname,e.oid LIMIT 1)) AS payload
FROM functions p JOIN namespaces n ON n.oid=p.pronamespace JOIN pg_catalog.pg_language l ON l.oid=p.prolang
UNION ALL
SELECT 18 AS section_order, '18_policies'::text AS section, (pg_catalog.format('%I.%I.%I',n.nspname,c.relname,p.polname))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',p.oid,'schema',n.nspname,'relation',c.relname,'name',p.polname,'command_code',p.polcmd,
    'command',v.cmd,'permissive',p.polpermissive,'roles',pg_catalog.to_jsonb(v.roles),
    'role_oids',pg_catalog.to_jsonb(p.polroles),'using',pg_catalog.pg_get_expr(p.polqual,p.polrelid,false),
    'with_check',pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid,false),
    'rls_enabled',c.relrowsecurity,'rls_forced',c.relforcerowsecurity,
    'flag_named_public_policy',p.polname IN ('messages_select_public','message_reactions_select_public'),
    'flag_membership_reference',COALESCE(pg_catalog.pg_get_expr(p.polqual,p.polrelid,false),'') ILIKE '%is_conversation_member%'
      OR COALESCE(pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid,false),'') ILIKE '%is_conversation_member%') AS payload
FROM pg_catalog.pg_policy p JOIN relations c ON c.oid=p.polrelid JOIN namespaces n ON n.oid=c.relnamespace
LEFT JOIN pg_catalog.pg_policies v ON v.schemaname=n.nspname AND v.tablename=c.relname AND v.policyname=p.polname
UNION ALL
SELECT 19 AS section_order, '19_triggers'::text AS section, (pg_catalog.format('%I.%I.%I',n.nspname,c.relname,t.tgname))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',t.oid,'schema',n.nspname,'relation',c.relname,'name',t.tgname,'enabled',t.tgenabled,
    'definition',pg_catalog.pg_get_triggerdef(t.oid,false),'function_oid',t.tgfoid,
    'function_identity',t.tgfoid::regprocedure::text,'parent_trigger_oid',pg_catalog.to_jsonb(t)->'tgparentid',
    'constraint_oid',t.tgconstraint,'deferrable',t.tgdeferrable,'initially_deferred',t.tginitdeferred) AS payload
FROM pg_catalog.pg_trigger t JOIN relations c ON c.oid=t.tgrelid JOIN namespaces n ON n.oid=c.relnamespace WHERE NOT t.tgisinternal
UNION ALL
SELECT 20 AS section_order, '20_roles'::text AS section, (r.rolname)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',r.oid,'name',r.rolname,'superuser',r.rolsuper,'inherit',r.rolinherit,
    'create_role',r.rolcreaterole,'create_db',r.rolcreatedb,'login',r.rolcanlogin,
    'replication',r.rolreplication,'bypass_rls',r.rolbypassrls,'connection_limit',r.rolconnlimit) AS payload
FROM pg_catalog.pg_roles r
UNION ALL
SELECT 21 AS section_order, '21_role_memberships'::text AS section, (m.roleid::text||':'||m.member::text||':'||m.grantor::text)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'role_oid',m.roleid,'role',pg_catalog.pg_get_userbyid(m.roleid),
    'member_oid',m.member,'member',pg_catalog.pg_get_userbyid(m.member),
    'grantor_oid',m.grantor,'grantor',pg_catalog.pg_get_userbyid(m.grantor),
    'admin_option',m.admin_option,'inherit_option',pg_catalog.to_jsonb(m)->'inherit_option','set_option',pg_catalog.to_jsonb(m)->'set_option') AS payload
FROM pg_catalog.pg_auth_members m
UNION ALL
SELECT 22 AS section_order, '22_effective_role_paths'::text AS section, (r.rolname||':'||p.role_oid::text||':'||pg_catalog.array_to_string(p.path,','))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'root_role',r.rolname,'reachable_role',pg_catalog.pg_get_userbyid(p.role_oid),'path',pg_catalog.to_jsonb(p.path),
    'member',pg_catalog.pg_has_role(r.oid,p.role_oid,'MEMBER'),
    'usage_without_set_role',pg_catalog.pg_has_role(r.oid,p.role_oid,'USAGE'),
    'can_set_role',CASE WHEN pg_catalog.current_setting('server_version_num')::integer>=160000
      THEN pg_catalog.pg_has_role(r.oid,p.role_oid,'SET') END) AS payload
FROM role_paths p JOIN roles_of_interest r ON r.oid=p.root_oid
UNION ALL
SELECT 23 AS section_order, '23_default_acl'::text AS section, (d.oid::text)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',d.oid,'owner',pg_catalog.pg_get_userbyid(d.defaclrole),'schema',n.nspname,
    'schema_oid',d.defaclnamespace,'object_type',d.defaclobjtype,
    'raw_acl',pg_catalog.to_jsonb(d.defaclacl),'expanded_acl',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'grantor_oid', x.grantor, 'grantor', pg_catalog.pg_get_userbyid(x.grantor),
        'grantee_oid', x.grantee, 'grantee', CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee)::text END,
        'privilege', x.privilege_type, 'grantable', x.is_grantable)
        ORDER BY x.grantee, x.grantor, x.privilege_type, x.is_grantable)
        FROM pg_catalog.aclexplode(d.defaclacl) x), '[]'::jsonb)) AS payload
FROM pg_catalog.pg_default_acl d LEFT JOIN namespaces n ON n.oid=d.defaclnamespace
UNION ALL
SELECT 24 AS section_order, '24_effective_relation_privileges'::text AS section, (pg_catalog.format('%I.%I',n.nspname,c.relname))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'schema',n.nspname,'relation',c.relname,'oid',c.oid,'rls_enabled',c.relrowsecurity,'rls_forced',c.relforcerowsecurity,
    'meaning','SQL privilege only; not RLS/consent/business authorization',
    'roles',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('role',r.rolname,
      'select',pg_catalog.has_table_privilege(r.oid,c.oid,'SELECT'),
      'insert',pg_catalog.has_table_privilege(r.oid,c.oid,'INSERT'),
      'update',pg_catalog.has_table_privilege(r.oid,c.oid,'UPDATE'),
      'delete',pg_catalog.has_table_privilege(r.oid,c.oid,'DELETE'),
      'truncate',pg_catalog.has_table_privilege(r.oid,c.oid,'TRUNCATE'),
      'references',pg_catalog.has_table_privilege(r.oid,c.oid,'REFERENCES'),
      'trigger',pg_catalog.has_table_privilege(r.oid,c.oid,'TRIGGER'),
      'maintain',CASE WHEN pg_catalog.current_setting('server_version_num')::integer>=170000
         THEN pg_catalog.has_table_privilege(r.oid,c.oid,'MAINTAIN') END,
      'select_grant_option',pg_catalog.has_table_privilege(r.oid,c.oid,'SELECT WITH GRANT OPTION'))
      ORDER BY r.rolname) FROM roles_of_interest r),'[]'::jsonb)) AS payload
FROM relations c JOIN namespaces n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','f')
UNION ALL
SELECT 25 AS section_order, '25_effective_column_privileges'::text AS section, (pg_catalog.format('%I.%I.%s.%I',n.nspname,c.relname,pg_catalog.lpad(a.attnum::text,5,'0'),a.attname))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'schema',n.nspname,'relation',c.relname,'column',a.attname,'ordinal',a.attnum,
    'roles',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('role',r.rolname,'select',pg_catalog.has_column_privilege(r.oid,c.oid,a.attnum,'SELECT'),'insert',pg_catalog.has_column_privilege(r.oid,c.oid,a.attnum,'INSERT'),'update',pg_catalog.has_column_privilege(r.oid,c.oid,a.attnum,'UPDATE'),'references',pg_catalog.has_column_privilege(r.oid,c.oid,a.attnum,'REFERENCES')) ORDER BY r.rolname)
      FROM roles_of_interest r),'[]'::jsonb)) AS payload
FROM columns a JOIN relations c ON c.oid=a.attrelid JOIN namespaces n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','f')
UNION ALL
SELECT 26 AS section_order, '26_effective_function_privileges'::text AS section, (p.oid::text)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'schema',n.nspname,'name',p.proname,'identity_arguments',pg_catalog.pg_get_function_identity_arguments(p.oid),
    'roles',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('role',r.rolname,
      'execute',pg_catalog.has_function_privilege(r.oid,p.oid,'EXECUTE'),
      'execute_grant_option',pg_catalog.has_function_privilege(r.oid,p.oid,'EXECUTE WITH GRANT OPTION')) ORDER BY r.rolname)
      FROM roles_of_interest r),'[]'::jsonb)) AS payload
FROM functions p JOIN namespaces n ON n.oid=p.pronamespace
UNION ALL
SELECT 27 AS section_order, '27_sequences'::text AS section, (pg_catalog.format('%I.%I',n.nspname,c.relname))::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',c.oid,'schema',n.nspname,'name',c.relname,
    'parameters',pg_catalog.to_jsonb(s),'reads_current_sequence_value',false,
    'roles',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('role',r.rolname,
      'usage',pg_catalog.has_sequence_privilege(r.oid,c.oid,'USAGE'),
      'select',pg_catalog.has_sequence_privilege(r.oid,c.oid,'SELECT'),
      'update',pg_catalog.has_sequence_privilege(r.oid,c.oid,'UPDATE')) ORDER BY r.rolname)
      FROM roles_of_interest r),'[]'::jsonb)) AS payload
FROM relations c JOIN namespaces n ON n.oid=c.relnamespace LEFT JOIN pg_catalog.pg_sequence s ON s.seqrelid=c.oid WHERE c.relkind='S'
UNION ALL
SELECT 28 AS section_order, '28_effective_type_privileges'::text AS section, (t.oid::text)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',t.oid,'schema',n.nspname,'name',t.typname,
    'roles',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('role',r.rolname,
      'usage',pg_catalog.has_type_privilege(r.oid,t.oid,'USAGE')) ORDER BY r.rolname)
      FROM roles_of_interest r),'[]'::jsonb)) AS payload
FROM types t JOIN namespaces n ON n.oid=t.typnamespace
UNION ALL
SELECT 29 AS section_order, '29_database_privileges'::text AS section, (d.datname)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'database',d.datname,'owner',pg_catalog.pg_get_userbyid(d.datdba),'raw_acl',pg_catalog.to_jsonb(d.datacl),
    'resolved_acl',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'grantor_oid', x.grantor, 'grantor', pg_catalog.pg_get_userbyid(x.grantor),
        'grantee_oid', x.grantee, 'grantee', CASE WHEN x.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x.grantee)::text END,
        'privilege', x.privilege_type, 'grantable', x.is_grantable)
        ORDER BY x.grantee, x.grantor, x.privilege_type, x.is_grantable)
        FROM pg_catalog.aclexplode(COALESCE(d.datacl,pg_catalog.acldefault('d',d.datdba))) x), '[]'::jsonb),
    'roles',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('role',r.rolname,
      'connect',pg_catalog.has_database_privilege(r.oid,d.oid,'CONNECT'),
      'create',pg_catalog.has_database_privilege(r.oid,d.oid,'CREATE'),
      'temporary',pg_catalog.has_database_privilege(r.oid,d.oid,'TEMPORARY')) ORDER BY r.rolname)
      FROM roles_of_interest r),'[]'::jsonb)) AS payload
FROM pg_catalog.pg_database d WHERE d.datname=pg_catalog.current_database()
UNION ALL
SELECT 30 AS section_order, '30_publications'::text AS section, (p.pubname)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'oid',p.oid,'name',p.pubname,'owner',pg_catalog.pg_get_userbyid(p.pubowner),
    'all_tables',p.puballtables,'insert',p.pubinsert,'update',p.pubupdate,'delete',p.pubdelete,'truncate',p.pubtruncate,
    'via_partition_root',pg_catalog.to_jsonb(p)->'pubviaroot',
    'generated_columns',pg_catalog.to_jsonb(p)->'pubgencols') AS payload
FROM pg_catalog.pg_publication p
UNION ALL
SELECT 31 AS section_order, '31_publication_tables'::text AS section, (p.pubname||':'||p.schemaname||':'||p.tablename)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'publication',p.pubname,'schema',p.schemaname,'table',p.tablename,
    'columns',pg_catalog.to_jsonb(p)->'attnames','row_filter',pg_catalog.to_jsonb(p)->'rowfilter',
    'scope','All publication membership metadata; no subscribed rows') AS payload
FROM pg_catalog.pg_publication_tables p
UNION ALL
SELECT 32 AS section_order, '32_inheritance_partitions'::text AS section, (i.inhrelid::text||':'||i.inhparent::text||':'||i.inhseqno::text)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'child_oid',i.inhrelid,'child',i.inhrelid::regclass::text,
    'parent_oid',i.inhparent,'parent',i.inhparent::regclass::text,
    'sequence',i.inhseqno,'detach_pending',pg_catalog.to_jsonb(i)->'inhdetachpending') AS payload
FROM pg_catalog.pg_inherits i WHERE i.inhrelid IN (SELECT oid FROM relations) OR i.inhparent IN (SELECT oid FROM relations)
UNION ALL
SELECT 33 AS section_order, '33_storage_buckets'::text AS section, (b.id)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'id',b.id,'name',b.name,'public',b.public,'private',NOT b.public,
    'file_size_limit',b.file_size_limit,'allowed_mime_types',pg_catalog.to_jsonb(b.allowed_mime_types)) AS payload
FROM storage.buckets b
UNION ALL
SELECT 34 AS section_order, '34_dependencies'::text AS section, (d.classid::text||':'||d.objid::text||':'||d.objsubid::text||':'||d.refclassid::text||':'||d.refobjid::text||':'||d.refobjsubid::text||':'||d.deptype)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'class',d.classid::regclass::text,'object_oid',d.objid,'subobject',d.objsubid,
    'object_description',pg_catalog.pg_describe_object(d.classid,d.objid,d.objsubid),
    'referenced_class',d.refclassid::regclass::text,'referenced_oid',d.refobjid,'referenced_subobject',d.refobjsubid,
    'referenced_description',pg_catalog.pg_describe_object(d.refclassid,d.refobjid,d.refobjsubid),
    'dependency_type',d.deptype) AS payload
FROM pg_catalog.pg_depend d
WHERE EXISTS(SELECT 1 FROM scope_objects s WHERE (s.classid=d.classid AND s.objid=d.objid)
 OR (s.classid=d.refclassid AND s.objid=d.refobjid))
UNION ALL
SELECT 35 AS section_order, '35_shared_dependencies'::text AS section, (d.dbid::text||':'||d.classid::text||':'||d.objid::text||':'||d.objsubid::text||':'||d.refclassid::text||':'||d.refobjid::text||':'||d.deptype)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'database_oid',d.dbid,'class',d.classid::regclass::text,'object_oid',d.objid,'subobject',d.objsubid,
    'referenced_class',d.refclassid::regclass::text,'referenced_oid',d.refobjid,
    'dependency_type',d.deptype) AS payload
FROM pg_catalog.pg_shdepend d
WHERE d.dbid=(SELECT oid FROM pg_catalog.pg_database WHERE datname=pg_catalog.current_database())
AND EXISTS(SELECT 1 FROM scope_objects s WHERE s.classid=d.classid AND s.objid=d.objid)
UNION ALL
SELECT 36 AS section_order, '36_extensions'::text AS section, (e.extname)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'name',e.extname,'version',e.extversion,'schema',n.nspname,
    'owner',pg_catalog.pg_get_userbyid(e.extowner),'relocatable',e.extrelocatable) AS payload
FROM pg_catalog.pg_extension e JOIN namespaces n ON n.oid=e.extnamespace
UNION ALL
SELECT 37 AS section_order, '37_targeted_rpc_inventory'::text AS section, (v.name)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'requested_name',v.name,'matching_overloads',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'oid',p.oid,'schema',n.nspname,'identity_arguments',pg_catalog.pg_get_function_identity_arguments(p.oid),
      'security_mode',CASE WHEN p.prosecdef THEN 'DEFINER' ELSE 'INVOKER' END)
      ORDER BY n.nspname,pg_catalog.pg_get_function_identity_arguments(p.oid),p.oid)
      FROM functions p JOIN namespaces n ON n.oid=p.pronamespace WHERE p.proname=v.name),'[]'::jsonb)) AS payload
FROM (VALUES ('is_conversation_member'),('get_or_create_direct_conversation'),('send_private_request'),
 ('respond_private_request'),('send_private_message'),('mark_private_message_receipts'),
 ('mark_private_conversation_read')) v(name)
UNION ALL
SELECT 38 AS section_order, '38_role_search_path_settings'::text AS section, (s.setdatabase::text||':'||s.setrole::text)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'database_oid',s.setdatabase,'role_oid',s.setrole,
    'role',CASE WHEN s.setrole=0 THEN 'ALL' ELSE pg_catalog.pg_get_userbyid(s.setrole)::text END,
    'allowlisted_settings',COALESCE((SELECT pg_catalog.jsonb_agg(x ORDER BY x) FROM pg_catalog.unnest(s.setconfig) x
      WHERE x LIKE 'search_path=%' OR x LIKE 'row_security=%' OR x LIKE 'default_transaction_read_only=%'),'[]'::jsonb),
    'other_settings','INTENTIONALLY_NOT_EXPORTED; may contain credentials') AS payload
FROM pg_catalog.pg_db_role_setting s
WHERE s.setdatabase=0 OR s.setdatabase=(SELECT oid FROM pg_catalog.pg_database WHERE datname=pg_catalog.current_database())
UNION ALL
SELECT 39 AS section_order, '39_public_acl_baseline'::text AS section, (q.identity)::text AS object_key,
       pg_catalog.jsonb_build_object(
    'role','PUBLIC','meaning','Pseudo-role ACL baseline, not a login role or RLS/consent simulation; column entries add to relation grants',
    'privileges',COALESCE((SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('privilege',x.privilege_type,'grantable',x.is_grantable)
      ORDER BY x.privilege_type,x.grantor,x.is_grantable) FROM pg_catalog.aclexplode(q.access_list) x WHERE x.grantee=0),'[]'::jsonb)) AS payload
FROM (
SELECT 'schema:'||n.oid::text AS identity,COALESCE(n.nspacl,pg_catalog.acldefault('n',n.nspowner)) AS access_list FROM namespaces n WHERE n.nspname <> 'information_schema' AND n.nspname !~ '^pg_'
UNION ALL
SELECT 'relation:'||c.oid::text AS identity,COALESCE(c.relacl,pg_catalog.acldefault(CASE WHEN c.relkind='S' THEN 's'::"char" ELSE 'r'::"char" END,c.relowner)) AS access_list FROM relations c
UNION ALL
SELECT 'function:'||p.oid::text AS identity,COALESCE(p.proacl,pg_catalog.acldefault('f',p.proowner)) AS access_list FROM functions p
UNION ALL
SELECT 'column:'||a.attrelid::text||':'||a.attnum::text AS identity,COALESCE(a.attacl,'{}'::aclitem[]) AS access_list FROM columns a
UNION ALL
SELECT 'type:'||t.oid::text AS identity,COALESCE(t.typacl,pg_catalog.acldefault('T',t.typowner)) AS access_list FROM types t
) q
),
section_inventory AS (
    SELECT e.section_order,e.section,pg_catalog.count(c.object_key)::bigint AS object_count
    FROM (VALUES
      (10,'10_schema_scope'::text),
      (11,'11_relations'::text),
      (12,'12_columns'::text),
      (13,'13_types'::text),
      (14,'14_constraints'::text),
      (15,'15_indexes'::text),
      (16,'16_views'::text),
      (17,'17_functions'::text),
      (18,'18_policies'::text),
      (19,'19_triggers'::text),
      (20,'20_roles'::text),
      (21,'21_role_memberships'::text),
      (22,'22_effective_role_paths'::text),
      (23,'23_default_acl'::text),
      (24,'24_effective_relation_privileges'::text),
      (25,'25_effective_column_privileges'::text),
      (26,'26_effective_function_privileges'::text),
      (27,'27_sequences'::text),
      (28,'28_effective_type_privileges'::text),
      (29,'29_database_privileges'::text),
      (30,'30_publications'::text),
      (31,'31_publication_tables'::text),
      (32,'32_inheritance_partitions'::text),
      (33,'33_storage_buckets'::text),
      (34,'34_dependencies'::text),
      (35,'35_shared_dependencies'::text),
      (36,'36_extensions'::text),
      (37,'37_targeted_rpc_inventory'::text),
      (38,'38_role_search_path_settings'::text),
      (39,'39_public_acl_baseline'::text)
    ) e(section_order,section)
    LEFT JOIN catalog_rows c ON c.section_order=e.section_order AND c.section=e.section
    GROUP BY e.section_order,e.section
),
output_rows AS (
    SELECT 0 AS section_order,'00_capture_header'::text AS section,'metadata'::text AS object_key,
        pg_catalog.jsonb_build_object(
          'packet_id','CHACTIVO-V2-AF2-R1-OWNER-SQL-CATALOG-PACKET','packet_version','1.0',
          'format_version','af2.catalog.rows.v1','expected_project_ref','uvggszuvxdrdbaaedqyr',
          'expected_project_ref_is_proof',false,
          'server_project_ref_if_configured',pg_catalog.current_setting('app.settings.project_ref',true),
          'target_confirmation','OWNER_MUST_VERIFY_DASHBOARD_URL; current_database alone is not project proof',
          'database',pg_catalog.current_database(),'execution_role',CURRENT_USER,
          'session_user',SESSION_USER,'postgres_version',pg_catalog.version(),
          'server_version_num',pg_catalog.current_setting('server_version_num'),
          'transaction_read_only',pg_catalog.current_setting('transaction_read_only'),
          'transaction_isolation',pg_catalog.current_setting('transaction_isolation'),
          'guard_proof',g.proof,'capture_started_at_utc',pg_catalog.to_char(pg_catalog.transaction_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
          'session_search_path',pg_catalog.current_setting('search_path'),
          'mandatory_schemas',pg_catalog.jsonb_build_object('public',EXISTS(SELECT 1 FROM namespaces WHERE nspname='public'),
              'storage',EXISTS(SELECT 1 FROM namespaces WHERE nspname='storage')),
          'roles_present',COALESCE((SELECT pg_catalog.jsonb_agg(rolname ORDER BY rolname) FROM roles_of_interest),'[]'::jsonb),
          'scope','All non-system, non-auth schemas; auth FK/dependency relation metadata and all auth security helper definitions',
          'limitations',pg_catalog.jsonb_build_array('Catalog ACL checks do not simulate RLS or business authorization',
             'pg_depend does not discover every dynamic/textual SQL or client reference',
             'System helper bodies outside scope are not dumped; dependency identities are included',
             'Definitions/defaults are raw evidence and may contain pre-existing secrets',
             'No product/Auth row queries; only storage.buckets allowlisted metadata'),
          'hash_policy','Hash catalog sections after ingestion; exclude this timestamp-bearing header and derived footer') AS payload
    FROM guard g
    UNION ALL
    SELECT c.section_order,c.section,c.object_key,c.payload FROM catalog_rows c CROSS JOIN guard g WHERE g.proof=1
    UNION ALL
    SELECT 99,'99_footer','completeness',pg_catalog.jsonb_build_object(
        'format_version','af2.catalog.rows.v1','guard_proof',g.proof,
        'catalog_row_count',(SELECT pg_catalog.count(*) FROM catalog_rows),
        'total_export_rows',(SELECT pg_catalog.count(*)+2 FROM catalog_rows),
        'sections',(SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('order',s.section_order,'section',s.section,'count',s.object_count)
          ORDER BY s.section_order,s.section) FROM section_inventory s),
        'completion','CAPTURE_SELECT_FINISHED; trailing ROLLBACK must also complete',
        'zero_count_meaning','Present section with zero objects, subject to reported metadata visibility; not missing section')
    FROM guard g
)
SELECT section_order,section,object_key,payload
FROM output_rows
ORDER BY section_order,section COLLATE "C",object_key COLLATE "C";

ROLLBACK;
