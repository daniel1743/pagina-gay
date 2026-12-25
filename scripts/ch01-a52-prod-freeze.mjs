#!/usr/bin/env node
/**
 * CH-01 A5.2 — WRITE-FREEZE REAL POR ACL (sin desplegar, sin rediseñar app).
 *
 *   --snapshot   captura ACL exacta (tablas + funciones) -> a52_freeze_snapshot.json
 *   --generate   genera a52_freeze.sql y a52_restore.sql desde el snapshot
 *   --activate   aplica el freeze y verifica denegación real (INSERT en txn + rollback)
 *   --verify     comprueba estado congelado (has_table_privilege / has_function_privilege)
 *   --restore    restaura ACL exacta y verifica 0 diferencias contra el snapshot
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SNAPSHOT = 'a52_freeze_snapshot.json';
const FREEZE_SQL = 'a52_freeze.sql';
const RESTORE_SQL = 'a52_restore.sql';
const MUTATING_FUNCTIONS = [
  'public.record_opin_profile_click(uuid)',
  'public.record_opin_view(uuid)',
];
const API_ROLES = ['anon', 'authenticated', 'service_role'];
const PROFILE_GUARD_TRIGGER = 'a52_freeze_block_profile_insert';
const PROFILE_GUARD_FUNCTION = 'public.a52_freeze_block_profile_insert';
const LOCAL_TEST = process.argv.includes('--local-test');

const args = process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2));
const has = (flag) => args.includes(flag);
const log = (...a) => console.log(new Date().toISOString(), ...a);

const url = process.env.PROD_DB_URL
  ? process.env.PROD_DB_URL.trim()
  : (() => {
      const file = path.join(os.tmpdir(), 'a52_prod_db_url.txt');
      return fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : null;
    })();
if (!url) {
  console.error('BLOCKED_CREDENTIAL_NOT_VISIBLE');
  process.exit(3);
}
if (!LOCAL_TEST && !/uvggszuvxdrdbaaedqyr/.test(url)) {
  console.error('ABORT_PROJECT_IDENTITY');
  process.exit(4);
}

const psql = (dbArgs, opts = {}) =>
  spawnSync('psql', [url, '-X', '-q', ...dbArgs], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, ...opts });
const sql = (text, opts = {}) => psql(['-v', 'ON_ERROR_STOP=1', '-c', text], opts);
const json = (query) => {
  const res = psql(['-t', '-A', '-c', query]);
  if (res.status !== 0) throw new Error(res.stderr || res.stdout);
  return JSON.parse(res.stdout);
};

const capture = () => {
  const tables = json(`select coalesce(json_agg(json_build_object(
      'name', c.relname, 'grantee', case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
      'privilege', a.privilege_type, 'grantable', a.is_grantable)), '[]'::json)
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) a
    where n.nspname = 'public' and c.relkind in ('r','p');`);
  const functions = json(`select coalesce(json_agg(json_build_object(
      'name', p.proname, 'args', pg_get_function_identity_arguments(p.oid),
      'grantee', case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
      'privilege', a.privilege_type, 'grantable', a.is_grantable)), '[]'::json)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
    where n.nspname = 'public' and p.prokind = 'f';`);
  const schemaAcl = json(`select coalesce(json_agg(json_build_object(
      'grantee', case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
      'privilege', a.privilege_type, 'grantable', a.is_grantable)), '[]'::json)
    from pg_namespace n
    cross join lateral aclexplode(coalesce(n.nspacl, acldefault('n', n.nspowner))) a
    where n.nspname = 'public';`);
  const order = (a, b) =>
    `${a.name}|${a.args || ''}|${a.grantee}|${a.privilege}`.localeCompare(`${b.name}|${b.args || ''}|${b.grantee}|${b.privilege}`);
  tables.sort(order);
  functions.sort(order);
  return { capturedAt: new Date().toISOString(), projectRef: 'uvggszuvxdrdbaaedqyr', tables, functions, schemaAcl };
};


const restoreStatements = (snap) => {
  const byTable = new Map();
  for (const g of snap.tables) {
    if (g.grantee === 'postgres') continue;
    const key = `${g.name}|${g.grantee}|${g.grantable}`;
    if (!byTable.has(key)) {
      byTable.set(key, { name: g.name, grantee: g.grantee, grantable: g.grantable, privs: new Set() });
    }
    byTable.get(key).privs.add(g.privilege);
  }
  const stmts = [];
  for (const g of snap.schemaAcl || []) {
    if (g.grantee === 'postgres') continue;
    const target = g.grantee === 'PUBLIC' ? 'PUBLIC' : `"${g.grantee}"`;
    stmts.push(
      `grant ${g.privilege.toLowerCase()} on schema public to ${target}${g.grantable ? ' with grant option' : ''};`,
    );
  }
  for (const { name, grantee, grantable, privs } of byTable.values()) {
    const target = grantee === 'PUBLIC' ? 'PUBLIC' : `"${grantee}"`;
    stmts.push(
      `grant ${[...privs].join(', ').toLowerCase()} on table public."${name}" to ${target}${grantable ? ' with grant option' : ''};`,
    );
  }
  for (const g of snap.functions) {
    if (g.grantee === 'postgres') continue;
    const target = g.grantee === 'PUBLIC' ? 'PUBLIC' : `"${g.grantee}"`;
    stmts.push(
      `grant ${g.privilege.toLowerCase()} on function public."${g.name}"(${g.args}) to ${target}${g.grantable ? ' with grant option' : ''};`,
    );
  }
  return stmts;
};

if (has('snapshot') || has('generate')) {
  const snap = capture();
  fs.writeFileSync(SNAPSHOT, `${JSON.stringify(snap, null, 2)}\n`, 'utf8');
  const revokes = [
    'begin;',
    `revoke insert, update, delete, truncate on all tables in schema public from ${API_ROLES.join(', ')};`,
    `revoke usage on schema public from public, ${API_ROLES.join(', ')};`,
    ...MUTATING_FUNCTIONS.map((f) => `revoke execute on function ${f} from public, ${API_ROLES.join(', ')};`),
    `create or replace function ${PROFILE_GUARD_FUNCTION}() returns trigger language plpgsql as $a52$ begin raise exception 'A52_FREEZE_SIGNUP_BLOCKED'; end $a52$;`,
    `drop trigger if exists ${PROFILE_GUARD_TRIGGER} on public.profiles;`,
    `create trigger ${PROFILE_GUARD_TRIGGER} before insert on public.profiles for each row execute function ${PROFILE_GUARD_FUNCTION}();`,
    'commit;',
  ];
  const restore = [
    'begin;',
    `drop trigger if exists ${PROFILE_GUARD_TRIGGER} on public.profiles;`,
    `drop function if exists ${PROFILE_GUARD_FUNCTION}();`,
    ...restoreStatements(snap),
    'commit;',
  ];
  fs.writeFileSync(FREEZE_SQL, `${revokes.join('\n')}\n`, 'utf8');
  fs.writeFileSync(RESTORE_SQL, `${restore.join('\n')}\n`, 'utf8');
  log('SNAPSHOT', JSON.stringify({
    tables: new Set(snap.tables.map((g) => g.name)).size,
    tableGrants: snap.tables.length,
    functions: new Set(snap.functions.map((g) => `${g.name}(${g.args})`)).size,
    restoreStatements: restoreStatements(snap).length,
  }));
  process.exit(0);
}

if (has('check')) {
  const snap = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
  const now = capture();
  const identical =
    JSON.stringify(snap.tables) === JSON.stringify(now.tables) &&
    JSON.stringify(snap.functions) === JSON.stringify(now.functions) &&
    JSON.stringify(snap.schemaAcl) === JSON.stringify(now.schemaAcl);
  log('ACL CHECK', JSON.stringify({
    identical,
    tables: now.tables.length,
    functions: now.functions.length,
    schemaAcl: now.schemaAcl.length,
    expectedTables: snap.tables.length,
    expectedFunctions: snap.functions.length,
  }));
  process.exit(identical ? 0 : 8);
}

if (has('activate')) {
  const res = sql(fs.readFileSync(FREEZE_SQL, 'utf8'));
  if (res.status !== 0) {
    console.error('FREEZE_FAILED', res.stderr);
    process.exit(5);
  }
  const state = json(`select json_build_object(
    'writes_denied', (select bool_and(not has_table_privilege(r, 'public.messages', 'INSERT')
                                   and not has_table_privilege(r, 'public.messages', 'UPDATE')
                                   and not has_table_privilege(r, 'public.messages', 'DELETE'))
                      from unnest(array['anon','authenticated','service_role']) r),
    'profile_writes_denied', (select bool_and(not has_table_privilege(r, 'public.profiles', 'INSERT')
                                           and not has_table_privilege(r, 'public.profiles', 'UPDATE'))
                      from unnest(array['anon','authenticated','service_role']) r),
    'profile_guard', exists (select 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid
                             join pg_namespace n on n.oid=c.relnamespace
                             where n.nspname='public' and c.relname='profiles' and t.tgname='${PROFILE_GUARD_TRIGGER}'),
    'schema_usage_denied', (select bool_and(not has_schema_privilege(r,'public','USAGE'))
                      from unnest(array['anon','authenticated','service_role']) r),
    'reads_allowed', has_table_privilege('authenticated','public.messages','SELECT'),
    'rpc_denied', not has_function_privilege('authenticated','public.record_opin_view(uuid)','EXECUTE'));`);
  const probe = psql(['-c', `begin; set local role authenticated;
    insert into public.messages (room_id, author_id, client_id) values ('a52-freeze-probe', null, 'probe');
    rollback;`]);
  const enforced = /permission denied/i.test(`${probe.stderr}${probe.stdout}`);
  const profileProbe = psql(['-c', `begin;
    insert into public.profiles (id, username) values (gen_random_uuid(), 'a52_freeze_probe');
    rollback;`]);
  const profileBlocked = /A52_FREEZE_SIGNUP_BLOCKED/.test(`${profileProbe.stderr}${profileProbe.stdout}`);
  const ok =
    state.writes_denied && state.profile_writes_denied && state.profile_guard &&
    state.schema_usage_denied && state.rpc_denied && enforced && profileBlocked;
  log('FREEZE STATE', JSON.stringify({ ...state, enforced, profileBlocked }));
  fs.writeFileSync(
    'a52_freeze_state.json',
    `${JSON.stringify({ activatedAt: new Date().toISOString(), state, enforced, profileBlocked }, null, 2)}\n`,
  );
  process.exit(ok ? 0 : 6);
}

if (has('verify')) {
  const state = json(`select json_build_object(
    'writes_denied', (select bool_and(not has_table_privilege(r,'public.messages','INSERT')
                                   and not has_table_privilege(r,'public.messages','UPDATE')
                                   and not has_table_privilege(r,'public.messages','DELETE')
                                   and not has_table_privilege(r,'public.messages','TRUNCATE'))
                      from unnest(array['anon','authenticated','service_role']) r),
    'profile_writes_denied', (select bool_and(not has_table_privilege(r,'public.profiles','INSERT')
                                           and not has_table_privilege(r,'public.profiles','UPDATE'))
                      from unnest(array['anon','authenticated','service_role']) r),
    'profile_guard', exists (select 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid
                             join pg_namespace n on n.oid=c.relnamespace
                             where n.nspname='public' and c.relname='profiles' and t.tgname='${PROFILE_GUARD_TRIGGER}'),
    'schema_usage_denied', (select bool_and(not has_schema_privilege(r,'public','USAGE'))
                      from unnest(array['anon','authenticated','service_role']) r),
    'reads_allowed', has_table_privilege('authenticated','public.messages','SELECT'),
    'rpc_denied', not has_function_privilege('authenticated','public.record_opin_view(uuid)','EXECUTE'));`);
  log('VERIFY', JSON.stringify(state));
  process.exit(
    state.writes_denied && state.profile_writes_denied && state.profile_guard &&
      state.schema_usage_denied && state.rpc_denied ? 0 : 6,
  );
}

if (has('restore')) {
  const snap = JSON.parse(fs.readFileSync(SNAPSHOT, 'utf8'));
  const res = sql(fs.readFileSync(RESTORE_SQL, 'utf8'));
  if (res.status !== 0) {
    console.error('RESTORE_FAILED', res.stderr);
    process.exit(5);
  }
  const after = capture();
  const aclIdentical =
    JSON.stringify(snap.tables) === JSON.stringify(after.tables) &&
    JSON.stringify(snap.functions) === JSON.stringify(after.functions) &&
    JSON.stringify(snap.schemaAcl) === JSON.stringify(after.schemaAcl);
  const guardGone = json(`select json_build_object(
    'trigger', not exists (select 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid
                           join pg_namespace n on n.oid=c.relnamespace
                           where n.nspname='public' and c.relname='profiles' and t.tgname='${PROFILE_GUARD_TRIGGER}'),
    'function', to_regprocedure('${PROFILE_GUARD_FUNCTION}()') is null,
    'schema_usage', has_schema_privilege('authenticated','public','USAGE'),
    'messages_insert', has_table_privilege('authenticated','public.messages','INSERT'),
    'profiles_insert', has_table_privilege('authenticated','public.profiles','INSERT'));`);
  const ownerProbe = psql(['-c', `begin;
    insert into public.profiles (id, username) values (gen_random_uuid(), 'a52_restore_probe');
    rollback;`]);
  const writesRestored = ownerProbe.status === 0;
  const ok = aclIdentical && guardGone.trigger && guardGone.function && guardGone.schema_usage &&
    guardGone.messages_insert && guardGone.profiles_insert && writesRestored;
  log('RESTORE', JSON.stringify({ aclIdentical, guardGone, writesRestored }));
  fs.writeFileSync(
    'a52_restore_state.json',
    `${JSON.stringify({ restoredAt: new Date().toISOString(), aclIdentical, guardGone, writesRestored }, null, 2)}\n`,
  );
  process.exit(ok ? 0 : 7);
}

console.log('Uso: --snapshot | --generate | --activate | --verify | --restore');
process.exit(4);
