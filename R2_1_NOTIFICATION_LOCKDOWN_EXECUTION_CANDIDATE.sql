-- R2_1 NOTIFICATIONS CLIENT INSERT LOCKDOWN: EXECUTION CANDIDATE
-- Source review: e4d33fd3a56ca98daba20f10b8767b57a6de2223f6c11272e8c6fd146e1248e7.
-- Executable candidate, NOT AUTHORIZED for production execution by its preparation.
-- Fresh prestate: 2026-10-22T20:21:56.800560Z. Project uvggszuvxdrdbaaedqyr.
-- Before execution, bind the authenticated official Management API GET and query
-- URL to this exact ref. SQL below also verifies exact observed server/database/
-- target identity; a ref label or current_database alone is not host proof.
-- Abort on any failure; do not remove guards or retry automatically. Controlled
-- DDL window required: advisory lock coordinates only cooperating packets.
-- Postcommit requires an independent read-only recapture. Rollback after commit
-- requires its own authorization; it deliberately restores the prior exposure.
BEGIN;
SET LOCAL statement_timeout='30s';
SET LOCAL lock_timeout='3s';
SET LOCAL idle_in_transaction_session_timeout='60s';
SET LOCAL search_path=public,pg_temp;
DO $r2_1_candidate$
DECLARE destination jsonb; v jsonb; x jsonb;
BEGIN
 SELECT jsonb_build_object('database',current_database(),'database_oid',(SELECT oid::text FROM pg_catalog.pg_database WHERE datname=current_database()),'server_addr',pg_catalog.inet_server_addr()::text,'server_port',pg_catalog.inet_server_port(),'server_version_num',current_setting('server_version_num'),'cluster_name',current_setting('cluster_name',true),'target_oid',pg_catalog.to_regclass('public.notifications')::oid::text) INTO destination;
 IF current_user <> 'postgres' OR destination IS DISTINCT FROM convert_from(decode('7b226461746162617365223a22706f737467726573222c2264617461626173655f6f6964223a2235222c227365727665725f61646472223a22323630303a316631363a316538643a623830313a326433623a396238623a646530393a326531312f313238222c227365727665725f706f7274223a353433322c227365727665725f76657273696f6e5f6e756d223a22313730303036222c22636c75737465725f6e616d65223a226d61696e222c227461726765745f6f6964223a223137353239227d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'R2_1 STOP: exact destination identity mismatch'; END IF;

 PERFORM pg_catalog.pg_advisory_xact_lock(20261022,2201);
 LOCK TABLE public.notifications IN SHARE ROW EXCLUSIVE MODE;
-- Stage 1 only: metadata SELECT, no fixture insertion or helper invocation.
WITH RECURSIVE
roots AS (SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND c.relname IN ('notifications','notification_preferences','profiles','conversations','conversation_members','private_requests','private_messages','private_message_receipts','room_presence','blocks','user_preferences','profile_private_settings','users','reports','media_objects','rooms','messages')),
fk_closure(oid) AS (
 SELECT oid FROM roots UNION
 SELECT c.confrelid FROM fk_closure f JOIN pg_catalog.pg_constraint c ON c.conrelid=f.oid AND c.contype='f'
),
table_set AS (SELECT c.*,n.nspname,r.rolname AS owner FROM fk_closure f JOIN pg_catalog.pg_class c ON c.oid=f.oid
 JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace JOIN pg_catalog.pg_roles r ON r.oid=c.relowner),
triggers AS (SELECT g.* FROM pg_catalog.pg_trigger g WHERE g.tgrelid IN (SELECT oid FROM table_set)
 OR g.tgrelid IN (SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public')),
function_set AS (SELECT p.* FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 WHERE p.prokind IN ('f','p') AND (n.nspname='public' OR p.oid IN (SELECT tgfoid FROM triggers)
 OR p.oid IN (pg_catalog.to_regprocedure('auth.uid()'),pg_catalog.to_regprocedure('auth.jwt()')))),
functions AS (SELECT p.oid::text AS oid,n.nspname AS schema,p.proname AS name,
 pg_catalog.pg_get_function_identity_arguments(p.oid) AS identity_arguments,l.lanname AS language,
 pg_catalog.pg_get_userbyid(p.proowner) AS owner,p.prosecdef AS security_definer,p.provolatile AS volatility,
 p.proconfig,p.proacl::text[] AS raw_acl,p.prosrc AS source,p.probin AS binary,
 pg_catalog.pg_get_functiondef(p.oid) AS definition,
 (SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',pg_catalog.has_function_privilege(r.oid,p.oid,'EXECUTE')) ORDER BY r.rolname)
 FROM pg_catalog.pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')) AS client_execute
 FROM function_set p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace JOIN pg_catalog.pg_language l ON l.oid=p.prolang),
snapshot_data AS (SELECT jsonb_build_object(
 'tables',(SELECT jsonb_agg(jsonb_build_object('oid',t.oid::text,'schema',t.nspname,'name',t.relname,'owner',t.owner,
 'root',t.oid IN (SELECT oid FROM roots),'rls',t.relrowsecurity,'force_rls',t.relforcerowsecurity,'kind',t.relkind,
 'replica_identity',t.relreplident,'acl',t.relacl::text[],
 'columns',(SELECT jsonb_agg(jsonb_build_object('num',a.attnum,'name',a.attname,'type',pg_catalog.format_type(a.atttypid,a.atttypmod),
 'not_null',a.attnotnull,'generated',a.attgenerated,'identity',a.attidentity,'column_acl',a.attacl::text[],'default',pg_catalog.pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attnum)
 FROM pg_catalog.pg_attribute a LEFT JOIN pg_catalog.pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
 WHERE a.attrelid=t.oid AND a.attnum>0 AND NOT a.attisdropped),
 'constraints',(SELECT jsonb_agg(jsonb_build_object('oid',c.oid::text,'name',c.conname,'type',c.contype,'definition',pg_catalog.pg_get_constraintdef(c.oid),
 'deferrable',c.condeferrable,'deferred',c.condeferred,'validated',c.convalidated,'referenced_schema',rn.nspname,'referenced_table',rc.relname)
 ORDER BY c.oid) FROM pg_catalog.pg_constraint c LEFT JOIN pg_catalog.pg_class rc ON rc.oid=c.confrelid
 LEFT JOIN pg_catalog.pg_namespace rn ON rn.oid=rc.relnamespace WHERE c.conrelid=t.oid),
 'indexes',(SELECT jsonb_agg(jsonb_build_object('oid',i.indexrelid::text,'definition',pg_catalog.pg_get_indexdef(i.indexrelid)) ORDER BY i.indexrelid)
 FROM pg_catalog.pg_index i WHERE i.indrelid=t.oid),
 'rules',(SELECT jsonb_agg(jsonb_build_object('name',rw.rulename,'enabled',rw.ev_enabled,'definition',pg_catalog.pg_get_ruledef(rw.oid)) ORDER BY rw.oid)
 FROM pg_catalog.pg_rewrite rw WHERE rw.ev_class=t.oid)
 ) ORDER BY t.nspname,t.relname) FROM table_set t),
 'triggers',(SELECT jsonb_agg(jsonb_build_object('oid',g.oid::text,'schema',n.nspname,'table',c.relname,'name',g.tgname,
 'enabled',g.tgenabled,'internal',g.tgisinternal,'function_oid',g.tgfoid::text,'definition',pg_catalog.pg_get_triggerdef(g.oid)) ORDER BY g.oid)
 FROM triggers g JOIN pg_catalog.pg_class c ON c.oid=g.tgrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace),
 'functions',(SELECT jsonb_agg(to_jsonb(f) ORDER BY f.schema,f.name,f.oid) FROM functions f),
 'policies',(SELECT jsonb_agg(jsonb_build_object('oid',p.oid::text,'schema',n.nspname,'table',c.relname,'name',p.polname,
 'command',p.polcmd,'permissive',p.polpermissive,'roles',(SELECT jsonb_agg(CASE WHEN z=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(z) END ORDER BY z) FROM unnest(p.polroles) z),
 'using',pg_catalog.pg_get_expr(p.polqual,p.polrelid),'check',pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.oid)
 FROM pg_catalog.pg_policy p JOIN pg_catalog.pg_class c ON c.oid=p.polrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
 WHERE p.polrelid IN (SELECT oid FROM roots)),
 'publications',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.pubname) FROM pg_catalog.pg_publication p),
 'publication_tables',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.pubname,p.schemaname,p.tablename) FROM pg_catalog.pg_publication_tables p
 WHERE (p.schemaname,p.tablename) IN (SELECT nspname,relname FROM table_set)),
 'extensions',(SELECT jsonb_agg(jsonb_build_object('name',e.extname,'version',e.extversion,'schema',n.nspname) ORDER BY e.extname)
 FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace),
 'network_routine_inventory',(SELECT jsonb_agg(jsonb_build_object('schema',n.nspname,'name',p.proname,'oid',p.oid::text,'language',l.lanname,
 'identity_arguments',pg_catalog.pg_get_function_identity_arguments(p.oid)) ORDER BY n.nspname,p.proname,p.oid)
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace JOIN pg_catalog.pg_language l ON l.oid=p.prolang
 WHERE n.nspname IN ('net','http','supabase_functions') OR (n.nspname NOT IN ('pg_catalog','information_schema') AND p.proname ~* '(webhook|http_request|http_post|http_get)')),
 'function_dependencies',(SELECT jsonb_agg(jsonb_build_object('source',d.objid::text,'target',d.refobjid::text,'type',d.deptype) ORDER BY d.objid,d.refobjid,d.deptype)
 FROM pg_catalog.pg_depend d WHERE d.classid='pg_catalog.pg_proc'::regclass AND d.refclassid='pg_catalog.pg_proc'::regclass AND d.objid IN (SELECT oid FROM function_set)),
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',r.rolname,'superuser',r.rolsuper,'bypassrls',r.rolbypassrls) ORDER BY r.rolname)
 FROM pg_catalog.pg_roles r WHERE r.rolname IN ('postgres','anon','authenticated','service_role')),

 'requested_tables',(SELECT jsonb_agg(jsonb_build_object('name',v.name,'exists',to_regclass('public.'||v.name) IS NOT NULL) ORDER BY v.name)
 FROM (VALUES ('notifications'),('notification_preferences'),('profiles'),('conversations'),('conversation_members'),('private_requests'),('private_messages'),('private_message_receipts'),('room_presence'),('blocks'),('user_preferences'),('profile_private_settings'),('users'),('reports'),('media_objects'),('rooms'),('messages')) v(name)),
 'role_memberships',(SELECT jsonb_agg(jsonb_build_object('role',pg_get_userbyid(am.roleid),'member',pg_get_userbyid(am.member),'grantor',pg_get_userbyid(am.grantor),'admin_option',am.admin_option,'inherit_option',am.inherit_option,'set_option',am.set_option) ORDER BY am.roleid,am.member,am.grantor) FROM pg_catalog.pg_auth_members am),
 'all_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'superuser',rolsuper,'bypassrls',rolbypassrls,'inherit',rolinherit,'login',rolcanlogin) ORDER BY rolname) FROM pg_catalog.pg_roles),
 'default_acl',(SELECT jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(a.defaclrole),'schema',n.nspname,'object_type',a.defaclobjtype,'acl',a.defaclacl::text[]) ORDER BY a.defaclrole,a.defaclnamespace,a.defaclobjtype) FROM pg_catalog.pg_default_acl a LEFT JOIN pg_catalog.pg_namespace n ON n.oid=a.defaclnamespace WHERE n.nspname='public' OR a.defaclnamespace=0),
 'effective_relation_privileges',(SELECT jsonb_agg(jsonb_build_object('schema',t.nspname,'table',t.relname,'role',r.rolname,'SELECT',has_table_privilege(r.oid,t.oid,'SELECT'),'INSERT',has_table_privilege(r.oid,t.oid,'INSERT'),'UPDATE',has_table_privilege(r.oid,t.oid,'UPDATE'),'DELETE',has_table_privilege(r.oid,t.oid,'DELETE'),'TRUNCATE',has_table_privilege(r.oid,t.oid,'TRUNCATE'),'REFERENCES',has_table_privilege(r.oid,t.oid,'REFERENCES'),'TRIGGER',has_table_privilege(r.oid,t.oid,'TRIGGER'),'MAINTAIN',has_table_privilege(r.oid,t.oid,'MAINTAIN')) ORDER BY t.nspname,t.relname,r.rolname) FROM table_set t CROSS JOIN pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')),
 'effective_column_privileges',(SELECT jsonb_agg(jsonb_build_object('schema',t.nspname,'table',t.relname,'column',a.attname,'role',r.rolname,'SELECT',has_column_privilege(r.oid,t.oid,a.attnum,'SELECT'),'INSERT',has_column_privilege(r.oid,t.oid,a.attnum,'INSERT'),'UPDATE',has_column_privilege(r.oid,t.oid,a.attnum,'UPDATE'),'REFERENCES',has_column_privilege(r.oid,t.oid,a.attnum,'REFERENCES')) ORDER BY t.nspname,t.relname,a.attnum,r.rolname) FROM table_set t JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum>0 AND NOT a.attisdropped CROSS JOIN pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')),
 'helper_dependencies',(SELECT jsonb_agg(jsonb_build_object('class',d.classid::regclass::text,'object_oid',d.objid::text,'subid',d.objsubid,'referenced_oid',d.refobjid::text,'type',d.deptype,'description',pg_describe_object(d.classid,d.objid,d.objsubid)) ORDER BY d.classid,d.objid,d.objsubid,d.refobjid,d.deptype) FROM pg_depend d WHERE d.refclassid='pg_proc'::regclass AND d.refobjid IN (to_regprocedure('public.is_conversation_member(uuid)'),to_regprocedure('public.is_conversation_member(uuid,uuid)'))),
 'storage_policies',(SELECT jsonb_agg(jsonb_build_object('schema',n.nspname,'table',c.relname,'name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',(SELECT jsonb_agg(CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END ORDER BY r) FROM unnest(p.polroles) r),'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='storage'),
 'public_views',(SELECT jsonb_agg(jsonb_build_object('schema',n.nspname,'name',c.relname,'definition',pg_get_viewdef(c.oid,true),'options',c.reloptions) ORDER BY c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('v','m')),
  'footer',jsonb_build_object('completed',true,'business_rows_read',0,'root_table_count',(SELECT count(*) FROM roots),
 'fk_closure_table_count',(SELECT count(*) FROM table_set),'trigger_count',(SELECT count(*) FROM triggers),'function_count',(SELECT count(*) FROM functions))
) AS data)
SELECT data INTO v FROM snapshot_data;
IF encode(sha256(convert_to(v::text,'UTF8')),'hex') <> '6018a83ecfe4ed8dca7773d4f117233bae1aebfee52d8adf75204947d3f8a3d9' THEN RAISE EXCEPTION 'R2_1 STOP: exact fresh prestate drift'; END IF;

  SELECT jsonb_agg(a ORDER BY a) INTO x FROM jsonb_array_elements(v->'tables') e CROSS JOIN LATERAL jsonb_array_elements(e->'acl') a WHERE e->>'schema'='public' AND e->>'name'='notifications';
  IF x IS DISTINCT FROM convert_from(decode('5b22616e6f6e3d617277644478746d2f706f737467726573222c2261757468656e746963617465643d617277644478746d2f706f737467726573222c22706f7374677265733d617277644478746d2f706f737467726573222c22736572766963655f726f6c653d617277644478746d2f706f737467726573225d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'Notification ACL mismatch'; END IF;
  SELECT e-'oid' INTO x FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND e->>'table'='notifications' AND e->>'name'='Anyone can create notifications';
  IF x IS DISTINCT FROM convert_from(decode('7b226e616d65223a22416e796f6e652063616e20637265617465206e6f74696669636174696f6e73222c22636865636b223a2274727565222c22726f6c6573223a5b225055424c4943225d2c227461626c65223a226e6f74696669636174696f6e73222c227573696e67223a6e756c6c2c22736368656d61223a227075626c6963222c22636f6d6d616e64223a2261222c227065726d697373697665223a747275657d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'Original notification policy mismatch'; END IF;

  IF (SELECT count(*) FROM jsonb_array_elements(v->'effective_relation_privileges') e WHERE e->>'schema'='public' AND e->>'table'='notifications' AND e->>'role' IN ('anon','authenticated') AND e->'INSERT'='true'::jsonb) <> 2 THEN RAISE EXCEPTION 'Client table INSERT state mismatch'; END IF;
  IF (SELECT count(*) FROM jsonb_array_elements(v->'effective_column_privileges') e WHERE e->>'schema'='public' AND e->>'table'='notifications' AND e->>'role' IN ('anon','authenticated') AND e->'INSERT'='true'::jsonb) <> 26 THEN RAISE EXCEPTION 'Client column INSERT state mismatch'; END IF;

 IF EXISTS (SELECT 1 FROM pg_catalog.pg_class c CROSS JOIN LATERAL pg_catalog.aclexplode(coalesce(c.relacl,pg_catalog.acldefault('r',c.relowner))) a WHERE c.oid='public.notifications'::regclass AND a.grantee=0 AND a.privilege_type='INSERT')
 OR EXISTS (SELECT 1 FROM pg_catalog.pg_attribute c CROSS JOIN LATERAL pg_catalog.aclexplode(c.attacl) a WHERE c.attrelid='public.notifications'::regclass AND c.attnum>0 AND NOT c.attisdropped AND a.grantee=0 AND a.privilege_type='INSERT')
 THEN RAISE EXCEPTION 'R2_1 STOP: unexpected PUBLIC table/column INSERT'; END IF;
 IF NOT pg_catalog.has_table_privilege('service_role','public.notifications','INSERT') OR NOT pg_catalog.has_table_privilege('postgres','public.notifications','INSERT') THEN RAISE EXCEPTION 'R2_1 STOP: trusted INSERT unavailable'; END IF;

  v := jsonb_set(v,'{tables}',(SELECT jsonb_agg(CASE WHEN e->>'schema'='public' AND e->>'name'='notifications' THEN e-'acl' ELSE e END ORDER BY ord) FROM jsonb_array_elements(v->'tables') WITH ORDINALITY a(e,ord)));
  v := jsonb_set(v,'{policies}',(SELECT jsonb_agg(e ORDER BY ord) FROM jsonb_array_elements(v->'policies') WITH ORDINALITY a(e,ord) WHERE NOT(e->>'schema'='public' AND e->>'table'='notifications' AND e->>'name'='Anyone can create notifications')));
  v := jsonb_set(v,'{effective_relation_privileges}',(SELECT jsonb_agg(CASE WHEN e->>'schema'='public' AND e->>'table'='notifications' AND e->>'role' IN ('anon','authenticated') THEN e-'INSERT' ELSE e END ORDER BY ord) FROM jsonb_array_elements(v->'effective_relation_privileges') WITH ORDINALITY a(e,ord)));
  v := jsonb_set(v,'{effective_column_privileges}',(SELECT jsonb_agg(CASE WHEN e->>'schema'='public' AND e->>'table'='notifications' AND e->>'role' IN ('anon','authenticated') THEN e-'INSERT' ELSE e END ORDER BY ord) FROM jsonb_array_elements(v->'effective_column_privileges') WITH ORDINALITY a(e,ord)));

 IF encode(sha256(convert_to(v::text,'UTF8')),'hex') <> 'c10cdce080cb02f4b7c2228ca8efce533da6791f4754329bf83b6e6b69288125' THEN RAISE EXCEPTION 'R2_1 STOP: unrelated prestate drift'; END IF;
-- BEGIN EXACT INTENDED DELTA
 EXECUTE 'DROP POLICY "Anyone can create notifications" ON public.notifications';
 EXECUTE 'REVOKE INSERT ON TABLE public.notifications FROM PUBLIC RESTRICT';
 EXECUTE 'REVOKE INSERT ON TABLE public.notifications FROM anon RESTRICT';
 EXECUTE 'REVOKE INSERT ON TABLE public.notifications FROM authenticated RESTRICT';
-- END EXACT INTENDED DELTA
-- Stage 1 only: metadata SELECT, no fixture insertion or helper invocation.
WITH RECURSIVE
roots AS (SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND c.relname IN ('notifications','notification_preferences','profiles','conversations','conversation_members','private_requests','private_messages','private_message_receipts','room_presence','blocks','user_preferences','profile_private_settings','users','reports','media_objects','rooms','messages')),
fk_closure(oid) AS (
 SELECT oid FROM roots UNION
 SELECT c.confrelid FROM fk_closure f JOIN pg_catalog.pg_constraint c ON c.conrelid=f.oid AND c.contype='f'
),
table_set AS (SELECT c.*,n.nspname,r.rolname AS owner FROM fk_closure f JOIN pg_catalog.pg_class c ON c.oid=f.oid
 JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace JOIN pg_catalog.pg_roles r ON r.oid=c.relowner),
triggers AS (SELECT g.* FROM pg_catalog.pg_trigger g WHERE g.tgrelid IN (SELECT oid FROM table_set)
 OR g.tgrelid IN (SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public')),
function_set AS (SELECT p.* FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 WHERE p.prokind IN ('f','p') AND (n.nspname='public' OR p.oid IN (SELECT tgfoid FROM triggers)
 OR p.oid IN (pg_catalog.to_regprocedure('auth.uid()'),pg_catalog.to_regprocedure('auth.jwt()')))),
functions AS (SELECT p.oid::text AS oid,n.nspname AS schema,p.proname AS name,
 pg_catalog.pg_get_function_identity_arguments(p.oid) AS identity_arguments,l.lanname AS language,
 pg_catalog.pg_get_userbyid(p.proowner) AS owner,p.prosecdef AS security_definer,p.provolatile AS volatility,
 p.proconfig,p.proacl::text[] AS raw_acl,p.prosrc AS source,p.probin AS binary,
 pg_catalog.pg_get_functiondef(p.oid) AS definition,
 (SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',pg_catalog.has_function_privilege(r.oid,p.oid,'EXECUTE')) ORDER BY r.rolname)
 FROM pg_catalog.pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')) AS client_execute
 FROM function_set p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace JOIN pg_catalog.pg_language l ON l.oid=p.prolang),
snapshot_data AS (SELECT jsonb_build_object(
 'tables',(SELECT jsonb_agg(jsonb_build_object('oid',t.oid::text,'schema',t.nspname,'name',t.relname,'owner',t.owner,
 'root',t.oid IN (SELECT oid FROM roots),'rls',t.relrowsecurity,'force_rls',t.relforcerowsecurity,'kind',t.relkind,
 'replica_identity',t.relreplident,'acl',t.relacl::text[],
 'columns',(SELECT jsonb_agg(jsonb_build_object('num',a.attnum,'name',a.attname,'type',pg_catalog.format_type(a.atttypid,a.atttypmod),
 'not_null',a.attnotnull,'generated',a.attgenerated,'identity',a.attidentity,'column_acl',a.attacl::text[],'default',pg_catalog.pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attnum)
 FROM pg_catalog.pg_attribute a LEFT JOIN pg_catalog.pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
 WHERE a.attrelid=t.oid AND a.attnum>0 AND NOT a.attisdropped),
 'constraints',(SELECT jsonb_agg(jsonb_build_object('oid',c.oid::text,'name',c.conname,'type',c.contype,'definition',pg_catalog.pg_get_constraintdef(c.oid),
 'deferrable',c.condeferrable,'deferred',c.condeferred,'validated',c.convalidated,'referenced_schema',rn.nspname,'referenced_table',rc.relname)
 ORDER BY c.oid) FROM pg_catalog.pg_constraint c LEFT JOIN pg_catalog.pg_class rc ON rc.oid=c.confrelid
 LEFT JOIN pg_catalog.pg_namespace rn ON rn.oid=rc.relnamespace WHERE c.conrelid=t.oid),
 'indexes',(SELECT jsonb_agg(jsonb_build_object('oid',i.indexrelid::text,'definition',pg_catalog.pg_get_indexdef(i.indexrelid)) ORDER BY i.indexrelid)
 FROM pg_catalog.pg_index i WHERE i.indrelid=t.oid),
 'rules',(SELECT jsonb_agg(jsonb_build_object('name',rw.rulename,'enabled',rw.ev_enabled,'definition',pg_catalog.pg_get_ruledef(rw.oid)) ORDER BY rw.oid)
 FROM pg_catalog.pg_rewrite rw WHERE rw.ev_class=t.oid)
 ) ORDER BY t.nspname,t.relname) FROM table_set t),
 'triggers',(SELECT jsonb_agg(jsonb_build_object('oid',g.oid::text,'schema',n.nspname,'table',c.relname,'name',g.tgname,
 'enabled',g.tgenabled,'internal',g.tgisinternal,'function_oid',g.tgfoid::text,'definition',pg_catalog.pg_get_triggerdef(g.oid)) ORDER BY g.oid)
 FROM triggers g JOIN pg_catalog.pg_class c ON c.oid=g.tgrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace),
 'functions',(SELECT jsonb_agg(to_jsonb(f) ORDER BY f.schema,f.name,f.oid) FROM functions f),
 'policies',(SELECT jsonb_agg(jsonb_build_object('oid',p.oid::text,'schema',n.nspname,'table',c.relname,'name',p.polname,
 'command',p.polcmd,'permissive',p.polpermissive,'roles',(SELECT jsonb_agg(CASE WHEN z=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(z) END ORDER BY z) FROM unnest(p.polroles) z),
 'using',pg_catalog.pg_get_expr(p.polqual,p.polrelid),'check',pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.oid)
 FROM pg_catalog.pg_policy p JOIN pg_catalog.pg_class c ON c.oid=p.polrelid JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
 WHERE p.polrelid IN (SELECT oid FROM roots)),
 'publications',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.pubname) FROM pg_catalog.pg_publication p),
 'publication_tables',(SELECT jsonb_agg(to_jsonb(p) ORDER BY p.pubname,p.schemaname,p.tablename) FROM pg_catalog.pg_publication_tables p
 WHERE (p.schemaname,p.tablename) IN (SELECT nspname,relname FROM table_set)),
 'extensions',(SELECT jsonb_agg(jsonb_build_object('name',e.extname,'version',e.extversion,'schema',n.nspname) ORDER BY e.extname)
 FROM pg_catalog.pg_extension e JOIN pg_catalog.pg_namespace n ON n.oid=e.extnamespace),
 'network_routine_inventory',(SELECT jsonb_agg(jsonb_build_object('schema',n.nspname,'name',p.proname,'oid',p.oid::text,'language',l.lanname,
 'identity_arguments',pg_catalog.pg_get_function_identity_arguments(p.oid)) ORDER BY n.nspname,p.proname,p.oid)
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace JOIN pg_catalog.pg_language l ON l.oid=p.prolang
 WHERE n.nspname IN ('net','http','supabase_functions') OR (n.nspname NOT IN ('pg_catalog','information_schema') AND p.proname ~* '(webhook|http_request|http_post|http_get)')),
 'function_dependencies',(SELECT jsonb_agg(jsonb_build_object('source',d.objid::text,'target',d.refobjid::text,'type',d.deptype) ORDER BY d.objid,d.refobjid,d.deptype)
 FROM pg_catalog.pg_depend d WHERE d.classid='pg_catalog.pg_proc'::regclass AND d.refclassid='pg_catalog.pg_proc'::regclass AND d.objid IN (SELECT oid FROM function_set)),
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',r.rolname,'superuser',r.rolsuper,'bypassrls',r.rolbypassrls) ORDER BY r.rolname)
 FROM pg_catalog.pg_roles r WHERE r.rolname IN ('postgres','anon','authenticated','service_role')),

 'requested_tables',(SELECT jsonb_agg(jsonb_build_object('name',v.name,'exists',to_regclass('public.'||v.name) IS NOT NULL) ORDER BY v.name)
 FROM (VALUES ('notifications'),('notification_preferences'),('profiles'),('conversations'),('conversation_members'),('private_requests'),('private_messages'),('private_message_receipts'),('room_presence'),('blocks'),('user_preferences'),('profile_private_settings'),('users'),('reports'),('media_objects'),('rooms'),('messages')) v(name)),
 'role_memberships',(SELECT jsonb_agg(jsonb_build_object('role',pg_get_userbyid(am.roleid),'member',pg_get_userbyid(am.member),'grantor',pg_get_userbyid(am.grantor),'admin_option',am.admin_option,'inherit_option',am.inherit_option,'set_option',am.set_option) ORDER BY am.roleid,am.member,am.grantor) FROM pg_catalog.pg_auth_members am),
 'all_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'superuser',rolsuper,'bypassrls',rolbypassrls,'inherit',rolinherit,'login',rolcanlogin) ORDER BY rolname) FROM pg_catalog.pg_roles),
 'default_acl',(SELECT jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(a.defaclrole),'schema',n.nspname,'object_type',a.defaclobjtype,'acl',a.defaclacl::text[]) ORDER BY a.defaclrole,a.defaclnamespace,a.defaclobjtype) FROM pg_catalog.pg_default_acl a LEFT JOIN pg_catalog.pg_namespace n ON n.oid=a.defaclnamespace WHERE n.nspname='public' OR a.defaclnamespace=0),
 'effective_relation_privileges',(SELECT jsonb_agg(jsonb_build_object('schema',t.nspname,'table',t.relname,'role',r.rolname,'SELECT',has_table_privilege(r.oid,t.oid,'SELECT'),'INSERT',has_table_privilege(r.oid,t.oid,'INSERT'),'UPDATE',has_table_privilege(r.oid,t.oid,'UPDATE'),'DELETE',has_table_privilege(r.oid,t.oid,'DELETE'),'TRUNCATE',has_table_privilege(r.oid,t.oid,'TRUNCATE'),'REFERENCES',has_table_privilege(r.oid,t.oid,'REFERENCES'),'TRIGGER',has_table_privilege(r.oid,t.oid,'TRIGGER'),'MAINTAIN',has_table_privilege(r.oid,t.oid,'MAINTAIN')) ORDER BY t.nspname,t.relname,r.rolname) FROM table_set t CROSS JOIN pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')),
 'effective_column_privileges',(SELECT jsonb_agg(jsonb_build_object('schema',t.nspname,'table',t.relname,'column',a.attname,'role',r.rolname,'SELECT',has_column_privilege(r.oid,t.oid,a.attnum,'SELECT'),'INSERT',has_column_privilege(r.oid,t.oid,a.attnum,'INSERT'),'UPDATE',has_column_privilege(r.oid,t.oid,a.attnum,'UPDATE'),'REFERENCES',has_column_privilege(r.oid,t.oid,a.attnum,'REFERENCES')) ORDER BY t.nspname,t.relname,a.attnum,r.rolname) FROM table_set t JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum>0 AND NOT a.attisdropped CROSS JOIN pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')),
 'helper_dependencies',(SELECT jsonb_agg(jsonb_build_object('class',d.classid::regclass::text,'object_oid',d.objid::text,'subid',d.objsubid,'referenced_oid',d.refobjid::text,'type',d.deptype,'description',pg_describe_object(d.classid,d.objid,d.objsubid)) ORDER BY d.classid,d.objid,d.objsubid,d.refobjid,d.deptype) FROM pg_depend d WHERE d.refclassid='pg_proc'::regclass AND d.refobjid IN (to_regprocedure('public.is_conversation_member(uuid)'),to_regprocedure('public.is_conversation_member(uuid,uuid)'))),
 'storage_policies',(SELECT jsonb_agg(jsonb_build_object('schema',n.nspname,'table',c.relname,'name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',(SELECT jsonb_agg(CASE WHEN r=0 THEN 'PUBLIC' ELSE pg_get_userbyid(r) END ORDER BY r) FROM unnest(p.polroles) r),'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.oid) FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='storage'),
 'public_views',(SELECT jsonb_agg(jsonb_build_object('schema',n.nspname,'name',c.relname,'definition',pg_get_viewdef(c.oid,true),'options',c.reloptions) ORDER BY c.relname) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('v','m')),
  'footer',jsonb_build_object('completed',true,'business_rows_read',0,'root_table_count',(SELECT count(*) FROM roots),
 'fk_closure_table_count',(SELECT count(*) FROM table_set),'trigger_count',(SELECT count(*) FROM triggers),'function_count',(SELECT count(*) FROM functions))
) AS data)
SELECT data INTO v FROM snapshot_data;

  SELECT jsonb_agg(a ORDER BY a) INTO x FROM jsonb_array_elements(v->'tables') e CROSS JOIN LATERAL jsonb_array_elements(e->'acl') a WHERE e->>'schema'='public' AND e->>'name'='notifications';
  IF x IS DISTINCT FROM convert_from(decode('5b22616e6f6e3d7277644478746d2f706f737467726573222c2261757468656e746963617465643d7277644478746d2f706f737467726573222c22706f7374677265733d617277644478746d2f706f737467726573222c22736572766963655f726f6c653d617277644478746d2f706f737467726573225d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'Notification ACL mismatch'; END IF;
  SELECT e-'oid' INTO x FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND e->>'table'='notifications' AND e->>'name'='Anyone can create notifications';
  IF x IS NOT NULL THEN RAISE EXCEPTION 'Forbidden notification INSERT policy remains'; END IF;

  IF (SELECT count(*) FROM jsonb_array_elements(v->'effective_relation_privileges') e WHERE e->>'schema'='public' AND e->>'table'='notifications' AND e->>'role' IN ('anon','authenticated') AND e->'INSERT'='false'::jsonb) <> 2 THEN RAISE EXCEPTION 'Client table INSERT state mismatch'; END IF;
  IF (SELECT count(*) FROM jsonb_array_elements(v->'effective_column_privileges') e WHERE e->>'schema'='public' AND e->>'table'='notifications' AND e->>'role' IN ('anon','authenticated') AND e->'INSERT'='false'::jsonb) <> 26 THEN RAISE EXCEPTION 'Client column INSERT state mismatch'; END IF;

 IF EXISTS (SELECT 1 FROM pg_catalog.pg_class c CROSS JOIN LATERAL pg_catalog.aclexplode(coalesce(c.relacl,pg_catalog.acldefault('r',c.relowner))) a WHERE c.oid='public.notifications'::regclass AND a.grantee=0 AND a.privilege_type='INSERT')
 OR EXISTS (SELECT 1 FROM pg_catalog.pg_attribute c CROSS JOIN LATERAL pg_catalog.aclexplode(c.attacl) a WHERE c.attrelid='public.notifications'::regclass AND c.attnum>0 AND NOT c.attisdropped AND a.grantee=0 AND a.privilege_type='INSERT')
 THEN RAISE EXCEPTION 'R2_1 STOP: unexpected PUBLIC table/column INSERT'; END IF;
 IF NOT pg_catalog.has_table_privilege('service_role','public.notifications','INSERT') OR NOT pg_catalog.has_table_privilege('postgres','public.notifications','INSERT') THEN RAISE EXCEPTION 'R2_1 STOP: trusted INSERT unavailable'; END IF;

  v := jsonb_set(v,'{tables}',(SELECT jsonb_agg(CASE WHEN e->>'schema'='public' AND e->>'name'='notifications' THEN e-'acl' ELSE e END ORDER BY ord) FROM jsonb_array_elements(v->'tables') WITH ORDINALITY a(e,ord)));
  v := jsonb_set(v,'{policies}',(SELECT jsonb_agg(e ORDER BY ord) FROM jsonb_array_elements(v->'policies') WITH ORDINALITY a(e,ord) WHERE NOT(e->>'schema'='public' AND e->>'table'='notifications' AND e->>'name'='Anyone can create notifications')));
  v := jsonb_set(v,'{effective_relation_privileges}',(SELECT jsonb_agg(CASE WHEN e->>'schema'='public' AND e->>'table'='notifications' AND e->>'role' IN ('anon','authenticated') THEN e-'INSERT' ELSE e END ORDER BY ord) FROM jsonb_array_elements(v->'effective_relation_privileges') WITH ORDINALITY a(e,ord)));
  v := jsonb_set(v,'{effective_column_privileges}',(SELECT jsonb_agg(CASE WHEN e->>'schema'='public' AND e->>'table'='notifications' AND e->>'role' IN ('anon','authenticated') THEN e-'INSERT' ELSE e END ORDER BY ord) FROM jsonb_array_elements(v->'effective_column_privileges') WITH ORDINALITY a(e,ord)));

 IF encode(sha256(convert_to(v::text,'UTF8')),'hex') <> 'c10cdce080cb02f4b7c2228ca8efce533da6791f4754329bf83b6e6b69288125' THEN RAISE EXCEPTION 'R2_1 STOP: unrelated poststate drift'; END IF;

END
$r2_1_candidate$;
SELECT jsonb_build_object('packet','R2_1','phase','poststate_assertions_passed_precommit','transaction_id',txid_current()::text,'server_time',clock_timestamp(),'database',current_database(),'target_oid','public.notifications'::regclass::oid::text) AS r2_1_receipt;
COMMIT;
