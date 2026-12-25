/**
 * `QA_ONLY` — evidencia viva de `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1`.
 *
 * Habla EXCLUSIVAMENTE con el proyecto QA (`lbabocnkvdxjuddbaarn`). No contiene
 * claves: las lee del archivo de entorno temporal que recibe por argumento.
 * Crea tres actores desechables, recorre perfil/Personas/seguridad con los
 * MISMOS módulos que usa el navegador y los elimina al terminar.
 *
 * Uso:
 *   bun scripts/qa-v2-profile-people-safety.ts <ruta/.env.qa-temp.local> <salida.json>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { QA_ALLOWED_REF } from '../src/shared/runtime-environment';
import { createSupabaseRest } from '../src/v2/supabase-rest';
import { attachOnboardingPorts } from '../src/v2/onboarding-ports';
import { createSupabaseAuthSession } from '../src/v2/auth/supabase-auth-session';
import { createMemorySessionVault } from '../src/v2/auth/session-vault';
import { createProfileBootstrapEndpoint } from '../src/server/profile/handler';
import { createPeopleListEndpoint } from '../src/server/people/handler';
import { createProfileUpdateEndpoint } from '../src/server/profile/update-handler';
import { bootstrapOwnProfile } from '../src/v2/profile-bootstrap';
import { attachProfilePeopleSafetyPorts } from '../src/v2/profile-people-safety-ports';
import { createUnavailablePorts } from '../src/contracts/runtime';

const [envPath, outPath] = process.argv.slice(2);
if (!envPath || !outPath) {
  console.error('uso: bun scripts/qa-v2-profile-people-safety.ts <env> <salida.json>');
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
const CITY = `QA-${runId}-ciudad`;

type Check = { name: string; expected: unknown; actual: unknown; pass: boolean };
const checks: Check[] = [];
const actors: Record<string, unknown> = {};
const createdUserIds: string[] = [];
const storageObjects: Array<{ bucket: string; path: string }> = [];
const createdReportIds: string[] = [];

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

async function asUser(token: string, path: string, init: RequestInit = {}): Promise<{ status: number; body: unknown }> {
  const response = await fetch(`${QA_URL}${path}`, {
    ...init,
    headers: {
      apikey: ANON,
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  const text = await response.text();
  let body: unknown = null;
  try {
    body = text.length === 0 ? null : JSON.parse(text);
  } catch {
    body = text;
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

async function blockedBetween(a: string, b: string): Promise<boolean | null> {
  const result = await adminJson<boolean>('/rest/v1/rpc/safety_blocked_between', {
    method: 'POST',
    body: JSON.stringify({ p_a: a, p_b: b }),
  });
  return result.status === 200 && typeof result.body === 'boolean' ? result.body : null;
}

async function profileRow(uid: string): Promise<Record<string, unknown> | null> {
  const result = await adminJson<Array<Record<string, unknown>>>(`/rest/v1/profiles?id=eq.${uid}&select=*`);
  return result.status === 200 && Array.isArray(result.body) ? result.body[0] ?? null : null;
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

const peopleEndpoint = createPeopleListEndpoint({
  supabaseUrl: QA_URL,
  anonKey: ANON,
  serviceRoleKey: SERVICE,
});

const profileUpdateEndpoint = createProfileUpdateEndpoint({
  supabaseUrl: QA_URL,
  anonKey: ANON,
  serviceRoleKey: SERVICE,
});

function authSession(vault = createMemorySessionVault()) {
  return createSupabaseAuthSession({
    env,
    vault,
    timers: noTimers,
    hydrate: (token) => import('../src/v2/onboarding-ports').then((m) => m.loadOnboardingSession(rest, token)),
    bootstrapProfile: (token) => bootstrapClient(token),
  });
}

function onboardingPorts(session: ReturnType<typeof authSession>) {
  return attachOnboardingPorts(createUnavailablePorts(), {
    rest,
    accessToken: () => session.getAccessToken(),
  });
}

function safetyPorts(session: ReturnType<typeof authSession>) {
  return attachProfilePeopleSafetyPorts(onboardingPorts(session), {
    rest,
    accessToken: () => session.getAccessToken(),
    baseUrl: 'https://runner.local',
    fetchImpl: (async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(String(input), init);
      const people = await peopleEndpoint(request);
      if (people !== null) return people;
      const { pathname } = new URL(request.url);
      if (pathname === '/api/profile/update') {
        return (await profileUpdateEndpoint(request)) ?? new Response(null, { status: 404 });
      }
      return fetch(request);
    }) as typeof fetch,
  });
}

async function registerAndSignIn(label: string): Promise<{
  email: string;
  userId: string;
  session: ReturnType<typeof authSession>;
  token: string;
}> {
  const email = `qa-g3-${runId}-${label}@chactivo.com`.toLowerCase();
  const session = authSession();
  const signedUp = await session.signUp(email, PASSWORD, `Actor ${label.toUpperCase()}`);
  note(`${label}.signUp`, signedUp);
  let userId: string | null = null;
  if (signedUp.ok && signedUp.data.confirmationRequired) {
    userId = await findUserId(email);
    if (userId === null) throw new Error('usuario de alta no encontrado');
    await confirmEmail(userId);
  }
  if (!signedUp.ok) {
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
  return { email, userId, session, token };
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
}

async function completeWithPhoto(
  session: ReturnType<typeof authSession>,
  ports: ReturnType<typeof onboardingPorts>,
  userId: string,
  token: string,
): Promise<string> {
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

  const upload = await fetch(`${QA_URL}/storage/v1/object/${encodeURIComponent(uploadBucket)}/${encodePath(uploadPath)}`, {
    method: 'POST',
    headers: { apikey: ANON, authorization: `Bearer ${token}`, 'content-type': 'image/png' },
    body: png,
  });
  if (!upload.ok) throw new Error(`subida original falló: ${upload.status}`);

  const activated = await rest.rpc<Record<string, unknown>>(
    'photo_activate',
    { p_operation_id: operationId, p_expected_photo_version: null, p_client_mutation_id: `qa-${runId}-act` },
    token,
  );
  if (!activated.ok) throw new Error(`photo_activate falló: ${activated.code}`);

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
  const blurUpload = await fetch(`${QA_URL}/storage/v1/object/profile-blurred/${encodePath(blurredPath)}`, {
    method: 'POST',
    headers: {
      apikey: SERVICE,
      authorization: `Bearer ${SERVICE}`,
      'content-type': 'image/jpeg',
      'x-upsert': 'true',
    },
    body: blurred,
  });
  if (!blurUpload.ok) {
    throw new Error(`subida derivada falló: ${blurUpload.status} ${(await blurUpload.text()).slice(0, 200)}`);
  }

  const completed = await ports.invoke(
    'onboarding.complete',
    { expectedPhotoVersion: operationId, clientMutationId: `qa-${runId}-done-${userId.slice(0, 4)}` } as never,
    { scopeRevision: 'qa' },
  );
  if (!completed.ok) throw new Error(`onboarding_complete falló: ${completed.code}`);
  return operationId;
}

async function eligibleActor(label: string) {
  const registered = await registerAndSignIn(label);
  const ports = onboardingPorts(registered.session);
  await acceptPolicyAge(registered.session, ports);
  const photoVersion = await completeWithPhoto(registered.session, ports, registered.userId, registered.token);
  const state = await registered.session.getState();
  if (!state.ok || state.data.status !== 'eligible') {
    throw new Error(`actor ${label} no quedó elegible: ${state.ok ? state.data.status : state.code}`);
  }
  check(`${label.toUpperCase()}.ELIGIBLE`, true, await serverEligible(registered.userId));
  return { ...registered, ports, photoVersion, status: state.data.status };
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
let A: Awaited<ReturnType<typeof eligibleActor>> | null = null;
let B: Awaited<ReturnType<typeof eligibleActor>> | null = null;
let C: Awaited<ReturnType<typeof eligibleActor>> | null = null;
let reportId: string | null = null;
let reportCategory = '';
let protectedMutation: Record<string, unknown> = {};
let directExposure: Record<string, unknown> = {};

try {
  // Actores desechables: los tres recorren el alta real y la foto real.
  A = await eligibleActor('a');
  B = await eligibleActor('b');
  C = await eligibleActor('c');

  for (const actor of [A, B, C]) {
    const city = await adminJson(`/rest/v1/profiles?id=eq.${actor.userId}`, {
      method: 'PATCH',
      headers: { prefer: 'return=minimal' },
      body: JSON.stringify({ city: CITY }),
    });
    if (city.status !== 204 && city.status !== 200) throw new Error(`ciudad no fijada: ${city.status}`);
  }
  // C es el caso restringido: deja de ser elegible y no debe aparecer en
  // Personas ni poder listar, aunque su JWT siga siendo válido.
  const restrictC = await adminJson(`/rest/v1/profiles?id=eq.${C.userId}`, {
    method: 'PATCH',
    headers: { prefer: 'return=minimal' },
    body: JSON.stringify({ access_restricted: true }),
  });
  if (restrictC.status !== 204 && restrictC.status !== 200) throw new Error(`C no restringido: ${restrictC.status}`);
  check('C.RESTRICTED', false, await serverEligible(C.userId));

  const portsA = safetyPorts(A.session);
  const portsB = safetyPorts(B.session);
  const portsC = safetyPorts(C.session);

  // ── PROFILE.GETOWN ──────────────────────────────────────────────────────
  const own = await portsA.invoke('profile.getOwn', undefined as never, { scopeRevision: 'qa' });
  if (!own.ok) throw new Error(`profile.getOwn falló: ${own.code}`);
  check('PROFILE_GET_OWN_ID', A.userId, own.data.id);
  check('PROFILE_GET_OWN_DISPLAY_NAME', 'Actor A', own.data.displayName);
  check('PROFILE_GET_OWN_PHOTO', 'blurred', own.data.photo.kind);
  check('PROFILE_GET_OWN_ONBOARDING', 'complete', own.data.onboarding.stage);
  check('PROFILE_GET_OWN_NO_EMAIL', false, JSON.stringify(own.data).includes('@'));
  check('PROFILE_GET_OWN_NO_STORAGE_PATH', false, JSON.stringify(own.data).includes('profile-original'));

  // ── PROFILE.UPDATEOWN ──────────────────────────────────────────────────
  const update = await portsA.invoke(
    'profile.updateOwn',
    {
      patch: { displayName: 'Actor A Editado', bio: 'Bio de QA', city: CITY },
      clientMutationId: `qa-${runId}-profile-update`,
    },
    { scopeRevision: 'qa' },
  );
  if (!update.ok) throw new Error(`profile.updateOwn falló: ${update.code}`);
  const rowA = await profileRow(A.userId);
  check('PROFILE_UPDATE_OWN', true, rowA?.['display_name'] === 'Actor A Editado' && rowA?.['bio'] === 'Bio de QA');
  check('PROFILE_UPDATE_OWN_RETURN', 'Actor A Editado', update.data.displayName);

  const foreignPatch = await asUser(
    A.token,
    `/rest/v1/profiles?id=eq.${B.userId}&select=id`,
    { method: 'PATCH', headers: { prefer: 'return=representation' }, body: JSON.stringify({ display_name: 'HACKEADO' }) },
  );
  const rowBAfterForeign = await profileRow(B.userId);
  const foreignDenied =
    foreignPatch.status === 403 ||
    foreignPatch.status === 401 ||
    (Array.isArray(foreignPatch.body) && foreignPatch.body.length === 0);

  check('PROFILE_UPDATE_FOREIGN_DENIED', true, foreignDenied && rowBAfterForeign?.['display_name'] === 'Actor B');

  // RLS propio: `authenticated` conserva UPDATE(display_name) en QA y la policy
  // de dueño; la escritura de la propia fila debe permitirse (una fila).
  const ownDirectPatch = await asUser(
    A.token,
    `/rest/v1/profiles?id=eq.${A.userId}&select=id,display_name`,
    { method: 'PATCH', headers: { prefer: 'return=representation' }, body: JSON.stringify({ display_name: 'Actor A RLS' }) },
  );
  const ownDirectRow =
    Array.isArray(ownDirectPatch.body) && ownDirectPatch.body.length === 1
      ? (ownDirectPatch.body[0] as Record<string, unknown>)
      : null;
  check('PROFILE_RLS_UPDATE_OWN_ALLOW', 200, ownDirectPatch.status);
  check('PROFILE_RLS_UPDATE_OWN_ONE_ROW', 'Actor A RLS', ownDirectRow?.['display_name'] ?? null);

  // Columnas públicas permitidas: propia y ajena visible.
  const ownAllowedRead = await asUser(
    A.token,
    `/rest/v1/profiles?select=id,username,display_name,bio,city,profile_visible&id=eq.${A.userId}`,
  );
  check('PROFILE_RLS_READ_OWN_ALLOWED_HTTP', 200, ownAllowedRead.status);
  check('PROFILE_RLS_READ_OWN_ALLOWED_ID', A.userId, Array.isArray(ownAllowedRead.body) ? ownAllowedRead.body[0]?.['id'] ?? null : null);
  const publicAllowedRead = await asUser(
    A.token,
    `/rest/v1/profiles?select=id,username,display_name,bio,city,profile_visible&id=eq.${B.userId}`,
  );
  check('PROFILE_RLS_READ_PUBLIC_ALLOWED_HTTP', 200, publicAllowedRead.status);
  check('PROFILE_RLS_READ_PUBLIC_ALLOWED_ID', B.userId, Array.isArray(publicAllowedRead.body) ? publicAllowedRead.body[0]?.['id'] ?? null : null);

  // Lectura directa de la tabla (prueba de RLS, fuera del adaptador).
  const publicDirect = await asUser(A.token, `/rest/v1/profiles?select=id,email&id=eq.${B.userId}`);
  const directEmailExposed =
    publicDirect.status === 200 && JSON.stringify(publicDirect.body).includes('@');
  const internalDirect = await asUser(
    A.token,
    `/rest/v1/profiles?select=id,is_guest,access_restricted,community_policy_version&id=eq.${B.userId}`,
  );
  const internalExposed =
    internalDirect.status === 200 && Array.isArray(internalDirect.body) && internalDirect.body.length > 0;
  const anonDirect = await fetch(`${QA_URL}/rest/v1/profiles?select=id,email&limit=1`, { headers: { apikey: ANON } });
  directExposure = {
    authenticatedStatus: publicDirect.status,
    authenticatedEmailExposed: directEmailExposed,
    authenticatedInternalStatus: internalDirect.status,
    authenticatedInternalExposed: internalExposed,
    anonymousStatus: anonDirect.status,
    foreignUpdateStatus: foreignPatch.status,
    foreignUpdateRows: Array.isArray(foreignPatch.body) ? foreignPatch.body.length : null,
    ownUpdateStatus: ownDirectPatch.status,
    ownUpdateRows: Array.isArray(ownDirectPatch.body) ? ownDirectPatch.body.length : null,
  };
  // Hallazgo de privacidad de tabla, fuera de la proyección del puerto: un
  // actor autenticado que llama PostgREST directamente todavía puede leer el
  // email de otra fila visible. El `profile.get` del contrato NO lo expone,
  // pero la RLS/grants vivos sí. Se corrige con el candidato de Producción.
  check('PROFILE_AUTHENTICATED_PRIVATE_READ_DENIED', false, directEmailExposed);
  check('PROFILE_AUTHENTICATED_PRIVATE_READ_HTTP_DENIED', true, publicDirect.status === 400 || publicDirect.status === 401 || publicDirect.status === 403);
  check('PROFILE_AUTHENTICATED_INTERNAL_READ_DENIED', false, internalExposed);
  check('PROFILE_ANON_PRIVATE_READ_DENIED', true, anonDirect.status === 401 || anonDirect.status === 403);

  // ── PROFILE.GET PÚBLICO ────────────────────────────────────────────────
  const publicB = await portsA.invoke('profile.get', { profileId: B.userId }, { scopeRevision: 'qa' });
  if (!publicB.ok) throw new Error(`profile.get falló: ${publicB.code}`);
  check('PROFILE_PUBLIC_ID', B.userId, publicB.data.id);
  check('PROFILE_PUBLIC_DISPLAY_NAME', 'Actor B', publicB.data.displayName);
  check('PROFILE_PUBLIC_PHOTO', 'blurred', publicB.data.photo.kind);
  check('PROFILE_PUBLIC_NO_EMAIL', false, JSON.stringify(publicB.data).includes('@'));
  check('PROFILE_PUBLIC_NO_PRIVATE_PATH', false, JSON.stringify(publicB.data).includes('profile-'));

  // ── PEOPLE.LIST ────────────────────────────────────────────────────────
  const peopleA = await portsA.invoke(
    'people.list',
    { cursor: null, limit: 20, city: CITY },
    { scopeRevision: 'qa' },
  );
  if (!peopleA.ok) throw new Error(`people.list falló: ${peopleA.code}`);
  const peopleIds = peopleA.data.items.map((p) => p.id);
  check('PEOPLE_LIST_ELIGIBLE', [B.userId], peopleIds);
  check('PEOPLE_BLOCK_FILTER_QA', false, peopleIds.includes(C.userId));
  check('PEOPLE_PRIVATE_DATA_NOT_EXPOSED', false, JSON.stringify(peopleA.data).includes('@'));

  const peopleAll = await portsA.invoke('people.list', { cursor: null, limit: 20 }, { scopeRevision: 'qa' });
  if (!peopleAll.ok) throw new Error(`people.list global falló: ${peopleAll.code}`);
  const allIds = peopleAll.data.items.map((p) => p.id);
  note('PEOPLE_LIST_GLOBAL_COUNT', allIds.length);
  check('PEOPLE_LEGACY_UNOWNED_ABSENT', false, allIds.includes('11111111-1111-4111-8111-111111111111') || allIds.includes('22222222-2222-4222-8222-222222222222'));

  const signedOutPeople =
    (await peopleEndpoint(new Request('https://runner.local/api/people/list?limit=20'))) ??
    new Response(null, { status: 404 });
  note('PEOPLE_SIGNED_OUT_HTTP', signedOutPeople.status);
  check('PEOPLE_SIGNED_OUT_DENIED', true, signedOutPeople.status === 401);

  const ineligiblePeople = await portsC.invoke('people.list', { cursor: null, limit: 20, city: CITY }, { scopeRevision: 'qa' });
  check('PEOPLE_INELIGIBLE_DENIED', 'ONBOARDING_REQUIRED', ineligiblePeople.ok ? 'allowed' : ineligiblePeople.code);

  // ── hidden_from_discovery ──────────────────────────────────────────────
  const hidden = await adminJson('/rest/v1/profile_privacy?on_conflict=user_id', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: B.userId, hidden_from_discovery: true }),
  });
  if (hidden.status !== 200 && hidden.status !== 201 && hidden.status !== 204) {
    throw new Error(`hidden_from_discovery no aplicado: ${hidden.status}`);
  }
  const hiddenList = await portsA.invoke('people.list', { cursor: null, limit: 20, city: CITY }, { scopeRevision: 'qa' });
  if (!hiddenList.ok) throw new Error(`people.list hidden falló: ${hiddenList.code}`);
  check('PEOPLE_HIDDEN_FILTER', 0, hiddenList.data.items.length);
  await adminJson(`/rest/v1/profile_privacy?user_id=eq.${B.userId}`, {
    method: 'PATCH',
    headers: { prefer: 'return=minimal' },
    body: JSON.stringify({ hidden_from_discovery: false }),
  });

  // ── BLOCK ──────────────────────────────────────────────────────────────
  const block = await portsA.invoke(
    'safety.block',
    { profileId: B.userId, clientMutationId: `qa-${runId}-block` },
    { scopeRevision: 'qa' },
  );
  if (!block.ok) throw new Error(`safety.block falló: ${block.code}`);
  check('BLOCK_CREATE', true, block.data.confirmed);
  check('BLOCK_BETWEEN_A_B', true, await blockedBetween(A.userId, B.userId));
  check('BLOCK_BETWEEN_B_A', true, await blockedBetween(B.userId, A.userId));
  check('BLOCK_ROW_COUNT', 1, (await adminJson<unknown[]>(`/rest/v1/blocks?blocker_id=eq.${A.userId}&blocked_id=eq.${B.userId}&select=blocker_id`)).body?.length ?? null);

  const blockAgain = await portsA.invoke(
    'safety.block',
    { profileId: B.userId, clientMutationId: `qa-${runId}-block` },
    { scopeRevision: 'qa' },
  );
  check('BLOCK_IDEMPOTENT', true, blockAgain.ok);
  check('BLOCK_ROW_COUNT_AFTER_RETRY', 1, (await adminJson<unknown[]>(`/rest/v1/blocks?blocker_id=eq.${A.userId}&blocked_id=eq.${B.userId}&select=blocker_id`)).body?.length ?? null);

  const aPeopleBlocked = await portsA.invoke('people.list', { cursor: null, limit: 20, city: CITY }, { scopeRevision: 'qa' });
  const bPeopleBlocked = await portsB.invoke('people.list', { cursor: null, limit: 20, city: CITY }, { scopeRevision: 'qa' });
  check('BLOCK_EFFECTIVE_A_HIDES_B', 0, aPeopleBlocked.ok ? aPeopleBlocked.data.items.length : 'error');
  check('BLOCK_EFFECTIVE_B_HIDES_A', 0, bPeopleBlocked.ok ? bPeopleBlocked.data.items.length : 'error');

  const aOpensB = await portsA.invoke('profile.get', { profileId: B.userId }, { scopeRevision: 'qa' });
  const bOpensA = await portsB.invoke('profile.get', { profileId: A.userId }, { scopeRevision: 'qa' });
  check('A_CAN_OPEN_B_PUBLIC_PROFILE', B.userId, aOpensB.ok ? aOpensB.data.id : aOpensB.code);
  check('B_CAN_OPEN_A_PUBLIC_PROFILE', A.userId, bOpensA.ok ? bOpensA.data.id : bOpensA.code);
  check('A_BLOCKED_FLAGS_CLOSED', false, aOpensB.ok ? aOpensB.data.canRequestPrivateChat || aOpensB.data.canStartPrivateChat : 'error');
  check('B_BLOCKED_FLAGS_CLOSED', false, bOpensA.ok ? bOpensA.data.canRequestPrivateChat || bOpensA.data.canStartPrivateChat : 'error');

  const interact = await rest.rpc<unknown>(
    'requests_send',
    { p_profile_id: A.userId, p_message: 'hola', p_client_mutation_id: `qa-${runId}-interact` },
    B.token,
  );
  check('B_CAN_INTERACT_WITH_A', 'BLOCKED', interact.ok ? 'allowed' : interact.code);

  const selfBlock = await portsA.invoke(
    'safety.block',
    { profileId: A.userId, clientMutationId: `qa-${runId}-selfblock` },
    { scopeRevision: 'qa' },
  );
  check('SELF_BLOCK_DENIED', 'INVALID_INPUT', selfBlock.ok ? 'allowed' : selfBlock.code);

  const forgedBlock = await asUser(A.token, '/rest/v1/blocks', {
    method: 'POST',
    headers: { prefer: 'return=minimal' },
    body: JSON.stringify({ blocker_id: B.userId, blocked_id: A.userId }),
  });
  note('FORGED_BLOCK_DIRECT_HTTP', forgedBlock.status);
  check('FORGED_BLOCK_DENIED', true, forgedBlock.status === 401 || forgedBlock.status === 403);

  // ── UNBLOCK ────────────────────────────────────────────────────────────
  const unblock = await portsA.invoke(
    'safety.unblock',
    { profileId: B.userId, clientMutationId: `qa-${runId}-unblock` },
    { scopeRevision: 'qa' },
  );
  check('UNBLOCK', true, unblock.ok ? unblock.data.confirmed : unblock.code);
  check('UNBLOCK_BETWEEN', false, await blockedBetween(A.userId, B.userId));
  check('UNBLOCK_ROW_COUNT', 0, (await adminJson<unknown[]>(`/rest/v1/blocks?blocker_id=eq.${A.userId}&blocked_id=eq.${B.userId}&select=blocker_id`)).body?.length ?? null);
  const aPeopleUnblocked = await portsA.invoke('people.list', { cursor: null, limit: 20, city: CITY }, { scopeRevision: 'qa' });
  const bPeopleUnblocked = await portsB.invoke('people.list', { cursor: null, limit: 20, city: CITY }, { scopeRevision: 'qa' });
  check('UNBLOCK_RESTORES_DISCOVERY_A', [B.userId], aPeopleUnblocked.ok ? aPeopleUnblocked.data.items.map((p) => p.id) : 'error');
  check('UNBLOCK_RESTORES_DISCOVERY_B', [A.userId], bPeopleUnblocked.ok ? bPeopleUnblocked.data.items.map((p) => p.id) : 'error');
  const unblockAgain = await portsA.invoke(
    'safety.unblock',
    { profileId: B.userId, clientMutationId: `qa-${runId}-unblock` },
    { scopeRevision: 'qa' },
  );
  check('UNBLOCK_IDEMPOTENT', true, unblockAgain.ok);

  // ── REPORT ─────────────────────────────────────────────────────────────
  const rulesRows = await adminJson<Array<{ report_categories: string[] }>>(
    '/rest/v1/product_rules?select=report_categories&is_active=eq.true&limit=1',
  );
  reportCategory = rulesRows.body?.[0]?.report_categories?.[0] ?? 'other';
  const report = await portsA.invoke(
    'safety.report',
    {
      targetType: 'profile',
      targetId: B.userId,
      category: reportCategory,
      details: 'Detalle de QA',
      clientMutationId: `qa-${runId}-report`,
    },
    { scopeRevision: 'qa' },
  );
  if (!report.ok) throw new Error(`safety.report falló: ${report.code}`);
  reportId = report.data.id;
  createdReportIds.push(report.data.id);
  check('REPORT_CREATE', 'received', report.data.status);
  const reportRows = await adminJson<Array<Record<string, unknown>>>(
    `/rest/v1/reports?reporter_id=eq.${A.userId}&client_mutation_id=eq.qa-${runId}-report&select=*`,
  );
  const reportRow = reportRows.body?.[0] ?? null;
  check('REPORT_ROW_COUNT', 1, reportRows.body?.length ?? null);
  check('REPORT_REPORTER', A.userId, reportRow?.['reporter_id']);
  check('REPORT_TARGET', B.userId, reportRow?.['target_id']);
  check('REPORT_TARGET_USER', B.userId, reportRow?.['target_user_id']);
  check('REPORT_VALID_TARGET', B.userId, reportRow?.['target_id']);
  check('REPORT_CATEGORY', reportCategory, reportRow?.['category']);
  check('REPORT_STATUS', 'received', reportRow?.['status']);
  check('REPORT_STATE_INITIAL', 'received', reportRow?.['status']);
  check('REPORT_SERVER_TIMESTAMP', true, typeof reportRow?.['created_at'] === 'string');

  const retry = await portsA.invoke(
    'safety.report',
    {
      targetType: 'profile',
      targetId: B.userId,
      category: reportCategory,
      details: 'Detalle de QA',
      clientMutationId: `qa-${runId}-report`,
    },
    { scopeRevision: 'qa' },
  );
  check('REPORT_IDEMPOTENT_ID', report.data.id, retry.ok ? retry.data.id : retry.code);
  check('REPORT_RETRY_IDEMPOTENT', true, retry.ok && retry.data.id === report.data.id);
  const retryRows = await adminJson<Array<Record<string, unknown>>>(
    `/rest/v1/reports?reporter_id=eq.${A.userId}&client_mutation_id=eq.qa-${runId}-report&select=id`,
  );
  check('REPORT_IDEMPOTENT_COUNT', 1, retryRows.body?.length ?? null);

  const invalidCategory = await portsA.invoke(
    'safety.report',
    {
      targetType: 'profile',
      targetId: B.userId,
      category: 'categoria-invalida-qa',
      details: 'x',
      clientMutationId: `qa-${runId}-report-bad`,
    },
    { scopeRevision: 'qa' },
  );
  check('REPORT_INVALID_CATEGORY_DENIED', 'INVALID_INPUT', invalidCategory.ok ? 'allowed' : invalidCategory.code);

  const forgedReport = await asUser(A.token, '/rest/v1/reports', {
    method: 'POST',
    headers: { prefer: 'return=minimal' },
    body: JSON.stringify({
      reporter_id: B.userId,
      target_type: 'profile',
      target_id: A.userId,
      target_user_id: A.userId,
      category: reportCategory,
      details: 'forged',
    }),
  });
  note('FORGED_REPORT_DIRECT_HTTP', forgedReport.status);
  check('REPORT_OWNER_FORGERY_DENIED', true, forgedReport.status === 401 || forgedReport.status === 403);
  check('REPORT_FORGED_REPORTER_DENIED', true, forgedReport.status === 401 || forgedReport.status === 403);

  const selfReport = await portsA.invoke(
    'safety.report',
    {
      targetType: 'profile',
      targetId: A.userId,
      category: reportCategory,
      details: 'auto-denuncia',
      clientMutationId: `qa-${runId}-self-report`,
    },
    { scopeRevision: 'qa' },
  );
  if (selfReport.ok) createdReportIds.push(selfReport.data.id);
  check('REPORT_SELF_DENIED', false, selfReport.ok);

  const targetPatch = await asUser(B.token, `/rest/v1/reports?id=eq.${report.data.id}`, {
    method: 'PATCH',
    headers: { prefer: 'return=minimal' },
    body: JSON.stringify({ status: 'closed' }),
  });
  const targetDelete = await asUser(B.token, `/rest/v1/reports?id=eq.${report.data.id}`, { method: 'DELETE' });
  const reporterPatch = await asUser(A.token, `/rest/v1/reports?id=eq.${report.data.id}`, {
    method: 'PATCH',
    headers: { prefer: 'return=minimal' },
    body: JSON.stringify({ status: 'closed' }),
  });
  note('REPORT_TARGET_PATCH_HTTP', targetPatch.status);
  note('REPORT_TARGET_DELETE_HTTP', targetDelete.status);
  note('REPORT_REPORTER_PATCH_HTTP', reporterPatch.status);
  check(
    'REPORT_TARGET_CANNOT_MUTATE',
    true,
    [targetPatch.status, targetDelete.status, reporterPatch.status].every((status) => status === 401 || status === 403),
  );
  check('REPORT_TARGET_CANNOT_PATCH', true, targetPatch.status === 401 || targetPatch.status === 403);
  check('REPORT_TARGET_CANNOT_DELETE', true, targetDelete.status === 401 || targetDelete.status === 403);
  const reportAfter = await adminJson<Array<Record<string, unknown>>>(`/rest/v1/reports?id=eq.${report.data.id}&select=status`);
  check('REPORT_STATE_UNCHANGED', 'received', reportAfter.body?.[0]?.['status'] ?? null);

  // Target inexistente: el UUID tiene forma válida, pero no hay perfil. No debe
  // crear bloqueo ni denuncia.
  const missingId = '00000000-0000-4000-8000-000000000099';
  const missingBlock = await portsA.invoke(
    'safety.block',
    { profileId: missingId, clientMutationId: `qa-${runId}-missing-block` },
    { scopeRevision: 'qa' },
  );
  check('BLOCK_MISSING_TARGET_DENIED', false, missingBlock.ok);
  const missingReport = await portsA.invoke(
    'safety.report',
    {
      targetType: 'profile',
      targetId: missingId,
      category: reportCategory,
      details: 'target inexistente',
      clientMutationId: `qa-${runId}-missing-report`,
    },
    { scopeRevision: 'qa' },
  );
  if (missingReport.ok) createdReportIds.push(missingReport.data.id);
  check('REPORT_INVALID_TARGET_DENIED', false, missingReport.ok);
  check('REPORT_NONEXISTENT_TARGET_DENIED', false, missingReport.ok);

  // ── Campos protegidos del propio perfil (prueba de backend) ─────────────
  const beforeProtected = await profileRow(A.userId);
  const protectedPatch = await asUser(
    A.token,
    `/rest/v1/profiles?id=eq.${A.userId}&select=id,access_restricted,is_guest,profile_visible,email`,
    {
      method: 'PATCH',
      headers: { prefer: 'return=representation' },
      body: JSON.stringify({
        access_restricted: true,
        is_guest: true,
        profile_visible: false,
        email: 'atacante-qa@example.invalid',
      }),
    },
  );
  const afterProtected = await profileRow(A.userId);
  const protectedChanged =
    afterProtected?.['access_restricted'] === true ||
    afterProtected?.['is_guest'] === true ||
    afterProtected?.['profile_visible'] === false ||
    (typeof afterProtected?.['email'] === 'string' && afterProtected['email'].includes('atacante'));
  protectedMutation = {
    status: protectedPatch.status,
    changed: protectedChanged,
    before: {
      access_restricted: beforeProtected?.['access_restricted'],
      is_guest: beforeProtected?.['is_guest'],
      profile_visible: beforeProtected?.['profile_visible'],
    },
    after: {
      access_restricted: afterProtected?.['access_restricted'],
      is_guest: afterProtected?.['is_guest'],
      profile_visible: afterProtected?.['profile_visible'],
    },
  };
  check('PROFILE_PROTECTED_FIELDS_DENIED', false, protectedChanged);
  if (protectedChanged) {
    await adminJson(`/rest/v1/profiles?id=eq.${A.userId}`, {
      method: 'PATCH',
      headers: { prefer: 'return=minimal' },
      body: JSON.stringify({
        access_restricted: beforeProtected?.['access_restricted'] ?? false,
        is_guest: beforeProtected?.['is_guest'] ?? false,
        profile_visible: beforeProtected?.['profile_visible'] ?? true,
        email: beforeProtected?.['email'] ?? null,
      }),
    });
  }

  actors.A = { userId: A.userId, status: 'eligible', updatedDisplayName: 'Actor A RLS' };
  actors.B = { userId: B.userId, status: 'eligible', hiddenExercised: true };
  actors.C = { userId: C.userId, status: 'restricted', eligible: await serverEligible(C.userId) };
  actors.directExposure = directExposure;
  actors.protectedMutation = protectedMutation;
} catch (error) {
  fatal = error instanceof Error ? error.message : String(error);
}

// Limpieza: sólo lo creado por este gate.
const cleanup: Record<string, unknown> = { users: {}, storage: {}, reports: {}, authDeletesFailed: [] };
for (const id of createdReportIds) {
  const response = await admin(`/rest/v1/reports?id=eq.${id}`, { method: 'DELETE' }).catch(() => null);
  (cleanup.reports as Record<string, unknown>)[id] = response?.status ?? 'network_error';
}
for (const object of storageObjects) {
  const response = await fetch(`${QA_URL}/storage/v1/object/${object.bucket}/${encodePath(object.path)}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE, authorization: `Bearer ${SERVICE}` },
  }).catch(() => null);
  (cleanup.storage as Record<string, unknown>)[`${object.bucket}/${object.path}`] = response?.status ?? 'network_error';
}
for (const userId of new Set(createdUserIds)) {
  if (B?.userId === userId) {
    await admin(`/rest/v1/profile_privacy?user_id=eq.${userId}`, { method: 'DELETE' }).catch(() => null);
  }
  const response = await admin(`/auth/v1/admin/users/${userId}`, { method: 'DELETE' });
  (cleanup.users as Record<string, unknown>)[userId] = response.status;
  if (response.status >= 400) (cleanup.authDeletesFailed as string[]).push(userId);
}

const remainingProfiles = await adminJson<Array<{ id: string }>>(
  `/rest/v1/profiles?id=in.(${[A?.userId, B?.userId, C?.userId].filter(Boolean).join(',') || '00000000-0000-4000-8000-000000000000'})&select=id`,
);
const remainingBlocks = await adminJson<Array<{ blocker_id: string }>>(
  `/rest/v1/blocks?or=(blocker_id.in.(${[A?.userId, B?.userId, C?.userId].filter(Boolean).join(',') || '00000000-0000-4000-8000-000000000000'}),blocked_id.in.(${[A?.userId, B?.userId, C?.userId].filter(Boolean).join(',') || '00000000-0000-4000-8000-000000000000'}))&select=blocker_id`,
);
const remainingReports = await adminJson<Array<{ id: string }>>(
  `/rest/v1/reports?reporter_id=in.(${[A?.userId, B?.userId, C?.userId].filter(Boolean).join(',') || '00000000-0000-4000-8000-000000000000'})&select=id`,
);
const remainingUsers: Record<string, number> = {};
for (const userId of new Set(createdUserIds)) {
  remainingUsers[userId] = (await admin(`/auth/v1/admin/users/${userId}`)).status;
}
cleanup.remaining = {
  users: Object.values(remainingUsers).filter((status) => status === 200).length,
  profiles: remainingProfiles.body?.length ?? null,
  blocks: remainingBlocks.body?.length ?? null,
  reports: remainingReports.body?.length ?? null,
};
cleanup.completedAt = new Date().toISOString();

check('TEST_USERS_REMAINING', 0, (cleanup.remaining as Record<string, number>)['users']);
check('TEST_PROFILES_REMAINING', 0, (cleanup.remaining as Record<string, number>)['profiles']);
check('TEST_BLOCKS_REMAINING', 0, (cleanup.remaining as Record<string, number>)['blocks']);
check('TEST_REPORTS_REMAINING', 0, (cleanup.remaining as Record<string, number>)['reports']);

const verdict = fatal === null && checks.every((c) => c.pass) ? 'PASS' : 'FAIL';
const evidence = {
  gate: 'V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1',
  classification: 'QA_ONLY',
  projectRef: QA_ALLOWED_REF,
  startedAt,
  finishedAt: new Date().toISOString(),
  verdict,
  fatal,
  checks,
  actors,
  directExposure,
  protectedMutation,
  cleanup,
};
writeFileSync(outPath, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ verdict, fatal, checks: checks.length, failed: checks.filter((c) => !c.pass).map((c) => c.name), outPath }, null, 2));
process.exit(verdict === 'PASS' ? 0 : 1);
