#!/usr/bin/env node
/**
 * CIAN / AGENTE 1
 * V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1
 *
 * READ-ONLY preflight against QA (lbabocnkvdxjuddbaarn).
 * No writes. No Auth writes. No user/profile/table creation.
 * Prints counters and field names only; never message content, names or tokens.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE = path.resolve(HERE, '..');
const REPO_ROOT = path.resolve(PACKAGE, '../../..');
const QA_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';

function readEnv(file) {
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
    if (m) out[m[1]] = m[2].replace(/^"|"$/g, '');
  }
  return out;
}

function jwtClaims(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  return JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
}

const env = readEnv(path.join(REPO_ROOT, '.env.qa-temp.local'));
const QA_URL = env.VITE_SUPABASE_URL;
const ANON = env.VITE_SUPABASE_ANON_KEY;
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY;
if (!QA_URL || !ANON || !SERVICE) throw new Error('QA_ENV_INCOMPLETE');

const anonClaims = jwtClaims(ANON);
const serviceClaims = jwtClaims(SERVICE);
if (anonClaims?.ref !== QA_REF || anonClaims?.role !== 'anon') throw new Error('ANON_NOT_QA');
if (serviceClaims?.ref !== QA_REF || serviceClaims?.role !== 'service_role') throw new Error('SERVICE_NOT_QA');
if (QA_URL.includes(PRODUCTION_REF)) throw new Error('PRODUCTION_REJECTED');
if (QA_URL !== `https://${QA_REF}.supabase.co`) throw new Error('QA_URL_MISMATCH');

const calls = [];
const RPC_ALLOW = new Set(['is_eligible', 'person_card']);

function guard(method, url) {
  const u = new URL(String(url));
  if (u.origin !== `https://${QA_REF}.supabase.co`) throw new Error(`NON_QA_HOST:${u.origin}`);
  if (!u.pathname.startsWith('/rest/v1/')) throw new Error(`NON_REST_PATH:${u.pathname}`);
  if (method === 'GET' || method === 'HEAD') return { method, path: u.pathname };
  if (method === 'POST' && u.pathname.startsWith('/rest/v1/rpc/')) {
    const fn = decodeURIComponent(u.pathname.slice('/rest/v1/rpc/'.length));
    if (!RPC_ALLOW.has(fn)) throw new Error(`MUTATING_OR_UNKNOWN_RPC_BLOCKED:${fn}`);
    return { method, path: u.pathname, rpc: fn };
  }
  throw new Error(`WRITE_BLOCKED:${method}:${u.pathname}`);
}

async function guardedFetch(input, init = {}) {
  const method = String(init.method ?? 'GET').toUpperCase();
  const entry = guard(method, input);
  calls.push(entry);
  const headers = new Headers(init.headers ?? {});
  headers.set('apikey', SERVICE);
  headers.set('authorization', `Bearer ${SERVICE}`);
  return fetch(input, { ...init, headers });
}

function countOf(response) {
  const range = response.headers.get('content-range') ?? '';
  const total = range.split('/')[1];
  return total && /^\d+$/.test(total) ? Number(total) : null;
}

async function headCount(filter) {
  const response = await guardedFetch(
    `${QA_URL}/rest/v1/messages?select=id&room_id=eq.principal&deleted_at=is.null${filter}`,
    { method: 'HEAD', headers: { prefer: 'count=exact', range: '0-0' } },
  );
  if (!response.ok) throw new Error(`COUNT_FAILED:${response.status}:${filter}`);
  return countOf(response);
}

const report = { gate: 'V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1', phase: 'PREFLIGHT' };

report.room = await (async () => {
  const r = await guardedFetch(
    `${QA_URL}/rest/v1/rooms?select=id,name,is_active,is_public&id=eq.principal&is_active=eq.true&is_public=eq.true&limit=1`,
    { method: 'GET' },
  );
  const data = await r.json();
  return { status: r.status, rows: Array.isArray(data) ? data.length : null, activePublic: Array.isArray(data) && data[0]?.is_active === true && data[0]?.is_public === true };
})();

report.counts = {
  principal_live: await headCount(''),
  principal_replies: await headCount('&reply_to_id=not.is.null'),
  principal_historical_author: await headCount('&author_id=is.null'),
  principal_deleted: await (async () => {
    const r = await guardedFetch(`${QA_URL}/rest/v1/messages?select=id&room_id=eq.principal&deleted_at=not.is.null`, { method: 'HEAD', headers: { prefer: 'count=exact', range: '0-0' } });
    return countOf(r);
  })(),
};

report.schema = await (async () => {
  const select = 'id,room_id,author_id,content,message_type,media_path,created_at,deleted_at,reply_to_id,legacy_source,historical_author';
  const r = await guardedFetch(`${QA_URL}/rest/v1/messages?select=${select}&room_id=eq.principal&deleted_at=is.null&limit=1`, { method: 'GET' });
  let body = null;
  try { body = await r.json(); } catch { body = null; }
  const row = Array.isArray(body) ? body[0] : null;
  return {
    status: r.status,
    rows: Array.isArray(body) ? body.length : null,
    fields: row ? Object.keys(row).sort() : [],
    historical_author_present: row ? Object.prototype.hasOwnProperty.call(row, 'historical_author') : null,
    reply_to_id_present: row ? Object.prototype.hasOwnProperty.call(row, 'reply_to_id') : null,
    error: r.ok ? null : (body && typeof body.message === 'string' ? body.message.slice(0, 160) : 'NON_JSON'),
  };
})();

let authorIds = [];
report.authors = await (async () => {
  const r = await guardedFetch(`${QA_URL}/rest/v1/messages?select=author_id&room_id=eq.principal&deleted_at=is.null&author_id=not.is.null&limit=25`, { method: 'GET' });
  const body = await r.json();
  authorIds = Array.isArray(body) ? [...new Set(body.map((x) => x.author_id).filter((x) => typeof x === 'string'))] : [];
  const { createHash } = await import('node:crypto');
  return {
    status: r.status,
    distinct_authors_sampled: authorIds.length,
    id_hashes: authorIds.map((id) => createHash('sha256').update(id).digest('hex').slice(0, 16)),
  };
})();

report.historicalRows = await (async () => {
  const r = await guardedFetch(`${QA_URL}/rest/v1/messages?select=historical_author&room_id=eq.principal&deleted_at=is.null&author_id=is.null&limit=5`, { method: 'GET' });
  const body = await r.json();
  const rows = Array.isArray(body) ? body : [];
  return { status: r.status, sampled: rows.length, non_null_snapshots: rows.filter((x) => x.historical_author !== null).length };
})();

// Viewer claim must come from preserved QA evidence, never from creating a user.
const evidence = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'v2-integration/preserved/v2-mvp-principal-operational-qa-closure-r1-20261102/AI_PRINCIPAL_QA_EVIDENCE.json'), 'utf8'));
const candidateViewer = evidence?.actors?.A?.userId ?? null;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
report.viewerClaim = { source: 'preserved/AI_PRINCIPAL_QA_EVIDENCE.actors.A.userId', uuid: typeof candidateViewer === 'string' && UUID.test(candidateViewer), value_hash: candidateViewer ? (await import('node:crypto')).createHash('sha256').update(candidateViewer).digest('hex').slice(0, 16) : null };

if (report.viewerClaim.uuid) {
  const r = await guardedFetch(`${QA_URL}/rest/v1/rpc/is_eligible`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ p_uid: candidateViewer }),
  });
  const body = await r.json().catch(() => null);
  report.eligibility = { status: r.status, data: body };
}

if (authorIds.length > 0) {
  const authorId = authorIds[0];
  const r = await guardedFetch(`${QA_URL}/rest/v1/rpc/person_card`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ p_profile_id: authorId }),
  });
  const body = await r.json().catch(() => null);
  report.personCard = {
    status: r.status,
    ok: r.ok,
    object: body !== null && typeof body === 'object',
    fields: body && typeof body === 'object' ? Object.keys(body).sort() : [],
  };
}

report.calls = calls;
report.counts_of_calls = calls.reduce((acc, c) => { const k = `${c.method} ${c.rpc ?? c.path.split('?')[0]}`; acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
report.auth_writes = 0;
report.user_creations = 0;
report.profile_creations = 0;
report.table_creations = 0;
report.remote_writes = 0;
report.production_contacted = false;

console.log(JSON.stringify(report, null, 2));
