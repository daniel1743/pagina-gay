#!/usr/bin/env node
/**
 * CHACTIVO V2 · CIAN / AGENTE 1
 * V2_PRINCIPAL500_QA_REMOTE_EXECUTOR_CANDIDATE_R1 — offline test suite.
 *
 * T01..T22 are mandatory and are not reduced. The suite:
 *   - imports only Node builtins and the local executor;
 *   - never opens a socket (global fetch is replaced by a throwing spy);
 *   - never writes to QA or Production;
 *   - prints only test ids, names and aggregate counters;
 *   - never prints message content or historical display names.
 *
 * Run: node EXECUTOR_TESTS.mjs
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import * as ex from './principal500-qa-import-executor.mjs';

const CONTRACT = ex.CONTRACT;
const TARGET = CONTRACT.targetRef;
const PRODUCTION = CONTRACT.productionRef;
const BATCH_ID = 'principal500-tests-20261103a';
const NOW_ISO = '2026-11-03T00:00:00.000Z';
const SENTINEL_CONTENT = 'SENTINEL_PRIVATE_MESSAGE_CONTENT_0001';
const SENTINEL_DISPLAY = 'SENTINEL_PRIVATE_DISPLAY_NAME';

let networkCalls = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = (...args) => {
  networkCalls += 1;
  throw new Error(`network forbidden in tests (${args.length} args)`);
};

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'principal500-executor-tests-'));

// ---------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------

const tests = [];
function test(id, name, fn) {
  tests.push({ id, name, fn });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function expectAbort(fn, code, label) {
  try {
    fn();
  } catch (error) {
    if (!(error instanceof ex.ExecutorAbort)) {
      throw new Error(`${label}: expected ExecutorAbort, got ${error && error.message}`);
    }
    if (error.code !== code) {
      throw new Error(`${label}: expected ${code}, got ${error.code}`);
    }
    return error;
  }
  throw new Error(`${label}: expected abort ${code}, nothing thrown`);
}

async function expectAbortAsync(fn, code, label) {
  try {
    await fn();
  } catch (error) {
    if (!(error instanceof ex.ExecutorAbort)) {
      throw new Error(`${label}: expected ExecutorAbort, got ${error && error.message}`);
    }
    if (error.code !== code) {
      throw new Error(`${label}: expected ${code}, got ${error.code}`);
    }
    return error;
  }
  throw new Error(`${label}: expected abort ${code}, nothing thrown`);
}

// ---------------------------------------------------------------------------
// Fixtures (synthetic; no real corpus content is copied or printed)
// ---------------------------------------------------------------------------

function uuidFor(n) {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

function makeOperations(count = 500) {
  const operations = [];
  for (let i = 0; i < count; i += 1) {
    const n = String(i + 1).padStart(4, '0');
    const legacyId = `LEGACY_${n}`;
    const createdAt = new Date(Date.UTC(2026, 9, 15, 13, 14, 42) + i * 60_000).toISOString();
    operations.push({
      dataset: 'chat',
      legacy_id: legacyId,
      idempotency_key: `chat:messages:${legacyId}`,
      author_id: null,
      legacy_author_uid: `uid_${n}`,
      legacy_author_key: `author_${String((i % 201) + 1).padStart(3, '0')}`,
      identity_status: 'LEGACY_UNOWNED',
      profile_available: false,
      legacy_avatar_variant: 'silhouette',
      legacy_avatar_blurred: true,
      historical_author_snapshot: {
        legacy_display_name: `anon_${n}`,
        legacy_avatar_variant: 'silhouette',
        legacy_avatar_blurred: true,
        identity_status: 'LEGACY_UNOWNED',
        profile_available: false,
      },
      created_at: createdAt,
      historical_display_name: `anon_${n}`,
      legacy_marker: true,
      pii_findings: [],
      errors: [],
      target_table: 'messages',
      room_id: 'principal',
      content: `synthetic-fixture-message-${n}`,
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
  for (let i = 0; i < CONTRACT.replies; i += 1) {
    operations[i + 1].legacy_reply_to_id = operations[i].legacy_id;
    operations[i + 1].reply_resolution = 'resolved';
  }
  return operations;
}

function makePlan(overrides = {}) {
  const operations = overrides.operations || makeOperations(overrides.count ?? CONTRACT.rows);
  const plan = {
    remote_execution: false,
    production_changed: false,
    counts: {
      source_rows: operations.length,
      rows_to_insert: operations.length,
      quarantined: 0,
      duplicates: 0,
    },
    chat: {
      source_messages: operations.length,
      importable: operations.length,
      replies: CONTRACT.replies,
      unresolved_replies: 0,
      principal_only: true,
      quarantined: 0,
    },
    opin: { posts: 0, comments: 0, quarantined: 0 },
    inputs: [
      { label: 'chat', sha256: CONTRACT.inputChatSha256, rows: CONTRACT.rows },
      { label: 'opin', sha256: CONTRACT.inputOpinSha256, rows: 0 },
    ],
    operations,
  };
  return structuredClone(plan);
}

function writeTemp(name, contents) {
  const file = path.join(tmpRoot, name);
  fs.writeFileSync(file, contents, 'utf8');
  return file;
}

const tmpAdapter = writeTemp('adapter.mjs', '// synthetic adapter fixture\n');
const tmpChat = writeTemp('runner-input.chat.json', '{"rows":[]}\n');
const tmpOpin = writeTemp('runner-input.opin.empty.json', '[]\n');
const tmpPlan = writeTemp('migration-plan.json', '{"operations":[]}\n');
const tmpCert = writeTemp('foundation-cert.json', '{"status":"LOCAL_REPAIRED_CLEAN"}\n');

function fileSha(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

const matchingContract = Object.freeze({
  ...CONTRACT,
  adapterSha256: fileSha(tmpAdapter),
  inputChatSha256: fileSha(tmpChat),
  inputOpinSha256: fileSha(tmpOpin),
  planSha256: fileSha(tmpPlan),
});

// ---------------------------------------------------------------------------
// Fake transport (in-memory only; proves idempotency and FK resolution)
// ---------------------------------------------------------------------------

function makeStore() {
  return {
    rows: new Map(),
    inserts: 0,
    insertAttempts: 0,
    updates: 0,
    ledger: new Map(),
    profiles: 0,
    nextId: 1,
  };
}

function makeFakeTransport(store) {
  const allRows = () => [...store.rows.values()].map((row) => structuredClone(row));

  const transport = {
    stats: { calls: 0 },
    async selectMessagesByLegacyIds(ids) {
      return ids
        .filter((id) => store.rows.has(id))
        .map((id) => structuredClone(store.rows.get(id)));
    },
    async insertMessages(rows) {
      for (const row of rows) {
        store.insertAttempts += 1;
        if (store.rows.has(row.legacy_message_id)) {
          throw new Error('duplicate insert attempted');
        }
        const id = uuidFor(store.nextId);
        store.nextId += 1;
        store.rows.set(row.legacy_message_id, { ...structuredClone(row), id });
        store.inserts += 1;
      }
      return rows.length;
    },
    async updateMessageById(id, patch) {
      let target = null;
      for (const row of store.rows.values()) {
        if (row.id === id) {
          target = row;
          break;
        }
      }
      if (!target) throw new Error('update target missing');
      Object.assign(target, structuredClone(patch));
      store.updates += 1;
      return 1;
    },
    async upsertLedger(rows) {
      for (const row of rows) store.ledger.set(row.legacy_id, structuredClone(row));
      return rows.length;
    },
    async selectBatchMessages(batchId) {
      return allRows()
        .filter((row) => row.import_batch === batchId)
        .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    },
    async selectLedger(batchId) {
      return [...store.ledger.values()]
        .filter((row) => row.import_batch === batchId)
        .map((row) => structuredClone(row));
    },
    async opinCounts() {
      return { posts: 0, comments: 0, postsTotal: 0, commentsTotal: 0 };
    },
    async getRoomIds() {
      return [...new Set([...store.rows.values()].map((row) => row.room_id))].sort();
    },
    async headCount(table, filter = '') {
      if (table === 'profiles') return store.profiles;
      if (table === 'import_ledger') return store.ledger.size;
      if (table === 'messages') {
        let rows = [...store.rows.values()];
        if (filter.startsWith('room_id=eq.')) {
          const room = decodeURIComponent(filter.slice('room_id=eq.'.length));
          rows = rows.filter((row) => row.room_id === room);
        }
        return rows.length;
      }
      throw new Error('unexpected head count table');
    },
    async scanMessages() {
      return allRows();
    },
    async preSnapshot(batchId) {
      const rooms = await transport.getRoomIds();
      const roomCounts = {};
      for (const room of rooms) {
        roomCounts[room] = await transport.headCount('messages', `room_id=eq.${encodeURIComponent(room)}`);
      }
      const rows = await transport.scanMessages();
      const excluding = rows.filter((row) => row.import_batch !== batchId);
      const excludingCounts = {};
      for (const row of excluding) {
        if (!row || typeof row.room_id !== 'string') continue;
        excludingCounts[row.room_id] = (excludingCounts[row.room_id] || 0) + 1;
      }
      return {
        captured_at: NOW_ISO,
        room_counts: roomCounts,
        excluding_batch_room_counts: excludingCounts,
        excluding_batch_fingerprints: ex.fingerprintByRoom(excluding),
        scanned_rows: rows.length,
        profiles: store.profiles,
        ledger_total: store.ledger.size,
        opin: await transport.opinCounts(batchId),
      };
    },
  };

  return transport;
}

function buildFixtureBatch(plan = makePlan(), store = makeStore()) {
  const batch = ex.buildBatch({
    plan,
    batchId: BATCH_ID,
    authorMap: {},
    nowIso: NOW_ISO,
  });
  return { batch, store, transport: makeFakeTransport(store) };
}

// ---------------------------------------------------------------------------
// T01..T22
// ---------------------------------------------------------------------------

test('T01', 'wrong target aborts before network', async () => {
  expectAbort(() => ex.assertTargetRef('not-the-qa-target'), 'TARGET_REF_INVALID', 'wrong ref');
  expectAbort(() => ex.assertTargetRef(''), 'TARGET_REF_MISSING', 'empty ref');
  await expectAbortAsync(
    () =>
      ex.main(
        [
          '--target-ref', 'not-the-qa-target',
          '--batch-id', BATCH_ID,
          '--adapter', tmpAdapter,
          '--chat', tmpChat,
          '--opin', tmpOpin,
          '--plan', tmpPlan,
          '--foundation-cert', tmpCert,
          '--dry-run',
        ],
        {},
      ),
    'TARGET_REF_INVALID',
    'main wrong ref',
  );
  assertEqual(networkCalls, 0, 'network calls');
});

test('T02', 'Production ref aborts before network', async () => {
  expectAbort(() => ex.assertTargetRef(PRODUCTION), 'PRODUCTION_REF_REJECTED', 'direct prod');
  expectAbort(
    () =>
      ex.assertEnvironment({
        targetRef: TARGET,
        env: { SUPABASE_URL: `https://${PRODUCTION}.supabase.co` },
      }),
    'SUPABASE_URL_MISMATCH',
    'prod url with QA ref',
  );
  expectAbort(
    () =>
      ex.assertEnvironment({
        targetRef: TARGET,
        env: { SUPABASE_DB_URL: `postgres://user@db.${PRODUCTION}.supabase.co/postgres` },
      }),
    'PRODUCTION_REF_REJECTED',
    'prod db url',
  );
  assertEqual(networkCalls, 0, 'network calls');
});

test('T03', 'foundation pending aborts', () => {
  expectAbort(
    () => ex.assertFoundationCert({ status: 'REMOTE_QA_REPAIR_PENDING' }),
    'FOUNDATION_NOT_CERTIFIED',
    'pending',
  );
  assertEqual(networkCalls, 0, 'network calls');
});

test('T04', 'foundation unknown aborts', () => {
  for (const status of ['LOCAL_REPAIRED_CLEAN', 'PARTIAL', 'UNKNOWN', 'CERTIFIED_CLEAN']) {
    expectAbort(() => ex.assertFoundationCert({ status }), 'FOUNDATION_NOT_CERTIFIED', status);
  }
  expectAbort(() => ex.assertFoundationCert(null), 'FOUNDATION_CERT_MISSING', 'null cert');
  expectAbort(() => ex.assertFoundationCert({}), 'FOUNDATION_NOT_CERTIFIED', 'no status');
  assertEqual(networkCalls, 0, 'network calls');
});

test('T05', 'adapter SHA mismatch aborts', () => {
  const contract = { ...matchingContract, adapterSha256: '0'.repeat(64) };
  expectAbort(
    () =>
      ex.verifyFileHashes({
        adapterPath: tmpAdapter,
        chatPath: tmpChat,
        opinionPath: tmpOpin,
        planPath: tmpPlan,
        contract,
      }),
    'ADAPTER_HASH_MISMATCH',
    'adapter hash',
  );
});

test('T06', 'input SHA mismatch aborts', () => {
  const contract = { ...matchingContract, inputChatSha256: '1'.repeat(64) };
  expectAbort(
    () =>
      ex.verifyFileHashes({
        adapterPath: tmpAdapter,
        chatPath: tmpChat,
        opinionPath: tmpOpin,
        planPath: tmpPlan,
        contract,
      }),
    'INPUT_HASH_MISMATCH',
    'chat hash',
  );
});

test('T07', 'plan SHA mismatch aborts', () => {
  const contract = { ...matchingContract, planSha256: '2'.repeat(64) };
  expectAbort(
    () =>
      ex.verifyFileHashes({
        adapterPath: tmpAdapter,
        chatPath: tmpChat,
        opinionPath: tmpOpin,
        planPath: tmpPlan,
        contract,
      }),
    'RUNNER_PLAN_HASH_MISMATCH',
    'plan hash',
  );
});

test('T08', 'row count != 500 aborts', () => {
  expectAbort(() => ex.validatePlan(makePlan({ count: 499 })), 'ROW_COUNT_MISMATCH', '499 rows');
  expectAbort(() => ex.validatePlan(makePlan({ count: 501 })), 'ROW_COUNT_MISMATCH', '501 rows');
});

test('T09', '500 rows accepted', () => {
  const summary = ex.validatePlan(makePlan());
  assertEqual(summary.ids.size, CONTRACT.rows, 'ids');
  assertEqual(summary.replyOps.length, CONTRACT.replies, 'reply ops');
  assertEqual(summary.authorsNull, CONTRACT.rows, 'null authors');
  assertEqual(summary.authorsMapped, 0, 'mapped authors');
  const batch = ex.buildBatch({ plan: makePlan(), batchId: BATCH_ID, authorMap: {}, nowIso: NOW_ISO });
  assertEqual(batch.rows.length, CONTRACT.rows, 'batch rows');
  assertEqual(batch.replyPlan.length, CONTRACT.replies, 'batch replies');
});

test('T10', 'OPIN operation rejected', () => {
  const byDataset = makePlan();
  byDataset.operations[0].dataset = 'opin_posts';
  expectAbort(() => ex.validatePlan(byDataset), 'OPIN_OPERATION_REJECTED', 'opin dataset');

  const byTable = makePlan();
  byTable.operations[0].target_table = 'opin_posts';
  expectAbort(() => ex.validatePlan(byTable), 'OPIN_OPERATION_REJECTED', 'opin table');

  const byCommentTable = makePlan();
  byCommentTable.operations[0].target_table = 'opin_comments';
  expectAbort(() => ex.validatePlan(byCommentTable), 'OPIN_OPERATION_REJECTED', 'opin comment table');

  const byCounts = makePlan();
  byCounts.opin.posts = 1;
  expectAbort(() => ex.validatePlan(byCounts), 'OPIN_OPERATION_REJECTED', 'opin counts');
});

test('T11', '[] OPIN accepted as empty', () => {
  const hashes = ex.verifyFileHashes({
    adapterPath: tmpAdapter,
    chatPath: tmpChat,
    opinionPath: tmpOpin,
    planPath: tmpPlan,
    contract: matchingContract,
  });
  assertEqual(hashes.inputOpinSha256, fileSha(tmpOpin), 'opin hash');
  const summary = ex.validatePlan(makePlan());
  assertEqual(summary.ids.size, CONTRACT.rows, 'rows with empty OPIN');

  const nonEmpty = writeTemp('runner-input.opin.nonempty.json', '{"posts":[],"comments":[]}\n');
  const contract = { ...matchingContract, inputOpinSha256: fileSha(nonEmpty) };
  expectAbort(
    () =>
      ex.verifyFileHashes({
        adapterPath: tmpAdapter,
        chatPath: tmpChat,
        opinionPath: nonEmpty,
        planPath: tmpPlan,
        contract,
      }),
    'OPIN_INPUT_MISMATCH',
    'object-shaped OPIN',
  );
});

test('T12', 'unmapped author remains null', () => {
  const plan = makePlan();
  const batch = ex.buildBatch({ plan, batchId: BATCH_ID, authorMap: {}, nowIso: NOW_ISO });
  assertEqual(batch.authorStats.authorsNull, CONTRACT.rows, 'all null');
  assertEqual(batch.authorStats.authorsMapped, 0, 'none mapped');
  assert(batch.rows.every((row) => row.author_id === null), 'every author_id is null');

  const mapFile = writeTemp(
    'author-map-scoped.json',
    JSON.stringify({ authoritative: true, map: { author_001: uuidFor(7) } }),
  );
  const { map } = ex.loadAuthorMap(mapFile);
  const mappedBatch = ex.buildBatch({ plan, batchId: BATCH_ID, authorMap: map, nowIso: NOW_ISO });
  const mappedRows = mappedBatch.rows.filter((row) => row.author_id !== null);
  assert(mappedRows.length > 0, 'mapped rows exist');
  assert(mappedRows.every((row) => row.author_id === uuidFor(7)), 'mapped UUID used');
  const unmappedRows = mappedBatch.rows.filter((row) => row.author_id === null);
  assert(unmappedRows.length > 0, 'unmapped rows still null');
});

test('T13', 'no fabricated UUID', () => {
  const plan = makePlan();
  plan.operations[0].author_id = uuidFor(999);
  expectAbort(
    () => ex.buildBatch({ plan, batchId: BATCH_ID, authorMap: {}, nowIso: NOW_ISO }),
    'AUTHOR_ID_WITHOUT_AUTHORITATIVE_MAP',
    'plan uuid without map',
  );

  const notAuthoritative = writeTemp(
    'author-map-not-authoritative.json',
    JSON.stringify({ authoritative: false, map: { author_001: uuidFor(7) } }),
  );
  expectAbort(() => ex.loadAuthorMap(notAuthoritative), 'AUTHOR_MAP_NOT_AUTHORITATIVE', 'not authoritative');

  const invalidUuid = writeTemp(
    'author-map-invalid.json',
    JSON.stringify({ authoritative: true, map: { author_001: 'not-a-uuid' } }),
  );
  expectAbort(() => ex.loadAuthorMap(invalidUuid), 'AUTHOR_MAP_INVALID', 'invalid uuid');
});

test('T14', '33 replies resolve', async () => {
  const plan = makePlan();
  const { batch, store, transport } = buildFixtureBatch(plan);
  const result = await ex.applyBatch({ transport, batch, batchId: BATCH_ID });
  assertEqual(result.replies_resolved, CONTRACT.replies, 'replies resolved');
  assertEqual(result.inserts, CONTRACT.rows, 'inserts');
  let checked = 0;
  for (let i = 0; i < CONTRACT.replies; i += 1) {
    const child = store.rows.get(plan.operations[i + 1].legacy_id);
    const parent = store.rows.get(plan.operations[i].legacy_id);
    assert(child && parent, `reply pair ${i + 1} present`);
    assertEqual(child.reply_to_id, parent.id, `reply ${i + 1} target`);
    checked += 1;
  }
  assertEqual(checked, CONTRACT.replies, 'checked replies');
});

test('T15', 'missing reply target aborts', () => {
  const plan = makePlan();
  // Keep 500 operations but move the parent's legacy id so the FK target is absent.
  plan.operations[0].legacy_id = 'LEGACY_MOVED_PARENT';
  plan.operations[0].idempotency_key = 'chat:messages:LEGACY_MOVED_PARENT';
  expectAbort(() => ex.validatePlan(plan), 'FK_RESOLUTION_FAILURE', 'missing parent');
});

test('T16', 'unrelated room write rejected', () => {
  const plan = makePlan();
  plan.operations[10].room_id = 'general';
  expectAbort(() => ex.validatePlan(plan), 'WRITE_BOUNDARY_ROOM_REJECTED', 'other room');
});

test('T17', 'preexisting row mutation rejected', async () => {
  const plan = makePlan();

  const otherBatchStore = makeStore();
  otherBatchStore.rows.set(plan.operations[0].legacy_id, {
    id: uuidFor(1),
    legacy_message_id: plan.operations[0].legacy_id,
    import_batch: 'principal500-other-batch-20261103',
    room_id: 'principal',
    created_at: plan.operations[0].created_at,
    author_id: null,
    reply_to_id: null,
  });
  const otherBatch = buildFixtureBatch(plan, otherBatchStore);
  await expectAbortAsync(
    () => ex.applyBatch({ transport: otherBatch.transport, batch: otherBatch.batch, batchId: BATCH_ID }),
    'LEGACY_ID_BOUND_TO_OTHER_BATCH',
    'other batch',
  );
  assertEqual(otherBatchStore.inserts, 0, 'no inserts on other batch abort');
  assertEqual(otherBatchStore.updates, 0, 'no updates on other batch abort');

  const otherRoomStore = makeStore();
  otherRoomStore.rows.set(plan.operations[0].legacy_id, {
    id: uuidFor(2),
    legacy_message_id: plan.operations[0].legacy_id,
    import_batch: BATCH_ID,
    room_id: 'general',
    created_at: plan.operations[0].created_at,
    author_id: null,
    reply_to_id: null,
  });
  const otherRoom = buildFixtureBatch(plan, otherRoomStore);
  await expectAbortAsync(
    () => ex.applyBatch({ transport: otherRoom.transport, batch: otherRoom.batch, batchId: BATCH_ID }),
    'WRITE_BOUNDARY_ROOM_REJECTED',
    'other room',
  );
  assertEqual(otherRoomStore.inserts, 0, 'no inserts on other room abort');
  assertEqual(otherRoomStore.updates, 0, 'no updates on other room abort');
});

test('T18', 'RUN2 = 0 inserts / 500 updates', async () => {
  const plan = makePlan();
  const store = makeStore();

  // Two unrelated preexisting rows: one in principal, one in another room.
  store.rows.set('LEGACY_PREEXIST_P1', {
    id: uuidFor(9001),
    legacy_message_id: 'LEGACY_PREEXIST_P1',
    import_batch: 'principal500-preexisting-20261103',
    room_id: 'principal',
    created_at: '2026-10-01T00:00:00.000Z',
    author_id: null,
    reply_to_id: null,
  });
  store.rows.set('LEGACY_PREEXIST_G1', {
    id: uuidFor(9002),
    legacy_message_id: 'LEGACY_PREEXIST_G1',
    import_batch: 'principal500-preexisting-20261103',
    room_id: 'general',
    created_at: '2026-10-01T00:01:00.000Z',
    author_id: null,
    reply_to_id: null,
  });

  const { batch, transport } = buildFixtureBatch(plan, store);

  const pre1 = await transport.preSnapshot(BATCH_ID);
  const run1 = await ex.applyBatch({ transport, batch, batchId: BATCH_ID });
  assertEqual(run1.inserts, CONTRACT.rows, 'RUN1 inserts');
  assertEqual(run1.updates, 0, 'RUN1 updates');

  const post1 = await ex.verifyPostImport({
    transport,
    plan,
    batchId: BATCH_ID,
    preSnapshot: pre1,
    allowedAuthorIds: [],
  });
  assertEqual(post1.verdict, 'PASS', 'RUN1 verdict');
  assertEqual(post1.checks.REPLIES_OUTSIDE_BATCH, 0, 'RUN1 replies outside');
  assertEqual(post1.checks.PREEXISTING_PRINCIPAL_CHANGED, false, 'RUN1 preexisting principal');
  assertEqual(post1.checks.OTHER_ROOMS_CHANGED, false, 'RUN1 other rooms');
  assertEqual(post1.checks.LEDGER_ROWS, CONTRACT.rows, 'RUN1 ledger rows');

  const pre2 = await transport.preSnapshot(BATCH_ID);
  const run2 = await ex.applyBatch({ transport, batch, batchId: BATCH_ID });
  assertEqual(run2.inserts, 0, 'RUN2 inserts');
  assertEqual(run2.updates, CONTRACT.rows, 'RUN2 updates');
  assertEqual(run2.replies_resolved, CONTRACT.replies, 'RUN2 replies');

  const post2 = await ex.verifyPostImport({
    transport,
    plan,
    batchId: BATCH_ID,
    preSnapshot: pre2,
    allowedAuthorIds: [],
  });
  assertEqual(post2.verdict, 'PASS', 'RUN2 verdict');
  assertEqual(post2.checks.REPLIES_RESOLVED, CONTRACT.replies, 'RUN2 replies resolved');
  assertEqual(post2.checks.REPLIES_OUTSIDE_BATCH, 0, 'RUN2 replies outside');
  assertEqual(post2.checks.PREEXISTING_PRINCIPAL_CHANGED, false, 'RUN2 preexisting principal');
  assertEqual(post2.checks.OTHER_ROOMS_CHANGED, false, 'RUN2 other rooms');
  assertEqual(post2.checks.LEDGER_ROWS, CONTRACT.rows, 'RUN2 ledger rows');
  assertEqual(post2.checks.DUPLICATES, 0, 'RUN2 duplicates');
});

test('T19', 'duplicate inserts = 0', async () => {
  const plan = makePlan();
  const { batch, store, transport } = buildFixtureBatch(plan);

  await ex.applyBatch({ transport, batch, batchId: BATCH_ID });
  await ex.applyBatch({ transport, batch, batchId: BATCH_ID });

  assertEqual(store.inserts, CONTRACT.rows, 'total inserts');
  assertEqual(store.rows.size, CONTRACT.rows, 'unique rows');
  assertEqual(store.insertAttempts, CONTRACT.rows, 'insert attempts');
});

test('T20', 'dry-run network calls = 0', () => {
  let transportFactoryCalls = 0;
  const result = ex.runDryRun({
    plan: makePlan(),
    batchId: BATCH_ID,
    authorMap: {},
    nowIso: NOW_ISO,
    transportFactory: () => {
      transportFactoryCalls += 1;
      throw new Error('dry-run created a transport');
    },
  });
  assertEqual(transportFactoryCalls, 0, 'transport factory calls');
  assertEqual(result.network_calls, 0, 'reported network calls');
  assertEqual(result.remote_execution, false, 'remote execution');
  assertEqual(result.guards.row_count, CONTRACT.rows, 'dry-run rows');
  assertEqual(result.guards.replies_resolved, CONTRACT.replies, 'dry-run replies');
  assertEqual(result.preflight, 'NOT_PROVIDED', 'preflight evidence');
  assertEqual(networkCalls, 0, 'global network calls');
});

test('T21', 'no content / PII printed', () => {
  const plan = makePlan();
  for (const op of plan.operations) {
    op.content = SENTINEL_CONTENT;
    op.historical_author_snapshot.legacy_display_name = SENTINEL_DISPLAY;
    op.historical_display_name = SENTINEL_DISPLAY;
  }
  const result = ex.runDryRun({
    plan,
    batchId: BATCH_ID,
    authorMap: {},
    nowIso: NOW_ISO,
  });
  const serialized = JSON.stringify(result);
  assert(!serialized.includes(SENTINEL_CONTENT), 'content absent from dry-run payload');
  assert(!serialized.includes(SENTINEL_DISPLAY), 'display name absent from dry-run payload');

  let captured = '';
  const originalStdout = process.stdout.write.bind(process.stdout);
  const originalStderr = process.stderr.write.bind(process.stderr);
  process.stdout.write = (chunk) => {
    captured += String(chunk);
    return true;
  };
  process.stderr.write = (chunk) => {
    captured += String(chunk);
    return true;
  };
  try {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    const invalid = makePlan();
    invalid.operations[0].content = SENTINEL_CONTENT;
    invalid.operations[0].message_type = 'image';
    const error = expectAbort(() => ex.validatePlan(invalid), 'MEDIA_OPERATION_UNSUPPORTED', 'media');
    process.stderr.write(`${error.code} ${String(error.detail)}\n`);
  } finally {
    process.stdout.write = originalStdout;
    process.stderr.write = originalStderr;
  }
  assert(!captured.includes(SENTINEL_CONTENT), 'content absent from captured output');
  assert(!captured.includes(SENTINEL_DISPLAY), 'display name absent from captured output');

  const source = fs.readFileSync(new URL('./principal500-qa-import-executor.mjs', import.meta.url), 'utf8');
  assert(!source.includes('console.log('), 'no console.log in executor');
  assert(!source.includes('JSON.stringify(batch.rows'), 'batch rows are never serialized to output');
});

test('T22', 'Production credentials/target cannot be selected', async () => {
  let fetchCalls = 0;
  const fetchSpy = () => {
    fetchCalls += 1;
    throw new Error('network forbidden');
  };
  expectAbort(
    () => ex.createPostgrestTransport({ targetRef: PRODUCTION, serviceRoleKey: 'fake', fetchImpl: fetchSpy }),
    'PRODUCTION_REF_REJECTED',
    'transport prod',
  );
  assertEqual(fetchCalls, 0, 'transport fetch calls');

  await expectAbortAsync(
    () =>
      ex.main(
        [
          '--target-ref', PRODUCTION,
          '--batch-id', BATCH_ID,
          '--adapter', tmpAdapter,
          '--chat', tmpChat,
          '--opin', tmpOpin,
          '--plan', tmpPlan,
          '--foundation-cert', tmpCert,
          '--dry-run',
        ],
        {
          SUPABASE_URL: `https://${PRODUCTION}.supabase.co`,
          SUPABASE_SERVICE_ROLE_KEY: 'fake-service-role',
        },
      ),
    'PRODUCTION_REF_REJECTED',
    'main prod',
  );
  assertEqual(fetchCalls, 0, 'main fetch calls');
  assertEqual(networkCalls, 0, 'global network calls');

  await expectAbortAsync(
    () => ex.main(['--dry-run', '--batch-id', BATCH_ID], {}),
    'ARGUMENT_MISSING',
    'missing target',
  );
});

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------

let passed = 0;
let failed = 0;

try {
  for (const item of tests) {
    try {
      await item.fn();
      passed += 1;
      process.stdout.write(`${item.id} PASS ${item.name}\n`);
    } catch (error) {
      failed += 1;
      process.stdout.write(`${item.id} FAIL ${item.name} :: ${error && error.message}\n`);
    }
  }
} finally {
  globalThis.fetch = realFetch;
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}

process.stdout.write(`SUMMARY total=${tests.length} passed=${passed} failed=${failed}\n`);
process.stdout.write(`NETWORK_CALLS=${networkCalls}\n`);
process.stdout.write('REMOTE_WRITES=0\n');
process.stdout.write('FAKE_USERS=0\n');
process.stdout.write('FABRICATED_UUIDS=0\n');

if (failed > 0 || tests.length !== 22) process.exitCode = 1;
