#!/usr/bin/env node
/**
 * Local negative/positive tests for PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs
 *
 * The whole run replaces globalThis.fetch with a rejecting counter. Every
 * fixture is synthetic. The tests prove that the verifier:
 *
 *   - PASSES a fully repaired fixture;
 *   - FAILS when reaction hydration throws and discards base messages;
 *   - FAILS when the read returns only 100 rows with no continuation;
 *   - FAILS when a cursor repeats rows;
 *   - FAILS when a cursor skips rows;
 *   - FAILS when the write payload uses reply_to instead of reply_to_id;
 *   - FAILS when the mapper ignores reply_to_id;
 *   - FAILS when a reply target is missing.
 *
 * It also proves the Production guard and the read-only transport reject
 * writes before fetch, and that the real source is analyzed read-only.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_SOURCE_ROOT,
  GATE,
  QA_REF,
  PRODUCTION_REF,
  BATCH_ID,
  ROOM,
  assertRef,
  ReadOnlyTransport,
  runAllChecks,
  checkReactionsFailSoft,
  checkPaginationAvailable,
  checkReplyWriteContract,
  checkReplyReadContract,
  makeSyntheticCorpus,
  runQaReadOnly,
} from './PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

let networkCalls = 0;
globalThis.fetch = async () => {
  networkCalls += 1;
  throw new Error('NETWORK_FORBIDDEN_IN_LOCAL_VERIFIER_TESTS');
};

// ── Minimal test harness ─────────────────────────────────────────────────────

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
const ok = (value, label) => {
  if (!value) throw new Error(label || 'EXPECTED_TRUE');
};
const rejects = async (fn, expected, label) => {
  try {
    await fn();
  } catch (error) {
    ok(
      String(error?.message || error).includes(expected),
      `${label || 'REJECT'}: got ${error?.message || error}`
    );
    return;
  }
  throw new Error(`${label || 'REJECT'}: did not throw`);
};

// ── Synthetic fixture source ─────────────────────────────────────────────────
//
// The fixture is a small but contract-faithful chat service. It is not the
// production source. `fixtureSource()` produces the repaired contract; options
// inject one named defect at a time, so the verifier's failure is attributable.

function fixtureSource(options = {}) {
  const {
    reactionsFailSoft = true,
    pagination = true,
    paginationDefect = null,
    writeColumn = 'reply_to_id',
    replyRead = true,
  } = options;

  const reactionsOpen = reactionsFailSoft ? 'try {' : '';
  const reactionsClose = reactionsFailSoft
    ? '} catch (error) { return list.map((message) => ({ ...message, reactions: { ...DEFAULT_REACTION_COUNTS } })); }'
    : '';
  const replySource = replyRead
    ? 'row.__replyTarget || row.reply_to || row.replyTo'
    : 'row.reply_to || row.replyTo';
  const writeField = writeColumn === 'reply_to_id'
    ? 'reply_to_id: resolveReplyId(messageData.replyTo || messageData.reply_to),'
    : 'reply_to: normalizeReplyTo(messageData.replyTo || messageData.reply_to),';

  let paginationCondition = pagination ? 'cursor' : 'false';
  let cursorDefect = '';
  let nextCursorExpr = pagination
    ? "hasMore && last ? last.created_at + '|' + last.id : null"
    : 'null';
  if (paginationDefect === 'repeat') {
    paginationCondition = 'false';
    nextCursorExpr = "last ? last.created_at + '|' + last.id : null";
  } else if (paginationDefect === 'skip') {
    paginationCondition = 'cursor';
    cursorDefect = "time = new Date(Date.parse(time) - 60000).toISOString();";
    nextCursorExpr = "hasMore && last ? last.created_at + '|' + last.id : null";
  }
  const cursorParam = pagination || paginationDefect ? ', cursor = null' : '';

  return `const DEFAULT_REACTION_COUNTS = { like: 0, dislike: 0, fire: 0, heart: 0, devil: 0 };

const normalizeReplyTo = (value) => {
  if (!value) return null;
  if (typeof value === 'string') {
    return { messageId: value, username: 'Usuario', content: '', type: 'text' };
  }
  const messageId = value.messageId || value.message_id || value.id;
  if (!messageId) return null;
  return {
    messageId: String(messageId),
    username: String(value.username || value.author_name || 'Usuario').slice(0, 80),
    content: String(value.content || value.message || '').slice(0, 500),
    type: value.type || value.message_type || 'text',
  };
};

const normalizeReactionCounts = (reactions = []) => {
  const counts = { ...DEFAULT_REACTION_COUNTS };
  for (const reaction of (Array.isArray(reactions) ? reactions : [])) {
    const key = reaction && reaction.reaction;
    if (key && Object.prototype.hasOwnProperty.call(counts, key)) counts[key] += 1;
  }
  return counts;
};

const resolveReplyId = (value) => {
  if (!value) return null;
  if (typeof value === 'string') return value;
  return value.messageId || value.message_id || value.id || null;
};

const ensureClient = async () => {
  if (!supabase) throw new Error('Supabase no configurado');
  return supabase;
};

const hydrateMessageReactions = async (messages = []) => {
  const list = Array.isArray(messages) ? messages : [];
  if (!list.length) return list;
  ${reactionsOpen}
  const client = await ensureClient();
  const ids = list.map((message) => message.id).filter(Boolean);
  const { data, error } = await client
    .from('message_reactions')
    .select('message_id, reaction')
    .in('message_id', ids);
  if (error) throw error;
  const grouped = new Map();
  for (const reaction of (data || [])) {
    if (!grouped.has(reaction.message_id)) grouped.set(reaction.message_id, []);
    grouped.get(reaction.message_id).push(reaction);
  }
  return list.map((message) => ({
    ...message,
    reactions: normalizeReactionCounts(grouped.get(message.id) || []),
  }));
  ${reactionsClose}
};

export const normalizeMessage = (row = {}) => {
  const replySource = ${replySource};
  return {
    id: row.id,
    roomId: row.room_id,
    userId: row.author_id || null,
    username: (row.historical_author && row.historical_author.legacy_display_name) || row.author_id || 'Usuario no disponible',
    content: row.content || '',
    type: row.message_type || 'text',
    mediaPath: row.media_path || null,
    timestamp: row.created_at,
    replyTo: normalizeReplyTo(replySource),
    reactions: normalizeReactionCounts(row.reactions || []),
    clientId: row.client_id || null,
  };
};

export const validateMessagePayload = (input = {}) => {
  const messageData = input || {};
  const content = String(messageData.content || '').trim();
  if (!content && !messageData.mediaPath && !messageData.media_path) {
    throw new Error('Mensaje vacío');
  }
  return {
    content,
    message_type: messageData.type || messageData.message_type || 'text',
    media_path: messageData.mediaPath || messageData.media_path || null,
    media_bucket: messageData.mediaBucket || messageData.media_bucket || null,
    media_mime: messageData.mediaMime || messageData.media_mime || null,
    media_size: messageData.mediaSize || messageData.media_size || null,
    ${writeField}
  };
};

export const sendMessage = async (roomId, messageData = {}) => {
  await ensureClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('No autenticado');
  const payload = validateMessagePayload(messageData);
  const { data, error } = await supabase
    .from('messages')
    .insert({ room_id: roomId, author_id: user.id, client_id: messageData.clientId || null, ...payload })
    .select('*')
    .single();
  return { message: data ? normalizeMessage(data) : null, error };
};

export const getRoomMessages = async (roomId, limit = 50${cursorParam}) => {
  try {
    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 100));
    let query = supabase
      .from('messages')
      .select('*')
      .eq('room_id', roomId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false });

    if (${paginationCondition}) {
      const parts = String(cursor).split('|');
      let time = parts[0];
      const id = parts[1];
      ${cursorDefect}
      query = query.or('created_at.lt."' + time + '",and(created_at.eq."' + time + '",id.lt."' + id + '")');
    }

    query = query.limit(safeLimit + 1);
    const { data, error } = await query;
    if (error) return { messages: [], error, hasMore: false, nextCursor: null };

    const raw = Array.isArray(data) ? data : [];
    const hasMore = raw.length > safeLimit;
    const rows = hasMore ? raw.slice(0, safeLimit) : raw;
    const targetIds = [...new Set(rows.filter((row) => row.reply_to_id).map((row) => row.reply_to_id))];
    const targets = new Map();
    if (targetIds.length) {
      const response = await supabase
        .from('messages')
        .select('*')
        .in('id', targetIds)
        .is('deleted_at', null);
      for (const target of (response.data || [])) targets.set(target.id, target);
    }
    const enriched = rows.map((row) => ({
      ...row,
      __replyTarget: row.reply_to_id ? targets.get(row.reply_to_id) || null : null,
    }));
    const normalized = enriched.map((row) => normalizeMessage(row));
    const hydrated = await hydrateMessageReactions(normalized);
    hydrated.reverse();
    const last = rows[rows.length - 1] || null;
    const nextCursor = ${nextCursorExpr};
    return { messages: hydrated, error: null, hasMore, nextCursor };
  } catch (error) {
    return { messages: [], error, hasMore: false, nextCursor: null };
  }
};
`;
}

const runFixtureChecks = async (source) => ({
  reactions: await checkReactionsFailSoft(source),
  pagination: await checkPaginationAvailable(source),
  write: await checkReplyWriteContract(source),
  read: await checkReplyReadContract(source),
});

// ── Tests ────────────────────────────────────────────────────────────────────

const run = async () => {
  // Ref guards
  await test('QA_REF_ACCEPTED', () => {
    eq(assertRef(`https://${QA_REF}.supabase.co`), QA_REF);
  });
  await test('PRODUCTION_REF_REJECTED', () => rejects(
    () => assertRef(`https://${PRODUCTION_REF}.supabase.co`),
    'PRODUCTION_TARGET_FORBIDDEN'
  ));
  await test('EXTRA_A_QA_REF_REJECTED', () => rejects(
    () => assertRef('https://lbabocnkvdxjuddbaaarn.supabase.co'),
    'TARGET_REF_REJECTED'
  ));
  await test('UNKNOWN_REF_REJECTED', () => rejects(
    () => assertRef('https://unknownproject123.supabase.co'),
    'TARGET_REF_REJECTED'
  ));
  await test('MALFORMED_URL_REJECTED', () => rejects(
    () => assertRef('https://example.com'),
    'TARGET_URL_INVALID'
  ));

  // Read-only transport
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

  // Repaired fixture: all four must PASS
  await test('REPAIRED_CONTRACT_ALL_PASS', async () => {
    const checks = await runFixtureChecks(fixtureSource());
    eq(checks.reactions.status, 'PASS', `reactions ${checks.reactions.code}`);
    eq(checks.pagination.status, 'PASS', `pagination ${checks.pagination.code}`);
    eq(checks.write.status, 'PASS', `write ${checks.write.code}`);
    eq(checks.read.status, 'PASS', `read ${checks.read.code}`);
    eq(checks.pagination.evidence.reachable_rows, 500, 'reachable');
    eq(checks.pagination.evidence.unique_rows, 500, 'unique');
    eq(checks.pagination.evidence.duplicates, 0, 'duplicates');
    eq(checks.read.evidence.renderable, '33/33', 'renderable');
  });

  // Negative: reaction hydration throws and the read discards base messages
  await test('NEGATIVE_REACTION_THROW_DISCARDS_BASE_MESSAGES', async () => {
    const result = await checkReactionsFailSoft(fixtureSource({ reactionsFailSoft: false }));
    eq(result.status, 'FAIL');
    ok(
      ['REACTIONS_FAILURE_DISCARDS_BASE_MESSAGES', 'READ_THREW_ON_REACTIONS_FAILURE'].includes(result.code),
      `unexpected code ${result.code}`
    );
    eq(result.evidence.delivered_messages ?? 0, 0, 'delivered');
  });

  // Negative: only 100 rows, no continuation token
  await test('NEGATIVE_NO_PAGINATION_RETURNS_ONLY_100', async () => {
    const result = await checkPaginationAvailable(fixtureSource({ pagination: false }));
    eq(result.status, 'FAIL');
    eq(result.code, 'NO_CONTINUATION_TOKEN', result.code);
    eq(result.evidence.unique_rows, 100, 'unique');
    eq(result.evidence.missing, 400, 'missing');
  });

  // Negative: cursor repeats the same rows
  await test('NEGATIVE_CURSOR_REPEAT_FAILS', async () => {
    const result = await checkPaginationAvailable(fixtureSource({ paginationDefect: 'repeat' }));
    eq(result.status, 'FAIL');
    ok(['CURSOR_LOOP', 'CURSOR_REPEATS_ROWS'].includes(result.code), `unexpected code ${result.code}`);
  });

  // Negative: cursor skips rows
  await test('NEGATIVE_CURSOR_SKIP_FAILS', async () => {
    const result = await checkPaginationAvailable(fixtureSource({ paginationDefect: 'skip' }));
    eq(result.status, 'FAIL');
    ok(['ROWS_MISSING', 'CURSOR_LOOP'].includes(result.code), `unexpected code ${result.code}`);
    ok(result.evidence.unique_rows < 500, `unique ${result.evidence.unique_rows}`);
  });

  // Negative: write payload uses reply_to
  await test('NEGATIVE_WRITE_USES_REPLY_TO_FAILS', async () => {
    const result = await checkReplyWriteContract(fixtureSource({ writeColumn: 'reply_to' }));
    eq(result.status, 'FAIL');
    eq(result.code, 'WRITE_PAYLOAD_USES_REPLY_TO_COLUMN', result.code);
    eq(result.evidence.validate_reply_to, true, 'validate_reply_to');
    eq(result.evidence.insert_reply_to, true, 'insert_reply_to');
  });

  // Negative: mapper ignores reply_to_id
  await test('NEGATIVE_MAPPER_IGNORES_REPLY_TO_ID_FAILS', async () => {
    const result = await checkReplyReadContract(fixtureSource({ replyRead: false }));
    eq(result.status, 'FAIL');
    eq(result.code, 'MAPPER_IGNORES_REPLY_TO_ID', result.code);
    eq(result.evidence.mapped_reply_objects, 0, 'mapped');
  });

  // Negative: reply target missing
  await test('NEGATIVE_REPLY_TARGET_MISSING_FAILS', async () => {
    const corpus = makeSyntheticCorpus({ count: 40, replyCount: 33, missingTargets: true });
    const result = await checkReplyReadContract(fixtureSource(), { corpus });
    eq(result.status, 'FAIL');
    eq(result.code, 'REPLY_TARGET_MISSING', result.code);
    eq(result.evidence.targets_missing, 1, 'targets_missing');
  });

  // QA plan must not touch the network and must keep the Production guard
  await test('QA_READONLY_PLAN_IS_NETWORK_FREE', async () => {
    const plan = await runQaReadOnly({ execute: false });
    eq(plan.executed, false, 'executed');
    eq(plan.network_calls, 0, 'network');
    eq(plan.target_ref, QA_REF, 'target');
    eq(plan.production_ref, PRODUCTION_REF, 'production');
    eq(plan.production_rejected, true, 'production_rejected');
    eq(plan.methods_allowed, ['GET', 'HEAD'], 'methods');
    eq(plan.batch_id, BATCH_ID, 'batch');
    ok(plan.select_fields.includes('reply_to_id'), 'reply_to_id selected');
    ok(!plan.select_fields.includes('content'), 'content not selected');
    eq(networkCalls, 0, 'global network');
  });

  // The real current source is analyzed read-only and the verifier is ready
  const realReport = await runAllChecks(DEFAULT_SOURCE_ROOT);
  await test('REAL_SOURCE_ANALYZED_READ_ONLY', () => {
    eq(realReport.verifier_ready, true, 'verifier_ready');
    eq(Object.keys(realReport.checks).length, 4, 'check count');
    for (const [key, check] of Object.entries(realReport.checks)) {
      ok(['PASS', 'FAIL'].includes(check.status), `${key} status ${check.status}`);
      ok(typeof check.code === 'string' && check.code.length > 0, `${key} code`);
    }
    eq(realReport.flags.source_changed, false, 'source_changed');
    eq(realReport.network_calls, 0, 'network');
    eq(realReport.qa_readonly.production_rejected, true, 'production_rejected');
  });

  await test('REAL_SOURCE_HASH_STABLE', () => {
    ok(realReport.flags.source_hashes_stable === true, 'source hashes stable');
    const service = realReport.source_inventory.chat_service;
    ok(service && /^[0-9a-f]{64}$/.test(service.sha256), 'service sha256');
  });

  eq(networkCalls, 0, 'FINAL_NETWORK');

  const output = {
    gate: GATE,
    runner: 'LOCAL_VERIFIER_TESTS.mjs',
    total: results.length,
    passed: results.filter((row) => row.status === 'PASS').length,
    failed: results.filter((row) => row.status === 'FAIL').length,
    network_calls: networkCalls,
    production_contacted: false,
    qa_contacted: false,
    baseline: {
      final_verdict: realReport.final_verdict,
      verifier_ready: realReport.verifier_ready,
      checks: Object.fromEntries(
        Object.entries(realReport.checks).map(([key, check]) => [
          key,
          { status: check.status, code: check.code },
        ])
      ),
      source_inventory: realReport.source_inventory,
      source_changed: realReport.flags.source_changed,
    },
    results,
  };
  fs.writeFileSync(
    path.join(HERE, 'LOCAL_VERIFIER_TEST_OUTPUT.json'),
    `${JSON.stringify(output, null, 2)}\n`,
    'utf8'
  );
  console.log(JSON.stringify({
    total: output.total,
    passed: output.passed,
    failed: output.failed,
    network_calls: output.network_calls,
    baseline: output.baseline.checks,
    failures: results.filter((row) => row.status === 'FAIL'),
  }, null, 2));
  process.exit(output.failed === 0 && networkCalls === 0 ? 0 : 1);
};

run().catch((error) => {
  console.error('TEST_RUN_FAILED', String(error?.message || error));
  process.exit(1);
});
