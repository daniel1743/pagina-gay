#!/usr/bin/env node
/**
 * Pure local tests for the application-consumption certification.
 *
 * No network: globalThis.fetch is replaced with a rejecting counter for the
 * whole run. The tests exercise the exported guards and the faithful replica
 * of the browser normalizers on synthetic rows only.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  VM_KEYS,
  QA_REF,
  PRODUCTION_REF,
  assertRef,
  normalizeMessageContract,
  normalizeReplyTo,
  normalizeReactionCounts,
  ReadOnlyTransport,
} from './QA_APPLICATION_CONSUMPTION_AUDIT.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

let networkCalls = 0;
globalThis.fetch = async () => {
  networkCalls += 1;
  throw new Error('NETWORK_FORBIDDEN_IN_LOCAL_TESTS');
};

const results = [];
const test = async (name, fn) => {
  try {
    await fn();
    results.push({ test: name, status: 'PASS' });
  } catch (error) {
    results.push({ test: name, status: 'FAIL', error: String(error?.message || error) });
  }
};
const eq = (actual, expected, label) => {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) throw new Error(`${label || 'EQ'}: expected ${right}, got ${left}`);
};
const ok = (value, label) => { if (!value) throw new Error(label || 'EXPECTED_TRUE'); };
const rejects = async (fn, expected, label) => {
  try {
    await fn();
  } catch (error) {
    ok(String(error?.message || error).includes(expected), `${label || 'REJECT'}: got ${error?.message || error}`);
    return;
  }
  throw new Error(`${label || 'REJECT'}: did not throw`);
};

const HISTORICAL = {
  id: '11111111-1111-4111-8111-111111111111',
  room_id: 'principal',
  content: 'synthetic-content',
  message_type: 'text',
  created_at: '2026-10-15T13:14:42.548+00:00',
  author_id: null,
  historical_author: { legacy_display_name: 'redacted', profile_available: false },
  legacy_source: 'firebase',
  legacy_message_id: 'legacy-0001',
  reply_to_id: '22222222-2222-4222-8222-222222222222',
  import_batch: 'principal500-qa-retry-r1-20261103-1210',
  imported_at: '2026-11-03T15:08:52.223Z',
  client_id: null,
  edited_at: null,
  deleted_at: null,
};

const NEW_ROW = {
  ...HISTORICAL,
  id: '33333333-3333-4333-8333-333333333333',
  author_id: '44444444-4444-4444-8444-444444444444',
  historical_author: null,
  legacy_source: null,
  legacy_message_id: null,
  import_batch: null,
  imported_at: null,
  client_id: 'client-1',
  reply_to: { messageId: HISTORICAL.id, username: 'Usuario', content: 'x', type: 'text' },
};

const run = async () => {
  // Guards
  await test('QA_REF_ACCEPTED', () => {
    eq(assertRef(`https://${QA_REF}.supabase.co`), QA_REF);
  });
  await test('PRODUCTION_REF_REJECTED', () => rejects(
    () => assertRef(`https://${PRODUCTION_REF}.supabase.co`), 'PRODUCTION_TARGET_FORBIDDEN'
  ));
  await test('UNKNOWN_REF_REJECTED', () => rejects(
    () => assertRef('https://unknownproject123.supabase.co'), 'TARGET_REF_REJECTED'
  ));
  await test('MALFORMED_URL_REJECTED', () => rejects(
    () => assertRef('https://example.com'), 'TARGET_URL_INVALID'
  ));

  // Transport is read-only by construction
  const transport = new ReadOnlyTransport(`https://${QA_REF}.supabase.co`, 'test-key');
  await test('POST_METHOD_REJECTED_BEFORE_FETCH', async () => {
    await rejects(() => transport.request('/rest/v1/messages', { method: 'POST' }), 'WRITE_METHOD_FORBIDDEN');
    eq(networkCalls, 0, 'network');
    eq(transport.writesAttempted, 1, 'writesAttempted');
  });
  await test('PATCH_METHOD_REJECTED_BEFORE_FETCH', async () => {
    await rejects(() => transport.request('/rest/v1/messages', { method: 'PATCH' }), 'WRITE_METHOD_FORBIDDEN');
    eq(networkCalls, 0, 'network');
  });
  await test('DELETE_METHOD_REJECTED_BEFORE_FETCH', async () => {
    await rejects(() => transport.request('/rest/v1/messages', { method: 'DELETE' }), 'WRITE_METHOD_FORBIDDEN');
    eq(networkCalls, 0, 'network');
  });
  await test('NON_REST_PATH_REJECTED_BEFORE_FETCH', async () => {
    await rejects(() => transport.request('/auth/v1/user'), 'REST_PATH_FORBIDDEN');
    eq(networkCalls, 0, 'network');
  });

  // Historical message shape
  await test('HISTORICAL_VM_HAS_EXACT_KEY_SET', () => {
    eq(Object.keys(normalizeMessageContract(HISTORICAL, null)).sort(), [...VM_KEYS].sort());
  });
  await test('HISTORICAL_NULL_AUTHOR_PLACEHOLDER', () => {
    const vm = normalizeMessageContract(HISTORICAL, null);
    eq(vm.username, 'Usuario no disponible');
    eq(vm.authorAvailable, false);
    eq(vm.avatar, null);
    eq(vm.userId, null);
  });
  await test('HISTORICAL_TIMESTAMP_VALID', () => {
    const vm = normalizeMessageContract(HISTORICAL, null);
    eq(vm.timestamp, HISTORICAL.created_at);
    ok(Number.isFinite(vm.timestampMs), 'timestampMs');
  });
  await test('HISTORICAL_REPLY_TO_ID_IS_IGNORED', () => {
    const vm = normalizeMessageContract(HISTORICAL, null);
    eq(vm.replyTo, null);
  });
  await test('HISTORICAL_LEGACY_METADATA_DROPPED', () => {
    const vm = normalizeMessageContract(HISTORICAL, null);
    ok(!Object.keys(vm).some((key) => /legacy|import_batch|imported_at|historical/i.test(key)), 'legacy key leaked');
  });
  await test('HISTORICAL_REACTIONS_DEFAULT', () => {
    const vm = normalizeMessageContract(HISTORICAL, null);
    eq(vm.reactions, { like: 0, dislike: 0, fire: 0, heart: 0, devil: 0 });
  });
  await test('HISTORICAL_CONTENT_EMPTY_SAFE', () => {
    const vm = normalizeMessageContract({ ...HISTORICAL, content: null }, null);
    eq(vm.content, '');
  });

  // Author mapping
  await test('AVAILABLE_AUTHOR_RENDERED', () => {
    const vm = normalizeMessageContract(HISTORICAL, {
      id: 'a', name: 'Usuario', avatar: 'https://example.invalid/a.png', available: true,
    });
    eq(vm.username, 'Usuario');
    eq(vm.authorAvailable, true);
    eq(vm.avatar, 'https://example.invalid/a.png');
  });
  await test('UNAVAILABLE_AUTHOR_RENDERED_AS_PLACEHOLDER', () => {
    const vm = normalizeMessageContract(HISTORICAL, {
      id: 'a', name: 'Usuario no disponible', avatar: null, available: false,
    });
    eq(vm.username, 'Usuario no disponible');
    eq(vm.authorAvailable, false);
  });

  // Reply mapping
  await test('REPLY_JSON_MAPS_TO_VM', () => {
    const vm = normalizeMessageContract(NEW_ROW, null);
    eq(vm.replyTo, {
      messageId: HISTORICAL.id,
      username: 'Usuario',
      content: 'x',
      type: 'text',
    });
  });
  await test('INVALID_REPLY_BECOMES_NULL', () => {
    eq(normalizeReplyTo({}), null);
    eq(normalizeReplyTo(null), null);
    eq(normalizeReplyTo('x'), null);
  });
  await test('REPLY_OBJECT_IS_CLAMPED', () => {
    const vm = normalizeReplyTo({ messageId: 'a'.repeat(300), username: 'b'.repeat(300), content: 'c'.repeat(900) });
    eq(vm.messageId.length, 120);
    eq(vm.username.length, 80);
    eq(vm.content.length, 500);
  });
  await test('REACTION_COUNTS_AGGREGATE', () => {
    eq(normalizeReactionCounts([{ reaction: 'like' }, { reaction: 'like' }, { reaction: 'fire' }, { reaction: null }]), {
      like: 2, dislike: 0, fire: 1, heart: 0, devil: 0,
    });
  });

  // New vs historical
  await test('NEW_AND_HISTORICAL_VM_KEY_SETS_EQUAL', () => {
    eq(
      Object.keys(normalizeMessageContract(NEW_ROW, { name: 'Usuario', available: true, avatar: null })).sort(),
      Object.keys(normalizeMessageContract(HISTORICAL, null)).sort()
    );
  });
  await test('NEW_ROW_HAS_NO_LEGACY_FIELDS', () => {
    const vm = normalizeMessageContract(NEW_ROW, null);
    eq(vm.clientId, 'client-1');
    ok(!Object.keys(vm).some((key) => /legacy|import_batch|imported_at|historical/i.test(key)), 'legacy key leaked');
  });

  // Integrity math on a synthetic corpus
  await test('SYNTHETIC_CORPUS_INTEGRITY', () => {
    const rows = Array.from({ length: 500 }, (_, index) => ({
      id: `id-${index}`,
      legacy_message_id: `legacy-${index}`,
      created_at: new Date(1700000000000 + index * 1000).toISOString(),
      reply_to_id: index < 33 ? `id-${index === 0 ? 1 : 0}` : null,
      import_batch: 'principal500-qa-retry-r1-20261103-1210',
    }));
    eq(new Set(rows.map((row) => row.id)).size, 500);
    eq(new Set(rows.map((row) => row.legacy_message_id)).size, 500);
    eq(rows.filter((row) => row.reply_to_id).length, 33);
    eq(rows.filter((row) => row.reply_to_id && !rows.some((target) => target.id === row.reply_to_id)).length, 0);
    let monotonic = true;
    for (let index = 1; index < rows.length; index += 1) {
      if (Date.parse(rows[index].created_at) < Date.parse(rows[index - 1].created_at)) monotonic = false;
    }
    ok(monotonic, 'monotonic');
  });

  const output = {
    gate: 'V2_PRINCIPAL500_QA_APPLICATION_CONSUMPTION_CERTIFICATION_R1',
    runner: 'LOCAL_CONTRACT_TESTS.mjs',
    total: results.length,
    passed: results.filter((row) => row.status === 'PASS').length,
    failed: results.filter((row) => row.status === 'FAIL').length,
    network_calls: networkCalls,
    production_contacted: false,
    qa_contacted: false,
    results,
  };
  fs.writeFileSync(path.join(HERE, 'LOCAL_TEST_OUTPUT.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({
    total: output.total,
    passed: output.passed,
    failed: output.failed,
    network_calls: output.network_calls,
    failures: results.filter((row) => row.status === 'FAIL'),
  }, null, 2));
  process.exit(output.failed === 0 && networkCalls === 0 ? 0 : 1);
};

run().catch((error) => {
  console.error('TEST_RUN_FAILED', String(error?.message || error));
  process.exit(1);
});
