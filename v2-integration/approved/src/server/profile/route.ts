/**
 * COMPOSICIÓN Y MONTAJE DEL ENDPOINT DE BOOTSTRAP DE PERFIL.
 *
 * Mismo patrón que `/api/photo/*`: sólo la ruta exacta, entorno resuelto por
 * `runtime-environment-v1`, clave de servicio validada por `role` + `ref` y
 * jamás serializada al cliente. Cualquier otra petición sigue su camino.
 */
import { createProfileBootstrapEndpoint } from './handler.ts';
import { createProfileUpdateEndpoint } from './update-handler.ts';
import { isProfileBootstrapPath } from '../../shared/profile-bootstrap-path.ts';
import { isProfileUpdatePath } from '../../shared/profile-update-path.ts';
import { decodeJwtPayload, resolveRuntimeEnvironment } from '../../shared/runtime-environment.ts';

export type ProfileBootstrapDenialReason =
  | 'unknown_target'
  | 'qa_not_authorized'
  | 'url_missing'
  | 'url_mismatch'
  | 'key_missing'
  | 'key_malformed'
  | 'key_not_anon'
  | 'key_ref_mismatch'
  | 'service_role_key_missing'
  | 'service_role_key_rejected'
  | 'unexpected_failure';

const DENIED = (reason: ProfileBootstrapDenialReason) =>
  new Response(
    JSON.stringify({
      ok: false,
      code: 'BACKEND_NOT_READY',
      message: 'Función pendiente de habilitación.',
      reason,
      retryable: false,
    }),
    { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } },
  );

function readEnv(env: unknown, ...names: string[]): string | undefined {
  const record = (env ?? undefined) as Record<string, unknown> | undefined;
  for (const name of names) {
    const value = record?.[name];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  const procedure = typeof process !== 'undefined' ? process.env : undefined;
  for (const name of names) {
    const value = procedure?.[name];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

/** Misma regla que el runtime de foto: `service_role` y `ref` del mismo proyecto. */
function isValidServiceRoleKey(key: string, url: string): boolean {
  const payload = decodeJwtPayload(key);
  if (!payload || payload.role !== 'service_role') return false;
  if (typeof payload.ref !== 'string' || payload.ref.length === 0) return false;
  return url.includes(`${payload.ref}.supabase.co`);
}

export type ProfileBootstrapRouteDeps = Readonly<{
  fetchImpl?: typeof fetch;
  log?: (event: Record<string, unknown>) => void;
}>;

type ProfileBackend =
  | Readonly<{ ok: true; supabaseUrl: string; anonKey: string; serviceRoleKey: string }>
  | Readonly<{ ok: false; response: Response }>;

function resolveBackend(env: unknown): ProfileBackend {
  const anonKey = readEnv(env, 'VITE_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY');
  if (!anonKey) return { ok: false, response: DENIED('key_missing') };
  const resolution = resolveRuntimeEnvironment({
    target: readEnv(env, 'RUNTIME_TARGET'),
    qaAllowedRef: readEnv(env, 'QA_ALLOWED_REF'),
    url: readEnv(env, 'VITE_SUPABASE_URL', 'SUPABASE_URL'),
    anonKey,
  });
  if (!resolution.ok) return { ok: false, response: DENIED(resolution.reason) };

  const serviceRoleKey = readEnv(env, 'SUPABASE_SERVICE_ROLE_KEY');
  if (!serviceRoleKey) return { ok: false, response: DENIED('service_role_key_missing') };
  if (!isValidServiceRoleKey(serviceRoleKey, resolution.supabaseUrl)) {
    return { ok: false, response: DENIED('service_role_key_rejected') };
  }
  return { ok: true, supabaseUrl: resolution.supabaseUrl, anonKey, serviceRoleKey };
}

export async function maybeHandleProfileBootstrapRequest(
  request: Request,
  env: unknown,
  deps: ProfileBootstrapRouteDeps = {},
): Promise<Response | null> {
  let pathname: string;
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    return null;
  }
  if (!isProfileBootstrapPath(pathname)) return null;

  const backend = resolveBackend(env);
  if (!backend.ok) return backend.response;

  try {
    const handler = createProfileBootstrapEndpoint({
      supabaseUrl: backend.supabaseUrl,
      anonKey: backend.anonKey,
      serviceRoleKey: backend.serviceRoleKey,
      fetchImpl: deps.fetchImpl,
      log: deps.log,
    });
    return (await handler(request)) ?? null;
  } catch {
    return DENIED('unexpected_failure');
  }
}

export async function maybeHandleProfileUpdateRequest(
  request: Request,
  env: unknown,
  deps: ProfileBootstrapRouteDeps = {},
): Promise<Response | null> {
  let pathname: string;
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    return null;
  }
  if (!isProfileUpdatePath(pathname)) return null;

  const backend = resolveBackend(env);
  if (!backend.ok) return backend.response;

  try {
    const handler = createProfileUpdateEndpoint({
      supabaseUrl: backend.supabaseUrl,
      anonKey: backend.anonKey,
      serviceRoleKey: backend.serviceRoleKey,
      fetchImpl: deps.fetchImpl,
      log: deps.log,
    });
    return (await handler(request)) ?? null;
  } catch {
    return DENIED('unexpected_failure');
  }
}

/** Montaje único de las rutas de perfil (bootstrap + actualización). */
export async function maybeHandleProfileRequest(
  request: Request,
  env: unknown,
  deps: ProfileBootstrapRouteDeps = {},
): Promise<Response | null> {
  let pathname: string;
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    return null;
  }
  if (isProfileBootstrapPath(pathname)) return maybeHandleProfileBootstrapRequest(request, env, deps);
  if (isProfileUpdatePath(pathname)) return maybeHandleProfileUpdateRequest(request, env, deps);
  return null;
}
