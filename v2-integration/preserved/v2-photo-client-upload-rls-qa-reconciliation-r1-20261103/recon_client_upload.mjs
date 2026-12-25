#!/usr/bin/env node
/**
 * V2_PHOTO_CLIENT_UPLOAD_RLS_QA_RECONCILIATION_R1
 *
 * Reproduce EXACTAMENTE el upload inicial del cliente (photo-ports.ts:
 * POST /storage/v1/object/profile-original/<uid>/<uuid>/original.jpg,
 * SIN x-upsert) y lo compara con la petición que usó el harness anterior
 * (CON x-upsert). También mide los contratos negativos.
 *
 * QA only. Nunca contacta Production. No imprime tokens.
 * Todo actor/objeto creado se elimina por ID/path al final.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(HERE, '../../../.env.qa-temp.local');
const QA_REF = 'lbabocnkvdxjuddbaarn';
const PROD_REF = 'uvggszuvxdrdbaaedqyr';
const BUCKETS = ['profile-original', 'profile-blurred'];

const env = Object.fromEntries(
  fs.readFileSync(ENV_PATH, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }),
);
const BASE = env.VITE_SUPABASE_URL.replace(/\/+$/, '');
const ANON = env.VITE_SUPABASE_ANON_KEY;
const SR = env.SUPABASE_SERVICE_ROLE_KEY;

if (!BASE.includes(QA_REF)) throw new Error(`URL no es QA: ${BASE}`);
if (BASE.includes(PROD_REF)) throw new Error('PRODUCTION URL — ABORT');

const RUN = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
const PASSWORD = crypto.randomUUID() + 'Aa1!';
const FIXTURE = fs.readFileSync(path.join(HERE, 'synthetic_input.jpg'));

const RUNLOG = [];
const checks = [];
const SYNTH = new Set();
const fixture = { users: [], profiles: [], versions: [], objects: [] };
let baseline = null;

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
function jwtClaim(token) {
  try {
    const part = token.split('.')[1];
    const payload = JSON.parse(Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    return { role: payload.role, ref: payload.ref ?? null };
  } catch { return { role: null, ref: null }; }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function req(route, { method = 'GET', token, key = SR, body, raw, headers = {}, label = '' } = {}) {
  const url = route.startsWith('http') ? route : `${BASE}${route}`;
  const h = { ...headers };
  if (key) h.apikey = key;
  if (token) h.authorization = `Bearer ${token}`;
  // El service_role necesita bearer explícito en Storage y Auth admin.
  else if (key === SR) h.authorization = `Bearer ${SR}`;
  let payload;
  if (raw !== undefined) payload = raw;
  else if (body !== undefined) { h['content-type'] = 'application/json'; payload = JSON.stringify(body); }
  let res;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await fetch(url, { method, headers: h, body: payload, signal: AbortSignal.timeout(60_000) });
      break;
    } catch (e) {
      if (attempt >= 4) throw e;
      await sleep(1200 * (attempt + 1));
    }
  }
  const buf = Buffer.from(await res.arrayBuffer());
  let json = null;
  const text = buf.toString('utf8');
  try { json = JSON.parse(text); } catch { /* binario */ }
  if (!label.startsWith('auth:')) {
    RUNLOG.push({
      label, method, route: route.replace(BASE, ''), status: res.status,
      request_headers: Object.keys(h).filter((k) => k !== 'apikey' && k !== 'authorization'),
      response_size: buf.length,
      body: json ?? (text.length <= 300 ? text : `<${buf.length} bytes>`),
    });
  }
  return { status: res.status, json, text, buf, headers: res.headers };
}

async function tableCount(table, filter = '') {
  const r = await req(`/rest/v1/${table}?select=*${filter}&limit=1`, {
    headers: { Prefer: 'count=exact', Range: '0-0' }, label: `count:${table}`,
  });
  const range = r.headers.get('content-range') ?? '';
  const total = range.includes('/') ? Number(range.split('/')[1]) : NaN;
  if (Number.isFinite(total)) return total;
  return Array.isArray(r.json) ? r.json.length : -1;
}

async function allRows(table, query = 'select=*') {
  const r = await req(`/rest/v1/${table}?${query}`, { label: `rows:${table}` });
  return Array.isArray(r.json) ? r.json : [];
}

async function snapshotUnrelated() {
  const out = {};
  for (const t of ['profiles', 'profile_photo_versions', 'photo_reveal_requests', 'photo_reveal_events', 'blocks']) {
    const rows = (await allRows(t, 'select=*&order=id.asc'))
      .filter((row) => !SYNTH.has(row.id) && !SYNTH.has(row.profile_id) && !SYNTH.has(row.owner_profile_id) && !SYNTH.has(row.actor_profile_id) && !SYNTH.has(row.viewer_profile_id) && !SYNTH.has(row.blocker_id) && !SYNTH.has(row.blocked_id))
      .map((row) => JSON.stringify(row))
      .sort();
    out[t] = { count: rows.length, sha256: sha(Buffer.from(rows.join('\n'))) };
  }
  return out;
}

async function storageList(bucket, prefix) {
  const r = await req(`/storage/v1/object/list/${bucket}`, {
    method: 'POST', body: { prefix, limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } },
    label: `list:${bucket}`,
  });
  return Array.isArray(r.json) ? r.json.map((o) => o.name) : [];
}

async function createActor(role) {
  const email = `qa-rlsrecon-${RUN}-${role}@example.invalid`;
  const created = await req('/auth/v1/admin/users', {
    method: 'POST', body: { email, password: PASSWORD, email_confirm: true, user_metadata: { qa_fixture: `rls-recon-${RUN}` } },
    label: 'auth:create',
  });
  if (created.status !== 200 || typeof created.json?.id !== 'string') throw new Error(`create ${role}: ${created.status}`);
  const id = created.json.id;
  SYNTH.add(id); fixture.users.push(id);

  const profile = await req('/rest/v1/profiles', {
    method: 'POST', headers: { Prefer: 'return=representation' },
    body: { id, email, username: `qa${role}${RUN.slice(-8)}`, display_name: `QA RLS ${role} ${RUN.slice(-4)}`, is_guest: false, profile_visible: true },
    label: 'profile:create',
  });
  if (profile.status < 200 || profile.status >= 300) throw new Error(`profile ${role}: ${profile.status} ${profile.text.slice(0, 200)}`);
  fixture.profiles.push(id);

  const signin = await req('/auth/v1/token?grant_type=password', {
    method: 'POST', key: ANON, body: { email, password: PASSWORD }, label: 'auth:signin',
  });
  if (signin.status !== 200 || typeof signin.json?.access_token !== 'string') throw new Error(`signin ${role}: ${signin.status}`);
  return { id, email, token: signin.json.access_token };
}

function upload(token, bucket, objectPath, { upsert = false } = {}) {
  return req(`/storage/v1/object/${bucket}/${objectPath.split('/').map(encodeURIComponent).join('/')}`, {
    method: 'POST', key: ANON, token, raw: FIXTURE,
    headers: {
      'content-type': 'image/jpeg',
      'cache-control': 'max-age=0',
      ...(upsert ? { 'x-upsert': 'true' } : {}),
    },
    label: `upload:${bucket}:${upsert ? 'upsert' : 'client'}`,
  });
}

function check(id, ok, detail) {
  checks.push({ id, ok: Boolean(ok), detail });
  console.error(`${ok ? 'PASS' : 'FAIL'} ${id} :: ${detail}`);
}

(async () => {
  const result = { gate: 'V2_PHOTO_CLIENT_UPLOAD_RLS_QA_RECONCILIATION_R1', run: RUN, startedAt: new Date().toISOString() };
  let primaryError = null;

  // Preflight + baseline
  const buckets = {};
  for (const b of BUCKETS) {
    const r = await req(`/storage/v1/bucket/${b}`, { label: `bucket:${b}` });
    buckets[b] = { status: r.status, public: r.json?.public ?? null, file_size_limit: r.json?.file_size_limit ?? null, allowed_mime_types: r.json?.allowed_mime_types ?? null };
  }
  const baselineCounts = {
    profiles: await tableCount('profiles'),
    versions: await tableCount('profile_photo_versions'),
    requests: await tableCount('photo_reveal_requests'),
    events: await tableCount('photo_reveal_events'),
    blocks: await tableCount('blocks'),
  };
  baseline = await snapshotUnrelated();
  result.preflight = { qaRef: QA_REF, baseIsQA: true, buckets, baselineCounts };

  check('QA_TARGET', BASE.includes(QA_REF) && !BASE.includes(PROD_REF), BASE);
  check('BUCKET_PRIVATE_ORIGINAL', buckets['profile-original'].public === false, JSON.stringify(buckets['profile-original']));
  check('BUCKET_PRIVATE_BLURRED', buckets['profile-blurred'].public === false, JSON.stringify(buckets['profile-blurred']));

  // Test de canal: ¿expone PostgREST storage.objects / pg_policies?
  const channel = {};
  for (const [name, route] of [['storage_objects', '/rest/v1/objects?select=name&limit=1'], ['pg_policies', '/rest/v1/pg_policies?select=policyname&limit=1']]) {
    const r = await req(route, { label: `channel:${name}` });
    channel[name] = { status: r.status, body: r.json ?? r.text.slice(0, 160) };
  }
  result.policyChannel = channel;
  check('POLICY_TEXT_CHANNEL_ABSENT', Object.values(channel).every((c) => c.status >= 400), JSON.stringify(channel));

  try {
    const A = await createActor('a');
    const B = await createActor('b');
    result.actors = {
      A: { uid: A.id, jwt: jwtClaim(A.token) },
      B: { uid: B.id, jwt: jwtClaim(B.token) },
    };

    const begin = await req('/rest/v1/rpc/photo_begin_upload', {
      method: 'POST', token: A.token, key: ANON, body: { p_byte_size: FIXTURE.length, p_mime: 'image/jpeg' }, label: 'rpc:begin',
    });
    if (begin.status !== 200) throw new Error(`photo_begin_upload: ${begin.status} ${begin.text.slice(0, 300)}`);
    const op = begin.json;
    fixture.versions.push(op.operationId);
    result.begin = { status: begin.status, method: op.method, operationId: op.operationId, photoVersion: op.photoVersion, uploadBucket: op.uploadBucket, uploadPath: op.uploadPath, state: op.state };
    const pathShape = op.uploadPath.split('/').map((seg, i) => (i === 0 ? '<uid>' : i === 1 ? '<uuid>' : seg)).join('/');
    result.begin.pathShape = pathShape;
    check('BEGIN_UPLOAD_OK', begin.status === 200 && op.uploadBucket === 'profile-original', `${op.uploadBucket} ${pathShape}`);
    check('PATH_OWNER_IS_ACTOR', op.uploadPath.split('/')[0] === A.id, `segment[0] === A.uid`);
    check('PATH_SEGMENTS_3', op.uploadPath.split('/').length === 3, op.uploadPath);

    // R1 — petición EXACTA del harness anterior (con x-upsert) sobre ruta vacía.
    const r1 = await upload(A.token, op.uploadBucket, op.uploadPath, { upsert: true });
    result.r1_prior_harness_upsert = { status: r1.status, body: r1.json ?? r1.text.slice(0, 300) };
    check('R1_UPSERT_ON_EMPTY_PATH_DENIED', r1.status >= 400, `HTTP ${r1.status} ${JSON.stringify(r1.json)?.slice(0, 180)}`);

    // R2 — petición EXACTA del cliente real (sin x-upsert).
    const r2 = await upload(A.token, op.uploadBucket, op.uploadPath, { upsert: false });
    result.r2_real_client = { status: r2.status, body: r2.json ?? r2.text.slice(0, 300) };
    check('R2_REAL_CLIENT_ALLOWED', r2.status >= 200 && r2.status < 300, `HTTP ${r2.status} ${JSON.stringify(r2.json)?.slice(0, 180)}`);
    if (r2.status >= 200 && r2.status < 300) fixture.objects.push({ bucket: op.uploadBucket, path: op.uploadPath });

    // R3 — reintento idéntico sin upsert: duplicado, no sobrescritura.
    const r3 = await upload(A.token, op.uploadBucket, op.uploadPath, { upsert: false });
    const dup = r3.status === 409 || (r3.status === 400 && JSON.stringify(r3.json).toLowerCase().includes('duplicate'));
    result.r3_retry_no_upsert = { status: r3.status, body: r3.json ?? r3.text.slice(0, 300), duplicate: dup };
    check('R3_RETRY_IS_DUPLICATE_NOT_OVERWRITE', dup, `HTTP ${r3.status} ${JSON.stringify(r3.json)?.slice(0, 180)}`);

    // R4 — upsert sobre objeto existente: UPDATE no concedido.
    const r4 = await upload(A.token, op.uploadBucket, op.uploadPath, { upsert: true });
    result.r4_upsert_existing = { status: r4.status, body: r4.json ?? r4.text.slice(0, 300) };
    check('R4_UPSERT_OVERWRITE_DENIED', r4.status >= 400, `HTTP ${r4.status} ${JSON.stringify(r4.json)?.slice(0, 180)}`);

    // R5 — B hacia una ruta NUEVA de A (sin upsert).
    const foreignPath = `${A.id}/${crypto.randomUUID()}/original.jpg`;
    const r5 = await upload(B.token, 'profile-original', foreignPath, { upsert: false });
    result.r5_foreign_user_into_owner_path = { status: r5.status, body: r5.json ?? r5.text.slice(0, 300) };
    check('R5_FOREIGN_USER_UPLOAD_DENIED', r5.status >= 400, `HTTP ${r5.status}`);

    // R6 — B sobrescribiendo el objeto EXISTENTE de A (sin upsert).
    const r6 = await upload(B.token, 'profile-original', op.uploadPath, { upsert: false });
    result.r6_foreign_overwrite = { status: r6.status, body: r6.json ?? r6.text.slice(0, 300) };
    check('R6_FOREIGN_OVERWRITE_DENIED', r6.status >= 400, `HTTP ${r6.status}`);

    // R7 — anon a una ruta nueva de A.
    const anonPath = `${A.id}/${crypto.randomUUID()}/original.jpg`;
    // Storage exige header Authorization; el cliente anónimo usa la anon key
    // como bearer (JWT role=anon), igual que supabase-js.
    const r7 = await req(`/storage/v1/object/profile-original/${anonPath.split('/').map(encodeURIComponent).join('/')}`, {
      method: 'POST', key: ANON, token: ANON, raw: FIXTURE, headers: { 'content-type': 'image/jpeg' }, label: 'upload:profile-original:anon',
    });
    result.r7_anon_upload = { status: r7.status, body: r7.json ?? r7.text.slice(0, 300) };
    check('R7_ANON_UPLOAD_DENIED', r7.status >= 400, `HTTP ${r7.status}`);

    // R8 — bucket arbitrario (profile-blurred) con token de A.
    const blurPath = `${A.id}/${crypto.randomUUID()}/blurred.webp`;
    const r8 = await req(`/storage/v1/object/profile-blurred/${blurPath.split('/').map(encodeURIComponent).join('/')}`, {
      method: 'POST', key: ANON, token: A.token, raw: FIXTURE, headers: { 'content-type': 'image/jpeg' }, label: 'upload:profile-blurred:client',
    });
    result.r8_arbitrary_bucket = { status: r8.status, body: r8.json ?? r8.text.slice(0, 300) };
    check('R8_ARBITRARY_BUCKET_DENIED', r8.status >= 400, `HTTP ${r8.status}`);

    // Lectura directa del propio objeto sigue denegada (bucket privado, sin SELECT).
    const r9 = await req(`/storage/v1/object/profile-original/${op.uploadPath.split('/').map(encodeURIComponent).join('/')}`, {
      token: A.token, key: ANON, label: 'download:profile-original:owner',
    });
    result.r9_direct_read_owner = { status: r9.status, image_bytes_served: r9.status === 200 ? r9.buf.length : 0 };
    check('R9_NO_CLIENT_SELECT', r9.status >= 400, `HTTP ${r9.status} image_bytes=${r9.status === 200 ? r9.buf.length : 0}`);
  } catch (e) {
    primaryError = String(e?.message ?? e);
    check('HARNESS_COMPLETED', false, primaryError);
  } finally {
    // Cleanup por ID/path, sin borrados genéricos.
    const cleanup = { steps: [], errors: [] };
    try { const r = await req('/storage/v1/object/profile-original', { method: 'DELETE', body: { prefixes: fixture.objects.map((o) => o.path) }, label: 'cleanup:objects' }); cleanup.steps.push({ step: 'storage-original', status: r.status }); } catch (e) { cleanup.errors.push(`storage-original:${e}`); }
    for (const id of fixture.versions) {
      try { const r = await req(`/rest/v1/profile_photo_versions?id=eq.${id}`, { method: 'DELETE', label: 'cleanup:version' }); cleanup.steps.push({ step: 'version', status: r.status }); } catch (e) { cleanup.errors.push(`version:${e}`); }
    }
    for (const id of fixture.profiles) {
      try { const r = await req(`/rest/v1/profiles?id=eq.${id}`, { method: 'DELETE', label: 'cleanup:profile' }); cleanup.steps.push({ step: 'profile', status: r.status }); } catch (e) { cleanup.errors.push(`profile:${e}`); }
    }
    for (const id of fixture.users) {
      try { const r = await req(`/auth/v1/admin/users/${id}?should_soft_delete=false`, { method: 'DELETE', label: 'auth:delete' }); cleanup.steps.push({ step: 'auth', status: r.status }); } catch (e) { cleanup.errors.push(`auth:${e}`); }
    }
    result.cleanup = cleanup;

    // Verificación final
    const afterCounts = {
      profiles: await tableCount('profiles'),
      versions: await tableCount('profile_photo_versions'),
      requests: await tableCount('photo_reveal_requests'),
      events: await tableCount('photo_reveal_events'),
      blocks: await tableCount('blocks'),
    };
    const after = await snapshotUnrelated();
    const leftovers = {};
    for (const id of fixture.profiles) {
      const r = await req(`/rest/v1/profiles?id=eq.${id}&select=id`, { label: 'verify:profiles' });
      leftovers.profiles = (leftovers.profiles ?? 0) + (Array.isArray(r.json) ? r.json.length : 0);
      const v = await req(`/rest/v1/profile_photo_versions?profile_id=eq.${id}&select=id`, { label: 'verify:versions' });
      leftovers.versions = (leftovers.versions ?? 0) + (Array.isArray(v.json) ? v.json.length : 0);
      leftovers.objects = (leftovers.objects ?? 0) + (await storageList('profile-original', id)).length + (await storageList('profile-blurred', id)).length;
    }
    for (const id of fixture.users) {
      const u = await req(`/auth/v1/admin/users/${id}`, { label: 'auth:verify' });
      leftovers.auth = (leftovers.auth ?? 0) + (u.status === 200 ? 1 : 0);
    }
    result.after = { counts: afterCounts, unrelated: after, leftovers };
    result.unchanged = {
      countsIdentical: JSON.stringify(baselineCounts) === JSON.stringify(afterCounts),
      unrelatedIdentical: JSON.stringify(baseline) === JSON.stringify(after),
    };
    check('CLEANUP_NO_LEFTOVERS', Object.values(leftovers).every((v) => v === 0), JSON.stringify(leftovers));
    check('UNRELATED_DATA_UNCHANGED', result.unchanged.countsIdentical && result.unchanged.unrelatedIdentical, JSON.stringify(result.unchanged));
  }

  result.finishedAt = new Date().toISOString();
  result.checks = checks;
  result.pass = checks.filter((c) => c.ok).length;
  result.fail = checks.filter((c) => !c.ok).length;
  result.primaryError = primaryError;
  result.callLog = RUNLOG;
  fs.writeFileSync(path.join(HERE, 'CLIENT_UPLOAD_REPRO.json'), JSON.stringify(result, null, 2));
  console.error(`\n${checks.filter((c) => c.ok).length}/${checks.length} PASS`);
  process.exit(result.fail === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
