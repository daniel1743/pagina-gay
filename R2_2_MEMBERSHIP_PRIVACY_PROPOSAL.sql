-- CHACTIVO V2 R2_2 MEMBERSHIP PRIVACY / DRAFT_ONLY
-- Project uvggszuvxdrdbaaedqyr. Production mutation NOT AUTHORIZED.
-- Four objects only: one-UUID helper and three USING expressions.
-- B01, notifications, public.users and other domains must remain unchanged.
-- Confirm exact project separately by authenticated HTTPS before a future apply.
-- SQL identity supplements external project proof; it does not replace it.
-- Future execution variant needs separately reviewed bytes/hash/authorization.
-- Rollback restores legacy retired-member exposure and needs separate approval.
BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='30s';
SET LOCAL idle_in_transaction_session_timeout='60s';
SET LOCAL search_path=public,pg_temp;
DO $r2_2_candidate$
DECLARE destination jsonb; v jsonb; x jsonb;
BEGIN
  RAISE EXCEPTION 'DRAFT_ONLY: production mutation is not authorized by this preflight';
 SELECT jsonb_build_object('database',current_database(),'database_oid',(SELECT oid::text FROM pg_database WHERE datname=current_database()),'server_addr',inet_server_addr()::text,'server_port',inet_server_port(),'server_version_num',current_setting('server_version_num'),'cluster_name',current_setting('cluster_name',true),'target_oid','public.is_conversation_member(uuid)'::regprocedure::oid::text) INTO destination;
 IF current_user <> 'postgres' OR destination IS DISTINCT FROM convert_from(decode('7b226461746162617365223a22706f737467726573222c2264617461626173655f6f6964223a2235222c227365727665725f61646472223a22323630303a316631363a316538643a623830313a326433623a396238623a646530393a326531312f313238222c227365727665725f706f7274223a353433322c227365727665725f76657273696f6e5f6e756d223a22313730303036222c22636c75737465725f6e616d65223a226d61696e222c227461726765745f6f6964223a223138323433227d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'R2_2 destination mismatch'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(20261022,2202);
 LOCK TABLE public.conversations,public.conversation_members,public.private_messages,public.private_message_receipts IN SHARE ROW EXCLUSIVE MODE;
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
 IF encode(sha256(convert_to(v::text,'UTF8')),'hex') <> '8551ecfa1a87ca1ab72612c94b5d70bccf22793ca69f9efe3aca77b9b176954d' THEN RAISE EXCEPTION 'R2_2 complete prestate drift'; END IF;

  SELECT e INTO x FROM jsonb_array_elements(v->'functions') e WHERE e->>'oid'='18243';
  IF x IS DISTINCT FROM convert_from(decode('7b226f6964223a223138323433222c226e616d65223a2269735f636f6e766572736174696f6e5f6d656d626572222c226f776e6572223a22706f737467726573222c2262696e617279223a6e756c6c2c22736368656d61223a227075626c6963222c22736f75726365223a225c725c6e202073656c6563742065786973747320285c725c6e2020202073656c65637420312066726f6d207075626c69632e636f6e766572736174696f6e5f6d656d626572735c725c6e20202020776865726520636f6e766572736174696f6e5f6964203d20705f636f6e766572736174696f6e5f696420616e6420757365725f6964203d20617574682e75696428295c725c6e2020293b5c725c6e222c227261775f61636c223a5b223d582f706f737467726573222c22706f7374677265733d582f706f737467726573222c22616e6f6e3d582f706f737467726573222c2261757468656e746963617465643d582f706f737467726573222c22736572766963655f726f6c653d582f706f737467726573225d2c226c616e6775616765223a2273716c222c2270726f636f6e666967223a5b227365617263685f706174683d7075626c6963225d2c22646566696e6974696f6e223a22435245415445204f52205245504c4143452046554e4354494f4e207075626c69632e69735f636f6e766572736174696f6e5f6d656d62657228705f636f6e766572736174696f6e5f69642075756964295c6e2052455455524e5320626f6f6c65616e5c6e204c414e47554147452073716c5c6e20535441424c4520534543555249545920444546494e45525c6e20534554207365617263685f7061746820544f20277075626c6963275c6e4153202466756e6374696f6e245c725c6e202073656c6563742065786973747320285c725c6e2020202073656c65637420312066726f6d207075626c69632e636f6e766572736174696f6e5f6d656d626572735c725c6e20202020776865726520636f6e766572736174696f6e5f6964203d20705f636f6e766572736174696f6e5f696420616e6420757365725f6964203d20617574682e75696428295c725c6e2020293b5c725c6e2466756e6374696f6e245c6e222c22766f6c6174696c697479223a2273222c22636c69656e745f65786563757465223a5b7b22726f6c65223a22616e6f6e222c2265786563757465223a747275657d2c7b22726f6c65223a2261757468656e74696361746564222c2265786563757465223a747275657d2c7b22726f6c65223a22736572766963655f726f6c65222c2265786563757465223a747275657d5d2c2273656375726974795f646566696e6572223a747275652c226964656e746974795f617267756d656e7473223a22705f636f6e766572736174696f6e5f69642075756964227d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'One-UUID helper state mismatch'; END IF;

  SELECT e INTO x FROM jsonb_array_elements(v->'policies') e WHERE e->>'oid'='18250';
  IF x IS DISTINCT FROM convert_from(decode('7b226f6964223a223138323530222c226e616d65223a22636f6e766572736174696f6e735f6d656d6265725f72656164222c22636865636b223a6e756c6c2c22726f6c6573223a5b2261757468656e74696361746564225d2c227461626c65223a22636f6e766572736174696f6e73222c227573696e67223a222869735f636f6e766572736174696f6e5f6d656d62657228696429204f522028637265617465645f6279203d20617574682e75696428292929222c22736368656d61223a227075626c6963222c22636f6d6d616e64223a2272222c227065726d697373697665223a747275657d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'Policy mismatch: conversations_member_read'; END IF;

  SELECT e INTO x FROM jsonb_array_elements(v->'policies') e WHERE e->>'oid'='18253';
  IF x IS DISTINCT FROM convert_from(decode('7b226f6964223a223138323533222c226e616d65223a22636f6e766572736174696f6e5f6d656d626572735f6d656d6265725f72656164222c22636865636b223a6e756c6c2c22726f6c6573223a5b2261757468656e74696361746564225d2c227461626c65223a22636f6e766572736174696f6e5f6d656d62657273222c227573696e67223a222869735f636f6e766572736174696f6e5f6d656d62657228636f6e766572736174696f6e5f696429204f522028757365725f6964203d20617574682e75696428292929222c22736368656d61223a227075626c6963222c22636f6d6d616e64223a2272222c227065726d697373697665223a747275657d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'Policy mismatch: conversation_members_member_read'; END IF;

  SELECT e INTO x FROM jsonb_array_elements(v->'policies') e WHERE e->>'oid'='25809';
  IF x IS DISTINCT FROM convert_from(decode('7b226f6964223a223235383039222c226e616d65223a22707269766174655f6d6573736167655f72656365697074735f6d656d6265725f73656c656374222c22636865636b223a6e756c6c2c22726f6c6573223a5b2261757468656e74696361746564225d2c227461626c65223a22707269766174655f6d6573736167655f7265636569707473222c227573696e67223a222828757365725f6964203d20617574682e756964282929204f52202845584953545320282053454c45435420315c6e20202046524f4d20707269766174655f6d6573736167657320706d5c6e20205748455245202828706d2e6964203d20707269766174655f6d6573736167655f72656365697074732e707269766174655f6d6573736167655f69642920414e442069735f636f6e766572736174696f6e5f6d656d62657228706d2e636f6e766572736174696f6e5f69642c20617574682e75696428292929292929222c22736368656d61223a227075626c6963222c22636f6d6d616e64223a2272222c227065726d697373697665223a747275657d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'Policy mismatch: private_message_receipts_member_select'; END IF;

  v := jsonb_set(v,'{functions}',(SELECT jsonb_agg(CASE WHEN e->>'oid'='18243' THEN e-ARRAY['definition','source','proconfig'] ELSE e END ORDER BY ord) FROM jsonb_array_elements(v->'functions') WITH ORDINALITY a(e,ord)));
  v := jsonb_set(v,'{policies}',(SELECT jsonb_agg(CASE WHEN e->>'schema'='public' AND ((e->>'table'='conversations' AND e->>'name'='conversations_member_read') OR (e->>'table'='conversation_members' AND e->>'name'='conversation_members_member_read') OR (e->>'table'='private_message_receipts' AND e->>'name'='private_message_receipts_member_select')) THEN e-'using' ELSE e END ORDER BY ord) FROM jsonb_array_elements(v->'policies') WITH ORDINALITY a(e,ord)));
 IF encode(sha256(convert_to(v::text,'UTF8')),'hex') <> '731dd62681d338ab63e7ed33f4bbbfa0a854556498438665b661c34a4326e0c2' THEN RAISE EXCEPTION 'R2_2 unrelated prestate drift'; END IF;
-- BEGIN FOUR-OBJECT DELTA
  EXECUTE convert_from(decode('435245415445204f52205245504c4143452046554e4354494f4e207075626c69632e69735f636f6e766572736174696f6e5f6d656d62657228705f636f6e766572736174696f6e5f69642075756964290a2052455455524e5320626f6f6c65616e0a204c414e47554147452073716c0a20535441424c4520534543555249545920444546494e45520a20534554207365617263685f7061746820544f20277075626c6963272c202770675f74656d70270a4153202466756e6374696f6e240a202073656c6563742065786973747320280a2020202073656c65637420312066726f6d207075626c69632e636f6e766572736174696f6e5f6d656d6265727320636d0a20202020776865726520636d2e636f6e766572736174696f6e5f6964203d20705f636f6e766572736174696f6e5f69640a202020202020616e6420636d2e757365725f6964203d20617574682e75696428290a202020202020616e6420636d2e6c6566745f6174206973206e756c6c0a2020293b0a2466756e6374696f6e240a3b','hex'),'UTF8');
  EXECUTE 'ALTER POLICY "conversations_member_read" ON public."conversations" USING (is_conversation_member(id))';
  EXECUTE 'ALTER POLICY "conversation_members_member_read" ON public."conversation_members" USING (is_conversation_member(conversation_id))';
  EXECUTE 'ALTER POLICY "private_message_receipts_member_select" ON public."private_message_receipts" USING ((EXISTS ( SELECT 1
   FROM private_messages pm
  WHERE ((pm.id = private_message_receipts.private_message_id) AND is_conversation_member(pm.conversation_id, auth.uid())))))';
-- END FOUR-OBJECT DELTA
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

  SELECT e INTO x FROM jsonb_array_elements(v->'functions') e WHERE e->>'oid'='18243';
  IF x IS DISTINCT FROM convert_from(decode('7b226f6964223a223138323433222c226e616d65223a2269735f636f6e766572736174696f6e5f6d656d626572222c226f776e6572223a22706f737467726573222c2262696e617279223a6e756c6c2c22736368656d61223a227075626c6963222c22736f75726365223a225c6e202073656c6563742065786973747320285c6e2020202073656c65637420312066726f6d207075626c69632e636f6e766572736174696f6e5f6d656d6265727320636d5c6e20202020776865726520636d2e636f6e766572736174696f6e5f6964203d20705f636f6e766572736174696f6e5f69645c6e202020202020616e6420636d2e757365725f6964203d20617574682e75696428295c6e202020202020616e6420636d2e6c6566745f6174206973206e756c6c5c6e2020293b5c6e222c227261775f61636c223a5b223d582f706f737467726573222c22706f7374677265733d582f706f737467726573222c22616e6f6e3d582f706f737467726573222c2261757468656e746963617465643d582f706f737467726573222c22736572766963655f726f6c653d582f706f737467726573225d2c226c616e6775616765223a2273716c222c2270726f636f6e666967223a5b227365617263685f706174683d7075626c69632c2070675f74656d70225d2c22646566696e6974696f6e223a22435245415445204f52205245504c4143452046554e4354494f4e207075626c69632e69735f636f6e766572736174696f6e5f6d656d62657228705f636f6e766572736174696f6e5f69642075756964295c6e2052455455524e5320626f6f6c65616e5c6e204c414e47554147452073716c5c6e20535441424c4520534543555249545920444546494e45525c6e20534554207365617263685f7061746820544f20277075626c6963272c202770675f74656d70275c6e4153202466756e6374696f6e245c6e202073656c6563742065786973747320285c6e2020202073656c65637420312066726f6d207075626c69632e636f6e766572736174696f6e5f6d656d6265727320636d5c6e20202020776865726520636d2e636f6e766572736174696f6e5f6964203d20705f636f6e766572736174696f6e5f69645c6e202020202020616e6420636d2e757365725f6964203d20617574682e75696428295c6e202020202020616e6420636d2e6c6566745f6174206973206e756c6c5c6e2020293b5c6e2466756e6374696f6e245c6e222c22766f6c6174696c697479223a2273222c22636c69656e745f65786563757465223a5b7b22726f6c65223a22616e6f6e222c2265786563757465223a747275657d2c7b22726f6c65223a2261757468656e74696361746564222c2265786563757465223a747275657d2c7b22726f6c65223a22736572766963655f726f6c65222c2265786563757465223a747275657d5d2c2273656375726974795f646566696e6572223a747275652c226964656e746974795f617267756d656e7473223a22705f636f6e766572736174696f6e5f69642075756964227d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'One-UUID helper state mismatch'; END IF;

  SELECT e INTO x FROM jsonb_array_elements(v->'policies') e WHERE e->>'oid'='18250';
  IF x IS DISTINCT FROM convert_from(decode('7b226f6964223a223138323530222c226e616d65223a22636f6e766572736174696f6e735f6d656d6265725f72656164222c22636865636b223a6e756c6c2c22726f6c6573223a5b2261757468656e74696361746564225d2c227461626c65223a22636f6e766572736174696f6e73222c227573696e67223a2269735f636f6e766572736174696f6e5f6d656d62657228696429222c22736368656d61223a227075626c6963222c22636f6d6d616e64223a2272222c227065726d697373697665223a747275657d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'Policy mismatch: conversations_member_read'; END IF;

  SELECT e INTO x FROM jsonb_array_elements(v->'policies') e WHERE e->>'oid'='18253';
  IF x IS DISTINCT FROM convert_from(decode('7b226f6964223a223138323533222c226e616d65223a22636f6e766572736174696f6e5f6d656d626572735f6d656d6265725f72656164222c22636865636b223a6e756c6c2c22726f6c6573223a5b2261757468656e74696361746564225d2c227461626c65223a22636f6e766572736174696f6e5f6d656d62657273222c227573696e67223a2269735f636f6e766572736174696f6e5f6d656d62657228636f6e766572736174696f6e5f696429222c22736368656d61223a227075626c6963222c22636f6d6d616e64223a2272222c227065726d697373697665223a747275657d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'Policy mismatch: conversation_members_member_read'; END IF;

  SELECT e INTO x FROM jsonb_array_elements(v->'policies') e WHERE e->>'oid'='25809';
  IF x IS DISTINCT FROM convert_from(decode('7b226f6964223a223235383039222c226e616d65223a22707269766174655f6d6573736167655f72656365697074735f6d656d6265725f73656c656374222c22636865636b223a6e756c6c2c22726f6c6573223a5b2261757468656e74696361746564225d2c227461626c65223a22707269766174655f6d6573736167655f7265636569707473222c227573696e67223a222845584953545320282053454c45435420315c6e20202046524f4d20707269766174655f6d6573736167657320706d5c6e20205748455245202828706d2e6964203d20707269766174655f6d6573736167655f72656365697074732e707269766174655f6d6573736167655f69642920414e442069735f636f6e766572736174696f6e5f6d656d62657228706d2e636f6e766572736174696f6e5f69642c20617574682e756964282929292929222c22736368656d61223a227075626c6963222c22636f6d6d616e64223a2272222c227065726d697373697665223a747275657d','hex'),'UTF8')::jsonb THEN RAISE EXCEPTION 'Policy mismatch: private_message_receipts_member_select'; END IF;

  v := jsonb_set(v,'{functions}',(SELECT jsonb_agg(CASE WHEN e->>'oid'='18243' THEN e-ARRAY['definition','source','proconfig'] ELSE e END ORDER BY ord) FROM jsonb_array_elements(v->'functions') WITH ORDINALITY a(e,ord)));
  v := jsonb_set(v,'{policies}',(SELECT jsonb_agg(CASE WHEN e->>'schema'='public' AND ((e->>'table'='conversations' AND e->>'name'='conversations_member_read') OR (e->>'table'='conversation_members' AND e->>'name'='conversation_members_member_read') OR (e->>'table'='private_message_receipts' AND e->>'name'='private_message_receipts_member_select')) THEN e-'using' ELSE e END ORDER BY ord) FROM jsonb_array_elements(v->'policies') WITH ORDINALITY a(e,ord)));
 IF encode(sha256(convert_to(v::text,'UTF8')),'hex') <> '731dd62681d338ab63e7ed33f4bbbfa0a854556498438665b661c34a4326e0c2' THEN RAISE EXCEPTION 'R2_2 unrelated poststate drift'; END IF;
END
$r2_2_candidate$;
SELECT jsonb_build_object('packet','R2_2','phase','poststate_assertions_passed_precommit','server_time',clock_timestamp(),'transaction_id',txid_current()::text);
COMMIT;
