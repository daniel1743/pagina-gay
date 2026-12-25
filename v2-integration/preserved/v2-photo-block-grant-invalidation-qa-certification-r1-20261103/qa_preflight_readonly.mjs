// V2_PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFICATION_R1 — READ-ONLY PRECHECK.
// Target: QA lbabocnkvdxjuddbaarn ONLY. Aborts on Production.
// Reads credentials from <repoRoot>/.env.qa-temp.local. Never prints keys.
// Performs no writes: only GET/HEAD-style reads and RPCs that are read-only
// (current_policy_version, current_age_rule_version).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] ?? path.resolve(HERE, '../../..'));
const env = Object.fromEntries(
  fs.readFileSync(path.join(root, '.env.qa-temp.local'), 'utf8')
    .split(/\r?\n/).filter(l => l && !l.startsWith('#') && l.includes('='))
    .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; })
);
const URL_BASE = (env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '');
const ANON = env.VITE_SUPABASE_ANON_KEY;
const SRK = env.SUPABASE_SERVICE_ROLE_KEY;
const QA_REF = 'lbabocnkvdxjuddbaarn';
const PROD_REF = 'uvggszuvxdrdbaaedqyr';

function die(msg) { console.error('STOP_BEFORE_WRITE:', msg); process.exit(2); }
if (!URL_BASE.includes(QA_REF)) die(`target is not QA (${URL_BASE ? 'unexpected host' : 'missing VITE_SUPABASE_URL'})`);
if (URL_BASE.includes(PROD_REF)) die('target is Production');

const jwtPayload = token => {
  try {
    const p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(Buffer.from(p, 'base64').toString('utf8'));
  } catch { return null; }
};
const srk = jwtPayload(SRK ?? '');
const anon = jwtPayload(ANON ?? '');
const guard = [];
if (srk?.ref !== QA_REF) guard.push('service key ref != QA');
if (srk?.role !== 'service_role') guard.push('service key role != service_role');
if (anon?.ref !== QA_REF) guard.push('anon key ref != QA');
if (guard.length) die(guard.join('; '));

async function fetchWithRetry(url, init, attempts = 4) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
    } catch (e) {
      last = e;
      if (i < attempts - 1) await new Promise(r => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw last;
}
async function call(method, pathname, { token = SRK, key = SRK, body, headers = {} } = {}) {
  const h = { apikey: key, ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetchWithRetry(`${URL_BASE}${pathname}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json; try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: res.status, json, text, headers: res.headers };
}
const rpc = (name, body = {}) => call('POST', `/rest/v1/rpc/${name}`, { body });
const count = async (table, filter = '') => {
  const r = await call('GET', `/rest/v1/${table}?select=*${filter}&limit=1`, {
    headers: { Prefer: 'count=exact', Range: '0-0' },
  });
  const cr = r.headers.get('content-range') ?? '';
  const m = /\/(\d+)$/.exec(cr);
  return { status: r.status, count: m ? Number(m[1]) : null, contentRange: cr };
};

const out = {
  gate: 'V2_PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFICATION_R1',
  mode: 'READ_ONLY_PRECHECK',
  target: QA_REF,
  production: PROD_REF,
  at: new Date().toISOString(),
  urlHost: new URL(URL_BASE).host,
  keys: { serviceRole: srk?.role, serviceRef: srk?.ref, anonRole: anon?.role, anonRef: anon?.ref },
  checks: {}, openapi: {}, counts: {},
};

// 1. OpenAPI inventory (no function execution)
const open = await call('GET', '/rest/v1/', { headers: { Accept: 'application/openapi+json' } });
const paths = open.json?.paths ? Object.keys(open.json.paths) : [];
out.openapi.status = open.status;
out.openapi.rpcCount = paths.filter(p => p.startsWith('/rpc/')).length;
const required = [
  'photo_begin_upload', 'photo_activate', 'photo_get_operation', 'photo_set_derivative',
  'photo_request_reveal', 'photo_respond_reveal', 'photo_cancel_reveal', 'photo_revoke_reveal',
  'photo_list_reveal_requests', 'photo_authorize_original',
  'safety_block', 'safety_unblock', 'is_eligible',
  'onboarding_accept_policy_age', 'onboarding_complete',
  'current_policy_version', 'current_age_rule_version',
];
out.openapi.required = Object.fromEntries(required.map(n => [n, paths.includes(`/rpc/${n}`)]));
out.checks.OPENAPI = required.every(n => out.openapi.required[n]);

// 2. Buckets private
const b1 = await call('GET', '/storage/v1/bucket/profile-original');
const b2 = await call('GET', '/storage/v1/bucket/profile-blurred');
out.buckets = {
  original: { status: b1.status, public: b1.json?.public },
  blurred: { status: b2.status, public: b2.json?.public },
};
out.checks.BUCKETS_PRIVATE = b1.json?.public === false && b2.json?.public === false;

// 3. Pipeline ready
const ready = await count('profile_photo_versions', '&state=eq.ready');
out.counts.readyPhotos = ready.count;
out.checks.PHOTO_PIPELINE_READY = (ready.count ?? 0) > 0;

// 4. Contracts reachable
const rules = await rpc('photo_get_rules');
out.rules = { status: rules.status, mimeTypes: rules.json?.mimeTypes, maxBytes: rules.json?.maxBytes, maxPixels: rules.json?.maxPixels };
out.checks.BLOCK_CONTRACT = out.openapi.required.safety_block && out.openapi.required.safety_unblock;
out.checks.GRANT_CONTRACT = out.openapi.required.photo_request_reveal
  && out.openapi.required.photo_respond_reveal
  && out.openapi.required.photo_authorize_original
  && rules.status === 200;

// 5. Legal versions
const pv = await rpc('current_policy_version');
const av = await rpc('current_age_rule_version');
out.legal = { policyStatus: pv.status, policyVersion: pv.json, ageRuleStatus: av.status, ageRuleVersion: av.json };

// 6. Counts baseline
for (const t of ['profiles', 'profile_photo_versions', 'blocks', 'photo_reveal_requests', 'photo_reveal_events',
  'private_requests', 'conversations', 'private_messages', 'private_message_receipts', 'notifications',
  'reports', 'onboarding_policy_receipts', 'onboarding_completions']) {
  out.counts[t] = (await count(t)).count;
}

out.verdict = Object.values(out.checks).every(Boolean) ? 'PRECHECK_PASS' : 'PRECHECK_FAIL';
fs.writeFileSync(path.join(HERE, 'PRECHECK_RAW.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
process.exit(out.verdict === 'PRECHECK_PASS' ? 0 : 3);
