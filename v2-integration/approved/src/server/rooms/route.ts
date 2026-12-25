/**
 * ENVÍO DE MENSAJES DE SALA — POST /api/rooms/send.
 *
 * El navegador no escribe messages directamente. La identidad se obtiene del
 * bearer validado contra Auth, la elegibilidad y la sala se comprueban antes de
 * persistir, y la moderación determinista corre en este límite server-side.
 * La service role sólo vive aquí y nunca se serializa ni se registra.
 */
import { evaluateMessageSafety, type ContextualMessageEntry } from '../moderation/index.ts';
import { isValidServiceRoleKey, readEnv } from '../photo/route.ts';
import { resolveRuntimeEnvironment } from '../../shared/runtime-environment.ts';

export const ROOM_SEND_PATH = '/api/rooms/send' as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_CONTENT = 2000;
const MESSAGE_SELECT = 'id,room_id,author_id,content,message_type,media_path,created_at,deleted_at,reply_to_id,legacy_source,historical_author';

type Row = Record<string, unknown>;
type Actor = { id: string; is_anonymous?: boolean };
type Backend = { supabaseUrl: string; anonKey: string; serviceRoleKey: string };

const DENIED = (reason: string) => json({ ok: false, code: 'BACKEND_NOT_READY', message: 'Función pendiente de habilitación.', reason, retryable: false }, 503);

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function fail(code: string, message: string, status: number, retryable = false): Response {
  return json({ ok: false, code, message, retryable }, status);
}

function recordOf(value: unknown): Row | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Row : null;
}

function backendFromEnv(env: unknown): Backend | null | Response {
  const anonKey = readEnv(env, 'VITE_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY');
  if (!anonKey) return DENIED('key_missing');
  const resolution = resolveRuntimeEnvironment({
    target: readEnv(env, 'RUNTIME_TARGET', 'VITE_RUNTIME_TARGET'),
    qaAllowedRef: readEnv(env, 'QA_ALLOWED_REF'),
    url: readEnv(env, 'VITE_SUPABASE_URL', 'SUPABASE_URL'),
    anonKey,
  });
  if (!resolution.ok) return DENIED(resolution.reason);
  const serviceRoleKey = readEnv(env, 'SUPABASE_SERVICE_ROLE_KEY');
  if (!serviceRoleKey) return DENIED('service_role_key_missing');
  if (!isValidServiceRoleKey(serviceRoleKey, resolution.supabaseUrl)) return DENIED('service_role_key_rejected');
  return { supabaseUrl: resolution.supabaseUrl, anonKey, serviceRoleKey };
}

function bearer(request: Request): string | null {
  return /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1] ?? null;
}

function headerSet(apiKey: string, token: string, extra?: Record<string, string>): Headers {
  const headers = new Headers({ apikey: apiKey, authorization: `Bearer ${token}`, 'content-type': 'application/json' });
  for (const [key, value] of Object.entries(extra ?? {})) headers.set(key, value);
  return headers;
}

async function actorFromBearer(backend: Backend, token: string): Promise<Actor | null> {
  try {
    const response = await fetch(`${backend.supabaseUrl}/auth/v1/user`, {
      headers: { apikey: backend.anonKey, authorization: `Bearer ${token}` },
    });
    if (!response.ok) return null;
    const actor = recordOf(await response.json().catch(() => null));
    const id = typeof actor?.id === 'string' ? actor.id : null;
    return id && UUID.test(id) ? { id, is_anonymous: actor?.is_anonymous === true } : null;
  } catch {
    return null;
  }
}

async function readResponse(response: Response): Promise<unknown> {
  return response.status === 204 ? null : response.json().catch(() => null);
}

async function requestJson(
  backend: Backend,
  path: string,
  token: string,
  init: RequestInit = {},
  service = false,
): Promise<{ response: Response; body: unknown }> {
  const key = service ? backend.serviceRoleKey : backend.anonKey;
  const authorization = service ? backend.serviceRoleKey : token;
  const response = await fetch(`${backend.supabaseUrl}${path}`, {
    ...init,
    headers: headerSet(key, authorization, init.headers as Record<string, string> | undefined),
  });
  return { response, body: await readResponse(response) };
}

function validInput(value: unknown): value is {
  roomId: string; content: string; clientId: string; clientMutationId: string;
  mediaObjectId?: null; replyToMessageId?: string | null;
} {
  const row = recordOf(value);
  if (row === null) return false;
  const allowed = new Set(['roomId', 'content', 'clientId', 'clientMutationId', 'mediaObjectId', 'replyToMessageId']);
  if (Object.keys(row).some((key) => !allowed.has(key))) return false;
  if (typeof row.roomId !== 'string' || row.roomId.length === 0 || row.roomId.length > 120) return false;
  if (typeof row.content !== 'string' || row.content.trim().length === 0 || row.content.length > MAX_CONTENT) return false;
  if (typeof row.clientId !== 'string' || !UUID.test(row.clientId)) return false;
  if (typeof row.clientMutationId !== 'string' || row.clientMutationId.trim().length < 8) return false;
  if (row.mediaObjectId !== undefined && row.mediaObjectId !== null) return false;
  if (row.replyToMessageId !== undefined && row.replyToMessageId !== null &&
      (typeof row.replyToMessageId !== 'string' || !UUID.test(row.replyToMessageId))) return false;
  return true;
}

function contextRows(value: unknown): ContextualMessageEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = recordOf(item);
    const userId = typeof row?.author_id === 'string' ? row.author_id : null;
    const roomId = typeof row?.room_id === 'string' ? row.room_id : null;
    const text = typeof row?.content === 'string' ? row.content : null;
    const createdAt = typeof row?.created_at === 'string' ? Date.parse(row.created_at) : NaN;
    return userId && roomId && text !== null && Number.isFinite(createdAt)
      ? [{ userId, roomId, text, createdAtMs: createdAt }]
      : [];
  });
}

async function eligible(backend: Backend, token: string, uid: string): Promise<boolean | null> {
  try {
    const { response, body } = await requestJson(backend, '/rest/v1/rpc/is_eligible', token, {
      method: 'POST', body: JSON.stringify({ p_uid: uid }),
    });
    if (!response.ok) return null;
    return body === true;
  } catch {
    return null;
  }
}

type LockResult = { ok: true; ownerToken: string } | { ok: false; busy: boolean };

function newLockToken(): string | null {
  const token = globalThis.crypto?.randomUUID?.();
  return typeof token === 'string' && UUID.test(token) ? token : null;
}

async function acquireModerationLock(backend: Backend, lockKey: string): Promise<LockResult> {
  const ownerToken = newLockToken();
  if (ownerToken === null) return { ok: false, busy: false };
  try {
    const { response, body } = await requestJson(backend, '/rest/v1/rpc/moderation_lock_acquire', ownerToken, {
      method: 'POST', body: JSON.stringify({ p_lock_key: lockKey, p_owner_token: ownerToken, p_ttl_seconds: 30 }),
    }, true);
    if (!response.ok) return { ok: false, busy: false };
    return body === true ? { ok: true, ownerToken } : { ok: false, busy: true };
  } catch {
    return { ok: false, busy: false };
  }
}

async function releaseModerationLock(backend: Backend, lockKey: string, ownerToken: string): Promise<void> {
  try {
    await requestJson(backend, '/rest/v1/rpc/moderation_lock_release', ownerToken, {
      method: 'POST', body: JSON.stringify({ p_lock_key: lockKey, p_owner_token: ownerToken }),
    }, true);
  } catch {
    // The lease expires server-side if release cannot reach Supabase.
  }
}

export async function maybeHandleRoomSendRequest(request: Request, env: unknown): Promise<Response | null> {
  let pathname: string;
  try { pathname = new URL(request.url).pathname; } catch { return null; }
  if (pathname !== ROOM_SEND_PATH) return null;
  if (request.method !== 'POST') return fail('INVALID_INPUT', 'Método no permitido.', 405);

  const resolved = backendFromEnv(env);
  if (resolved === null || resolved instanceof Response) return resolved;
  const backend = resolved;
  const token = bearer(request);
  if (!token) return fail('AUTH_REQUIRED', 'Inicia sesión para continuar.', 401);
  const actor = await actorFromBearer(backend, token);
  if (!actor) return fail('AUTH_REQUIRED', 'Inicia sesión para continuar.', 401);
  if (actor.is_anonymous) return fail('FORBIDDEN', 'Se requiere una cuenta registrada.', 403);

  const input = await request.json().catch(() => null);
  if (!validInput(input)) return fail('INVALID_INPUT', 'Revisa el mensaje ingresado.', 422);
  const roomId = input.roomId;
  const replyToMessageId = input.replyToMessageId ?? null;

  const isEligible = await eligible(backend, token, actor.id);
  if (isEligible === null) return fail('SERVICE_ERROR', 'No se pudo comprobar tu acceso.', 503, true);
  if (!isEligible) return fail('ONBOARDING_REQUIRED', 'Completa tu incorporación para participar.', 403);

  const roomQuery = new URLSearchParams({
    select: 'id,is_active,is_public', id: `eq.${roomId}`, is_active: 'eq.true', is_public: 'eq.true', limit: '1',
  });
  const room = await requestJson(backend, `/rest/v1/rooms?${roomQuery.toString()}`, token, {}, true);
  if (!room.response.ok || !Array.isArray(room.body) || room.body.length !== 1) {
    return fail('NOT_FOUND', 'La sala no está disponible.', 404);
  }

  // Distributed lease: serializes context → moderation → insert for this user
  // and room across Vercel instances. It is intentionally server-only and has
  // a TTL so a crashed invocation cannot deadlock the conversation.
  const lockKey = `${roomId}:${actor.id}`;
  const lock = await acquireModerationLock(backend, lockKey);
  if (!lock.ok) {
    return lock.busy
      ? fail('CONFLICT', 'Hay otro envío en curso. Inténtalo de nuevo.', 409, true)
      : DENIED('moderation_lock_unavailable');
  }

  try {
    if (replyToMessageId !== null) {
      const replyQuery = new URLSearchParams({
        select: 'id', id: `eq.${replyToMessageId}`, room_id: `eq.${roomId}`, deleted_at: 'is.null', limit: '1',
      });
      const reply = await requestJson(backend, `/rest/v1/messages?${replyQuery.toString()}`, token, {}, true);
      if (!reply.response.ok || !Array.isArray(reply.body) || reply.body.length !== 1) {
        return fail('INVALID_INPUT', 'La respuesta ya no está disponible.', 422);
      }
    }

    const contextQuery = new URLSearchParams({
      select: 'author_id,room_id,content,created_at', room_id: `eq.${roomId}`, author_id: `eq.${actor.id}`,
      deleted_at: 'is.null', order: 'created_at.desc', limit: '6',
    });
    const context = await requestJson(backend, `/rest/v1/messages?${contextQuery.toString()}`, token, {}, true);
    if (!context.response.ok || !Array.isArray(context.body)) return fail('SERVICE_ERROR', 'No se pudo validar el mensaje.', 503, true);

    const safety = evaluateMessageSafety({
      roomId, userId: actor.id, text: input.content, recentMessages: contextRows(context.body),
    });
    if (!safety.allowed) return fail('BLOCKED', safety.userWarning ?? 'El mensaje no puede publicarse.', 422);

    const inserted = await requestJson(backend, '/rest/v1/rpc/moderated_message_insert', token, {
      method: 'POST',
      body: JSON.stringify({
        p_lock_key: lockKey,
        p_owner_token: lock.ownerToken,
        p_message_id: input.clientId,
        p_room_id: roomId,
        p_author_id: actor.id,
        p_content: input.content,
        p_reply_to_id: replyToMessageId,
      }),
    }, true);

    let body = inserted.body;
    if (!inserted.response.ok && inserted.response.status === 409) {
      const existingQuery = new URLSearchParams({
        select: MESSAGE_SELECT, id: `eq.${input.clientId}`, room_id: `eq.${roomId}`, author_id: `eq.${actor.id}`, limit: '1',
      });
      const existing = await requestJson(backend, `/rest/v1/messages?${existingQuery.toString()}`, token, {}, true);
      if (!existing.response.ok || !Array.isArray(existing.body) || existing.body.length !== 1) return fail('CONFLICT', 'El mensaje cambió y no pudo confirmarse.', 409);
      const row = recordOf(existing.body[0]);
      if (row === null || row.content !== input.content || (row.reply_to_id ?? null) !== replyToMessageId) {
        return fail('CONFLICT', 'El identificador de envío ya pertenece a otro mensaje.', 409);
      }
      body = existing.body;
    } else if (!inserted.response.ok) {
      return fail('SERVICE_ERROR', 'No se pudo enviar el mensaje.', 503, true);
    }

    if (!Array.isArray(body) || body.length !== 1) return fail('NOT_CONFIRMED', 'El servidor no confirmó el mensaje.', 503, true);
    return json({ ok: true, data: body[0] });
  } finally {
    await releaseModerationLock(backend, lockKey, lock.ownerToken);
  }
}

