#!/usr/bin/env node
/**
 * Find an EXISTING eligible QA profile for the viewer claim used by
 * rooms-ports.uidOf. Read-only: GET profiles ids + non-mutating RPC
 * is_eligible. Creates no user, profile, session or token.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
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
function claims(token) {
  const p = token.split('.');
  return p.length === 3 ? JSON.parse(Buffer.from(p[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) : null;
}

const env = readEnv(path.join(REPO_ROOT, '.env.qa-temp.local'));
const QA_URL = env.VITE_SUPABASE_URL;
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY;
if (QA_URL !== `https://${QA_REF}.supabase.co`) throw new Error('QA_URL_MISMATCH');
if (claims(SERVICE)?.ref !== QA_REF || claims(SERVICE)?.role !== 'service_role') throw new Error('SERVICE_NOT_QA');

const calls = [];
async function guarded(url, init = {}) {
  const u = new URL(String(url));
  if (u.origin !== `https://${QA_REF}.supabase.co`) throw new Error('NON_QA_HOST');
  const method = String(init.method ?? 'GET').toUpperCase();
  if (method === 'GET') {
    // allowed
  } else if (method === 'POST' && u.pathname === '/rest/v1/rpc/is_eligible') {
    // allowed, non-mutating
  } else {
    throw new Error(`WRITE_BLOCKED:${method}:${u.pathname}`);
  }
  calls.push({ method, path: u.pathname });
  const headers = new Headers(init.headers ?? {});
  headers.set('apikey', SERVICE);
  headers.set('authorization', `Bearer ${SERVICE}`);
  return fetch(url, { ...init, headers });
}

const r = await guarded(`${QA_URL}/rest/v1/profiles?select=id&limit=200`);
const profiles = await r.json();
const ids = Array.isArray(profiles) ? profiles.map((p) => p.id).filter((id) => typeof id === 'string') : [];

const results = [];
let chosen = null;
for (const id of ids) {
  const res = await guarded(`${QA_URL}/rest/v1/rpc/is_eligible`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ p_uid: id }),
  });
  const data = await res.json().catch(() => null);
  results.push({ status: res.status, eligible: data === true });
  if (data === true) { chosen = id; break; }
}

console.log(JSON.stringify({
  gate: 'V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1',
  phase: 'ELIGIBLE_VIEWER_DISCOVERY',
  profiles_status: r.status,
  profiles_sampled: ids.length,
  eligibility_checks: results.length,
  eligible_found: chosen !== null,
  eligible_index: chosen === null ? null : results.length - 1,
  chosen_hash: chosen === null ? null : crypto.createHash('sha256').update(chosen).digest('hex').slice(0, 16),
  calls: calls.length,
  auth_writes: 0,
  user_creations: 0,
  profile_creations: 0,
  remote_writes: 0,
  production_contacted: false,
}, null, 2));
