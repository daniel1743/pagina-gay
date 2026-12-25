#!/usr/bin/env node
/**
 * CHACTIVO V2 · CIAN / AGENTE 1
 * V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1
 *
 * PRODUCTION READ-ONLY POST-IMPORT VERIFIER CANDIDATE.
 *
 * Successor of QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql, adapted for
 * Production:
 *   - does NOT query any boolean historicity column;
 *   - does NOT assume Production had zero messages;
 *   - accepts authoritative Production-certified author mappings;
 *   - verifies the authorized batch, replies, ledger, and that pre-existing
 *     messages/profiles/OPIN were not changed.
 *
 * This gate never executes it against Production. Remote mode requires the
 * explicit --allow-production-read flag. This module exposes GET/HEAD only:
 * there is no write method.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  PRODUCTION_CONTRACT,
  VERSION as CONTRACT_VERSION,
  ExecutorAbort,
  abort,
  sha256Text,
  sha256File,
  readJsonFile,
  assertProductionTarget,
  assertProductionEnvironment,
  assertBatchId,
  loadProductionAuthorMap,
} from './PRODUCTION_CONTRACT.mjs';

import { computeVerification } from './PRODUCTION_VERIFIER_CHECKS.mjs';
import { validatePlan } from './PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs';

export const VERSION = 'PRINCIPAL500_PRODUCTION_VERIFIER_READONLY_R1';

const READ_TABLES = Object.freeze([
  'messages',
  'profiles',
  'opin_posts',
  'opin_comments',
  'import_ledger',
  'rooms',
]);

function parseTotal(header) {
  if (!header) return null;
  const part = String(header).split('/')[1];
  const total = Number(part);
  return Number.isFinite(total) ? total : null;
}

function chunk(values, size) {
  const out = [];
  for (let i = 0; i < values.length; i += size) out.push(values.slice(i, i + size));
  return out;
}

export function createProductionReadOnlyTransport({
  targetRef,
  serviceRoleKey,
  fetchImpl = globalThis.fetch,
  contract = PRODUCTION_CONTRACT,
}) {
  assertProductionTarget(targetRef, contract);
  if (!serviceRoleKey) abort('SERVICE_ROLE_KEY_MISSING', 'SUPABASE_SERVICE_ROLE_KEY is required');
  if (typeof fetchImpl !== 'function') abort('FETCH_UNAVAILABLE', 'fetch is not available');

  const base = `https://${targetRef}.supabase.co/rest/v1`;
  const stats = { calls: 0, methods: { GET: 0, HEAD: 0 }, writes: 0 };

  async function request(pathname, { method = 'GET', prefer, selectCount = false } = {}) {
    const upper = String(method).toUpperCase();
    if (!['GET', 'HEAD'].includes(upper)) {
      abort('VERIFIER_WRITE_REJECTED', upper);
    }
    stats.calls += 1;
    stats.methods[upper] += 1;
    if (stats.calls > 8000) abort('NETWORK_CALL_LIMIT', 'too many remote calls');

    const headers = {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      Accept: 'application/json',
    };
    if (prefer) headers.Prefer = prefer;

    const response = await fetchImpl(`${base}${pathname}`, { method: upper, headers });
    if (!response.ok) {
      let remoteCode = '';
      try {
        const payload = await response.json();
        if (payload && typeof payload.code === 'string') {
          remoteCode = payload.code.replace(/[^A-Za-z0-9_]/g, '').slice(0, 40);
        }
      } catch {
        // never surface response bodies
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
    if (!READ_TABLES.includes(table)) abort('READ_BOUNDARY_TABLE_REJECTED', String(table));
    const suffix = filter ? `&${filter}` : '';
    const { total } = await request(`/${table}?select=id${suffix}&limit=1`, {
      method: 'HEAD',
      prefer: 'count=exact',
      selectCount: true,
    });
    if (total === null) abort('REMOTE_COUNT_FAILED', table);
    return total;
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

  return {
    stats,
    headCount,
    selectBatchMessages,
    selectLedger,
    opinCounts,
    scanMessages,
    profilesFingerprint,
  };
}

export async function verifyProductionBatch({
  transport,
  plan,
  batchId,
  pre,
  allowedAuthorIds = [],
  contract = PRODUCTION_CONTRACT,
}) {
  if (!transport || typeof transport !== 'object') abort('TRANSPORT_MISSING');
  assertBatchId(batchId, contract);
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
// CLI
// ---------------------------------------------------------------------------

const USAGE = `principal500-production-verifier-readonly (${VERSION})

Read-only Production verifier candidate. NOT executed in this gate.

Required:
  --target-ref <ref>          must be uvggszuvxdrdbaaedqyr
  --confirm-target <ref>      must equal --target-ref
  --batch-id <id>             principal500-prod-r1-YYYYMMDD-HHMM
  --plan <file>               certified RUN 1 plan
  --pre <file>                PRE snapshot captured by the Production executor

Options:
  --author-map <file>         optional Production-certified author map
  --allow-production-read     required for remote read-only GET/HEAD calls
  --out <file>                write JSON output
  --help

Without --allow-production-read this tool never constructs a transport.
`;

function parseArgs(argv) {
  const args = { allowProductionRead: false };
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
      case '--pre':
        args.prePath = take(i, token);
        i += 1;
        break;
      case '--author-map':
        args.authorMapPath = take(i, token);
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
  for (const key of ['targetRef', 'confirmTarget', 'batchId', 'planPath', 'prePath']) {
    if (!args[key]) abort('ARGUMENT_MISSING', key);
  }

  assertProductionTarget(args.targetRef);
  assertBatchId(args.batchId);
  if (args.confirmTarget !== args.targetRef) {
    abort('TARGET_CONFIRMATION_MISMATCH', '--confirm-target must equal --target-ref');
  }
  if (!args.allowProductionRead) {
    abort('PRODUCTION_READ_FLAG_MISSING', '--allow-production-read is required');
  }
  assertProductionEnvironment({ targetRef: args.targetRef, env });

  const plan = readJsonFile(args.planPath);
  validatePlan(plan);
  const pre = readJsonFile(args.prePath);
  if (pre.batch_id !== args.batchId) abort('PRE_SNAPSHOT_BATCH_MISMATCH');
  if (pre.zero_state_assumed !== false) abort('PRE_SNAPSHOT_ZERO_STATE_ASSUMED');

  const { map: authorMap, hash: authorMapHash } = loadProductionAuthorMap(args.authorMapPath);
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) abort('SERVICE_ROLE_KEY_MISSING', 'SUPABASE_SERVICE_ROLE_KEY is required');
  if (args.outPath && fs.existsSync(args.outPath)) {
    abort('OUTPUT_EXISTS', path.basename(args.outPath));
  }

  const transport = createProductionReadOnlyTransport({
    targetRef: args.targetRef,
    serviceRoleKey,
  });
  const result = await verifyProductionBatch({
    transport,
    plan,
    batchId: args.batchId,
    pre,
    allowedAuthorIds: Object.values(authorMap),
  });

  const output = {
    verifier: VERSION,
    contract_version: CONTRACT_VERSION,
    gate: 'V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1',
    target_ref: args.targetRef,
    target_environment: 'PRODUCTION',
    batch_id: args.batchId,
    pre_snapshot_sha256: sha256File(args.prePath),
    author_map_sha256: authorMapHash,
    remote_execution: true,
    production_contacted: true,
    writes: 0,
    network_calls: transport.stats.calls,
    methods: transport.stats.methods,
    ...result,
  };
  const text = `${JSON.stringify(output, null, 2)}\n`;
  if (args.outPath) fs.writeFileSync(args.outPath, text, 'utf8');
  process.stdout.write(text);
  return result.verdict === 'PASS' ? 0 : 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (error) => {
      if (error instanceof ExecutorAbort) {
        process.stderr.write(`${JSON.stringify({
          status: 'VERIFIER_ABORT',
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
        status: 'VERIFIER_ERROR',
        code: 'UNEXPECTED',
        detail: String(error && error.message ? error.message : error).slice(0, 200),
      }, null, 2)}\n`);
      process.exitCode = 1;
    },
  );
}
