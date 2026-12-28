/**
 * Adaptador cliente del dominio de foto.
 *
 * Lectura (`readBlurred`, `readOriginal`): bytes desde `/api/photo/*` con el
 * bearer de la sesión. El cliente nunca ve bucket, ruta ni URL firmada.
 *
 * Escritura (`getRules`, `beginUpload`, `upload`, `getOperation`, `activate`,
 * `cancel`): RPC del dominio + subida directa a Storage con el JWT del usuario.
 * La autorización es server-side: `auth.uid()` en los RPC y la política RLS del
 * bucket (`folder[1] = auth.uid()`). La clave de servicio NO existe aquí; el
 * cliente sólo recibe la ruta que `photo_begin_upload` generó y la usa para
 * escribir su propio objeto.
 *
 * Todo lo no implementado se delega al adaptador base, que en producción sigue
 * siendo `createUnavailablePorts()`. La composición queda POR DEBAJO del gate de
 * capacidad (`gatePorts`), así que un manifiesto no certificado sigue cortando
 * la operación con `BACKEND_NOT_READY`.
 */
import type { ErrorCode, Failure, PhotoOperation, PhotoPresentation, PhotoRules, Result } from '@/contracts/models';
import type { Operation, Ports, RequestContext } from '@/contracts/ports';
import { failure } from '@/contracts/runtime';
import { PHOTO_ENDPOINT_PATHS } from '@/shared/photo-endpoint-paths';

/**
 * Puente de sesión. Lo escribe el adaptador de `auth.getState` y por defecto
 * está vacío: sin token la operación devuelve `AUTH_REQUIRED`, nunca una
 * identidad inventada.
 */
let currentAccessToken: string | null = null;

export function setPhotoRuntimeAccessToken(token: string | null): void {
  currentAccessToken = token;
}

export function photoRuntimeAccessToken(): string | null {
  return currentAccessToken;
}

export type PhotoRuntimePortsOptions = Readonly<{
  /** Token de acceso de la sesión actual; `null` mientras no haya sesión. */
  accessToken: () => string | null;
  /** Origen del endpoint. Cadena vacía = mismo origen. */
  baseUrl?: string;
  /**
   * Proyecto Supabase para los RPC de escritura y la subida directa. Es
   * configuración pública (URL + clave anon); sin ella las mutaciones fallan
   * cerrado con `BACKEND_NOT_READY`.
   */
  supabase?: Readonly<{ url: string; anonKey: string }>;
  fetchImpl?: typeof fetch;
}>;

const ROUTE_BY_OPERATION = {
  'photo.readBlurred': PHOTO_ENDPOINT_PATHS.blur,
  'photo.readOriginal': PHOTO_ENDPOINT_PATHS.original,
} as const;

/** Operaciones de escritura servidas por RPC (`security definer`). */
const RPC_BY_OPERATION = {
  'photo.getRules': 'photo_get_rules',
  'photo.beginUpload': 'photo_begin_upload',
  'photo.getOperation': 'photo_get_operation',
  'photo.activate': 'photo_activate',
  'photo.cancel': 'photo_cancel',
} as const;

const PHOTO_ORIGINAL_BUCKET = 'profile-original';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_SEGMENT_RE = /^[A-Za-z0-9._-]+$/;

/** Códigos que el endpoint puede devolver; cualquier otro es `SERVICE_ERROR`. */
const KNOWN: ReadonlySet<string> = new Set<ErrorCode>([
  'AUTH_REQUIRED',
  'INVALID_INPUT',
  'NOT_FOUND',
  'FORBIDDEN',
  'ONBOARDING_REQUIRED',
  'BACKEND_NOT_READY',
  'PHOTO_PROCESSING',
  'PHOTO_FAILED',
  'PHOTO_VERSION_CHANGED',
  'CONFLICT',
]);

type Json = Record<string, unknown>;

function asObject(value: unknown): Json | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : null;
}

/** Traduce un error PostgREST (`P0001`) a un `Failure` del contrato. */
function mapDomainError(status: number, body: unknown): Failure {
  const record = asObject(body);
  const raw = typeof record?.['message'] === 'string' ? record['message'] : '';
  const code = raw.split(':')[0]?.trim() ?? '';

  switch (code) {
    case 'AUTH_REQUIRED': return failure('AUTH_REQUIRED');
    case 'ONBOARDING_REQUIRED': return failure('ONBOARDING_REQUIRED');
    case 'NOT_FOUND': return failure('NOT_FOUND');
    case 'FORBIDDEN': return failure('FORBIDDEN');
    case 'PHOTO_IN_PROGRESS': return failure('PHOTO_PROCESSING', true);
    case 'PHOTO_VERSION_CHANGED': return failure('PHOTO_VERSION_CHANGED');
    case 'CONFLICT': return failure('CONFLICT');
    case 'UPLOAD_NOT_FOUND': return failure('NOT_FOUND');
    case 'INVALID_MIME':
    case 'INVALID_SIZE':
    case 'INVALID_INPUT':
      return failure('INVALID_INPUT');
    default:
      // Un 5xx/red sí es reintentable; un 4xx desconocido no se convierte en éxito.
      return failure('SERVICE_ERROR', status === 0 || status >= 500);
  }
}

function mapPresentation(value: unknown): PhotoPresentation | null {
  const record = asObject(value);
  if (record === null) return null;
  if (record['kind'] === 'none') {
    return { kind: 'none', alt: typeof record['alt'] === 'string' ? record['alt'] : '', photoVersion: null };
  }
  if (record['kind'] !== 'blurred') return null;
  const photoVersion = record['photoVersion'];
  const handle = record['presentationHandle'];
  if (typeof photoVersion !== 'string' || typeof handle !== 'string') return null;
  const revealState = record['revealState'];
  return {
    kind: 'blurred',
    alt: typeof record['alt'] === 'string' ? record['alt'] : '',
    photoVersion,
    presentationHandle: handle,
    canRequestReveal: record['canRequestReveal'] === true,
    revealState: revealState === 'pending' || revealState === 'granted' || revealState === 'rejected' ? revealState : 'none',
    canOpenOriginal: record['canOpenOriginal'] === true,
  };
}

/**
 * Proyección ESTRICTA del VM a `PhotoOperation`. Deliberadamente no devuelve
 * `uploadBucket`, `uploadPath` ni `uploadToken`: la ruta de Storage no sale del
 * adaptador.
 */
function mapOperation(value: unknown): PhotoOperation | null {
  const record = asObject(value);
  if (record === null) return null;
  const operationId = record['operationId'];
  const photoVersion = record['photoVersion'];
  const state = record['state'];
  const allowed = ['pending_upload', 'processing', 'ready', 'failed', 'retired'];
  if (typeof operationId !== 'string' || typeof photoVersion !== 'string') return null;
  if (typeof state !== 'string' || !allowed.includes(state)) return null;
  const presentation = mapPresentation(record['presentation']);
  if (presentation === null) return null;

  const rawError = asObject(record['error']);
  const error: Failure | null = rawError === null
    ? null
    : failure(
        typeof rawError['code'] === 'string' && KNOWN.has(rawError['code']) ? (rawError['code'] as ErrorCode) : 'PHOTO_FAILED',
        false,
      );

  return {
    operationId,
    photoVersion,
    state: state as PhotoOperation['state'],
    presentation,
    error,
  };
}

function mapRules(value: unknown): PhotoRules | null {
  const record = asObject(value);
  if (record === null) return null;
  const revision = record['revision'];
  const recipeVersion = record['recipeVersion'];
  const mimeTypes = record['mimeTypes'];
  const maxBytes = record['maxBytes'];
  const minWidth = record['minWidth'];
  const minHeight = record['minHeight'];
  const maxPixels = record['maxPixels'];
  if (typeof revision !== 'string' || typeof recipeVersion !== 'string') return null;
  if (!Array.isArray(mimeTypes) || !mimeTypes.every((m) => typeof m === 'string')) return null;
  if (typeof maxBytes !== 'number' || typeof minWidth !== 'number' || typeof minHeight !== 'number' || typeof maxPixels !== 'number') return null;
  return { revision, recipeVersion, mimeTypes, maxBytes, minWidth, minHeight, maxPixels };
}

/**
 * Ruta de subida emitida por el servidor. Se valida forma y ausencia de
 * traversal antes de poner bytes en Storage; no se compone nunca en el cliente.
 */
function isSafeUploadPath(path: unknown): path is string {
  if (typeof path !== 'string' || path.length === 0 || path.length > 500) return false;
  if (path.includes('\\') || path.includes('\u0000')) return false;
  const segments = path.split('/');
  if (segments.length !== 3) return false;
  return segments.every((s) => SAFE_SEGMENT_RE.test(s) && s !== '.' && s !== '..') && UUID_RE.test(segments[0] ?? '');
}

function encodeObjectPath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/');
}

/**
 * Inicia el único procesador server-side después de `photo_activate` o en un
 * reintento explícito del usuario. Propaga fallos reales (`503`, `4xx`, error
 * definitivo de Sharp o red tras reintento breve) para que la UI no quede
 * atrapada en `processing` sin diagnóstico.
 */
async function triggerPhotoProcessing(
  baseUrl: string,
  operationId: string,
  token: string,
  doFetch: typeof fetch,
): Promise<Result<{ triggered: boolean }>> {
  if (baseUrl.length === 0) return { ok: true, data: { triggered: false } };
  const url = `${baseUrl.replace(/\/+$/, '')}/api/photo/process`;
  let lastFailure: Failure = failure('SERVICE_ERROR', true);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await doFetch(url, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ operationId }),
      });
      const parsed = (await response.json().catch(() => null)) as {
        ok?: unknown;
        code?: unknown;
        retryable?: unknown;
        outcome?: unknown;
      } | null;

      if (response.ok && parsed?.ok !== false) {
        return { ok: true, data: { triggered: true } };
      }

      const code = typeof parsed?.code === 'string' ? parsed.code : '';
      const retryable = typeof parsed?.retryable === 'boolean' ? parsed.retryable : response.status >= 500;

      if (code === 'BACKEND_NOT_READY' || (response.status === 503 && !retryable)) {
        return failure('BACKEND_NOT_READY', false);
      }
      if (response.status === 401 || code === 'AUTH_REQUIRED') {
        return failure('AUTH_REQUIRED', false);
      }
      if (response.status === 403 || code === 'FORBIDDEN') {
        return failure('FORBIDDEN', false);
      }
      if (response.status === 400 || code === 'INVALID_INPUT') {
        return failure('INVALID_INPUT', false);
      }
      if (parsed?.outcome === 'failed' || !retryable) {
        return failure('SERVICE_ERROR', false);
      }

      lastFailure = failure('SERVICE_ERROR', true);
    } catch {
      lastFailure = failure('SERVICE_ERROR', true);
    }
    if (attempt < 1) await new Promise<void>((resolve) => setTimeout(resolve, 400));
  }

  return lastFailure;
}

export function attachPhotoRuntimePorts(base: Ports, options: PhotoRuntimePortsOptions): Ports {
  const doFetch = options.fetchImpl ?? globalThis.fetch;
  const baseUrl = options.baseUrl ?? '';
  const supabase = options.supabase;

  const authorized = (): string | null => {
    const token = options.accessToken();
    return typeof token === 'string' && token.length > 0 ? token : null;
  };

  async function rpc(name: string, body: Json, token: string): Promise<{ ok: true; data: unknown } | { ok: false; failure: Failure }> {
    if (supabase === undefined) return { ok: false, failure: failure('BACKEND_NOT_READY') };
    let response: Response;
    try {
      response = await doFetch(`${supabase.url.replace(/\/+$/, '')}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: {
          apikey: supabase.anonKey,
          authorization: `Bearer ${token}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    } catch {
      return { ok: false, failure: failure('SERVICE_ERROR', true) };
    }
    if (!response.ok) {
      const parsed = await response.json().catch(() => null);
      return { ok: false, failure: mapDomainError(response.status, parsed) };
    }
    if (response.status === 204) return { ok: true, data: null };
    return { ok: true, data: await response.json().catch(() => null) };
  }

  async function uploadBytes(operationId: string, bytes: Blob, token: string): Promise<Result<PhotoOperation>> {
    if (supabase === undefined) return failure('BACKEND_NOT_READY');
    if (bytes.size < 1) return failure('INVALID_INPUT');

    // Idempotente: `photo_begin_upload` reutiliza la fila en vuelo y devuelve
    // la MISMA ruta canónica. No se guarda la ruta en el cliente entre llamadas.
    const begun = await rpc('photo_begin_upload', {
      p_byte_size: bytes.size,
      p_mime: bytes.type,
    }, token);
    if (!begun.ok) return begun.failure;

    const vm = asObject(begun.data);
    const issuedId = vm?.['operationId'];
    const bucket = vm?.['uploadBucket'];
    const path = vm?.['uploadPath'];
    if (typeof issuedId !== 'string' || issuedId !== operationId) return failure('CONFLICT');
    if (bucket !== PHOTO_ORIGINAL_BUCKET) return failure('BACKEND_NOT_READY');
    if (!isSafeUploadPath(path)) return failure('BACKEND_NOT_READY');

    let response: Response;
    try {
      response = await doFetch(
        `${supabase.url.replace(/\/+$/, '')}/storage/v1/object/${encodeURIComponent(PHOTO_ORIGINAL_BUCKET)}/${encodeObjectPath(path)}`,
        {
          method: 'POST',
          // Sin `x-upsert`: el bucket no concede UPDATE al cliente (sólo INSERT
          // dentro de su carpeta). Un reintento sobre la misma ruta recibe
          // `409 Duplicate`, que aquí es idempotencia, no error: los bytes ya
          // están donde `photo_activate` los exige.
          headers: {
            apikey: supabase.anonKey,
            authorization: `Bearer ${token}`,
            'content-type': bytes.type,
            'cache-control': 'max-age=0',
          },
          body: bytes,
        },
      );
    } catch {
      return failure('SERVICE_ERROR', true);
    }
    if (!response.ok) {
      if (response.status === 409) {
        // Reintento de la MISMA operación: el objeto ya existe en la ruta
        // emitida por el servidor.
      } else if (response.status === 400 && (await response.clone().text()).toLowerCase().includes('duplicate')) {
        // Variantes de Storage que reportan duplicado como 400.
      } else if (response.status === 401) return failure('AUTH_REQUIRED');
      else if (response.status === 403) return failure('FORBIDDEN');
      else if (response.status === 400 || response.status === 413) return failure('INVALID_INPUT');
      else return failure('SERVICE_ERROR', response.status >= 500);
    }

    const operation = mapOperation(vm);
    return operation === null ? failure('NOT_CONFIRMED') : { ok: true, data: operation };
  }

  return {
    subscribe: base.subscribe,
    async invoke(operation: Operation, input: never, context: RequestContext) {
      const route = ROUTE_BY_OPERATION[operation as keyof typeof ROUTE_BY_OPERATION];
      if (route !== undefined) {
        const token = authorized();
        if (token === null) return failure('AUTH_REQUIRED');
        if (context?.signal?.aborted) return failure('SESSION_CHANGED');

        const values = input as { presentationHandle?: unknown; photoVersion?: unknown; range?: unknown };
        if (typeof values.presentationHandle !== 'string' || typeof values.photoVersion !== 'string') {
          return failure('INVALID_INPUT');
        }
        const query = new URLSearchParams({ h: values.presentationHandle, v: values.photoVersion });
        const headers: Record<string, string> = { authorization: `Bearer ${token}` };
        if (operation === 'photo.readOriginal' && typeof values.range === 'string' && values.range.length > 0) {
          headers.range = values.range;
        }

        let response: Response;
        try {
          response = await doFetch(`${baseUrl}${route}?${query.toString()}`, { headers });
        } catch {
          return failure('SERVICE_ERROR', true);
        }
        if (context?.signal?.aborted) return failure('SESSION_CHANGED');

        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as { code?: unknown; retryable?: unknown } | null;
          const code = typeof body?.code === 'string' && KNOWN.has(body.code) ? (body.code as ErrorCode) : 'SERVICE_ERROR';
          return failure(code, body?.retryable === true);
        }

        try {
          const blob = await response.blob();
          if (blob.size === 0) return failure('NOT_CONFIRMED');
          return { ok: true, data: blob } as Result<never>;
        } catch {
          return failure('SERVICE_ERROR', true);
        }
      }

      if (operation === 'photo.upload') {
        const token = authorized();
        if (token === null) return failure('AUTH_REQUIRED');
        if (context?.signal?.aborted) return failure('SESSION_CHANGED');
        const values = input as { operationId?: unknown; bytes?: unknown };
        if (typeof values.operationId !== 'string') return failure('INVALID_INPUT');
        const bytes = values.bytes;
        if (!(bytes instanceof Blob) || bytes.size < 1 || bytes.size > 10_485_760) return failure('INVALID_INPUT');
        if (typeof bytes.type !== 'string' || bytes.type.length === 0) return failure('INVALID_INPUT');

        const result = await uploadBytes(values.operationId, bytes, token);
        if (context?.signal?.aborted) return failure('SESSION_CHANGED');
        return result as Result<never>;
      }

      const rpcName = RPC_BY_OPERATION[operation as keyof typeof RPC_BY_OPERATION];
      if (rpcName !== undefined) {
        const token = authorized();
        if (token === null) return failure('AUTH_REQUIRED');
        if (context?.signal?.aborted) return failure('SESSION_CHANGED');

        let body: Json;
        switch (operation) {
          case 'photo.getRules':
            body = {};
            break;
          case 'photo.beginUpload': {
            const values = input as { byteSize?: unknown; mimeType?: unknown };
            if (typeof values.byteSize !== 'number' || !Number.isSafeInteger(values.byteSize) || values.byteSize < 1) {
              return failure('INVALID_INPUT');
            }
            if (typeof values.mimeType !== 'string' || values.mimeType.length === 0) return failure('INVALID_INPUT');
            body = { p_byte_size: values.byteSize, p_mime: values.mimeType };
            break;
          }
          case 'photo.getOperation': {
            const values = input as { operationId?: unknown };
            if (typeof values.operationId !== 'string') return failure('INVALID_INPUT');
            body = { p_operation_id: values.operationId };
            break;
          }
          case 'photo.activate': {
            const values = input as { operationId?: unknown; expectedPhotoVersion?: unknown };
            if (typeof values.operationId !== 'string') return failure('INVALID_INPUT');
            const expected = values.expectedPhotoVersion;
            if (expected !== null && typeof expected !== 'string') return failure('INVALID_INPUT');
            body = {
              p_operation_id: values.operationId,
              p_expected_photo_version: expected,
              p_client_mutation_id: (input as { clientMutationId?: unknown }).clientMutationId ?? null,
            };
            break;
          }
          case 'photo.cancel': {
            const values = input as { operationId?: unknown };
            if (typeof values.operationId !== 'string') return failure('INVALID_INPUT');
            body = {
              p_operation_id: values.operationId,
              p_client_mutation_id: (input as { clientMutationId?: unknown }).clientMutationId ?? null,
            };
            break;
          }
          default:
            return failure('INVALID_INPUT');
        }

        const result = await rpc(rpcName, body, token);
        if (!result.ok) return result.failure;
        if (operation === 'photo.getRules') {
          const rules = mapRules(result.data);
          return rules === null ? failure('NOT_CONFIRMED') : ({ ok: true, data: rules } as Result<never>);
        }
        const mapped = mapOperation(result.data);
        if (mapped === null) return failure('NOT_CONFIRMED');
        const shouldTriggerProcess =
          mapped.state === 'processing' &&
          (operation === 'photo.activate' ||
            (operation === 'photo.getOperation' && (input as { retryProcess?: unknown })?.retryProcess === true));
        if (shouldTriggerProcess) {
          const processed = await triggerPhotoProcessing(baseUrl, mapped.operationId, token, doFetch);
          if (!processed.ok) return processed;
          if (processed.data.triggered) {
            const refreshed = await rpc('photo_get_operation', { p_operation_id: mapped.operationId }, token);
            if (refreshed.ok) {
              const latest = mapOperation(refreshed.data);
              if (latest !== null) return { ok: true, data: latest } as Result<never>;
            }
          }
        }
        return { ok: true, data: mapped } as Result<never>;
      }

      return base.invoke(operation, input, context);
    },
  } as Ports;
}
