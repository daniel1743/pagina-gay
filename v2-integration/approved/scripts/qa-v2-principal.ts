/**
 * `QA_ONLY` — evidencia viva de `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1`.
 *
 * Habla EXCLUSIVAMENTE con el proyecto QA (`lbabocnkvdxjuddbaarn`). No contiene
 * claves: las lee del archivo de entorno temporal que recibe por argumento.
 *
 * Crea actores desechables (dos elegibles, uno restringido y uno que no completó
 * la incorporación), recorre `rooms.list`, `rooms.listMessages` y `rooms.send`
 * con el MISMO adaptador que usa el navegador, comprueba persistencia,
 * idempotencia, actor falsificado y limpieza. No toca OPIN, chat privado ni
 * Premium.
 *
 * Uso:
 *   bun scripts/qa-v2-principal.ts <ruta/.env.qa-temp.local> <salida.json>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { QA_ALLOWED_REF } from '../src/shared/runtime-environment';
import { createSupabaseRest } from '../src/v2/supabase-rest';
import { attachOnboardingPorts, loadOnboardingSession } from '../src/v2/onboarding-ports';
import { createSupabaseAuthSession } from '../src/v2/auth/supabase-auth-session';
import { createMemorySessionVault } from '../src/v2/auth/session-vault';
import { createProfileBootstrapEndpoint } from '../src/server/profile/handler';
import { bootstrapOwnProfile } from '../src/v2/profile-bootstrap';
import { attachRoomsPorts } from '../src/v2/rooms-ports';
import { createUnavailablePorts } from '../src/contracts/runtime';
import { readFileSync as readFile } from 'node:fs';

const [envPath, outPath] = process.argv.slice(2);
if (!envPath || !outPath) {
  console.error('uso: bun scripts/qa-v2-principal.ts <env> <salida.json>');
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
const createdMessageIds: string[] = [];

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

function roomsPorts(session: ReturnType<typeof authSession>) {
  return attachRoomsPorts(createUnavailablePorts(), {
    rest,
    accessToken: () => session.getAccessToken(),
  });
}

async function registerAndSignIn(label: string): Promise<{
  email: string;
  userId: string;
  session: ReturnType<typeof authSession>;
  token: string;
}> {
  const email = `qa-principal-${runId}-${label}@chactivo.com`.toLowerCase();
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

  let upload: Response | null = null;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    upload = await fetch(`${QA_URL}/storage/v1/object/${encodeURIComponent(uploadBucket)}/${encodePath(uploadPath)}`, {
      method: 'POST',
      headers: { apikey: ANON, authorization: `Bearer ${token}`, 'content-type': 'image/png' },
      body: png,
    });
    if (upload.ok) break;
    if (upload.status < 500) break;
    await new Promise((resolve) => setTimeout(resolve, 750 * attempt));
  }
  if (upload === null || !upload.ok) throw new Error(`subida original falló: ${upload?.status ?? 'sin respuesta'}`);

  const activated = await rest.rpc<Record<string, unknown>>(
    'photo_activate',
    { p_operation_id: operationId, p_expected_photo_version: null, p_client_mutation_id: `qa-${runId}-act` },
    token,
  );
  if (!activated.ok) throw new Error(`photo_activate falló: ${activated.code}`);

  const blurred = readFile(new URL('../public/hero.jpg', import.meta.url));
  const blurredPath = `${userId}/${operationId}.jpg`;
  const derivative = await adminJson('/rest/v1/rpc/photo_set_derivative', {
    method: 'POST',
    body: JSON.stringify({ p_version_id: operationId, p_blurred_path: blurredPath, p_blurred_bytes: blurred.length }),
  });
  if (derivative.status !== 200 && derivative.status !== 204) {
    throw new Error(`photo_set_derivative falló: ${derivative.status}`);
  }
  storageObjects.push({ bucket: 'profile-blurred', path: blurredPath });
  let blurUpload: Response | null = null;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    blurUpload = await fetch(`${QA_URL}/storage/v1/object/profile-blurred/${encodePath(blurredPath)}`, {
      method: 'POST',
      headers: {
        apikey: SERVICE,
        authorization: `Bearer ${SERVICE}`,
        'content-type': 'image/jpeg',
        'x-upsert': 'true',
      },
      body: blurred,
    });
    if (blurUpload.ok) break;
    // 5xx/520 de Storage es transitorio; se reintenta el mismo objeto.
    if (blurUpload.status < 500) break;
    await new Promise((resolve) => setTimeout(resolve, 750 * attempt));
  }
  if (blurUpload === null || !blurUpload.ok) {
    throw new Error(`subida derivada falló: ${blurUpload?.status ?? 'sin respuesta'} ${(await blurUpload?.text())?.slice(0, 200) ?? ''}`);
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
  return { ...registered, ports, rooms: roomsPorts(registered.session), photoVersion, status: state.data.status };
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
let D: Awaited<ReturnType<typeof registerAndSignIn>> | null = null;
let sentMessageId: string | null = null;
let clientId = '';
let principalRoomId = 'principal';

try {
  A = await eligibleActor('a');
  B = await eligibleActor('b');
  C = await eligibleActor('c');
  D = await registerAndSignIn('d');

  const restrictC = await adminJson(`/rest/v1/profiles?id=eq.${C.userId}`, {
    method: 'PATCH',
    headers: { prefer: 'return=minimal' },
    body: JSON.stringify({ access_restricted: true }),
  });
  if (restrictC.status !== 204 && restrictC.status !== 200) throw new Error(`C no restringido: ${restrictC.status}`);
  check('C.RESTRICTED', false, await serverEligible(C.userId));
  check('D.INELIGIBLE', false, await serverEligible(D.userId));

  const roomsA = A.rooms;
  const roomsB = B.rooms;
  const roomsC = roomsPorts(C.session);
  const roomsD = roomsPorts(D.session);

  // ── Sustrato: una sola Principal activa/pública ──────────────────────────
  const activeRooms = await adminJson<Array<Record<string, unknown>>>(
    '/rest/v1/rooms?select=id,name,is_active,is_public&is_active=eq.true&is_public=eq.true',
  );
  const active = activeRooms.body ?? [];
  note('ACTIVE_PUBLIC_ROOMS', active);
  check('PRINCIPAL_EXISTS', true, active.some((r) => r['id'] === 'principal' && r['name'] === 'Principal'));
  check('ONLY_ONE_ACTIVE_PRINCIPAL', 1, active.filter((r) => r['id'] === 'principal').length);
  check('ONLY_ONE_ACTIVE_ROOM_FOR_LAUNCH', 1, active.length);
  principalRoomId = 'principal';

  // ── ROOMS.LIST ───────────────────────────────────────────────────────────
  const listA = await roomsA.invoke('rooms.list', { cursor: null, limit: 20 } as never, { scopeRevision: 'qa' });
  if (!listA.ok) throw new Error(`rooms.list falló: ${listA.code}`);
  const principal = listA.data.items.find((room) => room.id === principalRoomId);
  check('ROOMS_LIST_ELIGIBLE', true, principal !== undefined);
  check('ROOMS_LIST_PRINCIPAL_TITLE', 'Principal', principal?.title ?? null);
  check('ROOMS_LIST_CAN_READ', true, principal?.canRead ?? null);
  check('ROOMS_LIST_CAN_SEND', true, principal?.canSend ?? null);

  const listB = await roomsB.invoke('rooms.list', { cursor: null, limit: 20 } as never, { scopeRevision: 'qa' });
  check('ROOMS_LIST_ELIGIBLE_B', true, listB.ok && listB.data.items.some((r) => r.id === principalRoomId));

  const listC = await roomsC.invoke('rooms.list', { cursor: null, limit: 20 } as never, { scopeRevision: 'qa' });
  check('ROOMS_LIST_RESTRICTED_DENIED', 'ONBOARDING_REQUIRED', listC.ok ? 'allowed' : listC.code);
  const listD = await roomsD.invoke('rooms.list', { cursor: null, limit: 20 } as never, { scopeRevision: 'qa' });
  check('ROOMS_LIST_INELIGIBLE_DENIED', 'ONBOARDING_REQUIRED', listD.ok ? 'allowed' : listD.code);

  const signedOut = await rest.request<unknown>({
    method: 'GET',
    path: '/rest/v1/rooms?select=id&is_active=eq.true',
    accessToken: '',
  });
  check('ROOMS_LIST_SIGNED_OUT_DENIED', 'AUTH_REQUIRED', signedOut.ok ? 'allowed' : signedOut.code);

  // ── ROOMS.LISTMESSAGES ───────────────────────────────────────────────────
  const messagesA = await roomsA.invoke(
    'rooms.listMessages',
    { roomId: principalRoomId, cursor: null, limit: 50 } as never,
    { scopeRevision: 'qa' },
  );
  if (!messagesA.ok) throw new Error(`rooms.listMessages falló: ${messagesA.code}`);
  note('ROOMS_LIST_MESSAGES_COUNT_A', messagesA.data.items.length);
  check('ROOMS_LIST_MESSAGES_ELIGIBLE', true, messagesA.data.items.length > 0);
  check('ROOMS_LIST_MESSAGES_PRIVATE_DATA_NOT_EXPOSED', false, JSON.stringify(messagesA.data).includes('@'));
  check(
    'ROOMS_LIST_MESSAGES_NO_STORAGE_PATH',
    false,
    JSON.stringify(messagesA.data).includes('profile-original') || JSON.stringify(messagesA.data).includes('profile-blurred'),
  );
  check('ROOMS_LIST_MESSAGES_HAVE_AUTHOR', true, messagesA.data.items.every((m) => m.author.authorDisplayName.length > 0));
  check('ROOMS_LIST_MESSAGES_ROOM_ID', principalRoomId, messagesA.data.items[0]?.roomId ?? null);

  const messagesB = await roomsB.invoke(
    'rooms.listMessages',
    { roomId: principalRoomId, cursor: null, limit: 50 } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_LIST_MESSAGES_ELIGIBLE_B', true, messagesB.ok && messagesB.data.items.length > 0);

  const messagesC = await roomsC.invoke(
    'rooms.listMessages',
    { roomId: principalRoomId, cursor: null, limit: 50 } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_LIST_MESSAGES_RESTRICTED_DENIED', 'ONBOARDING_REQUIRED', messagesC.ok ? 'allowed' : messagesC.code);
  const messagesD = await roomsD.invoke(
    'rooms.listMessages',
    { roomId: principalRoomId, cursor: null, limit: 50 } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_LIST_MESSAGES_INELIGIBLE_DENIED', 'ONBOARDING_REQUIRED', messagesD.ok ? 'allowed' : messagesD.code);

  const unknownRoom = await roomsA.invoke(
    'rooms.listMessages',
    { roomId: 'qa-room-off-20261028222314', cursor: null, limit: 20 } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_LIST_MESSAGES_INACTIVE_ROOM_DENIED', 'NOT_FOUND', unknownRoom.ok ? 'allowed' : unknownRoom.code);

  // ── ROOMS.SEND ───────────────────────────────────────────────────────────
  clientId = crypto.randomUUID();
  const content = `Mensaje Principal QA ${runId}`;
  const sent = await roomsA.invoke(
    'rooms.send',
    {
      roomId: principalRoomId,
      content,
      clientId,
      clientMutationId: `qa-${runId}-principal-send`,
      mediaObjectId: null,
      replyToMessageId: null,
    } as never,
    { scopeRevision: 'qa' },
  );
  if (!sent.ok) throw new Error(`rooms.send falló: ${sent.code}`);
  sentMessageId = sent.data.id;
  createdMessageIds.push(sent.data.id);
  check('ROOMS_SEND_ELIGIBLE', true, sent.ok);
  check('ROOMS_SEND_ID_IS_CLIENT_ID', clientId, sent.data.id);
  check('ROOMS_SEND_AUTHOR', A.userId, sent.data.author.authorProfileId);
  check('ROOMS_SEND_ROOM', principalRoomId, sent.data.roomId);
  check('ROOMS_SEND_CONTENT', content, sent.data.content);
  check('ROOMS_SEND_IS_OWN', true, sent.data.isOwn);

  // Persistencia: B lo vuelve a leer desde la sala.
  const rereadB = await roomsB.invoke(
    'rooms.listMessages',
    { roomId: principalRoomId, cursor: null, limit: 100 } as never,
    { scopeRevision: 'qa' },
  );
  if (!rereadB.ok) throw new Error(`relectura B falló: ${rereadB.code}`);
  const persisted = rereadB.data.items.find((m) => m.id === sent.data.id);
  check('ROOMS_SEND_PERSISTED', true, persisted !== undefined);
  check('ROOMS_SEND_REREAD_CONTENT', content, persisted?.content ?? null);
  check('ROOMS_SEND_REREAD_AUTHOR', A.userId, persisted?.author.authorProfileId ?? null);
  check('ROOMS_SEND_REREAD_FROM_OTHER_ACTOR', true, persisted !== undefined && persisted.isOwn === false);

  // Idempotencia: mismo clientId, mismo payload -> misma fila.
  const retry = await roomsA.invoke(
    'rooms.send',
    {
      roomId: principalRoomId,
      content,
      clientId,
      clientMutationId: `qa-${runId}-principal-send-retry`,
      mediaObjectId: null,
      replyToMessageId: null,
    } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_SEND_RETRY_IDEMPOTENT', true, retry.ok && retry.data.id === sent.data.id);
  const sentRows = await adminJson<Array<{ id: string }>>(
    `/rest/v1/messages?id=eq.${sent.data.id}&select=id`,
  );
  check('ROOMS_SEND_ROW_COUNT_AFTER_RETRY', 1, sentRows.body?.length ?? null);

  // Un actor distinto no puede apropiarse del clientId de A.
  const foreignRetry = await roomsB.invoke(
    'rooms.send',
    {
      roomId: principalRoomId,
      content,
      clientId,
      clientMutationId: `qa-${runId}-principal-foreign`,
      mediaObjectId: null,
      replyToMessageId: null,
    } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_SEND_FOREIGN_CLIENT_ID_DENIED', 'CONFLICT', foreignRetry.ok ? 'allowed' : foreignRetry.code);

  // Actor falsificado por PostgREST directo.
  const forged = await asUser(A.token, '/rest/v1/messages', {
    method: 'POST',
    headers: { prefer: 'return=minimal' },
    body: JSON.stringify({
      id: crypto.randomUUID(),
      room_id: principalRoomId,
      author_id: B.userId,
      content: 'forged actor',
      message_type: 'text',
    }),
  });
  note('ROOMS_SEND_FORGED_DIRECT_HTTP', forged.status);
  check('ROOMS_SEND_FORGED_ACTOR_DENIED', true, forged.status === 401 || forged.status === 403);

  // Restringido e inelegible: el adaptador falla cerrado antes de escribir.
  const sendC = await roomsC.invoke(
    'rooms.send',
    {
      roomId: principalRoomId,
      content: 'no debería',
      clientId: crypto.randomUUID(),
      clientMutationId: `qa-${runId}-principal-c`,
      mediaObjectId: null,
      replyToMessageId: null,
    } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_SEND_RESTRICTED_DENIED', 'ONBOARDING_REQUIRED', sendC.ok ? 'allowed' : sendC.code);
  const sendD = await roomsD.invoke(
    'rooms.send',
    {
      roomId: principalRoomId,
      content: 'no debería',
      clientId: crypto.randomUUID(),
      clientMutationId: `qa-${runId}-principal-d`,
      mediaObjectId: null,
      replyToMessageId: null,
    } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_SEND_INELIGIBLE_DENIED', 'ONBOARDING_REQUIRED', sendD.ok ? 'allowed' : sendD.code);

  // Entradas inválidas.
  const empty = await roomsA.invoke(
    'rooms.send',
    {
      roomId: principalRoomId,
      content: '   ',
      clientId: crypto.randomUUID(),
      clientMutationId: `qa-${runId}-principal-empty`,
      mediaObjectId: null,
      replyToMessageId: null,
    } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_SEND_EMPTY_DENIED', 'INVALID_INPUT', empty.ok ? 'allowed' : empty.code);
  const noMutation = await roomsA.invoke(
    'rooms.send',
    {
      roomId: principalRoomId,
      content: 'x',
      clientId: crypto.randomUUID(),
      clientMutationId: '',
      mediaObjectId: null,
      replyToMessageId: null,
    } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_SEND_REQUIRES_CLIENT_MUTATION_ID', 'INVALID_INPUT', noMutation.ok ? 'allowed' : noMutation.code);
  const media = await roomsA.invoke(
    'rooms.send',
    {
      roomId: principalRoomId,
      content: 'x',
      clientId: crypto.randomUUID(),
      clientMutationId: `qa-${runId}-principal-media`,
      mediaObjectId: '00000000-0000-4000-8000-000000000001',
      replyToMessageId: null,
    } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_SEND_MEDIA_NOT_OPENED', 'INVALID_INPUT', media.ok ? 'allowed' : media.code);

  // Respuesta a un mensaje del mismo hilo.
  const reply = await roomsA.invoke(
    'rooms.send',
    {
      roomId: principalRoomId,
      content: `Respuesta QA ${runId}`,
      clientId: crypto.randomUUID(),
      clientMutationId: `qa-${runId}-principal-reply`,
      mediaObjectId: null,
      replyToMessageId: sent.data.id,
    } as never,
    { scopeRevision: 'qa' },
  );
  if (!reply.ok) throw new Error(`rooms.send reply falló: ${reply.code}`);
  createdMessageIds.push(reply.data.id);
  check('ROOMS_SEND_REPLY_SAME_ROOM', sent.data.id, reply.data.reply?.messageId ?? null);

  const missingReply = await roomsA.invoke(
    'rooms.send',
    {
      roomId: principalRoomId,
      content: 'x',
      clientId: crypto.randomUUID(),
      clientMutationId: `qa-${runId}-principal-missing-reply`,
      mediaObjectId: null,
      replyToMessageId: '00000000-0000-4000-8000-000000000099',
    } as never,
    { scopeRevision: 'qa' },
  );
  check('ROOMS_SEND_MISSING_REPLY_DENIED', 'INVALID_INPUT', missingReply.ok ? 'allowed' : missingReply.code);

  // ── Alcance: no se abre nada más ─────────────────────────────────────────
  const manifest = JSON.parse(readFile(new URL('../src/contracts/capabilities.json', import.meta.url), 'utf8')) as {
    features: Array<{ operation: string; available: boolean }>;
  };
  const unavailable = (prefix: string) =>
    manifest.features.filter((f) => f.operation.startsWith(prefix)).every((f) => f.available === false);
  check('PRINCIPAL_DOES_NOT_OPEN_PRIVATE_CHAT', true, unavailable('privateChat.'));
  check('PRINCIPAL_DOES_NOT_OPEN_OPIN', true, unavailable('opin.'));
  check('PRINCIPAL_DOES_NOT_OPEN_PREMIUM', true, unavailable('premium.'));

  actors.A = { userId: A.userId, status: 'eligible', messageId: sent.data.id };
  actors.B = { userId: B.userId, status: 'eligible', reread: persisted !== undefined };
  actors.C = { userId: C.userId, status: 'restricted', eligible: await serverEligible(C.userId) };
  actors.D = { userId: D.userId, status: 'ineligible', eligible: await serverEligible(D.userId) };
} catch (error) {
  fatal = error instanceof Error ? error.message : String(error);
}

// Limpieza: sólo lo creado por este gate.
const cleanup: Record<string, unknown> = { users: {}, storage: {}, messages: {}, authDeletesFailed: [] };
for (const id of createdMessageIds) {
  const response = await admin(`/rest/v1/messages?id=eq.${id}`, { method: 'DELETE' }).catch(() => null);
  (cleanup.messages as Record<string, unknown>)[id] = response?.status ?? 'network_error';
}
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
}

const ids = [A?.userId, B?.userId, C?.userId, D?.userId].filter(Boolean);
const inList = ids.length > 0 ? ids.join(',') : '00000000-0000-4000-8000-000000000000';
const remainingProfiles = await adminJson<Array<{ id: string }>>(`/rest/v1/profiles?id=in.(${inList})&select=id`);
const remainingMessages = await adminJson<Array<{ id: string }>>(
  `/rest/v1/messages?author_id=in.(${inList})&select=id&limit=100`,
);
const remainingUsers: Record<string, number> = {};
for (const userId of new Set(createdUserIds)) {
  remainingUsers[userId] = (await admin(`/auth/v1/admin/users/${userId}`)).status;
}
cleanup.remaining = {
  users: Object.values(remainingUsers).filter((status) => status === 200).length,
  profiles: remainingProfiles.body?.length ?? null,
  messages: remainingMessages.body?.length ?? null,
};
cleanup.completedAt = new Date().toISOString();

check('TEST_USERS_REMAINING', 0, (cleanup.remaining as Record<string, number>)['users']);
check('TEST_PROFILES_REMAINING', 0, (cleanup.remaining as Record<string, number>)['profiles']);
check('TEST_MESSAGES_REMAINING', 0, (cleanup.remaining as Record<string, number>)['messages']);

const verdict = fatal === null && checks.every((c) => c.pass) ? 'PASS' : 'FAIL';
const evidence = {
  gate: 'V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1',
  qaProjectRef: QA_ALLOWED_REF,
  startedAt,
  finishedAt: new Date().toISOString(),
  runId,
  principalRoomId,
  actors,
  checks,
  totals: {
    checks: checks.length,
    pass: checks.filter((c) => c.pass).length,
    fail: checks.filter((c) => !c.pass).length,
  },
  fatal,
  verdict,
  cleanup,
};

writeFileSync(outPath, `${JSON.stringify(evidence, null, 2)}\n`);
console.log(JSON.stringify({ verdict, checks: evidence.totals, fatal, output: outPath }, null, 2));
process.exit(verdict === 'PASS' ? 0 : 1);
