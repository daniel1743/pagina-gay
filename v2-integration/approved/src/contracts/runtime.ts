import type { AuthorVM, PhotoPresentation, CapabilityState, ErrorCode, Failure, Result,
  PushPermission, PushStatusVM, PushUiState } from './models.js';
import type { Ports } from './ports.js';

const messages: Record<ErrorCode, string> = {
  AUTH_PENDING: 'Comprobando sesión.', AUTH_REQUIRED: 'Inicia sesión para continuar.',
  ANONYMOUS_NOT_ALLOWED: 'Se requiere una cuenta registrada.', ONBOARDING_REQUIRED: 'Completa tu incorporación.',
  POLICY_REQUIRED: 'Revisa las condiciones vigentes.', FORBIDDEN: 'Contenido no disponible.',
  NOT_FOUND: 'Contenido no disponible.', INVALID_INPUT: 'Revisa los datos ingresados.',
  UNSUPPORTED: 'Esta función no está disponible.', BACKEND_NOT_READY: 'Función pendiente de habilitación.',
  CONSENT_REQUIRED: 'Se necesita una solicitud aceptada.', BLOCKED: 'Acción no disponible.',
  PUSH_PERMISSION_REQUIRED: 'Activa las notificaciones en tu navegador para continuar.',
  CONFLICT: 'El estado cambió. Actualiza antes de continuar.', RATE_LIMITED: 'Espera antes de volver a intentarlo.',
  PHOTO_PROCESSING: 'La foto se está procesando.', PHOTO_FAILED: 'No se pudo procesar la foto.',
  PHOTO_VERSION_CHANGED: 'La foto cambió. Actualiza la vista.', SESSION_CHANGED: 'La sesión cambió.',
  NOT_CONFIRMED: 'No se confirmó la operación.', SERVICE_ERROR: 'No se pudo completar la operación.'
};
export function failure(code: ErrorCode, retryable = false): Failure {
  return { ok: false, code, message: messages[code], retryable };
}
/** No caller is permitted to turn a malformed/false response into confirmed success. */
export function decodeResult<T>(value: unknown, validate: (data: unknown) => data is T): Result<T> {
  if (!value || typeof value !== 'object') return failure('NOT_CONFIRMED');
  const record = value as Record<string, unknown>;
  if (record.ok === true && 'data' in record) {
    try { if (validate(record.data)) return { ok: true, data: record.data }; } catch { /* fail closed */ }
    return failure('NOT_CONFIRMED');
  }
  if (record.ok === false && typeof record.code === 'string' && Object.hasOwn(messages, record.code)) {
    return failure(record.code as ErrorCode, record.retryable === true);
  }
  return failure('SERVICE_ERROR');
}
/**
 * Client-derived push state (design.2 proposal).
 * `permission` is a browser fact and is NEVER gated by backend certification.
 * The server contributes only preference/policy/subscription facts, so a valid
 * subscription never implies that every category is enabled.
 */
export function derivePushState(
  permission: PushPermission, status: PushStatusVM | null, localEndpoint: string | null
): PushUiState {
  if (permission === 'unsupported') return 'unsupported';
  if (permission === 'denied') return 'denied';
  if (permission === 'default') return 'default';
  if (!status) return 'granted';
  if (!status.pushEnabledByServer) return 'disabled_by_server';
  if (!status.pushEnabledByUser) return 'disabled_by_user';
  if (localEndpoint !== null && status.current !== null) return 'subscribed';
  if (localEndpoint !== null && status.current === null) return 'subscription_invalid';
  return 'granted';
}
export function canUse(feature: CapabilityState | undefined, entityAllowed: boolean): boolean {
  return feature?.classification === 'CERTIFIED_AVAILABLE' && feature.available === true
    && Boolean(feature.evidence) && entityAllowed;
}
function exactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}
export function isPhotoPresentation(value: unknown): value is PhotoPresentation {
  if (!value || typeof value !== 'object') return false;
  const p = value as Record<string, unknown>;
  if (typeof p.alt !== 'string') return false;
  if (p.kind === 'none') return p.photoVersion === null && exactKeys(p, ['kind', 'alt', 'photoVersion']);
  return p.kind === 'blurred' && typeof p.photoVersion === 'string' && p.photoVersion.length > 0
    && typeof p.presentationHandle === 'string' && p.presentationHandle.length > 0
    && typeof p.canRequestReveal === 'boolean' && typeof p.canOpenOriginal === 'boolean'
    && ['none', 'pending', 'granted', 'rejected'].includes(String(p.revealState))
    && (p.canOpenOriginal === false || p.revealState === 'granted')
    && exactKeys(p, ['kind', 'alt', 'photoVersion', 'presentationHandle', 'canRequestReveal', 'revealState', 'canOpenOriginal']);
}
/** Author fragments only; full post/comment validators must also validate their own fields. */
export function isAuthorVM(value: unknown): value is AuthorVM {
  if (!value || typeof value !== 'object') return false;
  const a = value as Record<string, unknown>;
  if (typeof a.authorDisplayName !== 'string' || !isPhotoPresentation(a.authorAvatarPresentation)
    || !['canonical', 'historical_snapshot'].includes(String(a.attribution))
    || !['canOpenAuthorProfile', 'canRequestPrivateChat', 'canStartPrivateChat'].every(key => typeof a[key] === 'boolean')) return false;
  if (a.authorProfileId === null) {
    return a.attribution === 'historical_snapshot' && a.canOpenAuthorProfile === false
      && a.canRequestPrivateChat === false && a.canStartPrivateChat === false;
  }
  return typeof a.authorProfileId === 'string' && a.authorProfileId.length > 0;
}
/** Scope revisions are host isolation, never server authorization or credentials. */
export async function runScoped<T>(
  expectedScope: string, currentScope: () => string, signal: AbortSignal | undefined,
  task: () => Promise<Result<T>>
): Promise<Result<T>> {
  if (signal?.aborted || expectedScope !== currentScope()) return failure('SESSION_CHANGED');
  let result: Result<T>;
  try { result = await task(); } catch { result = failure('SERVICE_ERROR', true); }
  if (signal?.aborted || expectedScope !== currentScope()) return failure('SESSION_CHANGED');
  return result;
}
/** Intentionally no SDK, network request, fixture, storage write or success response. */
export function createUnavailablePorts(): Ports {
  return {
    async invoke(_operation, _input, context) {
      return failure(context.signal?.aborted ? 'SESSION_CHANGED' : 'BACKEND_NOT_READY');
    },
    subscribe(_stream, _callbacks, context) {
      return failure(context.signal?.aborted ? 'SESSION_CHANGED' : 'BACKEND_NOT_READY');
    }
  };
}
export const EXPECTED_SUPABASE_URL = 'https://uvggszuvxdrdbaaedqyr.supabase.co';
/** Validation only. This neither creates a client nor certifies configuration/permissions. */
export function validatePublicEnvironment(url: string, anonKey: string): Result<{ url: string; anonKey: string }> {
  if (url !== EXPECTED_SUPABASE_URL || !anonKey || anonKey.includes('REPLACE_')) return failure('INVALID_INPUT');
  // Legacy project anon JWTs only in this manifest. Never accept a secret key or service-role JWT.
  const parts = anonKey.split('.');
  try {
    if (parts.length !== 3 || !parts[1]) return failure('INVALID_INPUT');
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.role !== 'anon' || payload.ref !== 'uvggszuvxdrdbaaedqyr') return failure('INVALID_INPUT');
    return { ok: true, data: { url, anonKey } };
  } catch { return failure('INVALID_INPUT'); }
}
