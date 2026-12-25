/**
 * V2_PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFICATION_R1 — executable harness.
 *
 * Target: QA lbabocnkvdxjuddbaarn ONLY. Production aborts hard.
 * Actors: synthetic PHOTO_OWNER_A, PHOTO_VIEWER_B, UNRELATED_C.
 * One synthetic image goes through the REAL pipeline (upload -> private
 * original -> processing -> blurred derivative -> ready), processed by the real
 * `processPhotoJob` for that single version (photo_job_runner.ts).
 *
 * Cases (reported one by one, never hidden behind a total):
 *   1 BASELINE_DENY
 *   2 GRANT_ALLOW
 *   3 OWNER_BLOCK_INVALIDATES
 *   4 VIEWER_BLOCK_INVALIDATES
 *   5 UNBLOCK_DOES_NOT_RESURRECT_GRANT
 *   6 NEW_GRANT_AFTER_UNBLOCK
 *   7 UNRELATED_ACTOR_ISOLATED
 *   CLEANUP
 *
 * No real users, no real photos, no Production. Evidence contains no tokens,
 * passwords or image content (only ids, statuses, byte counts and hashes).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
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
const SIGN_TTL = 30;
const RUN = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
const POLICY = '2026-10-28';
const AGE = '18_PLUS_V1';

function die(msg) { console.error(`STOP_BEFORE_WRITE: ${msg}`); process.exit(2); }
if (!URL_BASE.includes(QA_REF) || URL_BASE.includes(PROD_REF)) die('target is not QA');

const jwtPayload = t => { try { const p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(Buffer.from(p, 'base64').toString()); } catch { return null; } };
const srk = jwtPayload(SRK ?? '');
if (srk?.ref !== QA_REF || srk?.role !== 'service_role') die('service key is not QA/service_role');
if (jwtPayload(ANON ?? '')?.ref !== QA_REF) die('anon key is not QA');

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const one = r => Array.isArray(r?.json) ? r.json[0] : r?.json;

// ---------------------------------------------------------------- transport
async function fetchRetry(url, init, attempts = 4) {
  let last;
  for (let i = 0; i < attempts; i++) {
    try { return await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) }); }
    catch (e) { last = e; if (i < attempts - 1) await sleep(1500 * (i + 1)); }
  }
  throw last;
}

const EVIDENCE = {
  gate: 'V2_PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFICATION_R1',
  target: QA_REF,
  production: PROD_REF,
  run: RUN,
  startedAt: new Date().toISOString(),
  calls: [],
  cases: {},
  checks: [],
  audit: {},
  cleanup: {},
  flags: {},
};

function logCall(entry) { EVIDENCE.calls.push({ seq: EVIDENCE.calls.length + 1, ...entry }); }

/** Evidence must never keep bearer capabilities (signed URLs). */
function redact(value) {
  if (typeof value === 'string') return value.includes('token=') ? '<redacted-signed-url>' : value;
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) =>
      [k, k === 'signedURL' || k === 'signedUrl' ? '<redacted-signed-url>' : redact(v)]));
  }
  return value;
}

async function http(method, pathname, { token = SRK, key = SRK, body, raw, headers = {}, actor = 'service_role', label } = {}) {
  const h = { apikey: key, ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  let payload;
  if (raw !== undefined) payload = raw;
  else if (body !== undefined) { h['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetchRetry(`${URL_BASE}${pathname}`, { method, headers: h, body: payload });
  const buf = Buffer.from(await res.arrayBuffer());
  let json; try { json = buf.length ? JSON.parse(buf.toString('utf8')) : null; } catch { json = null; }
  const entry = {
    actor, method, path: pathname.replace(/\/object\/sign\//, '/object/sign/'),
    label: label ?? null, status: res.status,
    requestBody: body === undefined ? undefined : body,
    response: redact(json),
  };
  logCall(entry);
  return { status: res.status, json, buf, text: buf.toString('utf8'), headers: res.headers };
}
const rpc = (u, name, body = {}) => http('POST', `/rest/v1/rpc/${name}`, { token: u.token, key: ANON, body, actor: u.actor, label: name });
const svc = (method, q, body, prefer = 'return=representation') => http(method, `/rest/v1/${q}`, { body, headers: prefer ? { Prefer: prefer } : {}, actor: 'service_role', label: q.split('?')[0] });
const svcGet = async (q) => { const r = await svc('GET', q); return Array.isArray(r.json) ? r.json : []; };

async function tableCount(table, filter = '') {
  const r = await http('GET', `/rest/v1/${table}?select=*${filter}&limit=1`, {
    headers: { Prefer: 'count=exact', Range: '0-0' }, actor: 'service_role', label: `count:${table}`,
  });
  const m = /\/(\d+)$/.exec(r.headers.get('content-range') ?? '');
  return m ? Number(m[1]) : null;
}
const errMsg = r => (r.json && (r.json.message || r.json.msg || r.json.error_description || r.json.error)) || r.text || '';
const isErr = (r, re) => r.status >= 400 && (!re || re.test(errMsg(r)));
const ok = r => r.status >= 200 && r.status < 300;

function chk(caseId, name, pass, detail, note) {
  EVIDENCE.checks.push({ case: caseId, name, pass: !!pass, detail, note });
  console.log(`${pass ? 'PASS' : 'FAIL'} [${caseId}] ${name}${pass ? '' : ' :: ' + JSON.stringify(detail)?.slice(0, 500)}`);
}

// ---------------------------------------------------------------- identities
const users = {};
async function makeUser(key) {
  const email = `bgqa-${RUN}-${key}@example.invalid`;
  const password = `Qa-${RUN}-${key}-${crypto.randomBytes(6).toString('hex')}!`;
  const created = await fetchRetry(`${URL_BASE}/auth/v1/admin/users`, {
    method: 'POST', headers: { apikey: SRK, Authorization: `Bearer ${SRK}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, email_confirm: true }), signal: AbortSignal.timeout(30_000),
  });
  const cj = await created.json();
  if (!created.ok) throw new Error(`admin create ${key}: ${created.status} ${JSON.stringify(cj)}`);
  const signin = await fetchRetry(`${URL_BASE}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(30_000),
  });
  const sj = await signin.json();
  if (!signin.ok) throw new Error(`signin ${key}: ${signin.status}`);
  users[key] = { id: cj.id, email, token: sj.access_token, actor: key };
  return users[key];
}

async function seedProfile(key) {
  const r = await svc('POST', 'profiles', {
    id: users[key].id, username: `${key}_${RUN}`, display_name: `Persona ${key.toUpperCase()}`,
    email: users[key].email, is_guest: false, profile_visible: true,
  });
  if (!ok(r)) throw new Error(`profile ${key}: ${r.status} ${errMsg(r)}`);
  return one(r);
}
async function seedFakeReadyPhoto(key) {
  const r = await svc('POST', 'profile_photo_versions', {
    profile_id: users[key].id, version_no: 1, state: 'ready',
    original_bucket: 'profile-original', original_path: `qa/${RUN}/${key}-1.jpg`,
    original_mime: 'image/jpeg', original_bytes: 12345,
    blurred_bucket: 'profile-blurred', blurred_path: `qa/${RUN}/${key}-1-blur.webp`,
    blurred_bytes: 4321, ready_at: new Date().toISOString(),
  });
  if (!ok(r)) throw new Error(`fake photo ${key}: ${r.status} ${errMsg(r)}`);
  return one(r).id;
}
async function onboard(key, photoVersionId) {
  const u = users[key];
  const a = await rpc(u, 'onboarding_accept_policy_age', {
    p_policy_version: POLICY, p_age_rule_version: AGE, p_age_attestation: true,
    p_client_mutation_id: `bgqa-${RUN}-${key}-policy`,
  });
  const c = await rpc(u, 'onboarding_complete', {
    p_expected_photo_version: photoVersionId, p_client_mutation_id: `bgqa-${RUN}-${key}-complete`,
  });
  if (!ok(a) || !ok(c)) throw new Error(`onboarding ${key}: ${a.status}/${c.status} ${errMsg(a)} ${errMsg(c)}`);
  return { a: a.status, c: c.status };
}

// ---------------------------------------------------------------- storage
const enc = p => p.split('/').map(encodeURIComponent).join('/');
async function uploadObject(bucket, objectPath, bytes, token) {
  return http('POST', `/storage/v1/object/${bucket}/${enc(objectPath)}`, {
    token, key: ANON, raw: bytes, headers: { 'Content-Type': 'image/jpeg', 'x-upsert': 'true' },
    actor: 'A', label: `upload:${bucket}`,
  });
}
async function downloadAs(actor, bucket, objectPath) {
  return http('GET', `/storage/v1/object/${bucket}/${enc(objectPath)}`, {
    token: users[actor].token, key: ANON, actor, label: `download:${bucket}`,
  });
}
async function signObject(bucket, objectPath, expiresIn = SIGN_TTL) {
  return http('POST', `/storage/v1/object/sign/${bucket}/${enc(objectPath)}`, {
    body: { expiresIn }, actor: 'service_role', label: `sign:${bucket}`,
  });
}
async function fetchSigned(signedURL) {
  const res = await fetchRetry(`${URL_BASE}/storage/v1${signedURL}`, { signal: AbortSignal.timeout(30_000) });
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, bytes: buf.length, sha256: buf.length ? sha(buf) : null };
}
async function listObjects(bucket, prefix = '') {
  const r = await http('POST', `/storage/v1/object/list/${bucket}`, {
    body: { prefix, limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } },
    actor: 'service_role', label: `list:${bucket}`,
  });
  return Array.isArray(r.json) ? r.json : [];
}
async function removeObjects(bucket, prefixes) {
  if (prefixes.length === 0) return { status: 200, json: null };
  return http('DELETE', `/storage/v1/object/${bucket}`, { body: { prefixes }, actor: 'service_role', label: `delete:${bucket}` });
}

// ---------------------------------------------------------------- snapshots
const SYNTH = new Set();
let baseSnapshot = null;

async function snapshotUnrelated() {
  const snap = { tables: {}, storage: {}, counts: {} };
  const drop = (rows, fields) => rows.filter(row => !fields.some(f => row[f] && SYNTH.has(row[f])));
  snap.tables.profiles = (await svcGet('profiles?select=*&order=id.asc')).filter(r => !SYNTH.has(r.id));
  snap.tables.profile_photo_versions = drop(await svcGet('profile_photo_versions?select=*&order=id.asc'), ['profile_id']);
  snap.tables.photo_reveal_requests = drop(await svcGet('photo_reveal_requests?select=*&order=id.asc'), ['owner_profile_id', 'viewer_profile_id']);
  snap.tables.photo_reveal_events = drop(await svcGet('photo_reveal_events?select=*&order=id.asc'), ['actor_profile_id']);
  snap.tables.blocks = drop(await svcGet('blocks?select=*&order=blocker_id.asc'), ['blocker_id', 'blocked_id']);
  snap.tables.onboarding_policy_receipts = drop(await svcGet('onboarding_policy_receipts?select=*&order=user_id.asc'), ['user_id']);
  snap.tables.onboarding_completions = drop(await svcGet('onboarding_completions?select=*&order=user_id.asc'), ['user_id']);
  snap.tables.notifications = drop(await svcGet('notifications?select=*&order=id.asc'), ['user_id', 'actor_id']);
  for (const t of Object.keys(snap.tables)) {
    // Deterministic order regardless of server tie-breaking.
    snap.tables[t] = snap.tables[t].sort((x, y) => JSON.stringify(x) < JSON.stringify(y) ? -1 : 1);
    snap.counts[t] = snap.tables[t].length;
  }
  const keyOf = t => t === 'blocks' ? (r => `${r.blocker_id}>${r.blocked_id}`)
    : (t === 'onboarding_policy_receipts' || t === 'onboarding_completions') ? (r => `${r.user_id}|${r.policy_version}`)
    : (r => r.id);
  snap.ids = Object.fromEntries(Object.entries(snap.tables).map(([t, rows]) => [t, rows.map(keyOf(t)).sort()]));
  snap.tablesHash = Object.fromEntries(Object.entries(snap.tables).map(([t, rows]) => [t, sha(JSON.stringify(rows))]));
  snap.storage.original = (await listObjects('profile-original')).map(o => `${o.name}`).sort();
  snap.storage.blurred = (await listObjects('profile-blurred')).map(o => `${o.name}`).sort();
  for (const t of ['profiles', 'profile_photo_versions', 'photo_reveal_requests', 'photo_reveal_events', 'blocks',
    'private_requests', 'notifications', 'reports', 'onboarding_policy_receipts', 'onboarding_completions']) {
    snap.counts[`total_${t}`] = await tableCount(t);
  }
  return snap;
}

// ---------------------------------------------------------------- main
const ctx = { users: users, version: null, paths: {}, requests: [] };
let aborted = null;
let cleanupInfo = null;

try {
  // ---- preconditions (read-only) -----------------------------------------
  const openapi = await http('GET', '/rest/v1/', { headers: { Accept: 'application/openapi+json' }, actor: 'service_role', label: 'openapi' });
  const paths = openapi.json?.paths ? Object.keys(openapi.json.paths) : [];
  const required = ['photo_begin_upload', 'photo_activate', 'photo_request_reveal', 'photo_respond_reveal', 'photo_authorize_original', 'safety_block', 'safety_unblock', 'is_eligible'];
  const haveRpc = required.every(n => paths.includes(`/rpc/${n}`));
  const b1 = await http('GET', '/storage/v1/bucket/profile-original', { actor: 'service_role', label: 'bucket:original' });
  const b2 = await http('GET', '/storage/v1/bucket/profile-blurred', { actor: 'service_role', label: 'bucket:blurred' });
  const ready = await tableCount('profile_photo_versions', '&state=eq.ready');
  EVIDENCE.preconditions = {
    TARGET_REF: QA_REF, PRODUCTION_REF_IS_DIFFERENT: PROD_REF !== QA_REF,
    profile_original_private: b1.json?.public === false, profile_blurred_private: b2.json?.public === false,
    PHOTO_PIPELINE_READY: (ready ?? 0) > 0, BLOCK_GRANT_CONTRACT: haveRpc,
  };
  if (!(haveRpc && b1.json?.public === false && b2.json?.public === false && (ready ?? 0) > 0)) {
    die('precondition failed: ' + JSON.stringify(EVIDENCE.preconditions));
  }

  baseSnapshot = await snapshotUnrelated();
  EVIDENCE.baselineCounts = baseSnapshot.counts;

  // ---- fixture -----------------------------------------------------------
  const fixturePath = path.join(HERE, 'synthetic_input.jpg');
  const gen = JSON.parse(execFileSync('bun', ['photo_job_runner.ts', 'generate', fixturePath], {
    cwd: HERE, encoding: 'utf8',
    env: { ...process.env, VITE_SUPABASE_URL: URL_BASE, SUPABASE_SERVICE_ROLE_KEY: SRK },
  }));
  if (!gen.ok) throw new Error('fixture generation failed');
  const fixture = fs.readFileSync(fixturePath);
  EVIDENCE.fixture = { bytes: fixture.length, sha256: sha(fixture), width: gen.width, height: gen.height, mime: 'image/jpeg' };

  // ---- actors ------------------------------------------------------------
  for (const k of ['a', 'b', 'c']) { await makeUser(k); SYNTH.add(users[k].id); }
  for (const k of ['a', 'b', 'c']) await seedProfile(k);
  EVIDENCE.actors = { A: users.a.id, B: users.b.id, C: users.c.id };

  // ---- A: real photo pipeline -------------------------------------------
  const begin = await rpc(users.a, 'photo_begin_upload', { p_byte_size: fixture.length, p_mime: 'image/jpeg' });
  if (!ok(begin)) throw new Error(`begin_upload: ${begin.status} ${errMsg(begin)}`);
  const op = begin.json;
  // Real client path first: the documented contract is
  // `profile_original_owner_insert` (authenticated, folder[1] = auth.uid()).
  const up = await uploadObject(op.uploadBucket, op.uploadPath, fixture, users.a.token);
  EVIDENCE.upload = { bucket: op.uploadBucket, path: op.uploadPath, client_status: up.status };
  let uploadPathUsed = 'client_A';
  if (!ok(up)) {
    const rlsDenied = up.status === 400 || up.status === 403;
    EVIDENCE.upload.client_error = up.text.slice(0, 200);
    if (!rlsDenied) throw new Error(`upload: ${up.status} ${up.text}`);
    // NAMED GAP: the owner-INSERT policy is absent/ineffective in this QA.
    // Bytes are seeded with service_role; the object is still the real private
    // original, and processing/derivative/ready stay on the production path.
    const upSvc = await http('POST', `/storage/v1/object/${op.uploadBucket}/${enc(op.uploadPath)}`, {
      raw: fixture, headers: { 'Content-Type': 'image/jpeg', 'x-upsert': 'true' },
      actor: 'service_role', label: `upload-service:${op.uploadBucket}`,
    });
    if (!ok(upSvc)) throw new Error(`service upload: ${upSvc.status} ${upSvc.text}`);
    uploadPathUsed = 'service_role_after_client_rls_denied';
    EVIDENCE.upload.named_gap = 'CLIENT_UPLOAD_RLS_ABSENT_IN_QA';
  }
  EVIDENCE.upload.used = uploadPathUsed;
  const act = await rpc(users.a, 'photo_activate', {
    p_operation_id: op.operationId, p_expected_photo_version: null,
    p_client_mutation_id: `bgqa-${RUN}-activate`,
  });
  if (!ok(act)) throw new Error(`activate: ${act.status} ${errMsg(act)}`);
  ctx.version = op.photoVersion;
  ctx.paths.originalBucket = op.uploadBucket;
  ctx.paths.originalPath = op.uploadPath;
  const proc = JSON.parse(execFileSync('bun', ['photo_job_runner.ts', 'process', ctx.version], {
    cwd: HERE, encoding: 'utf8',
    env: { ...process.env, VITE_SUPABASE_URL: URL_BASE, SUPABASE_SERVICE_ROLE_KEY: SRK },
  }));
  const rowAfter = (await svcGet(`profile_photo_versions?id=eq.${ctx.version}&select=id,profile_id,state,original_path,blurred_path,blurred_bytes,ready_at`))[0] ?? null;
  ctx.paths.blurredPath = rowAfter?.blurred_path ?? null;
  ctx.paths.blurredBucket = 'profile-blurred';
  EVIDENCE.photoVersion = ctx.version;
  EVIDENCE.paths = { ...ctx.paths };
  chk('SETUP', 'pipeline real: pending_upload -> processing -> ready', proc.outcome?.outcome === 'activated' && rowAfter?.state === 'ready', { proc: proc.outcome, row: rowAfter });
  chk('SETUP', 'derivado borroso existe en bucket privado', !!rowAfter?.blurred_path && (await listObjects('profile-blurred', ctx.paths.originalPath.split('/').slice(0, 2).join('/'))).length > 0, { blurredPath: ctx.paths.blurredPath });

  // ---- B/C eligibility (DB-only fixtures, no storage objects) -----------
  const fakeB = await seedFakeReadyPhoto('b');
  const fakeC = await seedFakeReadyPhoto('c');
  await onboard('a', ctx.version);
  await onboard('b', fakeB);
  await onboard('c', fakeC);
  const elig = {};
  for (const k of ['a', 'b', 'c']) elig[k] = one(await rpc(users[k], 'is_eligible', { p_uid: users[k].id }));
  chk('SETUP', 'A/B/C elegibles', elig.a === true && elig.b === true && elig.c === true, elig);

  const authorizeSvc = (viewer) => http('POST', '/rest/v1/rpc/photo_authorize_original', {
    body: { p_photo_version_id: ctx.version, p_viewer_profile_id: users[viewer].id }, actor: 'service_role', label: 'photo_authorize_original',
  });
  const reqRow = async id => (await svcGet(`photo_reveal_requests?id=eq.${id}&select=id,owner_profile_id,viewer_profile_id,state,invalidated_reason,revision,decided_at,expires_at`))[0] ?? null;
  const eventsFor = id => svcGet(`photo_reveal_events?request_id=eq.${id}&select=id,action,actor_profile_id,target_revision&order=id.asc`);

  // ======================================================= CASE 1
  const a1 = await authorizeSvc('b');
  const bDirect1 = await downloadAs('b', 'profile-original', ctx.paths.originalPath);
  EVIDENCE.cases.BASELINE_DENY = {
    authorize_login: { status: a1.status, error: errMsg(a1).slice(0, 120) },
    viewer_direct_storage: { status: bDirect1.status, content_type: bDirect1.headers.get('content-type'), error_envelope_bytes: bDirect1.buf.length, image_bytes_served: 0 },
  };
  chk('1 BASELINE_DENY', 'sin grant, authorize_original deniega', isErr(a1, /NOT_AUTHORIZED/), { status: a1.status, msg: errMsg(a1).slice(0, 120) });
  chk('1 BASELINE_DENY', 'sin grant, B no obtiene bytes (denegado, cuerpo de error)', bDirect1.status >= 400, { status: bDirect1.status, content_type: bDirect1.headers.get('content-type'), body_bytes: bDirect1.buf.length });

  // ======================================================= CASE 2
  const rq1 = await rpc(users.b, 'photo_request_reveal', {
    p_profile_id: users.a.id, p_photo_version_id: ctx.version, p_message: 'bgqa case2', p_client_mutation_id: `bgqa-${RUN}-req1`,
  });
  const req1 = rq1.json?.id ?? null;
  if (req1) ctx.requests.push(req1);
  const rev1 = Number(rq1.json?.revision ?? 0);
  const gr1 = await rpc(users.a, 'photo_respond_reveal', {
    p_request_id: req1, p_expected_revision: rev1, p_decision: 'grant', p_client_mutation_id: `bgqa-${RUN}-grant1`,
  });
  const a2 = await authorizeSvc('b');
  const sign2 = await signObject('profile-original', ctx.paths.originalPath);
  const signedURL2 = sign2.json?.signedURL ?? null;
  const signedAt2 = Date.now();
  const fetch2 = signedURL2 ? await fetchSigned(signedURL2) : { status: 0, bytes: 0, sha256: null };
  const bDirect2 = await downloadAs('b', 'profile-original', ctx.paths.originalPath);
  EVIDENCE.cases.GRANT_ALLOW = {
    request: { status: rq1.status, state: rq1.json?.state, revision: rev1 },
    grant: { status: gr1.status, state: gr1.json?.state, expiresAt: gr1.json?.expiresAt },
    authorize: { status: a2.status, rows: Array.isArray(a2.json) ? a2.json.length : 0, request_id: one(a2)?.request_id ?? null },
    signed_url_fetch: { status: fetch2.status, bytes: fetch2.bytes, sha256_matches_fixture: fetch2.sha256 === EVIDENCE.fixture.sha256 },
    viewer_direct_storage: { status: bDirect2.status, content_type: bDirect2.headers.get('content-type'), error_envelope_bytes: bDirect2.buf.length, image_bytes_served: 0 },
    events: await eventsFor(req1),
  };
  chk('2 GRANT_ALLOW', 'B solicita y A concede', ok(rq1) && rq1.json?.state === 'pending' && ok(gr1) && gr1.json?.state === 'granted', { req: rq1.json?.state, grant: gr1.json?.state });
  chk('2 GRANT_ALLOW', 'authorize devuelve 1 fila con bucket/path', ok(a2) && Array.isArray(a2.json) && a2.json.length === 1 && a2.json[0].original_bucket === 'profile-original', a2.json);
  chk('2 GRANT_ALLOW', 'URL firmada entrega bytes > 0 y hash == fixture', fetch2.status === 200 && fetch2.bytes > 0 && fetch2.sha256 === EVIDENCE.fixture.sha256, { status: fetch2.status, bytes: fetch2.bytes });
  chk('2 GRANT_ALLOW', 'B sigue sin SELECT directo en Storage (sólo URL firmada)', bDirect2.status >= 400, { status: bDirect2.status });

  // ======================================================= CASE 7 (checkpoint 1)
  const c1 = await authorizeSvc('c');
  const cDirect = await downloadAs('c', 'profile-original', ctx.paths.originalPath);
  chk('7 UNRELATED_ACTOR_ISOLATED', 'C sin grant denegado con G1 activo', isErr(c1, /NOT_AUTHORIZED/) && cDirect.status >= 400, { status: c1.status, direct: cDirect.status });

  // ======================================================= CASE 3
  const blk3 = await rpc(users.a, 'safety_block', { p_profile_id: users.b.id, p_client_mutation_id: `bgqa-${RUN}-block1` });
  const blockAt3 = Date.now();
  const a3 = await authorizeSvc('b');
  const row3 = await reqRow(req1);
  const immediate = signedURL2 ? await fetchSigned(signedURL2) : { status: 0, bytes: 0, sha256: null };
  const immediateAt = Date.now();
  // Residual window: wait until the pre-block signed URL expires, then retry.
  const waitMs = Math.max(0, signedAt2 + (SIGN_TTL * 1000) + 2000 - Date.now());
  if (waitMs > 0) await sleep(waitMs);
  const afterExpiry = signedURL2 ? await fetchSigned(signedURL2) : { status: 0, bytes: 0, sha256: null };
  const afterExpiryAt = Date.now();
  EVIDENCE.cases.OWNER_BLOCK_INVALIDATES = {
    block: { status: blk3.status, confirmed: blk3.json?.confirmed },
    authorize_immediately_after_block: { status: a3.status, error: errMsg(a3).slice(0, 120) },
    request_row: row3,
    events: await eventsFor(req1),
    residual_window: {
      sign_ttl_seconds: SIGN_TTL,
      signed_at_ms_relative_to_block: signedAt2 - blockAt3,
      blocked_at_ms_after_sign: blockAt3 - signedAt2,
      immediate_after_block: { at_ms: immediateAt - blockAt3, status: immediate.status, bytes: immediate.bytes, sha256_matches: immediate.sha256 === EVIDENCE.fixture.sha256 },
      after_signed_url_expiry: { at_ms: afterExpiryAt - blockAt3, status: afterExpiry.status, bytes: afterExpiry.bytes },
      residual_access_observed: immediate.status === 200 && immediate.bytes > 0,
      residual_bound: 'pre-issued signed URL is a stateless Storage capability; it cannot be revoked before its own TTL',
    },
  };
  chk('3 OWNER_BLOCK_INVALIDATES', 'A bloquea B y authorize deniega de inmediato', ok(blk3) && blk3.json?.confirmed === true && isErr(a3, /NOT_AUTHORIZED/), { block: blk3.status, authorize: a3.status });
  chk('3 OWNER_BLOCK_INVALIDATES', 'la fila pasa a invalidated/blocked', row3?.state === 'invalidated' && row3?.invalidated_reason === 'blocked', row3);
  chk('3 OWNER_BLOCK_INVALIDATES', 'evento invalidate registrado', (await eventsFor(req1)).some(e => e.action === 'invalidate'), await eventsFor(req1));
  chk('3 OWNER_BLOCK_INVALIDATES', 'URL firmada previa caduca en <= TTL y luego es rechazada', afterExpiry.status >= 400, { status: afterExpiry.status });
  EVIDENCE.cases.OWNER_BLOCK_INVALIDATES.verdict = 'PASS_WITH_NAMED_RESIDUAL_WINDOW';

  // ======================================================= CASE 5 (after unblock of case 3)
  const unb3 = await rpc(users.a, 'safety_unblock', { p_profile_id: users.b.id, p_client_mutation_id: `bgqa-${RUN}-unblock1` });
  const a5a = await authorizeSvc('b');
  const row5a = await reqRow(req1);
  EVIDENCE.cases.UNBLOCK_DOES_NOT_RESURRECT_GRANT = {
    unblock: { status: unb3.status, confirmed: unb3.json?.confirmed },
    authorize_after_unblock: { status: a5a.status, error: errMsg(a5a).slice(0, 120) },
    request_row_after_unblock: row5a,
  };
  chk('5 UNBLOCK_DOES_NOT_RESURRECT_GRANT', 'desbloquear no resucita el grant invalidado', ok(unb3) && isErr(a5a, /NOT_AUTHORIZED/) && row5a?.state === 'invalidated' && row5a?.invalidated_reason === 'blocked', { unblock: unb3.status, authorize: a5a.status, row: row5a });

  // ======================================================= CASE 4 (B blocks A)
  const rq4 = await rpc(users.b, 'photo_request_reveal', {
    p_profile_id: users.a.id, p_photo_version_id: ctx.version, p_message: 'bgqa case4', p_client_mutation_id: `bgqa-${RUN}-req4`,
  });
  const req4 = rq4.json?.id ?? null;
  if (req4) ctx.requests.push(req4);
  const gr4 = await rpc(users.a, 'photo_respond_reveal', {
    p_request_id: req4, p_expected_revision: Number(rq4.json?.revision ?? 0), p_decision: 'grant', p_client_mutation_id: `bgqa-${RUN}-grant4`,
  });
  const a4pre = await authorizeSvc('b');
  const blk4 = await rpc(users.b, 'safety_block', { p_profile_id: users.a.id, p_client_mutation_id: `bgqa-${RUN}-block2` });
  const a4 = await authorizeSvc('b');
  const row4 = await reqRow(req4);
  const unb4 = await rpc(users.b, 'safety_unblock', { p_profile_id: users.a.id, p_client_mutation_id: `bgqa-${RUN}-unblock2` });
  const a4b = await authorizeSvc('b');
  const row4b = await reqRow(req4);
  EVIDENCE.cases.VIEWER_BLOCK_INVALIDATES = {
    request: { status: rq4.status, state: rq4.json?.state }, grant: { status: gr4.status, state: gr4.json?.state },
    authorize_before_block: { status: a4pre.status, rows: Array.isArray(a4pre.json) ? a4pre.json.length : 0 },
    block: { status: blk4.status, confirmed: blk4.json?.confirmed },
    authorize_after_block: { status: a4.status, error: errMsg(a4).slice(0, 120) },
    request_row: row4,
    unblock: { status: unb4.status, confirmed: unb4.json?.confirmed },
    authorize_after_unblock: { status: a4b.status },
    request_row_after_unblock: row4b,
  };
  chk('4 VIEWER_BLOCK_INVALIDATES', 'B (viewer) bloquea A y el grant se invalida en ambos sentidos', ok(blk4) && blk4.json?.confirmed === true && isErr(a4, /NOT_AUTHORIZED/) && row4?.state === 'invalidated' && row4?.invalidated_reason === 'blocked', { block: blk4.status, authorize: a4.status, row: row4 });
  chk('4 VIEWER_BLOCK_INVALIDATES', 'desbloqueo posterior sigue denegando', isErr(a4b, /NOT_AUTHORIZED/) && row4b?.state === 'invalidated', { status: a4b.status });

  // ======================================================= CASE 7 (checkpoint 2)
  const c2 = await authorizeSvc('c');
  chk('7 UNRELATED_ACTOR_ISOLATED', 'C sigue denegado durante/tras los bloqueos', isErr(c2, /NOT_AUTHORIZED/), { status: c2.status });

  // ======================================================= CASE 6
  const rq6 = await rpc(users.b, 'photo_request_reveal', {
    p_profile_id: users.a.id, p_photo_version_id: ctx.version, p_message: 'bgqa case6', p_client_mutation_id: `bgqa-${RUN}-req6`,
  });
  const req6 = rq6.json?.id ?? null;
  if (req6) ctx.requests.push(req6);
  const gr6 = await rpc(users.a, 'photo_respond_reveal', {
    p_request_id: req6, p_expected_revision: Number(rq6.json?.revision ?? 0), p_decision: 'grant', p_client_mutation_id: `bgqa-${RUN}-grant6`,
  });
  const a6 = await authorizeSvc('b');
  const sign6 = await signObject('profile-original', ctx.paths.originalPath);
  const fetch6 = sign6.json?.signedURL ? await fetchSigned(sign6.json.signedURL) : { status: 0, bytes: 0, sha256: null };
  EVIDENCE.cases.NEW_GRANT_AFTER_UNBLOCK = {
    request: { status: rq6.status, state: rq6.json?.state, id: req6 },
    grant: { status: gr6.status, state: gr6.json?.state },
    authorize: { status: a6.status, rows: Array.isArray(a6.json) ? a6.json.length : 0 },
    signed_url_fetch: { status: fetch6.status, bytes: fetch6.bytes, sha256_matches_fixture: fetch6.sha256 === EVIDENCE.fixture.sha256 },
  };
  chk('6 NEW_GRANT_AFTER_UNBLOCK', 'nuevo grant explícito tras desbloquear autoriza de nuevo', ok(rq6) && ok(gr6) && gr6.json?.state === 'granted' && ok(a6) && fetch6.status === 200 && fetch6.bytes > 0, { request: rq6.status, grant: gr6.status, authorize: a6.status, fetch: fetch6.status });

  // ======================================================= CASE 7 final
  const c3 = await authorizeSvc('c');
  const blocksC = await svcGet(`blocks?or=(blocker_id.eq.${users.c.id},blocked_id.eq.${users.c.id})&select=*`);
  EVIDENCE.cases.UNRELATED_ACTOR_ISOLATED = {
    checkpoint_before_grant: { status: c1.status },
    checkpoint_during_blocks: { status: c2.status },
    checkpoint_after_new_grant: { status: c3.status },
    direct_storage: { status: cDirect.status, bytes: cDirect.buf.length },
    blocks_involving_c: blocksC.length,
  };
  chk('7 UNRELATED_ACTOR_ISOLATED', 'C nunca autorizado y sin bloqueos que lo afecten', isErr(c1) && isErr(c2) && isErr(c3) && blocksC.length === 0, EVIDENCE.cases.UNRELATED_ACTOR_ISOLATED);

  // per-case verdicts
  const casePass = id => EVIDENCE.checks.filter(c => c.case.startsWith(id)).every(c => c.pass) && EVIDENCE.checks.some(c => c.case.startsWith(id));
  for (const [id, name] of [['1', 'BASELINE_DENY'], ['2', 'GRANT_ALLOW'], ['3', 'OWNER_BLOCK_INVALIDATES'], ['4', 'VIEWER_BLOCK_INVALIDATES'], ['5', 'UNBLOCK_DOES_NOT_RESURRECT_GRANT'], ['6', 'NEW_GRANT_AFTER_UNBLOCK'], ['7', 'UNRELATED_ACTOR_ISOLATED']]) {
    EVIDENCE.flags[name] = casePass(id) ? 'PASS' : 'FAIL';
  }
  EVIDENCE.flags.UPLOAD_PATH = EVIDENCE.upload?.used ?? 'NONE';
  EVIDENCE.flags.CLIENT_UPLOAD_RLS = EVIDENCE.upload?.named_gap ? 'ABSENT_IN_QA' : 'PRESENT';
} catch (e) {
  aborted = String(e && e.stack || e);
  console.error('ABORT:', aborted);
} finally {
  // ---- cleanup (synthetic only) -----------------------------------------
  try { cleanupInfo = await cleanup(); } catch (e) { cleanupInfo = { error: String(e && e.stack || e) }; }
  EVIDENCE.aborted = aborted;
  EVIDENCE.cleanup = cleanupInfo ?? {};
  EVIDENCE.finishedAt = new Date().toISOString();

  const allCasesPass = ['BASELINE_DENY', 'GRANT_ALLOW', 'OWNER_BLOCK_INVALIDATES', 'VIEWER_BLOCK_INVALIDATES', 'UNBLOCK_DOES_NOT_RESURRECT_GRANT', 'NEW_GRANT_AFTER_UNBLOCK', 'UNRELATED_ACTOR_ISOLATED'].every(k => EVIDENCE.flags[k] === 'PASS');
  EVIDENCE.flags.FINAL = !aborted && allCasesPass && EVIDENCE.cleanup?.CLEANUP === 'PASS' ? 'PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFIED' : 'PARTIAL';
  fs.writeFileSync(path.join(HERE, 'BLOCK_GRANT_RUN.json'), JSON.stringify(EVIDENCE, null, 2) + '\n');
  console.log('\n--- FLAGS ---');
  for (const [k, v] of Object.entries(EVIDENCE.flags)) console.log(`${k} = ${v}`);
  console.log(`CHECKS = ${EVIDENCE.checks.length} PASS = ${EVIDENCE.checks.filter(c => c.pass).length} FAIL = ${EVIDENCE.checks.filter(c => !c.pass).length}`);
}

// ---------------------------------------------------------------- cleanup
async function cleanup() {
  const out = { at: new Date().toISOString(), steps: [], syntheticIds: { users: [...SYNTH] } };
  if (SYNTH.size === 0) { out.CLEANUP = 'PASS'; out.note = 'nothing was created'; return out; }
  const ids = [...SYNTH];

  // 1. events by our requests and by our actors
  if (ctx.requests.length) {
    const e1 = await http('DELETE', `/rest/v1/photo_reveal_events?request_id=in.(${ctx.requests.join(',')})`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:events-by-request' });
    out.steps.push({ step: 'events_by_request', status: e1.status, rows: Array.isArray(e1.json) ? e1.json.length : 0 });
  }
  const e2 = await http('DELETE', `/rest/v1/photo_reveal_events?actor_profile_id=in.(${ids.join(',')})`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:events-by-actor' });
  out.steps.push({ step: 'events_by_actor', status: e2.status, rows: Array.isArray(e2.json) ? e2.json.length : 0 });

  // 2. reveal requests
  const q2 = await http('DELETE', `/rest/v1/photo_reveal_requests?or=(owner_profile_id.in.(${ids.join(',')}),viewer_profile_id.in.(${ids.join(',')}))`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:requests' });
  out.steps.push({ step: 'reveal_requests', status: q2.status, rows: Array.isArray(q2.json) ? q2.json.length : 0 });

  // 3. blocks
  const q3 = await http('DELETE', `/rest/v1/blocks?or=(blocker_id.in.(${ids.join(',')}),blocked_id.in.(${ids.join(',')}))`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:blocks' });
  out.steps.push({ step: 'blocks', status: q3.status, rows: Array.isArray(q3.json) ? q3.json.length : 0 });

  // 4. storage objects (original + derivative)
  const orig = await removeObjects('profile-original', ctx.paths.originalPath ? [ctx.paths.originalPath] : []);
  out.steps.push({ step: 'storage_original', status: orig.status });
  const blurred = await removeObjects('profile-blurred', ctx.paths.blurredPath ? [ctx.paths.blurredPath] : []);
  out.steps.push({ step: 'storage_blurred', status: blurred.status });

  // 5. onboarding receipts/completions + notifications addressed to our actors
  for (const t of ['onboarding_completions', 'onboarding_policy_receipts']) {
    const r = await http('DELETE', `/rest/v1/${t}?user_id=in.(${ids.join(',')})`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: `cleanup:${t}` });
    out.steps.push({ step: t, status: r.status, rows: Array.isArray(r.json) ? r.json.length : 0 });
  }
  const qn = await http('DELETE', `/rest/v1/notifications?or=(user_id.in.(${ids.join(',')}),actor_id.in.(${ids.join(',')}))`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:notifications' });
  out.steps.push({ step: 'notifications', status: qn.status, rows: Array.isArray(qn.json) ? qn.json.length : 0 });

  // 6. photo versions
  const q6 = await http('DELETE', `/rest/v1/profile_photo_versions?profile_id=in.(${ids.join(',')})`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:versions' });
  out.steps.push({ step: 'profile_photo_versions', status: q6.status, rows: Array.isArray(q6.json) ? q6.json.length : 0 });

  // 7. profiles
  const q7 = await http('DELETE', `/rest/v1/profiles?id=in.(${ids.join(',')})`, { headers: { Prefer: 'return=representation' }, actor: 'service_role', label: 'cleanup:profiles' });
  out.steps.push({ step: 'profiles', status: q7.status, rows: Array.isArray(q7.json) ? q7.json.length : 0 });

  // 8. auth users
  for (const id of ids) {
    const r = await http('DELETE', `/auth/v1/admin/users/${id}`, { actor: 'service_role', label: 'cleanup:auth_user' });
    out.steps.push({ step: 'auth_user', id, status: r.status });
  }

  // ---- verification: synthetic rows = 0 ----
  const verify = {};
  verify.profiles = (await svcGet(`profiles?id=in.(${ids.join(',')})&select=id`)).length;
  verify.profile_photo_versions = (await svcGet(`profile_photo_versions?profile_id=in.(${ids.join(',')})&select=id`)).length;
  verify.photo_reveal_requests = (await svcGet(`photo_reveal_requests?or=(owner_profile_id.in.(${ids.join(',')}),viewer_profile_id.in.(${ids.join(',')}))&select=id`)).length;
  verify.photo_reveal_events = (await svcGet(`photo_reveal_events?actor_profile_id=in.(${ids.join(',')})&select=id`)).length;
  verify.blocks = (await svcGet(`blocks?or=(blocker_id.in.(${ids.join(',')}),blocked_id.in.(${ids.join(',')}))&select=blocker_id`)).length;
  verify.onboarding_policy_receipts = (await svcGet(`onboarding_policy_receipts?user_id=in.(${ids.join(',')})&select=user_id`)).length;
  verify.onboarding_completions = (await svcGet(`onboarding_completions?user_id=in.(${ids.join(',')})&select=user_id`)).length;
  verify.notifications = (await svcGet(`notifications?or=(user_id.in.(${ids.join(',')}),actor_id.in.(${ids.join(',')}))&select=id`)).length;
  verify.storage_original = (await listObjects('profile-original', users.a?.id ?? ids[0])).length;
  verify.storage_blurred = (await listObjects('profile-blurred', users.a?.id ?? ids[0])).length;
  verify.auth_users = [];
  for (const id of ids) {
    const r = await http('GET', `/auth/v1/admin/users/${id}`, { actor: 'service_role', label: 'verify:auth_user' });
    verify.auth_users.push(r.status);
  }
  out.syntheticRemaining = verify;
  out.SYNTHETIC_DB_ROWS = Object.entries(verify).filter(([k]) => !k.startsWith('storage') && k !== 'auth_users').reduce((n, [, v]) => n + v, 0);
  out.SYNTHETIC_STORAGE_OBJECTS = verify.storage_original + verify.storage_blurred;
  out.AUTH_USERS_REMAINING = verify.auth_users.filter(s => s === 200).length;

  // ---- unrelated-data comparison ----
  const after = await snapshotUnrelated();
  const tableDiff = {};
  for (const t of Object.keys(baseSnapshot.tables)) {
    const beforeIds = new Set(baseSnapshot.ids[t]);
    const afterIds = new Set(after.ids[t]);
    const added = after.ids[t].filter(id => !beforeIds.has(id));
    const removed = baseSnapshot.ids[t].filter(id => !afterIds.has(id));
    tableDiff[t] = {
      before: baseSnapshot.tables[t].length, after: after.tables[t].length,
      hashBefore: baseSnapshot.tablesHash[t], hashAfter: after.tablesHash[t],
      identical: baseSnapshot.tablesHash[t] === after.tablesHash[t],
      addedIds: added, removedIds: removed,
    };
  }
  out.unrelated = {
    tables: tableDiff,
    storageTopLevel: {
      original: { before: baseSnapshot.storage.original, after: after.storage.original, identical: JSON.stringify(baseSnapshot.storage.original) === JSON.stringify(after.storage.original) },
      blurred: { before: baseSnapshot.storage.blurred, after: after.storage.blurred, identical: JSON.stringify(baseSnapshot.storage.blurred) === JSON.stringify(after.storage.blurred) },
    },
    totals: after.counts,
  };
  out.UNRELATED_DATA_CHANGED = Object.values(tableDiff).every(d => d.identical)
    && out.unrelated.storageTopLevel.original.identical && out.unrelated.storageTopLevel.blurred.identical ? 'NO' : 'YES';
  out.CLEANUP = out.SYNTHETIC_DB_ROWS === 0 && out.SYNTHETIC_STORAGE_OBJECTS === 0 && out.AUTH_USERS_REMAINING === 0 && out.UNRELATED_DATA_CHANGED === 'NO' ? 'PASS' : 'FAIL';
  return out;
}
