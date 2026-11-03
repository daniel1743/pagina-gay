begin read only;
do $guard$
begin
  if current_setting('transaction_read_only') <> 'on' then
    raise exception 'ABORT: transaction is not read only';
  end if;
end
$guard$;

\pset format unaligned
\pset tuples_only on
\pset pager off

with target as (
  select c.oid, c.relowner, c.relrowsecurity, c.relforcerowsecurity,
         c.relreplident, c.relacl, n.nspname, c.relname
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relname = 'notifications'
),
cols as (
  select jsonb_agg(jsonb_build_object(
           'num', a.attnum,
           'name', a.attname,
           'type', pg_catalog.format_type(a.atttypid, a.atttypmod),
           'not_null', a.attnotnull,
           'generated', a.attgenerated,
           'identity', a.attidentity,
           'attacl', a.attacl::text[],
           'default', pg_catalog.pg_get_expr(d.adbin, d.adrelid)
         ) order by a.attnum) as j
  from pg_catalog.pg_attribute a
  left join pg_catalog.pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
  where a.attrelid = (select oid from target) and a.attnum > 0 and not a.attisdropped
),
cons as (
  select jsonb_agg(jsonb_build_object(
           'name', c.conname,
           'type', c.contype,
           'definition', pg_catalog.pg_get_constraintdef(c.oid),
           'validated', c.convalidated,
           'referenced', case when c.confrelid <> 0 then c.confrelid::regclass::text else null end
         ) order by c.conname) as j
  from pg_catalog.pg_constraint c where c.conrelid = (select oid from target)
),
idx as (
  select jsonb_agg(jsonb_build_object(
           'name', i.indexrelid::regclass::text,
           'definition', pg_catalog.pg_get_indexdef(i.indexrelid)
         ) order by i.indexrelid) as j
  from pg_catalog.pg_index i where i.indrelid = (select oid from target)
),
trg as (
  select jsonb_agg(jsonb_build_object(
           'name', g.tgname,
           'enabled', g.tgenabled,
           'internal', g.tgisinternal,
           'definition', pg_catalog.pg_get_triggerdef(g.oid)
         ) order by g.tgname) as j
  from pg_catalog.pg_trigger g where g.tgrelid = (select oid from target)
),
pol as (
  select jsonb_agg(jsonb_build_object(
           'oid', p.oid::text,
           'name', p.polname,
           'command', p.polcmd,
           'permissive', p.polpermissive,
           'roles', (select jsonb_agg(case when z = 0 then 'PUBLIC' else pg_catalog.pg_get_userbyid(z) end order by z) from unnest(p.polroles) z),
           'using', pg_catalog.pg_get_expr(p.polqual, p.polrelid),
           'check', pg_catalog.pg_get_expr(p.polwithcheck, p.polrelid)
         ) order by p.polname) as j
  from pg_catalog.pg_policy p where p.polrelid = (select oid from target)
),
fns as (
  select jsonb_agg(jsonb_build_object(
           'name', p.proname,
           'args', pg_catalog.pg_get_function_identity_arguments(p.oid),
           'language', l.lanname,
           'owner', pg_catalog.pg_get_userbyid(p.proowner),
           'security_definer', p.prosecdef,
           'volatility', p.provolatile,
           'config', p.proconfig,
           'acl', p.proacl::text[],
           'definition_sha256', encode(sha256(convert_to(pg_catalog.pg_get_functiondef(p.oid), 'UTF8')), 'hex')
         ) order by p.proname, pg_catalog.pg_get_function_identity_arguments(p.oid)) as j
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  join pg_catalog.pg_language l on l.oid = p.prolang
  where n.nspname = 'public'
    and p.proname in ('send_private_request','respond_private_request','send_private_message',
                      'is_conversation_member','get_or_create_direct_conversation',
                      'mark_private_message_receipts','mark_private_conversation_read','create_system_notification')
),
invariant as (
  select jsonb_build_object(
    'table', (select jsonb_build_object(
                'oid', t.oid::text, 'owner', pg_catalog.pg_get_userbyid(t.relowner),
                'rls', t.relrowsecurity, 'force_rls', t.relforcerowsecurity,
                'replica_identity', t.relreplident) from target t),
    'columns', (select j from cols),
    'constraints', (select j from cons),
    'indexes', (select j from idx),
    'triggers', (select j from trg),
    'other_policies', (select jsonb_agg(e order by e->>'name') from jsonb_array_elements((select j from pol)) e
                       where e->>'name' <> 'Anyone can create notifications'),
    'functions', (select j from fns),
    'create_system_notification_absent', not exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where p.proname='create_system_notification'),
    'publication', (select jsonb_agg(jsonb_build_object(
                       'pubname', pt.pubname, 'schemaname', pt.schemaname, 'tablename', pt.tablename,
                       'rowfilter', pt.rowfilter, 'columns', pt.attnames))
                    from pg_catalog.pg_publication_tables pt
                    where pt.schemaname='public' and pt.tablename='notifications'),
    'publication_flags', (select jsonb_agg(jsonb_build_object(
                       'pubname', pb.pubname, 'puballtables', pb.puballtables, 'pubinsert', pb.pubinsert,
                       'pubupdate', pb.pubupdate, 'pubdelete', pb.pubdelete, 'pubtruncate', pb.pubtruncate,
                       'owner', pg_catalog.pg_get_userbyid(pb.pubowner)) order by pb.pubname)
                    from pg_catalog.pg_publication pb),
    'roles', (select jsonb_agg(jsonb_build_object(
                       'name', r.rolname, 'superuser', r.rolsuper, 'bypassrls', r.rolbypassrls,
                       'inherit', r.rolinherit, 'login', r.rolcanlogin) order by r.rolname)
              from pg_catalog.pg_roles r where r.rolname in ('postgres','anon','authenticated','service_role'))
  ) as j
),
inv as (select j, encode(sha256(convert_to(j::text, 'UTF8')), 'hex') as sha from invariant)
select jsonb_pretty(jsonb_build_object(
  'schema_version', 'r2-1-prestate-1',
  'captured_at_utc', to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'header', jsonb_build_object(
    'current_user', current_user,
    'session_user', session_user,
    'database', current_database(),
    'database_oid', (select oid::text from pg_catalog.pg_database where datname = current_database()),
    'server_version', current_setting('server_version'),
    'server_version_num', current_setting('server_version_num'),
    'server_addr', pg_catalog.inet_server_addr()::text,
    'server_port', pg_catalog.inet_server_port(),
    'cluster_name', current_setting('cluster_name', true),
    'isolation', current_setting('transaction_isolation'),
    'transaction_read_only', current_setting('transaction_read_only')
  ),
  'destination', jsonb_build_object(
    'database', current_database(),
    'database_oid', (select oid::text from pg_catalog.pg_database where datname = current_database()),
    'server_addr', pg_catalog.inet_server_addr()::text,
    'server_port', pg_catalog.inet_server_port(),
    'server_version_num', current_setting('server_version_num'),
    'cluster_name', current_setting('cluster_name', true),
    'target_oid', (select oid::text from target)
  ),
  'target', jsonb_build_object(
    'schema', (select nspname from target), 'name', (select relname from target),
    'oid', (select oid::text from target), 'owner', (select pg_catalog.pg_get_userbyid(relowner) from target),
    'rls', (select relrowsecurity from target), 'force_rls', (select relforcerowsecurity from target),
    'relacl', (select relacl::text[] from target)
  ),
  'columns', (select j from cols),
  'constraints', (select j from cons),
  'indexes', (select j from idx),
  'triggers', (select j from trg),
  'policies', (select j from pol),
  'functions', (select j from fns),
  'effective_relation_privileges', (
    select jsonb_agg(jsonb_build_object('role', r.rolname,
      'SELECT', has_table_privilege(r.oid, (select oid from target), 'SELECT'),
      'INSERT', has_table_privilege(r.oid, (select oid from target), 'INSERT'),
      'UPDATE', has_table_privilege(r.oid, (select oid from target), 'UPDATE'),
      'DELETE', has_table_privilege(r.oid, (select oid from target), 'DELETE'),
      'TRUNCATE', has_table_privilege(r.oid, (select oid from target), 'TRUNCATE'),
      'REFERENCES', has_table_privilege(r.oid, (select oid from target), 'REFERENCES'),
      'TRIGGER', has_table_privilege(r.oid, (select oid from target), 'TRIGGER'),
      'MAINTAIN', has_table_privilege(r.oid, (select oid from target), 'MAINTAIN'))
      order by r.rolname)
    from pg_catalog.pg_roles r where r.rolname in ('postgres','anon','authenticated','service_role')
  ),
  'effective_column_privileges', (
    select jsonb_agg(jsonb_build_object('role', r.rolname, 'column', a.attname,
      'SELECT', has_column_privilege(r.oid, (select oid from target), a.attnum, 'SELECT'),
      'INSERT', has_column_privilege(r.oid, (select oid from target), a.attnum, 'INSERT'),
      'UPDATE', has_column_privilege(r.oid, (select oid from target), a.attnum, 'UPDATE'),
      'REFERENCES', has_column_privilege(r.oid, (select oid from target), a.attnum, 'REFERENCES'))
      order by r.rolname, a.attnum)
    from pg_catalog.pg_attribute a cross join pg_catalog.pg_roles r
    where a.attrelid = (select oid from target) and a.attnum > 0 and not a.attisdropped
      and r.rolname in ('anon','authenticated','service_role')
  ),
  'public_insert_aclexplode', (
    select coalesce(jsonb_agg(jsonb_build_object('grantee', a.grantee, 'grantor', pg_catalog.pg_get_userbyid(a.grantor),
      'privilege', a.privilege_type, 'grantable', a.is_grantable)), '[]'::jsonb)
    from pg_catalog.pg_class c cross join lateral pg_catalog.aclexplode(coalesce(c.relacl, pg_catalog.acldefault('r', c.relowner))) a
    where c.oid = (select oid from target) and a.grantee = 0 and a.privilege_type = 'INSERT'
  ),
  'public_column_insert_aclexplode', (
    select coalesce(jsonb_agg(jsonb_build_object('column', c.attname, 'grantee', a.grantee, 'privilege', a.privilege_type, 'grantable', a.is_grantable)), '[]'::jsonb)
    from pg_catalog.pg_attribute c cross join lateral pg_catalog.aclexplode(c.attacl) a
    where c.attrelid = (select oid from target) and c.attnum > 0 and not c.attisdropped and a.grantee = 0 and a.privilege_type = 'INSERT'
  ),
  'notifications_row_count', (select count(*) from public.notifications),
  'invariant', (select j from inv),
  'invariant_sha256', (select sha from inv)
)) as prestate;
