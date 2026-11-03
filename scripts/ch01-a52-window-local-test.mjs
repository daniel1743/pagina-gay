/**
 * Prueba LOCAL del runner de ventana (B4-G2):
 *  - fallo de migración  -> restore en finally + marker eliminado
 *  - éxito               -> WINDOW_OK + restore verificado
 *  - marker stale        -> restore automático al arrancar
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { log, must, port, psql, setupCluster, sql, stopCluster } from './ch01-a52-step2-rehearsal.mjs';

const DB = 'a52window';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'a52window-'));
const windowScript = path.resolve('scripts/ch01-a52-prod-window.mjs');
const freezeScript = path.resolve('scripts/ch01-a52-prod-freeze.mjs');
const failing = path.join(work, 'migration-fail.sql');
const trivial = path.join(work, 'migration-ok.sql');
fs.writeFileSync(failing, "do $$ begin raise exception 'A52_FAKE_MIGRATION_FAIL'; end $$;\n");
fs.writeFileSync(trivial, 'select 1;\n');

const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok, detail });
  log(ok ? 'PASS' : 'FAIL', name, detail ? JSON.stringify(detail).slice(0, 300) : '');
};

await setupCluster();
try {
  must(sql('postgres', `create database ${DB}`), 'createdb');
  must(sql(DB, `create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(),
      raw_user_meta_data jsonb default '{}'::jsonb, is_anonymous boolean default false, email text);
    create table public.profiles (id uuid primary key, username text not null,
      display_name text, created_at timestamptz default now(), updated_at timestamptz default now());
    create table public.messages (id uuid primary key default gen_random_uuid(),
      room_id text, author_id uuid, client_id text, created_at timestamptz default now());
    create function public.handle_new_user_profile() returns trigger language plpgsql
      security definer set search_path=public as $$
    begin
      insert into public.profiles (id, username) values (new.id, 'u_' || left(new.id::text, 8))
      on conflict (id) do nothing;
      return new;
    end $$;
    create trigger on_auth_user_created_profile after insert on auth.users
      for each row execute function public.handle_new_user_profile();
    create function public.record_opin_view(p_post_id uuid) returns void language sql security definer as 'select 1';
    create function public.record_opin_profile_click(p_post_id uuid) returns void language sql security definer as 'select 1';
    grant select, insert, update, delete, truncate, references, trigger, maintain
      on all tables in schema public to anon, authenticated, service_role;`), 'local schema');

  const url = `postgresql://postgres@127.0.0.1:${port}/${DB}`;
  const runWindow = (migration) =>
    spawnSync(process.execPath, [windowScript, '--local-test', `--migration=${migration}`, '--max-freeze-min=1'], {
      cwd: work,
      env: { ...process.env, PROD_DB_URL: url },
      encoding: 'utf8',
      timeout: 180000,
    });
  const readJson = (name) => JSON.parse(fs.readFileSync(path.join(work, name), 'utf8'));
  const counts = () => must(psql(DB, ['-t', '-A', '-c', `select (select count(*) from auth.users)||'/'||(select count(*) from public.profiles);`]), 'counts').stdout.trim();

  // 1) fallo de migración → finally restore
  const failRun = runWindow(failing);
  if (!fs.existsSync(path.join(work, 'CH01_A5_2_STEP2_WINDOW_REPORT.json'))) {
    log('WINDOW STDOUT', (failRun.stdout || '').slice(-2000));
    log('WINDOW STDERR', (failRun.stderr || '').slice(-2000));
    throw new Error('WINDOW_DID_NOT_WRITE_REPORT');
  }
  const failReport = readJson('CH01_A5_2_STEP2_WINDOW_REPORT.json');
  if (!fs.existsSync(path.join(work, 'a52_restore_state.json'))) {
    log('WINDOW STDOUT', (failRun.stdout || '').slice(-2500));
    throw new Error('RESTORE_DID_NOT_RUN');
  }
  const failRestore = readJson('a52_restore_state.json');
  check('fail-run-exit', failRun.status === 6, { status: failRun.status, stderr: (failRun.stderr || '').slice(-300) });
  check('fail-status', failReport.status === 'CH01_A52_WINDOW_A_FAILED' && failReport.freezeRestored === true, failReport);
  check('fail-restore-acl', failRestore.aclIdentical === true && failRestore.writesRestored === true, failRestore);
  check('fail-marker-removed', !fs.existsSync(path.join(work, 'a52_freeze_active.marker')));
  const signupAfterFail = psql(DB, ['-c', `insert into auth.users (raw_user_meta_data) values ('{"username":"eve"}');`]);
  check('fail-signup-restored', signupAfterFail.status === 0 && counts() === '1/1', { status: signupAfterFail.status, counts: counts() });

  // 2) éxito con migración trivial
  const okRun = runWindow(trivial);
  const okReport = readJson('CH01_A5_2_STEP2_WINDOW_REPORT.json');
  const okRestore = readJson('a52_restore_state.json');
  check('ok-run-exit', okRun.status === 0, { status: okRun.status, stderr: (okRun.stderr || '').slice(-300) });
  check('ok-status', okReport.status === 'CH01_A52_WINDOW_A_PASS' && okReport.freezeRestored === true, okReport);
  check('ok-restore-acl', okRestore.aclIdentical === true, okRestore);
  check('ok-marker-removed', !fs.existsSync(path.join(work, 'a52_freeze_active.marker')));

  // 3) marker stale → restore automático
  const act = spawnSync(process.execPath, [freezeScript, '--activate', '--local-test'], {
    cwd: work, env: { ...process.env, PROD_DB_URL: url }, encoding: 'utf8',
  });
  fs.writeFileSync(path.join(work, 'a52_freeze_active.marker'), '{"stale":true}\n');
  const staleRun = runWindow(trivial);
  check('stale-run', act.status === 0 && staleRun.status === 0, { activate: act.status, stale: staleRun.status });
  check('stale-marker-removed', !fs.existsSync(path.join(work, 'a52_freeze_active.marker')));
  check('stale-restored', readJson('a52_restore_state.json').aclIdentical === true);

  const passed = results.filter((r) => r.ok).length;
  log('WINDOW LOCAL TEST', JSON.stringify({ total: results.length, passed }));
  fs.writeFileSync('CH01_A52_WINDOW_LOCAL_TEST.json', `${JSON.stringify({ total: results.length, passed, results }, null, 2)}\n`);
  process.exitCode = passed === results.length ? 0 : 1;
} finally {
  stopCluster();
}
