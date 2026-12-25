-- CHACTIVO V2 R2_3 / PRODUCTION-BOUND EXECUTABLE APPLY CANDIDATE
-- Project uvggszuvxdrdbaaedqyr. Preparation only; production execution requires Daniel explicit authorization.
-- Certification prestate capture 2026-10-23T13:02:08.365743+00:00 (REPEATABLE READ READ ONLY, transaction_read_only=on).
-- Generated UTC 2026-10-23T13:09:13.129719+00:00
-- Prestate catalog SHA-256: ac2473823d1002a6e886640af9a14ea9ce4567b62790fb7a2397ccea245f762f
-- Unrelated-catalog invariant SHA-256: 469ac3ad47e093394eaa2105e1cb2bed4d6552ba8ee15af7fa03c239a3d07faa
-- Destination binding (hex-encoded JSON): 7b226461746162617365223a22706f737467726573222c2264617461626173655f6f6964223a2235222c227365727665725f61646472223a22323630303a316631363a316538643a623830313a326433623a396238623a646530393a326531312f313238222c227365727665725f706f7274223a353433322c227365727665725f76657273696f6e5f6e756d223a22313730303036222c22636c75737465725f6e616d65223a226d61696e222c227461726765745f6f6964223a223137353239227d
-- No unconditional latch. Do not edit these bound bytes to admit drift.
-- Rollback restores the legacy FK to public.users (0 rows) and the legacy UPDATE surface; never automatically authorized.
BEGIN;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='60s';
SET LOCAL idle_in_transaction_session_timeout='60s';
SET LOCAL search_path=public,pg_temp;
DO $r2_3_candidate$
 DECLARE destination jsonb; v jsonb; x jsonb; y jsonb;
BEGIN
 SELECT jsonb_build_object('database',current_database(),'database_oid',(SELECT oid::text FROM pg_database WHERE datname=current_database()),'server_addr',inet_server_addr()::text,'server_port',inet_server_port(),'server_version_num',current_setting('server_version_num'),'cluster_name',current_setting('cluster_name',true),'target_oid','public.notifications'::regclass::oid::text) INTO destination;
 IF current_user <> 'postgres' OR destination IS DISTINCT FROM convert_from(decode('7b226461746162617365223a22706f737467726573222c2264617461626173655f6f6964223a2235222c227365727665725f61646472223a22323630303a316631363a316538643a623830313a326433623a396238623a646530393a326531312f313238222c227365727665725f706f7274223a353433322c227365727665725f76657273696f6e5f6e756d223a22313730303036222c22636c75737465725f6e616d65223a226d61696e222c227461726765745f6f6964223a223137353239227d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'R2_3 destination mismatch'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(20261022,2303);
 LOCK TABLE public.notifications, public.profiles IN SHARE ROW EXCLUSIVE MODE;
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
 IF encode(sha256(convert_to(v::text,'UTF8')),'hex') <> 'ac2473823d1002a6e886640af9a14ea9ce4567b62790fb7a2397ccea245f762f' THEN RAISE EXCEPTION 'R2_3 complete prestate drift'; END IF;

 SELECT e INTO x FROM jsonb_array_elements(v->'tables') e WHERE e->>'schema'='public' AND e->>'name'='notifications';
 IF x IS NULL THEN RAISE EXCEPTION 'R2_3 notifications_absent pre'; END IF;
 IF x->>'owner' <> 'postgres' OR (x->>'rls')::boolean IS NOT TRUE OR (x->>'force_rls')::boolean IS NOT FALSE OR x->>'replica_identity' <> 'd' OR x->>'kind' <> 'r' THEN RAISE EXCEPTION 'R2_3 notifications_shape pre'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(x->'columns')) <> 13 THEN RAISE EXCEPTION 'R2_3 notifications_column_count pre'; END IF;
 IF (SELECT jsonb_agg(i->>'definition' ORDER BY (i->>'definition') COLLATE "C") FROM jsonb_array_elements(x->'indexes') i) IS DISTINCT FROM $j$["CREATE INDEX idx_notifications_user_read ON public.notifications USING btree (user_id, read)","CREATE INDEX notifications_user_unread_idx ON public.notifications USING btree (user_id, is_read, created_at DESC)","CREATE UNIQUE INDEX notifications_pkey ON public.notifications USING btree (id)"]$j$ THEN RAISE EXCEPTION 'R2_3 notifications_indexes pre'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(x->'constraints') c WHERE c->>'type'='p' AND c->>'definition'='PRIMARY KEY (id)') <> 1 OR (SELECT count(*) FROM jsonb_array_elements(x->'constraints') c WHERE c->>'type'='f') <> 1 THEN RAISE EXCEPTION 'R2_3 notifications_constraint_shape pre'; END IF;

 IF x->'acl' IS DISTINCT FROM $j$["postgres=arwdDxtm/postgres","anon=rwdDxtm/postgres","authenticated=rwdDxtm/postgres","service_role=arwdDxtm/postgres"]$j$ THEN RAISE EXCEPTION 'R2_3 notifications_acl pre'; END IF;

 IF (SELECT count(*) FROM jsonb_array_elements(x->'columns') c WHERE c->>'column_acl' IS NOT NULL) <> 0 THEN RAISE EXCEPTION 'R2_3 notifications_column_acl_pre'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(x->'columns') e WHERE e->>'name'='is_read';
 IF y->>'type' <> 'boolean' OR (y->>'not_null')::boolean IS NOT FALSE OR coalesce(y->>'generated','') <> '' OR coalesce(y->>'identity','') <> '' OR coalesce(y->>'default','') <> 'false' THEN RAISE EXCEPTION 'R2_3 notifications_is_read_pre'; END IF;

 SELECT e INTO y FROM jsonb_array_elements(x->'constraints') e WHERE e->>'type'='f';
 IF y->>'name' <> 'notifications_user_id_fkey' OR y->>'definition' <> $q$FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE$q$ OR y->>'referenced_schema' <> 'public' OR y->>'referenced_table' <> 'users' OR (y->>'validated')::boolean IS NOT TRUE OR (y->>'deferrable')::boolean IS NOT FALSE OR (y->>'deferred')::boolean IS NOT FALSE THEN RAISE EXCEPTION 'R2_3 notifications_fk pre'; END IF;

 IF (SELECT jsonb_agg(jsonb_build_object('name',e->>'name','command',e->>'command','permissive',(e->>'permissive')::boolean,'roles',e->'roles','using',e->'using','check',e->'check') ORDER BY (e->>'name') COLLATE "C") FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND e->>'table'='notifications') IS DISTINCT FROM $j$[{"check":null,"command":"r","name":"Users can read own notifications","permissive":true,"roles":["PUBLIC"],"using":"(auth.uid() = user_id)"},{"check":null,"command":"w","name":"Users can update own notifications","permissive":true,"roles":["PUBLIC"],"using":"(auth.uid() = user_id)"},{"check":null,"command":"d","name":"notifications_own_delete","permissive":true,"roles":["authenticated"],"using":"(user_id = auth.uid())"},{"check":null,"command":"r","name":"notifications_own_read","permissive":true,"roles":["authenticated"],"using":"(user_id = auth.uid())"},{"check":"(user_id = auth.uid())","command":"w","name":"notifications_own_update","permissive":true,"roles":["authenticated"],"using":"(user_id = auth.uid())"},{"check":null,"command":"r","name":"notifications_owner_select","permissive":true,"roles":["authenticated"],"using":"(user_id = auth.uid())"},{"check":"(user_id = auth.uid())","command":"w","name":"notifications_owner_update","permissive":true,"roles":["authenticated"],"using":"(user_id = auth.uid())"}]$j$ THEN RAISE EXCEPTION 'R2_3 notifications_policies pre'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND e->>'table'='notifications' AND e->>'command'='a') <> 0 THEN RAISE EXCEPTION 'R2_3 notifications_insert_policy_present pre'; END IF;

 IF (SELECT jsonb_object_agg(e->>'role', jsonb_build_object('SELECT',(e->>'SELECT')::boolean,'INSERT',(e->>'INSERT')::boolean,'UPDATE',(e->>'UPDATE')::boolean,'DELETE',(e->>'DELETE')::boolean,'TRUNCATE',(e->>'TRUNCATE')::boolean,'REFERENCES',(e->>'REFERENCES')::boolean,'TRIGGER',(e->>'TRIGGER')::boolean,'MAINTAIN',(e->>'MAINTAIN')::boolean)) FROM jsonb_array_elements(v->'effective_relation_privileges') e WHERE e->>'schema'='public' AND e->>'table'='notifications') IS DISTINCT FROM $j${"anon":{"DELETE":true,"INSERT":false,"MAINTAIN":true,"REFERENCES":true,"SELECT":true,"TRIGGER":true,"TRUNCATE":true,"UPDATE":true},"authenticated":{"DELETE":true,"INSERT":false,"MAINTAIN":true,"REFERENCES":true,"SELECT":true,"TRIGGER":true,"TRUNCATE":true,"UPDATE":true},"service_role":{"DELETE":true,"INSERT":true,"MAINTAIN":true,"REFERENCES":true,"SELECT":true,"TRIGGER":true,"TRUNCATE":true,"UPDATE":true}}$j$ THEN RAISE EXCEPTION 'R2_3 notifications_relation_privileges pre'; END IF;

 IF (SELECT jsonb_agg(jsonb_build_object('column',e->>'column','role',e->>'role','SELECT',(e->>'SELECT')::boolean,'INSERT',(e->>'INSERT')::boolean,'UPDATE',(e->>'UPDATE')::boolean,'REFERENCES',(e->>'REFERENCES')::boolean) ORDER BY (e->>'column') COLLATE "C",(e->>'role') COLLATE "C") FROM jsonb_array_elements(v->'effective_column_privileges') e WHERE e->>'schema'='public' AND e->>'table'='notifications') IS DISTINCT FROM $j$[{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"actor_id","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"actor_id","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"actor_id","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"body","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"body","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"body","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"created_at","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"created_at","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"created_at","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"id","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"id","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"id","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"is_read","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"is_read","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"is_read","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"message","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"message","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"message","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"notification_type","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"notification_type","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"notification_type","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"read","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"read","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"read","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"resource_id","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"resource_id","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"resource_id","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"resource_type","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"resource_type","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"resource_type","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"title","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"title","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"title","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"type","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"type","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"type","role":"service_role"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"user_id","role":"anon"},{"INSERT":false,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"user_id","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"user_id","role":"service_role"}]$j$ THEN RAISE EXCEPTION 'R2_3 notifications_column_privileges pre'; END IF;
 IF (SELECT count(*) FROM public.notifications) <> 0 THEN RAISE EXCEPTION 'R2_3 notifications_rows_pre'; END IF;
 IF EXISTS (SELECT 1 FROM public.notifications n LEFT JOIN public.profiles p ON p.id=n.user_id WHERE n.user_id IS NOT NULL AND p.id IS NULL) THEN RAISE EXCEPTION 'R2_3 notification_recipients_without_profile'; END IF;

 SELECT e INTO y FROM jsonb_array_elements(v->'tables') e WHERE e->>'schema'='public' AND e->>'name'='profiles';
 IF y IS NULL OR (y->>'rls')::boolean IS NOT TRUE OR (y->>'force_rls')::boolean IS NOT FALSE THEN RAISE EXCEPTION 'R2_3 profiles_shape pre'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(y->'constraints') c WHERE c->>'type'='p' AND c->>'definition'=$q$PRIMARY KEY (id)$q$) <> 1 THEN RAISE EXCEPTION 'R2_3 profiles_pk pre'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(y->'constraints') c WHERE c->>'type'='f' AND c->>'name'='profiles_id_fkey' AND c->>'definition'=$q$FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE$q$ AND (c->>'validated')::boolean AND c->>'referenced_table'='users' AND c->>'referenced_schema'='auth') <> 1 THEN RAISE EXCEPTION 'R2_3 profiles_identity_fk pre'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND e->>'table'='profiles' AND e->>'command' IN ('d','a')) <> 1 THEN RAISE EXCEPTION 'R2_3 profiles_policy_shape pre'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(v->'triggers') e WHERE e->>'schema'='auth' AND e->>'table'='users' AND e->>'name'='on_auth_user_created_profile';
 IF y IS NULL OR y->>'enabled' <> 'O' OR (y->>'internal')::boolean IS NOT FALSE OR y->>'definition' <> $q$CREATE TRIGGER on_auth_user_created_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user_profile()$q$ THEN RAISE EXCEPTION 'R2_3 profile_creation_trigger pre'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='handle_new_user_profile';
 IF y IS NULL OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE OR y->'proconfig' IS DISTINCT FROM '["search_path=public"]'::jsonb OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> 'a350bb64c059c0fb39dfbd041024deeb6d9b4720ab17859a2307e096c7476830' THEN RAISE EXCEPTION 'R2_3 profile_creation_function pre'; END IF;
 IF (y->>'source') ~* '\mexception\M' THEN RAISE EXCEPTION 'R2_3 profile_creation_function_swallows pre'; END IF;

 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='send_private_request' AND e->>'identity_arguments'=$q$target_user_id uuid, request_message text$q$;
 IF y IS NULL OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE OR y->'proconfig' IS DISTINCT FROM '["search_path=public, auth, pg_temp"]'::jsonb OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> '1b2764b3e31a87b722c63df73770c490e6ccf09f2e75ed813dfb01633f86ba30' OR encode(sha256(convert_to(y->>'source','UTF8')),'hex') <> 'cefec8f0dd2980ba897bbcc7e17a8154014fac6d1b3aa475a0d2ac94b03321f0' THEN RAISE EXCEPTION 'R2_3 producer_send_private_request pre'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='respond_private_request' AND e->>'identity_arguments'=$q$target_request_id uuid, accept_request boolean$q$;
 IF y IS NULL OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE OR y->'proconfig' IS DISTINCT FROM '["search_path=public, auth, pg_temp"]'::jsonb OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> '3a0082aed379fb8a1a19e18ec4c81d8ffe4d01377134f67a1e88466d76e0ae02' OR encode(sha256(convert_to(y->>'source','UTF8')),'hex') <> '94b17775034c2e5fadd1ea043a0ceea80668e3d6726924c8a224489295c940d1' THEN RAISE EXCEPTION 'R2_3 producer_respond_private_request pre'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='send_private_message' AND e->>'identity_arguments'=$q$target_conversation_id uuid, target_client_id text, target_content text, target_message_type text, target_media_path text, target_media_bucket text, target_media_mime text, target_media_size integer, target_reply_to jsonb$q$;
 IF y IS NULL OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE OR y->'proconfig' IS DISTINCT FROM '["search_path=public, auth, pg_temp"]'::jsonb OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> '9674b085b2dff304c1bf4f1bdd006b3cb3f9ff0a004bd1858019e068abd20517' OR encode(sha256(convert_to(y->>'source','UTF8')),'hex') <> '3c29dca6bf6a369db1db3a184ac5a514e5676be714004c7942b0ad41bb0262ef' THEN RAISE EXCEPTION 'R2_3 producer_send_private_message pre'; END IF;

 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='is_conversation_member' AND e->>'identity_arguments'='p_conversation_id uuid';
 IF y IS NULL OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> 'ada4886b2058be12e5cadf6a33377874a9380eeef050d7d38c043beaf7fb3422' OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE THEN RAISE EXCEPTION 'R2_3 r22_one_uuid pre'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='is_conversation_member' AND e->>'identity_arguments'='target_conversation_id uuid, target_user_id uuid';
 IF y IS NULL OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> '10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc' OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE THEN RAISE EXCEPTION 'R2_3 r22_two_uuid pre'; END IF;
 IF (SELECT jsonb_agg(jsonb_build_object('table',e->>'table','name',e->>'name','using',e->>'using') ORDER BY (e->>'table') COLLATE "C",(e->>'name') COLLATE "C") FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND ((e->>'table',e->>'name') IN (('conversations','conversations_member_read'),('conversation_members','conversation_members_member_read'),('private_message_receipts','private_message_receipts_member_select')))) IS DISTINCT FROM $j$[{"name":"conversation_members_member_read","table":"conversation_members","using":"is_conversation_member(conversation_id)"},{"name":"conversations_member_read","table":"conversations","using":"is_conversation_member(id)"},{"name":"private_message_receipts_member_select","table":"private_message_receipts","using":"(EXISTS ( SELECT 1\n   FROM private_messages pm\n  WHERE ((pm.id = private_message_receipts.private_message_id) AND is_conversation_member(pm.conversation_id, auth.uid()))))"}]$j$ THEN RAISE EXCEPTION 'R2_3 r22_policies pre'; END IF;

 SELECT e INTO y FROM jsonb_array_elements(v->'tables') e WHERE e->>'schema'='public' AND e->>'name'='users';
 IF y IS NULL OR (SELECT count(*) FROM jsonb_array_elements(y->'columns')) <> 9 THEN RAISE EXCEPTION 'R2_3 public_users_shape pre'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND e->>'table'='users') <> 0 THEN RAISE EXCEPTION 'R2_3 public_users_policies pre'; END IF;
v := jsonb_set(v,'{tables}',(
 SELECT jsonb_agg(
  CASE WHEN e->>'schema'='public' AND e->>'name'='notifications'
   THEN jsonb_set(jsonb_set(jsonb_set(e,'{acl}','null'::jsonb),
        '{columns}',(SELECT jsonb_agg(c-'column_acl' ORDER BY o) FROM jsonb_array_elements(e->'columns') WITH ORDINALITY x(c,o))),
        '{constraints}',(SELECT coalesce(jsonb_agg(c ORDER BY o),'[]'::jsonb) FROM jsonb_array_elements(e->'constraints') WITH ORDINALITY y(c,o) WHERE c->>'name' <> 'notifications_user_id_fkey'))
   ELSE e END ORDER BY n)
 FROM jsonb_array_elements(v->'tables') WITH ORDINALITY t(e,n)));
v := jsonb_set(v,'{triggers}',(SELECT coalesce(jsonb_agg(e ORDER BY n),'[]'::jsonb) FROM jsonb_array_elements(v->'triggers') WITH ORDINALITY t(e,n) WHERE NOT (e->>'internal')::boolean));
v := jsonb_set(v,'{effective_relation_privileges}',(SELECT coalesce(jsonb_agg(e ORDER BY n),'[]'::jsonb) FROM jsonb_array_elements(v->'effective_relation_privileges') WITH ORDINALITY t(e,n) WHERE NOT (e->>'schema'='public' AND e->>'table'='notifications')));
v := jsonb_set(v,'{effective_column_privileges}',(SELECT coalesce(jsonb_agg(e ORDER BY n),'[]'::jsonb) FROM jsonb_array_elements(v->'effective_column_privileges') WITH ORDINALITY t(e,n) WHERE NOT (e->>'schema'='public' AND e->>'table'='notifications')));
 IF encode(sha256(convert_to(v::text,'UTF8')),'hex') <> '469ac3ad47e093394eaa2105e1cb2bed4d6552ba8ee15af7fa03c239a3d07faa' THEN RAISE EXCEPTION 'R2_3 unrelated prestate drift'; END IF;
-- BEGIN R2_3 CONTAINMENT DELTA
 ALTER TABLE public.notifications DROP CONSTRAINT notifications_user_id_fkey;
 ALTER TABLE public.notifications ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
 REVOKE UPDATE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN ON TABLE public.notifications FROM anon, authenticated;
 GRANT UPDATE (is_read) ON TABLE public.notifications TO authenticated;
-- END R2_3 CONTAINMENT DELTA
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

 SELECT e INTO x FROM jsonb_array_elements(v->'tables') e WHERE e->>'schema'='public' AND e->>'name'='notifications';
 IF x IS NULL THEN RAISE EXCEPTION 'R2_3 notifications_absent post'; END IF;
 IF x->>'owner' <> 'postgres' OR (x->>'rls')::boolean IS NOT TRUE OR (x->>'force_rls')::boolean IS NOT FALSE OR x->>'replica_identity' <> 'd' OR x->>'kind' <> 'r' THEN RAISE EXCEPTION 'R2_3 notifications_shape post'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(x->'columns')) <> 13 THEN RAISE EXCEPTION 'R2_3 notifications_column_count post'; END IF;
 IF (SELECT jsonb_agg(i->>'definition' ORDER BY (i->>'definition') COLLATE "C") FROM jsonb_array_elements(x->'indexes') i) IS DISTINCT FROM $j$["CREATE INDEX idx_notifications_user_read ON public.notifications USING btree (user_id, read)","CREATE INDEX notifications_user_unread_idx ON public.notifications USING btree (user_id, is_read, created_at DESC)","CREATE UNIQUE INDEX notifications_pkey ON public.notifications USING btree (id)"]$j$ THEN RAISE EXCEPTION 'R2_3 notifications_indexes post'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(x->'constraints') c WHERE c->>'type'='p' AND c->>'definition'='PRIMARY KEY (id)') <> 1 OR (SELECT count(*) FROM jsonb_array_elements(x->'constraints') c WHERE c->>'type'='f') <> 1 THEN RAISE EXCEPTION 'R2_3 notifications_constraint_shape post'; END IF;

 IF x->'acl' IS DISTINCT FROM $j$["postgres=arwdDxtm/postgres","anon=rd/postgres","authenticated=rd/postgres","service_role=arwdDxtm/postgres"]$j$ THEN RAISE EXCEPTION 'R2_3 notifications_acl post'; END IF;

 IF (SELECT count(*) FROM jsonb_array_elements(x->'columns') c WHERE c->>'column_acl' IS NOT NULL) <> 1 THEN RAISE EXCEPTION 'R2_3 notifications_column_acl_count_post'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(x->'columns') e WHERE e->>'name'='is_read';
 IF y->>'type' <> 'boolean' OR (y->>'not_null')::boolean IS NOT FALSE OR coalesce(y->>'generated','') <> '' OR coalesce(y->>'identity','') <> '' OR coalesce(y->>'default','') <> 'false' OR y->'column_acl' IS DISTINCT FROM $j$["authenticated=w/postgres"]$j$ THEN RAISE EXCEPTION 'R2_3 notifications_is_read_post'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(x->'columns') c WHERE c->>'name' <> 'is_read' AND c->>'column_acl' IS NOT NULL) <> 0 THEN RAISE EXCEPTION 'R2_3 notifications_other_column_acl_post'; END IF;

 SELECT e INTO y FROM jsonb_array_elements(x->'constraints') e WHERE e->>'type'='f';
 IF y->>'name' <> 'notifications_user_id_fkey' OR y->>'definition' <> $q$FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE$q$ OR y->>'referenced_schema' <> 'public' OR y->>'referenced_table' <> 'profiles' OR (y->>'validated')::boolean IS NOT TRUE OR (y->>'deferrable')::boolean IS NOT FALSE OR (y->>'deferred')::boolean IS NOT FALSE THEN RAISE EXCEPTION 'R2_3 notifications_fk post'; END IF;

 IF (SELECT jsonb_agg(jsonb_build_object('name',e->>'name','command',e->>'command','permissive',(e->>'permissive')::boolean,'roles',e->'roles','using',e->'using','check',e->'check') ORDER BY (e->>'name') COLLATE "C") FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND e->>'table'='notifications') IS DISTINCT FROM $j$[{"check":null,"command":"r","name":"Users can read own notifications","permissive":true,"roles":["PUBLIC"],"using":"(auth.uid() = user_id)"},{"check":null,"command":"w","name":"Users can update own notifications","permissive":true,"roles":["PUBLIC"],"using":"(auth.uid() = user_id)"},{"check":null,"command":"d","name":"notifications_own_delete","permissive":true,"roles":["authenticated"],"using":"(user_id = auth.uid())"},{"check":null,"command":"r","name":"notifications_own_read","permissive":true,"roles":["authenticated"],"using":"(user_id = auth.uid())"},{"check":"(user_id = auth.uid())","command":"w","name":"notifications_own_update","permissive":true,"roles":["authenticated"],"using":"(user_id = auth.uid())"},{"check":null,"command":"r","name":"notifications_owner_select","permissive":true,"roles":["authenticated"],"using":"(user_id = auth.uid())"},{"check":"(user_id = auth.uid())","command":"w","name":"notifications_owner_update","permissive":true,"roles":["authenticated"],"using":"(user_id = auth.uid())"}]$j$ THEN RAISE EXCEPTION 'R2_3 notifications_policies post'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND e->>'table'='notifications' AND e->>'command'='a') <> 0 THEN RAISE EXCEPTION 'R2_3 notifications_insert_policy_present post'; END IF;

 IF (SELECT jsonb_object_agg(e->>'role', jsonb_build_object('SELECT',(e->>'SELECT')::boolean,'INSERT',(e->>'INSERT')::boolean,'UPDATE',(e->>'UPDATE')::boolean,'DELETE',(e->>'DELETE')::boolean,'TRUNCATE',(e->>'TRUNCATE')::boolean,'REFERENCES',(e->>'REFERENCES')::boolean,'TRIGGER',(e->>'TRIGGER')::boolean,'MAINTAIN',(e->>'MAINTAIN')::boolean)) FROM jsonb_array_elements(v->'effective_relation_privileges') e WHERE e->>'schema'='public' AND e->>'table'='notifications') IS DISTINCT FROM $j${"anon":{"DELETE":true,"INSERT":false,"MAINTAIN":false,"REFERENCES":false,"SELECT":true,"TRIGGER":false,"TRUNCATE":false,"UPDATE":false},"authenticated":{"DELETE":true,"INSERT":false,"MAINTAIN":false,"REFERENCES":false,"SELECT":true,"TRIGGER":false,"TRUNCATE":false,"UPDATE":false},"service_role":{"DELETE":true,"INSERT":true,"MAINTAIN":true,"REFERENCES":true,"SELECT":true,"TRIGGER":true,"TRUNCATE":true,"UPDATE":true}}$j$ THEN RAISE EXCEPTION 'R2_3 notifications_relation_privileges post'; END IF;

 IF (SELECT jsonb_agg(jsonb_build_object('column',e->>'column','role',e->>'role','SELECT',(e->>'SELECT')::boolean,'INSERT',(e->>'INSERT')::boolean,'UPDATE',(e->>'UPDATE')::boolean,'REFERENCES',(e->>'REFERENCES')::boolean) ORDER BY (e->>'column') COLLATE "C",(e->>'role') COLLATE "C") FROM jsonb_array_elements(v->'effective_column_privileges') e WHERE e->>'schema'='public' AND e->>'table'='notifications') IS DISTINCT FROM $j$[{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"actor_id","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"actor_id","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"actor_id","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"body","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"body","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"body","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"created_at","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"created_at","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"created_at","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"id","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"id","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"id","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"is_read","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":true,"column":"is_read","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"is_read","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"message","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"message","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"message","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"notification_type","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"notification_type","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"notification_type","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"read","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"read","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"read","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"resource_id","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"resource_id","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"resource_id","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"resource_type","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"resource_type","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"resource_type","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"title","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"title","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"title","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"type","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"type","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"type","role":"service_role"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"user_id","role":"anon"},{"INSERT":false,"REFERENCES":false,"SELECT":true,"UPDATE":false,"column":"user_id","role":"authenticated"},{"INSERT":true,"REFERENCES":true,"SELECT":true,"UPDATE":true,"column":"user_id","role":"service_role"}]$j$ THEN RAISE EXCEPTION 'R2_3 notifications_column_privileges post'; END IF;
 IF (SELECT count(*) FROM public.notifications) <> 0 THEN RAISE EXCEPTION 'R2_3 notifications_rows_post'; END IF;
 IF (SELECT count(*) FROM pg_trigger WHERE tgrelid='public.notifications'::regclass AND tgisinternal) <> 2 THEN RAISE EXCEPTION 'R2_3 ri_triggers_notifications_post'; END IF;
 IF (SELECT confdeltype FROM pg_constraint WHERE conrelid='public.notifications'::regclass AND conname='notifications_user_id_fkey') <> 'c' THEN RAISE EXCEPTION 'R2_3 fk_confdeltype_post'; END IF;
 IF (SELECT count(*) FROM pg_trigger t JOIN pg_constraint c ON c.oid=t.tgconstraint WHERE t.tgrelid='public.profiles'::regclass AND t.tgisinternal AND c.conname='notifications_user_id_fkey') <> 2 THEN RAISE EXCEPTION 'R2_3 ri_triggers_profiles_post'; END IF;
 IF (SELECT count(*) FROM pg_trigger t JOIN pg_constraint c ON c.oid=t.tgconstraint WHERE t.tgrelid='public.users'::regclass AND t.tgisinternal AND c.conname='notifications_user_id_fkey') <> 0 THEN RAISE EXCEPTION 'R2_3 ri_triggers_users_post'; END IF;
 IF NOT has_table_privilege('postgres','public.notifications','INSERT') OR NOT has_table_privilege('postgres','public.notifications','UPDATE') OR NOT has_table_privilege('postgres','public.notifications','DELETE') THEN RAISE EXCEPTION 'R2_3 owner_privileges_post'; END IF;
 IF NOT has_table_privilege('service_role','public.notifications','INSERT') OR NOT has_table_privilege('service_role','public.notifications','UPDATE') THEN RAISE EXCEPTION 'R2_3 service_role_privileges_post'; END IF;

 SELECT e INTO y FROM jsonb_array_elements(v->'tables') e WHERE e->>'schema'='public' AND e->>'name'='profiles';
 IF y IS NULL OR (y->>'rls')::boolean IS NOT TRUE OR (y->>'force_rls')::boolean IS NOT FALSE THEN RAISE EXCEPTION 'R2_3 profiles_shape post'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(y->'constraints') c WHERE c->>'type'='p' AND c->>'definition'=$q$PRIMARY KEY (id)$q$) <> 1 THEN RAISE EXCEPTION 'R2_3 profiles_pk post'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(y->'constraints') c WHERE c->>'type'='f' AND c->>'name'='profiles_id_fkey' AND c->>'definition'=$q$FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE$q$ AND (c->>'validated')::boolean AND c->>'referenced_table'='users' AND c->>'referenced_schema'='auth') <> 1 THEN RAISE EXCEPTION 'R2_3 profiles_identity_fk post'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND e->>'table'='profiles' AND e->>'command' IN ('d','a')) <> 1 THEN RAISE EXCEPTION 'R2_3 profiles_policy_shape post'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(v->'triggers') e WHERE e->>'schema'='auth' AND e->>'table'='users' AND e->>'name'='on_auth_user_created_profile';
 IF y IS NULL OR y->>'enabled' <> 'O' OR (y->>'internal')::boolean IS NOT FALSE OR y->>'definition' <> $q$CREATE TRIGGER on_auth_user_created_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user_profile()$q$ THEN RAISE EXCEPTION 'R2_3 profile_creation_trigger post'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='handle_new_user_profile';
 IF y IS NULL OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE OR y->'proconfig' IS DISTINCT FROM '["search_path=public"]'::jsonb OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> 'a350bb64c059c0fb39dfbd041024deeb6d9b4720ab17859a2307e096c7476830' THEN RAISE EXCEPTION 'R2_3 profile_creation_function post'; END IF;
 IF (y->>'source') ~* '\mexception\M' THEN RAISE EXCEPTION 'R2_3 profile_creation_function_swallows post'; END IF;

 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='send_private_request' AND e->>'identity_arguments'=$q$target_user_id uuid, request_message text$q$;
 IF y IS NULL OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE OR y->'proconfig' IS DISTINCT FROM '["search_path=public, auth, pg_temp"]'::jsonb OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> '1b2764b3e31a87b722c63df73770c490e6ccf09f2e75ed813dfb01633f86ba30' OR encode(sha256(convert_to(y->>'source','UTF8')),'hex') <> 'cefec8f0dd2980ba897bbcc7e17a8154014fac6d1b3aa475a0d2ac94b03321f0' THEN RAISE EXCEPTION 'R2_3 producer_send_private_request post'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='respond_private_request' AND e->>'identity_arguments'=$q$target_request_id uuid, accept_request boolean$q$;
 IF y IS NULL OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE OR y->'proconfig' IS DISTINCT FROM '["search_path=public, auth, pg_temp"]'::jsonb OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> '3a0082aed379fb8a1a19e18ec4c81d8ffe4d01377134f67a1e88466d76e0ae02' OR encode(sha256(convert_to(y->>'source','UTF8')),'hex') <> '94b17775034c2e5fadd1ea043a0ceea80668e3d6726924c8a224489295c940d1' THEN RAISE EXCEPTION 'R2_3 producer_respond_private_request post'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='send_private_message' AND e->>'identity_arguments'=$q$target_conversation_id uuid, target_client_id text, target_content text, target_message_type text, target_media_path text, target_media_bucket text, target_media_mime text, target_media_size integer, target_reply_to jsonb$q$;
 IF y IS NULL OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE OR y->'proconfig' IS DISTINCT FROM '["search_path=public, auth, pg_temp"]'::jsonb OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> '9674b085b2dff304c1bf4f1bdd006b3cb3f9ff0a004bd1858019e068abd20517' OR encode(sha256(convert_to(y->>'source','UTF8')),'hex') <> '3c29dca6bf6a369db1db3a184ac5a514e5676be714004c7942b0ad41bb0262ef' THEN RAISE EXCEPTION 'R2_3 producer_send_private_message post'; END IF;

 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='is_conversation_member' AND e->>'identity_arguments'='p_conversation_id uuid';
 IF y IS NULL OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> 'ada4886b2058be12e5cadf6a33377874a9380eeef050d7d38c043beaf7fb3422' OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE THEN RAISE EXCEPTION 'R2_3 r22_one_uuid post'; END IF;
 SELECT e INTO y FROM jsonb_array_elements(v->'functions') e WHERE e->>'schema'='public' AND e->>'name'='is_conversation_member' AND e->>'identity_arguments'='target_conversation_id uuid, target_user_id uuid';
 IF y IS NULL OR encode(sha256(convert_to(y->>'definition','UTF8')),'hex') <> '10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc' OR y->>'owner' <> 'postgres' OR (y->>'security_definer')::boolean IS NOT TRUE THEN RAISE EXCEPTION 'R2_3 r22_two_uuid post'; END IF;
 IF (SELECT jsonb_agg(jsonb_build_object('table',e->>'table','name',e->>'name','using',e->>'using') ORDER BY (e->>'table') COLLATE "C",(e->>'name') COLLATE "C") FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND ((e->>'table',e->>'name') IN (('conversations','conversations_member_read'),('conversation_members','conversation_members_member_read'),('private_message_receipts','private_message_receipts_member_select')))) IS DISTINCT FROM $j$[{"name":"conversation_members_member_read","table":"conversation_members","using":"is_conversation_member(conversation_id)"},{"name":"conversations_member_read","table":"conversations","using":"is_conversation_member(id)"},{"name":"private_message_receipts_member_select","table":"private_message_receipts","using":"(EXISTS ( SELECT 1\n   FROM private_messages pm\n  WHERE ((pm.id = private_message_receipts.private_message_id) AND is_conversation_member(pm.conversation_id, auth.uid()))))"}]$j$ THEN RAISE EXCEPTION 'R2_3 r22_policies post'; END IF;

 SELECT e INTO y FROM jsonb_array_elements(v->'tables') e WHERE e->>'schema'='public' AND e->>'name'='users';
 IF y IS NULL OR (SELECT count(*) FROM jsonb_array_elements(y->'columns')) <> 9 THEN RAISE EXCEPTION 'R2_3 public_users_shape post'; END IF;
 IF (SELECT count(*) FROM jsonb_array_elements(v->'policies') e WHERE e->>'schema'='public' AND e->>'table'='users') <> 0 THEN RAISE EXCEPTION 'R2_3 public_users_policies post'; END IF;
v := jsonb_set(v,'{tables}',(
 SELECT jsonb_agg(
  CASE WHEN e->>'schema'='public' AND e->>'name'='notifications'
   THEN jsonb_set(jsonb_set(jsonb_set(e,'{acl}','null'::jsonb),
        '{columns}',(SELECT jsonb_agg(c-'column_acl' ORDER BY o) FROM jsonb_array_elements(e->'columns') WITH ORDINALITY x(c,o))),
        '{constraints}',(SELECT coalesce(jsonb_agg(c ORDER BY o),'[]'::jsonb) FROM jsonb_array_elements(e->'constraints') WITH ORDINALITY y(c,o) WHERE c->>'name' <> 'notifications_user_id_fkey'))
   ELSE e END ORDER BY n)
 FROM jsonb_array_elements(v->'tables') WITH ORDINALITY t(e,n)));
v := jsonb_set(v,'{triggers}',(SELECT coalesce(jsonb_agg(e ORDER BY n),'[]'::jsonb) FROM jsonb_array_elements(v->'triggers') WITH ORDINALITY t(e,n) WHERE NOT (e->>'internal')::boolean));
v := jsonb_set(v,'{effective_relation_privileges}',(SELECT coalesce(jsonb_agg(e ORDER BY n),'[]'::jsonb) FROM jsonb_array_elements(v->'effective_relation_privileges') WITH ORDINALITY t(e,n) WHERE NOT (e->>'schema'='public' AND e->>'table'='notifications')));
v := jsonb_set(v,'{effective_column_privileges}',(SELECT coalesce(jsonb_agg(e ORDER BY n),'[]'::jsonb) FROM jsonb_array_elements(v->'effective_column_privileges') WITH ORDINALITY t(e,n) WHERE NOT (e->>'schema'='public' AND e->>'table'='notifications')));
 IF encode(sha256(convert_to(v::text,'UTF8')),'hex') <> '469ac3ad47e093394eaa2105e1cb2bed4d6552ba8ee15af7fa03c239a3d07faa' THEN RAISE EXCEPTION 'R2_3 unrelated poststate drift'; END IF;
 RAISE NOTICE 'poststate_assertions_passed_precommit R2_3';
END $r2_3_candidate$;
COMMIT;
