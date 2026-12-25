/**
 * SMOKE SINTÉTICO DE PRODUCCIÓN — worker de foto.
 *
 * Requiere PHOTO_SMOKE_CONFIRM=YES y un env file de Producción.
 * Crea un actor desechable, sube un JPEG embebido, espera `ready`, comprueba
 * privacidad y (si APP_BASE_URL está definido) los endpoints SSR.
 * Limpia siempre en `finally`. Nunca imprime claves.
 */
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const REF = 'uvggszuvxdrdbaaedqyr';
const PRODUCTION_URL = `https://${REF}.supabase.co`;
const JPEG = Buffer.from('/9j/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAKAAoADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCGAto4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD//2Q==', 'base64');

type Json = Record<string, any> | any[] | null;

function parseEnv(path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const raw of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1);
    val = val.replace(/^["']|["']$/g, '');
    out[key] = val;
  }
  return out;
}

function jwtPayload(token: string): Record<string, any> | null {
  const part = token.split('.')[1];
  if (!part) return null;
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64.padEnd(Math.ceil(b64.length / 4) * 4, '=');
  try {
    return JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

function fail(message: string): never {
  throw new Error(message);
}

function pass(label: string, extra = ''): void {
  console.log(`${label}=PASS${extra ? ` ${extra}` : ''}`);
}

const envPath = process.argv[2];
if (!envPath) fail('uso: bun smoke-production.ts /etc/chactivo/photo-worker.env');

const fileEnv = parseEnv(envPath);
const url = (fileEnv['VITE_SUPABASE_URL'] ?? fileEnv['SUPABASE_URL'] ?? '').replace(/\/+$/, '');
const anon = fileEnv['VITE_SUPABASE_ANON_KEY'] ?? fileEnv['SUPABASE_ANON_KEY'] ?? '';
const service = fileEnv['SUPABASE_SERVICE_ROLE_KEY'] ?? '';
const target = fileEnv['RUNTIME_TARGET'] ?? '';

if (process.env['PHOTO_SMOKE_CONFIRM'] !== 'YES') {
  fail('exporta PHOTO_SMOKE_CONFIRM=YES para mutar Producción con un actor desechable');
}
if (url !== PRODUCTION_URL) fail(`URL distinta de ${PRODUCTION_URL}`);
if (target !== '' && target !== 'production') fail('RUNTIME_TARGET debe ser production/ausente');
if ((fileEnv['QA_ALLOWED_REF'] ?? '') !== '') fail('QA_ALLOWED_REF debe estar ausente');
if (!anon || !service) fail('faltan claves anon/service en el env file');

const servicePayload = jwtPayload(service);
if (servicePayload?.['role'] !== 'service_role' || servicePayload?.['ref'] !== REF) {
  fail('la clave de servicio no es service_role del ref de Producción');
}
const anonPayload = jwtPayload(anon);
if (anonPayload?.['role'] !== 'anon' || anonPayload?.['ref'] !== REF) {
  fail('la clave anon no es anon del ref de Producción');
}

const adminHeaders = {
  apikey: service,
  authorization: `Bearer ${service}`,
  'content-type': 'application/json',
};
const anonHeaders = { apikey: anon };

async function call(path: string, init: RequestInit = {}) {
  const response = await fetch(`${url}${path}`, init);
  const text = await response.text();
  let body: Json = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  return { status: response.status, ok: response.ok, body, headers: response.headers };
}

function encodePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/');
}

let uid: string | null = null;
let versionId: string | null = null;
let uploadPath: string | null = null;

async function listObjects(bucket: string, prefix: string): Promise<any[]> {
  const response = await call(`/storage/v1/object/list/${bucket}`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ prefix, limit: 1000, offset: 0 }),
  });
  return Array.isArray(response.body) ? response.body : [];
}

async function deletePrefix(bucket: string, prefix: string): Promise<void> {
  const entries = await listObjects(bucket, prefix);
  for (const entry of entries) {
    if (!entry || typeof entry.name !== 'string') continue;
    const path = `${prefix}${entry.name}`;
    if (entry.id) {
      await call(`/storage/v1/object/${bucket}/${encodePath(path)}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
    } else {
      await deletePrefix(bucket, `${path}/`);
    }
  }
}

async function cleanup(): Promise<void> {
  if (!uid) return;
  for (const bucket of ['profile-original', 'profile-blurred']) {
    try {
      await deletePrefix(bucket, `${uid}/`);
    } catch (error) {
      console.error(`CLEANUP_OBJECTS_FAILED=${bucket}`);
    }
  }
  const id = uid;
  await call(`/rest/v1/photo_reveal_events?actor_profile_id=eq.${id}`, {
    method: 'DELETE', headers: adminHeaders,
  }).catch(() => null);
  await call(`/rest/v1/photo_reveal_requests?owner_profile_id=eq.${id}`, {
    method: 'DELETE', headers: adminHeaders,
  }).catch(() => null);
  await call(`/rest/v1/profile_photo_versions?profile_id=eq.${id}`, {
    method: 'DELETE', headers: adminHeaders,
  }).catch(() => null);
  await call(`/rest/v1/profiles?id=eq.${id}`, {
    method: 'DELETE', headers: adminHeaders,
  }).catch(() => null);
  await call(`/auth/v1/admin/users/${id}?should_soft_delete=false`, {
    method: 'DELETE', headers: adminHeaders,
  }).catch(() => null);

  const check = await call(`/auth/v1/admin/users/${id}`, { headers: adminHeaders });
  console.log(`CLEANUP_USER_HTTP=${check.status}`);
}

async function run(): Promise<void> {
  const stamp = Date.now();
  const email = `prod-smoke-${stamp}@example.invalid`;
  const password = `${randomUUID()}Aa9!`;

  const created = await call('/auth/v1/admin/users', {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  if (created.status !== 200 && created.status !== 201) fail(`admin user HTTP ${created.status}`);
  uid = String((created.body as any)?.id ?? '');
  if (!uid) fail('admin user sin id');
  pass('ACTOR_CREATED');

  const profile = {
    id: uid,
    username: `prodsmoke${stamp}`,
    display_name: 'Prod smoke',
    is_guest: false,
    role: 'user',
    verified: false,
    verified_state: 'none',
    profile_visible: true,
    is_active: true,
    is_premium: false,
    interests: [],
  };

  const existing = await call(`/rest/v1/profiles?id=eq.${uid}&select=id`, { headers: adminHeaders });
  if (Array.isArray(existing.body) && existing.body.length > 0) {
    const patched = await call(`/rest/v1/profiles?id=eq.${uid}`, {
      method: 'PATCH',
      headers: { ...adminHeaders, prefer: 'return=minimal' },
      body: JSON.stringify(profile),
    });
    if (!patched.ok) fail(`profile PATCH HTTP ${patched.status}`);
  } else {
    const inserted = await call('/rest/v1/profiles', {
      method: 'POST',
      headers: { ...adminHeaders, prefer: 'return=minimal' },
      body: JSON.stringify(profile),
    });
    if (!inserted.ok) fail(`profile POST HTTP ${inserted.status}`);
  }
  pass('PROFILE_READY');

  const signIn = await call('/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { ...anonHeaders, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const token = String((signIn.body as any)?.access_token ?? '');
  if (signIn.status !== 200 || !token) fail(`sign-in HTTP ${signIn.status}`);
  pass('SIGNED_IN');

  const userHeaders = {
    apikey: anon,
    authorization: `Bearer ${token}`,
    'content-type': 'application/json',
  };
  const rpc = (name: string, body: unknown) => call(`/rest/v1/rpc/${name}`, {
    method: 'POST', headers: userHeaders, body: JSON.stringify(body),
  });

  const begin = await rpc('photo_begin_upload', { p_byte_size: JPEG.length, p_mime: 'image/jpeg' });
  if (begin.status !== 200) fail(`photo_begin_upload HTTP ${begin.status}`);
  const started = begin.body as any;
  versionId = String(started?.operationId ?? '');
  uploadPath = String(started?.uploadPath ?? '');
  if (!versionId || !uploadPath) fail('begin_upload sin operationId/uploadPath');
  if (started?.uploadBucket !== 'profile-original') fail('bucket emitido inesperado');
  pass('UPLOAD_ISSUED');

  const uploaded = await fetch(
    `${url}/storage/v1/object/profile-original/${encodePath(uploadPath)}`,
    {
      method: 'POST',
      headers: {
        apikey: anon,
        authorization: `Bearer ${token}`,
        'content-type': 'image/jpeg',
      },
      body: new Uint8Array(JPEG),
    },
  );
  if (uploaded.status !== 200) fail(`storage upload HTTP ${uploaded.status}`);
  pass('UPLOADED');

  const activated = await rpc('photo_activate', {
    p_operation_id: versionId,
    p_expected_photo_version: null,
    p_client_mutation_id: `prod-smoke-${stamp}`,
  });
  if (activated.status !== 200) fail(`photo_activate HTTP ${activated.status}`);
  const initialState = (activated.body as any)?.state;
  if (initialState !== 'processing' && initialState !== 'ready') {
    fail(`activate devolvió estado ${String(initialState)}`);
  }
  pass('ACTIVATED', `state=${initialState}`);

  let state = initialState;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const op = await rpc('photo_get_operation', { p_operation_id: versionId });
    if (op.status !== 200) fail(`photo_get_operation HTTP ${op.status}`);
    state = (op.body as any)?.state;
    if (state === 'ready') break;
    if (state === 'failed') fail(`worker falló: ${JSON.stringify((op.body as any)?.error)}`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  if (state !== 'ready') fail(`timeout esperando ready (último estado: ${String(state)})`);
  pass('READY', 'processing→ready');

  const rowResponse = await call(
    `/rest/v1/profile_photo_versions?id=eq.${versionId}&select=state,original_bytes,blurred_bytes,blurred_path`,
    { headers: adminHeaders },
  );
  const row = Array.isArray(rowResponse.body) ? (rowResponse.body[0] as any) : null;
  if (!row || row.state !== 'ready') fail('fila no está ready');
  if (!row.blurred_path) fail('ready sin blurred_path');
  if (!(Number(row.blurred_bytes) > 0 && Number(row.blurred_bytes) < Number(row.original_bytes))) {
    fail('derivado inválido o no menor que el original');
  }
  pass('DERIVATIVE', `original=${row.original_bytes}B blurred=${row.blurred_bytes}B`);

  const ownerDirect = await fetch(
    `${url}/storage/v1/object/profile-original/${encodePath(uploadPath)}`,
    { headers: { apikey: anon, authorization: `Bearer ${token}` } },
  );
  if (ownerDirect.status !== 400 && ownerDirect.status !== 403) {
    fail(`dueño pudo leer el original directo (HTTP ${ownerDirect.status})`);
  }
  pass('OWNER_DIRECT_DENIED', `HTTP=${ownerDirect.status}`);

  const anonDirect = await fetch(
    `${url}/storage/v1/object/profile-original/${encodePath(uploadPath)}`,
    { headers: { apikey: anon } },
  );
  if (anonDirect.status !== 400 && anonDirect.status !== 401 && anonDirect.status !== 403) {
    fail(`anónimo pudo leer el original directo (HTTP ${anonDirect.status})`);
  }
  pass('ANON_DIRECT_DENIED', `HTTP=${anonDirect.status}`);

  const appBase = (process.env['APP_BASE_URL'] ?? '').replace(/\/+$/, '');
  if (appBase) {
    const handle = `h=pv:${versionId}&v=${versionId}`;
    const original = await fetch(`${appBase}/api/photo/original?${handle}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (original.status !== 200) fail(`/api/photo/original HTTP ${original.status}`);
    const bytes = new Uint8Array(await original.arrayBuffer());
    if (bytes.length < 1) fail('/api/photo/original devolvió 0 bytes');
    pass('ENDPOINT_ORIGINAL', `bytes=${bytes.length}`);

    const blur = await fetch(`${appBase}/api/photo/blur?${handle}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (blur.status === 403) pass('ENDPOINT_BLUR_FAIL_CLOSED', 'HTTP=403');
    else if (blur.status === 200) console.log('ENDPOINT_BLUR=200_P2_PRESENT');
    else fail(`/api/photo/blur HTTP ${blur.status}`);

    const anonOriginal = await fetch(`${appBase}/api/photo/original?${handle}`);
    if (anonOriginal.status !== 401) fail(`original sin bearer HTTP ${anonOriginal.status}`);
    pass('ENDPOINT_ANON_DENIED', 'HTTP=401');

    const audit = await call(
      `/rest/v1/photo_reveal_events?actor_profile_id=eq.${uid}&action=eq.read_original&select=id`,
      { headers: adminHeaders },
    );
    if (!Array.isArray(audit.body) || audit.body.length < 1) fail('falta auditoría read_original');
    pass('AUDIT_READ_ORIGINAL');
  } else {
    console.log('ENDPOINT_CHECKS=SKIPPED APP_BASE_URL ausente');
  }

  console.log(`SMOKE_LAST_STATE=${String(state)}`);
}

let exitCode = 0;
try {
  await run();
  console.log('SMOKE_PROD_RESULT=PASS');
} catch (error) {
  exitCode = 1;
  console.error(`SMOKE_PROD_RESULT=FAIL ${error instanceof Error ? error.message : String(error)}`);
} finally {
  try {
    await cleanup();
  } catch (error) {
    exitCode = 1;
    console.error(`CLEANUP_FAILED ${error instanceof Error ? error.message : String(error)}`);
  }
}
process.exit(exitCode);
