/**
 * V2_PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFICATION_R1 — READ-ONLY preflight.
 *
 * Target: QA lbabocnkvdxjuddbaarn ONLY. Production aborts hard.
 * Performs only GET requests. No writes, no RPC invocation that mutates.
 * Prints aggregates and contract facts; never prints keys or user data.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.argv[2] ?? path.resolve(HERE, '../../..'));
const env = Object.fromEntries(
  fs.readFileSync(path.join(ROOT, '.env.qa-temp.local'), 'utf8')
    .split(/\r?\n/).filter(l => l && !l.startsWith('#') && l.includes('='))
    .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]; }),
);
const URL_BASE = (env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '');
const ANON = env.VITE_SUPABASE_ANON_KEY;
const SRK = env.SUPABASE_SERVICE_ROLE_KEY;
const QA_REF = 'lbabocnkvdxjuddbaarn';
const PROD_REF = 'uvggszuvxdrdbaaedqyr';

function die(msg) { console.error(`STOP_BEFORE_READ: ${msg}`); process.exit(2); }
if (URL_BASE !== `https://${QA_REF}.supabase.co`) die(`URL is not the exact QA project: ${URL_BASE}`);
if (URL_BASE.includes(PROD_REF)) die('target resolves to Production');

const jwtPayload = t => { try { const p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(Buffer.from(p, 'base64').toString()); } catch { return null; } };
const srk = jwtPayload(SRK ?? '');
if (srk?.ref !== QA_REF || srk?.role !== 'service_role') die('service key is not QA/service_role');
if (jwtPayload(ANON ?? '')?.ref !== QA_REF) die('anon key is not QA');

async function get(pathname, headers = {}) {
  const res = await fetch(`${URL_BASE}${pathname}`, {
    method: 'GET',
    headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, accept: 'application/json', ...headers },
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  let json = null; try { json = text ? JSON.parse(text) : null; } catch { /* non-json */ }
  return { status: res.status, json, headers: res.headers, text };
}

async function count(table, filter = '') {
  const res = await get(`/rest/v1/${table}?select=*&limit=1${filter}`, { Prefer: 'count=exact', Range: '0-0' });
  const m = /\/(\d+)$/.exec(res.headers.get('content-range') ?? '');
  return { status: res.status, count: m ? Number(m[1]) : null };
}

const out = {
  gate: 'V2_PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFICATION_R1',
  mode: 'READ_ONLY_PREFLIGHT',
  target: QA_REF,
  production: PROD_REF,
  checkedAt: new Date().toISOString(),
  targetGuard: { urlExactQa: true, serviceRoleRef: srk?.ref, serviceRoleRole: srk?.role },
  checks: {},
  contract: {},
  counts: {},
  limitations: [],
};

// 1. OpenAPI: RPC surface + table columns.
const openapi = await get('/rest/v1/', { Accept: 'application/openapi+json' });
const paths = openapi.json?.paths ? Object.keys(openapi.json.paths) : [];
const definitions = openapi.json?.definitions ?? {};
const rpcNames = paths.filter(p => p.startsWith('/rpc/')).map(p => p.slice(5)).sort();
const photoRpcs = rpcNames.filter(n => /^photo_|^person_card$|^is_eligible$|^onboarding_|^safety_/.test(n));
const requiredRpcs = ['photo_begin_upload', 'photo_activate', 'photo_set_derivative', 'photo_authorize_original',
  'photo_request_reveal', 'photo_respond_reveal', 'person_card', 'is_eligible',
  'onboarding_accept_policy_age', 'onboarding_complete'];
out.checks.openapi = {
  status: openapi.status,
  rpcCount: rpcNames.length,
  requiredRpcsPresent: Object.fromEntries(requiredRpcs.map(n => [n, paths.includes(`/rpc/${n}`)])),
  photoRpcSurface: photoRpcs,
  expiryOrCleanupRpcs: photoRpcs.filter(n => /expire|cleanup|purge|sweep|retention|delete/i.test(n)),
};

const ppvCols = Object.keys(definitions.profile_photo_versions?.properties ?? {});
const prrCols = Object.keys(definitions.photo_reveal_requests?.properties ?? {});
const expiryLike = ppvCols.filter(c => /expire|ttl|purge|delete_after|retention|retired_after/i.test(c));
out.contract.profile_photo_versions = {
  columns: ppvCols,
  statesDeclaredByOpenApi: definitions.profile_photo_versions?.properties?.state ?? null,
  expiryLikeColumns: expiryLike,
  hasRetiredAt: ppvCols.includes('retired_at'),
  hasReadyAt: ppvCols.includes('ready_at'),
};
out.contract.photo_reveal_requests = {
  columns: prrCols,
  hasExpiresAt: prrCols.includes('expires_at'),
  stateDeclaredByOpenApi: definitions.photo_reveal_requests?.properties?.state ?? null,
};

// 2. Buckets.
const b1 = await get('/storage/v1/bucket/profile-original');
const b2 = await get('/storage/v1/bucket/profile-blurred');
out.checks.buckets = {
  original: { status: b1.status, public: b1.json?.public, limit: b1.json?.file_size_limit },
  blurred: { status: b2.status, public: b2.json?.public, limit: b2.json?.file_size_limit },
};

// 3. Live state distribution (aggregate only).
const versions = await get('/rest/v1/profile_photo_versions?select=id,state,retired_at&limit=20000');
const stateCounts = {};
let retiredWithTimestamp = 0;
let retiredWithoutTimestamp = 0;
for (const row of Array.isArray(versions.json) ? versions.json : []) {
  stateCounts[row.state] = (stateCounts[row.state] ?? 0) + 1;
  if (row.state === 'retired') { if (row.retired_at) retiredWithTimestamp++; else retiredWithoutTimestamp++; }
}
out.contract.liveStateDistribution = stateCounts;
out.contract.retiredRows = { total: (stateCounts.retired ?? 0), withRetiredAt: retiredWithTimestamp, withoutRetiredAt: retiredWithoutTimestamp };

const reqs = await get('/rest/v1/photo_reveal_requests?select=state,expires_at&limit=20000');
const reqStateCounts = {};
let expiredStateRows = 0;
let grantRowsWithExpiry = 0;
for (const row of Array.isArray(reqs.json) ? reqs.json : []) {
  reqStateCounts[row.state] = (reqStateCounts[row.state] ?? 0) + 1;
  if (row.state === 'expired') expiredStateRows++;
  if (row.state === 'granted' && row.expires_at) grantRowsWithExpiry++;
}
out.contract.liveRevealStateDistribution = reqStateCounts;
out.contract.expiredStateRowsEverObserved = expiredStateRows;
out.contract.grantedRowsWithExpiresAt = grantRowsWithExpiry;

// 4. Counts (no row contents).
for (const t of ['profiles', 'profile_photo_versions', 'photo_reveal_requests', 'photo_reveal_events', 'blocks',
  'onboarding_policy_receipts', 'onboarding_completions', 'notifications']) {
  out.counts[t] = (await count(t)).count;
}
// Storage list requires POST; use a POST variant below.
async function listBucket(bucket) {
  const res = await fetch(`${URL_BASE}/storage/v1/object/list/${bucket}`, {
    method: 'POST',
    headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, 'content-type': 'application/json' },
    body: JSON.stringify({ prefix: '', limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } }),
    signal: AbortSignal.timeout(30_000),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, topLevelEntries: Array.isArray(json) ? json.length : null };
}
out.counts.storageOriginalTopLevel = (await listBucket('profile-original')).topLevelEntries;
out.counts.storageBlurredTopLevel = (await listBucket('profile-blurred')).topLevelEntries;

out.contract.workerEntrypointsFromCode = {
  watchMode: 'bun worker.ts (poll processing; no sweep)',
  sweepDryRun: 'bun worker.ts --sweep',
  sweepApply: 'bun worker.ts --sweep --apply --profile <uuid> --older-than-minutes <n>',
  purgeRetiredOptIn: '--purge-retired (flag; not a product rule)',
  scheduledCleanupDaemon: 'NONE',
  maintenancePlannerSource: 'approved/src/server/photo/derivative/maintenance.ts',
  orphanScanSource: 'approved/src/server/photo/derivative/orphan-scan.ts (READ_ONLY)',
  note: 'retired is NOT purged unless --purge-retired is passed explicitly; the planner labels retired as "sin regla de purga".',
};

out.limitations = [
  'Preflight is read-only and does not invoke RPCs.',
  'Storage list returns top-level entries only; object-level measurement happens in the executable gate.',
  'CHECK constraints and trigger bodies are read from canonical SQL, not from PostgREST.',
];

fs.writeFileSync(path.join(HERE, 'PRECHECK_RAW.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
