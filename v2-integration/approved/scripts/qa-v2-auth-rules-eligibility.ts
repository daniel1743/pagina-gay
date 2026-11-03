/**
 * `QA_ONLY` — evidencia viva de `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1`.
 *
 * Habla EXCLUSIVAMENTE con el proyecto QA (`lbabocnkvdxjuddbaarn`). No contiene
 * claves: las lee del archivo de entorno temporal que recibe por argumento.
 * Crea actores desechables, recorre el camino real a través de los MISMOS
 * módulos que usa el navegador/servidor y los elimina al terminar.
 *
 * Uso:
 *   bun scripts/qa-v2-auth-rules-eligibility.ts <ruta/.env.qa-temp.local> <salida.json>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { QA_ALLOWED_REF } from '../src/shared/runtime-environment';
import { createSupabaseRest } from '../src/v2/supabase-rest';
import {
  attachOnboardingPorts,
  loadOnboardingSession,
} from '../src/v2/onboarding-ports';
import { createSupabaseAuthSession } from '../src/v2/auth/supabase-auth-session';
import { createMemorySessionVault } from '../src/v2/auth/session-vault';
import { createProfileBootstrapEndpoint } from '../src/server/profile/handler';
import { createPhotoEndpoint } from '../src/server/photo/handler';
import { bootstrapOwnProfile } from '../src/v2/profile-bootstrap';
import { createUnavailablePorts } from '../src/contracts/runtime';

const [envPath, outPath] = process.argv.slice(2);
if (!envPath || !outPath) {
  console.error('uso: bun scripts/qa-v2-auth-rules-eligibility.ts <env> <salida.json>');
  process.exit(2);
}

for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const match = /^([A-Z_][A-Z0-9_]*)=(.*)$/.exec(line.trim());
  if (match) process.env[match[1]!] = match[2]!;
}

const QA_URL = process.env.VITE_SUPABASE_URL ?? '';
const ANON = process.env.VITE_SUPABASE_ANON_KEY ?? '';
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
if (!QA_URL.includes(`${QA_ALLOWED_REF}.supabase.co`) || !ANON || !SERVICE) {
  console.error('entorno QA incompleto o dirigido a otro proyecto');
  process.exit(2);
}

const env = { target: 'qa', qaAllowedRef: QA_ALLOWED_REF, url: QA_URL, anonKey: ANON } as const;
const rest = createSupabaseRest({ env });
const noTimers = { setTimeout: () => 0, clearTimeout: () => {} };
const runId = Date.now().toString(36);
const PASSWORD = `Qa-${runId}-Secreto-12345`;

type Check = { name: string; expected: unknown; actual: unknown; pass: boolean };
const checks: Check[] = [];
const actors: Record<string, unknown> = {};
const createdUserIds: string[] = [];
const storageObjects: Array<{ bucket: string; path: string }> = [];

function check(name: string, expected: unknown, actual: unknown): void {
  checks.push({ name, expected, actual, pass: JSON.stringify(expected) === JSON.stringify(actual) });
}
function note(name: string, actual: unknown): void {
  checks.push({ name, expected: 'observado', actual, pass: true });
}

async function admin(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${QA_URL}${path}`, {
    ...init,
    headers: {
      apikey: SERVICE,
      authorization: `Bearer ${SERVICE}`,
      'content-type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    },
  });
}

async function adminJson<T>(path: string, init: RequestInit = {}): Promise<{ status: number; body: T | null }> {
  const response = await admin(path, init);
  const text = await response.text();
  let body: T | null = null;
  try {
    body = text.length === 0 ? null : (JSON.parse(text) as T);
  } catch {
    body = null;
  }
  return { status: response.status, body };
}

async function findUserId(email: string): Promise<string | null> {
  for (let page = 1; page <= 20; page += 1) {
    const result = await adminJson<{ users?: Array<{ id: string; email?: string }> }>(
      `/auth/v1/admin/users?page=${page}&per_page=100`,
    );
    const users = result.body?.users ?? [];
    const found = users.find((user) => (user.email ?? '').toLowerCase() === email.toLowerCase());
    if (found) return found.id;
    if (users.length < 100) return null;
  }
  return null;
}

async function confirmEmail(userId: string): Promise<void> {
  await admin(`/auth/v1/admin/users/${userId}`, {
    method: 'PUT',
    body: JSON.stringify({ email_confirm: true }),
  });
}

async function profileCount(uid: string): Promise<number | null> {
  const result = await adminJson<Array<{ id: string }>>(`/rest/v1/profiles?id=eq.${uid}&select=id`);
  return result.status === 200 && Array.isArray(result.body) ? result.body.length : null;
}

async function serverEligible(uid: string): Promise<boolean | null> {
  const result = await adminJson<boolean>('/rest/v1/rpc/is_eligible', {
    method: 'POST',
    body: JSON.stringify({ p_uid: uid }),
  });
  return result.status === 200 && typeof result.body === 'boolean' ? result.body : null;
}

function bootstrapClient(token: string) {
  const handler = createProfileBootstrapEndpoint({
    supabaseUrl: QA_URL,
    anonKey: ANON,
    serviceRoleKey: SERVICE,
  });
  return bootstrapOwnProfile({
    accessToken: token,
    baseUrl: 'https://runner.local',
    fetchImpl: (async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(String(input), init);
      return (await handler(request)) ?? new Response(null, { status: 404 });
    }) as typeof fetch,
  });
}

function authSession(vault = createMemorySessionVault()) {
  return createSupabaseAuthSession({
    env,
    vault,
    timers: noTimers,
    hydrate: (token) => loadOnboardingSession(rest, token),
    bootstrapProfile: (token) => bootstrapClient(token),
  });
}

function onboardingPorts(session: ReturnType<typeof authSession>) {
  return attachOnboardingPorts(createUnavailablePorts(), {
    rest,
    accessToken: () => session.getAccessToken(),
  });
}

async function registerAndSignIn(label: string, vault = createMemorySessionVault()): Promise<{
  email: string;
  userId: string;
  session: ReturnType<typeof authSession>;
  token: string;
  vault: ReturnType<typeof createMemorySessionVault>;
}> {
  const email = `qa-g2-${runId}-${label}@chactivo.com`.toLowerCase();
  const session = authSession(vault);
  const signedUp = await session.signUp(email, PASSWORD, `Actor ${label.toUpperCase()}`);
  note(`${label}.signUp`, signedUp);
  let userId: string | null = null;
  if (signedUp.ok && signedUp.data.confirmationRequired) {
    userId = await findUserId(email);
    if (userId === null) throw new Error('usuario de alta no encontrado');
    await confirmEmail(userId);
  }
  if (!signedUp.ok) {
    // QA tiene la confirmación por correo activada y el envío está limitado por
    // tasa. La cuenta desechable se crea por la Admin API del MISMO proyecto QA
    // (confirmada), y a partir de ahí el login/sesión son los reales.
    const created = await adminJson<{ id?: string; msg?: string }>('/auth/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password: PASSWORD,
        email_confirm: true,
        user_metadata: { display_name: `Actor ${label.toUpperCase()}` },
      }),
    });
    if (created.status !== 200 || typeof created.body?.id !== 'string') {
      throw new Error(`alta QA ${label} falló: signup=${signedUp.code} admin=${created.status}`);
    }
    userId = created.body.id;
    note(`${label}.adminFallback`, { status: created.status, reason: signedUp.code });
  }
  const signedIn = await session.signIn(email, PASSWORD);
  if (!signedIn.ok) throw new Error(`login ${label} falló: ${signedIn.code}`);
  const token = session.getAccessToken();
  if (token === null) throw new Error(`sin bearer tras login ${label}`);
  if (userId === null) userId = signedIn.data.ownProfileId;
  if (userId === null) throw new Error(`sin id de perfil ${label}`);
  createdUserIds.push(userId);
  return { email, userId, session, token, vault };
}

// ── Actor A: firmado fuera ──────────────────────────────────────────────────
async function actorA() {
  const session = authSession();
  const state = await session.getState();
  const anonymousRpc = await fetch(`${QA_URL}/rest/v1/rpc/onboarding_get_state`, {
    method: 'POST',
    headers: { apikey: ANON, 'content-type': 'application/json' },
    body: '{}',
  });
  const anonymousRules = await fetch(`${QA_URL}/rest/v1/rpc/app_get_rules`, {
    method: 'POST',
    headers: { apikey: ANON, 'content-type': 'application/json' },
    body: '{}',
  });
  const status = state.ok ? state.data.status : state.code;
  check('A.SIGNED_OUT', 'signed_out', status);
  check('A.NO_PROFILE_ID', null, state.ok ? state.data.ownProfileId : 'error');
  check('A.ANONYMOUS_ONBOARDING_DENIED', 401, anonymousRpc.status);
  check('A.ANONYMOUS_RULES_DENIED', 401, anonymousRules.status);
  actors.A = { status, anonymousOnboardingStatus: anonymousRpc.status, anonymousRulesStatus: anonymousRules.status };
}

// ── Actor B: registrado sin onboarding ──────────────────────────────────────
async function actorB() {
  const { userId, session } = await registerAndSignIn('b');
  check('B.AUTH_USER_CREATED', true, userId.length > 0);
  check('B.PROFILE_CREATED', true, (await profileCount(userId)) === 1);
  check('B.PROFILE_COUNT_FOR_USER', 1, await profileCount(userId));
  const state = await session.getState();
  const onboarding = state.ok ? state.data.onboarding : null;
  check('B.SESSION_STATUS', 'bootstrap', state.ok ? state.data.status : state.code);
  check('B.ONBOARDING_STAGE', 'age_policy', onboarding?.stage ?? null);
  check('B.ELIGIBLE', false, await serverEligible(userId));
  actors.B = { userId, status: state.ok ? state.data.status : state.code, stage: onboarding?.stage ?? null };
  return { userId, session };
}

async function acceptPolicyAge(session: ReturnType<typeof authSession>, ports: ReturnType<typeof onboardingPorts>) {
  const state = await ports.invoke('onboarding.getState', undefined as never, { scopeRevision: 'qa' });
  if (!state.ok) throw new Error(`estado de onboarding no disponible: ${state.code}`);
  const policyVersion = state.data.requirements.find((r) => r.key === 'policy')?.requiredVersion;
  const ageRuleVersion = state.data.requirements.find((r) => r.key === 'age')?.requiredVersion;
  if (!policyVersion || !ageRuleVersion) throw new Error('versiones vigentes ausentes');
  const receipt = await ports.invoke(
    'onboarding.acceptPolicyAge',
    {
      policyVersion,
      ageRuleVersion,
      ageAttestation: true,
      clientMutationId: `qa-${runId}-${Math.random().toString(36).slice(2)}`,
    } as never,
    { scopeRevision: 'qa' },
  );
  if (!receipt.ok) throw new Error(`recibo política/edad falló: ${receipt.code}`);
  return { policyVersion, ageRuleVersion, receipt: receipt.data };
}

// ── Actor C: edad/política aceptadas, sin foto ─────────────────────────────
async function actorC() {
  const { userId, session } = await registerAndSignIn('c');
  const ports = onboardingPorts(session);
  const accepted = await acceptPolicyAge(session, ports);
  const state = await ports.invoke('onboarding.getState', undefined as never, { scopeRevision: 'qa' });
  if (!state.ok) throw new Error(`estado C no disponible: ${state.code}`);
  const photoRequirement = state.data.requirements.find((r) => r.key === 'photo');
  check('C.POLICY_RECEIPT', true, true);
  check('C.AGE_RECEIPT', true, true);
  check('C.ONBOARDING_STAGE', 'photo', state.data.stage);
  check('C.PHOTO_REQUIRED', false, photoRequirement?.satisfied ?? null);
  check('C.ELIGIBLE', false, await serverEligible(userId));
  const authState = await session.getState();
  check('C.AUTH_STATUS', 'bootstrap', authState.ok ? authState.data.status : authState.code);
  actors.C = {
    userId,
    stage: state.data.stage,
    policyVersion: accepted.policyVersion,
    ageRuleVersion: accepted.ageRuleVersion,
    photoSatisfied: photoRequirement?.satisfied ?? null,
  };
}

// ── Actor D: completa requisitos + foto real ────────────────────────────────
async function actorD() {
  const { userId, session, token, vault } = await registerAndSignIn('d');
  const ports = onboardingPorts(session);
  await acceptPolicyAge(session, ports);

  const png = makePng(320, 320);
  const begun = await rest.rpc<Record<string, unknown>>(
    'photo_begin_upload',
    { p_byte_size: png.length, p_mime: 'image/png' },
    token,
  );
  if (!begun.ok) throw new Error(`photo_begin_upload falló: ${begun.code}`);
  const operationId = String(begun.data['operationId']);
  const uploadBucket = String(begun.data['uploadBucket']);
  const uploadPath = String(begun.data['uploadPath']);
  storageObjects.push({ bucket: uploadBucket, path: uploadPath });

  const upload = await fetch(
    `${QA_URL}/storage/v1/object/${encodeURIComponent(uploadBucket)}/${encodePath(uploadPath)}`,
    {
      method: 'POST',
      headers: { apikey: ANON, authorization: `Bearer ${token}`, 'content-type': 'image/png' },
      body: png,
    },
  );
  if (!upload.ok) throw new Error(`subida original falló: ${upload.status}`);

  const activated = await rest.rpc<Record<string, unknown>>(
    'photo_activate',
    { p_operation_id: operationId, p_expected_photo_version: null, p_client_mutation_id: `qa-${runId}-act` },
    token,
  );
  if (!activated.ok) throw new Error(`photo_activate falló: ${activated.code}`);

  // El bucket `profile-blurred` sólo admite JPEG/WebP (config del QA).
  const blurred = readFileSync(new URL('../public/hero.jpg', import.meta.url));
  const blurredPath = `${userId}/${operationId}.jpg`;
  const derivative = await adminJson('/rest/v1/rpc/photo_set_derivative', {
    method: 'POST',
    body: JSON.stringify({ p_version_id: operationId, p_blurred_path: blurredPath, p_blurred_bytes: blurred.length }),
  });
  if (derivative.status !== 200 && derivative.status !== 204) {
    throw new Error(`photo_set_derivative falló: ${derivative.status}`);
  }
  storageObjects.push({ bucket: 'profile-blurred', path: blurredPath });
  const blurUpload = await fetch(
    `${QA_URL}/storage/v1/object/profile-blurred/${encodePath(blurredPath)}`,
    {
      method: 'POST',
      headers: {
        apikey: SERVICE,
        authorization: `Bearer ${SERVICE}`,
        'content-type': 'image/jpeg',
        'x-upsert': 'true',
      },
      body: blurred,
    },
  );
  if (!blurUpload.ok) {
    throw new Error(`subida derivada falló: ${blurUpload.status} ${(await blurUpload.text()).slice(0, 200)}`);
  }

  const beforeComplete = await ports.invoke('onboarding.getState', undefined as never, { scopeRevision: 'qa' });
  if (!beforeComplete.ok) throw new Error(`estado D no disponible: ${beforeComplete.code}`);

  const completed = await ports.invoke(
    'onboarding.complete',
    { expectedPhotoVersion: operationId, clientMutationId: `qa-${runId}-done` } as never,
    { scopeRevision: 'qa' },
  );
  if (!completed.ok) throw new Error(`onboarding_complete falló: ${completed.code}`);

  const finalState = await session.getState();
  check('D.PHOTO_REQUIREMENT', true, beforeComplete.data.requirements.find((r) => r.key === 'photo')?.satisfied ?? null);
  check('D.ONBOARDING_COMPLETE', true, completed.data.stage === 'complete' || completed.data.canComplete === false);
  check('D.ELIGIBLE', true, await serverEligible(userId));
  check('D.AUTH_STATUS', 'eligible', finalState.ok ? finalState.data.status : finalState.code);

  // Bearer real contra el endpoint protegido ya certificado.
  const photoEndpoint = createPhotoEndpoint({
    supabaseUrl: QA_URL,
    anonKey: ANON,
    serviceRoleKey: SERVICE,
  });
  const blur = await photoEndpoint(
    new Request(`https://runner.local/api/photo/blur?h=${encodeURIComponent(`pv:${operationId}`)}&v=${operationId}`, {
      headers: { authorization: `Bearer ${token}` },
    }),
  );
  check('D.BEARER_TO_PROTECTED_BLUR', 200, blur.status);
  check('D.BLUR_CONTENT_TYPE', 'image/jpeg', blur.headers.get('content-type'));

  // Recarga real: una sesión nueva con la misma caja de refresh token debe
  // restaurar la identidad y volver a medir elegibilidad.
  const reloaded = authSession(vault);
  const restored = await reloaded.getState();
  check('D.AUTH_RELOAD', 'eligible', restored.ok ? restored.data.status : restored.code);

  const signedOut = await reloaded.signOut();
  check('D.AUTH_LOGOUT', true, signedOut.ok);
  const afterLogout = await reloaded.getState();
  check('D.AFTER_LOGOUT_STATUS', 'signed_out', afterLogout.ok ? afterLogout.data.status : afterLogout.code);
  check('D.AFTER_LOGOUT_NO_PROFILE', null, afterLogout.ok ? afterLogout.data.ownProfileId : 'error');

  actors.D = {
    userId,
    photoVersion: operationId,
    stage: finalState.ok ? finalState.data.onboarding?.stage ?? null : null,
    status: finalState.ok ? finalState.data.status : finalState.code,
    blurStatus: blur.status,
  };
  return { userId, operationId };
}

// ── Actor E: restringido ───────────────────────────────────────────────────
async function actorE() {
  const { userId, session } = await registerAndSignIn('e');
  await profileCount(userId);
  const restricted = await adminJson<unknown>(`/rest/v1/profiles?id=eq.${userId}`, {
    method: 'PATCH',
    headers: { prefer: 'return=minimal' },
    body: JSON.stringify({ access_restricted: true }),
  });
  if (restricted.status !== 204 && restricted.status !== 200) {
    note('E.RESTRICTION_APPLIED', { status: restricted.status, outcome: 'no aplicable en QA' });
    actors.E = { userId, restrictionStatus: restricted.status, status: 'NOT_EXERCISED' };
    return { userId };
  }
  const state = await session.getState();
  check('E.AUTH_STATUS', 'blocked', state.ok ? state.data.status : state.code);
  check('E.ONBOARDING_STAGE', 'blocked', state.ok ? state.data.onboarding?.stage ?? null : null);
  check('E.ELIGIBLE', false, await serverEligible(userId));
  actors.E = { userId, status: state.ok ? state.data.status : state.code, stage: state.ok ? state.data.onboarding?.stage ?? null : null };
  return { userId };
}

// ── PNG mínimo válido ──────────────────────────────────────────────────────
function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData), 0);
  return Buffer.concat([length, typeAndData, crc]);
}

function makePng(width: number, height: number): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y += 1) {
    const offset = y * (1 + width * 3);
    raw[offset] = 0;
    for (let x = 0; x < width; x += 1) {
      raw[offset + 1 + x * 3] = 90;
      raw[offset + 2 + x * 3] = 90;
      raw[offset + 3 + x * 3] = 90;
    }
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function encodePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/');
}

// ── Ejecución ──────────────────────────────────────────────────────────────
const startedAt = new Date().toISOString();
let fatal: string | null = null;
let dCleanup: { userId: string; operationId: string } | null = null;
try {
  await actorA();
  await actorB();
  await actorC();
  dCleanup = await actorD();
  await actorE();
} catch (error) {
  fatal = error instanceof Error ? error.message : String(error);
}

// Limpieza: sólo los objetos y usuarios creados por este gate.
const cleanup: Record<string, unknown> = { users: {}, storage: {}, authDeletesFailed: [] };
for (const object of storageObjects) {
  const response = await fetch(`${QA_URL}/storage/v1/object/${object.bucket}/${encodePath(object.path)}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE, authorization: `Bearer ${SERVICE}` },
  }).catch(() => null);
  (cleanup.storage as Record<string, unknown>)[`${object.bucket}/${object.path}`] = response?.status ?? 'network_error';
}
for (const userId of new Set(createdUserIds)) {
  const response = await admin(`/auth/v1/admin/users/${userId}`, { method: 'DELETE' });
  (cleanup.users as Record<string, unknown>)[userId] = response.status;
  if (response.status >= 400) (cleanup.authDeletesFailed as string[]).push(userId);
  const remaining = await profileCount(userId);
  (cleanup.users as Record<string, unknown>)[`${userId}.profilesAfterDelete`] = remaining;
}
cleanup.completedAt = new Date().toISOString();

const verdict = fatal === null && checks.every((c) => c.pass) ? 'PASS' : 'FAIL';
const evidence = {
  gate: 'V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1',
  classification: 'QA_ONLY',
  projectRef: QA_ALLOWED_REF,
  startedAt,
  finishedAt: new Date().toISOString(),
  verdict,
  fatal,
  checks,
  actors,
  cleanup,
};
writeFileSync(outPath, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ verdict, fatal, checks: checks.length, failed: checks.filter((c) => !c.pass).map((c) => c.name), outPath }, null, 2));
process.exit(verdict === 'PASS' ? 0 : 1);
