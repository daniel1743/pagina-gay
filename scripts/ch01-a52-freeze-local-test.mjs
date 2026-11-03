/**
 * Prueba LOCAL (PostgreSQL descartable) del freeze B4:
 *  - ACL: escrituras API denegadas, lecturas permitidas
 *  - G1: el guard temporal bloquea el INSERT en profiles incluso por SECURITY DEFINER
 *  - signup aborta completo (sin auth.user huérfano)
 *  - restore: ACL idéntica + guard eliminado + signup vuelve a funcionar
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { admin, log, must, port, psql, setupCluster, sql, stopCluster } from './ch01-a52-step2-rehearsal.mjs';

const DB = 'a52freeze';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'a52freeze-'));
const script = path.resolve('scripts/ch01-a52-prod-freeze.mjs');
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok, detail });
  log(ok ? 'PASS' : 'FAIL', name, detail ? JSON.stringify(detail).slice(0, 300) : '');
};

await setupCluster();
try {
  must(sql('postgres', `create database ${DB}`), 'createdb');
  must(
    sql(
      DB,
      `create role anon nologin;
       create role authenticated nologin;
       create role service_role nologin bypassrls;
       create schema auth;
       create table auth.users (
         id uuid primary key default gen_random_uuid(),
         raw_user_meta_data jsonb default '{}'::jsonb,
         is_anonymous boolean default false,
         email text
       );
       create table public.profiles (
         id uuid primary key,
         username text not null,
         display_name text,
         avatar_url text,
         profile_role text,
         comuna text,
         is_guest boolean default false,
         created_at timestamptz default now(),
         updated_at timestamptz default now()
       );
       create table public.messages (
         id uuid primary key default gen_random_uuid(),
         room_id text,
         author_id uuid,
         client_id text,
         created_at timestamptz default now()
       );
       create function public.handle_new_user_profile() returns trigger
         language plpgsql security definer set search_path=public as $$
       begin
         insert into public.profiles (id, username)
         values (new.id, coalesce(new.raw_user_meta_data->>'username', 'user_' || left(new.id::text, 8)))
         on conflict (id) do nothing;
         return new;
       end $$;
       create trigger on_auth_user_created_profile after insert on auth.users
         for each row execute function public.handle_new_user_profile();
       create function public.record_opin_view(p_post_id uuid) returns void
         language sql security definer as 'select 1';
       create function public.record_opin_profile_click(p_post_id uuid) returns void
         language sql security definer as 'select 1';
       create function public.send_private_message() returns void
         language sql security definer as 'select 1';
       grant execute on function public.send_private_message() to authenticated;
       grant select, insert, update, delete, truncate, references, trigger, maintain
         on all tables in schema public to anon, authenticated, service_role;`,
    ),
    'local schema',
  );

  const url = `postgresql://postgres@127.0.0.1:${port}/${DB}`;
  const run = (arg) =>
    spawnSync(process.execPath, [script, arg, '--local-test'], {
      cwd: work,
      env: { ...process.env, PROD_DB_URL: url },
      encoding: 'utf8',
    });

  const snap = run('--snapshot');
  check('snapshot', snap.status === 0, { status: snap.status, err: (snap.stderr || '').slice(0, 200) });

  const activate = run('--activate');
  const statePath = path.join(work, 'a52_freeze_state.json');
  if (!fs.existsSync(statePath)) {
    check('freeze-activate', false, {
      status: activate.status,
      stderr: (activate.stderr || '').slice(-1200),
      stdout: (activate.stdout || '').slice(-600),
    });
    throw new Error('FREEZE_ACTIVATE_FAILED');
  }
  const freezeState = JSON.parse(fs.readFileSync(statePath, 'utf8'));
  check('freeze-activate', activate.status === 0, freezeState);

  const signupBlocked = psql(DB, ['-c', `insert into auth.users (raw_user_meta_data) values ('{"username":"eve"}');`]);
  check(
    'signup-blocked',
    signupBlocked.status !== 0 && /A52_FREEZE_SIGNUP_BLOCKED/.test(`${signupBlocked.stderr}${signupBlocked.stdout}`),
    { status: signupBlocked.status, err: (signupBlocked.stderr || '').slice(0, 200) },
  );
  const countsFrozen = must(
    psql(DB, ['-t', '-A', '-c', `select (select count(*) from auth.users)||'/'||(select count(*) from public.profiles);`]),
    'counts frozen',
  ).stdout.trim();
  check('no-orphan-rows', countsFrozen === '0/0', countsFrozen);

  const apiWrite = psql(DB, ['-c', `set role authenticated; insert into public.messages (room_id) values ('r');`]);
  check(
    'api-write-denied',
    apiWrite.status !== 0 && /permission denied/i.test(`${apiWrite.stderr}${apiWrite.stdout}`),
    { status: apiWrite.status },
  );
  const readProbe = psql(DB, ['-c', `set role authenticated; select count(*) from public.messages;`]);
  check('api-reads-blocked', readProbe.status !== 0 && /permission denied for schema public/i.test(`${readProbe.stderr}${readProbe.stdout}`), {
    status: readProbe.status,
  });
  const rpcProbe = psql(DB, ['-c', `set role authenticated; select public.send_private_message();`]);
  check('new-secdef-rpc-blocked', rpcProbe.status !== 0 && /permission denied for schema public/i.test(`${rpcProbe.stderr}${rpcProbe.stdout}`), {
    status: rpcProbe.status,
  });

  const restore = run('--restore');
  const restoreState = JSON.parse(fs.readFileSync(path.join(work, 'a52_restore_state.json'), 'utf8'));
  check('freeze-restore', restore.status === 0, restoreState);

  const signupOk = psql(DB, ['-c', `insert into auth.users (raw_user_meta_data) values ('{"username":"eve"}');`]);
  const countsRestored = must(
    psql(DB, ['-t', '-A', '-c', `select (select count(*) from auth.users)||'/'||(select count(*) from public.profiles);`]),
    'counts restored',
  ).stdout.trim();
  check('signup-after-restore', signupOk.status === 0 && countsRestored === '1/1', {
    status: signupOk.status, countsRestored,
  });
  const readAfter = psql(DB, ['-c', `set role authenticated; select count(*) from public.messages;`]);
  const rpcAfter = psql(DB, ['-c', `set role authenticated; select public.send_private_message();`]);
  check('post-restore-read-and-rpc', readAfter.status === 0 && rpcAfter.status === 0, {
    read: readAfter.status, rpc: rpcAfter.status, err: (rpcAfter.stderr || '').slice(0, 200),
  });

  const passed = results.filter((r) => r.ok).length;
  log('LOCAL FREEZE TEST', JSON.stringify({ total: results.length, passed }));
  fs.writeFileSync('CH01_A52_B4_FREEZE_LOCAL_TEST.json', `${JSON.stringify({ total: results.length, passed, results }, null, 2)}\n`);
  process.exitCode = passed === results.length ? 0 : 1;
} finally {
  stopCluster();
}
