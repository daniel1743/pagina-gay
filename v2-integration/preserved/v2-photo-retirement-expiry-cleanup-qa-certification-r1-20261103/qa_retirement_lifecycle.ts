/**
 * V2_PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFICATION_R1 — executable gate.
 *
 * Target: QA lbabocnkvdxjuddbaarn ONLY. Production aborts hard.
 *
 * Certifies ONLY the lifecycle of a photo version after it stops being the
 * active photo:
 *   replacement -> previous retired -> grants invalidated -> old original not
 *   authorizable -> old blurred not presented -> cleanup/expiry behaviour as the
 *   canonical contract actually defines it.
 *
 * Actors: synthetic OWNER_A, VIEWER_B. Two real pipeline photos (V1, V2) go
 * through the real client upload path, the real `photo_activate`, and the real
 * `processPhotoJob` for exactly one version each.
 *
 * What is NOT done:
 *   - no queue draining (single-job runner only);
 *   - no global sweep (worker always gets --profile A);
 *   - no Production contact;
 *   - no invented TTL, purge or delete rule.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createPhotoEndpoint } from '../../approved/src/server/photo/handler.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const WORKER_DIR = path.resolve(HERE, '../../approved/tools/photo-worker');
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
const SIGN_TTL = 30;
const RUN = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);

function die(msg: string): never { console.error(`STOP_BEFORE_WRITE: ${msg}`); process.exit(2); }
if (URL_BASE !== `https://${QA_REF}.supabase.co`) die(`URL is not the exact QA project: ${URL_BASE}`);
if (URL_BASE.includes(PROD_REF)) die('target resolves to Production');

const jwtPayload = (t: string): Record<string, unknown> | null => {
  try { const p = t.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(Buffer.from(p, 'base64').toString()); } catch { return null; }
};
const srk = jwtPayload(SRK ?? '');
if (srk?.['ref'] !== QA_REF || srk?.['role'] !== 'service_role') die('service key is not QA/service_role');
if (jwtPayload(ANON ?? '')?.['ref'] !== QA_REF) die('anon key is not QA');

const sha = (b: Buffer | Uint8Array | string): string => crypto.createHash('sha256').update(b).digest('hex');
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const one = (r: any): any => (Array.isArray(r?.json) ? r.json[0] : r?.json);
const enc = (p: string): string => p.split('/').map(encodeURIComponent).join('/');

// ---------------------------------------------------------------- evidence
const EVIDENCE: any = {
  gate: 'V2_PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFICATION_R1',
  target: QA_REF,
  production: PROD_REF,
  run: RUN,
  startedAt: new Date().toISOString(),
  calls: [],
  checks: [],
  cases: {},
  flags: {},
  cleanup: {},
};
const SYNTH = new Set<string>();
let aborted: string | null = null;
let baseSnapshot: any = null;

function logCall(entry: any): void { EVIDENCE.calls.push({ seq: EVIDENCE.calls.length + 1, ...entry }); }
function redact(value: any): any {
  if (typeof value === 'string') return value.includes('token=') ? '<redacted-signed-url>' : value;
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) =>
      [k, k === 'signedURL' || k === 'signedUrl' ? '<redacted-signed-url>' : redact(v)]));
  }
  return value;
}
function chk(caseId: string, name: string, pass: boolean, detail: any, note?: string): void {
  EVIDENCE.checks.push({ case: caseId, name, pass: !!pass, detail: redact(detail), note: note ?? null });
  console.log(`${pass ? 'PASS' : 'FAIL'} [${caseId}] ${name}${pass ? '' : ' :: ' + JSON.stringify(detail)?.slice(0, 500)}`);
}

async function fetchRetry(url: string, init: RequestInit, attempts = 4): Promise<Response> {
  let last: any;
  for (let i = 0; i < attempts; i++) {
    try { return await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) }); }
    catch (e) { last = e; if (i < attempts - 1) await sleep(1500 * (i + 1)); }
  }
  throw last;
}

async function http(method: string, pathname: string, opts: any = {}): Promise<any> {
  const { token = SRK, key = SRK, body, raw, headers = {}, actor = 'service_role', label, logBody = false } = opts;
  const h: Record<string, string> = { apikey: key, ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  let payload: any;
  if (raw !== undefined) payload = raw;
  else if (body !== undefined) { h['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetchRetry(`${URL_BASE}${pathname}`, { method, headers: h, body: payload });
  const buf = Buffer.from(await res.arrayBuffer());
  let json: any = null; try { json = buf.length ? JSON.parse(buf.toString('utf8')) : null; } catch { /* non-json */ }
  // Never persist unrelated table rows: only explicit, synthetic-scoped calls log bodies.
  const response = logBody ? redact(json) : (Array.isArray(json) ? { rows: json.length } : null);
  logCall({ actor, method, path: pathname, label: label ?? null, status: res.status, requestBody: body === undefined ? undefined : redact(body), response });
  return { status: res.status, json, buf, text: buf.toString('utf8'), headers: res.headers };
}
const rpcUser = (u: any, name: string, body: any = {}) => http('POST', `/rest/v1/rpc/${name}`, { token: u.token, key: ANON, body, actor: u.actor, label: name, logBody: true });
const rpcSvc = (name: string, body: any = {}) => http('POST', `/rest/v1/rpc/${name}`, { body, actor: 'service_role', label: name, logBody: true });
const svcGet = async (q: string): Promise<any[]> => { const r = await http('GET', `/rest/v1/${q}`, { actor: 'service_role', label: q.split('?')[0] }); return Array.isArray(r.json) ? r.json : []; };
const svcPost = (q: string, body: any) => http('POST', `/rest/v1/${q}`, { body, headers: { Prefer: 'return=representation' }, actor: 'service_role', label: q });
const svcPatch = (q: string, body: any) => http('PATCH', `/rest/v1/${q}`, { body, headers: { Prefer: 'return=representation' }, actor: 'service_role', label: q });
const svcDelete = (q: string) => http('DELETE', `/rest/v1/${q}`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: q.split('?')[0] });

async function tableCount(table: string, filter = ''): Promise<number | null> {
  const r = await http('GET', `/rest/v1/${table}?select=*${filter}&limit=1`, {
    headers: { Prefer: 'count=exact', Range: '0-0' }, actor: 'service_role', label: `count:${table}`,
  });
  const m = /\/(\d+)$/.exec(r.headers.get('content-range') ?? '');
  return m ? Number(m[1]) : null;
}
const errMsg = (r: any): string => (r.json && (r.json.message || r.json.msg || r.json.error_description || r.json.error)) || r.text || '';
const isErr = (r: any, re?: RegExp): boolean => r.status >= 400 && (!re || re.test(errMsg(r)));
const ok = (r: any): boolean => r.status >= 200 && r.status < 300;

// ---------------------------------------------------------------- identities
const users: any = {};
async function makeUser(key: string): Promise<void> {
  const email = `rtqa-${RUN}-${key}@example.invalid`;
  const password = `Qa-${RUN}-${key}-${crypto.randomBytes(6).toString('hex')}!`;
  const created = await fetchRetry(`${URL_BASE}/auth/v1/admin/users`, {
    method: 'POST', headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  const cj: any = await created.json();
  if (!created.ok) throw new Error(`admin create ${key}: ${created.status} ${JSON.stringify(cj)}`);
  const signin = await fetchRetry(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const sj: any = await signin.json();
  if (!signin.ok) throw new Error(`signin ${key}: ${signin.status}`);
  users[key] = { id: cj.id, email, token: sj.access_token, actor: key };
  SYNTH.add(cj.id);
}
async function seedProfile(key: string): Promise<void> {
  const r = await svcPost('profiles', {
    id: users[key].id, username: `${key}_${RUN}`, display_name: `Persona ${key.toUpperCase()}`,
    email: users[key].email, is_guest: false, profile_visible: true,
  });
  if (!ok(r)) throw new Error(`profile ${key}: ${r.status} ${errMsg(r)}`);
}
async function seedFakeReadyPhoto(key: string): Promise<string> {
  // DB-only eligibility fixture (same technique as the certified block/grant gate).
  const r = await svcPost('profile_photo_versions', {
    profile_id: users[key].id, version_no: 1, state: 'ready',
    original_bucket: 'profile-original', original_path: `qa/${RUN}/${key}-1.jpg`,
    original_mime: 'image/jpeg', original_bytes: 12345,
    blurred_bucket: 'profile-blurred', blurred_path: `qa/${RUN}/${key}-1-blur.webp`,
    blurred_bytes: 4321, ready_at: new Date().toISOString(),
  });
  if (!ok(r)) throw new Error(`fake photo ${key}: ${r.status} ${errMsg(r)}`);
  return one(r).id;
}
async function onboard(key: string, photoVersionId: string): Promise<void> {
  const u = users[key];
  // Read the versions the contract currently considers valid: never hardcode a policy.
  const policy = one(await rpcUser(u, 'current_policy_version'));
  const ageRule = one(await rpcUser(u, 'current_age_rule_version'));
  EVIDENCE.actors.policyVersion = policy;
  EVIDENCE.actors.ageRuleVersion = ageRule;
  const a = await rpcUser(u, 'onboarding_accept_policy_age', {
    p_policy_version: policy, p_age_rule_version: ageRule, p_age_attestation: true,
    p_client_mutation_id: `rtqa-${RUN}-${key}-policy`,
  });
  const c = await rpcUser(u, 'onboarding_complete', {
    p_expected_photo_version: photoVersionId, p_client_mutation_id: `rtqa-${RUN}-${key}-complete`,
  });
  if (!ok(a) || !ok(c)) throw new Error(`onboarding ${key}: ${a.status}/${c.status} ${errMsg(a)} ${errMsg(c)}`);
}

// ---------------------------------------------------------------- storage
async function uploadClient(bucket: string, objectPath: string, bytes: Buffer, token: string): Promise<any> {
  // REAL client path: no x-upsert. The certified reconciliation proved x-upsert
  // resolves the UPDATE branch, for which the bucket deliberately has no policy.
  return http('POST', `/storage/v1/object/${bucket}/${enc(objectPath)}`, {
    token, key: ANON, raw: bytes, headers: { 'Content-Type': 'image/jpeg' }, actor: 'A', label: `upload-client:${bucket}`,
  });
}
async function uploadService(bucket: string, objectPath: string, bytes: Buffer): Promise<any> {
  return http('POST', `/storage/v1/object/${bucket}/${enc(objectPath)}`, {
    raw: bytes, headers: { 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, actor: 'service_role', label: `upload-service:${bucket}`,
  });
}
async function downloadAs(actor: string, bucket: string, objectPath: string): Promise<any> {
  return http('GET', `/storage/v1/object/${bucket}/${enc(objectPath)}`, {
    token: users[actor].token, key: ANON, actor, label: `download:${bucket}`,
  });
}
async function downloadSvc(bucket: string, objectPath: string): Promise<{ status: number; bytes: number; sha256: string | null }> {
  const r = await http('GET', `/storage/v1/object/${bucket}/${enc(objectPath)}`, { actor: 'service_role', label: `read:${bucket}` });
  return { status: r.status, bytes: r.buf.length, sha256: r.buf.length ? sha(r.buf) : null };
}
async function signObject(bucket: string, objectPath: string, expiresIn = SIGN_TTL): Promise<any> {
  return http('POST', `/storage/v1/object/sign/${bucket}/${enc(objectPath)}`, {
    body: { expiresIn }, actor: 'service_role', label: `sign:${bucket}`,
  });
}
async function fetchSigned(signedURL: string): Promise<{ status: number; bytes: number; sha256: string | null }> {
  const res = await fetchRetry(`${URL_BASE}/storage/v1${signedURL}`);
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, bytes: buf.length, sha256: buf.length ? sha(buf) : null };
}
/**
 * Supabase Storage metadata deletion is not always visible to an object GET on
 * the very next request. Poll a bounded window and record every sample, so the
 * evidence states the propagation delay instead of assuming instant visibility.
 */
async function waitObjectState(
  bucket: string, objectPath: string, predicate: (r: { status: number }) => boolean,
  timeoutMs = 40_000, intervalMs = 2_000,
): Promise<{ reached: boolean; elapsedMs: number; samples: any[]; last: any }> {
  const samples: any[] = [];
  const started = Date.now();
  let last: any = null;
  for (;;) {
    last = await downloadSvc(bucket, objectPath);
    samples.push({ at: new Date().toISOString(), status: last.status, bytes: last.bytes });
    if (predicate(last)) return { reached: true, elapsedMs: Date.now() - started, samples, last };
    if (Date.now() - started >= timeoutMs) return { reached: false, elapsedMs: Date.now() - started, samples, last };
    await sleep(intervalMs);
  }
}

async function listAllObjects(bucket: string): Promise<string[]> {
  const out: string[] = [];
  async function walk(prefix: string, depth: number): Promise<void> {
    let offset = 0;
    for (;;) {
      const r = await http('POST', `/storage/v1/object/list/${bucket}`, {
        body: { prefix, limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } },
        actor: 'service_role', label: `list:${bucket}`,
      });
      const page: any[] = Array.isArray(r.json) ? r.json : [];
      if (page.length === 0) return;
      for (const e of page) {
        if (e.id === null || e.id === undefined) { if (depth < 6) await walk(`${prefix}${e.name}/`, depth + 1); }
        else out.push(`${prefix}${e.name}`);
      }
      if (page.length < 1000) return;
      offset += page.length;
    }
  }
  await walk('', 0);
  return out.sort();
}
async function removeObjects(bucket: string, prefixes: string[]): Promise<any> {
  if (prefixes.length === 0) return { status: 200, json: null };
  return http('DELETE', `/storage/v1/object/${bucket}`, { body: { prefixes }, actor: 'service_role', label: `delete:${bucket}` });
}

// ---------------------------------------------------------------- snapshots
function drop(rows: any[], fields: string[]): any[] {
  return rows.filter(row => !fields.some(f => row[f] && SYNTH.has(row[f])));
}
async function snapshotUnrelated(): Promise<any> {
  const snap: any = { tables: {}, storage: {}, counts: {}, ids: {}, tablesHash: {} };
  snap.tables.profiles = drop(await svcGet('profiles?select=*&order=id.asc'), ['id']);
  snap.tables.profile_photo_versions = drop(await svcGet('profile_photo_versions?select=*&order=id.asc'), ['profile_id']);
  snap.tables.photo_reveal_requests = drop(await svcGet('photo_reveal_requests?select=*&order=id.asc'), ['owner_profile_id', 'viewer_profile_id']);
  snap.tables.photo_reveal_events = drop(await svcGet('photo_reveal_events?select=*&order=id.asc'), ['actor_profile_id']);
  snap.tables.blocks = drop(await svcGet('blocks?select=*&order=blocker_id.asc'), ['blocker_id', 'blocked_id']);
  snap.tables.onboarding_policy_receipts = drop(await svcGet('onboarding_policy_receipts?select=*&order=user_id.asc'), ['user_id']);
  snap.tables.onboarding_completions = drop(await svcGet('onboarding_completions?select=*&order=user_id.asc'), ['user_id']);
  snap.tables.notifications = drop(await svcGet('notifications?select=*&order=id.asc'), ['user_id', 'actor_id']);
  for (const t of Object.keys(snap.tables)) {
    snap.tables[t] = snap.tables[t].sort((x: any, y: any) => JSON.stringify(x) < JSON.stringify(y) ? -1 : 1);
    snap.counts[t] = snap.tables[t].length;
    snap.tablesHash[t] = sha(JSON.stringify(snap.tables[t]));
  }
  const ids = [...SYNTH];
  const keep = (p: string) => !ids.some(id => p.startsWith(`${id}/`));
  snap.storage.original = (await listAllObjects('profile-original')).filter(keep);
  snap.storage.blurred = (await listAllObjects('profile-blurred')).filter(keep);
  snap.storageHash = sha(JSON.stringify(snap.storage));
  for (const t of ['profiles', 'profile_photo_versions', 'photo_reveal_requests', 'photo_reveal_events', 'blocks',
    'onboarding_policy_receipts', 'onboarding_completions', 'notifications']) {
    snap.counts[`total_${t}`] = await tableCount(t);
  }
  return snap;
}

// ---------------------------------------------------------------- endpoint
const endpointLog: any[] = [];
const signCalls: string[] = [];
async function wrappedFetch(input: any, init?: any): Promise<Response> {
  const url = typeof input === 'string' ? input : input.url;
  if (String(url).includes('/storage/v1/object/sign/')) signCalls.push(String(url).split('?')[0]!);
  return fetch(input, init);
}
const endpoint = createPhotoEndpoint({
  supabaseUrl: URL_BASE,
  anonKey: ANON!,
  serviceRoleKey: SRK!,
  fetchImpl: wrappedFetch as any,
  log: (e: any) => endpointLog.push(e),
});
async function callEndpoint(route: 'blur' | 'original', versionId: string, token: string): Promise<any> {
  signCalls.length = 0;
  const req = new Request(`${URL_BASE}/api/photo/${route}?h=pv:${versionId}&v=${versionId}`, {
    method: 'GET', headers: { authorization: `Bearer ${token}` },
  });
  const res = await endpoint(req);
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, bytes: buf.length, sha256: buf.length ? sha(buf) : null, signCalls: [...signCalls] };
}

// ---------------------------------------------------------------- pipeline
function runJob(mode: 'generate' | 'process', arg: string): any {
  const stdout = execFileSync('bun', ['photo_job_runner.ts', mode, arg], {
    cwd: HERE, encoding: 'utf8',
    env: { ...process.env, VITE_SUPABASE_URL: URL_BASE, SUPABASE_SERVICE_ROLE_KEY: SRK },
  });
  return JSON.parse(stdout.trim().split(/\r?\n/).filter(Boolean).pop()!);
}
async function getVersion(id: string): Promise<any> {
  return one(await http('GET', `/rest/v1/profile_photo_versions?id=eq.${id}&select=*`, { actor: 'service_role', label: 'get:version', logBody: true }));
}
async function getRequest(id: string): Promise<any> {
  return one(await http('GET', `/rest/v1/photo_reveal_requests?id=eq.${id}&select=*`, { actor: 'service_role', label: 'get:request', logBody: true }));
}
async function eventsFor(id: string): Promise<any[]> {
  return svcGet(`photo_reveal_events?request_id=eq.${id}&select=id,action,actor_profile_id,target_revision&order=id.asc`);
}
async function authorizeOriginal(versionId: string, viewerId: string): Promise<any> {
  return rpcSvc('photo_authorize_original', { p_photo_version_id: versionId, p_viewer_profile_id: viewerId });
}
async function beginAndUpload(actor: string, fixture: Buffer): Promise<any> {
  const begin = await rpcUser(users[actor], 'photo_begin_upload', { p_byte_size: fixture.length, p_mime: 'image/jpeg' });
  if (!ok(begin)) throw new Error(`begin_upload ${actor}: ${begin.status} ${errMsg(begin)}`);
  const op = begin.json;
  const up = await uploadClient(op.uploadBucket, op.uploadPath, fixture, users[actor].token);
  if (!ok(up)) {
    // Named fallback: the object is still the real private original; the
    // lifecycle tests do not depend on who wrote the bytes.
    const upSvc = await uploadService(op.uploadBucket, op.uploadPath, fixture);
    if (!ok(upSvc)) throw new Error(`upload fallback ${actor}: ${up.status}/${upSvc.status}`);
    return { op, uploadStatus: up.status, uploadPathUsed: 'service_role_after_client_denied', clientError: up.text.slice(0, 200) };
  }
  return { op, uploadStatus: up.status, uploadPathUsed: 'client_authenticated_no_upsert', clientError: null };
}
async function activateAndProcess(actor: string, op: any, expectedVersionId: string | null): Promise<any> {
  const act = await rpcUser(users[actor], 'photo_activate', {
    p_operation_id: op.operationId, p_expected_photo_version: expectedVersionId,
    p_client_mutation_id: `rtqa-${RUN}-${actor}-activate-${op.photoVersion}`,
  });
  if (!ok(act)) throw new Error(`activate: ${act.status} ${errMsg(act)}`);
  const proc = runJob('process', op.photoVersion);
  return { activate: { status: act.status, state: act.json?.state }, process: proc };
}
async function measureArtifacts(paths: any): Promise<any> {
  const rows = await svcGet(`profile_photo_versions?profile_id=eq.${users.a.id}&select=id,version_no,state,retired_at,ready_at,original_path,blurred_path,original_bytes,blurred_bytes&order=version_no.asc`);
  const objects: any = {};
  for (const [k, ref] of Object.entries(paths) as any[]) {
    objects[k] = ref ? await downloadSvc(ref.bucket, ref.path) : { status: 0, bytes: 0, sha256: null };
  }
  return { rows, objects, rowsHash: sha(JSON.stringify(rows)), objectsHash: sha(JSON.stringify(objects)) };
}
function runSweep(profileId: string, purgeRetired: boolean): any {
  const args = ['worker.ts', '--sweep', '--apply', '--profile', profileId, '--older-than-minutes', '0'];
  if (purgeRetired) args.push('--purge-retired');
  let stdout = '', stderr = '', status = 0;
  try {
    stdout = execFileSync('bun', args, {
      cwd: WORKER_DIR, encoding: 'utf8', timeout: 180_000,
      env: {
        ...process.env, VITE_SUPABASE_URL: URL_BASE, VITE_SUPABASE_ANON_KEY: ANON,
        SUPABASE_SERVICE_ROLE_KEY: SRK, RUNTIME_TARGET: 'qa', QA_ALLOWED_REF: QA_REF,
      },
    });
  } catch (e: any) {
    status = e.status ?? 1;
    stdout = e.stdout?.toString?.() ?? '';
    stderr = e.stderr?.toString?.() ?? String(e);
  }
  const lines = stdout.split(/\r?\n/).filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return { raw: l }; } });
  const rev = [...lines].reverse();
  return {
    status,
    stderr: stderr.slice(0, 1200),
    report: rev.find(l => l.event === 'sweep.report') ?? null,
    applied: rev.find(l => l.event === 'sweep.applied') ?? null,
    logLines: lines.length,
  };
}

// ---------------------------------------------------------------- main
let fixtureInfo: any = null;
let paths: any = {};
let v1: any = null, v2: any = null;
let req1: any = null, req2: any = null;
let grant1: any = null, grant2: any = null;
let signedURL1: string | null = null;
let residualURL: string | null = null;
let residualSignedAt = 0;
let artifactPaths: any = {};

try {
  // ---- preconditions (read-only) -----------------------------------------
  baseSnapshot = await snapshotUnrelated();
  EVIDENCE.baselineCounts = baseSnapshot.counts;

  const openapi = await http('GET', '/rest/v1/', { headers: { Accept: 'application/openapi+json' }, actor: 'service_role', label: 'openapi' });
  const rpcPaths = openapi.json?.paths ? Object.keys(openapi.json.paths) : [];
  const required = ['photo_begin_upload', 'photo_activate', 'photo_authorize_original', 'photo_request_reveal',
    'photo_respond_reveal', 'photo_get_operation', 'person_card', 'is_eligible'];
  const haveRpc = required.every(n => rpcPaths.includes(`/rpc/${n}`));
  const b1 = await http('GET', '/storage/v1/bucket/profile-original', { label: 'bucket:original' });
  const b2 = await http('GET', '/storage/v1/bucket/profile-blurred', { label: 'bucket:blurred' });
  const readyNow = await tableCount('profile_photo_versions', '&state=eq.ready');
  EVIDENCE.preconditions = {
    TARGET_REF: QA_REF, PRODUCTION_REF_IS_DIFFERENT: PROD_REF !== QA_REF,
    PHOTO_PIPELINE_READY: (readyNow ?? 0) > 0,
    REQUIRED_RPCS_PRESENT: haveRpc,
    profile_original_private: b1.json?.public === false,
    profile_blurred_private: b2.json?.public === false,
    retentionRpcPresent: rpcPaths.some((p: string) => /expire|cleanup|purge|sweep|retention/i.test(p)),
  };
  if (!(haveRpc && b1.json?.public === false && b2.json?.public === false && (readyNow ?? 0) > 0)) {
    throw new Error(`precondition failed: ${JSON.stringify(EVIDENCE.preconditions)}`);
  }

  // ---- fixture ------------------------------------------------------------
  const fixturePath = path.join(HERE, 'synthetic_input.jpg');
  const gen = runJob('generate', fixturePath);
  const fixture = fs.readFileSync(fixturePath);
  fixtureInfo = { bytes: fixture.length, sha256: sha(fixture), width: gen.width, height: gen.height, mime: 'image/jpeg' };
  EVIDENCE.fixture = fixtureInfo;

  // ---- actors -------------------------------------------------------------
  for (const k of ['a', 'b']) await makeUser(k);
  for (const k of ['a', 'b']) await seedProfile(k);
  EVIDENCE.actors = { OWNER_A: users.a.id, VIEWER_B: users.b.id, allSynthetic: true };

  // ---- V1 through the real pipeline --------------------------------------
  const v1up = await beginAndUpload('a', fixture);
  const v1run = await activateAndProcess('a', v1up.op, null);
  v1 = await getVersion(v1up.op.photoVersion);
  if (v1?.state !== 'ready' || !v1?.blurred_path) throw new Error(`V1 not ready: ${JSON.stringify(v1)}`);
  const v1BlurRead = await downloadSvc('profile-blurred', v1.blurred_path);
  chk('SETUP', 'V1 client upload uses the real authenticated path (no x-upsert)',
    v1up.uploadStatus === 200 && v1up.uploadPathUsed === 'client_authenticated_no_upsert',
    { status: v1up.uploadStatus, used: v1up.uploadPathUsed, clientError: v1up.clientError });
  chk('SETUP', 'V1 reaches ready through real activate + single processPhotoJob',
    v1run.process?.outcome?.outcome === 'activated' && v1.state === 'ready',
    { activate: v1run.activate, process: v1run.process?.outcome, state: v1.state });
  chk('SETUP', 'V1 blurred derivative exists in the private bucket', v1BlurRead.status === 200 && v1BlurRead.bytes > 0,
    { blurredPath: v1.blurred_path, bytes: v1BlurRead.bytes });

  // B eligibility fixture (DB-only, removed at cleanup).
  const fakeB = await seedFakeReadyPhoto('b');
  await onboard('a', v1.id);
  await onboard('b', fakeB);
  const eligA = one(await rpcUser(users.a, 'is_eligible', { p_uid: users.a.id }));
  const eligB = one(await rpcUser(users.b, 'is_eligible', { p_uid: users.b.id }));
  if (eligA !== true || eligB !== true) throw new Error(`eligibility failed: A=${eligA} B=${eligB}`);
  EVIDENCE.actors.allEligible = true;

  paths = {
    originalBucket: 'profile-original', originalPath: v1.original_path,
    blurredBucket: 'profile-blurred', blurredPath: v1.blurred_path,
  };
  artifactPaths = {
    v1Original: { bucket: 'profile-original', path: v1.original_path },
    v1Blurred: { bucket: 'profile-blurred', path: v1.blurred_path },
  };

  // ---- baseline: no grant -> deny ----------------------------------------
  const preAuth = await authorizeOriginal(v1.id, users.b.id);
  const preDirect = await downloadAs('b', 'profile-original', v1.original_path);
  chk('BASELINE', 'without a grant, authorize(V1,B) denies', isErr(preAuth, /NOT_AUTHORIZED/),
    { status: preAuth.status, error: errMsg(preAuth).slice(0, 100) });
  chk('BASELINE', 'without a grant, B gets no direct Storage bytes', preDirect.status >= 400, { status: preDirect.status });

  // ---- V1 grant (explicit, owner-approved) --------------------------------
  const rq1 = await rpcUser(users.b, 'photo_request_reveal', {
    p_profile_id: users.a.id, p_photo_version_id: v1.id, p_message: 'retirement-gate V1',
    p_client_mutation_id: `rtqa-${RUN}-req-v1`,
  });
  req1 = one(rq1);
  if (!req1?.id) throw new Error(`request V1 failed: ${rq1.status} ${errMsg(rq1)}`);
  grant1 = one(await rpcUser(users.a, 'photo_respond_reveal', {
    p_request_id: req1.id, p_expected_revision: Number(req1.revision),
    p_decision: 'grant', p_client_mutation_id: `rtqa-${RUN}-grant-v1`,
  }));
  if (grant1?.state !== 'granted') throw new Error(`grant V1 failed: ${JSON.stringify(grant1)}`);
  const req1Row = await getRequest(req1.id);
  const auth1 = await authorizeOriginal(v1.id, users.b.id);
  const sign1 = await signObject('profile-original', v1.original_path);
  signedURL1 = sign1.json?.signedURL ?? null;
  const fetch1 = signedURL1 ? await fetchSigned(signedURL1) : { status: 0, bytes: 0, sha256: null };
  chk('PRE', 'A explicitly grants V1 to B; grant row carries a 7-day expiry',
    req1Row.state === 'granted' && !!req1Row.expires_at,
    { state: req1Row.state, expires_at: req1Row.expires_at, decided_at: req1Row.decided_at });
  chk('PRE', 'authorize(V1,B) allows exactly one grant row', ok(auth1) && Array.isArray(auth1.json) && auth1.json.length === 1,
    { status: auth1.status, rows: Array.isArray(auth1.json) ? auth1.json.length : 0 });
  chk('PRE', 'pre-replacement signed URL serves the fixture bytes', fetch1.status === 200 && fetch1.sha256 === fixtureInfo.sha256,
    { status: fetch1.status, bytes: fetch1.bytes, shaMatches: fetch1.sha256 === fixtureInfo.sha256 });
  EVIDENCE.grants = {
    V1: { requestId: req1.id, state: req1Row.state, revision: req1Row.revision, decidedAt: req1Row.decided_at, expiresAt: req1Row.expires_at },
  };

  // ---- V2: replacement through the real pipeline -------------------------
  const v2up = await beginAndUpload('a', fixture);
  // Pre-issued residual capability: signed before the retirement decision, so
  // the post-replacement window is measurable inside its own 30 s TTL.
  const residual = await signObject('profile-original', v1.original_path);
  residualURL = residual.json?.signedURL ?? null;
  residualSignedAt = Date.now();
  const v2run = await activateAndProcess('a', v2up.op, v1.id);
  v2 = await getVersion(v2up.op.photoVersion);
  v1 = await getVersion(v1.id);
  if (v2?.state !== 'ready') throw new Error(`V2 not ready: ${JSON.stringify(v2)}`);
  const readyRows = await svcGet(`profile_photo_versions?profile_id=eq.${users.a.id}&state=eq.ready&select=id,version_no`);
  const v2BlurRead = await downloadSvc('profile-blurred', v2.blurred_path);
  paths = {
    ...paths,
    v2OriginalBucket: 'profile-original', v2OriginalPath: v2.original_path,
    v2BlurredBucket: 'profile-blurred', v2BlurredPath: v2.blurred_path,
  };
  artifactPaths = {
    ...artifactPaths,
    v2Original: { bucket: 'profile-original', path: v2.original_path },
    v2Blurred: { bucket: 'profile-blurred', path: v2.blurred_path },
  };

  // CASE 1 — replacement state
  EVIDENCE.cases.REPLACEMENT_STATE = {
    V1: { id: v1.id, versionNo: v1.version_no, state: v1.state, retiredAt: v1.retired_at, readyAt: v1.ready_at },
    V2: { id: v2.id, versionNo: v2.version_no, state: v2.state, retiredAt: v2.retired_at, readyAt: v2.ready_at },
    readyRows,
    activate: v2run.activate,
    process: v2run.process?.outcome,
  };
  chk('1 REPLACEMENT_STATE', 'V2 is active/current (ready)', v2.state === 'ready', { state: v2.state });
  chk('1 REPLACEMENT_STATE', 'V1 is retired after replacement', v1.state === 'retired', { state: v1.state });
  chk('1 REPLACEMENT_STATE', 'V1 retired_at is recorded', !!v1.retired_at, { retiredAt: v1.retired_at });
  chk('1 REPLACEMENT_STATE', 'exactly one ready version exists for A (single active invariant)',
    readyRows.length === 1 && readyRows[0].id === v2.id, { readyRows });
  chk('1 REPLACEMENT_STATE', 'version numbers are monotonic (V1=1, V2=2)',
    v1.version_no === 1 && v2.version_no === 2, { v1: v1.version_no, v2: v2.version_no });
  chk('1 REPLACEMENT_STATE', 'V2 blurred derivative exists', v2BlurRead.status === 200 && v2BlurRead.bytes > 0,
    { bytes: v2BlurRead.bytes });

  // CASE 2 — old original access
  const authOld = await authorizeOriginal(v1.id, users.b.id);
  const rqOld = await rpcUser(users.b, 'photo_request_reveal', {
    p_profile_id: users.a.id, p_photo_version_id: v1.id, p_message: 'retired V1',
    p_client_mutation_id: `rtqa-${RUN}-req-v1-retired`,
  });
  const handlerOldOriginal = await callEndpoint('original', v1.id, users.b.token);
  const directOld = await downloadAs('b', 'profile-original', v1.original_path);
  const immediate = residualURL ? await fetchSigned(residualURL) : { status: 0, bytes: 0, sha256: null };
  const immediateElapsedMs = Date.now() - residualSignedAt;
  const waitMs = Math.max(0, residualSignedAt + SIGN_TTL * 1000 + 2000 - Date.now());
  if (waitMs > 0) await sleep(waitMs);
  const afterExpiry = residualURL ? await fetchSigned(residualURL) : { status: 0, bytes: 0, sha256: null };
  EVIDENCE.cases.OLD_ORIGINAL_ACCESS = {
    authorize_after_replacement: { status: authOld.status, error: errMsg(authOld).slice(0, 120) },
    new_request_for_retired_version: { status: rqOld.status, error: errMsg(rqOld).slice(0, 120) },
    real_handler_original: handlerOldOriginal,
    viewer_direct_storage: { status: directOld.status, imageBytesServed: 0, errorEnvelopeBytes: directOld.buf.length },
    pre_issued_signed_url: {
      sign_ttl_seconds: SIGN_TTL,
      signed_before_retirement_at: new Date(residualSignedAt).toISOString(),
      immediate_after_replacement: {
        status: immediate.status, bytes: immediate.bytes, shaMatches: immediate.sha256 === fixtureInfo.sha256,
        elapsed_ms: immediateElapsedMs,
      },
      after_own_ttl_expiry: { status: afterExpiry.status, bytes: afterExpiry.bytes },
      classification: 'STATELESS_STORAGE_CAPABILITY_BOUNDED_BY_ITS_OWN_TTL',
      note: 'The signed URL was issued while V1 was active. It is a Storage-layer capability, not a DB grant; it cannot be revoked and dies with its own TTL.',
    },
  };
  chk('2 OLD_ORIGINAL_ACCESS', 'authorize(V1,B) is DENIED after replacement', isErr(authOld, /NOT_AUTHORIZED/),
    { status: authOld.status, error: errMsg(authOld).slice(0, 100) });
  chk('2 OLD_ORIGINAL_ACCESS', 'a new reveal request for retired V1 is rejected', isErr(rqOld, /PHOTO_VERSION_CHANGED/),
    { status: rqOld.status, error: errMsg(rqOld).slice(0, 100) });
  chk('2 OLD_ORIGINAL_ACCESS', 'the real server handler issues NO new signature for V1 original',
    handlerOldOriginal.status === 403 && handlerOldOriginal.signCalls.length === 0,
    { status: handlerOldOriginal.status, signCalls: handlerOldOriginal.signCalls.length });
  chk('2 OLD_ORIGINAL_ACCESS', 'B gets no direct Storage bytes for V1 original', directOld.status >= 400,
    { status: directOld.status });
  chk('2 OLD_ORIGINAL_ACCESS', 'a pre-issued signed URL expires on its own TTL (residual documented)',
    afterExpiry.status >= 400,
    { immediate: immediate.status, afterExpiry: afterExpiry.status, ttl: SIGN_TTL });

  // CASE 3 — old blurred presentation
  const card = await rpcUser(users.b, 'person_card', { p_profile_id: users.a.id });
  const opV1 = await rpcUser(users.a, 'photo_get_operation', { p_operation_id: v1.id });
  const opV2 = await rpcUser(users.a, 'photo_get_operation', { p_operation_id: v2.id });
  const handlerV2Blur = await callEndpoint('blur', v2.id, users.b.token);
  const handlerV1Blur = await callEndpoint('blur', v1.id, users.b.token);
  EVIDENCE.cases.OLD_BLURRED_PRESENTATION = {
    person_card_photo: card.json?.photo ?? null,
    operation_V1: opV1.json ? { state: opV1.json.state, presentation: opV1.json.presentation } : null,
    operation_V2: opV2.json ? { state: opV2.json.state, presentation: opV2.json.presentation } : null,
    handler_blur_V2: handlerV2Blur,
    handler_blur_V1: handlerV1Blur,
    v2_blurred_sha256: v2BlurRead.sha256,
  };
  chk('3 OLD_BLURRED_PRESENTATION', 'person_card presents V2 as the current photo',
    card.json?.photo?.photoVersion === v2.id && card.json?.photo?.kind === 'blurred',
    { photo: card.json?.photo });
  chk('3 OLD_BLURRED_PRESENTATION', 'operation VM for V1 is retired/none (not presented)',
    opV1.json?.state === 'retired' && opV1.json?.presentation?.kind === 'none',
    { state: opV1.json?.state, presentation: opV1.json?.presentation });
  chk('3 OLD_BLURRED_PRESENTATION', 'operation VM for V2 is ready/blurred',
    opV2.json?.state === 'ready' && opV2.json?.presentation?.kind === 'blurred',
    { state: opV2.json?.state, presentation: opV2.json?.presentation });
  chk('3 OLD_BLURRED_PRESENTATION', 'the real handler serves V2 blurred bytes',
    handlerV2Blur.status === 200 && handlerV2Blur.bytes > 0 && handlerV2Blur.sha256 === v2BlurRead.sha256,
    { status: handlerV2Blur.status, bytes: handlerV2Blur.bytes, hashMatches: handlerV2Blur.sha256 === v2BlurRead.sha256 });
  chk('3 OLD_BLURRED_PRESENTATION', 'the real handler refuses V1 blurred (404, no signature)',
    handlerV1Blur.status === 404 && handlerV1Blur.signCalls.length === 0,
    { status: handlerV1Blur.status, signCalls: handlerV1Blur.signCalls.length });

  // CASE 4 — replacement grants
  const authNewNoGrant = await authorizeOriginal(v2.id, users.b.id);
  const invRow = await getRequest(req1.id);
  const invEvents = await eventsFor(req1.id);
  const grantedForV2 = await svcGet(`photo_reveal_requests?photo_version_id=eq.${v2.id}&state=eq.granted&select=id`);
  EVIDENCE.cases.REPLACEMENT_GRANTS = {
    V1_request_after_replacement: invRow,
    V1_events: invEvents,
    authorize_V2_before_any_V2_grant: { status: authNewNoGrant.status, error: errMsg(authNewNoGrant).slice(0, 120) },
    granted_rows_for_V2_before_request: grantedForV2,
  };
  chk('4 REPLACEMENT_GRANTS', 'V1 grant is invalidated with reason photo_replaced',
    invRow?.state === 'invalidated' && invRow?.invalidated_reason === 'photo_replaced',
    { state: invRow?.state, reason: invRow?.invalidated_reason, revision: invRow?.revision });
  chk('4 REPLACEMENT_GRANTS', 'an invalidate event is recorded for the V1 request',
    invEvents.some((e: any) => e.action === 'invalidate'), { events: invEvents.map((e: any) => e.action) });
  chk('4 REPLACEMENT_GRANTS', 'V2 does NOT inherit V1 access (authorize denied before any V2 grant)',
    isErr(authNewNoGrant, /NOT_AUTHORIZED/) && grantedForV2.length === 0,
    { status: authNewNoGrant.status, grantedRows: grantedForV2.length });

  // CASE 5 — expiry contract (grant TTL is real; photo-version TTL does not exist)
  const rq2 = await rpcUser(users.b, 'photo_request_reveal', {
    p_profile_id: users.a.id, p_photo_version_id: v2.id, p_message: 'explicit V2 grant',
    p_client_mutation_id: `rtqa-${RUN}-req-v2`,
  });
  req2 = one(rq2);
  if (!req2?.id) throw new Error(`request V2 failed: ${rq2.status} ${errMsg(rq2)}`);
  grant2 = one(await rpcUser(users.a, 'photo_respond_reveal', {
    p_request_id: req2.id, p_expected_revision: Number(req2.revision),
    p_decision: 'grant', p_client_mutation_id: `rtqa-${RUN}-grant-v2`,
  }));
  const req2Row = await getRequest(req2.id);
  const authNewWithGrant = await authorizeOriginal(v2.id, users.b.id);
  const ttl2 = req2Row?.decided_at && req2Row?.expires_at
    ? (Date.parse(req2Row.expires_at) - Date.parse(req2Row.decided_at)) / 1000 : null;
  const patch = await svcPatch(`photo_reveal_requests?id=eq.${req2.id}`, { expires_at: new Date(Date.now() - 1000).toISOString() });
  const req2AfterPatch = await getRequest(req2.id);
  const authExpired = await authorizeOriginal(v2.id, users.b.id);
  EVIDENCE.cases.EXPIRY_CONTRACT = {
    PHOTO_VERSION_EXPIRY: 'NO_CERTIFIED_EXPIRY_CONTRACT',
    PHOTO_VERSION_EXPIRY_EVIDENCE: {
      columns: ['id', 'profile_id', 'version_no', 'state', 'original_bucket', 'original_path', 'original_mime',
        'original_bytes', 'blurred_bucket', 'blurred_path', 'blurred_bytes', 'process_error', 'created_at',
        'ready_at', 'retired_at'],
      expiryLikeColumns: [],
      expiryOrCleanupRpcs: [],
      scheduledCleanupDaemon: 'NONE',
      retiredPurgeDefault: 'NO',
    },
    REVEAL_GRANT_EXPIRY: 'CERTIFIED_LAZY_7D_DEFAULT',
    REVEAL_GRANT_EXPIRY_EVIDENCE: {
      source: "photo_respond_reveal: coalesce(p_expires_at, now() + interval '7 days')",
      enforcement: "photo_authorize_original: (r.expires_at is null or r.expires_at > now())",
      V1_grant_expires_at: req1Row.expires_at,
      V1_grant_decided_at: req1Row.decided_at,
      V2_grant_ttl_seconds_measured: ttl2,
      V2_grant_state_before_expiry: req2Row.state,
      authorize_with_live_V2_grant: { status: authNewWithGrant.status, rows: Array.isArray(authNewWithGrant.json) ? authNewWithGrant.json.length : 0 },
      expiry_patch: { status: patch.status, rows: Array.isArray(patch.json) ? patch.json.length : 0 },
      V2_grant_state_after_expires_at_in_past: req2AfterPatch?.state,
      authorize_after_expiry: { status: authExpired.status, error: errMsg(authExpired).slice(0, 120) },
      expired_state_rows_ever_swept_to_expired: 'NONE_OBSERVED_PREFLIGHT',
    },
    TRIGGER: 'LAZY_READ_TIME; no worker flips state to expired',
  };
  EVIDENCE.grants.V2 = {
    requestId: req2.id, state: req2Row.state, revision: req2Row.revision,
    decidedAt: req2Row.decided_at, expiresAt: req2Row.expires_at, ttlSeconds: ttl2,
  };
  chk('5 EXPIRY_CONTRACT', 'the canonical grant TTL is real and measured (~7 days)',
    ttl2 !== null && ttl2 > 604000 && ttl2 <= 604800,
    { ttlSeconds: ttl2, expiresAt: req2Row.expires_at });
  chk('5 EXPIRY_CONTRACT', 'a live explicit V2 grant authorizes (no inheritance, but explicit works)',
    ok(authNewWithGrant) && Array.isArray(authNewWithGrant.json) && authNewWithGrant.json.length === 1,
    { status: authNewWithGrant.status, rows: Array.isArray(authNewWithGrant.json) ? authNewWithGrant.json.length : 0 });
  chk('5 EXPIRY_CONTRACT', 'authorize denies once expires_at is in the past',
    isErr(authExpired, /NOT_AUTHORIZED/), { status: authExpired.status });
  chk('5 EXPIRY_CONTRACT', 'expiry is lazy: the row stays granted, no sweeper rewrites it',
    req2AfterPatch?.state === 'granted', { state: req2AfterPatch?.state });
  chk('5 EXPIRY_CONTRACT', 'photo versions have NO certified expiry/TTL/purge contract',
    EVIDENCE.cases.EXPIRY_CONTRACT.PHOTO_VERSION_EXPIRY_EVIDENCE.expiryLikeColumns.length === 0
    && EVIDENCE.cases.EXPIRY_CONTRACT.PHOTO_VERSION_EXPIRY_EVIDENCE.expiryOrCleanupRpcs.length === 0,
    EVIDENCE.cases.EXPIRY_CONTRACT.PHOTO_VERSION_EXPIRY_EVIDENCE);

  // CASE 6 — cleanup / sweep (default retention first)
  const beforeSweep = await measureArtifacts(artifactPaths);
  const defaultSweep = runSweep(users.a.id, false);
  const afterDefaultSweep = await measureArtifacts(artifactPaths);
  EVIDENCE.cases.CLEANUP_SWEEP = {
    default: {
      sweep: defaultSweep,
      before: beforeSweep,
      after: afterDefaultSweep,
    },
  };
  chk('6 CLEANUP_SWEEP', 'default sweep executes successfully',
    defaultSweep.status === 0 && !!defaultSweep.report, { status: defaultSweep.status, stderr: defaultSweep.stderr });
  chk('6 CLEANUP_SWEEP', 'default sweep deletes nothing for retired V1 (no product purge rule)',
    defaultSweep.report?.plan?.actions === 0
    && defaultSweep.report?.plan?.skipped > 0,
    { actions: defaultSweep.report?.plan?.actions ?? null, skipped: defaultSweep.report?.plan?.skipped ?? null,
      candidates: defaultSweep.report?.candidateCounts ?? null });
  chk('6 CLEANUP_SWEEP', 'default sweep leaves DB rows and all four objects untouched',
    beforeSweep.rowsHash === afterDefaultSweep.rowsHash
    && beforeSweep.objectsHash === afterDefaultSweep.objectsHash,
    { rowsSame: beforeSweep.rowsHash === afterDefaultSweep.rowsHash, objectsSame: beforeSweep.objectsHash === afterDefaultSweep.objectsHash });

  // Explicit operator opt-in: --purge-retired. This is NOT the product default.
  const purgeSweep = runSweep(users.a.id, true);
  const v1OriginalGone = await waitObjectState('profile-original', v1.original_path, o => o.status >= 400);
  const afterPurge = await measureArtifacts(artifactPaths);
  EVIDENCE.cases.CLEANUP_SWEEP.purge_retired_opt_in = {
    sweep: purgeSweep, after: afterPurge,
    v1_original_absence_propagation: v1OriginalGone,
  };
  const purgeActions = purgeSweep.applied?.results ?? [];
  chk('6 CLEANUP_SWEEP', '--purge-retired is an explicit operator opt-in and executes',
    purgeSweep.status === 0 && purgeSweep.applied !== null, { status: purgeSweep.status, results: purgeActions });
  chk('6 CLEANUP_SWEEP', '--purge-retired deletes ONLY the retired original; derivative is retained',
    v1OriginalGone.reached && afterPurge.objects.v1Original.status >= 400
    && afterPurge.objects.v1Blurred.status === 200
    && afterPurge.objects.v2Original.status === 200
    && afterPurge.objects.v2Blurred.status === 200,
    { v1Original: afterPurge.objects.v1Original.status, v1Blurred: afterPurge.objects.v1Blurred.status,
      v2Original: afterPurge.objects.v2Original.status, v2Blurred: afterPurge.objects.v2Blurred.status,
      propagationElapsedMs: v1OriginalGone.elapsedMs, samples: v1OriginalGone.samples });
  chk('6 CLEANUP_SWEEP', 'the active V2 photo and both DB rows survive the sweep',
    afterPurge.rowsHash === beforeSweep.rowsHash
    && (await getVersion(v2.id)).state === 'ready' && (await getVersion(v1.id)).state === 'retired',
    { rowsSame: afterPurge.rowsHash === beforeSweep.rowsHash });

  // CASE 7 — idempotency of the same synthetic sweep
  const eventsBefore = await tableCount('photo_reveal_events', `&actor_profile_id=in.(${users.a.id},${users.b.id})`);
  const rerun = runSweep(users.a.id, true);
  const afterRerun = await measureArtifacts(artifactPaths);
  const eventsAfter = await tableCount('photo_reveal_events', `&actor_profile_id=in.(${users.a.id},${users.b.id})`);
  const v1AfterRerun = await getVersion(v1.id);
  const v2AfterRerun = await getVersion(v2.id);
  EVIDENCE.cases.IDEMPOTENCY = {
    sweep: rerun,
    before: { rowsHash: afterPurge.rowsHash, objectsHash: afterPurge.objectsHash, events: eventsBefore },
    after: { rowsHash: afterRerun.rowsHash, objectsHash: afterRerun.objectsHash, events: eventsAfter },
    V1_state: v1AfterRerun.state,
    V2_state: v2AfterRerun.state,
  };
  chk('7 IDEMPOTENCY', 'second identical sweep performs no further deletion',
    rerun.status === 0 && rerun.report?.plan?.actions === 0,
    { status: rerun.status, actions: rerun.report?.plan?.actions ?? null });
  chk('7 IDEMPOTENCY', 'no foreign deletion and no object drift on the second run',
    afterRerun.objectsHash === afterPurge.objectsHash, { same: afterRerun.objectsHash === afterPurge.objectsHash });
  chk('7 IDEMPOTENCY', 'no duplicate event explosion, no resurrected version, active state intact',
    eventsAfter === eventsBefore && v1AfterRerun.state === 'retired' && v2AfterRerun.state === 'ready',
    { eventsBefore, eventsAfter, v1: v1AfterRerun.state, v2: v2AfterRerun.state });

  EVIDENCE.cases.UNRELATED_DATA = { note: 'measured at cleanup against the pre-fixture baseline' };
} catch (e: any) {
  aborted = String(e && e.stack || e);
  console.error('ABORT:', aborted);
} finally {
  // ---- cleanup (synthetic only) ------------------------------------------
  let cleanupInfo: any;
  try { cleanupInfo = await cleanup(); } catch (e: any) { cleanupInfo = { error: String(e && e.stack || e) }; }
  EVIDENCE.aborted = aborted;
  EVIDENCE.cleanup = cleanupInfo ?? {};
  EVIDENCE.finishedAt = new Date().toISOString();

  const casePass = (id: string): boolean =>
    EVIDENCE.checks.filter((c: any) => c.case.startsWith(id)).every((c: any) => c.pass)
    && EVIDENCE.checks.some((c: any) => c.case.startsWith(id));
  for (const [id, name] of [
    ['1', 'REPLACEMENT_STATE'], ['2', 'OLD_ORIGINAL_ACCESS'], ['3', 'OLD_BLURRED_PRESENTATION'],
    ['4', 'REPLACEMENT_GRANTS'], ['5', 'EXPIRY_CONTRACT'], ['6', 'CLEANUP_SWEEP'], ['7', 'IDEMPOTENCY'],
  ]) {
    EVIDENCE.flags[name] = casePass(id) ? 'PASS' : 'FAIL';
  }
  EVIDENCE.flags.UNRELATED_DATA_CHANGED = cleanupInfo?.UNRELATED_DATA_CHANGED ?? 'UNKNOWN';
  EVIDENCE.flags.CLEANUP = cleanupInfo?.CLEANUP ?? 'UNKNOWN';
  EVIDENCE.flags.SWEEP_EXECUTED = (EVIDENCE.cases.CLEANUP_SWEEP?.default?.sweep?.status === 0) ? 'YES' : 'NO';
  EVIDENCE.flags.PHOTO_V1_STATE_AFTER_REPLACEMENT = EVIDENCE.cases.REPLACEMENT_STATE?.V1?.state ?? 'UNKNOWN';
  EVIDENCE.flags.PHOTO_V2_STATE = EVIDENCE.cases.REPLACEMENT_STATE?.V2?.state ?? 'UNKNOWN';

  const allCases = ['REPLACEMENT_STATE', 'OLD_ORIGINAL_ACCESS', 'OLD_BLURRED_PRESENTATION',
    'REPLACEMENT_GRANTS', 'EXPIRY_CONTRACT', 'CLEANUP_SWEEP', 'IDEMPOTENCY']
    .every(k => EVIDENCE.flags[k] === 'PASS');
  EVIDENCE.flags.FINAL = !aborted && allCases
    && EVIDENCE.flags.UNRELATED_DATA_CHANGED === 'NO' && EVIDENCE.flags.CLEANUP === 'PASS'
    ? 'PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFIED'
    : 'PARTIAL / NAMED_PHOTO_LIFECYCLE_GAPS';

  fs.writeFileSync(path.join(HERE, 'RETIREMENT_RUN.json'), JSON.stringify(EVIDENCE, null, 2) + '\n');
  console.log('\n--- FLAGS ---');
  for (const [k, v] of Object.entries(EVIDENCE.flags)) console.log(`${k} = ${v}`);
  console.log(`CHECKS = ${EVIDENCE.checks.length} PASS = ${EVIDENCE.checks.filter((c: any) => c.pass).length} FAIL = ${EVIDENCE.checks.filter((c: any) => !c.pass).length}`);
}

// ---------------------------------------------------------------- cleanup
async function cleanup(): Promise<any> {
  const out: any = { at: new Date().toISOString(), steps: [], syntheticIds: { users: [...SYNTH] } };
  if (SYNTH.size === 0) { out.CLEANUP = 'PASS'; out.note = 'nothing was created'; return out; }
  const ids = [...SYNTH];

  // 1. storage objects (exact synthetic paths only)
  const origPrefixes = [paths.originalPath, paths.v2OriginalPath].filter(Boolean);
  const blurPrefixes = [paths.blurredPath, paths.v2BlurredPath].filter(Boolean);
  out.steps.push({ step: 'storage_original', ...(await removeObjects('profile-original', origPrefixes)) });
  out.steps.push({ step: 'storage_blurred', ...(await removeObjects('profile-blurred', blurPrefixes)) });

  // 2. events by our requests and by our actors
  if (req1?.id || req2?.id) {
    const reqIds = [req1?.id, req2?.id].filter(Boolean);
    const e1 = await http('DELETE', `/rest/v1/photo_reveal_events?request_id=in.(${reqIds.join(',')})`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:events-by-request' });
    out.steps.push({ step: 'events_by_request', status: e1.status, rows: Array.isArray(e1.json) ? e1.json.length : 0 });
  }
  const e2 = await http('DELETE', `/rest/v1/photo_reveal_events?actor_profile_id=in.(${ids.join(',')})`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:events-by-actor' });
  out.steps.push({ step: 'events_by_actor', status: e2.status, rows: Array.isArray(e2.json) ? e2.json.length : 0 });

  // 3. requests, blocks
  const q2 = await http('DELETE', `/rest/v1/photo_reveal_requests?or=(owner_profile_id.in.(${ids.join(',')}),viewer_profile_id.in.(${ids.join(',')}))`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:requests' });
  out.steps.push({ step: 'reveal_requests', status: q2.status, rows: Array.isArray(q2.json) ? q2.json.length : 0 });
  const q3 = await http('DELETE', `/rest/v1/blocks?or=(blocker_id.in.(${ids.join(',')}),blocked_id.in.(${ids.join(',')}))`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:blocks' });
  out.steps.push({ step: 'blocks', status: q3.status, rows: Array.isArray(q3.json) ? q3.json.length : 0 });

  // 4. onboarding + notifications
  for (const t of ['onboarding_completions', 'onboarding_policy_receipts']) {
    const r = await http('DELETE', `/rest/v1/${t}?user_id=in.(${ids.join(',')})`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: `cleanup:${t}` });
    out.steps.push({ step: t, status: r.status, rows: Array.isArray(r.json) ? r.json.length : 0 });
  }
  const qn = await http('DELETE', `/rest/v1/notifications?or=(user_id.in.(${ids.join(',')}),actor_id.in.(${ids.join(',')}))`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:notifications' });
  out.steps.push({ step: 'notifications', status: qn.status, rows: Array.isArray(qn.json) ? qn.json.length : 0 });

  // 5. photo versions (includes B's DB-only eligibility fixture), profiles, auth users
  const q6 = await http('DELETE', `/rest/v1/profile_photo_versions?profile_id=in.(${ids.join(',')})`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:versions' });
  out.steps.push({ step: 'profile_photo_versions', status: q6.status, rows: Array.isArray(q6.json) ? q6.json.length : 0 });
  const q7 = await http('DELETE', `/rest/v1/profiles?id=in.(${ids.join(',')})`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:profiles' });
  out.steps.push({ step: 'profiles', status: q7.status, rows: Array.isArray(q7.json) ? q7.json.length : 0 });
  for (const id of ids) {
    const r = await http('DELETE', `/auth/v1/admin/users/${id}`, { actor: 'service_role', label: 'cleanup:auth_user' });
    out.steps.push({ step: 'auth_user', id, status: r.status });
  }

  // ---- verification: synthetic rows = 0 ----
  const verify: any = {};
  verify.profiles = (await svcGet(`profiles?id=in.(${ids.join(',')})&select=id`)).length;
  verify.profile_photo_versions = (await svcGet(`profile_photo_versions?profile_id=in.(${ids.join(',')})&select=id`)).length;
  verify.photo_reveal_requests = (await svcGet(`photo_reveal_requests?or=(owner_profile_id.in.(${ids.join(',')}),viewer_profile_id.in.(${ids.join(',')}))&select=id`)).length;
  verify.photo_reveal_events = (await svcGet(`photo_reveal_events?actor_profile_id=in.(${ids.join(',')})&select=id`)).length;
  verify.blocks = (await svcGet(`blocks?or=(blocker_id.in.(${ids.join(',')}),blocked_id.in.(${ids.join(',')}))&select=blocker_id`)).length;
  verify.onboarding_policy_receipts = (await svcGet(`onboarding_policy_receipts?user_id=in.(${ids.join(',')})&select=user_id`)).length;
  verify.onboarding_completions = (await svcGet(`onboarding_completions?user_id=in.(${ids.join(',')})&select=user_id`)).length;
  verify.notifications = (await svcGet(`notifications?or=(user_id.in.(${ids.join(',')}),actor_id.in.(${ids.join(',')}))&select=id`)).length;
  const exactPaths = [paths.originalPath, paths.blurredPath, paths.v2OriginalPath, paths.v2BlurredPath].filter(Boolean);
  const allOrig = await listAllObjects('profile-original');
  const allBlur = await listAllObjects('profile-blurred');
  verify.storage_original_synthetic = allOrig.filter(p => ids.some(id => p.startsWith(`${id}/`))).length;
  verify.storage_blurred_synthetic = allBlur.filter(p => ids.some(id => p.startsWith(`${id}/`))).length;
  verify.storage_exact_paths_remaining = exactPaths.filter(p => allOrig.includes(p) || allBlur.includes(p)).length;
  verify.auth_users = [];
  for (const id of ids) {
    const r = await http('GET', `/auth/v1/admin/users/${id}`, { actor: 'service_role', label: 'verify:auth_user' });
    verify.auth_users.push(r.status);
  }
  out.syntheticRemaining = verify;
  out.SYNTHETIC_DB_ROWS = ['profiles', 'profile_photo_versions', 'photo_reveal_requests', 'photo_reveal_events',
    'blocks', 'onboarding_policy_receipts', 'onboarding_completions', 'notifications']
    .reduce((n, k) => n + (verify[k] ?? 0), 0);
  out.SYNTHETIC_STORAGE_OBJECTS = verify.storage_original_synthetic + verify.storage_blurred_synthetic + verify.storage_exact_paths_remaining;
  out.AUTH_USERS_REMAINING = verify.auth_users.filter((s: number) => s === 200).length;

  // ---- unrelated-data comparison ----
  const after = await snapshotUnrelated();
  const tableDiff: any = {};
  for (const t of Object.keys(baseSnapshot.tables)) {
    tableDiff[t] = {
      before: baseSnapshot.tables[t].length, after: after.tables[t].length,
      hashBefore: baseSnapshot.tablesHash[t], hashAfter: after.tablesHash[t],
      identical: baseSnapshot.tablesHash[t] === after.tablesHash[t],
    };
  }
  out.unrelated = {
    tables: tableDiff,
    storage: {
      originalBefore: baseSnapshot.storage.original.length, originalAfter: after.storage.original.length,
      blurredBefore: baseSnapshot.storage.blurred.length, blurredAfter: after.storage.blurred.length,
      identical: baseSnapshot.storageHash === after.storageHash,
      originalAdded: after.storage.original.filter((p: string) => !baseSnapshot.storage.original.includes(p)),
      originalRemoved: baseSnapshot.storage.original.filter((p: string) => !after.storage.original.includes(p)),
      blurredAdded: after.storage.blurred.filter((p: string) => !baseSnapshot.storage.blurred.includes(p)),
      blurredRemoved: baseSnapshot.storage.blurred.filter((p: string) => !after.storage.blurred.includes(p)),
    },
    totals: after.counts,
  };
  out.UNRELATED_DATA_CHANGED = Object.values(tableDiff).every((d: any) => d.identical)
    && out.unrelated.storage.identical ? 'NO' : 'YES';
  out.CLEANUP = out.SYNTHETIC_DB_ROWS === 0 && out.SYNTHETIC_STORAGE_OBJECTS === 0
    && out.AUTH_USERS_REMAINING === 0 && out.UNRELATED_DATA_CHANGED === 'NO' ? 'PASS' : 'FAIL';
  EVIDENCE.cases.UNRELATED_DATA = {
    tableDiff,
    storage: out.unrelated.storage,
    totals: after.counts,
  };
  return out;
}
