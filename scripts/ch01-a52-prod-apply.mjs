#!/usr/bin/env node
/**
 * CH-01 A5.2 — EJECUTOR DEL APPLY AUTORIZADO (producción).
 *
 * Gates duros: hashes autorizados → identidad de proyecto → pre-captura 0 diffs
 * → 0 writers activos → apply single-file → estructura → post-captura 0 diffs
 * → post-verify. Aborta sin aplicar si cualquier gate previo falla.
 *
 * Credencial: $PROD_DB_URL o archivo indicado con --url-file (nunca se imprime).
 * Uso:
 *   node scripts/ch01-a52-prod-apply.mjs [--url-file=<ruta>] [--preflight-only]
 */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { compareManifests } from './ch01-a52-compare-manifest.mjs';

const MIGRATION = 'supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql';
const ROLLBACK = 'CH01_A52_ROLLBACK_PREVIEW.sql';
const CAPTURE_SQL = 'supabase/preflight/ch01_a52_pre_state_manifest.sql';
const PROJECT_REF = 'uvggszuvxdrdbaaedqyr';
const MIGRATION_SHA = '6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6';
const ROLLBACK_SHA = '58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428';
const PRE_MANIFEST = 'CH01_A52_PRE_STEP2_MANIFEST.json';
const POST_MANIFEST = 'CH01_A52_POST_STEP2_MANIFEST.json';
const REPORT = 'CH01_A5_2_STEP2_APPLY_EXECUTION_REPORT.json';

const args = Object.fromEntries(
  process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => {
    const [k, ...v] = a.slice(2).split('=');
    return [k, v.length ? v.join('=') : true];
  }),
);
const log = (...a) => console.log(new Date().toISOString(), ...a);
const finish = (status, extra = {}) => {
  fs.writeFileSync(REPORT, `${JSON.stringify({ status, finishedAt: new Date().toISOString(), ...extra }, null, 2)}\n`, 'utf8');
  log('RESULT', status);
  process.exit(status === 'APPLY_OK' || status === 'PREFLIGHT_OK' ? 0 : 3);
};
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').toUpperCase();

const resolveUrl = () => {
  if (process.env.PROD_DB_URL) return process.env.PROD_DB_URL.trim();
  const candidates = [
    args['url-file'],
    path.join(os.tmpdir(), 'a52_prod_db_url.txt'),
    path.join(process.env.TEMP || '', 'a52_prod_db_url.txt'),
  ].filter(Boolean);
  for (const file of candidates) {
    if (fs.existsSync(file)) {
      return fs.readFileSync(file, 'utf8').trim();
    }
  }
  return null;
};

const URL_RAW = resolveUrl();
if (!URL_RAW) {
  finish('BLOCKED_CREDENTIAL_NOT_VISIBLE', {
    detail: 'PROD_DB_URL ausente y no existe archivo de credencial.',
  });
}

const parsed = new URL(URL_RAW);
const refFromUser = (parsed.username.split('.').pop() || '').trim();
const refFromHost = (parsed.hostname.split('.')[0] || '').trim();
const detectedRef = refFromUser.length >= 10 ? refFromUser : refFromHost;
const envUrl = fs.existsSync('.env')
  ? (fs.readFileSync('.env', 'utf8').match(/VITE_SUPABASE_URL\s*=\s*(https:\/\/[^\s]+)/) || [])[1]
  : null;

const gates = {
  migrationSha: sha(MIGRATION) === MIGRATION_SHA,
  rollbackSha: sha(ROLLBACK) === ROLLBACK_SHA,
  urlRef: detectedRef === PROJECT_REF,
  envRef: Boolean(envUrl && envUrl.includes(`${PROJECT_REF}.supabase.co`)),
};
log('GATES', JSON.stringify(gates), `ref=${detectedRef}`);
if (!gates.migrationSha || !gates.rollbackSha) finish('ABORT_HASH_MISMATCH', { gates });
if (!gates.urlRef || !gates.envRef) finish('ABORT_PROJECT_IDENTITY', { gates, detectedRef });

const psql = (dbArgs, opts = {}) =>
  spawnSync('psql', [URL_RAW, '-X', '-q', '-v', 'ON_ERROR_STOP=1', ...dbArgs], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    ...opts,
  });
const sqlJson = (query) => {
  const res = psql(['-t', '-A', '-c', query]);
  if (res.status !== 0) throw new Error(`SQL: ${res.stderr || res.stdout}`);
  return JSON.parse(res.stdout);
};
const capture = (phase) => {
  const text = fs.readFileSync(CAPTURE_SQL, 'utf8').replace("'pre_step2'::text", `'${phase}'::text`);
  const file = path.join(os.tmpdir(), `a52-capture-${phase}-prod.sql`);
  fs.writeFileSync(file, text, 'utf8');
  const res = psql(['-t', '-A', '-f', file]);
  if (res.status !== 0) throw new Error(`CAPTURE ${phase}: ${res.stderr || res.stdout}`);
  const payload = JSON.parse(res.stdout);
  if (phase === 'post_step2') payload.id = 'CH01_A5_2_POST_STEP2_MANIFEST_CAPTURE';
  return payload;
};

const identity = sqlJson(
  `select json_build_object('db',current_database(),'user',current_user,'version',version(),'addr',inet_server_addr()::text);`,
);
log('IDENTITY', JSON.stringify(identity));

const pre = capture('pre_step2');
fs.writeFileSync('pre_prod.json', `${JSON.stringify(pre, null, 2)}\n`, 'utf8');
const preDiff = compareManifests(JSON.parse(fs.readFileSync(PRE_MANIFEST, 'utf8')), pre);
log('PRE DIFF', JSON.stringify({ total: preDiff.total, bySection: preDiff.bySection }));
if (preDiff.total !== 0) {
  finish('ABORT_PRE_STATE_DRIFT', { preDiff: preDiff.bySection, details: preDiff.report });
}

const writerQuery = `select json_build_object(
  'active_writers', (select count(*) from pg_stat_activity
    where datname=current_database() and pid<>pg_backend_pid() and state<>'idle'
      and (query ilike '%insert into%' or query ilike '%update public.%' or query ilike '%delete from%'
           or query ilike '%upsert%' or query ilike '%truncate%')),
  'long_tx', (select count(*) from pg_stat_activity
    where datname=current_database() and pid<>pg_backend_pid()
      and xact_start is not null and now()-xact_start > interval '5 seconds'),
  'sessions', (select count(*) from pg_stat_activity where datname=current_database()));`;
const samples = [];
for (let i = 0; i < 3; i += 1) {
  samples.push(sqlJson(writerQuery));
  if (i < 2) sleep(3000);
}
log('WRITER GATE', JSON.stringify(samples));
if (samples.some((s) => s.active_writers > 0 || s.long_tx > 0)) {
  finish('ABORT_WRITERS_ACTIVE', { samples });
}

if (args['preflight-only']) {
  finish('PREFLIGHT_OK', {
    identity, preDiff: 0, samples,
    note: 'B4-A: sin writers activos verificados; no se aplicó nada.',
  });
}

// ── GATE B4: el write-freeze real debe estar ACTIVO y verificado ──
const freezeCheck = spawnSync(process.execPath, ['scripts/ch01-a52-prod-freeze.mjs', '--verify'], {
  encoding: 'utf8',
  timeout: 60000,
});
log('FREEZE GATE exit', freezeCheck.status, (freezeCheck.stdout || '').trim().slice(0, 400));
if (freezeCheck.status !== 0) {
  finish('ABORT_FREEZE_NOT_ACTIVE', {
    exit: freezeCheck.status,
    tail: `${freezeCheck.stdout || ''}${freezeCheck.stderr || ''}`.slice(-2000),
    instruction: 'Activar freeze real (scripts/ch01-a52-prod-freeze.mjs --activate) antes del apply.',
  });
}

const startedAt = new Date().toISOString();
const t0 = Date.now();
const applied = psql(['-f', MIGRATION]);
const durationMs = Date.now() - t0;
fs.writeFileSync('apply_stdout.log', applied.stdout || '', 'utf8');
fs.writeFileSync('apply_stderr.log', applied.stderr || '', 'utf8');
log('APPLY exit', applied.status, `${durationMs}ms`);
if (applied.status !== 0) {
  finish('APPLY_FAILED_TRANSACTION_ROLLED_BACK', {
    exit: applied.status, durationMs, stderrTail: (applied.stderr || '').slice(-4000),
  });
}


const structure = sqlJson(`select json_build_object(
  'canonical', to_regprocedure('public.is_conversation_member(uuid,uuid)') is not null,
  'legacy', to_regprocedure('public.is_conversation_member(uuid)') is not null,
  'args', pg_get_function_arguments(to_regprocedure('public.is_conversation_member(uuid,uuid)')),
  'messages_cols', (select count(*) from information_schema.columns
     where table_schema='public' and table_name='messages'
       and column_name in ('deleted_at','edited_at','client_id')),
  'receipts', to_regclass('public.private_message_receipts') is not null,
  'realtime', (select count(*) from pg_publication_tables where pubname='supabase_realtime'),
  'trigger', exists (select 1 from pg_trigger where tgname='profiles_protect_system_fields'),
  'rls_receipts', (select relrowsecurity from pg_class where oid=to_regclass('public.private_message_receipts')));`);
log('STRUCTURE', JSON.stringify(structure));

const post = capture('post_step2');
fs.writeFileSync('post_prod.json', `${JSON.stringify(post, null, 2)}\n`, 'utf8');
const postDiff = compareManifests(JSON.parse(fs.readFileSync(POST_MANIFEST, 'utf8')), post);
log('POST DIFF', JSON.stringify({ total: postDiff.total, bySection: postDiff.bySection }));
if (postDiff.total !== 0) {
  finish('POST_STATE_DRIFT', {
    postDiff: postDiff.bySection, details: postDiff.report, structure, durationMs,
    rollbackCommand: `psql "$PROD_DB_URL" -v ON_ERROR_STOP=1 -f ${ROLLBACK}`,
  });
}

const verify = spawnSync(
  process.execPath,
  ['scripts/ch01-a52-post-verify.mjs', `--expected-ref=${PROJECT_REF}`],
  { encoding: 'utf8', timeout: 120000 },
);
fs.writeFileSync('post_verify_prod.log', `${verify.stdout || ''}\n${verify.stderr || ''}`, 'utf8');
log('POST-VERIFY exit', verify.status);
if (verify.status !== 0) {
  finish('POST_VERIFY_FAILED', {
    exit: verify.status, tail: `${verify.stdout || ''}${verify.stderr || ''}`.slice(-4000),
    structure, durationMs,
    rollbackCommand: `psql "$PROD_DB_URL" -v ON_ERROR_STOP=1 -f ${ROLLBACK}`,
  });
}

const smoke = sqlJson(`select json_build_object(
  'policies', (select count(*) from pg_policies where schemaname='public'),
  'receipts_policies', (select count(*) from pg_policies where schemaname='public' and tablename='private_message_receipts'),
  'member_false_random', public.is_conversation_member('00000000-0000-0000-0000-000000000000'::uuid) is false,
  'acl_messages_insert', has_table_privilege('authenticated','public.messages','INSERT'),
  'acl_conversations_insert', has_table_privilege('authenticated','public.conversations','INSERT'),
  'rls_messages', (select relrowsecurity from pg_class where oid=to_regclass('public.messages')));`);
log('SMOKE', JSON.stringify(smoke));

finish('APPLY_OK', {
  startedAt, durationMs, identity, structure, smoke, preDiff: 0, postDiff: 0,
  postVerifyExit: verify.status,
});

