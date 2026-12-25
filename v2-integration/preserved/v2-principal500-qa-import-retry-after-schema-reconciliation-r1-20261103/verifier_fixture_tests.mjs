#!/usr/bin/env node
/**
 * V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1
 * Local fixture harness for QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql.
 *
 * Runs against a LOCAL scratch PostgreSQL only (127.0.0.1:55432). It never
 * reads QA/Production credentials and never opens a remote connection.
 *
 * Every scenario runs inside a transaction: begin -> mutation -> verifier ->
 * rollback. The base fixture (500 rows / 33 replies) is committed once.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VERIFIER = path.join(HERE, 'QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql');
const BASE = path.join(HERE, 'local_fixtures_base.sql');
const BATCH = 'principal500-qa-retry-r1-20261103-1210';
const PG = { host: '127.0.0.1', port: '55432', user: 'postgres', db: 'cian_verifier_local' };

function psql(args) {
  const result = spawnSync(
    'psql',
    ['-X', '-q', '-t', '-A', '-F', '|', '-h', PG.host, '-p', PG.port, '-U', PG.user, '-d', PG.db, ...args],
    { encoding: 'utf8', env: process.env },
  );
  if (result.error) throw new Error(`psql spawn failed: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`psql failed (${result.status}): ${result.stderr.trim()}`);
  return result.stdout;
}

function runFile(file) {
  psql(['-v', 'ON_ERROR_STOP=1', '-f', file]);
}

function parseVerifier(stdout) {
  const rows = [];
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split('|');
    if (parts.length !== 5) continue;
    const [ord, check_name, observed, expected, status] = parts;
    if (!/^\d+$/.test(ord)) continue;
    rows.push({
      ord: Number(ord),
      check_name,
      observed: observed === '' ? null : observed,
      expected: expected === '' ? null : expected,
      status,
    });
  }
  return rows;
}

function runScenario(mutationSql) {
  const script = `${[
    '\\set ON_ERROR_STOP on',
    'begin;',
    mutationSql,
    `\\i '${VERIFIER.replace(/\\/g, '/')}'`,
    'rollback;',
  ].join('\n')}\n`;
  const tmp = path.join(HERE, '.scenario.sql');
  fs.writeFileSync(tmp, script, 'utf8');
  const stdout = psql(['-v', 'ON_ERROR_STOP=1', '-f', tmp]);
  fs.rmSync(tmp, { force: true });
  const rows = parseVerifier(stdout);
  const final = rows.find((row) => row.check_name === 'FINAL_VERDICT');
  const failing = rows.filter((row) => row.check_name !== 'FINAL_VERDICT' && row.status === 'FAIL');
  return { rows, final: final ? final.status : 'MISSING', failing };
}

const M = 'public.messages';
const SCENARIOS = [
  {
    id: 'S1_correct_500_33',
    expected: 'PASS',
    mutation: 'select 1;',
    mustFail: [],
  },
  {
    id: 'S2_499_rows',
    expected: 'FAIL',
    mutation: `
      delete from public.import_ledger where legacy_id = 'legacy-0500';
      delete from ${M} where legacy_message_id = 'legacy-0500';`,
    mustFail: ['BATCH_ROWS'],
  },
  {
    id: 'S3_501_rows',
    expected: 'FAIL',
    mutation: `
      insert into ${M} (
        id, room_id, author_id, content, message_type, client_id,
        created_at, historical_author, legacy_source, legacy_message_id,
        reply_to_id, import_batch, imported_at
      ) values (
        '00000000-0000-4000-8000-000000000501'::uuid, 'principal', null,
        'fixture extra', 'text', null, now(),
        '{"identity_status":"LEGACY_UNOWNED","profile_available":false}'::jsonb,
        'firebase', 'legacy-0501', null, '${BATCH}', now()
      );`,
    mustFail: ['BATCH_ROWS'],
  },
  {
    id: 'S4_broken_reply',
    expected: 'FAIL',
    mutation: `update ${M} set reply_to_id = '99999999-9999-4999-8999-999999999999'::uuid
               where legacy_message_id = 'legacy-0001';`,
    mustFail: ['REPLIES_OUTSIDE_BATCH'],
  },
  {
    id: 'S5_duplicate_legacy_id',
    expected: 'FAIL',
    mutation: `update ${M} set legacy_message_id = 'legacy-0001'
               where legacy_message_id = 'legacy-0500';`,
    mustFail: ['DUPLICATES'],
  },
  {
    id: 'S6_foreign_room',
    expected: 'FAIL',
    mutation: `update ${M} set room_id = 'other-room'
               where legacy_message_id = 'legacy-0500';`,
    mustFail: ['ROOM_ALL_PRINCIPAL', 'PRINCIPAL_ROWS'],
  },
  {
    id: 'S7_foreign_batch',
    expected: 'FAIL',
    mutation: `update ${M} set import_batch = 'other-batch'
               where legacy_message_id = 'legacy-0500';`,
    mustFail: ['BATCH_ROWS', 'UNRELATED_MESSAGES_CHANGED'],
  },
  {
    id: 'S8_accidental_opin',
    expected: 'FAIL',
    mutation: `insert into public.opin_posts (id, import_batch)
               values ('20000000-0000-4000-8000-000000000001'::uuid, '${BATCH}');`,
    mustFail: ['OPIN_ROWS_IMPORTED'],
  },
];

// ---------------------------------------------------------------------------
// Static checks on the reconciled verifier
// ---------------------------------------------------------------------------
const verifierText = fs.readFileSync(VERIFIER, 'utf8');
const staticChecks = {
  no_is_historical_reference: !/is_historical/i.test(verifierText),
  required_columns_referenced: [
    'legacy_source',
    'legacy_message_id',
    'historical_author',
    'reply_to_id',
    'import_batch',
    'imported_at',
    'client_id',
    'edited_at',
  ].every((column) => verifierText.includes(column)),
  read_only_statement: /^\s*with\s+params/i.test(verifierText.replace(/^--.*$/gm, '').trim()),
  no_dml: !/\b(insert|update|delete|drop|alter|create|truncate)\b/i.test(
    verifierText.replace(/^--.*$/gm, ''),
  ),
};

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------
if (!fs.existsSync(BASE)) throw new Error(`missing fixture base: ${BASE}`);
runFile(BASE);

const results = [];
let allPass = true;
for (const scenario of SCENARIOS) {
  const outcome = runScenario(scenario.mutation);
  const failingNames = outcome.failing.map((row) => row.check_name);
  const expectedOk = outcome.final === scenario.expected;
  const mustFailOk = scenario.mustFail.every((name) => failingNames.includes(name));
  const pass = expectedOk && mustFailOk;
  if (!pass) allPass = false;
  results.push({
    id: scenario.id,
    expected: scenario.expected,
    final_verdict: outcome.final,
    failing_checks: failingNames,
    must_fail_checks: scenario.mustFail,
    pass,
  });
}

const allStatic = Object.values(staticChecks).every(Boolean);
if (!allStatic) allPass = false;

const output = {
  gate: 'V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1',
  mode: 'LOCAL_FIXTURE_SIMULATION',
  verifier: path.basename(VERIFIER),
  verifier_sha256: (await import('node:crypto')).createHash('sha256').update(fs.readFileSync(VERIFIER)).digest('hex'),
  local_postgres: `${PG.host}:${PG.port}/${PG.db}`,
  remote_connections: 0,
  qa_contacted: false,
  production_contacted: false,
  static_checks: staticChecks,
  scenarios: results,
  total: results.length,
  passed: results.filter((row) => row.pass).length,
  final_verdict: allPass ? 'PASS' : 'FAIL',
};

process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
process.exitCode = allPass ? 0 : 1;
