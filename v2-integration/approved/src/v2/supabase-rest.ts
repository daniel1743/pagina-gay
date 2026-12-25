/**
 * Transporte REST mínimo del runtime V2 — PostgREST RPC con bearer real.
 *
 * Qué es: la única pieza que convierte una operación del contrato en una
 * llamada `POST /rest/v1/rpc/<fn>` autenticada con el access token de la
 * sesión. No hay SDK, ni cliente privilegiado, ni rutas inventadas.
 *
 * Reglas:
 *   - Entorno por `runtime-environment-v1` (Production por ausencia; QA exige
 *     dos llaves). Si la resolución falla, la operación devuelve
 *     `BACKEND_NOT_READY` sin tocar la red.
 *   - Sólo clave `anon` + bearer del usuario. La clave de servicio no existe
 *     en este módulo ni en ningún módulo que pueda acabar en el navegador.
 *   - Timeout acotado y cancelación por señal de scope. Un timeout o una red
 *     caída es `SERVICE_ERROR` retryable, nunca un éxito vacío.
 *   - Los códigos de dominio (`P0001`) se traducen a los códigos del contrato;
 *     un 4xx desconocido no se convierte en éxito.
 */
import type { Failure, Result } from '@/contracts/models';
import { failure } from '@/contracts/runtime';
import {
  resolveRuntimeEnvironment,
  type EnvironmentDenial,
  type EnvironmentInput,
  type RuntimeTarget,
} from '@/shared/runtime-environment';

export type SupabaseRestOptions = Readonly<{
  env: EnvironmentInput;
  fetchImpl?: typeof fetch;
  /** Tiempo máximo por RPC. Un valor mayor no se acepta: fail-closed. */
  timeoutMs?: number;
}>;

export type RestRequest = Readonly<{
  method: 'GET' | 'PATCH' | 'POST' | 'DELETE';
  /** Ruta PostgREST, siempre bajo `/rest/v1/`. No admite host ni esquema. */
  path: string;
  accessToken: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}>;

export type SupabaseRest = Readonly<{
  readonly configured: boolean;
  readonly target: RuntimeTarget | null;
  readonly denial: EnvironmentDenial | null;
  rpc<T>(
    name: string,
    body: Record<string, unknown>,
    accessToken: string,
    signal?: AbortSignal,
  ): Promise<Result<T>>;
  /** Petición REST autenticada (lectura/escritura de la propia fila). */
  request<T>(spec: RestRequest): Promise<Result<T>>;
}>;

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_TIMEOUT_MS = 30_000;

function recordOf(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Primer token del mensaje PostgREST: `POLICY_REQUIRED: ...` → `POLICY_REQUIRED`. */
function domainCodeOf(body: unknown): string {
  const record = recordOf(body);
  const code = typeof record?.['code'] === 'string' ? record['code'] : '';
  if (code.length > 0) return code;
  const message = typeof record?.['message'] === 'string' ? record['message'] : '';
  return message.split(':')[0]?.trim() ?? '';
}

/**
 * Traduce una respuesta PostgREST a un `Failure` del contrato. El orden importa:
 * primero el código de dominio del cuerpo (más específico), después el status.
 */
export function mapRestFailure(status: number, body: unknown): Failure {
  switch (domainCodeOf(body)) {
    case 'AUTH_REQUIRED':
      return failure('AUTH_REQUIRED');
    case 'POLICY_REQUIRED':
      return failure('POLICY_REQUIRED');
    case 'CONSENT_REQUIRED':
      return failure('CONSENT_REQUIRED');
    case 'ONBOARDING_REQUIRED':
      return failure('ONBOARDING_REQUIRED');
    case 'PHOTO_VERSION_CHANGED':
      return failure('PHOTO_VERSION_CHANGED');
    case 'BLOCKED':
      return failure('BLOCKED');
    case 'NOT_FOUND':
      return failure('NOT_FOUND');
    case 'FORBIDDEN':
      return failure('FORBIDDEN');
    case 'CONFLICT':
      return failure('CONFLICT');
    case 'INVALID_INPUT':
      return failure('INVALID_INPUT');
    default:
      break;
  }

  if (status === 401) return failure('AUTH_REQUIRED');
  if (status === 403) return failure('FORBIDDEN');
  if (status === 404 || status === 406) return failure('NOT_FOUND');
  if (status === 409) return failure('CONFLICT');
  if (status === 429) return failure('RATE_LIMITED', true);
  if (status >= 500) return failure('SERVICE_ERROR', true);
  if (status === 400 || status === 422) return failure('INVALID_INPUT');
  return failure('SERVICE_ERROR');
}

export function createSupabaseRest(options: SupabaseRestOptions): SupabaseRest {
  const resolution = resolveRuntimeEnvironment(options.env);
  const baseUrl = resolution.ok ? resolution.supabaseUrl : '';
  const anonKey = resolution.ok && typeof options.env.anonKey === 'string' ? options.env.anonKey : '';
  const doFetch = options.fetchImpl ?? globalThis.fetch;
  const requested = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timeoutMs = Number.isFinite(requested) && requested > 0 ? Math.min(requested, MAX_TIMEOUT_MS) : DEFAULT_TIMEOUT_MS;

  async function rpc<T>(
    name: string,
    body: Record<string, unknown>,
    accessToken: string,
    signal?: AbortSignal,
  ): Promise<Result<T>> {
    if (!resolution.ok) return failure('BACKEND_NOT_READY');
    if (typeof accessToken !== 'string' || accessToken.length === 0) return failure('AUTH_REQUIRED');
    if (signal?.aborted) return failure('SESSION_CHANGED');

    const controller = new AbortController();
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await doFetch(`${baseUrl}/rest/v1/rpc/${encodeURIComponent(name)}`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          authorization: `Bearer ${accessToken}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      const payload: unknown = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) return mapRestFailure(response.status, payload);
      if (signal?.aborted) return failure('SESSION_CHANGED');
      return { ok: true, data: payload as T };
    } catch {
      // Cancelación pedida por el scope ≠ cancelación por timeout.
      if (signal?.aborted) return failure('SESSION_CHANGED');
      return failure('SERVICE_ERROR', true);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  async function request<T>(spec: RestRequest): Promise<Result<T>> {
    if (!resolution.ok) return failure('BACKEND_NOT_READY');
    if (typeof spec.accessToken !== 'string' || spec.accessToken.length === 0) return failure('AUTH_REQUIRED');
    if (spec.signal?.aborted) return failure('SESSION_CHANGED');
    if (!spec.path.startsWith('/rest/v1/')) return failure('INVALID_INPUT');

    const controller = new AbortController();
    const onAbort = () => controller.abort();
    spec.signal?.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await doFetch(`${baseUrl}${spec.path}`, {
        method: spec.method,
        headers: {
          apikey: anonKey,
          authorization: `Bearer ${spec.accessToken}`,
          ...(spec.body === undefined ? {} : { 'content-type': 'application/json' }),
          ...(spec.headers ?? {}),
        },
        ...(spec.body === undefined ? {} : { body: JSON.stringify(spec.body) }),
        signal: controller.signal,
      });
      const payload: unknown = response.status === 204 ? null : await response.json().catch(() => null);
      if (!response.ok) return mapRestFailure(response.status, payload);
      if (spec.signal?.aborted) return failure('SESSION_CHANGED');
      return { ok: true, data: payload as T };
    } catch {
      if (spec.signal?.aborted) return failure('SESSION_CHANGED');
      return failure('SERVICE_ERROR', true);
    } finally {
      clearTimeout(timer);
      spec.signal?.removeEventListener('abort', onAbort);
    }
  }

  return {
    configured: resolution.ok,
    target: resolution.ok ? resolution.target : null,
    denial: resolution.ok ? null : resolution.reason,
    rpc,
    request,
  };
}
