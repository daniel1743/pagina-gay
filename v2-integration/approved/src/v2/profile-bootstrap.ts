/**
 * Cliente del bootstrap de perfil — llama al endpoint de servidor
 * `POST /api/profile/bootstrap` con el bearer de la sesión.
 *
 * El navegador NUNCA crea la fila directamente ni ve una clave privilegiada.
 * El endpoint valida el bearer, deriva la identidad del token y crea el perfil
 * de forma idempotente con una credencial de servidor. Un 404 significa que
 * el endpoint no está desplegado: se informa `BACKEND_NOT_READY`, nunca éxito.
 */
import type { Confirmed, Result } from '@/contracts/models';
import { failure } from '@/contracts/runtime';
import { PROFILE_BOOTSTRAP_PATH } from '@/shared/profile-bootstrap-path';

export type ProfileBootstrapOptions = Readonly<{
  accessToken: string;
  /** Origen del endpoint. Cadena vacía = mismo origen. */
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}>;

const DEFAULT_TIMEOUT_MS = 15_000;

export async function bootstrapOwnProfile(options: ProfileBootstrapOptions): Promise<Result<Confirmed>> {
  if (typeof options.accessToken !== 'string' || options.accessToken.length === 0) return failure('AUTH_REQUIRED');

  const doFetch = options.fetchImpl ?? globalThis.fetch;
  const baseUrl = options.baseUrl ?? '';
  const timeoutMs =
    typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? Math.min(options.timeoutMs, 30_000)
      : DEFAULT_TIMEOUT_MS;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await doFetch(`${baseUrl}${PROFILE_BOOTSTRAP_PATH}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${options.accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({}),
      signal: controller.signal,
    });
  } catch {
    return failure('SERVICE_ERROR', true);
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 401) return failure('AUTH_REQUIRED');
  if (response.status === 403) return failure('FORBIDDEN');
  if (response.status === 404) return failure('BACKEND_NOT_READY');
  if (response.status === 503) return failure('BACKEND_NOT_READY');
  if (response.status >= 500) return failure('SERVICE_ERROR', true);
  if (!response.ok) return failure('SERVICE_ERROR');

  const body = (await response.json().catch(() => null)) as
    | { ok?: unknown; profileId?: unknown; count?: unknown }
    | null;
  if (body?.ok !== true || typeof body.profileId !== 'string' || body.count !== 1) return failure('NOT_CONFIRMED');
  return { ok: true, data: { confirmed: true } };
}
