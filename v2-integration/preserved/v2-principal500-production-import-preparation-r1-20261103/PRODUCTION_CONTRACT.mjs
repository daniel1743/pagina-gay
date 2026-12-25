#!/usr/bin/env node
/**
 * CHACTIVO V2 · CIAN / AGENTE 1
 * V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1
 *
 * Shared, side-effect-free Production contract and fail-closed guards.
 *
 * This module is LOCAL ONLY. Importing it never contacts Production: it only
 * defines constants, file hashing, target guards, dependency/authorization
 * validation and author-map loading.
 *
 * Hard rules:
 *   - expected target is exactly uvggszuvxdrdbaaedqyr;
 *   - QA lbabocnkvdxjuddbaarn is rejected, never contacted;
 *   - any other ref is rejected;
 *   - no dependency certificate, no import;
 *   - no explicit Owner authorization file + flag, no import;
 *   - no secret/token is stored in any authorization artifact.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const VERSION = 'PRINCIPAL500_PRODUCTION_CONTRACT_R1';

export const PRODUCTION_CONTRACT = Object.freeze({
  targetRef: 'uvggszuvxdrdbaaedqyr',
  qaRef: 'lbabocnkvdxjuddbaarn',

  // Frozen corpus / adapter / RUN 1 plan (identical to the QA-certified input).
  adapterSha256: 'f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d',
  inputChatSha256: '1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368',
  inputOpinSha256: '37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570',
  planSha256: '8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2',

  rows: 500,
  importable: 500,
  replies: 33,
  quarantine: 0,
  room: 'principal',
  legacySource: 'firebase',
  sourceSystem: 'firebase',
  sourceProject: 'chactivo-legacy',
  entityType: 'message',
  targetTable: 'messages',
  ledgerTable: 'import_ledger',
  allowedWriteTables: Object.freeze(['messages', 'import_ledger']),

  batchPattern: /^principal500-prod-r1-\d{8}-\d{4}$/,
  legacyIdPattern: /^[A-Za-z0-9_-]{1,128}$/,
  uuidPattern: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,

  // Fail-closed dependency set (Owner authorization is a separate artifact
  // because it must never be mixed with MORADO technical certificates).
  requiredDependencies: Object.freeze([
    'PRODUCTION_SCHEMA_CERTIFIED',
    'PRODUCTION_RLS_GRANTS_CERTIFIED',
    'PRINCIPAL_PRODUCTION_OPERATIONAL_CERTIFIED',
    'MESSAGES_SCHEMA_COMPATIBLE',
    'PRODUCTION_CATALOG_CAPTURED',
  ]),
  dependencyStatuses: Object.freeze({
    PRODUCTION_SCHEMA_CERTIFIED: 'CERTIFIED',
    PRODUCTION_RLS_GRANTS_CERTIFIED: 'CERTIFIED',
    PRINCIPAL_PRODUCTION_OPERATIONAL_CERTIFIED: 'CERTIFIED',
    MESSAGES_SCHEMA_COMPATIBLE: 'COMPATIBLE',
    PRODUCTION_CATALOG_CAPTURED: 'CAPTURED',
  }),

  authorizationType: 'OWNER_EXPLICIT_IMPORT_AUTHORIZATION',
  authorizationScope: 'PRINCIPAL500_CHAT_MESSAGES_ONLY',
  runKinds: Object.freeze(['RUN1', 'RUN2']),
  modes: Object.freeze(['FIRST_AUTHORIZED_RUN', 'AUTHORIZED_IDEMPOTENCY_RERUN']),

  // Structural columns required on public.messages. The obsolete boolean
  // historicity column must be absent (historicity is derived from the import
  // contract, never from a boolean).
  requiredColumns: Object.freeze([
    'id',
    'room_id',
    'content',
    'message_type',
    'created_at',
    'author_id',
    'historical_author',
    'legacy_source',
    'legacy_message_id',
    'import_batch',
    'imported_at',
    'reply_to_id',
    'client_id',
    'edited_at',
  ]),
  forbiddenColumns: Object.freeze(['is_historical']),

  safeColumns: Object.freeze([
    'id',
    'legacy_message_id',
    'import_batch',
    'reply_to_id',
    'room_id',
    'created_at',
    'author_id',
    'client_id',
    'edited_at',
    'historical_author',
    'legacy_source',
    'imported_at',
  ]),

  maxScanRows: 250000,
});

export class ExecutorAbort extends Error {
  constructor(code, detail) {
    super(code);
    this.name = 'ExecutorAbort';
    this.code = code;
    this.detail = detail || null;
  }
}

export function abort(code, detail) {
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
// Production target guard
// ---------------------------------------------------------------------------

export function assertProductionTarget(targetRef, contract = PRODUCTION_CONTRACT) {
  if (typeof targetRef !== 'string' || targetRef.trim() === '') {
    abort('TARGET_REF_MISSING', 'TARGET_REF is required');
  }
  const value = targetRef.trim();
  if (value === contract.qaRef) {
    abort('QA_TARGET_REJECTED', 'QA ref is forbidden');
  }
  if (value !== contract.targetRef) {
    abort('TARGET_REF_INVALID', `target ref is not ${contract.targetRef}`);
  }
  return true;
}

export function assertProductionEnvironment({
  targetRef,
  env = process.env,
  contract = PRODUCTION_CONTRACT,
}) {
  const qa = contract.qaRef;
  const prod = contract.targetRef;

  for (const key of [
    'SUPABASE_URL',
    'SUPABASE_DB_URL',
    'VITE_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_URL',
    'SUPABASE_PROJECT_REF',
    'TARGET_REF',
  ]) {
    const value = env[key];
    if (value && String(value).includes(qa)) {
      abort('QA_REF_IN_ENVIRONMENT', key);
    }
  }

  if (env.SUPABASE_URL && env.SUPABASE_URL !== `https://${prod}.supabase.co`) {
    abort('SUPABASE_URL_MISMATCH', 'SUPABASE_URL does not match the Production ref');
  }
  if (env.SUPABASE_PROJECT_REF && env.SUPABASE_PROJECT_REF !== prod) {
    abort('SUPABASE_PROJECT_REF_MISMATCH', 'SUPABASE_PROJECT_REF is not Production');
  }
  if (env.TARGET_REF && env.TARGET_REF !== prod) {
    abort('TARGET_ENV_MISMATCH', 'TARGET_REF environment value is not Production');
  }
  if (targetRef !== prod) {
    abort('TARGET_REF_INVALID', 'environment check requires the Production ref');
  }
  return true;
}

// ---------------------------------------------------------------------------
// Batch identifier
// ---------------------------------------------------------------------------

export function assertBatchId(batchId, contract = PRODUCTION_CONTRACT) {
  if (typeof batchId !== 'string' || !contract.batchPattern.test(batchId)) {
    abort('BATCH_ID_INVALID', 'batch id must match principal500-prod-r1-YYYYMMDD-HHMM');
  }
  return batchId;
}

/**
 * Generates the Production batch id only for a future authorized window.
 * No real timestamp is fixed or stored in this package.
 */
export function generateProductionBatchId(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    abort('BATCH_DATE_INVALID', 'a valid Date is required');
  }
  const iso = date.toISOString(); // YYYY-MM-DDTHH:MM:00.000Z
  const compact = iso.slice(0, 16).replace(/[-:T]/g, ''); // YYYYMMDDHHMM
  return `principal500-prod-r1-${compact.slice(0, 8)}-${compact.slice(8, 12)}`;
}

// ---------------------------------------------------------------------------
// Fail-closed dependency certificates
// ---------------------------------------------------------------------------

function assertIsoTimestamp(value, code, detail) {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    abort(code, detail);
  }
}

export function verifyDependencies(cert, { contract = PRODUCTION_CONTRACT, now = new Date() } = {}) {
  if (!cert || typeof cert !== 'object') {
    abort('PRODUCTION_DEPENDENCIES_MISSING', 'dependency certificate file is required');
  }
  if (cert.project_ref !== contract.targetRef) {
    abort('PRODUCTION_DEPENDENCIES_TARGET_MISMATCH', 'dependency file is not for Production');
  }
  if (!Array.isArray(cert.dependencies)) {
    abort('PRODUCTION_DEPENDENCIES_INVALID', 'dependencies must be an array');
  }

  const byName = new Map();
  for (const dep of cert.dependencies) {
    if (!dep || typeof dep !== 'object' || typeof dep.name !== 'string') {
      abort('PRODUCTION_DEPENDENCIES_INVALID', 'dependency entry without name');
    }
    if (byName.has(dep.name)) {
      abort('PRODUCTION_DEPENDENCY_DUPLICATE', dep.name);
    }
    byName.set(dep.name, dep);
  }

  for (const name of contract.requiredDependencies) {
    const dep = byName.get(name);
    if (!dep) abort('PRODUCTION_DEPENDENCY_MISSING', name);
    if (dep.project_ref !== contract.targetRef) {
      abort('PRODUCTION_DEPENDENCY_TARGET_MISMATCH', name);
    }
    const expected = contract.dependencyStatuses[name];
    if (dep.status !== expected) {
      abort('PRODUCTION_DEPENDENCY_NOT_CERTIFIED', `${name}:${String(dep.status ?? 'UNKNOWN').slice(0, 40)}`);
    }
    assertIsoTimestamp(dep.certified_at, 'PRODUCTION_DEPENDENCY_INVALID_DATE', name);
    if (!/^[0-9a-f]{64}$/.test(String(dep.evidence_sha256 || ''))) {
      abort('PRODUCTION_DEPENDENCY_EVIDENCE_MISSING', name);
    }
    if (dep.expires_at) {
      const expires = Date.parse(dep.expires_at);
      if (Number.isNaN(expires) || expires <= now.getTime()) {
        abort('PRODUCTION_DEPENDENCY_EXPIRED', name);
      }
    }
  }

  return { names: [...contract.requiredDependencies], count: contract.requiredDependencies.length };
}

// ---------------------------------------------------------------------------
// Explicit Owner authorization (operational guard, never a credential)
// ---------------------------------------------------------------------------

const SECRET_FIELD_RE = /token|secret|password|jwt|bearer|api[_-]?key/i;

export function verifyAuthorization(
  auth,
  { batchId, runKind, contract = PRODUCTION_CONTRACT, now = new Date() } = {},
) {
  if (!auth || typeof auth !== 'object') {
    abort('PRODUCTION_AUTHORIZATION_MISSING', 'Owner authorization file is required');
  }
  for (const key of Object.keys(auth)) {
    if (SECRET_FIELD_RE.test(key)) {
      abort('PRODUCTION_AUTHORIZATION_SECRET_FIELD_REJECTED', key);
    }
  }
  if (auth.authorization_type !== contract.authorizationType) {
    abort('PRODUCTION_AUTHORIZATION_TYPE_INVALID', 'authorization_type mismatch');
  }
  if (auth.status !== 'AUTHORIZED') {
    abort('PRODUCTION_AUTHORIZATION_NOT_GRANTED', String(auth.status ?? 'UNKNOWN').slice(0, 40));
  }
  if (auth.project_ref !== contract.targetRef) {
    abort('PRODUCTION_AUTHORIZATION_TARGET_MISMATCH', 'authorization is not for Production');
  }
  if (auth.batch_id !== batchId) {
    abort('PRODUCTION_AUTHORIZATION_BATCH_MISMATCH', 'authorization batch does not match --batch-id');
  }
  if (auth.scope !== contract.authorizationScope) {
    abort('PRODUCTION_AUTHORIZATION_SCOPE_INVALID', 'authorization scope is not Principal500 chat only');
  }
  if (!Array.isArray(auth.run_kinds_allowed) || !auth.run_kinds_allowed.includes(runKind)) {
    abort('PRODUCTION_AUTHORIZATION_RUN_KIND_NOT_ALLOWED', runKind);
  }
  if (typeof auth.authorized_by !== 'string' || auth.authorized_by.trim() === '') {
    abort('PRODUCTION_AUTHORIZATION_BY_MISSING', 'authorized_by is required');
  }
  if (auth.credential_material !== 'NONE') {
    abort('PRODUCTION_AUTHORIZATION_MUST_NOT_CONTAIN_SECRET', 'credential_material must be NONE');
  }
  assertIsoTimestamp(auth.authorized_at, 'PRODUCTION_AUTHORIZATION_DATE_INVALID', 'authorized_at');
  if (auth.expires_at) {
    const expires = Date.parse(auth.expires_at);
    if (Number.isNaN(expires) || expires <= now.getTime()) {
      abort('PRODUCTION_AUTHORIZATION_EXPIRED', 'authorization expired');
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Frozen corpus hashes
// ---------------------------------------------------------------------------

export function verifyFileHashes({
  adapterPath,
  chatPath,
  opinionPath,
  planPath,
  contract = PRODUCTION_CONTRACT,
}) {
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
// Authoritative Production author map
// ---------------------------------------------------------------------------

export function loadProductionAuthorMap(file, { contract = PRODUCTION_CONTRACT } = {}) {
  if (!file) return { map: {}, hash: null, certified: false };
  const raw = readJsonFile(file);
  if (!raw || typeof raw !== 'object') {
    abort('AUTHOR_MAP_INVALID', 'author map is not an object');
  }
  if (raw.authoritative !== true) {
    abort('AUTHOR_MAP_NOT_AUTHORITATIVE', 'author map must declare authoritative=true');
  }
  if (raw.production_certified !== true) {
    abort('AUTHOR_MAP_NOT_PRODUCTION_CERTIFIED', 'author map is not certified for Production');
  }
  if (raw.target_ref !== contract.targetRef) {
    abort('AUTHOR_MAP_TARGET_MISMATCH', 'author map is not for Production');
  }
  if (raw.scope !== contract.authorizationScope) {
    abort('AUTHOR_MAP_SCOPE_INVALID', 'author map scope is not Principal500 chat only');
  }
  if (!/^[0-9a-f]{64}$/.test(String(raw.evidence_sha256 || ''))) {
    abort('AUTHOR_MAP_EVIDENCE_MISSING', 'author map evidence_sha256 is required');
  }
  if (raw.credential_material !== 'NONE') {
    abort('AUTHOR_MAP_MUST_NOT_CONTAIN_SECRET', 'credential_material must be NONE');
  }
  for (const key of Object.keys(raw)) {
    if (SECRET_FIELD_RE.test(key)) {
      abort('AUTHOR_MAP_SECRET_FIELD_REJECTED', key);
    }
  }
  if (!raw.map || typeof raw.map !== 'object' || Array.isArray(raw.map)) {
    abort('AUTHOR_MAP_INVALID', 'author map must contain a map object');
  }

  const map = {};
  for (const [key, value] of Object.entries(raw.map)) {
    if (typeof key !== 'string' || !/^[A-Za-z0-9:_-]{1,128}$/.test(key)) {
      abort('AUTHOR_MAP_INVALID', 'author key contains unsupported characters');
    }
    if (typeof value !== 'string' || !contract.uuidPattern.test(value)) {
      abort('AUTHOR_MAP_INVALID', `invalid UUID for key ${safeRef(key)}`);
    }
    map[key] = value;
  }
  return { map, hash: sha256File(file), certified: true };
}
