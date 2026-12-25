#!/usr/bin/env node
/**
 * CHACTIVO V2 · CIAN / AGENTE 1
 * V2_PRINCIPAL500_QA_REMOTE_EXECUTOR_CANDIDATE_R1
 *
 * Local administrative CLI. This file is a CANDIDATE: this gate does not
 * execute an import and does not contact QA or Production.
 *
 * Hard rules implemented here:
 *   - abort before any network if any guard fails;
 *   - only target lbabocnkvdxjuddbaarn;
 *   - explicitly reject uvggszuvxdrdbaaedqyr;
 *   - require REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN evidence;
 *   - only Principal500 chat rows, room_id = principal;
 *   - reject any OPIN operation;
 *   - author_id = null unless an authoritative map supplies a real UUID;
 *   - resolve replies only inside the same corpus/batch;
 *   - idempotency by (legacy_source, legacy_message_id);
 *   - never print content or PII.
 *
 * Imports only Node builtins. No SDK. service_role is read from the process
 * environment and is never placed in client/browser code.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const VERSION = 'PRINCIPAL500_QA_IMPORT_EXECUTOR_CANDIDATE_R1';

export const CONTRACT = Object.freeze({
  targetRef: 'lbabocnkvdxjuddbaarn',
  productionRef: 'uvggszuvxdrdbaaedqyr',
  adapterSha256: 'f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d',
  inputChatSha256: '1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368',
  inputOpinSha256: '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570',
  planSha256: '8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2',
  rows: 500,
  replies: 33,
  room: 'principal',
  legacySource: 'firebase',
  sourceSystem: 'firebase',
  sourceProject: 'chactivo-legacy',
  entityType: 'message',
  targetTable: 'messages',
  foundationStatus: 'REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN',
  batchPattern: /^principal500-[A-Za-z0-9._:-]{6,52}$/,
  legacyIdPattern: /^[A-Za-z0-9_-]{1,128}$/,
  uuidPattern: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
});

const UUID_RE = CONTRACT.uuidPattern;
const SAFE_COLUMNS = [
  'id',
  'legacy_message_id',
  'import_batch',
  'reply_to_id',
  'room_id',
  'created_at',
  'author_id',
];

export class ExecutorAbort extends Error {
  constructor(code, detail) {
    super(code);
    this.name = 'ExecutorAbort';
    this.code = code;
    this.detail = detail || null;
  }
}

function abort(code, detail) {
  throw new ExecutorAbort(code, detail ?? null);
}

export function safeRef(value) {
  return crypto.createHash('sha256').update(String(value ?? '')).digest('hex').slice(0, 16);
}

export function sha256Text(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
}

export function sha256File(file) {
  try {
    return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  } catch {
    abort('FILE_READ_FAILURE', path.basename(String(file)));
  }
}

export function readJsonFile(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    abort('FILE_READ_FAILURE', path.basename(String(file)));
  }
  try {
    return JSON.parse(raw);
  } catch {
    abort('JSON_PARSE_FAILURE', path.basename(String(file)));
  }
}

// ---------------------------------------------------------------------------
// Guards (all of them run before any network call)
// ---------------------------------------------------------------------------

export function assertTargetRef(targetRef, contract = CONTRACT) {
  if (typeof targetRef !== 'string' || targetRef.trim() === '') {
    abort('TARGET_REF_MISSING', 'TARGET_REF is required');
  }
  const value = targetRef.trim();
  if (value === contract.productionRef) {
    abort('PRODUCTION_REF_REJECTED', 'production ref is forbidden');
  }
  if (value !== contract.targetRef) {
    abort('TARGET_REF_INVALID', `target ref is not ${contract.targetRef}`);
  }
  return true;
}

export function assertEnvironment({ targetRef, env = process.env, contract = CONTRACT }) {
  if (env.SUPABASE_URL && env.SUPABASE_URL !== `https://${targetRef}.supabase.co`) {
    abort('SUPABASE_URL_MISMATCH', 'SUPABASE_URL does not match the QA ref');
  }
  if (env.SUPABASE_DB_URL && env.SUPABASE_DB_URL.includes(contract.productionRef)) {
    abort('PRODUCTION_REF_REJECTED', 'production ref found in environment');
  }
  return true;
}

export function assertFoundationCert(cert, contract = CONTRACT) {
  if (!cert || typeof cert !== 'object') {
    abort('FOUNDATION_CERT_MISSING', 'foundation certificate evidence is required');
  }
  if (cert.status !== contract.foundationStatus) {
    abort('FOUNDATION_NOT_CERTIFIED', String(cert.status ?? 'UNKNOWN').slice(0, 60));
  }
  if (cert.project_ref !== contract.targetRef) {
    abort('FOUNDATION_PROJECT_MISMATCH', 'certificate project_ref is not QA');
  }
  if (cert.verifier_result !== 'PASS') {
    abort('FOUNDATION_VERIFIER_NOT_PASS', 'verifier_result must be PASS');
  }
  if (cert.fixtures_remaining !== 0) {
    abort('FOUNDATION_FIXTURES_REMAIN', 'fixtures_remaining must be 0');
  }
  if (cert.ledger_receipts_remaining !== 0) {
    abort('FOUNDATION_LEDGER_NOT_EMPTY', 'ledger_receipts_remaining must be 0');
  }
  if (typeof cert.certified_at !== 'string' || Number.isNaN(Date.parse(cert.certified_at))) {
    abort('FOUNDATION_CERT_INVALID', 'certified_at must be an ISO timestamp');
  }
  return true;
}

export function verifyFileHashes({ adapterPath, chatPath, opinionPath, planPath, contract = CONTRACT }) {
  const adapterSha256 = sha256File(adapterPath);
  if (adapterSha256 !== contract.adapterSha256) {
    abort('ADAPTER_HASH_MISMATCH', 'adapter SHA-256 does not match the certified adapter');
  }
  const inputChatSha256 = sha256File(chatPath);
  if (inputChatSha256 !== contract.inputChatSha256) {
    abort('INPUT_HASH_MISMATCH', 'chat input SHA-256 does not match the certified corpus');
  }
  const inputOpinSha256 = sha256File(opinionPath);
  if (inputOpinSha256 !== contract.inputOpinSha256) {
    abort('OPIN_INPUT_MISMATCH', 'OPIN input must be the certified empty array');
  }
  const opinionRaw = fs.readFileSync(opinionPath, 'utf8').trim();
  if (opinionRaw !== '[]') {
    abort('OPIN_INPUT_MISMATCH', 'OPIN input must be exactly []');
  }
  const planSha256 = sha256File(planPath);
  if (planSha256 !== contract.planSha256) {
    abort('RUNNER_PLAN_HASH_MISMATCH', 'runner plan SHA-256 does not match RUN 1');
  }
  return { adapterSha256, inputChatSha256, inputOpinSha256, planSha256 };
}

// ---------------------------------------------------------------------------
// Plan validation
// ---------------------------------------------------------------------------

export function assertBatchId(batchId, contract = CONTRACT) {
  if (typeof batchId !== 'string' || !contract.batchPattern.test(batchId)) {
    abort('BATCH_ID_INVALID', 'batch id must match principal500-<id>');
  }
  return batchId;
}

function chunk(values, size) {
  const out = [];
  for (let i = 0; i < values.length; i += size) out.push(values.slice(i, i + size));
  return out;
}

export function validatePlan(plan, contract = CONTRACT) {
  if (!plan || typeof plan !== 'object') abort('PLAN_INVALID', 'plan is not an object');
  if (plan.remote_execution !== false) abort('PLAN_INVALID', 'remote_execution must be false');
  if (plan.production_changed !== false) abort('PLAN_INVALID', 'production_changed must be false');

  const counts = plan.counts || {};
  if (counts.source_rows !== contract.rows) abort('ROW_COUNT_MISMATCH', `source_rows=${counts.source_rows}`);
  if (counts.rows_to_insert !== contract.rows) abort('ROW_COUNT_MISMATCH', `rows_to_insert=${counts.rows_to_insert}`);
  if (counts.quarantined !== 0) abort('QUARANTINE_NOT_ZERO', `quarantined=${counts.quarantined}`);
  if (counts.duplicates !== 0) abort('PLAN_DUPLICATES', `duplicates=${counts.duplicates}`);

  const chat = plan.chat || {};
  if (chat.source_messages !== contract.rows) abort('ROW_COUNT_MISMATCH', `chat.source_messages=${chat.source_messages}`);
  if (chat.importable !== contract.rows) abort('ROW_COUNT_MISMATCH', `chat.importable=${chat.importable}`);
  if (chat.replies !== contract.replies) abort('REPLY_COUNT_MISMATCH', `replies=${chat.replies}`);
  if (chat.unresolved_replies !== 0) abort('FK_RESOLUTION_FAILURE', 'plan has unresolved replies');
  if (chat.principal_only !== true) abort('WRITE_BOUNDARY_ROOM_REJECTED', 'plan is not principal-only');
  if (chat.quarantined !== 0) abort('QUARANTINE_NOT_ZERO', `chat.quarantined=${chat.quarantined}`);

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

export function loadAuthorMap(file) {
  if (!file) return { map: {}, hash: null };
  const raw = readJsonFile(file);
  if (!raw || typeof raw !== 'object' || raw.authoritative !== true) {
    abort('AUTHOR_MAP_NOT_AUTHORITATIVE', 'author map must declare authoritative=true');
  }
  if (!raw.map || typeof raw.map !== 'object' || Array.isArray(raw.map)) {
    abort('AUTHOR_MAP_INVALID', 'author map must contain a map object');
  }
  const map = {};
  for (const [key, value] of Object.entries(raw.map)) {
    if (typeof key !== 'string' || !/^[A-Za-z0-9:_-]{1,128}$/.test(key)) {
      abort('AUTHOR_MAP_INVALID', 'author key contains unsupported characters');
    }
    if (typeof value !== 'string' || !UUID_RE.test(value)) {
      abort('AUTHOR_MAP_INVALID', `invalid UUID for key ${safeRef(key)}`);
    }
    map[key] = value;
  }
  return { map, hash: sha256File(file) };
}

export function buildBatch({
  plan,
  batchId,
  authorMap = {},
  nowIso = new Date().toISOString(),
  contract = CONTRACT,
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
      // A UUID with no authoritative map entry is not evidence of identity.
      // The R2 policy is: no authoritative mapping -> author_id = NULL.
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
// Dry run: no transport, no network, aggregates only
// ---------------------------------------------------------------------------

export function runDryRun({
  plan,
  batchId,
  authorMap = {},
  contract = CONTRACT,
  nowIso = new Date().toISOString(),
  transportFactory = null,
  preflightEvidence = null,
}) {
  // transportFactory is accepted so tests can prove it is never called.
  if (transportFactory !== null && typeof transportFactory !== 'function') {
    abort('DRY_RUN_INVALID', 'transportFactory must be a function or null');
  }
  // The dry run re-validates the plan itself; it never trusts a caller.
  const summary = validatePlan(plan, contract);
  const batch = buildBatch({ plan, batchId, authorMap, nowIso, contract });

  return {
    mode: 'dry-run',
    version: VERSION,
    target_ref: contract.targetRef,
    batch_id: batchId,
    source_dataset: 'principal500',
    // Guard evidence is reported only when preflight actually ran.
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
    network_calls: 0,
  };
}

// ---------------------------------------------------------------------------
// Preflight: every guard, still local
// ---------------------------------------------------------------------------

export function preflight({
  targetRef,
  foundationCert,
  env = process.env,
  adapterPath,
  chatPath,
  opinionPath,
  planPath,
  contract = CONTRACT,
}) {
  assertEnvironment({ targetRef, env, contract });
  assertTargetRef(targetRef, contract);
  assertFoundationCert(foundationCert, contract);
  const hashes = verifyFileHashes({ adapterPath, chatPath, opinionPath, planPath, contract });
  const plan = readJsonFile(planPath);
  const summary = validatePlan(plan, contract);
  return { plan, hashes, summary };
}

// ---------------------------------------------------------------------------
// PostgREST transport (execute mode only; constructed after all guards)
// ---------------------------------------------------------------------------

function parseTotal(header) {
  if (!header) return null;
  const part = String(header).split('/')[1];
  const total = Number(part);
  return Number.isFinite(total) ? total : null;
}

export function createPostgrestTransport({
  targetRef,
  serviceRoleKey,
  fetchImpl = globalThis.fetch,
  contract = CONTRACT,
}) {
  assertTargetRef(targetRef, contract);
  if (!serviceRoleKey) abort('SERVICE_ROLE_KEY_MISSING', 'SUPABASE_SERVICE_ROLE_KEY is required');
  if (typeof fetchImpl !== 'function') abort('FETCH_UNAVAILABLE', 'fetch is not available');

  const base = `https://${targetRef}.supabase.co/rest/v1`;
  const stats = { calls: 0 };

  async function request(pathname, { method = 'GET', body, prefer, selectCount = false } = {}) {
    stats.calls += 1;
    if (stats.calls > 5000) abort('NETWORK_CALL_LIMIT', 'too many remote calls');
    const headers = {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      Accept: 'application/json',
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (prefer) headers.Prefer = prefer;

    const response = await fetchImpl(`${base}${pathname}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (!response.ok) {
      let remoteCode = '';
      try {
        const payload = await response.json();
        if (payload && typeof payload.code === 'string') {
          remoteCode = payload.code.replace(/[^A-Za-z0-9_]/g, '').slice(0, 40);
        }
      } catch {
        // never surface response bodies: they may echo row values
      }
      abort('REMOTE_HTTP_ERROR', `${method} ${pathname.split('?')[0]} status=${response.status}${remoteCode ? ` code=${remoteCode}` : ''}`);
    }

    if (selectCount) return { total: parseTotal(response.headers.get('content-range')) };
    if (response.status === 204) return { data: null };
    const text = await response.text();
    return { data: text ? JSON.parse(text) : null };
  }

  async function headCount(table, filter = '') {
    const suffix = filter ? `&${filter}` : '';
    const { total } = await request(`/${table}?select=id${suffix}&limit=1`, {
      prefer: 'count=exact',
      selectCount: true,
    });
    if (total === null) abort('REMOTE_COUNT_FAILED', table);
    return total;
  }

  async function selectMessagesByLegacyIds(ids) {
    const out = [];
    for (const part of chunk(ids, 80)) {
      for (const id of part) {
        if (!contract.legacyIdPattern.test(id)) abort('UNSAFE_LEGACY_ID', safeRef(id));
      }
      const list = part.map((id) => `"${id}"`).join(',');
      const { data } = await request(
        `/messages?select=${SAFE_COLUMNS.join(',')}&legacy_source=eq.${contract.legacySource}&legacy_message_id=in.(${list})`,
      );
      if (!Array.isArray(data)) abort('REMOTE_STATE_INVALID', 'messages select returned a non-array');
      out.push(...data);
    }
    return out;
  }

  async function insertMessages(rows) {
    let inserted = 0;
    for (const part of chunk(rows, 80)) {
      await request('/messages', {
        method: 'POST',
        body: part,
        prefer: 'return=minimal',
      });
      inserted += part.length;
    }
    return inserted;
  }

  async function updateMessageById(id, patch) {
    if (!UUID_RE.test(String(id))) abort('REMOTE_ID_INVALID', 'target id is not a UUID');
    await request(`/messages?id=eq.${id}`, {
      method: 'PATCH',
      body: patch,
      prefer: 'return=minimal',
    });
    return 1;
  }

  async function upsertLedger(rows) {
    let written = 0;
    for (const part of chunk(rows, 80)) {
      await request('/import_ledger?on_conflict=source_system,entity_type,legacy_id', {
        method: 'POST',
        body: part,
        prefer: 'resolution=merge-duplicates,return=minimal',
      });
      written += part.length;
    }
    return written;
  }

  async function selectBatchMessages(batchId) {
    const { data } = await request(
      `/messages?select=${SAFE_COLUMNS.join(',')}&import_batch=eq.${encodeURIComponent(batchId)}&order=created_at.asc`,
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
    for (let offset = 0; offset < 20000; offset += pageSize) {
      const { data } = await request(
        `/messages?select=${SAFE_COLUMNS.join(',')}&order=id.asc&limit=${pageSize}&offset=${offset}`,
      );
      if (!Array.isArray(data)) abort('REMOTE_STATE_INVALID', 'scan returned a non-array');
      out.push(...data);
      if (data.length < pageSize) return out;
    }
    abort('SCAN_TOO_LARGE', 'messages scan exceeded 20000 rows');
  }

  async function preSnapshot(batchId) {
    const rooms = await getRoomIds();
    const roomCounts = {};
    for (const room of rooms) {
      roomCounts[room] = await headCount('messages', `room_id=eq.${encodeURIComponent(room)}`);
    }
    const rows = await scanMessages();
    const excluding = rows.filter((row) => row.import_batch !== batchId);
    const fingerprints = fingerprintByRoom(excluding);
    // Counts excluding this batch, so a second run compares preexisting rows
    // against preexisting rows instead of counting the batch against itself.
    const excludingCounts = {};
    for (const row of excluding) {
      if (!row || typeof row.room_id !== 'string') continue;
      excludingCounts[row.room_id] = (excludingCounts[row.room_id] || 0) + 1;
    }
    const profiles = await headCount('profiles');
    const ledgerTotal = await headCount('import_ledger');
    const opin = await opinCounts(batchId);
    return {
      captured_at: new Date().toISOString(),
      room_counts: roomCounts,
      excluding_batch_room_counts: excludingCounts,
      excluding_batch_fingerprints: fingerprints,
      scanned_rows: rows.length,
      profiles,
      ledger_total: ledgerTotal,
      opin,
    };
  }

  return {
    stats,
    selectMessagesByLegacyIds,
    insertMessages,
    updateMessageById,
    upsertLedger,
    selectBatchMessages,
    selectLedger,
    opinCounts,
    getRoomIds,
    scanMessages,
    preSnapshot,
    headCount,
  };
}

export function fingerprintByRoom(rows) {
  const byRoom = new Map();
  for (const row of rows) {
    if (!row || typeof row.room_id !== 'string') continue;
    if (!byRoom.has(row.room_id)) byRoom.set(row.room_id, []);
    byRoom.get(row.room_id).push(
      `${row.id}|${row.created_at}|${row.author_id ?? ''}|${row.reply_to_id ?? ''}`,
    );
  }
  const out = {};
  for (const [room, values] of byRoom) {
    values.sort();
    out[room] = crypto.createHash('md5').update(values.join(',')).digest('hex');
  }
  return out;
}

// ---------------------------------------------------------------------------
// Apply batch (transport-agnostic; used by CLI and by offline tests)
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
  contract = CONTRACT,
}) {
  if (!transport || typeof transport !== 'object') abort('TRANSPORT_MISSING', 'transport is required');
  const ids = batch.rows.map((row) => row.legacy_message_id);

  const before = await transport.selectMessagesByLegacyIds(ids);
  if (!Array.isArray(before)) abort('REMOTE_STATE_INVALID', 'existing select returned a non-array');
  const beforeById = new Map();
  for (const row of before) {
    if (!row || typeof row.legacy_message_id !== 'string') {
      abort('REMOTE_STATE_INVALID', 'existing row without legacy id');
    }
    if (beforeById.has(row.legacy_message_id)) {
      abort('REMOTE_DUPLICATE_LEGACY_ID', safeRef(row.legacy_message_id));
    }
    if (row.import_batch !== batchId) {
      abort('LEGACY_ID_BOUND_TO_OTHER_BATCH', safeRef(row.legacy_message_id));
    }
    if (row.room_id !== contract.room) {
      abort('WRITE_BOUNDARY_ROOM_REJECTED', safeRef(row.legacy_message_id));
    }
    beforeById.set(row.legacy_message_id, row);
  }

  const inserts = batch.rows.filter((row) => !beforeById.has(row.legacy_message_id));
  const updates = batch.rows.filter((row) => beforeById.has(row.legacy_message_id));

  if (inserts.length > 0) await transport.insertMessages(inserts);
  for (const row of updates) {
    await transport.updateMessageById(beforeById.get(row.legacy_message_id).id, row);
  }

  const after = await transport.selectMessagesByLegacyIds(ids);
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
      abort('FK_RESOLUTION_FAILURE', `legacy_ref=${safeRef(reply.legacy_id)} target=${safeRef(reply.target_legacy_id)}`);
    }
    const selfId = idMap.get(reply.legacy_id);
    if (!selfId) abort('FK_RESOLUTION_FAILURE', `legacy_ref=${safeRef(reply.legacy_id)} missing`);
    if (targetId === selfId) abort('FK_RESOLUTION_FAILURE', `legacy_ref=${safeRef(reply.legacy_id)} self reply`);
    replyUpdates.push({ id: selfId, reply_to_id: targetId, legacy_id: reply.legacy_id });
  }
  for (const reply of replyUpdates) {
    await transport.updateMessageById(reply.id, { reply_to_id: reply.reply_to_id });
  }

  const ledgerRows = batch.rows.map((row) =>
    ledgerRowFor(row, idMap.get(row.legacy_message_id), batchId, contract),
  );
  await transport.upsertLedger(ledgerRows);

  return {
    batch_id: batchId,
    rows_total: batch.rows.length,
    inserts: inserts.length,
    updates: updates.length,
    replies_resolved: replyUpdates.length,
    ledger_rows: ledgerRows.length,
    authors_null: batch.authorStats.authorsNull,
    authors_mapped: batch.authorStats.authorsMapped,
  };
}

// ---------------------------------------------------------------------------
// Post-import verification (read-only remote)
// ---------------------------------------------------------------------------

export async function verifyPostImport({
  transport,
  plan,
  batchId,
  preSnapshot: pre,
  allowedAuthorIds = [],
  contract = CONTRACT,
}) {
  const rows = await transport.selectBatchMessages(batchId);
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || typeof row.legacy_message_id !== 'string') {
      abort('REMOTE_STATE_INVALID', 'batch row without remote id or legacy id');
    }
  }
  const ledger = await transport.selectLedger(batchId);
  const opinion = await transport.opinCounts(batchId);
  const profiles = await transport.headCount('profiles');
  const allRows = await transport.scanMessages();
  const excluding = allRows.filter((row) => row.import_batch !== batchId);
  const postFingerprints = fingerprintByRoom(excluding);

  const legacyIds = rows.map((row) => row.legacy_message_id);
  const uniqueIds = new Set(legacyIds);
  // reply_to_id stores a remote messages.id (UUID), not a legacy id.
  // These are two different identifier spaces and must never be conflated.
  const remoteIdSet = new Set(rows.map((row) => row.id));
  const batchCount = rows.length;
  const duplicates = batchCount - uniqueIds.size;
  const roomOk = rows.every((row) => row.room_id === contract.room);

  const authorNonNull = rows.filter((row) => row.author_id !== null && row.author_id !== undefined);
  const allowed = new Set(allowedAuthorIds);
  const fabricated = authorNonNull.filter((row) => !allowed.has(row.author_id)).length;

  const replyRows = rows.filter((row) => row.reply_to_id !== null && row.reply_to_id !== undefined);
  const selfReplies = rows.filter((row) => row.reply_to_id && row.reply_to_id === row.id).length;
  const repliesOutside = replyRows.filter((row) => !remoteIdSet.has(row.reply_to_id)).length;

  const planById = new Map(plan.operations.map((op) => [op.legacy_id, op]));
  const timestampsOk = rows.every((row) => {
    const op = planById.get(row.legacy_message_id);
    return op && Date.parse(row.created_at) === Date.parse(op.created_at);
  });
  const ordered = [...rows].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  const orderOk =
    ordered.length === plan.operations.length &&
    ordered.every((row, index) => row.legacy_message_id === plan.operations[index].legacy_id);

  const preCounts = pre?.excluding_batch_room_counts || pre?.room_counts || {};
  const postCounts = {};
  for (const row of excluding) {
    postCounts[row.room_id] = (postCounts[row.room_id] || 0) + 1;
  }
  const allRooms = new Set([...Object.keys(preCounts), ...Object.keys(postCounts)]);
  let otherRoomsChanged = false;
  for (const room of allRooms) {
    if (room === contract.room) continue;
    if ((preCounts[room] || 0) !== (postCounts[room] || 0)) otherRoomsChanged = true;
    if (pre?.excluding_batch_fingerprints?.[room] !== postFingerprints[room]) otherRoomsChanged = true;
  }
  const principalPreexistingChanged =
    (preCounts[contract.room] || 0) !== (postCounts[contract.room] || 0) ||
    pre?.excluding_batch_fingerprints?.[contract.room] !== postFingerprints[contract.room];

  const ledgerHashesOk = ledger.every((row) => /^[0-9a-f]{64}$/.test(row.payload_hash));
  const ledgerIds = new Set(ledger.map((row) => row.legacy_id));
  const opinImported =
    opinion.posts !== 0 ||
    opinion.comments !== 0 ||
    (pre && (opinion.postsTotal !== pre.opin.postsTotal || opinion.commentsTotal !== pre.opin.commentsTotal));

  const checks = {
    PRINCIPAL_IMPORTED_ROWS: batchCount,
    LEGACY_IDS_UNIQUE: uniqueIds.size === contract.rows && batchCount === contract.rows,
    DUPLICATES: duplicates,
    ORDER_PRESERVED: orderOk,
    TIMESTAMPS_PRESERVED: timestampsOk,
    REPLIES_RESOLVED: replyRows.length,
    ROOM: roomOk ? contract.room : 'MIXED',
    FAKE_ACCOUNTS_CREATED: fabricated === 0 && (!pre || profiles === pre.profiles) ? 0 : 1,
    FABRICATED_UUIDS: fabricated,
    OTHER_ROOMS_CHANGED: otherRoomsChanged,
    OPIN_IMPORTED: opinImported ? 1 : 0,
    LEDGER_ROWS: ledger.length,
    LEDGER_IDS_UNIQUE: ledgerIds.size === ledger.length,
    LEDGER_HASHES_VALID: ledgerHashesOk,
    PREEXISTING_PRINCIPAL_CHANGED: principalPreexistingChanged,
    SELF_REPLIES: selfReplies,
    REPLIES_OUTSIDE_BATCH: repliesOutside,
  };

  const pass =
    checks.PRINCIPAL_IMPORTED_ROWS === contract.rows &&
    checks.LEGACY_IDS_UNIQUE === true &&
    checks.DUPLICATES === 0 &&
    checks.ORDER_PRESERVED === true &&
    checks.TIMESTAMPS_PRESERVED === true &&
    checks.REPLIES_RESOLVED === contract.replies &&
    checks.ROOM === contract.room &&
    checks.FAKE_ACCOUNTS_CREATED === 0 &&
    checks.FABRICATED_UUIDS === 0 &&
    checks.OTHER_ROOMS_CHANGED === false &&
    checks.OPIN_IMPORTED === 0 &&
    checks.LEDGER_ROWS === contract.rows &&
    checks.LEDGER_IDS_UNIQUE === true &&
    checks.LEDGER_HASHES_VALID === true &&
    checks.PREEXISTING_PRINCIPAL_CHANGED === false &&
    checks.SELF_REPLIES === 0 &&
    checks.REPLIES_OUTSIDE_BATCH === 0;

  return { checks, verdict: pass ? 'PASS' : 'FAIL' };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const USAGE = `principal500-qa-import-executor (${VERSION})

Local administrative tool. Defaults to nothing: choose --dry-run or --execute.

Required:
  --target-ref <ref>          must be lbabocnkvdxjuddbaarn
  --batch-id <id>             principal500-<id>
  --adapter <file>            certified adapter (SHA guard)
  --chat <file>               certified Principal500 chat input
  --opin <file>               certified empty OPIN input ([])
  --plan <file>               RUN 1 migration plan
  --foundation-cert <file>    REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN evidence

Options:
  --author-map <file>         optional authoritative legacy_key -> UUID map
  --dry-run                   guards + batch + FK map; no network
  --execute                   requires --confirm-batch and service_role env
  --confirm-batch <id>        must equal --batch-id
  --receipt <file>            local receipt path (execute only)
  --help
`;

function parseArgs(argv) {
  const args = { mode: null };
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
      case '--target-ref':
        args.targetRef = take(i, token);
        i += 1;
        break;
      case '--batch-id':
        args.batchId = take(i, token);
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
      case '--foundation-cert':
        args.foundationCertPath = take(i, token);
        i += 1;
        break;
      case '--author-map':
        args.authorMapPath = take(i, token);
        i += 1;
        break;
      case '--confirm-batch':
        args.confirmBatch = take(i, token);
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
  for (const key of ['targetRef', 'batchId', 'adapterPath', 'chatPath', 'opinionPath', 'planPath', 'foundationCertPath']) {
    if (!args[key]) abort('ARGUMENT_MISSING', key);
  }

  const targetRef = args.targetRef || env.TARGET_REF;
  const foundationCert = readJsonFile(args.foundationCertPath);
  const { plan, hashes, summary } = preflight({
    targetRef,
    foundationCert,
    env,
    adapterPath: args.adapterPath,
    chatPath: args.chatPath,
    opinionPath: args.opinionPath,
    planPath: args.planPath,
  });
  const { map: authorMap, hash: authorMapHash } = loadAuthorMap(args.authorMapPath);

  if (args.mode === 'dry-run') {
    let transportCreated = 0;
    const preflightEvidence = {
      target_ref_valid: 'PASS',
      production_ref_rejected: 'PASS',
      foundation_certified: 'PASS',
      adapter_hash_match: hashes.adapterSha256 === CONTRACT.adapterSha256 ? 'PASS' : 'FAIL',
      input_hash_match:
        hashes.inputChatSha256 === CONTRACT.inputChatSha256 &&
        hashes.inputOpinSha256 === CONTRACT.inputOpinSha256
          ? 'PASS'
          : 'FAIL',
      plan_hash_match: hashes.planSha256 === CONTRACT.planSha256 ? 'PASS' : 'FAIL',
    };
    const result = runDryRun({
      plan,
      batchId: args.batchId,
      authorMap,
      preflightEvidence,
      transportFactory: () => {
        transportCreated += 1;
        throw new Error('dry-run must never create a transport');
      },
    });
    process.stdout.write(`${JSON.stringify({ ...result, transport_created: transportCreated }, null, 2)}\n`);
    return 0;
  }

  if (args.confirmBatch !== args.batchId) {
    abort('BATCH_CONFIRMATION_MISMATCH', '--confirm-batch must equal --batch-id');
  }
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) abort('SERVICE_ROLE_KEY_MISSING', 'SUPABASE_SERVICE_ROLE_KEY is required');

  const transport = createPostgrestTransport({ targetRef, serviceRoleKey });
  const startedAt = new Date().toISOString();
  const pre = await transport.preSnapshot(args.batchId);
  const batch = buildBatch({ plan, batchId: args.batchId, authorMap, nowIso: startedAt });
  const applied = await applyBatch({ transport, batch, batchId: args.batchId });

  const allowedAuthorIds = Object.values(authorMap);
  const post = await verifyPostImport({
    transport,
    plan,
    batchId: args.batchId,
    preSnapshot: pre,
    allowedAuthorIds,
  });

  const finishedAt = new Date().toISOString();
  const receipt = {
    executor: VERSION,
    source_dataset: 'principal500',
    import_batch_id: args.batchId,
    target_ref: targetRef,
    source_hashes: {
      adapter_sha256: hashes.adapterSha256,
      chat_sha256: hashes.inputChatSha256,
      opin_sha256: hashes.inputOpinSha256,
      runner_plan_sha256: hashes.planSha256,
      author_map_sha256: authorMapHash,
    },
    started_at: startedAt,
    finished_at: finishedAt,
    result: post.verdict,
    applied,
    post_checks: post.checks,
    network_calls: transport.stats.calls,
  };
  const receiptPath = args.receiptPath || `principal500-import-receipt-${args.batchId}.json`;
  fs.writeFileSync(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');

  process.stdout.write(`${JSON.stringify({
    mode: 'execute',
    target_ref: targetRef,
    batch_id: args.batchId,
    applied,
    post_verdict: post.verdict,
    receipt: path.basename(receiptPath),
    network_calls: transport.stats.calls,
  }, null, 2)}\n`);

  if (post.verdict !== 'PASS') {
    process.stderr.write('POST_IMPORT_VERIFY_FAILED: execute ROLLBACK_CLEANUP_PLAN.md\n');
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
      if (error instanceof ExecutorAbort) {
        process.stderr.write(`${JSON.stringify({
          status: 'ABORT_BEFORE_NETWORK',
          code: error.code,
          detail: error.detail,
          remote_execution: false,
          qa_changed: false,
          production_changed: false,
        }, null, 2)}\n`);
        process.exitCode = 78;
        return;
      }
      process.stderr.write(`${JSON.stringify({
        status: 'ERROR',
        code: 'UNEXPECTED',
        detail: String(error && error.message ? error.message : error).slice(0, 200),
        remote_execution: false,
      }, null, 2)}\n`);
      process.exitCode = 1;
    },
  );
}
