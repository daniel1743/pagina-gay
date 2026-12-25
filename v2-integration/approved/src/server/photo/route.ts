/**
 * COMPOSICIÓN Y MONTAJE DEL ENDPOINT DE FOTO/REVEAL.
 *
 * Único punto que lee la clave de servicio. Se resuelve ANTES del SSR y sólo
 * para las dos rutas exactas del dominio; cualquier otra petición sigue su
 * camino. Nunca lanza: un fallo aquí no puede tumbar el resto de la aplicación.
 *
 * Los secretos llegan del host (`env` de Nitro/Cloudflare) o de `process.env`
 * (node). El manifiesto los declara `server-secret-store` y
 * `allowedInClient: false`; este módulo no se importa nunca desde el cliente.
 *
 * ENTORNO (`runtime-environment-v1`, `src/shared/runtime-environment.ts`):
 * Production es el valor por ausencia; el QA sólo se acepta con DOS llaves
 * explícitas (`RUNTIME_TARGET=qa` + `QA_ALLOWED_REF`) y con URL y clave `anon`
 * del MISMO proyecto. Un valor desconocido no cae a Production: deniega.
 */
import { createPhotoEndpoint } from './handler.ts';
import { matchPhotoRoute } from '../../shared/photo-endpoint-paths.ts';
import { decodeJwtPayload, resolveRuntimeEnvironment } from '../../shared/runtime-environment.ts';

export { PHOTO_ENDPOINT_PATHS, matchPhotoRoute } from '../../shared/photo-endpoint-paths.ts';

/** Motivos de denegación. Son clases de configuración, nunca secretos. */
export type PhotoDenialReason =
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

/**
 * El `reason` es diagnóstico de operación: dice qué clase de configuración
 * falta. No nombra refs, claves ni rutas, y nunca incluye material secreto.
 */
const DENIED = (reason: PhotoDenialReason) =>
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

/** El host puede exponer el entorno como mapa o como `process.env`. */
export function readEnv(env: unknown, ...names: string[]): string | undefined {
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

/**
 * Una clave mal puesta no degrada: se rechaza. `anon` aquí significaría actuar
 * sin privilegios (y fallar de forma confusa); una clave de OTRO proyecto
 * significaría firmar contra el proyecto equivocado.
 */
export function isValidServiceRoleKey(key: string, url: string): boolean {
  const payload = decodeJwtPayload(key);
  if (!payload || payload.role !== 'service_role') return false;
  if (typeof payload.ref !== 'string' || payload.ref.length === 0) return false;
  return url.includes(`${payload.ref}.supabase.co`);
}

/** Inyectable para pruebas; en el host se usan `fetch` global y sin log. */
export type PhotoRouteDeps = Readonly<{
  fetchImpl?: typeof fetch;
  log?: (event: Record<string, unknown>) => void;
}>;

export async function maybeHandlePhotoRequest(
  request: Request,
  env: unknown,
  deps: PhotoRouteDeps = {},
): Promise<Response | null> {
  let pathname: string;
  try {
    pathname = new URL(request.url).pathname;
  } catch {
    return null;
  }
  if (!matchPhotoRoute(pathname)) return null;

  // El objetivo y la URL los fija el host, jamás la petición.
  const anonKey = readEnv(env, 'VITE_SUPABASE_ANON_KEY', 'SUPABASE_ANON_KEY');
  if (!anonKey) return DENIED('key_missing');
  const resolution = resolveRuntimeEnvironment({
    target: readEnv(env, 'RUNTIME_TARGET'),
    qaAllowedRef: readEnv(env, 'QA_ALLOWED_REF'),
    url: readEnv(env, 'VITE_SUPABASE_URL', 'SUPABASE_URL'),
    anonKey,
  });
  if (!resolution.ok) return DENIED(resolution.reason);

  const serviceRoleKey = readEnv(env, 'SUPABASE_SERVICE_ROLE_KEY');
  if (!serviceRoleKey) return DENIED('service_role_key_missing');
  if (!isValidServiceRoleKey(serviceRoleKey, resolution.supabaseUrl)) return DENIED('service_role_key_rejected');

  try {
    const handler = createPhotoEndpoint({
      supabaseUrl: resolution.supabaseUrl,
      anonKey,
      serviceRoleKey,
      fetchImpl: deps.fetchImpl,
      log: deps.log,
    });
    return (await handler(request)) ?? null;
  } catch {
    // El handler ya es fail-closed; esto cubre un fallo de programación.
    return DENIED('unexpected_failure');
  }
}
