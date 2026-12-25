#!/usr/bin/env node
/**
 * CH-01 A5.2 — VENTANA CONTIGUA (freeze → apply → post-verify → restore).
 *
 * Garantías:
 *  - restore SIEMPRE (finally + SIGINT/SIGTERM)
 *  - marker de freeze activo; si queda stale, se restaura al arrancar
 *  - deadline duro de freeze (--max-freeze-min, default 8)
 *  - éxito sólo si restore verificado (aclIdentical + guardGone + writesRestored)
 *  - si el restore falla: STOP ruidoso + comandos exactos + evidencia preservada
 *
 * NO ejecutar en producción desde este encargo.
 */
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareManifests } from './ch01-a52-compare-manifest.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const MIGRATION = 'supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql';
const ROLLBACK = 'CH01_A52_ROLLBACK_PREVIEW.sql';
const CAPTURE_SQL = 'supabase/preflight/ch01_a52_pre_state_manifest.sql';
const PROJECT_REF = 'uvggszuvxdrdbaaedqyr';
const MIGRATION_SHA = '6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6';
const ROLLBACK_SHA = '58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428';
const POST_MANIFEST_SHA = 'CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C';
const FREEZE_SHA = '7F057BA0C11C17BCF473C39C78D9369A3EC35AF61D03BE9283FB3E22F87BFFCC';
const RESTORE_SHA = 'EE881EFE9E8282D9E8C9DF180CA49093D9AE83E710ED4F67516D8E089B42DC54';
const PRE_MANIFEST = 'CH01_A52_PRE_STEP2_MANIFEST.json';
const POST_MANIFEST = 'CH01_A52_POST_STEP2_MANIFEST.json';
const MARKER = 'a52_freeze_active.marker';
const FREEZE = path.join(ROOT, 'scripts/ch01-a52-prod-freeze.mjs');

const args = Object.fromEntries(
  process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => {
    const [k, ...v] = a.slice(2).split('=');
    return [k, v.length ? v.join('=') : true];
  }),
);
const LOCAL = Boolean(args['local-test']);
const MAX_FREEZE_MS = Number(args['max-freeze-min'] || 8) * 60 * 1000;
const MIGRATION_FILE = args.migration ? path.resolve(String(args.migration)) : path.resolve(MIGRATION);
const log = (...a) => console.log(new Date().toISOString(), ...a);
let lastRestoreState = null;
let restoreExit = null;
let applyExit = null;
let postDiffTotal = null;
let postVerifyExit = null;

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
if (!LOCAL && !url.includes(PROJECT_REF)) {
  console.error('ABORT_PROJECT_IDENTITY');
  process.exit(4);
}

const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();
const psql = (dbArgs, opts = {}) =>
  spawnSync('psql', [url, '-X', '-q', ...dbArgs], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, ...opts });
const sql = (text, opts = {}) => psql(['-v', 'ON_ERROR_STOP=1', '-c', text], opts);
const json = (query) => {
  const res = psql(['-t', '-A', '-c', query]);
  if (res.status !== 0) throw new Error(res.stderr || res.stdout);
  return JSON.parse(res.stdout);
};

const freeze = (flag) =>
  spawnSync(process.execPath, [FREEZE, flag, ...(LOCAL ? ['--local-test'] : [])], {
    encoding: 'utf8',
    env: { ...process.env, PROD_DB_URL: url },
    timeout: Math.max(30000, MAX_FREEZE_MS),
  });

const restore = () => {
  const res = freeze('--restore');
  let state = null;
  try { state = JSON.parse(fs.readFileSync('a52_restore_state.json', 'utf8')); } catch { /* noop */ }
  lastRestoreState = state;
  restoreExit = res.status;
  const ok = res.status === 0 && state && state.aclIdentical && state.schemaUsage !== false && state.guardGone &&
    state.guardGone.trigger && state.guardGone.function && state.guardGone.schema_usage && state.writesRestored;
  log('RESTORE', JSON.stringify({ exit: res.status, state }));
  if (ok) {
    try { fs.rmSync(MARKER); } catch { /* noop */ }
  }
  return ok;
};

const stopHard = (reason, extra = {}) => {
  const file = `a52_STOP_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  fs.writeFileSync(file, `${JSON.stringify({ status: 'STOP_FREEZE_RESTORE_FAILED', reason, ...extra }, null, 2)}\n`);
  console.error('############################################################');
  console.error('STOP: el freeze NO pudo restaurarse. Escrituras bloqueadas.');
  console.error('Recuperación exacta:');
  console.error('  node scripts/ch01-a52-prod-freeze.mjs --restore');
  console.error('  node scripts/ch01-a52-prod-freeze.mjs --verify   # exit 6 = sin freeze');
  console.error(`Evidencia: ${file} y ${MARKER}`);
  console.error('############################################################');
  process.exit(9);
};

if (fs.existsSync(MARKER)) {
  log('STALE MARKER DETECTED → restaurando antes de continuar');
  if (!restore()) stopHard('stale-marker-restore-failed');
  log('STALE FREEZE RESTORED');
  process.exit(0);
}

const ARTIFACTS = [
  ['migration', MIGRATION_FILE, MIGRATION_SHA],
  ['rollback', path.resolve(ROLLBACK), ROLLBACK_SHA],
  ['post_manifest', path.resolve(POST_MANIFEST), POST_MANIFEST_SHA],
  ['freeze', path.resolve('a52_freeze.sql'), FREEZE_SHA],
  ['restore', path.resolve('a52_restore.sql'), RESTORE_SHA],
];
const artifactHashes = {};
if (!LOCAL) {
  for (const [name, file, expected] of ARTIFACTS) {
    const actual = sha(file);
    artifactHashes[name] = { file: path.basename(file), expected, actual, ok: actual === expected };
  }
  log('ARTIFACT HASHES', JSON.stringify(artifactHashes, null, 0));

  const bad = Object.entries(artifactHashes).filter(([, v]) => !v.ok);
  if (bad.length) {
    if (args['preflight-only']) {
      fs.writeFileSync('CH01_A52_WINDOW_PREFLIGHT_REPORT.json', `${JSON.stringify({
        status: 'F1_AUTHORIZATION_BINDING_BLOCKED',
        reason: 'ARTIFACT_HASH_MISMATCH',
        checkedAt: new Date().toISOString(),
        artifactHashes,
        remoteMutations: 0,
      }, null, 2)}\n`, 'utf8');
      console.error('ARTIFACT_HASH_MISMATCH', JSON.stringify(bad));
      process.exit(3);
    }
    stopHard('artifact-hash-mismatch', { artifactHashes });
  }
}

let freezeActive = false;
let deadline = 0;
let applied = false;
let failure = null;
let signalHandled = false;
const writerSamples = [];
let step2State = null;
let defaultAcl = null;
let certifiedAcl = null;
let freezeStartedAt = 0;

const onSignal = (sig) => {
  if (signalHandled) return;
  signalHandled = true;
  log('SIGNAL', sig, '→ restaurando');
  if (freezeActive && !restore()) stopHard(`signal-${sig}-restore-failed`);
  process.exit(130);
};
process.on('SIGINT', () => onSignal('SIGINT'));
process.on('SIGTERM', () => onSignal('SIGTERM'));

try {
  const identity = json(`select json_build_object('db',current_database(),'user',current_user);`);
  log('IDENTITY', JSON.stringify(identity));
  if (!LOCAL && identity.user !== 'postgres') throw new Error('IDENTITY_NOT_POSTGRES');

  if (!LOCAL) {
    const text = fs.readFileSync(CAPTURE_SQL, 'utf8');
    const file = path.join(os.tmpdir(), 'a52-window-pre.sql');
    fs.writeFileSync(file, text, 'utf8');
    const cap = psql(['-t', '-A', '-f', file]);
    if (cap.status !== 0) throw new Error(`PRE_CAPTURE: ${cap.stderr}`);
    const pre = JSON.parse(cap.stdout);
    const diff = compareManifests(JSON.parse(fs.readFileSync(PRE_MANIFEST, 'utf8')), pre);
    log('PRE DIFF', JSON.stringify({ total: diff.total, bySection: diff.bySection }));
    if (diff.total !== 0) throw new Error('PRE_STATE_DRIFT');
  }

  for (let i = 0; i < 3; i += 1) {
    const writers = json(`select json_build_object(
      'active_writers', (select count(*) from pg_stat_activity
        where datname=current_database() and pid<>pg_backend_pid() and state<>'idle'
          and (query ilike '%insert into%' or query ilike '%update public.%' or query ilike '%delete from%'
               or query ilike '%upsert%' or query ilike '%truncate%')),
      'long_tx', (select count(*) from pg_stat_activity
        where datname=current_database() and pid<>pg_backend_pid()
          and xact_start is not null and now()-xact_start > interval '5 seconds'));`);
    log('WRITER GATE', JSON.stringify(writers));
    writerSamples.push(writers);
    if (writers.active_writers > 0 || writers.long_tx > 0) throw new Error('WRITERS_ACTIVE');
    if (i < 2) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000);
  }

  if (!LOCAL) {
    // Step 2 no aplicado (marcadores del delta)
    const step2 = json(`select json_build_object(
      'receipts', to_regclass('public.private_message_receipts') is not null,
      'canonical_fn', to_regprocedure('public.is_conversation_member(uuid,uuid)') is not null,
      'deleted_at', exists (select 1 from information_schema.columns
        where table_schema='public' and table_name='messages' and column_name='deleted_at'));`);
    log('STEP2 APPLIED?', JSON.stringify(step2));
    step2State = step2;
    if (step2.receipts || step2.canonical_fn || step2.deleted_at) throw new Error('STEP2_ALREADY_APPLIED');

    // Default ACL de producción (fidelidad F1)
    const defaults = json(`select coalesce(json_agg(json_build_object(
        'objtype', d.defaclobjtype::text,
        'grantee', case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
        'privilege', a.privilege_type)), '[]'::json)
      from pg_default_acl d
      join pg_namespace n on n.oid = d.defaclnamespace
      cross join lateral aclexplode(d.defaclacl) a
      where n.nspname = 'public' and pg_get_userbyid(d.defaclrole) = 'postgres';`);
    const roles = ['postgres', 'anon', 'authenticated', 'service_role'];
    const expectedDefaults = [];
    for (const role of roles) {
      for (const priv of ['INSERT', 'SELECT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER', 'MAINTAIN']) {
        expectedDefaults.push(`r|${role}|${priv}`);
      }
      expectedDefaults.push(`f|${role}|EXECUTE`);
      for (const priv of ['USAGE', 'SELECT', 'UPDATE']) expectedDefaults.push(`S|${role}|${priv}`);
    }
    const actualDefaults = defaults.map((d) => `${d.objtype}|${d.grantee}|${d.privilege}`).sort();
    expectedDefaults.sort();
    const aclMatch = JSON.stringify(actualDefaults) === JSON.stringify(expectedDefaults);
    log('DEFAULT ACL GATE', JSON.stringify({ match: aclMatch, actual: actualDefaults.length, expected: expectedDefaults.length }));
    defaultAcl = { match: aclMatch, actualCount: actualDefaults.length, expectedCount: expectedDefaults.length, actual: actualDefaults };
    if (!aclMatch) throw new Error('DEFAULT_ACL_MISMATCH');
  }

  const aclCheck = LOCAL ? freeze('--snapshot') : freeze('--check');
  log('CERTIFIED ACL CHECK exit', aclCheck.status, (aclCheck.stdout || '').trim().slice(0, 300), (aclCheck.stderr || '').slice(-400));
  if (aclCheck.status !== 0) throw new Error('CERTIFIED_ACL_DRIFT');
  certifiedAcl = { exit: aclCheck.status, output: (aclCheck.stdout || '').trim().slice(0, 500) };

  if (args['preflight-only']) {
    const report = {
      status: 'READY_FOR_REFRESHED_CONTIGUOUS_WINDOW_AUTHORIZATION',
      checkedAt: new Date().toISOString(),
      artifactHashes,
      identity,
      preStateDiff: 0,
      defaultAcl,
      certifiedAcl,
      step2State,
      writerSamples,
      freezeActive: false,
      markerPresent: fs.existsSync(MARKER),
      remoteMutations: 0,
    };
    fs.writeFileSync('CH01_A52_WINDOW_PREFLIGHT_REPORT.json', `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    log('PREFLIGHT-ONLY READY', JSON.stringify({ hashes: Object.fromEntries(Object.entries(artifactHashes).map(([k, v]) => [k, v.ok])), acl: defaultAcl.match }));
    process.exit(0);
  }

  fs.writeFileSync(MARKER, `${JSON.stringify({ startedAt: new Date().toISOString(), maxFreezeMs: MAX_FREEZE_MS, local: LOCAL }, null, 2)}\n`);
  deadline = Date.now() + MAX_FREEZE_MS;
  freezeStartedAt = Date.now();

  const act = freeze('--activate');
  log('FREEZE ACTIVATE exit', act.status, (act.stdout || '').trim().slice(0, 300));
  if (act.status !== 0) throw new Error('FREEZE_ACTIVATE_FAILED');
  freezeActive = true;
  if (Date.now() > deadline) throw new Error('FREEZE_DEADLINE_EXCEEDED');

  const ver = freeze('--verify');
  log('FREEZE VERIFY exit', ver.status, (ver.stdout || '').trim().slice(0, 300));
  if (ver.status !== 0) throw new Error('FREEZE_VERIFY_FAILED');
} catch (error) {
  failure = error;
}


if (!failure) {
  try {
    const remaining = Math.max(5000, deadline - Date.now());
    const apply = psql(['-v', 'ON_ERROR_STOP=1', '-f', MIGRATION_FILE], { timeout: remaining });
    applyExit = apply.status;
    fs.writeFileSync('window_apply_stderr.log', apply.stderr || '', 'utf8');
    log('APPLY exit', apply.status);
    if (apply.status !== 0) throw new Error('APPLY_FAILED');
    applied = true;

    if (!LOCAL) {
      const struct = json(`select json_build_object(
        'canonical', to_regprocedure('public.is_conversation_member(uuid,uuid)') is not null,
        'legacy', to_regprocedure('public.is_conversation_member(uuid)') is not null,
        'receipts', to_regclass('public.private_message_receipts') is not null);`);
      log('STRUCTURE', JSON.stringify(struct));

      const text = fs.readFileSync(CAPTURE_SQL, 'utf8').replace("'pre_step2'::text", "'post_step2'::text");
      const file = path.join(os.tmpdir(), 'a52-window-post.sql');
      fs.writeFileSync(file, text, 'utf8');
      const cap = psql(['-t', '-A', '-f', file]);
      if (cap.status !== 0) throw new Error(`POST_CAPTURE: ${cap.stderr}`);
      const post = JSON.parse(cap.stdout);
      const diff = compareManifests(JSON.parse(fs.readFileSync(POST_MANIFEST, 'utf8')), post);
      log('POST DIFF', JSON.stringify({ total: diff.total, bySection: diff.bySection }));
      if (diff.total !== 0) throw new Error('POST_STATE_DRIFT');
      postDiffTotal = diff.total;
    }

    if (Date.now() > deadline) throw new Error('FREEZE_DEADLINE_EXCEEDED');
  } catch (error) {
    failure = error;
  }
}

// ── FINALLY: restaurar siempre ───────────────────────────────────────────
if (freezeActive || fs.existsSync(MARKER)) {
  if (!restore()) stopHard(`restore-failed:${failure ? failure.message : 'final'}`);
}

// Post-verify API (PostgREST) — obligatorio DESPUÉS del restore porque el
// full-freeze revoca USAGE de public y la API no podría leer.
if (!failure && applied && !LOCAL) {
  const verify = spawnSync(
    process.execPath,
    ['scripts/ch01-a52-post-verify.mjs', `--expected-ref=${PROJECT_REF}`],
    { encoding: 'utf8', timeout: 120000 },
  );
  postVerifyExit = verify.status;
  fs.writeFileSync('window_post_verify.log', `${verify.stdout || ''}\n${verify.stderr || ''}`, 'utf8');
  log('POST-VERIFY (post-restore) exit', verify.status);
  if (verify.status !== 0) failure = new Error('POST_VERIFY_FAILED');
}

if (failure) {
  if (args['preflight-only']) {
    fs.writeFileSync('CH01_A52_WINDOW_PREFLIGHT_REPORT.json', `${JSON.stringify({
      status: 'F1_AUTHORIZATION_BINDING_BLOCKED',
      reason: failure.message,
      checkedAt: new Date().toISOString(),
      artifactHashes,
      writerSamples,
      step2State,
      defaultAcl,
      certifiedAcl,
      freezeActive,
      markerPresent: fs.existsSync(MARKER),
      remoteMutations: 0,
    }, null, 2)}\n`, 'utf8');
    log('PREFLIGHT BLOCKED', failure.message);
    process.exit(3);
  }
  log('WINDOW FAILED', failure.message);
  const freezeElapsedSeconds = freezeStartedAt ? Math.round((Date.now() - freezeStartedAt) / 1000) : null;
  fs.writeFileSync('CH01_A5_2_STEP2_WINDOW_REPORT.json', `${JSON.stringify({
    status: applied ? 'CH01_A52_WINDOW_A_FAILED_AFTER_APPLY' : 'CH01_A52_WINDOW_A_FAILED',
    error: failure.message,
    artifactHashes,
    applyExit,
    applied,
    postDiffTotal,
    postVerifyExit,
    freezeElapsedSeconds,
    freezeRestored: true,
    restoreExit,
    restoreState: lastRestoreState,
    aclIdentical: lastRestoreState ? lastRestoreState.aclIdentical : null,
    markerGone: !fs.existsSync(MARKER),
    remoteMutations: applied ? 'DDL_ONLY_STEP2' : 0,
    finishedAt: new Date().toISOString(),
    rollbackCommand: applied ? `psql "$PROD_DB_URL" -v ON_ERROR_STOP=1 -f ${ROLLBACK}` : null,
  }, null, 2)}\n`);
  process.exit(6);
}

if (fs.existsSync(MARKER)) stopHard('marker-remained-after-restore');

fs.writeFileSync('CH01_A5_2_STEP2_WINDOW_REPORT.json', `${JSON.stringify({
  status: 'CH01_A52_WINDOW_A_PASS',
  artifactHashes,
  applyExit,
  applied: true,
  postDiffTotal,
  postVerifyExit,
  freezeElapsedSeconds: freezeStartedAt ? Math.round((Date.now() - freezeStartedAt) / 1000) : null,
  freezeRestored: true,
  restoreExit,
  restoreState: lastRestoreState,
  aclIdentical: lastRestoreState ? lastRestoreState.aclIdentical : null,
  markerGone: !fs.existsSync(MARKER),
  remoteMutations: 'DDL_ONLY_STEP2',
  finishedAt: new Date().toISOString(),
}, null, 2)}\n`);
log('WINDOW_OK');
process.exit(0);

