/**
 * CREACIÓN ATÓMICA DE PUBLICACIÓN OPIN — POST /api/opin/create.
 *
 * Reutiliza el patrón atómico final de Codex (`a3a5ef21` en `rooms/route.ts`):
 * - El navegador nunca inserta directamente en `public.opin_posts`.
 * - Valida JWT contra Supabase Auth y comprueba `is_eligible`.
 * - Acepta únicamente texto (`1..1000`), `postId` (UUID) y `clientMutationId`.
 * - Adquiere lease atómico (`moderation_lock_acquire`) para `opin:<author_id>`.
 * - Hidrata publicaciones recientes (últimos 5 min) y ejecuta
 *   `evaluateMessageSafety(...)` antes de persistir.
 * - Persiste mediante RPC atómica `public.moderated_opin_insert(...)` que
 *   verifica propiedad + vigencia del lease (`FOR UPDATE` + `expires_at > clock_timestamp()`),
 *   garantiza idempotencia por `p_post_id` y ejecuta el `INSERT` en la misma
 *   transacción de base de datos.
 * - Sin dependencia de Firebase ni registro de contenido sensible en logs.
 */
import { evaluateMessageSafety, type ContextualMessageEntry } from '../moderation/index.ts';
import { isValidServiceRoleKey, readEnv } from '../photo/route.ts';
import { resolveRuntimeEnvironment } from '../../shared/runtime-environment.ts';
import { OPIN_CREATE_PATH } from '../../shared/opin-create-path.ts';

export { OPIN_CREATE_PATH };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_OPIN_CONTENT = 1000;

type Row = Record<string, unknown>;
type Actor = { id: string; is_anonymous?: boolean };
type Backend = { supabaseUrl: string; anonKey: string; serviceRoleKey: string };

const DENIED = (reason: string) =>
  json({ ok: false, code: 'BACKEND_NOT_READY', message: 'OPIN pendiente de habilitación.', reason, retryable: false }, 503);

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
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Row) : null;
}

function backendFromEnv(env: unknown): Backend | Response {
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
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  return { response, body };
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

function validInput(value: unknown): value is {
  postId: string;
  content: string;
  clientMutationId: string;
} {
  const row = recordOf(value);
  if (row === null) return false;
  const allowed = new Set(['postId', 'content', 'clientMutationId']);
  if (Object.keys(row).some((key) => !allowed.has(key))) return false;
  if (typeof row.postId !== 'string' || !UUID.test(row.postId)) return false;
  if (typeof row.content !== 'string' || row.content.trim().length === 0 || row.content.length > MAX_OPIN_CONTENT) return false;
  if (typeof row.clientMutationId !== 'string' || row.clientMutationId.trim().length < 8) return false;
  return true;
}

function contextRows(value: unknown): ContextualMessageEntry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = recordOf(item);
    const userId = typeof row?.author_id === 'string' ? row.author_id : null;
    const text = typeof row?.content === 'string' ? row.content : null;
    const createdAt = typeof row?.created_at === 'string' ? Date.parse(row.created_at) : NaN;
    return userId && text !== null && Number.isFinite(createdAt)
      ? [{ userId, roomId: 'opin:feed', text, createdAtMs: createdAt }]
      : [];
  });
}

function pgErrorCode(body: unknown): string | null {
  const row = recordOf(body);
  return typeof row?.code === 'string' ? row.code : null;
}

export async function handleOpinCreateRequest(
  request: Request,
  env: unknown = process.env,
): Promise<Response> {
  if (request.method !== 'POST') return fail('INVALID_INPUT', 'Método no permitido.', 405);

  const backend = backendFromEnv(env);
  if (backend instanceof Response) return backend;

  const token = bearer(request);
  if (!token) return fail('UNAUTHENTICATED', 'Inicia sesión para publicar en OPIN.', 401);

  const actor = await actorFromBearer(backend, token);
  if (!actor || actor.is_anonymous) return fail('UNAUTHENTICATED', 'Sesión inválida o expirada.', 401);

  const rawBody = await request.json().catch(() => null);
  if (!validInput(rawBody)) {
    return fail('INVALID_INPUT', 'Publicación inválida (solo texto entre 1 y 1000 caracteres y postId UUID).', 400);
  }

  // 1. Verificar elegibilidad del autor
  const elig = await requestJson(backend, '/rest/v1/rpc/is_eligible', token, {
    method: 'POST',
    body: JSON.stringify({ p_uid: actor.id }),
  });
  if (!elig.response.ok || elig.body !== true) {
    return fail('FORBIDDEN', 'Completa tu incorporación antes de publicar en OPIN.', 403);
  }

  // 2. Lease atómico de moderación (mismo mecanismo de Codex `a3a5ef21`)
  const ownerToken = globalThis.crypto?.randomUUID?.();
  if (!ownerToken) return fail('SERVICE_ERROR', 'No pudimos iniciar la validación de seguridad.', 503, true);
  const lockKey = `opin:${actor.id}`;
  const lockRes = await requestJson(
    backend,
    '/rest/v1/rpc/moderation_lock_acquire',
    ownerToken,
    { method: 'POST', body: JSON.stringify({ p_lock_key: lockKey, p_owner_token: ownerToken, p_ttl_seconds: 30 }) },
    true,
  );
  if (!lockRes.response.ok) return fail('SERVICE_ERROR', 'Servicio de moderación no disponible.', 503, true);
  if (lockRes.body !== true) return fail('RATE_LIMITED', 'Espera un momento antes de publicar nuevamente.', 429, true);

  try {
    // 3. Hidratar publicaciones recientes del autor (últimos 5 min)
    const sinceIso = new Date(Date.now() - 5 * 60_000).toISOString();
    const recentRes = await requestJson(
      backend,
      `/rest/v1/opin_posts?author_id=eq.${encodeURIComponent(actor.id)}&created_at=gte.${encodeURIComponent(sinceIso)}&select=author_id,content,created_at&order=created_at.desc&limit=6`,
      token,
      { method: 'GET' },
      true,
    );
    if (!recentRes.response.ok) {
      return fail('SERVICE_ERROR', 'No pudimos validar el historial reciente.', 503, true);
    }

    const moderation = evaluateMessageSafety({
      text: rawBody.content.trim(),
      userId: actor.id,
      roomId: 'opin:feed',
      nowMs: Date.now(),
      recentMessages: contextRows(recentRes.body),
    });

    if (moderation.decision === 'block') {
      return json(
        {
          ok: false,
          code: 'MODERATION_BLOCKED',
          message: moderation.userWarning ?? 'Tu publicación no cumple las normas de seguridad.',
          auditSummary: moderation.auditSummary,
          retryable: false,
        },
        422,
      );
    }

    // 4. Persistencia atómica: verificación de lease vigente + idempotencia + INSERT en misma transacción
    const insertRes = await requestJson(
      backend,
      '/rest/v1/rpc/moderated_opin_insert',
      ownerToken,
      {
        method: 'POST',
        body: JSON.stringify({
          p_lock_key: lockKey,
          p_owner_token: ownerToken,
          p_post_id: rawBody.postId,
          p_author_id: actor.id,
          p_content: rawBody.content.trim(),
        }),
      },
      true,
    );

    if (!insertRes.response.ok) {
      const code = pgErrorCode(insertRes.body);
      if (code === '55P03') {
        return fail('CONFLICT', 'La validación de seguridad expiró; vuelve a intentarlo.', 409, true);
      }
      if (code === '23505') {
        return fail('CONFLICT', 'Conflicto de idempotencia en la publicación.', 409, false);
      }
      if (code === '42501') {
        return fail('FORBIDDEN', 'No tienes permiso para publicar.', 403, false);
      }
      return fail('SERVICE_ERROR', 'No pudimos guardar tu publicación en OPIN.', 503, true);
    }

    const row = Array.isArray(insertRes.body) ? insertRes.body[0] : insertRes.body;
    if (!recordOf(row)) {
      return fail('SERVICE_ERROR', 'Respuesta inesperada al guardar la publicación.', 503, true);
    }
    return json({ ok: true, post: row }, 201);
  } finally {
    await requestJson(
      backend,
      '/rest/v1/rpc/moderation_lock_release',
      ownerToken,
      { method: 'POST', body: JSON.stringify({ p_lock_key: lockKey, p_owner_token: ownerToken }) },
      true,
    ).catch(() => {});
  }
}

export async function maybeHandleOpinCreateRequest(
  request: Request,
  env: unknown = process.env,
): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname !== OPIN_CREATE_PATH) return null;
  return handleOpinCreateRequest(request, env);
}
