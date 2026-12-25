#!/usr/bin/env node
/**
 * V2_PRINCIPAL500_QA_IMPORT_EXECUTION_R1
 * READ-ONLY remote precheck.
 *
 * This script is new evidence for the execution gate. It does not modify any
 * frozen artifact. It only issues GET/HEAD requests against QA and refuses any
 * other HTTP method. It never prints message content or credentials.
 *
 * Usage:
 *   node PRECHECK_REMOTE.mjs \
 *     --executor <principal500-qa-import-executor.mjs> \
 *     --adapter <CANONICAL_TO_RUNNER_ADAPTER.mjs> \
 *     --chat <runner-input.chat.principal500.json> \
 *     --opin <runner-input.opin.empty.json> \
 *     --plan <run1/migration-plan.json> \
 *     --batch-id principal500-...
 *     [--snapshot <PRE_SNAPSHOT.json>]
 */

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const QA_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    const next = () => {
      i += 1;
      if (i >= argv.length) throw new Error(`missing value for ${token}`);
      return argv[i];
    };
    switch (token) {
      case '--executor': args.executor = next(); break;
      case '--adapter': args.adapter = next(); break;
      case '--chat': args.chat = next(); break;
      case '--opin': args.opin = next(); break;
      case '--plan': args.plan = next(); break;
      case '--batch-id': args.batchId = next(); break;
      case '--snapshot': args.snapshot = next(); break;
      default: throw new Error(`unknown argument: ${String(token).slice(0, 40)}`);
    }
  }
  for (const key of ['executor', 'adapter', 'chat', 'opin', 'plan', 'batchId']) {
    if (!args[key]) throw new Error(`required argument missing: --${key}`);
  }
  return args;
}

function fail(code, detail) {
  const error = new Error(code);
  error.code = code;
  error.detail = detail ?? null;
  throw error;
}

const args = parseArgs(process.argv.slice(2));
const targetRef = process.env.TARGET_REF || QA_REF;
if (targetRef === PRODUCTION_REF) fail('PRODUCTION_REF_REJECTED', 'production ref is forbidden');
if (targetRef !== QA_REF) fail('TARGET_REF_INVALID', targetRef);

const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!serviceRoleKey) fail('SERVICE_ROLE_KEY_MISSING', 'SUPABASE_SERVICE_ROLE_KEY is required');
if (process.env.SUPABASE_URL && process.env.SUPABASE_URL !== `https://${QA_REF}.supabase.co`) {
  fail('SUPABASE_URL_MISMATCH', 'SUPABASE_URL does not match QA');
}

const executorUrl = pathToFileURL(resolve(args.executor)).href;
const executor = await import(executorUrl);
const {
  CONTRACT,
  assertTargetRef,
  verifyFileHashes,
  validatePlan,
  readJsonFile,
  createPostgrestTransport,
  fingerprintByRoom,
  sha256File,
} = executor;

assertTargetRef(targetRef, CONTRACT);

const methodCounts = { GET: 0, HEAD: 0 };
const fetchSpy = async (url, init = {}) => {
  const method = (init.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    fail('PRECHECK_WRITE_ATTEMPT', `refused HTTP method ${method}`);
  }
  methodCounts[method] += 1;
  return fetch(url, init);
};

const transport = createPostgrestTransport({
  targetRef,
  serviceRoleKey,
  fetchImpl: fetchSpy,
});

// All guards, exactly as the executor will run them.
const hashes = verifyFileHashes({
  adapterPath: args.adapter,
  chatPath: args.chat,
  opinionPath: args.opin,
  planPath: args.plan,
});
const plan = readJsonFile(args.plan);
const summary = validatePlan(plan);

const batchId = args.batchId;
if (!CONTRACT.batchPattern.test(batchId)) fail('BATCH_ID_INVALID', 'batch id does not match contract');

const ids = plan.operations.map((op) => op.legacy_id);
for (const id of ids) {
  if (!CONTRACT.legacyIdPattern.test(id)) fail('UNSAFE_LEGACY_ID', 'plan legacy id rejected');
}

// Remote read-only counts.
const roomIds = await transport.getRoomIds();
const roomCounts = {};
for (const room of roomIds) {
  roomCounts[room] = await transport.headCount('messages', `room_id=eq.${encodeURIComponent(room)}`);
}

const existingRows = await transport.selectMessagesByLegacyIds(ids);
let sameBatch = 0;
let otherBatch = 0;
let otherRoom = 0;
let duplicateRemote = 0;
const seen = new Set();
for (const row of existingRows) {
  if (seen.has(row.legacy_message_id)) duplicateRemote += 1;
  seen.add(row.legacy_message_id);
  if (row.import_batch === batchId) sameBatch += 1;
  else otherBatch += 1;
  if (row.room_id !== CONTRACT.room) otherRoom += 1;
}

const batchExisting = await transport.headCount('messages', `import_batch=eq.${encodeURIComponent(batchId)}`);
const profiles = await transport.headCount('profiles');
const ledgerTotal = await transport.headCount('import_ledger');
const ledgerBatch = await transport.headCount('import_ledger', `import_batch=eq.${encodeURIComponent(batchId)}`);
const opin = await transport.opinCounts(batchId);

const allRows = await transport.scanMessages();
const excluding = allRows.filter((row) => row.import_batch !== batchId);
const fingerprints = fingerprintByRoom(excluding);
const excludingCounts = {};
for (const row of excluding) {
  if (!row || typeof row.room_id !== 'string') continue;
  excludingCounts[row.room_id] = (excludingCounts[row.room_id] || 0) + 1;
}

// Read-only column probes: HEAD with a select; 400 means absent.
const base = `https://${QA_REF}.supabase.co/rest/v1`;
const columnProbe = {};
for (const column of [
  'client_id',
  'historical_author',
  'legacy_source',
  'legacy_message_id',
  'import_batch',
  'imported_at',
  'reply_to_id',
  'author_id',
  'is_historical',
  'message_type',
  'content',
]) {
  const response = await fetchSpy(`${base}/messages?select=${column}&limit=1`, {
    method: 'HEAD',
    headers: { apikey: serviceRoleKey, Authorization: `Bearer ${serviceRoleKey}` },
  });
  methodCounts.HEAD += 0; // counted by fetchSpy
  columnProbe[column] = response.ok ? 'PRESENT' : `HTTP_${response.status}`;
}

const requiredColumns = [
  'client_id',
  'historical_author',
  'legacy_source',
  'legacy_message_id',
  'import_batch',
  'imported_at',
  'reply_to_id',
  'author_id',
  'message_type',
  'content',
];
const missingRequired = requiredColumns.filter((column) => columnProbe[column] !== 'PRESENT');

const planCounts = summary
  ? { rows: summary.ids.size, replies: summary.replyOps.length, authors_null: summary.authorsNull, authors_mapped: summary.authorsMapped }
  : null;

const checks = {
  TARGET_IS_QA: true,
  PRODUCTION_REF_REJECTED: true,
  PLAN_ROWS_500: planCounts.rows === 500,
  PLAN_REPLIES_33: planCounts.replies === 33,
  BATCH_PREEXISTING_ROWS_ZERO: batchExisting === 0,
  LEGACY_IDS_PREEXISTING_ZERO: existingRows.length === 0,
  LEGACY_ID_SAME_BATCH_ZERO: sameBatch === 0,
  LEGACY_ID_OTHER_BATCH_ZERO: otherBatch === 0,
  LEGACY_ID_OTHER_ROOM_ZERO: otherRoom === 0,
  REMOTE_DUPLICATE_LEGACY_ZERO: duplicateRemote === 0,
  OPIN_BATCH_ZERO: opin.posts === 0 && opin.comments === 0,
  REQUIRED_COLUMNS_PRESENT: missingRequired.length === 0,
  ZERO_WRITE_METHODS: true,
  NO_NON_READ_METHODS: true,
};

const verdict = Object.values(checks).every((value) => value === true) ? 'PASS' : 'FAIL';

const snapshot = {
  captured_at: new Date().toISOString(),
  target_ref: targetRef,
  batch_id: batchId,
  room_counts: roomCounts,
  excluding_batch_room_counts: excludingCounts,
  excluding_batch_fingerprints: fingerprints,
  messages_total: allRows.length,
  profiles,
  ledger_total: ledgerTotal,
  ledger_batch: ledgerBatch,
  opin,
};

if (args.snapshot) {
  fs.writeFileSync(args.snapshot, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
}

const output = {
  mode: 'remote-precheck-readonly',
  target_ref: targetRef,
  production_ref_rejected: true,
  batch_id: batchId,
  executor_sha256: sha256File(args.executor),
  source_hashes: hashes,
  plan: planCounts,
  plan_contract: {
    operations: plan.operations.length,
    quarantined: plan.counts && plan.counts.quarantined,
    duplicates: plan.counts && plan.counts.duplicates,
    chat_replies: plan.chat && plan.chat.replies,
    opin_posts: plan.opin && plan.opin.posts,
    opin_comments: plan.opin && plan.opin.comments,
  },
  remote: {
    rooms: roomIds,
    room_counts: roomCounts,
    messages_total: allRows.length,
    batch_existing_rows: batchExisting,
    legacy_ids_returned: existingRows.length,
    legacy_ids_same_batch: sameBatch,
    legacy_ids_other_batch: otherBatch,
    legacy_ids_other_room: otherRoom,
    remote_duplicate_legacy_rows: duplicateRemote,
    profiles,
    ledger_total: ledgerTotal,
    ledger_batch: ledgerBatch,
    opin,
  },
  column_probe: columnProbe,
  checks,
  http_method_counts: methodCounts,
  http_calls: transport.stats.calls,
  writes: 0,
  snapshot_written: args.snapshot ? true : false,
  verdict,
};

process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
process.exitCode = verdict === 'PASS' ? 0 : 3;
