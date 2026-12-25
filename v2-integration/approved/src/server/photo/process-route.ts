/**
 * Disparador autenticado del procesador de fotos.
 *
 * `photo_activate` deja la fila en `processing` y emite NOTIFY. Este endpoint
 * cubre el caso Vercel en el que no hay un worker permanente escuchando ese
 * canal. Sólo acepta el id de la operación, vuelve a leer la fila con
 * service_role, comprueba que pertenece al bearer y reutiliza el processor
 * certificado. No devuelve rutas, bytes ni coordenadas de Storage.
 */
import sharp from 'sharp';
import { resolveRuntimeEnvironment } from '../../shared/runtime-environment.ts';
import { isValidServiceRoleKey, readEnv } from './route.ts';
import { createSharpEngine } from './derivative/engine.ts';
import { processPhotoJob, type ProcessingOutcome } from './derivative/processor.ts';
import { createSupabaseJobStore, createSupabaseObjectStore } from './derivative/supabase-io.ts';

export const PHOTO_PROCESS_PATH = '/api/photo/process';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ProcessRouteDeps = Readonly<{
  fetchImpl?: typeof fetch;
  log?: (event: Record<string, unknown>) => void;
}>;

const activeJobs = new Map<string, Promise<ProcessingOutcome>>();

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}

function bearer(request: Request): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '');
  return match?.[1] ?? null;
}

async function actorFromBearer(
  request: Request,
  supabaseUrl: string,
  anonKey: string,
  fetchImpl: typeof fetch,
): Promise<string | null> {
  const token = bearer(request);
  if (token === null) return null;
  const response = await fetchImpl(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: anonKey, authorization: `Bearer ${token}` },
  });
  if (!response.ok) return null;
  const user = (await response.json().catch(() => null)) as { id?: unknown } | null;
  return typeof user?.id === 'string' && UUID_RE.test(user.id) ? user.id : null;
}

function publicOutcome(outcome: ProcessingOutcome): Record<string, unknown> {
  if (outcome.outcome === 'retryable') {
    return { ok: false, outcome: outcome.outcome, retryable: true, code: outcome.code };
  }
  if (outcome.outcome === 'failed') {
    return { ok: false, outcome: outcome.outcome, retryable: false, code: outcome.code };
  }
  return { ok: true, outcome: outcome.outcome };
}

async function runSingleFlight(versionId: string, run: () => Promise<ProcessingOutcome>): Promise<ProcessingOutcome> {
  const existing = activeJobs.get(versionId);
  if (existing) return existing;
  const pending = run();
  activeJobs.set(versionId, pending);
  try {
    return await pending;
  } finally {
    if (activeJobs.get(versionId) === pending) activeJobs.delete(versionId);
  }
}

export async function maybeHandlePhotoProcessRequest(
  request: Request,
  env: unknown,
  deps: ProcessRouteDeps = {},
): Promise<Response | null> {
  let pathname: string;
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    return null;
  }
  if (pathname !== PHOTO_PROCESS_PATH) return null;
  if (request.method !== 'POST') return json({ ok: false, code: 'METHOD_NOT_ALLOWED' }, 405);

  const fetchImpl = deps.fetchImpl ?? globalThis.fetch;
  const anonKey = readEnv(env, 'VITE_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY');
  const resolution = resolveRuntimeEnvironment({
    target: readEnv(env, 'RUNTIME_TARGET'),
    qaAllowedRef: readEnv(env, 'QA_ALLOWED_REF'),
    url: readEnv(env, 'VITE_SUPABASE_URL', 'SUPABASE_URL'),
    anonKey,
  });
  const serviceRoleKey = readEnv(env, 'SUPABASE_SERVICE_ROLE_KEY');
  if (!resolution.ok || !anonKey || !serviceRoleKey || !isValidServiceRoleKey(serviceRoleKey, resolution.supabaseUrl)) {
    return json({ ok: false, code: 'BACKEND_NOT_READY', retryable: false }, 503);
  }

  let actor: string | null;
  try {
    actor = await actorFromBearer(request, resolution.supabaseUrl, anonKey, fetchImpl);
  } catch {
    return json({ ok: false, code: 'AUTH_REQUIRED', retryable: false }, 401);
  }
  if (actor === null) return json({ ok: false, code: 'AUTH_REQUIRED', retryable: false }, 401);

  const body = (await request.json().catch(() => null)) as { operationId?: unknown } | null;
  const operationId = body?.operationId;
  if (typeof operationId !== 'string' || !UUID_RE.test(operationId)) {
    return json({ ok: false, code: 'INVALID_INPUT', retryable: false }, 400);
  }
  const versionId = operationId.toLowerCase();
  const config = { url: resolution.supabaseUrl, serviceRoleKey, fetchImpl } as const;
  const store = createSupabaseJobStore(config);

  let row;
  try {
    row = await store.loadVersion(versionId);
  } catch {
    return json({ ok: false, code: 'SERVICE_ERROR', retryable: true }, 503);
  }
  // No se revela si existe una operación de otra persona.
  if (row === null || row.profile_id.toLowerCase() !== actor.toLowerCase()) {
    return json({ ok: false, code: 'NOT_FOUND', retryable: false }, 404);
  }

  try {
    const outcome = await runSingleFlight(versionId, () => processPhotoJob(versionId, {
      store,
      objects: createSupabaseObjectStore(config),
      engine: createSharpEngine((bytes) => sharp(bytes, { failOn: 'error', limitInputPixels: 40_000_000 })),
      log: deps.log,
    }));
    const payload = publicOutcome(outcome);
    const status = outcome.outcome === 'retryable' ? 503 : outcome.outcome === 'failed' ? 422 : 200;
    return json(payload, status);
  } catch {
    return json({ ok: false, code: 'SERVICE_ERROR', retryable: true }, 503);
  }
}
