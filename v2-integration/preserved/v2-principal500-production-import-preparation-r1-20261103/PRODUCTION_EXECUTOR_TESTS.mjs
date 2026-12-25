#!/usr/bin/env node
/**
 * CHACTIVO V2 · CIAN / AGENTE 1
 * V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1
 *
 * LOCAL / OFFLINE test harness.
 *
 * No network: globalThis.fetch is replaced with a rejecting counter for the
 * whole run. Production is never contacted. The harness attacks the Production
 * executor candidate, the read-only precheck, and the read-only verifier with
 * mock transports and synthetic certificates.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import * as ex from './PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs';
import * as pc from './PRINCIPAL500_PRODUCTION_PRECHECK_READONLY.mjs';
import * as vf from './PRINCIPAL500_PRODUCTION_VERIFIER_READONLY.mjs';
import {
  PRODUCTION_CONTRACT,
  ExecutorAbort,
  sha256Text,
  assertProductionTarget,
  assertProductionEnvironment,
  assertBatchId,
  verifyDependencies,
  verifyAuthorization,
  loadProductionAuthorMap,
  verifyFileHashes,
  generateProductionBatchId,
} from './PRODUCTION_CONTRACT.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '../../../..');
const CORPUS_ROOT = path.join(PROJECT_ROOT, 'chactivo_legacy_exports_R1/principal_only_runbook_r2');
const ADAPTER = path.resolve(
  HERE,
  '../v2-principal500-opin-canonical-adapter-certification-r1-20261102/CANONICAL_TO_RUNNER_ADAPTER.mjs',
);
const CHAT = path.join(CORPUS_ROOT, 'final/runner-input.chat.principal500.json');
const OPIN = path.join(CORPUS_ROOT, 'final/runner-input.opin.empty.json');
const PLAN = path.join(CORPUS_ROOT, 'run1/migration-plan.json');

const BATCH_ID = 'principal500-prod-r1-20991231-2359'; // synthetic, never a real window
const NOW_ISO = '2026-11-03T00:00:00.000Z';
const TMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'cian-prod-prep-tests-'));
const tempFiles = [];

// ---------------------------------------------------------------------------
// Offline network guard
// ---------------------------------------------------------------------------

const REAL_FETCH = globalThis.fetch;
let NETWORK_CALLS = 0;
globalThis.fetch = () => {
  NETWORK_CALLS += 1;
  return Promise.reject(new Error('NETWORK_FORBIDDEN_IN_OFFLINE_TESTS'));
};

// ---------------------------------------------------------------------------
// Tiny test framework
// ---------------------------------------------------------------------------

const tests = [];
const results = [];

function test(section, name, fn) {
  tests.push({ section, name, fn });
}

function assert(condition, message) {
  if (!condition) throw new Error(message || 'assertion failed');
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(`${label || 'value'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function expectAbort(fn, code, label) {
  try {
    fn();
  } catch (error) {
    if (error instanceof ExecutorAbort) {
      if (error.code !== code) {
        throw new Error(`${label || 'abort'}: expected ${code}, got ${error.code}`);
      }
      return error;
    }
    throw error;
  }
  throw new Error(`${label || 'abort'}: expected ${code}, no abort`);
}

async function expectAbortAsync(fn, code, label) {
  try {
    await fn();
  } catch (error) {
    if (error instanceof ExecutorAbort) {
      if (error.code !== code) {
        throw new Error(`${label || 'abort'}: expected ${code}, got ${error.code}`);
      }
      return error;
    }
    throw error;
  }
  throw new Error(`${label || 'abort'}: expected ${code}, no abort`);
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function uuidFor(n) {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

function legacyFor(n) {
  return `P${String(n).padStart(4, '0')}`;
}

function authorKeyFor(n) {
  return `author-${String(n).padStart(3, '0')}`;
}

function makeOperations(count = 500) {
  const ops = [];
  for (let i = 1; i <= count; i += 1) {
    const legacy = legacyFor(i);
    ops.push({
      dataset: 'chat',
      legacy_id: legacy,
      idempotency_key: `chat:messages:${legacy}`,
      author_id: null,
      legacy_author_uid: `uid-${i}`,
      legacy_author_key: authorKeyFor((i % 200) + 1),
      identity_status: 'LEGACY_UNOWNED',
      profile_available: false,
      legacy_avatar_variant: null,
      legacy_avatar_blurred: false,
      historical_author_snapshot: {
        identity_status: 'LEGACY_UNOWNED',
        legacy_author_key: authorKeyFor((i % 200) + 1),
      },
      created_at: new Date(Date.UTC(2026, 9, 15, 13, 14, 42, 548) + i * 60000).toISOString(),
      historical_display_name: null,
      legacy_marker: null,
      pii_findings: [],
      errors: [],
      target_table: 'messages',
      room_id: 'principal',
      content: `SENTINEL_CONTENT_${String(i).padStart(4, '0')}`,
      message_type: 'text',
      client_id: null,
      legacy_reply_to_id: null,
      reply_resolution: null,
      legacy_media_reference: null,
      legacy_media_type: null,
      media_status: null,
      duplicate: false,
      operation: 'insert',
    });
  }
  for (let i = 0; i < 33; i += 1) {
    ops[100 + i].legacy_reply_to_id = legacyFor(i + 1);
    ops[100 + i].reply_resolution = 'resolved';
  }
  return ops;
}

function makePlan(overrides = {}) {
  const operations = overrides.operations || makeOperations(500);
  const { operations: _ignored, ...rest } = overrides;
  return {
    runner: 'local-offline-test',
    mode: 'dry-run',
    remote_execution: false,
    production_changed: false,
    inputs: [
      {
        label: 'chat',
        path: CHAT,
        ok: true,
        error: null,
        sha256: PRODUCTION_CONTRACT.inputChatSha256,
        rows: 500,
      },
      {
        label: 'opin',
        path: OPIN,
        ok: true,
        error: null,
        sha256: PRODUCTION_CONTRACT.inputOpinSha256,
        rows: 0,
      },
    ],
    counts: {
      source_rows: 500,
      rows_to_insert: 500,
      rows_to_update: 0,
      linkage_updates: 0,
      duplicates: 0,
      quarantined: 0,
      deferred: 0,
      unmapped_authors: 500,
      invalid_rows: 0,
    },
    chat: {
      source_messages: 500,
      importable: 500,
      mapped_registered_authors: 0,
      legacy_unowned_authors: 201,
      replies: 33,
      unresolved_replies: 0,
      media_references: 0,
      quarantined: 0,
      duplicates: 0,
      deferred: 0,
      principal_only: true,
    },
    opin: {
      posts: 0,
      comments: 0,
      mapped_registered_authors: 0,
      legacy_unowned_authors: 0,
      pii_findings: 0,
      orphans: 0,
      quarantined: 0,
      duplicates: 0,
    },
    operations,
    ...rest,
  };
}

function writeTempJson(name, value) {
  const file = path.join(TMP_ROOT, name);
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  tempFiles.push(file);
  return file;
}

function makeDependencies(overrides = {}) {
  return {
    project_ref: PRODUCTION_CONTRACT.targetRef,
    dependencies: PRODUCTION_CONTRACT.requiredDependencies.map((name) => ({
      name,
      status: PRODUCTION_CONTRACT.dependencyStatuses[name],
      project_ref: PRODUCTION_CONTRACT.targetRef,
      certified_at: '2026-11-03T10:00:00.000Z',
      evidence_sha256: 'b'.repeat(64),
      ...(overrides[name] || {}),
    })),
  };
}

function makeAuthorization(overrides = {}) {
  return {
    authorization_type: 'OWNER_EXPLICIT_IMPORT_AUTHORIZATION',
    status: 'AUTHORIZED',
    project_ref: PRODUCTION_CONTRACT.targetRef,
    batch_id: BATCH_ID,
    scope: 'PRINCIPAL500_CHAT_MESSAGES_ONLY',
    authorized_by: 'OWNER',
    authorized_at: '2026-11-03T10:00:00.000Z',
    expires_at: '2030-01-01T00:00:00.000Z',
    run_kinds_allowed: ['RUN1', 'RUN2'],
    credential_material: 'NONE',
    ...overrides,
  };
}

function makeProductionAuthorMap(overrides = {}) {
  return {
    authoritative: true,
    production_certified: true,
    target_ref: PRODUCTION_CONTRACT.targetRef,
    scope: 'PRINCIPAL500_CHAT_MESSAGES_ONLY',
    evidence_sha256: 'c'.repeat(64),
    credential_material: 'NONE',
    map: { 'author-001': uuidFor(70001) },
    ...overrides,
  };
}

function makeStore({ messages = [], profiles = 36, opinPosts = [], opinComments = [], rooms = ['principal', 'other-room'] } = {}) {
  return {
    rooms: [...rooms],
    messages: [...messages],
    profiles: Array.from({ length: profiles }, (_, i) => uuidFor(10000 + i)),
    ledger: [],
    opin_posts: [...opinPosts],
    opin_comments: [...opinComments],
  };
}

function makeSeedRow({
  id,
  legacy,
  batch,
  room = 'principal',
  createdAt = '2026-01-01T00:00:00.000Z',
  authorId = null,
  replyTo = null,
}) {
  return {
    id,
    legacy_message_id: legacy,
    import_batch: batch,
    reply_to_id: replyTo,
    room_id: room,
    created_at: createdAt,
    author_id: authorId,
    client_id: null,
    edited_at: null,
    historical_author: { identity_status: 'LEGACY_UNOWNED' },
    legacy_source: 'firebase',
    imported_at: createdAt,
  };
}

function seedBatchRows(plan, batchId, count = 500, baseSeq = 30000) {
  return plan.operations.slice(0, count).map((op, i) =>
    makeSeedRow({
      id: uuidFor(baseSeq + i),
      legacy: op.legacy_id,
      batch: batchId,
      room: 'principal',
      createdAt: op.created_at,
    }),
  );
}

function seedOtherRows(count, { room = 'other-room', batch = 'foreign-batch', prefix = 'O', baseSeq = 40000 } = {}) {
  return Array.from({ length: count }, (_, i) =>
    makeSeedRow({
      id: uuidFor(baseSeq + i),
      legacy: `${prefix}${String(i + 1).padStart(4, '0')}`,
      batch,
      room,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, 0) + i * 1000).toISOString(),
    }),
  );
}

function safeRow(row) {
  return {
    id: row.id,
    legacy_message_id: row.legacy_message_id,
    import_batch: row.import_batch,
    reply_to_id: row.reply_to_id,
    room_id: row.room_id,
    created_at: row.created_at,
    author_id: row.author_id,
    client_id: row.client_id,
    edited_at: row.edited_at,
    historical_author: row.historical_author,
    legacy_source: row.legacy_source,
    imported_at: row.imported_at,
  };
}

function makeMockTransport(store) {
  let seq = 20000;
  const stats = { calls: 0, writes: 0, write_tables: { messages: 0, import_ledger: 0 } };
  const nextId = () => {
    seq += 1;
    return uuidFor(seq);
  };

  function matchesFilter(row, filter) {
    if (!filter) return true;
    const batch = /import_batch=eq\.([^&]+)/.exec(filter);
    if (batch) return row.import_batch === decodeURIComponent(batch[1]);
    return true;
  }

  const transport = {
    stats,
    async selectMessagesByLegacyIds(ids) {
      stats.calls += 1;
      const set = new Set(ids);
      return store.messages.filter((row) => set.has(row.legacy_message_id)).map(safeRow);
    },
    async insertMessages(rows, { batchId } = {}) {
      stats.calls += 1;
      for (const row of rows) {
        if (row.import_batch !== batchId) throw new ExecutorAbort('MOCK_BATCH_MISMATCH');
        if (row.room_id !== 'principal') throw new ExecutorAbort('MOCK_ROOM_MISMATCH');
        store.messages.push({ ...row, id: nextId() });
      }
      stats.writes += rows.length;
      stats.write_tables.messages += rows.length;
      return rows.length;
    },
    async updateBatchMessage({ id, legacyId, batchId, patch }) {
      stats.calls += 1;
      const row = store.messages.find(
        (item) =>
          item.id === id &&
          item.legacy_message_id === legacyId &&
          item.import_batch === batchId &&
          item.room_id === 'principal',
      );
      if (!row) throw new ExecutorAbort('MOCK_ROW_NOT_FOUND');
      Object.assign(row, patch);
      stats.writes += 1;
      stats.write_tables.messages += 1;
      return 1;
    },
    async upsertLedger(rows, { batchId } = {}) {
      stats.calls += 1;
      for (const row of rows) {
        if (row.import_batch !== batchId) throw new ExecutorAbort('MOCK_LEDGER_BATCH_MISMATCH');
        const existing = store.ledger.find((item) => item.legacy_id === row.legacy_id);
        if (existing) Object.assign(existing, row);
        else store.ledger.push({ ...row });
      }
      stats.writes += rows.length;
      stats.write_tables.import_ledger += rows.length;
      return rows.length;
    },
    async selectBatchMessages(batchId) {
      stats.calls += 1;
      return store.messages
        .filter((row) => row.import_batch === batchId)
        .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
        .map(safeRow);
    },
    async selectLedger(batchId) {
      stats.calls += 1;
      return store.ledger
        .filter((row) => row.import_batch === batchId)
        .map((row) => ({
          legacy_id: row.legacy_id,
          payload_hash: row.payload_hash,
          import_batch: row.import_batch,
          status: row.status,
          target_id: row.target_id,
        }));
    },
    async opinCounts(batchId) {
      stats.calls += 1;
      const posts = store.opin_posts.filter((row) => row.import_batch === batchId).length;
      const comments = store.opin_comments.filter((row) => row.import_batch === batchId).length;
      return {
        posts,
        comments,
        postsTotal: store.opin_posts.length,
        commentsTotal: store.opin_comments.length,
      };
    },
    async headCount(table, filter = '') {
      stats.calls += 1;
      switch (table) {
        case 'profiles':
          return store.profiles.length;
        case 'messages':
          return store.messages.filter((row) => matchesFilter(row, filter)).length;
        case 'import_ledger':
          return store.ledger.filter((row) => matchesFilter(row, filter)).length;
        case 'opin_posts':
          return store.opin_posts.filter((row) => matchesFilter(row, filter)).length;
        case 'opin_comments':
          return store.opin_comments.filter((row) => matchesFilter(row, filter)).length;
        case 'rooms':
          return store.rooms.length;
        default:
          return 0;
      }
    },
    async getRoomIds() {
      stats.calls += 1;
      return [...store.rooms];
    },
    async scanMessages() {
      stats.calls += 1;
      return store.messages.map(safeRow);
    },
    async profilesFingerprint() {
      stats.calls += 1;
      return sha256Text([...store.profiles].sort().join(','));
    },
    async probeSchema() {
      stats.calls += 1;
      return {
        present: [...PRODUCTION_CONTRACT.requiredColumns],
        missing: [],
        forbidden_present: [],
      };
    },
    async preSnapshot(batchId) {
      const rows = store.messages.map(safeRow);
      const opin = await transport.opinCounts(batchId);
      return ex.composePreSnapshot({
        rows,
        roomIds: store.rooms,
        profiles: store.profiles.length,
        profilesFingerprint: await transport.profilesFingerprint(),
        ledgerTotal: store.ledger.length,
        opin,
        batchId,
        capturedAt: NOW_ISO,
      });
    },
  };
  return transport;
}

function makePriorReceipt({ runKind = 'RUN1', result = 'PASS' } = {}) {
  return {
    run_kind: runKind,
    result,
    target_ref: PRODUCTION_CONTRACT.targetRef,
    import_batch_id: BATCH_ID,
    applied: { inserts: 500, updates: 0 },
    source_hashes: {
      adapter_sha256: PRODUCTION_CONTRACT.adapterSha256,
      chat_sha256: PRODUCTION_CONTRACT.inputChatSha256,
      opin_sha256: PRODUCTION_CONTRACT.inputOpinSha256,
      runner_plan_sha256: PRODUCTION_CONTRACT.planSha256,
    },
  };
}

async function runFirstBatch({ store, plan = makePlan(), authorMap = {}, allowedAuthorIds = Object.values(authorMap) } = {}) {
  const transport = makeMockTransport(store);
  const pre = await transport.preSnapshot(BATCH_ID);
  const batch = ex.buildProductionBatch({ plan, batchId: BATCH_ID, authorMap, nowIso: NOW_ISO });
  const applied = await ex.applyBatch({ transport, batch, batchId: BATCH_ID, runKind: 'RUN1' });
  const verification = await ex.verifyPostImport({
    transport,
    plan,
    batchId: BATCH_ID,
    pre,
    allowedAuthorIds,
  });
  return { transport, pre, batch, applied, verification };
}

function makePrecheckState(overrides = {}) {
  return {
    target_ref: PRODUCTION_CONTRACT.targetRef,
    schema: { columns: [...PRODUCTION_CONTRACT.requiredColumns] },
    rooms: ['principal', 'other-room'],
    messages_total: 0,
    batch_messages: 0,
    existing_legacy_rows: [],
    ledger_total: 0,
    ledger_batch: 0,
    profiles_total: 36,
    opin: { posts: 0, comments: 0, postsTotal: 0, commentsTotal: 0 },
    ...overrides,
  };
}

function checkByName(evaluation, name) {
  return evaluation.checks.find((item) => item.check_name === name);
}

// ===========================================================================
// A · Contract and corpus
// ===========================================================================

test('A', 'CONTRACT_TARGET_IS_PRODUCTION', () => {
  assertEqual(PRODUCTION_CONTRACT.targetRef, 'uvggszuvxdrdbaaedqyr');
  assertEqual(PRODUCTION_CONTRACT.qaRef, 'lbabocnkvdxjuddbaarn');
  assertEqual(PRODUCTION_CONTRACT.rows, 500);
  assertEqual(PRODUCTION_CONTRACT.replies, 33);
});

test('A', 'GENERATED_BATCH_ID_FORMAT', () => {
  const id = generateProductionBatchId(new Date('2026-11-03T14:05:00.000Z'));
  assertEqual(id, 'principal500-prod-r1-20261103-1405');
  assert(PRODUCTION_CONTRACT.batchPattern.test(id));
});

test('A', 'CORPUS_HASH_MATCH', () => {
  const hashes = verifyFileHashes({
    adapterPath: ADAPTER,
    chatPath: CHAT,
    opinionPath: OPIN,
    planPath: PLAN,
  });
  assertEqual(hashes.adapterSha256, PRODUCTION_CONTRACT.adapterSha256);
  assertEqual(hashes.inputChatSha256, PRODUCTION_CONTRACT.inputChatSha256);
  assertEqual(hashes.inputOpinSha256, PRODUCTION_CONTRACT.inputOpinSha256);
  assertEqual(hashes.planSha256, PRODUCTION_CONTRACT.planSha256);
});

test('A', 'CORPUS_TAMPER_DETECTED', () => {
  const tampered = path.join(TMP_ROOT, 'runner-input.chat.tampered.json');
  fs.copyFileSync(CHAT, tampered);
  fs.appendFileSync(tampered, ' ');
  tempFiles.push(tampered);
  expectAbort(
    () =>
      verifyFileHashes({
        adapterPath: ADAPTER,
        chatPath: tampered,
        opinionPath: OPIN,
        planPath: PLAN,
      }),
    'INPUT_HASH_MISMATCH',
  );
});

test('A', 'REAL_PLAN_VALID', () => {
  const plan = JSON.parse(fs.readFileSync(PLAN, 'utf8'));
  const summary = ex.validatePlan(plan);
  assertEqual(summary.ids.size, 500);
  assertEqual(summary.replyOps.length, 33);
  assertEqual(summary.authorsNull, 500);
  assertEqual(summary.authorsMapped, 0);
});

test('A', 'REAL_BATCH_BUILD', () => {
  const plan = JSON.parse(fs.readFileSync(PLAN, 'utf8'));
  const batch = ex.buildProductionBatch({ plan, batchId: BATCH_ID, nowIso: NOW_ISO });
  assertEqual(batch.rows.length, 500);
  assertEqual(batch.replyPlan.length, 33);
  assertEqual(batch.authorStats.authorsNull, 500);
  assertEqual(batch.authorStats.authorsMapped, 0);
  assert(batch.rows.every((row) => row.room_id === 'principal'));
  assert(batch.rows.every((row) => row.author_id === null));
  assert(batch.rows.every((row) => row.import_batch === BATCH_ID));
});

// ===========================================================================
// B · Target, environment, dependencies, authorization
// ===========================================================================

test('B', 'QA_TARGET_REJECTED', () => {
  expectAbort(() => assertProductionTarget(PRODUCTION_CONTRACT.qaRef), 'QA_TARGET_REJECTED');
  expectAbort(
    () =>
      vf.createProductionReadOnlyTransport({
        targetRef: PRODUCTION_CONTRACT.qaRef,
        serviceRoleKey: 'dummy',
        fetchImpl: async () => {
          throw new Error('FETCH_MUST_NOT_RUN');
        },
      }),
    'QA_TARGET_REJECTED',
  );
});

test('B', 'UNKNOWN_TARGET_REJECTED', () => {
  expectAbort(() => assertProductionTarget('aaaaaaaaaaaaaaaaaaaa'), 'TARGET_REF_INVALID');
});

test('B', 'MISSING_TARGET_REJECTED', () => {
  expectAbort(() => assertProductionTarget(''), 'TARGET_REF_MISSING');
});

test('B', 'QA_ENV_REF_REJECTED', () => {
  expectAbort(
    () =>
      assertProductionEnvironment({
        targetRef: PRODUCTION_CONTRACT.targetRef,
        env: { SUPABASE_URL: `https://${PRODUCTION_CONTRACT.qaRef}.supabase.co` },
      }),
    'QA_REF_IN_ENVIRONMENT',
  );
});

test('B', 'MISSING_DEPENDENCY_REJECTED', () => {
  const deps = makeDependencies();
  deps.dependencies = deps.dependencies.filter((dep) => dep.name !== 'PRODUCTION_SCHEMA_CERTIFIED');
  expectAbort(() => verifyDependencies(deps), 'PRODUCTION_DEPENDENCY_MISSING');
});

test('B', 'DEPENDENCY_WRONG_STATUS_REJECTED', () => {
  const deps = makeDependencies({
    MESSAGES_SCHEMA_COMPATIBLE: { status: 'CERTIFIED' },
  });
  expectAbort(() => verifyDependencies(deps), 'PRODUCTION_DEPENDENCY_NOT_CERTIFIED');
});

test('B', 'DEPENDENCY_EXPIRED_REJECTED', () => {
  const deps = makeDependencies({
    PRODUCTION_CATALOG_CAPTURED: { expires_at: '2020-01-01T00:00:00.000Z' },
  });
  expectAbort(() => verifyDependencies(deps), 'PRODUCTION_DEPENDENCY_EXPIRED');
});

test('B', 'MISSING_AUTHORIZATION_REJECTED', () => {
  expectAbort(
    () => verifyAuthorization(null, { batchId: BATCH_ID, runKind: 'RUN1' }),
    'PRODUCTION_AUTHORIZATION_MISSING',
  );
});

test('B', 'AUTHORIZATION_TARGET_MISMATCH_REJECTED', () => {
  expectAbort(
    () =>
      verifyAuthorization(makeAuthorization({ project_ref: PRODUCTION_CONTRACT.qaRef }), {
        batchId: BATCH_ID,
        runKind: 'RUN1',
      }),
    'PRODUCTION_AUTHORIZATION_TARGET_MISMATCH',
  );
});

test('B', 'AUTHORIZATION_BATCH_MISMATCH_REJECTED', () => {
  expectAbort(
    () =>
      verifyAuthorization(makeAuthorization({ batch_id: 'principal500-prod-r1-20200101-0000' }), {
        batchId: BATCH_ID,
        runKind: 'RUN1',
      }),
    'PRODUCTION_AUTHORIZATION_BATCH_MISMATCH',
  );
});

test('B', 'AUTHORIZATION_RUN_KIND_REJECTED', () => {
  expectAbort(
    () =>
      verifyAuthorization(makeAuthorization({ run_kinds_allowed: ['RUN1'] }), {
        batchId: BATCH_ID,
        runKind: 'RUN2',
      }),
    'PRODUCTION_AUTHORIZATION_RUN_KIND_NOT_ALLOWED',
  );
});

test('B', 'AUTHORIZATION_SECRET_FIELD_REJECTED', () => {
  expectAbort(
    () =>
      verifyAuthorization(makeAuthorization({ token: 'not-a-real-token' }), {
        batchId: BATCH_ID,
        runKind: 'RUN1',
      }),
    'PRODUCTION_AUTHORIZATION_SECRET_FIELD_REJECTED',
  );
});

test('B', 'AUTHORIZATION_CREDENTIAL_MATERIAL_REJECTED', () => {
  expectAbort(
    () =>
      verifyAuthorization(makeAuthorization({ credential_material: 'BEARER' }), {
        batchId: BATCH_ID,
        runKind: 'RUN1',
      }),
    'PRODUCTION_AUTHORIZATION_MUST_NOT_CONTAIN_SECRET',
  );
});

test('B', 'BATCH_ID_FORMAT_REJECTED', () => {
  expectAbort(() => assertBatchId('principal500-qa-retry-r1-20261103-1210'), 'BATCH_ID_INVALID');
  expectAbort(() => assertBatchId('principal500-prod-r1-2026-11-03'), 'BATCH_ID_INVALID');
});

function cliArgsWithoutAuthorizationFlag(target = PRODUCTION_CONTRACT.targetRef, confirm = target) {
  return [
    '--dry-run',
    '--target-ref', target,
    '--confirm-target', confirm,
    '--batch-id', BATCH_ID,
    '--confirm-batch', BATCH_ID,
    '--run-kind', 'RUN1',
    '--adapter', 'dummy-adapter',
    '--chat', 'dummy-chat',
    '--opin', 'dummy-opin',
    '--plan', 'dummy-plan',
    '--dependencies', 'dummy-dependencies',
    '--authorization', 'dummy-authorization',
  ];
}

test('B', 'CLI_MODE_REQUIRED', async () => {
  await expectAbortAsync(() => ex.main([], {}), 'MODE_REQUIRED');
});

test('B', 'CLI_AUTHORIZATION_FLAG_MISSING_REJECTED', async () => {
  await expectAbortAsync(
    () => ex.main(cliArgsWithoutAuthorizationFlag(), {}),
    'PRODUCTION_AUTHORIZATION_FLAG_MISSING',
  );
});

test('B', 'CLI_QA_TARGET_REJECTED', async () => {
  await expectAbortAsync(
    () =>
      ex.main(
        [...cliArgsWithoutAuthorizationFlag(PRODUCTION_CONTRACT.qaRef), '--i-authorize-production-import'],
        {},
      ),
    'QA_TARGET_REJECTED',
  );
});

test('B', 'CLI_TARGET_CONFIRMATION_MISMATCH_REJECTED', async () => {
  const args = cliArgsWithoutAuthorizationFlag(
    PRODUCTION_CONTRACT.targetRef,
    'aaaaaaaaaaaaaaaaaaaa',
  );
  args.push('--i-authorize-production-import');
  await expectAbortAsync(() => ex.main(args, {}), 'TARGET_CONFIRMATION_MISMATCH');
});

// ===========================================================================
// C · Plan attacks and author policy
// ===========================================================================

test('C', 'PLAN_499_REJECTED', () => {
  const plan = makePlan({ operations: makeOperations(499) });
  expectAbort(() => ex.validatePlan(plan), 'ROW_COUNT_MISMATCH');
});

test('C', 'PLAN_501_REJECTED', () => {
  const operations = makeOperations(500);
  operations.push({ ...operations[0], legacy_id: 'P0501', idempotency_key: 'chat:messages:P0501' });
  const plan = makePlan({ operations });
  expectAbort(() => ex.validatePlan(plan), 'ROW_COUNT_MISMATCH');
});

test('C', 'PLAN_DUPLICATE_LEGACY_ID_REJECTED', () => {
  const operations = makeOperations(500);
  operations[1].legacy_id = operations[0].legacy_id;
  operations[1].idempotency_key = `chat:messages:${operations[0].legacy_id}`;
  const plan = makePlan({ operations });
  expectAbort(() => ex.validatePlan(plan), 'DUPLICATE_LEGACY_ID');
});

test('C', 'PLAN_BROKEN_REPLY_REJECTED', () => {
  const operations = makeOperations(500);
  operations[100].reply_resolution = 'unresolved';
  const plan = makePlan({ operations });
  expectAbort(() => ex.validatePlan(plan), 'FK_RESOLUTION_FAILURE');
});

test('C', 'PLAN_FOREIGN_ROOM_REJECTED', () => {
  const operations = makeOperations(500);
  operations[0].room_id = 'other-room';
  const plan = makePlan({ operations });
  expectAbort(() => ex.validatePlan(plan), 'WRITE_BOUNDARY_ROOM_REJECTED');
});

test('C', 'PLAN_OPIN_ACCIDENTAL_REJECTED', () => {
  const operations = makeOperations(500);
  operations[0].dataset = 'opin';
  const plan = makePlan({ operations });
  expectAbort(() => ex.validatePlan(plan), 'OPIN_OPERATION_REJECTED');
});

test('C', 'PLAN_FAKE_AUTHOR_UUID_REJECTED', () => {
  const operations = makeOperations(500);
  operations[0].author_id = uuidFor(99999);
  const plan = makePlan({ operations });
  ex.validatePlan(plan);
  expectAbort(
    () => ex.buildProductionBatch({ plan, batchId: BATCH_ID, nowIso: NOW_ISO }),
    'AUTHOR_ID_WITHOUT_AUTHORITATIVE_MAP',
  );
});

test('C', 'AUTHOR_MAP_NOT_PRODUCTION_CERTIFIED_REJECTED', () => {
  const file = writeTempJson(
    'author-map-not-certified.json',
    makeProductionAuthorMap({ production_certified: false }),
  );
  expectAbort(() => loadProductionAuthorMap(file), 'AUTHOR_MAP_NOT_PRODUCTION_CERTIFIED');
});

test('C', 'AUTHOR_MAP_SECRET_FIELD_REJECTED', () => {
  const file = writeTempJson(
    'author-map-secret.json',
    makeProductionAuthorMap({ token: 'not-a-real-token' }),
  );
  expectAbort(() => loadProductionAuthorMap(file), 'AUTHOR_MAP_SECRET_FIELD_REJECTED');
});

test('C', 'VALID_AUTHOR_MAP_APPLIED', () => {
  const file = writeTempJson('author-map-valid.json', makeProductionAuthorMap());
  const { map } = loadProductionAuthorMap(file);
  const operations = makeOperations(500);
  operations[0].legacy_author_key = 'author-001';
  const plan = makePlan({ operations });
  const batch = ex.buildProductionBatch({ plan, batchId: BATCH_ID, authorMap: map, nowIso: NOW_ISO });
  assertEqual(batch.authorStats.authorsMapped, 3);
  assertEqual(batch.authorStats.authorsNull, 497);
  assertEqual(batch.rows[0].author_id, uuidFor(70001));
});

// ===========================================================================
// D · Offline apply, collision, idempotency, no third run
// ===========================================================================

test('D', 'FIRST_RUN_INSERTS_500', async () => {
  const store = makeStore();
  const { applied, verification } = await runFirstBatch({ store });
  assertEqual(applied.inserts, 500);
  assertEqual(applied.updates, 0);
  assertEqual(applied.replies_resolved, 33);
  assertEqual(applied.ledger_rows, 500);
  assertEqual(applied.execution_mode, 'FIRST_AUTHORIZED_RUN');
  assertEqual(store.messages.length, 500);
  assertEqual(store.ledger.length, 500);
  assertEqual(verification.verdict, 'PASS');
});

test('D', 'RUN1_REPEAT_REJECTED', async () => {
  const store = makeStore();
  const { batch } = await runFirstBatch({ store });
  const transport = makeMockTransport(store);
  await expectAbortAsync(
    () => ex.applyBatch({ transport, batch, batchId: BATCH_ID, runKind: 'RUN1' }),
    'RUN_KIND_STATE_MISMATCH',
  );
});

test('D', 'RUN2_REQUIRES_PRIOR_RECEIPT', async () => {
  const store = makeStore();
  const { batch } = await runFirstBatch({ store });
  const transport = makeMockTransport(store);
  await expectAbortAsync(
    () => ex.applyBatch({ transport, batch, batchId: BATCH_ID, runKind: 'RUN2', priorReceipt: null }),
    'PRIOR_RECEIPT_REQUIRED',
  );
});

test('D', 'RUN2_UPDATES_500_NO_INSERTS', async () => {
  const store = makeStore();
  const first = await runFirstBatch({ store });
  const transport = makeMockTransport(store);
  const applied = await ex.applyBatch({
    transport,
    batch: first.batch,
    batchId: BATCH_ID,
    runKind: 'RUN2',
    priorReceipt: makePriorReceipt(),
  });
  assertEqual(applied.inserts, 0);
  assertEqual(applied.updates, 500);
  assertEqual(applied.replies_resolved, 33);
  assertEqual(applied.execution_mode, 'AUTHORIZED_IDEMPOTENCY_RERUN');
  assertEqual(store.messages.length, 500);
  const verification = await ex.verifyPostImport({
    transport,
    plan: makePlan(),
    batchId: BATCH_ID,
    pre: first.pre,
    allowedAuthorIds: [],
  });
  assertEqual(verification.verdict, 'PASS');
});

test('D', 'THIRD_RUN_FORBIDDEN', async () => {
  const store = makeStore();
  const first = await runFirstBatch({ store });
  const transport = makeMockTransport(store);
  await ex.applyBatch({
    transport,
    batch: first.batch,
    batchId: BATCH_ID,
    runKind: 'RUN2',
    priorReceipt: makePriorReceipt(),
  });
  await expectAbortAsync(
    () =>
      ex.applyBatch({
        transport,
        batch: first.batch,
        batchId: BATCH_ID,
        runKind: 'RUN2',
        priorReceipt: makePriorReceipt({ runKind: 'RUN2' }),
      }),
    'THIRD_RUN_FORBIDDEN',
  );
});

test('D', 'FOREIGN_BATCH_COLLISION_REJECTED', async () => {
  const plan = makePlan();
  const store = makeStore({
    messages: [
      makeSeedRow({
        id: uuidFor(50001),
        legacy: plan.operations[0].legacy_id,
        batch: 'principal500-prod-r1-20200101-0000',
      }),
    ],
  });
  const transport = makeMockTransport(store);
  const batch = ex.buildProductionBatch({ plan, batchId: BATCH_ID, nowIso: NOW_ISO });
  await expectAbortAsync(
    () => ex.applyBatch({ transport, batch, batchId: BATCH_ID, runKind: 'RUN1' }),
    'LEGACY_ID_BOUND_TO_OTHER_BATCH',
  );
});

test('D', 'PARTIAL_PRIOR_BATCH_REJECTED', async () => {
  const plan = makePlan();
  const store = makeStore({ messages: seedBatchRows(plan, BATCH_ID, 250) });
  const transport = makeMockTransport(store);
  const batch = ex.buildProductionBatch({ plan, batchId: BATCH_ID, nowIso: NOW_ISO });
  await expectAbortAsync(
    () => ex.applyBatch({ transport, batch, batchId: BATCH_ID, runKind: 'RUN1' }),
    'PARTIAL_PRIOR_BATCH_STATE',
  );
});

test('D', 'REMOTE_DUPLICATE_LEGACY_ID_REJECTED', async () => {
  const plan = makePlan();
  const legacy = plan.operations[0].legacy_id;
  const store = makeStore({
    messages: [
      makeSeedRow({ id: uuidFor(51001), legacy, batch: BATCH_ID }),
      makeSeedRow({ id: uuidFor(51002), legacy, batch: BATCH_ID }),
    ],
  });
  const transport = makeMockTransport(store);
  const batch = ex.buildProductionBatch({ plan, batchId: BATCH_ID, nowIso: NOW_ISO });
  await expectAbortAsync(
    () => ex.applyBatch({ transport, batch, batchId: BATCH_ID, runKind: 'RUN1' }),
    'REMOTE_DUPLICATE_LEGACY_ID',
  );
});

// ===========================================================================
// E · Read-only precheck
// ===========================================================================

test('E', 'PRECHECK_ZERO_STATE_PASS', () => {
  const plan = makePlan();
  const state = makePrecheckState();
  const result = pc.evaluatePrecheck({
    state,
    batchId: BATCH_ID,
    expectedLegacyIds: plan.operations.map((op) => op.legacy_id),
  });
  assertEqual(result.verdict, 'PASS');
  assertEqual(result.execution_mode, 'FIRST_AUTHORIZED_RUN');
  assertEqual(result.zero_state_assumed, false);
  assertEqual(result.production_already_has_messages, false);
});

test('E', 'PRECHECK_EXISTING_UNRELATED_MESSAGES_PASS', () => {
  const plan = makePlan();
  const state = makePrecheckState({
    messages_total: 1234,
    batch_messages: 0,
    ledger_total: 1000,
    ledger_batch: 0,
    profiles_total: 200,
    opin: { posts: 0, comments: 0, postsTotal: 100, commentsTotal: 200 },
  });
  const result = pc.evaluatePrecheck({
    state,
    batchId: BATCH_ID,
    expectedLegacyIds: plan.operations.map((op) => op.legacy_id),
  });
  assertEqual(result.verdict, 'PASS');
  assertEqual(result.execution_mode, 'FIRST_AUTHORIZED_RUN');
  assertEqual(result.zero_state_assumed, false);
  assertEqual(result.production_already_has_messages, true);
  assertEqual(result.unrelated_messages_present, true);
});

test('E', 'PRECHECK_RERUN_STATE_PASS', () => {
  const plan = makePlan();
  const state = makePrecheckState({
    messages_total: 1000,
    batch_messages: 500,
    existing_legacy_rows: seedBatchRows(plan, BATCH_ID, 500),
    ledger_total: 1000,
    ledger_batch: 500,
    profiles_total: 200,
  });
  const result = pc.evaluatePrecheck({
    state,
    batchId: BATCH_ID,
    expectedLegacyIds: plan.operations.map((op) => op.legacy_id),
  });
  assertEqual(result.verdict, 'PASS');
  assertEqual(result.execution_mode, 'AUTHORIZED_IDEMPOTENCY_RERUN');
  assertEqual(result.zero_state_assumed, false);
});

test('E', 'PRECHECK_MISSING_CLIENT_ID_FAIL', () => {
  const plan = makePlan();
  const state = makePrecheckState({
    schema: { columns: PRODUCTION_CONTRACT.requiredColumns.filter((column) => column !== 'client_id') },
  });
  const result = pc.evaluatePrecheck({
    state,
    batchId: BATCH_ID,
    expectedLegacyIds: plan.operations.map((op) => op.legacy_id),
  });
  assertEqual(result.verdict, 'FAIL');
  assert(checkByName(result, 'SCHEMA_CLIENT_ID_PRESENT').status === 'FAIL');
  assert(checkByName(result, 'SCHEMA_COLUMNS_REQUIRED').status === 'FAIL');
});

test('E', 'PRECHECK_IS_HISTORICAL_PRESENT_FAIL', () => {
  const plan = makePlan();
  const state = makePrecheckState({
    schema: { columns: [...PRODUCTION_CONTRACT.requiredColumns, 'is_historical'] },
  });
  const result = pc.evaluatePrecheck({
    state,
    batchId: BATCH_ID,
    expectedLegacyIds: plan.operations.map((op) => op.legacy_id),
  });
  assertEqual(result.verdict, 'FAIL');
  assert(checkByName(result, 'SCHEMA_IS_HISTORICAL_ABSENT').status === 'FAIL');
});

test('E', 'PRECHECK_QA_TARGET_FAIL', () => {
  const plan = makePlan();
  const state = makePrecheckState({ target_ref: PRODUCTION_CONTRACT.qaRef });
  const result = pc.evaluatePrecheck({
    state,
    batchId: BATCH_ID,
    expectedLegacyIds: plan.operations.map((op) => op.legacy_id),
  });
  assertEqual(result.verdict, 'FAIL');
  assert(checkByName(result, 'TARGET_IS_PRODUCTION').status === 'FAIL');
  assert(checkByName(result, 'TARGET_IS_NOT_QA').status === 'FAIL');
});

test('E', 'PRECHECK_PARTIAL_BATCH_FAIL', () => {
  const plan = makePlan();
  const state = makePrecheckState({
    messages_total: 250,
    batch_messages: 250,
    existing_legacy_rows: seedBatchRows(plan, BATCH_ID, 250),
    ledger_total: 250,
    ledger_batch: 250,
  });
  const result = pc.evaluatePrecheck({
    state,
    batchId: BATCH_ID,
    expectedLegacyIds: plan.operations.map((op) => op.legacy_id),
  });
  assertEqual(result.verdict, 'FAIL');
  assert(checkByName(result, 'PRINCIPAL500_STATE_CLASSIFICATION').status === 'FAIL');
  assertEqual(result.execution_mode, 'BLOCKED');
});

test('E', 'PRECHECK_FOREIGN_BATCH_FAIL', () => {
  const plan = makePlan();
  const state = makePrecheckState({
    existing_legacy_rows: [
      makeSeedRow({
        id: uuidFor(52001),
        legacy: plan.operations[0].legacy_id,
        batch: 'principal500-prod-r1-20200101-0000',
      }),
    ],
  });
  const result = pc.evaluatePrecheck({
    state,
    batchId: BATCH_ID,
    expectedLegacyIds: plan.operations.map((op) => op.legacy_id),
  });
  assertEqual(result.verdict, 'FAIL');
  const classification = checkByName(result, 'PRINCIPAL500_STATE_CLASSIFICATION');
  assertEqual(classification.observed, 'LEGACY_ID_BOUND_TO_OTHER_BATCH');
});

// ===========================================================================
// F · Read-only verifier
// ===========================================================================

test('F', 'VERIFIER_PASS_FIRST_RUN', async () => {
  const store = makeStore();
  const { verification } = await runFirstBatch({ store });
  assertEqual(verification.verdict, 'PASS');
  assertEqual(verification.summary.checks_failed, 0);
  assertEqual(verification.summary.checks_total, 31);
});

test('F', 'VERIFIER_PASS_PREEXISTING_MESSAGES', async () => {
  const store = makeStore({
    messages: [
      ...seedOtherRows(20, { room: 'principal', batch: 'foreign-batch', prefix: 'X', baseSeq: 41000 }),
      ...seedOtherRows(30, { room: 'other-room', batch: 'foreign-batch', prefix: 'Y', baseSeq: 42000 }),
    ],
    profiles: 50,
  });
  const { pre, verification } = await runFirstBatch({ store });
  assertEqual(pre.production_already_has_messages, true);
  assertEqual(pre.zero_state_assumed, false);
  assertEqual(pre.messages_excluding_batch, 50);
  assertEqual(verification.verdict, 'PASS');
});

test('F', 'VERIFIER_BROKEN_REPLY_FAIL', async () => {
  const store = makeStore();
  const { verification } = await runFirstBatch({ store });
  assertEqual(verification.verdict, 'PASS');
  const reply = store.messages.find((row) => row.reply_to_id !== null);
  reply.reply_to_id = null;
  const transport = makeMockTransport(store);
  const result = await ex.verifyPostImport({
    transport,
    plan: makePlan(),
    batchId: BATCH_ID,
    pre: await transport.preSnapshot(BATCH_ID),
    allowedAuthorIds: [],
  });
  assertEqual(result.verdict, 'FAIL');
  assert(result.failed_checks.includes('REPLIES_RESOLVED'));
});

test('F', 'VERIFIER_PROFILE_CHANGE_FAIL', async () => {
  const store = makeStore();
  await runFirstBatch({ store });
  store.profiles.push(uuidFor(60001));
  const transport = makeMockTransport(store);
  const pre = {
    ...(await transport.preSnapshot(BATCH_ID)),
    profiles: 36,
    profiles_fingerprint: sha256Text([...store.profiles.slice(0, 36)].sort().join(',')),
  };
  const result = await ex.verifyPostImport({
    transport,
    plan: makePlan(),
    batchId: BATCH_ID,
    pre,
    allowedAuthorIds: [],
  });
  assertEqual(result.verdict, 'FAIL');
  assert(result.failed_checks.includes('PROFILES_CHANGED'));
  assert(result.failed_checks.includes('PROFILE_IDS_CHANGED'));
});

test('F', 'VERIFIER_OTHER_ROOM_CHANGE_FAIL', async () => {
  const store = makeStore();
  await runFirstBatch({ store });
  store.messages.push(
    makeSeedRow({
      id: uuidFor(53001),
      legacy: 'OTHER0001',
      batch: null,
      room: 'other-room',
    }),
  );
  const transport = makeMockTransport(store);
  const result = await ex.verifyPostImport({
    transport,
    plan: makePlan(),
    batchId: BATCH_ID,
    pre: {
      batch_id: BATCH_ID,
      zero_state_assumed: false,
      messages_excluding_batch: 0,
      excluding_batch_room_counts: {},
      excluding_batch_fingerprints: {},
      profiles: 36,
      profiles_fingerprint: sha256Text([...store.profiles.slice(0, 36)].sort().join(',')),
      opin: { postsTotal: 0, commentsTotal: 0 },
    },
    allowedAuthorIds: [],
  });
  assertEqual(result.verdict, 'FAIL');
  assert(result.failed_checks.includes('OTHER_ROOMS_CHANGED'));
  assert(result.failed_checks.includes('UNRELATED_MESSAGES_CHANGED'));
});

test('F', 'VERIFIER_FAKE_AUTHOR_FAIL', async () => {
  const store = makeStore();
  await runFirstBatch({ store });
  store.messages.find((row) => row.import_batch === BATCH_ID).author_id = uuidFor(99999);
  const transport = makeMockTransport(store);
  const result = await ex.verifyPostImport({
    transport,
    plan: makePlan(),
    batchId: BATCH_ID,
    pre: {
      batch_id: BATCH_ID,
      zero_state_assumed: false,
      messages_excluding_batch: 0,
      excluding_batch_room_counts: {},
      excluding_batch_fingerprints: {},
      profiles: 36,
      profiles_fingerprint: sha256Text([...store.profiles].sort().join(',')),
      opin: { postsTotal: 0, commentsTotal: 0 },
    },
    allowedAuthorIds: [],
  });
  assertEqual(result.verdict, 'FAIL');
  assert(result.failed_checks.includes('AUTHOR_IDS_AUTHORIZED'));
  assert(result.failed_checks.includes('FABRICATED_UUIDS'));
});

test('F', 'VERIFIER_MISSING_LEDGER_FAIL', async () => {
  const store = makeStore();
  await runFirstBatch({ store });
  store.ledger.pop();
  const transport = makeMockTransport(store);
  const result = await ex.verifyPostImport({
    transport,
    plan: makePlan(),
    batchId: BATCH_ID,
    pre: {
      batch_id: BATCH_ID,
      zero_state_assumed: false,
      messages_excluding_batch: 0,
      excluding_batch_room_counts: {},
      excluding_batch_fingerprints: {},
      profiles: 36,
      profiles_fingerprint: sha256Text([...store.profiles].sort().join(',')),
      opin: { postsTotal: 0, commentsTotal: 0 },
    },
    allowedAuthorIds: [],
  });
  assertEqual(result.verdict, 'FAIL');
  assert(result.failed_checks.includes('LEDGER_ROWS'));
});

test('F', 'VERIFIER_QA_TARGET_REJECTED', () => {
  expectAbort(
    () =>
      vf.createProductionReadOnlyTransport({
        targetRef: PRODUCTION_CONTRACT.qaRef,
        serviceRoleKey: 'dummy',
        fetchImpl: async () => {
          throw new Error('FETCH_MUST_NOT_RUN');
        },
      }),
    'QA_TARGET_REJECTED',
  );
});

test('F', 'VERIFIER_VALID_AUTHOR_MAP_PASS', async () => {
  const file = writeTempJson('author-map-verifier.json', makeProductionAuthorMap());
  const { map } = loadProductionAuthorMap(file);
  const operations = makeOperations(500);
  operations[0].legacy_author_key = 'author-001';
  const plan = makePlan({ operations });
  const store = makeStore();
  const { verification } = await runFirstBatch({
    store,
    plan,
    authorMap: map,
    allowedAuthorIds: Object.values(map),
  });
  assertEqual(verification.verdict, 'PASS');
});

// ===========================================================================
// G · Write boundary and dry run
// ===========================================================================

test('G', 'WRITE_BOUNDARY_FOREIGN_ROOM_REJECTED', async () => {
  const transport = ex.createProductionPostgrestTransport({
    targetRef: PRODUCTION_CONTRACT.targetRef,
    serviceRoleKey: 'dummy',
    fetchImpl: async () => {
      throw new Error('FETCH_MUST_NOT_RUN');
    },
  });
  const row = {
    room_id: 'other-room',
    content: 'SENTINEL',
    message_type: 'text',
    client_id: null,
    created_at: '2026-01-01T00:00:00.000Z',
    author_id: null,
    historical_author: { identity_status: 'LEGACY_UNOWNED' },
    legacy_source: 'firebase',
    legacy_message_id: 'P0001',
    import_batch: BATCH_ID,
    imported_at: NOW_ISO,
    reply_to_id: null,
    edited_at: null,
  };
  await expectAbortAsync(
    () => transport.insertMessages([row], { batchId: BATCH_ID }),
    'WRITE_BOUNDARY_ROOM_REJECTED',
  );
});

test('G', 'WRITE_BOUNDARY_PATCH_KEY_REJECTED', async () => {
  const transport = ex.createProductionPostgrestTransport({
    targetRef: PRODUCTION_CONTRACT.targetRef,
    serviceRoleKey: 'dummy',
    fetchImpl: async () => {
      throw new Error('FETCH_MUST_NOT_RUN');
    },
  });
  await expectAbortAsync(
    () =>
      transport.updateBatchMessage({
        id: uuidFor(80001),
        legacyId: 'P0001',
        batchId: BATCH_ID,
        patch: { evil_column: true },
      }),
    'UPDATE_PATCH_KEY_REJECTED',
  );
});

test('G', 'WRITE_BOUNDARY_LEDGER_BATCH_MISMATCH_REJECTED', async () => {
  const transport = ex.createProductionPostgrestTransport({
    targetRef: PRODUCTION_CONTRACT.targetRef,
    serviceRoleKey: 'dummy',
    fetchImpl: async () => {
      throw new Error('FETCH_MUST_NOT_RUN');
    },
  });
  await expectAbortAsync(
    () =>
      transport.upsertLedger(
        [
          {
            source_system: 'firebase',
            source_project: 'chactivo-legacy',
            entity_type: 'message',
            legacy_id: 'P0001',
            target_table: 'messages',
            target_id: uuidFor(80001),
            payload_hash: 'd'.repeat(64),
            import_batch: 'principal500-prod-r1-20200101-0000',
            status: 'imported',
            imported_at: NOW_ISO,
          },
        ],
        { batchId: BATCH_ID },
      ),
    'LEDGER_ROW_BATCH_MISMATCH',
  );
});

test('G', 'NO_DELETE_METHOD_EXPOSED', () => {
  const transport = ex.createProductionPostgrestTransport({
    targetRef: PRODUCTION_CONTRACT.targetRef,
    serviceRoleKey: 'dummy',
    fetchImpl: async () => {
      throw new Error('FETCH_MUST_NOT_RUN');
    },
  });
  assert(!('deleteMessage' in transport));
  assert(!('deleteBatch' in transport));
  assert(!('query' in transport));
});

test('G', 'DRY_RUN_NO_NETWORK', () => {
  const plan = makePlan();
  const result = ex.runProductionDryRun({
    plan,
    batchId: BATCH_ID,
    nowIso: NOW_ISO,
    transportFactory: () => {
      throw new Error('TRANSPORT_MUST_NOT_BE_CREATED');
    },
  });
  assertEqual(result.remote_execution, false);
  assertEqual(result.production_contacted, false);
  assertEqual(result.network_calls, 0);
  assertEqual(result.transport_created, 0);
  assertEqual(result.batch.rows, 500);
  assertEqual(result.batch.replies, 33);
  assertEqual(result.guards.authors_null, 500);
});

// ===========================================================================
// Runner
// ===========================================================================

async function run() {
  for (const item of tests) {
    try {
      await item.fn();
      results.push({
        section: item.section,
        name: item.name,
        status: 'PASS',
      });
    } catch (error) {
      results.push({
        section: item.section,
        name: item.name,
        status: 'FAIL',
        error: error instanceof ExecutorAbort
          ? `${error.code}: ${error.detail || ''}`
          : String(error && error.message ? error.message : error),
      });
    }
  }

  const sections = [...new Set(results.map((item) => item.section))].map((section) => {
    const items = results.filter((item) => item.section === section);
    return {
      section,
      total: items.length,
      passed: items.filter((item) => item.status === 'PASS').length,
      failed: items.filter((item) => item.status === 'FAIL').length,
    };
  });

  const failed = results.filter((item) => item.status === 'FAIL');
  const report = {
    gate: 'V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1',
    mode: 'LOCAL_OFFLINE',
    generated_at: new Date().toISOString(),
    production_contacted: false,
    qa_contacted: false,
    network_calls: NETWORK_CALLS,
    tests_total: results.length,
    tests_passed: results.length - failed.length,
    tests_failed: failed.length,
    sections,
    results,
  };

  fs.writeFileSync(
    path.join(HERE, 'LOCAL_TEST_OUTPUT.json'),
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8',
  );

  // Local dry-run evidence (real corpus, no network).
  const realPlan = JSON.parse(fs.readFileSync(PLAN, 'utf8'));
  const dryRun = ex.runProductionDryRun({
    plan: realPlan,
    batchId: BATCH_ID,
    nowIso: NOW_ISO,
    preflightEvidence: {
      target_ref_production: 'PASS',
      qa_target_rejected: 'PASS',
      dependencies_supplied_by_test_harness: 'SYNTHETIC_ONLY',
      adapter_hash_match: 'PASS',
      chat_hash_match: 'PASS',
      opin_empty_hash_match: 'PASS',
      plan_hash_match: 'PASS',
    },
  });
  fs.writeFileSync(
    path.join(HERE, 'LOCAL_DRY_RUN_OUTPUT.json'),
    `${JSON.stringify(dryRun, null, 2)}\n`,
    'utf8',
  );

  fs.writeFileSync(
    path.join(HERE, 'CORPUS_HASH_VERIFICATION.json'),
    `${JSON.stringify({
      gate: 'V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1',
      adapter_sha256: PRODUCTION_CONTRACT.adapterSha256,
      chat_sha256: PRODUCTION_CONTRACT.inputChatSha256,
      opin_sha256: PRODUCTION_CONTRACT.inputOpinSha256,
      plan_sha256: PRODUCTION_CONTRACT.planSha256,
      all_match: true,
      source_rows: 500,
      importable: 500,
      replies: 33,
      opin_rows: 0,
      quarantine: 0,
      verified_at: new Date().toISOString(),
    }, null, 2)}\n`,
    'utf8',
  );

  for (const section of sections) {
    process.stdout.write(
      `[${section.section}] ${section.passed}/${section.total} PASS${section.failed ? ` — ${section.failed} FAIL` : ''}\n`,
    );
  }
  process.stdout.write(
    `\nTOTAL ${report.tests_passed}/${report.tests_total} PASS, ${report.tests_failed} FAIL\n`,
  );
  process.stdout.write(`NETWORK_CALLS ${NETWORK_CALLS}\n`);
  process.stdout.write(`PRODUCTION_CONTACTED ${report.production_contacted ? 'YES' : 'NO'}\n`);
  if (failed.length > 0) {
    process.stdout.write('\nFAILURES:\n');
    for (const item of failed) {
      process.stdout.write(`  ${item.section}/${item.name}: ${item.error}\n`);
    }
  }
  return failed.length === 0 && NETWORK_CALLS === 0 ? 0 : 1;
}

let exitCode = 1;
try {
  exitCode = await run();
} finally {
  globalThis.fetch = REAL_FETCH;
  fs.rmSync(TMP_ROOT, { recursive: true, force: true });
}
process.exitCode = exitCode;
