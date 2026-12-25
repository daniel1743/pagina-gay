#!/usr/bin/env node
/**
 * V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1
 * Read-only execution of the QA_POST_IMPORT_VERIFIER_R2_RECONCILED contract
 * against QA through PostgREST (the only read channel available to CIAN).
 *
 * It implements exactly the 25 checks of the reconciled SQL and emits the same
 * check names. It performs GET/HEAD only and refuses any other method.
 * It never selects or prints message content, and never prints credentials.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const QA_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';

const args = {};
for (let i = 2; i < process.argv.length; i += 1) {
  const token = process.argv[i];
  const next = () => {
    i += 1;
    if (i >= process.argv.length) throw new Error(`missing value for ${token}`);
    return process.argv[i];
  };
  if (token === '--batch') args.batch = next();
  else if (token === '--pre') args.pre = next();
  else if (token === '--out') args.out = next();
  else throw new Error(`unknown argument: ${token}`);
}
if (!args.batch || !args.pre) throw new Error('--batch and --pre are required');

const targetRef = process.env.TARGET_REF || QA_REF;
if (targetRef === PRODUCTION_REF) throw new Error('PRODUCTION_REF_REJECTED');
if (targetRef !== QA_REF) throw new Error('TARGET_REF_INVALID');
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) throw new Error('SERVICE_ROLE_KEY_MISSING');
if (process.env.SUPABASE_URL && process.env.SUPABASE_URL !== `https://${QA_REF}.supabase.co`) {
  throw new Error('SUPABASE_URL_MISMATCH');
}

const base = `https://${QA_REF}.supabase.co/rest/v1`;
const stats = { GET: 0, HEAD: 0 };
const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' };

async function request(pathname, method = 'GET') {
  const upper = method.toUpperCase();
  if (upper !== 'GET' && upper !== 'HEAD') throw new Error(`WRITE_METHOD_REFUSED:${upper}`);
  stats[upper] += 1;
  const response = await fetch(`${base}${pathname}`, { method: upper, headers });
  if (!response.ok) throw new Error(`REMOTE_HTTP_${response.status}`);
  return response;
}

async function count(table, filter = '') {
  const suffix = filter ? `&${filter}` : '';
  stats.HEAD += 1;
  const response = await fetch(`${base}/${table}?select=id${suffix}&limit=1`, {
    method: 'HEAD',
    headers: { ...headers, Prefer: 'count=exact' },
  });
  if (!response.ok) throw new Error(`REMOTE_HTTP_${response.status}`);
  const range = response.headers.get('content-range');
  if (!range) throw new Error('COUNT_HEADER_MISSING');
  const total = Number(String(range).split('/')[1]);
  if (!Number.isFinite(total)) throw new Error('COUNT_HEADER_INVALID');
  return total;
}

async function selectAll(pathname) {
  const out = [];
  const pageSize = 1000;
  for (let offset = 0; offset < 20000; offset += pageSize) {
    const response = await request(`${pathname}&limit=${pageSize}&offset=${offset}`, 'GET');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('SELECT_NOT_ARRAY');
    out.push(...rows);
    if (rows.length < pageSize) return out;
  }
  throw new Error('SELECT_TOO_LARGE');
}

function fingerprintByRoom(rows) {
  const byRoom = new Map();
  for (const row of rows) {
    if (!row || typeof row.room_id !== 'string') continue;
    if (!byRoom.has(row.room_id)) byRoom.set(row.room_id, []);
    byRoom.get(row.room_id).push(
      `${row.id}|${row.created_at}|${row.author_id ?? ''}|${row.reply_to_id ?? ''}`,
    );
  }
  const output = {};
  for (const [room, values] of byRoom) {
    values.sort();
    output[room] = crypto.createHash('md5').update(values.join(',')).digest('hex');
  }
  return output;
}

const pre = JSON.parse(fs.readFileSync(args.pre, 'utf8'));
const batch = args.batch;

const columns = [
  'id', 'room_id', 'author_id', 'client_id', 'created_at', 'edited_at',
  'historical_author', 'legacy_source', 'legacy_message_id', 'reply_to_id',
  'import_batch', 'imported_at',
].join(',');
const rows = await selectAll(`/messages?select=${columns}&import_batch=eq.${encodeURIComponent(batch)}&order=id.asc`);
const ledger = await selectAll(`/import_ledger?select=legacy_id,payload_hash&import_batch=eq.${encodeURIComponent(batch)}&order=legacy_id.asc`);
const allMessages = await selectAll(`/messages?select=id,room_id,created_at,author_id,reply_to_id,import_batch&order=id.asc`);
const excludingBatch = allMessages.filter((row) => row.import_batch !== batch);
const excludingCounts = {};
for (const row of excludingBatch) {
  if (!row || typeof row.room_id !== 'string') continue;
  excludingCounts[row.room_id] = (excludingCounts[row.room_id] || 0) + 1;
}
const excludingFingerprints = fingerprintByRoom(excludingBatch);

const profiles = await count('profiles');
const opinPostsTotal = await count('opin_posts');
const opinCommentsTotal = await count('opin_comments');
const opinPostsBatch = await count('opin_posts', `import_batch=eq.${encodeURIComponent(batch)}`);
const opinCommentsBatch = await count('opin_comments', `import_batch=eq.${encodeURIComponent(batch)}`);

const batchRows = rows.length;
const principalRows = rows.filter((row) => row.room_id === 'principal').length;
const legacyIds = rows.map((row) => row.legacy_message_id);
const uniqueLegacy = new Set(legacyIds);
const nullLegacy = legacyIds.filter((value) => value === null || value === undefined).length;
const wrongSource = rows.filter((row) => row.legacy_source !== 'firebase').length;
const nullImportedAt = rows.filter((row) => row.imported_at === null || row.imported_at === undefined).length;
const nullCreatedAt = rows.filter((row) => row.created_at === null || row.created_at === undefined).length;
const nullHistoricalAuthor = rows.filter((row) => row.historical_author === null || row.historical_author === undefined).length;
const notLegacyUnowned = rows.filter(
  (row) => !row.historical_author || row.historical_author.identity_status !== 'LEGACY_UNOWNED',
).length;
const authorNonNull = rows.filter((row) => row.author_id !== null && row.author_id !== undefined).length;
const clientIdNonNull = rows.filter((row) => row.client_id !== null && row.client_id !== undefined).length;
const editedAtNonNull = rows.filter((row) => row.edited_at !== null && row.edited_at !== undefined).length;
const withReply = rows.filter((row) => row.reply_to_id !== null && row.reply_to_id !== undefined).length;
const selfReplies = rows.filter((row) => row.reply_to_id && row.reply_to_id === row.id).length;
const batchIds = new Set(rows.map((row) => row.id));
const repliesOutside = rows.filter(
  (row) => row.reply_to_id && !batchIds.has(row.reply_to_id),
).length;
const duplicates = batchRows - uniqueLegacy.size;

// PRE comparisons (excluding-batch snapshots).
const preExcludingCounts = pre.excluding_batch_room_counts || {};
const preFingerprints = pre.excluding_batch_fingerprints || {};
const preMessagesTotal = Number(pre.messages_total ?? 0);
const preExcludingTotal = Object.values(preExcludingCounts).reduce((sum, value) => sum + Number(value || 0), 0);
const messagesExcludingBatch = allMessages.length - batchRows;
const otherRoomsExcludingBatch = excludingBatch.filter((row) => row.room_id !== 'principal').length;
let otherRoomsChanged = 0;
for (const room of new Set([...Object.keys(preExcludingCounts), ...Object.keys(excludingCounts)])) {
  if (room === 'principal') continue;
  if ((preExcludingCounts[room] || 0) !== (excludingCounts[room] || 0)) otherRoomsChanged += 1;
  if (preFingerprints[room] !== excludingFingerprints[room]) otherRoomsChanged += 1;
}
const principalPreexistingChanged =
  (preExcludingCounts.principal || 0) !== (excludingCounts.principal || 0) ||
  preFingerprints.principal !== excludingFingerprints.principal;

const ledgerDistinct = new Set(ledger.map((row) => row.legacy_id)).size;
const ledgerValidHashes = ledger.filter((row) => /^[0-9a-f]{64}$/.test(row.payload_hash || '')).length;

const checks = [];
function check(name, observed, expected, ok) {
  checks.push({ check_name: name, observed, expected, status: ok ? 'PASS' : 'FAIL' });
}

check('BATCH_ROWS', batchRows, 500, batchRows === 500);
check('PRINCIPAL_ROWS', principalRows, 500, principalRows === 500);
check('ROOM_ALL_PRINCIPAL', principalRows, batchRows, principalRows === batchRows);
check('LEGACY_IDS_UNIQUE', uniqueLegacy.size, 500, uniqueLegacy.size === 500 && nullLegacy === 0);
check('DUPLICATES', duplicates, 0, duplicates === 0);
check('LEGACY_SOURCE_MATCH', wrongSource, 0, wrongSource === 0);
check('IMPORTED_AT_NON_NULL', nullImportedAt, 0, nullImportedAt === 0);
check('CREATED_AT_NON_NULL', nullCreatedAt, 0, nullCreatedAt === 0);
check('HISTORICAL_AUTHOR_PRESENT', nullHistoricalAuthor, 0, nullHistoricalAuthor === 0);
check('HISTORICAL_AUTHOR_LEGACY_UNOWNED', notLegacyUnowned, 0, notLegacyUnowned === 0);
check('AUTHOR_IDS_NON_NULL', authorNonNull, 0, authorNonNull === 0);
check('FABRICATED_UUIDS', authorNonNull, 0, authorNonNull === 0);
check('CLIENT_ID_NON_NULL', clientIdNonNull, 0, clientIdNonNull === 0);
check('EDITED_AT_NON_NULL', editedAtNonNull, 0, editedAtNonNull === 0);
check('REPLIES_RESOLVED', withReply, 33, withReply === 33);
check('SELF_REPLIES', selfReplies, 0, selfReplies === 0);
check('REPLIES_OUTSIDE_BATCH', repliesOutside, 0, repliesOutside === 0);
check(
  'UNRELATED_MESSAGES_CHANGED',
  messagesExcludingBatch,
  preExcludingTotal,
  messagesExcludingBatch === preExcludingTotal,
);
check('OTHER_ROOMS_CHANGED', otherRoomsChanged, 0, otherRoomsChanged === 0);
check('PROFILES_CHANGED', profiles, Number(pre.profiles), profiles === Number(pre.profiles));
check('OPIN_ROWS_IMPORTED', opinPostsBatch + opinCommentsBatch, 0, opinPostsBatch + opinCommentsBatch === 0);
check(
  'OPIN_TOTAL_CHANGED',
  opinPostsTotal + opinCommentsTotal,
  Number(pre.opin?.postsTotal ?? 0) + Number(pre.opin?.commentsTotal ?? 0),
  opinPostsTotal === Number(pre.opin?.postsTotal ?? 0) &&
    opinCommentsTotal === Number(pre.opin?.commentsTotal ?? 0),
);
check('LEDGER_ROWS', ledger.length, 500, ledger.length === 500);
check('LEDGER_IDS_UNIQUE', ledgerDistinct, ledger.length, ledgerDistinct === ledger.length);
check('LEDGER_HASHES_VALID', ledgerValidHashes, ledger.length, ledgerValidHashes === ledger.length);

const pass = checks.every((row) => row.status === 'PASS') && principalPreexistingChanged === false;

const output = {
  gate: 'V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1',
  mode: 'REMOTE_READ_ONLY_VERIFIER',
  verifier_contract: 'QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql',
  target_ref: QA_REF,
  production_ref_rejected: true,
  batch_id: batch,
  captured_at: new Date().toISOString(),
  http_method_counts: stats,
  writes: 0,
  content_printed: false,
  pre_snapshot: {
    messages_total: preMessagesTotal,
    profiles: pre.profiles,
    opin_posts: pre.opin?.postsTotal ?? 0,
    opin_comments: pre.opin?.commentsTotal ?? 0,
  },
  remote: {
    batch_rows: batchRows,
    principal_rows: principalRows,
    ledger_rows: ledger.length,
    messages_excluding_batch: messagesExcludingBatch,
    other_rooms_excluding_batch: otherRoomsExcludingBatch,
    profiles,
    opin_posts_total: opinPostsTotal,
    opin_comments_total: opinCommentsTotal,
    opin_posts_batch: opinPostsBatch,
    opin_comments_batch: opinCommentsBatch,
  },
  checks,
  principal_preexisting_changed: principalPreexistingChanged,
  final_verdict: pass ? 'PASS' : 'FAIL',
};

const text = `${JSON.stringify(output, null, 2)}\n`;
if (args.out) fs.writeFileSync(args.out, text, 'utf8');
process.stdout.write(text);
process.exitCode = pass ? 0 : 3;
