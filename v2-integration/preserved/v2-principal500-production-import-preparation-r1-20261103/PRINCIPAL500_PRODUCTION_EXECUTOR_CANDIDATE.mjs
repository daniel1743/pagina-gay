#!/usr/bin/env node
/**
 * CHACTIVO V2 · CIAN / AGENTE 1
 * V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1
 *
 * PRODUCTION-SPECIFIC SUCCESSOR EXECUTOR CANDIDATE.
 *
 * This is NOT the frozen QA executor. It is a separate candidate for a future,
 * explicitly authorized Production import. This gate never executes it and
 * never contacts Production.
 *
 * Hard rules:
 *   - abort before any network if any guard fails;
 *   - only target uvggszuvxdrdbaaedqyr; reject QA lbabocnkvdxjuddbaarn;
 *   - require all five technical dependency certificates;
 *   - require an explicit Owner authorization file plus the explicit CLI flag;
 *   - never store or require a real secret/token;
 *   - write only public.messages and public.import_ledger, only batch rows;
 *   - author_id = NULL unless an authoritative Production-certified map exists;
 *   - never create profiles/auth users/OPIN rows;
 *   - RUN 1 = first authorized run (500 inserts); RUN 2 = one idempotent rerun
 *     (0 inserts, 500 updates); no third automatic run;
 *   - collision (legacy id bound to another batch) = HARD ABORT, no repair.
 *
 * Imports only Node builtins. No SDK. No SQL client. No Firebase.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  PRODUCTION_CONTRACT,
  VERSION as CONTRACT_VERSION,
  ExecutorAbort,
  abort,
  safeRef,
  sha256Text,
  sha256File,
  readJsonFile,
  assertProductionTarget,
  assertProductionEnvironment,
  assertBatchId,
  verifyDependencies,
  verifyAuthorization,
  verifyFileHashes,
  loadProductionAuthorMap,
} from './PRODUCTION_CONTRACT.mjs';

import {
  computeVerification,
  fingerprintByRoom,
} from './PRODUCTION_VERIFIER_CHECKS.mjs';

export const VERSION = 'PRINCIPAL500_PRODUCTION_IMPORT_EXECUTOR_CANDIDATE_R1';
export { ExecutorAbort };

const UUID_RE = PRODUCTION_CONTRACT.uuidPattern;

const WRITABLE_COLUMNS = Object.freeze([
  'room_id',
  'content',
  'message_type',
  'client_id',
  'created_at',
  'author_id',
  'historical_author',
  'legacy_source',
  'legacy_message_id',
  'import_batch',
  'imported_at',
  'reply_to_id',
  'edited_at',
]);

const READ_TABLES = Object.freeze([
  'messages',
  'profiles',
  'opin_posts',
  'opin_comments',
  'import_ledger',
  'rooms',
]);

let LAST_PHASE = 'PREFLIGHT';

function setPhase(phase) {
  LAST_PHASE = phase;
}

function chunk(values, size) {
  const out = [];
  for (let i = 0; i < values.length; i += size) out.push(values.slice(i, i + size));
  return out;
}

// ---------------------------------------------------------------------------
// Plan validation
// ---------------------------------------------------------------------------

export function validatePlan(plan, contract = PRODUCTION_CONTRACT) {
  if (!plan || typeof plan !== 'object') abort('PLAN_INVALID', 'plan is not an object');
  if (plan.remote_execution !== false) abort('PLAN_INVALID', 'remote_execution must be false');
  if (plan.production_changed !== false) abort('PLAN_INVALID', 'production_changed must be false');

  const counts = plan.counts || {};
  if (counts.source_rows !== contract.rows) abort('ROW_COUNT_MISMATCH', `source_rows=${counts.source_rows}`);
  if (counts.rows_to_insert !== contract.rows) abort('ROW_COUNT_MISMATCH', `rows_to_insert=${counts.rows_to_insert}`);
  if (counts.quarantined !== contract.quarantine) abort('QUARANTINE_NOT_ZERO', `quarantined=${counts.quarantined}`);
  if (counts.duplicates !== 0) abort('PLAN_DUPLICATES', `duplicates=${counts.duplicates}`);

  const chat = plan.chat || {};
  if (chat.source_messages !== contract.rows) abort('ROW_COUNT_MISMATCH', `chat.source_messages=${chat.source_messages}`);
  if (chat.importable !== contract.importable) abort('ROW_COUNT_MISMATCH', `chat.importable=${chat.importable}`);
  if (chat.replies !== contract.replies) abort('REPLY_COUNT_MISMATCH', `replies=${chat.replies}`);
  if (chat.unresolved_replies !== 0) abort('FK_RESOLUTION_FAILURE', 'plan has unresolved replies');
  if (chat.principal_only !== true) abort('WRITE_BOUNDARY_ROOM_REJECTED', 'plan is not principal-only');
  if (chat.quarantined !== contract.quarantine) abort('QUARANTINE_NOT_ZERO', `chat.quarantined=${chat.quarantined}`);

  const opin = plan.opin || {};
  if ((opin.posts || 0) !== 0 || (opin.comments || 0) !== 0 || (opin.quarantined || 0) !== 0) {
    abort('OPIN_OPERATION_REJECTED', 'plan contains OPIN rows');
  }

  if (!Array.isArray(plan.inputs)) abort('PLAN_INPUT_MISMATCH', 'plan inputs missing');
  const chatInput = plan.inputs.find((item) => item && item.label === 'chat');
  const opinInput = plan.inputs.find((item) => item && item.label === 'opin');
  if (!chatInput || chatInput.sha256 !== contract.inputChatSha256 || chatInput.rows !== contract.rows) {
    abort('PLAN_INPUT_MISMATCH', 'plan chat input does not match the certified corpus');
  }
  if (!opinInput || opinInput.sha256 !== contract.inputOpinSha256 || opinInput.rows !== 0) {
    abort('OPIN_OPERATION_REJECTED', 'plan OPIN input is not empty');
  }

  if (!Array.isArray(plan.operations) || plan.operations.length !== contract.rows) {
    abort('ROW_COUNT_MISMATCH', `operations=${Array.isArray(plan.operations) ? plan.operations.length : 'missing'}`);
  }

  const ids = new Set();
  const keys = new Set();
  for (const op of plan.operations) {
    if (!op || typeof op !== 'object') abort('PLAN_INVALID', 'operation is not an object');
    const dataset = String(op.dataset || '');
    if (dataset.startsWith('opin')) abort('OPIN_OPERATION_REJECTED', 'opin dataset rejected');
    if (dataset !== 'chat') abort('WRITE_BOUNDARY_DATASET_REJECTED', `dataset=${dataset.slice(0, 40)}`);

    const table = String(op.target_table || '');
    if (table === 'opin_posts' || table === 'opin_comments') {
      abort('OPIN_OPERATION_REJECTED', 'opin table rejected');
    }
    if (table !== contract.targetTable) abort('WRITE_BOUNDARY_TABLE_REJECTED', `table=${table.slice(0, 40)}`);

    if (op.operation !== 'insert') abort('PLAN_OPERATION_UNSUPPORTED', 'RUN 1 insert plan required');
    if (op.duplicate === true) abort('PLAN_DUPLICATES', 'operation marked duplicate');
    if (Array.isArray(op.errors) && op.errors.length > 0) abort('PLAN_OPERATION_ERRORS', 'operation has errors');
    if (Array.isArray(op.pii_findings) && op.pii_findings.length > 0) {
      abort('PII_FINDINGS_PRESENT', 'operation has PII findings');
    }

    if (op.room_id !== contract.room) abort('WRITE_BOUNDARY_ROOM_REJECTED', `room=${String(op.room_id).slice(0, 40)}`);
    if (typeof op.legacy_id !== 'string' || !contract.legacyIdPattern.test(op.legacy_id)) {
      abort('UNSAFE_LEGACY_ID', 'legacy id contains unsupported characters');
    }
    if (op.idempotency_key !== `chat:messages:${op.legacy_id}`) {
      abort('IDEMPOTENCY_KEY_MISMATCH', 'idempotency key does not match legacy id');
    }
    if (ids.has(op.legacy_id)) abort('DUPLICATE_LEGACY_ID', safeRef(op.legacy_id));
    if (keys.has(op.idempotency_key)) abort('DUPLICATE_IDEMPOTENCY_KEY', safeRef(op.idempotency_key));
    ids.add(op.legacy_id);
    keys.add(op.idempotency_key);
  }

  let authorsNull = 0;
  let authorsMapped = 0;
  const replyOps = [];

  for (const op of plan.operations) {
    if (typeof op.content !== 'string' || op.content.length < 1 || op.content.length > 2000) {
      abort('CONTENT_INVALID', `legacy_ref=${safeRef(op.legacy_id)}`);
    }
    if (op.content.includes('\u0000')) abort('CONTENT_INVALID', 'NUL byte rejected');
    if (op.message_type !== 'text') abort('MEDIA_OPERATION_UNSUPPORTED', 'only text rows are allowed');
    if (op.client_id !== null && op.client_id !== undefined) {
      if (typeof op.client_id !== 'string' || op.client_id.length < 8 || op.client_id.length > 160) {
        abort('CLIENT_ID_INVALID', safeRef(op.legacy_id));
      }
    }
    if (op.legacy_media_reference || op.legacy_media_type || op.media_status) {
      abort('MEDIA_OPERATION_UNSUPPORTED', safeRef(op.legacy_id));
    }
    if (typeof op.created_at !== 'string' || Number.isNaN(Date.parse(op.created_at))) {
      abort('INVALID_CREATED_AT', safeRef(op.legacy_id));
    }
    if (!op.historical_author_snapshot || typeof op.historical_author_snapshot !== 'object') {
      abort('AUTHOR_SNAPSHOT_MISSING', safeRef(op.legacy_id));
    }
    if (op.author_id === null || op.author_id === undefined) {
      authorsNull += 1;
    } else {
      if (typeof op.author_id !== 'string' || !UUID_RE.test(op.author_id)) {
        abort('AUTHOR_ID_INVALID', safeRef(op.legacy_id));
      }
      authorsMapped += 1;
    }

    if (op.legacy_reply_to_id !== null && op.legacy_reply_to_id !== undefined) {
      if (op.reply_resolution !== 'resolved') {
        abort('FK_RESOLUTION_FAILURE', `legacy_ref=${safeRef(op.legacy_id)} unresolved`);
      }
      if (!ids.has(op.legacy_reply_to_id)) {
        abort('FK_RESOLUTION_FAILURE', `legacy_ref=${safeRef(op.legacy_id)} target missing`);
      }
      if (op.legacy_reply_to_id === op.legacy_id) {
        abort('FK_RESOLUTION_FAILURE', `legacy_ref=${safeRef(op.legacy_id)} self reply`);
      }
      replyOps.push({ legacy_id: op.legacy_id, target_legacy_id: op.legacy_reply_to_id });
    } else if (op.reply_resolution) {
      abort('FK_RESOLUTION_FAILURE', 'reply_resolution without target');
    }
  }

  if (replyOps.length !== contract.replies) {
    abort('REPLY_COUNT_MISMATCH', `resolved_replies=${replyOps.length}`);
  }

  return { ids, replyOps, authorsNull, authorsMapped };
}

// ---------------------------------------------------------------------------
// Batch construction
// ---------------------------------------------------------------------------

export function buildProductionBatch({
  plan,
  batchId,
  authorMap = {},
  nowIso = new Date().toISOString(),
  contract = PRODUCTION_CONTRACT,
}) {
  assertBatchId(batchId, contract);
  if (!Array.isArray(plan.operations) || plan.operations.length !== contract.rows) {
    abort('ROW_COUNT_MISMATCH', 'plan operations do not match the contract');
  }

  const rows = [];
  const replyPlan = [];
  let authorsNull = 0;
  let authorsMapped = 0;

  for (const op of plan.operations) {
    let authorId = null;
    const mapped = authorMap[op.legacy_author_key];
    if (mapped) {
      if (!UUID_RE.test(String(mapped))) {
        abort('AUTHOR_MAP_INVALID', safeRef(op.legacy_author_key));
      }
      if (op.author_id && op.author_id !== mapped) {
        abort('AUTHOR_MAP_CONFLICT', safeRef(op.legacy_author_key));
      }
      authorId = mapped;
      authorsMapped += 1;
    } else if (op.author_id) {
      // A UUID with no authoritative Production-certified map entry is not
      // evidence of identity. Fail closed; never invent a profile/user.
      abort('AUTHOR_ID_WITHOUT_AUTHORITATIVE_MAP', safeRef(op.legacy_id));
    } else {
      authorsNull += 1;
    }

    rows.push({
      room_id: contract.room,
      content: op.content,
      message_type: op.message_type,
      client_id: op.client_id ?? null,
      created_at: op.created_at,
      author_id: authorId,
      historical_author: op.historical_author_snapshot,
      legacy_source: contract.legacySource,
      legacy_message_id: op.legacy_id,
      import_batch: batchId,
      imported_at: nowIso,
      reply_to_id: null,
      edited_at: null,
    });

    if (op.legacy_reply_to_id) {
      replyPlan.push({ legacy_id: op.legacy_id, target_legacy_id: op.legacy_reply_to_id });
    }
  }

  return {
    batchId,
    startedAt: nowIso,
    rows,
    replyPlan,
    authorStats: { authorsNull, authorsMapped },
  };
}

// ---------------------------------------------------------------------------
// Remote state classification and RUN 1 / RUN 2 planning
// ---------------------------------------------------------------------------

export function classifyRemoteState({
  existingRows,
  expectedLegacyIds,
  batchId,
  contract = PRODUCTION_CONTRACT,
}) {
  if (!Array.isArray(existingRows)) abort('REMOTE_STATE_INVALID', 'existing rows must be an array');
  if (!Array.isArray(expectedLegacyIds)) abort('REMOTE_STATE_INVALID', 'expected ids must be an array');
  const expected = new Set(expectedLegacyIds);
  if (expected.size !== contract.rows) {
    abort('EXPECTED_ID_SET_INVALID', `expected=${expected.size} contract=${contract.rows}`);
  }

  const byLegacy = new Map();
  for (const row of existingRows) {
    if (!row || typeof row !== 'object') abort('REMOTE_STATE_INVALID', 'existing row is not an object');
    if (typeof row.legacy_message_id !== 'string' || !contract.legacyIdPattern.test(row.legacy_message_id)) {
      abort('REMOTE_STATE_INVALID', 'existing row has an unsafe or missing legacy id');
    }
    if (!expected.has(row.legacy_message_id)) {
      abort('REMOTE_STATE_LEGACY_ID_UNEXPECTED', safeRef(row.legacy_message_id));
    }
    if (byLegacy.has(row.legacy_message_id)) {
      abort('REMOTE_DUPLICATE_LEGACY_ID', safeRef(row.legacy_message_id));
    }
    if (typeof row.id !== 'string' || !UUID_RE.test(row.id)) {
      abort('REMOTE_STATE_INVALID', 'existing row has an invalid remote id');
    }
    if (row.import_batch !== batchId) {
      abort('LEGACY_ID_BOUND_TO_OTHER_BATCH', safeRef(row.legacy_message_id));
    }
    if (row.room_id !== contract.room) {
      abort('WRITE_BOUNDARY_ROOM_REJECTED', safeRef(row.legacy_message_id));
    }
    byLegacy.set(row.legacy_message_id, row);
  }

  const count = byLegacy.size;
  if (count === 0) {
    return { mode: 'FIRST_AUTHORIZED_RUN', existing: byLegacy, existing_count: 0 };
  }
  if (count === contract.rows) {
    return {
      mode: 'AUTHORIZED_IDEMPOTENCY_RERUN',
      existing: byLegacy,
      existing_count: count,
    };
  }
  abort('PARTIAL_PRIOR_BATCH_STATE', `existing=${count} expected=0_or_${contract.rows}`);
}

function validatePriorReceipt(receipt, { batchId, contract }) {
  if (!receipt || typeof receipt !== 'object') {
    abort('PRIOR_RECEIPT_REQUIRED', 'RUN2 requires the RUN1 receipt');
  }
  if (receipt.run_kind === 'RUN2') abort('THIRD_RUN_FORBIDDEN');
  if (receipt.run_kind !== 'RUN1') abort('PRIOR_RECEIPT_INVALID', 'prior receipt is not RUN1');
  if (receipt.result !== 'PASS') abort('PRIOR_RECEIPT_NOT_PASS');
  if (receipt.target_ref !== contract.targetRef) abort('PRIOR_RECEIPT_TARGET_MISMATCH');
  if (receipt.import_batch_id !== batchId) abort('PRIOR_RECEIPT_BATCH_MISMATCH');
  if (!receipt.applied || receipt.applied.inserts !== contract.rows) {
    abort('PRIOR_RECEIPT_APPLIED_MISMATCH', 'RUN1 must have inserted 500 rows');
  }
  if (receipt.applied.updates !== 0) {
    abort('PRIOR_RECEIPT_APPLIED_MISMATCH', 'RUN1 must have updated 0 rows');
  }
  const expectedHashes = {
    adapter_sha256: contract.adapterSha256,
    chat_sha256: contract.inputChatSha256,
    opin_sha256: contract.inputOpinSha256,
    runner_plan_sha256: contract.planSha256,
  };
  for (const [key, expected] of Object.entries(expectedHashes)) {
    if (!receipt.source_hashes || receipt.source_hashes[key] !== expected) {
      abort('PRIOR_RECEIPT_HASH_MISMATCH', key);
    }
  }
  return true;
}

export function planExecution({
  state,
  runKind,
  priorReceipt = null,
  batchId,
  contract = PRODUCTION_CONTRACT,
}) {
  if (!contract.runKinds.includes(runKind)) abort('RUN_KIND_INVALID', String(runKind));
  if (!state || !contract.modes.includes(state.mode)) {
    abort('REMOTE_STATE_MODE_INVALID', String(state && state.mode));
  }

  if (runKind === 'RUN1') {
    if (state.mode !== 'FIRST_AUTHORIZED_RUN') {
      abort('RUN_KIND_STATE_MISMATCH', `${runKind}:${state.mode}`);
    }
    if (priorReceipt) abort('PRIOR_RECEIPT_NOT_ALLOWED', 'RUN1 must not have a prior receipt');
    return {
      run_kind: 'RUN1',
      mode: 'FIRST_AUTHORIZED_RUN',
      expected_inserts: contract.rows,
      expected_updates: 0,
    };
  }

  if (state.mode !== 'AUTHORIZED_IDEMPOTENCY_RERUN') {
    abort('RUN_KIND_STATE_MISMATCH', `${runKind}:${state.mode}`);
  }
  validatePriorReceipt(priorReceipt, { batchId, contract });
  return {
    run_kind: 'RUN2',
    mode: 'AUTHORIZED_IDEMPOTENCY_RERUN',
    expected_inserts: 0,
    expected_updates: contract.rows,
  };
}

// ---------------------------------------------------------------------------
// Pre snapshot (Production already-has-messages safe)
// ---------------------------------------------------------------------------

export function composePreSnapshot({
  rows,
  roomIds,
  profiles,
  profilesFingerprint,
  ledgerTotal,
  opin,
  batchId,
  capturedAt = new Date().toISOString(),
  contract = PRODUCTION_CONTRACT,
}) {
  if (!Array.isArray(rows)) abort('PRE_SNAPSHOT_INVALID', 'rows must be an array');
  if (!Array.isArray(roomIds)) abort('PRE_SNAPSHOT_INVALID', 'roomIds must be an array');
  const excluding = rows.filter((row) => row && row.import_batch !== batchId);

  const roomCounts = {};
  for (const room of roomIds) {
    if (typeof room === 'string') roomCounts[room] = 0;
  }
  for (const row of rows) {
    if (!row || typeof row.room_id !== 'string') continue;
    roomCounts[row.room_id] = (roomCounts[row.room_id] || 0) + 1;
  }

  const excludingCounts = {};
  for (const row of excluding) {
    if (!row || typeof row.room_id !== 'string') continue;
    excludingCounts[row.room_id] = (excludingCounts[row.room_id] || 0) + 1;
  }

  return {
    captured_at: capturedAt,
    batch_id: batchId,
    zero_state_assumed: false,
    production_already_has_messages: rows.length > 0,
    messages_total: rows.length,
    messages_excluding_batch: excluding.length,
    room_counts: roomCounts,
    excluding_batch_room_counts: excludingCounts,
    excluding_batch_fingerprints: fingerprintByRoom(excluding),
    profiles,
    profiles_fingerprint: profilesFingerprint,
    ledger_total: ledgerTotal,
    opin,
    scanned_rows: rows.length,
    room_scope: contract.room,
  };
}

// ---------------------------------------------------------------------------
// PostgREST transport (execute mode only; constructed after all local guards)
// ---------------------------------------------------------------------------

function parseTotal(header) {
  if (!header) return null;
  const part = String(header).split('/')[1];
  const total = Number(part);
  return Number.isFinite(total) ? total : null;
}

function assertReadTable(table, contract = PRODUCTION_CONTRACT) {
  if (!READ_TABLES.includes(table)) abort('READ_BOUNDARY_TABLE_REJECTED', String(table));
  return table;
}

export function createProductionPostgrestTransport({
  targetRef,
  serviceRoleKey,
  fetchImpl = globalThis.fetch,
  contract = PRODUCTION_CONTRACT,
}) {
  assertProductionTarget(targetRef, contract);
  if (!serviceRoleKey) abort('SERVICE_ROLE_KEY_MISSING', 'SUPABASE_SERVICE_ROLE_KEY is required');
  if (typeof fetchImpl !== 'function') abort('FETCH_UNAVAILABLE', 'fetch is not available');

  const base = `https://${targetRef}.supabase.co/rest/v1`;
  const stats = {
    calls: 0,
    writes: 0,
    methods: { GET: 0, HEAD: 0, POST: 0, PATCH: 0 },
    write_tables: { messages: 0, import_ledger: 0 },
  };

  async function request(
    pathname,
    { method = 'GET', body, prefer, selectCount = false, writeTable = null, allowClientError = false } = {},
  ) {
    const upper = String(method).toUpperCase();
    if (!['GET', 'HEAD', 'POST', 'PATCH'].includes(upper)) {
      abort('HTTP_METHOD_REJECTED', upper);
    }
    if (upper === 'POST' || upper === 'PATCH') {
      if (!writeTable || !contract.allowedWriteTables.includes(writeTable)) {
        abort('WRITE_BOUNDARY_ENDPOINT_REJECTED', `${upper}:${pathname.split('?')[0]}`);
      }
      const pathOnly = pathname.split('?')[0];
      if (pathOnly !== `/${writeTable}`) {
        abort('WRITE_BOUNDARY_ENDPOINT_REJECTED', `${upper}:${pathOnly.slice(0, 80)}`);
      }
      stats.writes += 1;
      stats.write_tables[writeTable] += 1;
    }

    stats.calls += 1;
    stats.methods[upper] += 1;
    if (stats.calls > 8000) abort('NETWORK_CALL_LIMIT', 'too many remote calls');

    const headers = {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      Accept: 'application/json',
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (prefer) headers.Prefer = prefer;

    const response = await fetchImpl(`${base}${pathname}`, {
      method: upper,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (!response.ok) {
      if (allowClientError) return { response };
      let remoteCode = '';
      try {
        const payload = await response.json();
        if (payload && typeof payload.code === 'string') {
          remoteCode = payload.code.replace(/[^A-Za-z0-9_]/g, '').slice(0, 40);
        }
      } catch {
        // never surface response bodies: they may echo row values
      }
      abort(
        'REMOTE_HTTP_ERROR',
        `${upper} ${pathname.split('?')[0]} status=${response.status}${remoteCode ? ` code=${remoteCode}` : ''}`,
      );
    }

    if (selectCount) return { total: parseTotal(response.headers.get('content-range')) };
    if (response.status === 204) return { data: null };
    const text = await response.text();
    return { data: text ? JSON.parse(text) : null };
  }

  async function headCount(table, filter = '') {
    assertReadTable(table, contract);
    const suffix = filter ? `&${filter}` : '';
    const { total } = await request(`/${table}?select=id${suffix}&limit=1`, {
      method: 'HEAD',
      prefer: 'count=exact',
      selectCount: true,
    });
    if (total === null) abort('REMOTE_COUNT_FAILED', table);
    return total;
  }

  async function probeColumn(column) {
    if (!/^[a-z_][a-z0-9_]*$/.test(column)) abort('SCHEMA_PROBE_INVALID', column);
    const { response } = await request(`/messages?select=${column}&limit=1`, {
      allowClientError: true,
    });
    if (response.ok) return true;
    if (response.status === 400) {
      let code = '';
      try {
        const payload = await response.json();
        if (payload && typeof payload.code === 'string') code = payload.code;
      } catch {
        // ignore
      }
      if (code === 'PGRST204') return false;
    }
    abort('SCHEMA_PROBE_FAILED', `${column}:${response.status}`);
  }

  async function probeSchema() {
    const present = [];
    const missing = [];
    for (const column of contract.requiredColumns) {
      if (await probeColumn(column)) present.push(column);
      else missing.push(column);
    }
    const forbiddenPresent = [];
    for (const column of contract.forbiddenColumns) {
      if (await probeColumn(column)) forbiddenPresent.push(column);
    }
    return { present, missing, forbidden_present: forbiddenPresent };
  }

  async function selectMessagesByLegacyIds(ids) {
    const out = [];
    for (const part of chunk(ids, 80)) {
      for (const id of part) {
        if (!contract.legacyIdPattern.test(id)) abort('UNSAFE_LEGACY_ID', safeRef(id));
      }
      const list = part.map((id) => `"${id}"`).join(',');
      const { data } = await request(
        `/messages?select=${contract.safeColumns.join(',')}&legacy_source=eq.${contract.legacySource}&legacy_message_id=in.(${list})`,
      );
      if (!Array.isArray(data)) abort('REMOTE_STATE_INVALID', 'messages select returned a non-array');
      out.push(...data);
    }
    return out;
  }

  function validateBatchRowForTransport(row, batchId) {
    if (!row || typeof row !== 'object') abort('BATCH_ROW_INVALID', 'row is not an object');
    if (row.import_batch !== batchId) abort('BATCH_ROW_BATCH_MISMATCH', safeRef(row.legacy_message_id));
    if (row.room_id !== contract.room) abort('WRITE_BOUNDARY_ROOM_REJECTED', safeRef(row.legacy_message_id));
    if (row.legacy_source !== contract.legacySource) {
      abort('WRITE_BOUNDARY_SOURCE_REJECTED', safeRef(row.legacy_message_id));
    }
    if (typeof row.legacy_message_id !== 'string' || !contract.legacyIdPattern.test(row.legacy_message_id)) {
      abort('UNSAFE_LEGACY_ID', 'batch row has an unsafe legacy id');
    }
    if (row.message_type !== 'text') abort('MEDIA_OPERATION_UNSUPPORTED', safeRef(row.legacy_message_id));
    if (typeof row.content !== 'string') abort('CONTENT_INVALID', safeRef(row.legacy_message_id));
    if (row.author_id !== null && row.author_id !== undefined && !UUID_RE.test(String(row.author_id))) {
      abort('AUTHOR_ID_INVALID', safeRef(row.legacy_message_id));
    }
    if (row.reply_to_id !== null && row.reply_to_id !== undefined) {
      abort('BATCH_ROW_REPLY_INVALID', 'insert rows must start with reply_to_id = null');
    }
    if (row.edited_at !== null && row.edited_at !== undefined) {
      abort('BATCH_ROW_EDITED_AT_INVALID', 'edited_at must start null');
    }
  }

  async function insertMessages(rows, { batchId } = {}) {
    assertBatchId(batchId, contract);
    if (!Array.isArray(rows) || rows.length === 0) abort('BATCH_ROW_INVALID', 'no rows to insert');
    let inserted = 0;
    for (const part of chunk(rows, 80)) {
      for (const row of part) validateBatchRowForTransport(row, batchId);
      await request('/messages', {
        method: 'POST',
        body: part,
        prefer: 'return=minimal',
        writeTable: 'messages',
      });
      inserted += part.length;
    }
    return inserted;
  }

  async function updateBatchMessage({ id, legacyId, batchId, patch }) {
    if (!UUID_RE.test(String(id))) abort('REMOTE_ID_INVALID', 'target id is not a UUID');
    assertBatchId(batchId, contract);
    if (typeof legacyId !== 'string' || !contract.legacyIdPattern.test(legacyId)) {
      abort('UNSAFE_LEGACY_ID', 'update legacy id is unsafe');
    }
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      abort('UPDATE_PATCH_INVALID', 'patch must be an object');
    }
    for (const key of Object.keys(patch)) {
      if (!WRITABLE_COLUMNS.includes(key)) abort('UPDATE_PATCH_KEY_REJECTED', key);
    }
    if ('import_batch' in patch && patch.import_batch !== batchId) {
      abort('UPDATE_PATCH_BATCH_MISMATCH', safeRef(legacyId));
    }
    if ('room_id' in patch && patch.room_id !== contract.room) {
      abort('WRITE_BOUNDARY_ROOM_REJECTED', safeRef(legacyId));
    }
    if ('legacy_message_id' in patch && patch.legacy_message_id !== legacyId) {
      abort('UPDATE_PATCH_LEGACY_ID_MISMATCH', safeRef(legacyId));
    }
    if ('legacy_source' in patch && patch.legacy_source !== contract.legacySource) {
      abort('WRITE_BOUNDARY_SOURCE_REJECTED', safeRef(legacyId));
    }
    const filter = [
      `id=eq.${id}`,
      `import_batch=eq.${encodeURIComponent(batchId)}`,
      `room_id=eq.${contract.room}`,
      `legacy_source=eq.${contract.legacySource}`,
      `legacy_message_id=eq.${encodeURIComponent(legacyId)}`,
    ].join('&');
    await request(`/messages?${filter}`, {
      method: 'PATCH',
      body: patch,
      prefer: 'return=minimal',
      writeTable: 'messages',
    });
    return 1;
  }

  async function upsertLedger(rows, { batchId } = {}) {
    assertBatchId(batchId, contract);
    if (!Array.isArray(rows) || rows.length === 0) abort('LEDGER_ROW_INVALID', 'no ledger rows');
    let written = 0;
    for (const part of chunk(rows, 80)) {
      for (const row of part) {
        if (!row || row.import_batch !== batchId) abort('LEDGER_ROW_BATCH_MISMATCH', 'ledger batch mismatch');
        if (row.source_system !== contract.sourceSystem) abort('LEDGER_ROW_SYSTEM_MISMATCH', 'ledger source mismatch');
        if (row.entity_type !== contract.entityType) abort('LEDGER_ROW_ENTITY_MISMATCH', 'ledger entity mismatch');
        if (row.target_table !== contract.targetTable) abort('LEDGER_ROW_TABLE_MISMATCH', 'ledger table mismatch');
        if (typeof row.legacy_id !== 'string' || !contract.legacyIdPattern.test(row.legacy_id)) {
          abort('UNSAFE_LEGACY_ID', 'ledger legacy id is unsafe');
        }
        if (!UUID_RE.test(String(row.target_id))) abort('LEDGER_ROW_TARGET_INVALID', safeRef(row.legacy_id));
        if (!/^[0-9a-f]{64}$/.test(String(row.payload_hash || ''))) {
          abort('LEDGER_ROW_HASH_INVALID', safeRef(row.legacy_id));
        }
        if (typeof row.imported_at !== 'string' || Number.isNaN(Date.parse(row.imported_at))) {
          abort('LEDGER_ROW_DATE_INVALID', safeRef(row.legacy_id));
        }
      }
      await request('/import_ledger?on_conflict=source_system,entity_type,legacy_id', {
        method: 'POST',
        body: part,
        prefer: 'resolution=merge-duplicates,return=minimal',
        writeTable: 'import_ledger',
      });
      written += part.length;
    }
    return written;
  }

  async function selectBatchMessages(batchId) {
    const { data } = await request(
      `/messages?select=${contract.safeColumns.join(',')}&import_batch=eq.${encodeURIComponent(batchId)}&order=created_at.asc`,
    );
    if (!Array.isArray(data)) abort('REMOTE_STATE_INVALID', 'batch select returned a non-array');
    return data;
  }

  async function selectLedger(batchId) {
    const { data } = await request(
      `/import_ledger?select=legacy_id,payload_hash,import_batch,status,target_id&import_batch=eq.${encodeURIComponent(batchId)}`,
    );
    if (!Array.isArray(data)) abort('REMOTE_STATE_INVALID', 'ledger select returned a non-array');
    return data;
  }

  async function opinCounts(batchId) {
    const posts = await headCount('opin_posts', `import_batch=eq.${encodeURIComponent(batchId)}`);
    const comments = await headCount('opin_comments', `import_batch=eq.${encodeURIComponent(batchId)}`);
    const postsTotal = await headCount('opin_posts');
    const commentsTotal = await headCount('opin_comments');
    return { posts, comments, postsTotal, commentsTotal };
  }

  async function getRoomIds() {
    const { data } = await request('/rooms?select=id');
    if (!Array.isArray(data)) abort('REMOTE_STATE_INVALID', 'rooms select returned a non-array');
    return data.map((row) => row.id).filter((id) => typeof id === 'string');
  }

  async function scanMessages() {
    const out = [];
    const pageSize = 1000;
    for (let offset = 0; offset < contract.maxScanRows; offset += pageSize) {
      const { data } = await request(
        `/messages?select=${contract.safeColumns.join(',')}&order=id.asc&limit=${pageSize}&offset=${offset}`,
      );
      if (!Array.isArray(data)) abort('REMOTE_STATE_INVALID', 'scan returned a non-array');
      out.push(...data);
      if (data.length < pageSize) return out;
    }
    abort('SCAN_TOO_LARGE', `messages scan exceeded ${contract.maxScanRows} rows`);
  }

  async function profilesFingerprint() {
    const ids = [];
    const pageSize = 1000;
    for (let offset = 0; offset < contract.maxScanRows; offset += pageSize) {
      const { data } = await request(
        `/profiles?select=id&order=id.asc&limit=${pageSize}&offset=${offset}`,
      );
      if (!Array.isArray(data)) abort('REMOTE_STATE_INVALID', 'profiles select returned a non-array');
      for (const row of data) {
        if (row && typeof row.id === 'string') ids.push(row.id);
      }
      if (data.length < pageSize) break;
    }
    ids.sort();
    return sha256Text(ids.join(','));
  }

  async function preSnapshot(batchId) {
    const rooms = await getRoomIds();
    const rows = await scanMessages();
    const profiles = await headCount('profiles');
    const profileFp = await profilesFingerprint();
    const ledgerTotal = await headCount('import_ledger');
    const opin = await opinCounts(batchId);
    return composePreSnapshot({
      rows,
      roomIds: rooms,
      profiles,
      profilesFingerprint: profileFp,
      ledgerTotal,
      opin,
      batchId,
      capturedAt: new Date().toISOString(),
      contract,
    });
  }

  return {
    stats,
    headCount,
    probeColumn,
    probeSchema,
    selectMessagesByLegacyIds,
    insertMessages,
    updateBatchMessage,
    upsertLedger,
    selectBatchMessages,
    selectLedger,
    opinCounts,
    getRoomIds,
    scanMessages,
    profilesFingerprint,
    preSnapshot,
  };
}

// ---------------------------------------------------------------------------
// Apply batch (transport-agnostic; used by CLI and offline tests)
// ---------------------------------------------------------------------------

function ledgerRowFor(row, targetId, batchId, contract) {
  return {
    source_system: contract.sourceSystem,
    source_project: contract.sourceProject,
    entity_type: contract.entityType,
    legacy_id: row.legacy_message_id,
    target_table: contract.targetTable,
    target_id: targetId,
    payload_hash: sha256Text(row.content),
    import_batch: batchId,
    status: 'imported',
    imported_at: row.imported_at,
  };
}

export async function applyBatch({
  transport,
  batch,
  batchId,
  runKind,
  priorReceipt = null,
  contract = PRODUCTION_CONTRACT,
}) {
  if (!transport || typeof transport !== 'object') abort('TRANSPORT_MISSING', 'transport is required');
  if (!batch || !Array.isArray(batch.rows) || batch.rows.length !== contract.rows) {
    abort('BATCH_INVALID', 'batch rows do not match the contract');
  }
  const ids = batch.rows.map((row) => row.legacy_message_id);

  const before = await transport.selectMessagesByLegacyIds(ids);
  const state = classifyRemoteState({
    existingRows: before,
    expectedLegacyIds: ids,
    batchId,
    contract,
  });
  const execution = planExecution({ state, runKind, priorReceipt, batchId, contract });

  let inserts = 0;
  let updates = 0;

  if (execution.mode === 'FIRST_AUTHORIZED_RUN') {
    setPhase('EXECUTE_WRITE');
    inserts = await transport.insertMessages(batch.rows, { batchId });
  } else {
    setPhase('EXECUTE_WRITE');
    for (const row of batch.rows) {
      const existing = state.existing.get(row.legacy_message_id);
      if (!existing) abort('PARTIAL_PRIOR_BATCH_STATE', safeRef(row.legacy_message_id));
      await transport.updateBatchMessage({
        id: existing.id,
        legacyId: row.legacy_message_id,
        batchId,
        patch: row,
      });
      updates += 1;
    }
  }

  const after = await transport.selectMessagesByLegacyIds(ids);
  if (!Array.isArray(after)) abort('REMOTE_STATE_INVALID', 'post-write select returned a non-array');
  const idMap = new Map();
  for (const row of after) {
    if (!row || typeof row.legacy_message_id !== 'string' || typeof row.id !== 'string') {
      abort('REMOTE_STATE_INVALID', 'resolved row without id');
    }
    if (idMap.has(row.legacy_message_id)) {
      abort('REMOTE_DUPLICATE_LEGACY_ID', safeRef(row.legacy_message_id));
    }
    if (row.import_batch !== batchId) {
      abort('LEGACY_ID_BOUND_TO_OTHER_BATCH', safeRef(row.legacy_message_id));
    }
    if (row.room_id !== contract.room) {
      abort('WRITE_BOUNDARY_ROOM_REJECTED', safeRef(row.legacy_message_id));
    }
    idMap.set(row.legacy_message_id, row.id);
  }
  if (idMap.size !== batch.rows.length) {
    abort('INSERT_VERIFY_FAILURE', `resolved=${idMap.size} expected=${batch.rows.length}`);
  }

  const replyUpdates = [];
  for (const reply of batch.replyPlan) {
    const targetId = idMap.get(reply.target_legacy_id);
    if (!targetId) {
      abort(
        'FK_RESOLUTION_FAILURE',
        `legacy_ref=${safeRef(reply.legacy_id)} target=${safeRef(reply.target_legacy_id)}`,
      );
    }
    const selfId = idMap.get(reply.legacy_id);
    if (!selfId) abort('FK_RESOLUTION_FAILURE', `legacy_ref=${safeRef(reply.legacy_id)} missing`);
    if (targetId === selfId) abort('FK_RESOLUTION_FAILURE', `legacy_ref=${safeRef(reply.legacy_id)} self reply`);
    replyUpdates.push({ id: selfId, reply_to_id: targetId, legacy_id: reply.legacy_id });
  }
  for (const reply of replyUpdates) {
    await transport.updateBatchMessage({
      id: reply.id,
      legacyId: reply.legacy_id,
      batchId,
      patch: { reply_to_id: reply.reply_to_id },
    });
  }

  const ledgerRows = batch.rows.map((row) =>
    ledgerRowFor(row, idMap.get(row.legacy_message_id), batchId, contract),
  );
  await transport.upsertLedger(ledgerRows, { batchId });

  return {
    run_kind: execution.run_kind,
    execution_mode: execution.mode,
    batch_id: batchId,
    rows_total: batch.rows.length,
    inserts,
    updates,
    replies_resolved: replyUpdates.length,
    ledger_rows: ledgerRows.length,
    authors_null: batch.authorStats.authorsNull,
    authors_mapped: batch.authorStats.authorsMapped,
  };
}

// ---------------------------------------------------------------------------
// Post-import verification (read-only; shared pure checks)
// ---------------------------------------------------------------------------

export async function verifyPostImport({
  transport,
  plan,
  batchId,
  pre,
  allowedAuthorIds = [],
  contract = PRODUCTION_CONTRACT,
}) {
  const rows = await transport.selectBatchMessages(batchId);
  const ledger = await transport.selectLedger(batchId);
  const opinion = await transport.opinCounts(batchId);
  const profiles = await transport.headCount('profiles');
  const profilesFp = await transport.profilesFingerprint();
  const allRows = await transport.scanMessages();
  return computeVerification({
    rows,
    ledger,
    opinion,
    profiles,
    profilesFingerprint: profilesFp,
    allRows,
    pre,
    plan,
    batchId,
    allowedAuthorIds,
    contract,
  });
}

// ---------------------------------------------------------------------------
// Dry run: no transport, no network
// ---------------------------------------------------------------------------

export function runProductionDryRun({
  plan,
  batchId,
  authorMap = {},
  preflightEvidence = null,
  transportFactory = null,
  nowIso = new Date().toISOString(),
  contract = PRODUCTION_CONTRACT,
}) {
  if (transportFactory !== null && typeof transportFactory !== 'function') {
    abort('DRY_RUN_INVALID', 'transportFactory must be a function or null');
  }
  const summary = validatePlan(plan, contract);
  const batch = buildProductionBatch({ plan, batchId, authorMap, nowIso, contract });

  return {
    mode: 'dry-run',
    executor: VERSION,
    contract_version: CONTRACT_VERSION,
    target_ref: contract.targetRef,
    target_environment: 'PRODUCTION',
    batch_id: batchId,
    source_dataset: 'principal500',
    preflight: preflightEvidence || 'NOT_PROVIDED',
    guards: {
      row_count: summary.ids.size,
      replies_resolved: summary.replyOps.length,
      opinions_rows: 0,
      authors_null: batch.authorStats.authorsNull,
      authors_mapped: batch.authorStats.authorsMapped,
    },
    batch: {
      rows: batch.rows.length,
      inserts_planned: batch.rows.length,
      replies: batch.replyPlan.length,
      authors_null: batch.authorStats.authorsNull,
      authors_mapped: batch.authorStats.authorsMapped,
      rooms: [contract.room],
    },
    remote_execution: false,
    production_contacted: false,
    network_calls: 0,
    transport_created: 0,
    execution_mode: 'NOT_CLASSIFIED_LOCAL_ONLY',
  };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const USAGE = `principal500-production-import-executor (${VERSION})

PRODUCTION-SPECIFIC CANDIDATE. Defaults to nothing: choose --dry-run or --execute.
This preparation gate never runs it against Production.

Required:
  --target-ref <ref>                 must be uvggszuvxdrdbaaedqyr
  --confirm-target <ref>             must equal --target-ref
  --batch-id <id>                    principal500-prod-r1-YYYYMMDD-HHMM
  --confirm-batch <id>               must equal --batch-id
  --run-kind RUN1|RUN2               RUN1 first authorized; RUN2 one idempotent rerun
  --adapter <file>                   certified adapter (SHA guard)
  --chat <file>                      certified Principal500 chat input
  --opin <file>                      certified empty OPIN input ([])
  --plan <file>                      certified RUN 1 migration plan
  --dependencies <file>              five technical dependency certificates
  --authorization <file>             Owner explicit authorization (no secret)
  --i-authorize-production-import    explicit operational flag (no token)

Options:
  --author-map <file>                optional Production-certified legacy_key -> UUID map
  --prior-receipt <file>             RUN2 requires the RUN1 receipt
  --receipt <file>                   local receipt path (execute only)
  --dry-run                          guards + batch; no network
  --execute                          requires service_role env + --receipt
  --help
`;

function parseArgs(argv) {
  const args = { mode: null, iAuthorize: false };
  const take = (index, flag) => {
    if (index + 1 >= argv.length) abort('ARGUMENT_MISSING', flag);
    return argv[index + 1];
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    switch (token) {
      case '--help':
        args.help = true;
        break;
      case '--dry-run':
        if (args.mode) abort('MODE_CONFLICT', 'choose exactly one mode');
        args.mode = 'dry-run';
        break;
      case '--execute':
        if (args.mode) abort('MODE_CONFLICT', 'choose exactly one mode');
        args.mode = 'execute';
        break;
      case '--i-authorize-production-import':
        args.iAuthorize = true;
        break;
      case '--target-ref':
        args.targetRef = take(i, token);
        i += 1;
        break;
      case '--confirm-target':
        args.confirmTarget = take(i, token);
        i += 1;
        break;
      case '--batch-id':
        args.batchId = take(i, token);
        i += 1;
        break;
      case '--confirm-batch':
        args.confirmBatch = take(i, token);
        i += 1;
        break;
      case '--run-kind':
        args.runKind = take(i, token);
        i += 1;
        break;
      case '--adapter':
        args.adapterPath = take(i, token);
        i += 1;
        break;
      case '--chat':
        args.chatPath = take(i, token);
        i += 1;
        break;
      case '--opin':
        args.opinionPath = take(i, token);
        i += 1;
        break;
      case '--plan':
        args.planPath = take(i, token);
        i += 1;
        break;
      case '--dependencies':
        args.dependenciesPath = take(i, token);
        i += 1;
        break;
      case '--authorization':
        args.authorizationPath = take(i, token);
        i += 1;
        break;
      case '--author-map':
        args.authorMapPath = take(i, token);
        i += 1;
        break;
      case '--prior-receipt':
        args.priorReceiptPath = take(i, token);
        i += 1;
        break;
      case '--receipt':
        args.receiptPath = take(i, token);
        i += 1;
        break;
      default:
        abort('UNKNOWN_ARGUMENT', String(token).slice(0, 40));
    }
  }
  return args;
}

export async function main(argv = process.argv.slice(2), env = process.env) {
  const args = parseArgs(argv);
  if (args.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (!args.mode) abort('MODE_REQUIRED', 'choose --dry-run or --execute');

  for (const key of [
    'targetRef',
    'confirmTarget',
    'batchId',
    'confirmBatch',
    'runKind',
    'adapterPath',
    'chatPath',
    'opinionPath',
    'planPath',
    'dependenciesPath',
    'authorizationPath',
  ]) {
    if (!args[key]) abort('ARGUMENT_MISSING', key);
  }
  if (args.iAuthorize !== true) {
    abort('PRODUCTION_AUTHORIZATION_FLAG_MISSING', '--i-authorize-production-import is required');
  }
  if (!PRODUCTION_CONTRACT.runKinds.includes(args.runKind)) {
    abort('RUN_KIND_INVALID', args.runKind);
  }

  setPhase('PREFLIGHT');
  assertProductionTarget(args.targetRef);
  assertProductionEnvironment({ targetRef: args.targetRef, env });
  assertBatchId(args.batchId);
  if (args.confirmTarget !== args.targetRef) {
    abort('TARGET_CONFIRMATION_MISMATCH', '--confirm-target must equal --target-ref');
  }
  if (args.confirmBatch !== args.batchId) {
    abort('BATCH_CONFIRMATION_MISMATCH', '--confirm-batch must equal --batch-id');
  }

  const dependencies = readJsonFile(args.dependenciesPath);
  verifyDependencies(dependencies);
  const authorization = readJsonFile(args.authorizationPath);
  verifyAuthorization(authorization, {
    batchId: args.batchId,
    runKind: args.runKind,
  });

  const hashes = verifyFileHashes({
    adapterPath: args.adapterPath,
    chatPath: args.chatPath,
    opinionPath: args.opinionPath,
    planPath: args.planPath,
  });
  const plan = readJsonFile(args.planPath);
  const summary = validatePlan(plan);
  const { map: authorMap, hash: authorMapHash } = loadProductionAuthorMap(args.authorMapPath);

  let priorReceipt = null;
  if (args.priorReceiptPath) {
    priorReceipt = readJsonFile(args.priorReceiptPath);
  }
  if (args.runKind === 'RUN1' && priorReceipt) {
    abort('PRIOR_RECEIPT_NOT_ALLOWED', 'RUN1 must not have a prior receipt');
  }
  if (args.runKind === 'RUN2' && !priorReceipt) {
    abort('PRIOR_RECEIPT_REQUIRED', 'RUN2 requires --prior-receipt');
  }

  const nowIso = new Date().toISOString();
  const batch = buildProductionBatch({ plan, batchId: args.batchId, authorMap, nowIso });

  const preflightEvidence = {
    target_ref_production: 'PASS',
    qa_target_rejected: 'PASS',
    environment_production: 'PASS',
    dependencies_certified: 'PASS',
    authorization_granted: 'PASS',
    authorization_flag: 'PASS',
    batch_id_format: 'PASS',
    adapter_hash_match: hashes.adapterSha256 === PRODUCTION_CONTRACT.adapterSha256 ? 'PASS' : 'FAIL',
    chat_hash_match: hashes.inputChatSha256 === PRODUCTION_CONTRACT.inputChatSha256 ? 'PASS' : 'FAIL',
    opin_empty_hash_match: hashes.inputOpinSha256 === PRODUCTION_CONTRACT.inputOpinSha256 ? 'PASS' : 'FAIL',
    plan_hash_match: hashes.planSha256 === PRODUCTION_CONTRACT.planSha256 ? 'PASS' : 'FAIL',
    row_count: summary.ids.size,
    replies_resolved: summary.replyOps.length,
    authors_null: batch.authorStats.authorsNull,
    authors_mapped: batch.authorStats.authorsMapped,
  };

  if (args.mode === 'dry-run') {
    setPhase('DRY_RUN');
    const result = runProductionDryRun({
      plan,
      batchId: args.batchId,
      authorMap,
      nowIso,
      preflightEvidence,
      transportFactory: () => {
        throw new Error('dry-run must never create a transport');
      },
    });
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return 0;
  }

  if (!args.receiptPath) abort('RECEIPT_PATH_REQUIRED', '--receipt is required for execute');
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) abort('SERVICE_ROLE_KEY_MISSING', 'SUPABASE_SERVICE_ROLE_KEY is required');

  setPhase('EXECUTE_READ');
  const transport = createProductionPostgrestTransport({
    targetRef: args.targetRef,
    serviceRoleKey,
  });
  const startedAt = new Date().toISOString();
  const pre = await transport.preSnapshot(args.batchId);

  const applied = await applyBatch({
    transport,
    batch,
    batchId: args.batchId,
    runKind: args.runKind,
    priorReceipt,
  });

  setPhase('POST_VERIFY');
  const allowedAuthorIds = Object.values(authorMap);
  const post = await verifyPostImport({
    transport,
    plan,
    batchId: args.batchId,
    pre,
    allowedAuthorIds,
  });

  setPhase('RECEIPT');
  const finishedAt = new Date().toISOString();
  const receipt = {
    executor: VERSION,
    contract_version: CONTRACT_VERSION,
    gate: 'V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1',
    run_kind: args.runKind,
    execution_mode: applied.execution_mode,
    source_dataset: 'principal500',
    import_batch_id: args.batchId,
    target_ref: args.targetRef,
    target_environment: 'PRODUCTION',
    qa_contacted: false,
    production_contacted: true,
    source_hashes: {
      adapter_sha256: hashes.adapterSha256,
      chat_sha256: hashes.inputChatSha256,
      opin_sha256: hashes.inputOpinSha256,
      runner_plan_sha256: hashes.planSha256,
      author_map_sha256: authorMapHash,
    },
    dependency_file_sha256: sha256File(args.dependenciesPath),
    authorization_file_sha256: sha256File(args.authorizationPath),
    authorization_type: authorization.authorization_type,
    prior_receipt_sha256: args.priorReceiptPath ? sha256File(args.priorReceiptPath) : null,
    started_at: startedAt,
    finished_at: finishedAt,
    result: post.verdict,
    applied,
    pre_snapshot: pre,
    post_checks: post.checks,
    post_summary: post.summary,
    post_verdict: post.verdict,
    network_calls: transport.stats.calls,
    writes: transport.stats.writes,
    write_tables: transport.stats.write_tables,
  };
  fs.writeFileSync(args.receiptPath, `${JSON.stringify(receipt, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });

  process.stdout.write(`${JSON.stringify({
    mode: 'execute',
    target_ref: args.targetRef,
    batch_id: args.batchId,
    run_kind: args.runKind,
    execution_mode: applied.execution_mode,
    applied,
    post_verdict: post.verdict,
    receipt: path.basename(args.receiptPath),
    network_calls: transport.stats.calls,
    writes: transport.stats.writes,
  }, null, 2)}\n`);

  if (post.verdict !== 'PASS') {
    process.stderr.write('POST_IMPORT_VERIFY_FAILED: execute FAILURE_AND_ROLLBACK_MATRIX.md\n');
    return 3;
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      const duringExecution = ['EXECUTE_READ', 'EXECUTE_WRITE', 'POST_VERIFY', 'RECEIPT'].includes(
        LAST_PHASE,
      );
      const writePhase = ['EXECUTE_WRITE', 'POST_VERIFY', 'RECEIPT'].includes(LAST_PHASE);
      if (error instanceof ExecutorAbort) {
        process.stderr.write(`${JSON.stringify({
          status: duringExecution ? 'ABORT_DURING_EXECUTION' : 'ABORT_BEFORE_NETWORK',
          phase: LAST_PHASE,
          code: error.code,
          detail: error.detail,
          remote_execution: duringExecution,
          production_write_attempted: writePhase,
          manual_review_required: writePhase,
          qa_changed: false,
          production_changed: writePhase ? 'POSSIBLY_CHANGED_REQUIRES_MANUAL_REVIEW' : false,
        }, null, 2)}\n`);
        process.exitCode = 78;
        return;
      }
      process.stderr.write(`${JSON.stringify({
        status: duringExecution ? 'ERROR_DURING_EXECUTION' : 'ERROR',
        phase: LAST_PHASE,
        code: 'UNEXPECTED',
        detail: String(error && error.message ? error.message : error).slice(0, 200),
        remote_execution: duringExecution,
      }, null, 2)}\n`);
      process.exitCode = 1;
    },
  );
}
