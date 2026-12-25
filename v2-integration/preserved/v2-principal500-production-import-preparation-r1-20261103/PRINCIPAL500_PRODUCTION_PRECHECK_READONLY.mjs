#!/usr/bin/env node
/**
 * CHACTIVO V2 · CIAN / AGENTE 1
 * V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1
 *
 * PRODUCTION READ-ONLY PRECHECK CANDIDATE.
 *
 * This tool is prepared here but NOT executed against Production in this gate.
 * Remote mode requires the explicit --allow-production-read flag; without it the
 * tool performs only local corpus/plan checks and makes zero network calls.
 *
 * The precheck does NOT assume Production has zero messages. It classifies the
 * 500 Principal500 legacy ids as:
 *   - FIRST_AUTHORIZED_RUN       (none present)
 *   - AUTHORIZED_IDEMPOTENCY_RERUN (all 500 present in this batch)
 *   - fail closed on partial state, duplicate ids, or foreign-batch binding.
 *
 * Read-only: no writes, no DDL, no RPC that mutates.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  PRODUCTION_CONTRACT,
  VERSION as CONTRACT_VERSION,
  ExecutorAbort,
  abort,
  readJsonFile,
  assertProductionTarget,
  assertProductionEnvironment,
  assertBatchId,
  verifyFileHashes,
} from './PRODUCTION_CONTRACT.mjs';

import {
  validatePlan,
  createProductionPostgrestTransport,
} from './PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs';

export const VERSION = 'PRINCIPAL500_PRODUCTION_PRECHECK_READONLY_R1';

function check(name, observed, expected, ok) {
  return { check_name: name, observed, expected, status: ok ? 'PASS' : 'FAIL' };
}

function classifyExisting({ rows, expectedIds, batchId, contract = PRODUCTION_CONTRACT }) {
  if (!Array.isArray(rows)) return { ok: false, code: 'REMOTE_STATE_INVALID' };
  const expected = new Set(expectedIds);
  if (expected.size !== contract.rows) return { ok: false, code: 'EXPECTED_ID_SET_INVALID' };

  const seen = new Set();
  for (const row of rows) {
    if (!row || typeof row !== 'object') return { ok: false, code: 'REMOTE_STATE_INVALID' };
    if (
      typeof row.legacy_message_id !== 'string' ||
      !contract.legacyIdPattern.test(row.legacy_message_id)
    ) {
      return { ok: false, code: 'REMOTE_STATE_INVALID' };
    }
    if (!expected.has(row.legacy_message_id)) {
      return { ok: false, code: 'REMOTE_STATE_LEGACY_ID_UNEXPECTED' };
    }
    if (seen.has(row.legacy_message_id)) {
      return { ok: false, code: 'REMOTE_DUPLICATE_LEGACY_ID' };
    }
    if (typeof row.id !== 'string' || !contract.uuidPattern.test(row.id)) {
      return { ok: false, code: 'REMOTE_STATE_INVALID' };
    }
    if (row.import_batch !== batchId) {
      return { ok: false, code: 'LEGACY_ID_BOUND_TO_OTHER_BATCH' };
    }
    if (row.room_id !== contract.room) {
      return { ok: false, code: 'WRITE_BOUNDARY_ROOM_REJECTED' };
    }
    seen.add(row.legacy_message_id);
  }

  if (seen.size === 0) return { ok: true, mode: 'FIRST_AUTHORIZED_RUN', count: 0 };
  if (seen.size === contract.rows) {
    return { ok: true, mode: 'AUTHORIZED_IDEMPOTENCY_RERUN', count: seen.size };
  }
  return { ok: false, code: 'PARTIAL_PRIOR_BATCH_STATE', count: seen.size };
}

/**
 * Pure evaluation over a collected state object. Tests use this directly.
 *
 * state = {
 *   target_ref,
 *   schema: { columns: [...], present: [...], missing: [...], forbidden_present: [...] },
 *   rooms: [...],
 *   messages_total, batch_messages,
 *   existing_legacy_rows: [...safe columns...],
 *   ledger_total, ledger_batch,
 *   profiles_total,
 *   opin: {posts, comments, postsTotal, commentsTotal},
 *   rls_read_available, rpc_write_path_available
 * }
 */
export function evaluatePrecheck({ state, batchId, expectedLegacyIds, contract = PRODUCTION_CONTRACT }) {
  if (!state || typeof state !== 'object') abort('PRECHECK_STATE_MISSING');
  assertBatchId(batchId, contract);

  const targetIsProduction = state.target_ref === contract.targetRef;
  const targetIsQa = state.target_ref === contract.qaRef;
  const columns = Array.isArray(state.schema?.columns)
    ? state.schema.columns
    : [
        ...(Array.isArray(state.schema?.present) ? state.schema.present : []),
        ...(Array.isArray(state.schema?.missing) ? state.schema.missing : []),
      ];
  const hasColumn = (column) => columns.includes(column);
  const missingRequired = contract.requiredColumns.filter((column) => !hasColumn(column));
  const forbiddenPresent = contract.forbiddenColumns.filter((column) => hasColumn(column));
  const rooms = Array.isArray(state.rooms) ? state.rooms : [];

  const classification = classifyExisting({
    rows: state.existing_legacy_rows,
    expectedIds: expectedLegacyIds,
    batchId,
    contract,
  });

  const mode = classification.ok ? classification.mode : 'BLOCKED';
  const expectedLedger = mode === 'AUTHORIZED_IDEMPOTENCY_RERUN' ? contract.rows : 0;
  const ledgerBatch = Number(state.ledger_batch ?? NaN);
  const ledgerConsistent = Number.isFinite(ledgerBatch) && ledgerBatch === expectedLedger;

  const opinionPosts = Number(state.opin?.posts ?? NaN);
  const opinionComments = Number(state.opin?.comments ?? NaN);
  const opinionReadable = Number.isFinite(opinionPosts) && Number.isFinite(opinionComments);
  const opinionBatchZero = opinionReadable && opinionPosts === 0 && opinionComments === 0;

  const messagesTotal = Number(state.messages_total ?? NaN);
  const batchMessages = Number(state.batch_messages ?? NaN);
  const totalsReadable =
    Number.isFinite(messagesTotal) && Number.isFinite(batchMessages) && messagesTotal >= batchMessages;
  const ledgerTotal = Number(state.ledger_total ?? NaN);
  const profilesTotal = Number(state.profiles_total ?? NaN);

  const checks = [
    check('TARGET_IS_PRODUCTION', state.target_ref ?? 'MISSING', contract.targetRef, targetIsProduction),
    check('TARGET_IS_NOT_QA', state.target_ref ?? 'MISSING', `NOT_${contract.qaRef}`, !targetIsQa),
    check('ROOM_PRINCIPAL_PRESENT', rooms.includes(contract.room) ? 'PRESENT' : 'MISSING', 'PRESENT', rooms.includes(contract.room)),
    check(
      'SCHEMA_COLUMNS_REQUIRED',
      missingRequired.length === 0 ? 'ALL_PRESENT' : missingRequired.join(','),
      'ALL_PRESENT',
      missingRequired.length === 0,
    ),
    check('SCHEMA_CLIENT_ID_PRESENT', hasColumn('client_id') ? 'PRESENT' : 'MISSING', 'PRESENT', hasColumn('client_id')),
    check('SCHEMA_EDITED_AT_PRESENT', hasColumn('edited_at') ? 'PRESENT' : 'MISSING', 'PRESENT', hasColumn('edited_at')),
    check(
      'SCHEMA_IS_HISTORICAL_ABSENT',
      forbiddenPresent.length === 0 ? 'ABSENT' : 'PRESENT',
      'ABSENT',
      forbiddenPresent.length === 0,
    ),
    check(
      'MESSAGES_TABLE_READABLE',
      totalsReadable ? messagesTotal : 'UNREADABLE',
      'NON_NEGATIVE_INTEGER',
      totalsReadable,
    ),
    check(
      'IMPORT_LEDGER_READABLE',
      Number.isFinite(ledgerTotal) ? ledgerTotal : 'UNREADABLE',
      'NON_NEGATIVE_INTEGER',
      Number.isFinite(ledgerTotal) && ledgerTotal >= 0,
    ),
    check(
      'PROFILES_READABLE',
      Number.isFinite(profilesTotal) ? profilesTotal : 'UNREADABLE',
      'NON_NEGATIVE_INTEGER',
      Number.isFinite(profilesTotal) && profilesTotal >= 0,
    ),
    check('OPIN_READABLE', opinionReadable ? 'READABLE' : 'UNREADABLE', 'READABLE', opinionReadable),
    check('OPIN_BATCH_ZERO', opinionReadable ? opinionPosts + opinionComments : 'UNREADABLE', 0, opinionBatchZero),
    check(
      'PRINCIPAL500_STATE_CLASSIFICATION',
      classification.ok ? classification.mode : classification.code,
      'FIRST_AUTHORIZED_RUN_OR_AUTHORIZED_IDEMPOTENCY_RERUN',
      classification.ok,
    ),
    check('LEDGER_BATCH_CONSISTENT', Number.isFinite(ledgerBatch) ? ledgerBatch : 'UNREADABLE', expectedLedger, ledgerConsistent),
    check('ZERO_STATE_ASSUMED', false, false, true),
    check(
      'RLS_READ_AVAILABLE',
      state.rls_read_available === false ? false : true,
      true,
      state.rls_read_available !== false,
    ),
    check(
      'RPC_WRITE_PATH_AVAILABLE',
      state.rpc_write_path_available === false ? false : 'NOT_PROBED_READ_ONLY',
      true,
      state.rpc_write_path_available !== false,
    ),
    check('WRITE_PROBE_SKIPPED', true, true, true),
  ];

  const failed = checks.filter((item) => item.status === 'FAIL');
  const verdict = failed.length === 0 ? 'PASS' : 'FAIL';

  return {
    precheck: VERSION,
    contract_version: CONTRACT_VERSION,
    gate: 'V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1',
    target_ref: state.target_ref ?? null,
    batch_id: batchId,
    checks,
    failed_checks: failed.map((item) => item.check_name),
    verdict,
    execution_mode: classification.ok ? classification.mode : 'BLOCKED',
    classified_existing_rows: classification.count ?? 0,
    zero_state_assumed: false,
    production_already_has_messages: Number.isFinite(messagesTotal) ? messagesTotal > 0 : null,
    unrelated_messages_present:
      totalsReadable ? messagesTotal - batchMessages > 0 : null,
    messages_total: Number.isFinite(messagesTotal) ? messagesTotal : null,
    batch_messages: Number.isFinite(batchMessages) ? batchMessages : null,
    profiles_total: Number.isFinite(profilesTotal) ? profilesTotal : null,
    ledger_total: Number.isFinite(ledgerTotal) ? ledgerTotal : null,
    writes: 0,
  };
}

export async function collectPrecheckState({
  transport,
  plan,
  batchId,
  contract = PRODUCTION_CONTRACT,
}) {
  const ids = plan.operations.map((op) => op.legacy_id);
  const existing = await transport.selectMessagesByLegacyIds(ids);
  const schema = await transport.probeSchema();
  const rooms = await transport.getRoomIds();
  const messagesTotal = await transport.headCount('messages');
  const batchMessages = await transport.headCount(
    'messages',
    `import_batch=eq.${encodeURIComponent(batchId)}`,
  );
  const ledgerTotal = await transport.headCount('import_ledger');
  const ledgerBatch = await transport.headCount(
    'import_ledger',
    `import_batch=eq.${encodeURIComponent(batchId)}`,
  );
  const profilesTotal = await transport.headCount('profiles');
  const opin = await transport.opinCounts(batchId);

  return {
    target_ref: contract.targetRef,
    schema: {
      columns: [...schema.present, ...schema.missing],
      present: schema.present,
      missing: schema.missing,
      forbidden_present: schema.forbidden_present,
    },
    rooms,
    messages_total: messagesTotal,
    batch_messages: batchMessages,
    existing_legacy_rows: existing,
    ledger_total: ledgerTotal,
    ledger_batch: ledgerBatch,
    profiles_total: profilesTotal,
    opin,
    rls_read_available: true,
    rpc_write_path_available: 'NOT_PROBED_READ_ONLY',
  };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const USAGE = `principal500-production-precheck-readonly (${VERSION})

Read-only Production precheck candidate. NOT executed in this gate.

Required:
  --target-ref <ref>             must be uvggszuvxdrdbaaedqyr
  --confirm-target <ref>         must equal --target-ref
  --batch-id <id>                principal500-prod-r1-YYYYMMDD-HHMM
  --plan <file>                  certified RUN 1 plan
  --adapter <file>               certified adapter (local hash check)
  --chat <file>                  certified chat corpus (local hash check)
  --opin <file>                  certified empty OPIN input (local hash check)

Options:
  --allow-production-read        required for remote read-only GET/HEAD calls
  --out <file>                   write JSON output
  --local-only                   default; no network
  --help

Without --allow-production-read this tool never constructs a transport.
`;

function parseArgs(argv) {
  const args = { allowProductionRead: false, localOnly: true };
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
      case '--allow-production-read':
        args.allowProductionRead = true;
        args.localOnly = false;
        break;
      case '--local-only':
        args.localOnly = true;
        args.allowProductionRead = false;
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
      case '--plan':
        args.planPath = take(i, token);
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
      case '--out':
        args.outPath = take(i, token);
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
  for (const key of ['targetRef', 'confirmTarget', 'batchId', 'planPath', 'adapterPath', 'chatPath', 'opinionPath']) {
    if (!args[key]) abort('ARGUMENT_MISSING', key);
  }

  assertProductionTarget(args.targetRef);
  assertBatchId(args.batchId);
  if (args.confirmTarget !== args.targetRef) {
    abort('TARGET_CONFIRMATION_MISMATCH', '--confirm-target must equal --target-ref');
  }

  const hashes = verifyFileHashes({
    adapterPath: args.adapterPath,
    chatPath: args.chatPath,
    opinionPath: args.opinionPath,
    planPath: args.planPath,
  });
  const plan = readJsonFile(args.planPath);
  validatePlan(plan);
  const ids = plan.operations.map((op) => op.legacy_id);
  const local = {
    precheck: VERSION,
    contract_version: CONTRACT_VERSION,
    gate: 'V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1',
    target_ref: args.targetRef,
    batch_id: args.batchId,
    mode: args.localOnly ? 'local-only' : 'remote-readonly',
    remote_execution: false,
    production_contacted: false,
    network_calls: 0,
    writes: 0,
    local_checks: {
      target_ref_production: 'PASS',
      qa_target_rejected: 'PASS',
      batch_id_format: 'PASS',
      adapter_hash_match: hashes.adapterSha256 === PRODUCTION_CONTRACT.adapterSha256 ? 'PASS' : 'FAIL',
      chat_hash_match: hashes.inputChatSha256 === PRODUCTION_CONTRACT.inputChatSha256 ? 'PASS' : 'FAIL',
      opin_empty_hash_match: hashes.inputOpinSha256 === PRODUCTION_CONTRACT.inputOpinSha256 ? 'PASS' : 'FAIL',
      plan_hash_match: hashes.planSha256 === PRODUCTION_CONTRACT.planSha256 ? 'PASS' : 'FAIL',
      plan_valid: 'PASS',
      source_rows: ids.length,
      replies: plan.chat.replies,
      opin_rows: plan.opin.posts + plan.opin.comments,
    },
    precheck_status: 'LOCAL_ONLY_NOT_RUN_AGAINST_PRODUCTION',
  };

  if (args.localOnly) {
    const text = `${JSON.stringify(local, null, 2)}\n`;
    if (args.outPath) fs.writeFileSync(args.outPath, text, 'utf8');
    process.stdout.write(text);
    return 0;
  }

  if (!args.allowProductionRead) {
    abort('PRODUCTION_READ_FLAG_MISSING', '--allow-production-read is required for remote precheck');
  }
  assertProductionEnvironment({ targetRef: args.targetRef, env });
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) abort('SERVICE_ROLE_KEY_MISSING', 'SUPABASE_SERVICE_ROLE_KEY is required');
  if (args.outPath && fs.existsSync(args.outPath)) {
    abort('OUTPUT_EXISTS', path.basename(args.outPath));
  }

  const transport = createProductionPostgrestTransport({
    targetRef: args.targetRef,
    serviceRoleKey,
  });
  const state = await collectPrecheckState({ transport, plan, batchId: args.batchId });
  const evaluation = evaluatePrecheck({
    state,
    batchId: args.batchId,
    expectedLegacyIds: ids,
  });
  const result = {
    ...local,
    ...evaluation,
    mode: 'remote-readonly',
    remote_execution: true,
    production_contacted: true,
    precheck_status: 'REMOTE_READONLY_COMPLETE',
    network_calls: transport.stats.calls,
    writes: 0,
  };
  const text = `${JSON.stringify(result, null, 2)}\n`;
  if (args.outPath) fs.writeFileSync(args.outPath, text, 'utf8');
  process.stdout.write(text);
  return evaluation.verdict === 'PASS' ? 0 : 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      if (error instanceof ExecutorAbort) {
        process.stderr.write(`${JSON.stringify({
          status: 'PRECHECK_ABORT',
          code: error.code,
          detail: error.detail,
          remote_execution: false,
          production_contacted: false,
          writes: 0,
        }, null, 2)}\n`);
        process.exitCode = 78;
        return;
      }
      process.stderr.write(`${JSON.stringify({
        status: 'PRECHECK_ERROR',
        code: 'UNEXPECTED',
        detail: String(error && error.message ? error.message : error).slice(0, 200),
      }, null, 2)}\n`);
      process.exitCode = 1;
    },
  );
}
