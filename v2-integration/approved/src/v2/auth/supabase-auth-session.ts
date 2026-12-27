/**
 * Adaptador de sesión de Supabase Auth — **cliente**, sin SDK.
 *
 * Qué es: la pieza que convierte credenciales en una sesión real (token de
 * acceso + token de refresco) y que mantiene ese par al día; además es el
 * **productor real** del bearer del runtime de foto.
 *
 * Qué NO es:
 *
 *   - No es una capa de autorización. `auth.getState` devuelve un estado de
 *     sesión; la elegibilidad la decide el servidor (`is_eligible`), y este
 *     adaptador no la inventa.
 *   - No concede capacidades: vive POR DEBAJO del gate de capacidad
 *     (`gatePorts`), así que mientras `capabilities.json` no certifique `auth.*`
 *     la aplicación nunca llega aquí. El adaptador no puede promocionarse solo.
 *   - No arranca solo: el manifiesto de entorno del contrato declara
 *     `autoConnect: false`, así que no hay red en el arranque. La restauración
 *     ocurre en la primera lectura de `auth.getState`.
 *
 * Reglas de seguridad, todas fail-closed:
 *
 *   1. Entorno por `runtime-environment-v1` (Production por ausencia; QA exige
 *      dos llaves). Si la resolución falla, el adaptador queda no configurado y
 *      toda operación devuelve `BACKEND_NOT_READY`, exactamente como hoy.
 *   2. Sólo clave `anon` del cliente. Nunca una clave privilegiada: además de no
 *      configurarse, cualquier token de sesión que no sea `role:"authenticated"`
 *      con `sub` igual al usuario se descarta (`NOT_CONFIRMED`).
 *   3. Token de acceso en memoria; sólo el de refresco se guarda (ver
 *      `session-vault.ts`).
 *   4. El estado nunca se inventa: sin red o con 5xx no se declara firmado ni
 *      cerrado, se declara desconocido (`SERVICE_ERROR` retryable).
 *
 * Las operaciones de recuperación (`auth.requestRecovery`,
 * `auth.completeRecovery`) viven aquí POR DEBAJO de `gatePorts`: el manifiesto
 * del contrato sigue declarando `callbackAllowlistConfigured: false` y
 * `capabilities.json` las mantiene fail-closed hasta certificar SMTP y la
 * allowlist de retorno en Supabase.
 */
import type { AuthSession, Confirmed, Failure, OnboardingState, RegistrationLegalIntent, Result } from '@/contracts/models';
import { failure } from '@/contracts/runtime';
import {
  decodeJwtPayload,
  resolveRuntimeEnvironment,
  type EnvironmentDenial,
  type RuntimeTarget,
} from '@/shared/runtime-environment';
import { setPhotoRuntimeAccessToken } from '@/v2/photo-ports';
import { defaultSessionVault, type SessionVault } from './session-vault';

/** Los cuatro cambios de estado que el puente del bearer debe distinguir. */
export type AuthEventKind = 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED' | 'SESSION_EXPIRED' | 'USER_SWITCHED';

export type AuthEvent = Readonly<{ kind: AuthEventKind; userId: string | null }>;

export type AuthListener = (event: AuthEvent) => void;

export type AuthEnvironment = Readonly<{
  target?: string | undefined;
  qaAllowedRef?: string | undefined;
  url?: string | undefined;
  anonKey?: string | undefined;
}>;

export type AuthTimers = Readonly<{
  setTimeout(handler: () => void, ms: number): unknown;
  clearTimeout(id: unknown): void;
}>;

/**
 * Estado real de incorporación que el adaptador pliega en la sesión. Lo produce
 * la capa de onboarding (`onboarding_get_state` + `is_eligible`); el adaptador
 * no lo inventa ni lo deduce.
 */
export type SessionHydration = Readonly<{
  onboarding: OnboardingState;
  status: Extract<AuthSession['status'], 'bootstrap' | 'eligible' | 'read_only' | 'blocked'>;
}>;

export type SupabaseAuthSessionOptions = Readonly<{
  env: AuthEnvironment;
  fetchImpl?: typeof fetch;
  vault?: SessionVault;
  now?: () => number;
  timers?: AuthTimers;
  /**
   * Hidrata la sesión con el estado real de incorporación/elegibilidad. Si no
   * se inyecta, el adaptador conserva el comportamiento anterior (`bootstrap`).
   */
  hydrate?: (accessToken: string) => Promise<Result<SessionHydration>>;
  /**
   * Alta idempotente del perfil propio en el servidor. Se ejecuta una vez por
   * identidad instalada; su fallo no cierra una sesión válida, pero un
   * `AUTH_REQUIRED` sí se propaga.
   */
  bootstrapProfile?: (accessToken: string) => Promise<Result<Confirmed>>;
  /**
   * Reconciliación server-side de la intención legal que viajó en Auth metadata
   * cuando el alta no tenía todavía sesión. Nunca recibe una versión del cliente.
   */
  reconcileRegistrationLegal?: (accessToken: string, pending: RegistrationLegalPending) => Promise<Result<Confirmed>>;
  /** URL de retorno opcional para `POST /auth/v1/recover` (por defecto `<origin>/restablecer`). */
  recoveryRedirectTo?: string | undefined;
}>;

export type RecoveryLinkError = 'expired' | 'invalid';

export type RecoveryRedirectState = Readonly<{
  isRecovery: boolean;
  linkError: RecoveryLinkError | null;
}>;

// AppProvider puede consumir y limpiar el fragmento antes de que ResetForm
// monte su efecto. Este valor vive sólo en memoria del módulo y se consume una
// vez; nunca persiste tokens ni datos del enlace en almacenamiento del cliente.
let pendingRecoveryLinkError: RecoveryLinkError | null = null;

export function consumePendingRecoveryLinkError(): RecoveryLinkError | null {
  const error = pendingRecoveryLinkError;
  pendingRecoveryLinkError = null;
  return error;
}

/**
 * Inspecciona el hash o query de retorno de GoTrue para detectar si corresponde
 * a una recuperación de contraseña o a un enlace vencido/inválido (`otp_expired`,
 * `access_denied`, `?recovery_error=...`). Función pura; no expone tokens.
 */
export function parseRecoveryRedirectParams(hash: string, search: string): RecoveryRedirectState {
  const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
  const queryParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const type = (hashParams.get('type') ?? queryParams.get('type') ?? '').toLowerCase();
  const explicit = (queryParams.get('recovery_error') ?? '').toLowerCase();
  const errorCode = (hashParams.get('error_code') ?? queryParams.get('error_code') ?? '').toLowerCase();
  const error = (hashParams.get('error') ?? queryParams.get('error') ?? '').toLowerCase();
  const description = (hashParams.get('error_description') ?? queryParams.get('error_description') ?? '').toLowerCase();

  if (explicit === 'expired' || errorCode === 'otp_expired' || description.includes('expired')) {
    return { isRecovery: true, linkError: 'expired' };
  }
  if (explicit === 'invalid' || error.length > 0 || errorCode.length > 0) {
    return { isRecovery: type === 'recovery' || explicit === 'invalid', linkError: 'invalid' };
  }
  return { isRecovery: type === 'recovery', linkError: null };
}

export type SupabaseAuthSession = Readonly<{
  /** `true` sólo si `runtime-environment-v1` resolvió URL y clave anon válidas. */
  readonly configured: boolean;
  readonly target: RuntimeTarget | null;
  /** Motivo de la denegación de entorno; `null` si está configurado. Nunca contiene claves. */
  readonly denial: EnvironmentDenial | null;
  /** Bearer de la sesión viva; `null` si no hay sesión. Vive sólo en memoria. */
  getAccessToken(): string | null;
  getState(): Promise<Result<AuthSession>>;
  signIn(email: string, password: string): Promise<Result<AuthSession>>;
  signUp(email: string, password: string, displayName: string, registrationLegal?: RegistrationLegalIntent): Promise<Result<{ confirmationRequired: boolean }>>;
  signOut(): Promise<Result<Confirmed>>;
  requestRecovery(email: string): Promise<Result<Confirmed>>;
  completeRecovery(password: string): Promise<Result<Confirmed>>;
  subscribe(listener: AuthListener): () => void;
}>;

type Phase = 'idle' | 'loading' | 'signed_out' | 'signed_in' | 'error';

type TokenSet = Readonly<{ accessToken: string; refreshToken: string; expiresIn: number; userId: string }>;

type HttpOutcome = Readonly<{ ok: boolean; status: number; body: unknown }> | null;

export type RegistrationLegalPending = Readonly<{
  schema: 1;
  nonce: string;
  adult: true;
  documents: readonly ['terms', 'privacy', 'community_policy'];
}>;

const REGISTRATION_LEGAL_METADATA_KEY = 'chactivo_registration_legal';

function recordOf(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export function parseRegistrationLegalPending(value: unknown): RegistrationLegalPending | null {
  const record = recordOf(value);
  if (record === null || record.schema !== 1 || record.adult !== true) return null;
  if (typeof record.nonce !== 'string' || record.nonce.trim().length < 16 || record.nonce.length > 200) return null;
  if (!Array.isArray(record.documents)) return null;
  const docs = [...record.documents].sort().join(',');
  if (docs !== 'community_policy,privacy,terms' || new Set(record.documents).size !== 3) return null;
  return {
    schema: 1,
    nonce: record.nonce,
    adult: true,
    documents: ['terms', 'privacy', 'community_policy'],
  };
}

function registrationNonce(): string {
  const randomUUID = globalThis.crypto?.randomUUID;
  if (typeof randomUUID === 'function') return randomUUID.call(globalThis.crypto);
  return `registration-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/** Se renueva antes de caducar, no cuando ya caducó. */
const REFRESH_MARGIN_MS = 60_000;
const MIN_REFRESH_DELAY_MS = 5_000;
/** Vida por defecto de un access token de GoTrue si el servidor no la declara. */
const DEFAULT_EXPIRES_IN_S = 3_600;

function errorCodeOf(body: unknown): string {
  if (!body || typeof body !== 'object') return '';
  const record = body as Record<string, unknown>;
  for (const key of ['error_code', 'code', 'error']) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return '';
}

/**
 * Traducción GoTrue → contrato. No inventa códigos: usa sólo los del contrato.
 * `email_not_confirmed` cae en `NOT_CONFIRMED` porque el contrato no tiene un
 * código propio para «confirma tu correo»; el mensaje no revela si la cuenta
 * existe en ningún caso distinto al que ya revela la respuesta del servidor.
 */
export function mapAuthFailure(status: number, body: unknown): Failure {
  const code = errorCodeOf(body);
  if (code === 'email_not_confirmed' || code === 'phone_not_confirmed') return failure('NOT_CONFIRMED');
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || status === 429) {
    return failure('RATE_LIMITED', true);
  }
  if (code === 'user_already_exists' || code === 'email_exists' || code === 'weak_password') return failure('INVALID_INPUT');
  if (status === 400 || status === 401 || status === 403 || status === 409 || status === 422) return failure('INVALID_INPUT');
  if (status >= 500) return failure('SERVICE_ERROR', true);
  return failure('SERVICE_ERROR');
}

/**
 * Valida el par de tokens que devuelve GoTrue. Una respuesta con forma rara,
 * sin usuario, o con un token que no sea una sesión de usuario
 * (`role:"authenticated"` y `sub` = usuario) se rechaza entera: preferimos no
 * tener sesión antes que tener una sesión que no es de esta persona.
 */
export function decodeSessionTokens(payload: unknown): TokenSet | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  const accessToken = typeof record.access_token === 'string' ? record.access_token : '';
  const refreshToken = typeof record.refresh_token === 'string' ? record.refresh_token : '';
  const user = record.user && typeof record.user === 'object' ? (record.user as Record<string, unknown>) : null;
  const userId = user && typeof user.id === 'string' ? user.id : '';
  const rawExpires = record.expires_in;
  const expiresIn = typeof rawExpires === 'number' && Number.isFinite(rawExpires) && rawExpires > 0 ? rawExpires : DEFAULT_EXPIRES_IN_S;
  if (accessToken.length === 0 || refreshToken.length === 0 || userId.length === 0) return null;
  const claims = decodeJwtPayload(accessToken);
  if (!claims) return null;
  if (claims.role !== 'authenticated') return null;
  if (typeof claims.sub !== 'string' || claims.sub !== userId) return null;
  return { accessToken, refreshToken, expiresIn, userId };
}

/**
 * GoTrue returns signup-confirmation sessions in the URL fragment. Read them
 * once, validate the JWT shape, persist only the refresh token, and scrub the
 * fragment before the app renders. This also works when the project redirects
 * to its configured Site URL instead of the optional `/auth/callback` route.
 */
function redirectTokens(): TokenSet | null {
  if (typeof window === 'undefined' || !window.location.hash) return null;
  const recovery = parseRecoveryRedirectParams(window.location.hash, window.location.search);
  if (recovery.linkError !== null) pendingRecoveryLinkError = recovery.linkError;
  const params = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  const hasAuthResult = accessToken !== null || refreshToken !== null || params.has('error');
  if (!hasAuthResult) return null;
  try {
    window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
  } catch {
    // The tokens are still validated below; failing to scrub is not a reason to
    // grant a session or crash the application.
  }
  if (!accessToken || !refreshToken) return null;
  const claims = decodeJwtPayload(accessToken);
  if (typeof claims?.sub !== 'string' || claims.sub.length === 0) return null;
  const expiresIn = Number(params.get('expires_in') ?? DEFAULT_EXPIRES_IN_S);
  return decodeSessionTokens({
    access_token: accessToken,
    refresh_token: refreshToken,
    expires_in: Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : DEFAULT_EXPIRES_IN_S,
    user: { id: claims.sub },
  });
}

const defaultTimers: AuthTimers = {
  setTimeout: (handler, ms) => globalThis.setTimeout(handler, ms),
  clearTimeout: (id) => globalThis.clearTimeout(id as ReturnType<typeof globalThis.setTimeout>),
};

export function createSupabaseAuthSession(options: SupabaseAuthSessionOptions): SupabaseAuthSession {
  const resolution = resolveRuntimeEnvironment(options.env);
  const configured = resolution.ok;
  const baseUrl = resolution.ok ? resolution.supabaseUrl : '';
  const anonKey = resolution.ok && typeof options.env.anonKey === 'string' ? options.env.anonKey : '';
  const doFetch = options.fetchImpl ?? globalThis.fetch;
  const now = options.now ?? (() => Date.now());
  /**
   * La caja se resuelve en el primer uso, no al importar: en el estado que hoy
   * se despliega (sin entorno resuelto) el módulo no debe tocar el
   * almacenamiento del navegador ni una vez.
   */
  let resolvedVault: SessionVault | null = options.vault ?? null;
  const vault = (): SessionVault => {
    if (resolvedVault === null) resolvedVault = defaultSessionVault();
    return resolvedVault;
  };
  const timers = options.timers ?? defaultTimers;

  let phase: Phase = 'idle';
  /** Token de acceso de la sesión viva. Vive sólo en memoria. */
  let accessToken: string | null = null;
  let expiresAt = 0;
  let userId: string | null = null;
  /** Cambia sólo cuando cambia la IDENTIDAD, no en cada renovación. */
  let scope = 'session-anon-0';
  let generation = 0;
  let refreshTimer: unknown = null;
  let restoreInFlight: Promise<void> | null = null;
  let refreshInFlight: Promise<Result<AuthSession>> | null = null;
  /** Estado real de incorporación de la identidad viva; `null` = aún no medido. */
  let hydrated: SessionHydration | null = null;
  let hydrationInFlight: Promise<Result<AuthSession>> | null = null;
  let hydrationGeneration = -1;
  let bootstrapGeneration = -1;
  let bootstrapInFlight: Promise<Result<Confirmed> | null> | null = null;
  let registrationLegalGeneration = -1;
  let registrationLegalInFlight: Promise<Result<Confirmed> | null> | null = null;
  const listeners = new Set<AuthListener>();

  function emit(kind: AuthEventKind, who: string | null): void {
    if (listeners.size === 0) return;
    const event: AuthEvent = { kind, userId: who };
    for (const listener of [...listeners]) {
      try {
        listener(event);
      } catch {
        // Un oyente roto no puede tumbar la sesión ni impedir el siguiente aviso.
      }
    }
  }

  function snapshot(): AuthSession {
    if (phase === 'signed_in' && userId !== null) {
      return {
        status: hydrated?.status ?? 'bootstrap',
        ownProfileId: userId,
        scopeRevision: scope,
        onboarding: hydrated?.onboarding ?? null,
      };
    }
    return { status: phase === 'error' ? 'error' : 'signed_out', ownProfileId: null, scopeRevision: scope, onboarding: null };
  }

  function clearTimer(): void {
    if (refreshTimer !== null) {
      timers.clearTimeout(refreshTimer);
      refreshTimer = null;
    }
  }

  function schedule(expiresIn: number): void {
    clearTimer();
    const delay = Math.max(MIN_REFRESH_DELAY_MS, expiresIn * 1_000 - REFRESH_MARGIN_MS);
    refreshTimer = timers.setTimeout(() => {
      refreshTimer = null;
      void refresh();
    }, delay);
  }

  /**
   * Único punto que instala una sesión. Escritura del bearer y emisión del
   * aviso ocurren en la misma sección crítica: un oyente nunca puede ver un
   * token que no corresponda al evento.
   */
  function install(tokens: TokenSet, kind: AuthEventKind | null): AuthSession {
    const previousUser = userId;
    userId = tokens.userId;
    accessToken = tokens.accessToken;
    expiresAt = now() + tokens.expiresIn * 1_000;
    if (kind !== 'TOKEN_REFRESHED') {
      generation += 1;
      hydrated = null;
      bootstrapGeneration = -1;
      registrationLegalGeneration = -1;
    }
    scope = `session-${tokens.userId}-${generation}`;
    vault().write({ v: 1, userId: tokens.userId, refreshToken: tokens.refreshToken });
    setPhotoRuntimeAccessToken(tokens.accessToken);
    phase = 'signed_in';
    schedule(tokens.expiresIn);
    if (kind !== null) {
      const switched = previousUser !== null && previousUser !== tokens.userId;
      emit(kind === 'SIGNED_IN' && switched ? 'USER_SWITCHED' : kind, tokens.userId);
    }
    return snapshot();
  }

  /** Único punto que suelta una sesión: invalida la generación y vacía el bearer. */
  function clearSession(kind: AuthEventKind | null): void {
    clearTimer();
    accessToken = null;
    expiresAt = 0;
    userId = null;
    generation += 1;
    hydrated = null;
    bootstrapGeneration = -1;
    registrationLegalGeneration = -1;
    scope = `session-anon-${generation}`;
    vault().clear();
    setPhotoRuntimeAccessToken(null);
    phase = 'signed_out';
    if (kind !== null) emit(kind, null);
  }

  async function request(
    path: string,
    init: Readonly<{ method: string; body?: unknown; bearer?: string | null }>,
  ): Promise<HttpOutcome> {
    const headers: Record<string, string> = { apikey: anonKey, 'content-type': 'application/json' };
    if (init.bearer) headers.authorization = `Bearer ${init.bearer}`;
    try {
      const response = await doFetch(`${baseUrl}${path}`, {
        method: init.method,
        headers,
        ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      });
      const body: unknown = await response.json().catch(() => null);
      return { ok: response.ok, status: response.status, body };
    } catch {
      // Red caída o cuerpo ilegible: no se sabe nada, y «no se sabe» no es «cerrado».
      return null;
    }
  }

  /**
   * Restauración: el token de refresco guardado se **canjea** contra el
   * servidor. Canjearlo es la validación — no se confía en el almacenamiento.
   */
  async function restore(): Promise<void> {
    const redirect = redirectTokens();
    if (redirect !== null) {
      install(redirect, 'SIGNED_IN');
      return;
    }
    const stored = vault().read();
    if (stored === null) {
      phase = 'signed_out';
      return;
    }
    const gen = generation;
    const outcome = await request('/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      body: { refresh_token: stored.refreshToken },
    });
    if (gen !== generation) return;
    if (outcome === null || outcome.status >= 500) {
      // No se puede comprobar: se conserva lo guardado y se declara desconocido.
      phase = 'error';
      return;
    }
    if (!outcome.ok) {
      clearSession('SESSION_EXPIRED');
      return;
    }
    const tokens = decodeSessionTokens(outcome.body);
    if (tokens === null) {
      clearSession('SESSION_EXPIRED');
      return;
    }
    install(tokens, 'SIGNED_IN');
  }

  async function ensureRestored(): Promise<void> {
    if (phase !== 'idle') {
      if (restoreInFlight !== null) await restoreInFlight;
      return;
    }
    phase = 'loading';
    const run = restore().catch(() => {
      phase = 'error';
    });
    restoreInFlight = run.finally(() => {
      restoreInFlight = null;
    });
    await restoreInFlight;
  }

  /**
   * Renovación con **una sola petición en vuelo**: el refresh token rota en cada
   * uso, así que dos renovaciones simultáneas con el mismo token harían que la
   * segunda pareciera inválida y cerraría una sesión que estaba sana.
   */
  async function refresh(): Promise<Result<AuthSession>> {
    if (!configured) return failure('BACKEND_NOT_READY');
    if (refreshInFlight !== null) return refreshInFlight;
    const stored = vault().read();
    if (stored === null) {
      if (phase === 'signed_in') clearSession('SESSION_EXPIRED');
      return failure('AUTH_REQUIRED');
    }
    const gen = generation;
    const run = (async (): Promise<Result<AuthSession>> => {
      const outcome = await request('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: { refresh_token: stored.refreshToken },
      });
      // La identidad cambió mientras la petición iba en vuelo (signOut, otro
      // usuario): la respuesta pertenece a una sesión que ya no existe.
      if (gen !== generation) return failure('SESSION_CHANGED');
      if (outcome === null) return failure('SERVICE_ERROR', true);
      if (!outcome.ok) {
        if (outcome.status >= 500) return failure('SERVICE_ERROR', true);
        clearSession('SESSION_EXPIRED');
        return failure('AUTH_REQUIRED');
      }
      const tokens = decodeSessionTokens(outcome.body);
      if (tokens === null) return failure('NOT_CONFIRMED');
      return { ok: true, data: install(tokens, 'TOKEN_REFRESHED') };
    })();
    refreshInFlight = run;
    try {
      return await run;
    } finally {
      refreshInFlight = null;
    }
  }

  /**
   * Alta idempotente del perfil propio. Una vez por generación de identidad.
   * Un fallo que no sea `AUTH_REQUIRED` no cierra la sesión: la hidratación
   * posterior decide si el estado es realmente utilizable.
   */
  async function ensureProfileBootstrap(gen: number): Promise<Failure | null> {
    if (!options.bootstrapProfile) return null;
    if (bootstrapGeneration === gen) return null;
    if (bootstrapInFlight !== null) {
      const shared = await bootstrapInFlight;
      if (gen !== generation) return failure('SESSION_CHANGED');
      return shared !== null && !shared.ok && shared.code === 'AUTH_REQUIRED' ? shared : null;
    }
    const token = accessToken;
    if (token === null) return null;

    const run = (async (): Promise<Result<Confirmed> | null> => {
      const result = await options.bootstrapProfile!(token);
      if (gen !== generation) return failure('SESSION_CHANGED');
      if (!result.ok && result.code === 'AUTH_REQUIRED') return result;
      if (result.ok) bootstrapGeneration = gen;
      return null;
    })();
    bootstrapInFlight = run;
    try {
      const result = await run;
      return result !== null && !result.ok && result.code === 'AUTH_REQUIRED' ? result : null;
    } finally {
      bootstrapInFlight = null;
    }
  }

  async function readPendingRegistrationLegal(token: string): Promise<Result<RegistrationLegalPending | null>> {
    const outcome = await request('/auth/v1/user', { method: 'GET', bearer: token });
    if (outcome === null) return failure('SERVICE_ERROR', true);
    if (!outcome.ok) return mapAuthFailure(outcome.status, outcome.body);
    const user = recordOf(outcome.body);
    if (!user || !Object.prototype.hasOwnProperty.call(user, 'user_metadata')) return { ok: true, data: null };
    const raw = user.user_metadata;
    if (raw === null || raw === undefined || typeof raw !== 'object') return { ok: true, data: null };
    const metadata = recordOf(raw);
    if (metadata === null || !Object.prototype.hasOwnProperty.call(metadata, REGISTRATION_LEGAL_METADATA_KEY)) {
      return { ok: true, data: null };
    }
    const pending = parseRegistrationLegalPending(metadata[REGISTRATION_LEGAL_METADATA_KEY]);
    return pending === null ? failure('NOT_CONFIRMED') : { ok: true, data: pending };
  }

  /**
   * Completa la intención legal sólo con identidad autenticada. El marcador en
   * Auth metadata no concede acceso ni sustituye los recibos canónicos.
   */
  async function ensureRegistrationLegal(gen: number): Promise<Failure | null> {
    if (!options.reconcileRegistrationLegal) {
      registrationLegalGeneration = gen;
      return null;
    }
    if (registrationLegalGeneration === gen) return null;
    if (registrationLegalInFlight !== null) {
      const shared = await registrationLegalInFlight;
      if (gen !== generation) return failure('SESSION_CHANGED');
      return shared !== null && !shared.ok ? shared : null;
    }
    const token = accessToken;
    if (token === null) return failure('AUTH_REQUIRED');
    const run = (async (): Promise<Result<Confirmed> | null> => {
      const pendingResult = await readPendingRegistrationLegal(token);
      if (gen !== generation) return failure('SESSION_CHANGED');
      if (!pendingResult.ok) return pendingResult;
      if (pendingResult.data === null) {
        registrationLegalGeneration = gen;
        return null;
      }
      const result = await options.reconcileRegistrationLegal!(token, pendingResult.data);
      if (gen !== generation) return failure('SESSION_CHANGED');
      if (result.ok) registrationLegalGeneration = gen;
      return result;
    })();
    registrationLegalInFlight = run;
    try {
      const result = await run;
      return result !== null && !result.ok ? result : null;
    } finally {
      registrationLegalInFlight = null;
    }
  }

  async function hydrateSession(gen: number, force: boolean): Promise<Result<AuthSession>> {
    if (!options.hydrate) return { ok: true, data: snapshot() };
    if (!force && hydrated !== null) return { ok: true, data: snapshot() };
    const token = accessToken;
    if (token === null || userId === null) return failure('AUTH_REQUIRED');

    let result: Result<SessionHydration>;
    try {
      result = await options.hydrate(token);
    } catch {
      return failure('SERVICE_ERROR', true);
    }
    if (gen !== generation) return failure('SESSION_CHANGED');
    if (!result.ok) return result;
    hydrated = result.data;
    return { ok: true, data: snapshot() };
  }

  /** Deduplica la hidratación concurrente de la misma identidad. */
  function hydrate(gen: number, force = false): Promise<Result<AuthSession>> {
    if (hydrationInFlight !== null && hydrationGeneration === gen) return hydrationInFlight;
    const run = hydrateSession(gen, force);
    hydrationInFlight = run;
    hydrationGeneration = gen;
    void run.finally(() => {
      if (hydrationInFlight === run) {
        hydrationInFlight = null;
        hydrationGeneration = -1;
      }
    });
    return run;
  }

  async function getState(): Promise<Result<AuthSession>> {
    if (!configured) return failure('BACKEND_NOT_READY');
    await ensureRestored();
    if (phase === 'loading') return failure('AUTH_PENDING');
    if (phase === 'error') return failure('SERVICE_ERROR', true);
    if (phase === 'signed_in' && accessToken !== null && now() >= expiresAt) {
      const renewed = await refresh();
      if (!renewed.ok && renewed.code === 'SERVICE_ERROR') return renewed;
    }
    if (phase === 'signed_in') {
      const gen = generation;
      const legal = await ensureRegistrationLegal(gen);
      if (legal !== null) return legal;
      const boot = await ensureProfileBootstrap(gen);
      if (boot !== null) return boot;
      // Cada `getState` vuelve a medir: la incorporación cambia por acciones
      // del usuario y el estado cacheado no puede sobrevivir a esos cambios.
      return hydrate(gen, true);
    }
    return { ok: true, data: snapshot() };
  }

  async function signIn(email: string, password: string): Promise<Result<AuthSession>> {
    if (!configured) return failure('BACKEND_NOT_READY');
    // No se mezcla una credencial nueva con una restauración en curso.
    if (phase === 'idle' || phase === 'loading') await ensureRestored();
    const gen = generation;
    const outcome = await request('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: { email, password },
    });
    if (gen !== generation) return failure('SESSION_CHANGED');
    if (outcome === null) return failure('SERVICE_ERROR', true);
    if (!outcome.ok) return mapAuthFailure(outcome.status, outcome.body);
    const tokens = decodeSessionTokens(outcome.body);
    if (tokens === null) return failure('NOT_CONFIRMED');
    install(tokens, 'SIGNED_IN');
    const nextGen = generation;
    const legal = await ensureRegistrationLegal(nextGen);
    if (legal !== null) return legal;
    const boot = await ensureProfileBootstrap(nextGen);
    if (boot !== null) return boot;
    return hydrate(nextGen, true);
  }

  async function signUp(
    email: string,
    password: string,
    displayName: string,
    registrationLegal?: RegistrationLegalIntent,
  ): Promise<Result<{ confirmationRequired: boolean }>> {
    if (!configured) return failure('BACKEND_NOT_READY');
    if (phase === 'idle' || phase === 'loading') await ensureRestored();
    const pending = registrationLegal?.adult === true && Array.isArray(registrationLegal.documents)
      ? parseRegistrationLegalPending({
          schema: 1,
          nonce: registrationNonce(),
          adult: true,
          documents: registrationLegal.documents,
        })
      : null;
    if (registrationLegal !== undefined && pending === null) return failure('INVALID_INPUT');
    const data = pending === null
      ? { display_name: displayName }
      : { display_name: displayName, [REGISTRATION_LEGAL_METADATA_KEY]: pending };
    const outcome = await request('/auth/v1/signup', {
      method: 'POST',
      // El nombre visible sólo puede viajar como metadato de usuario: GoTrue no
      // tiene otro campo. No otorga autoridad — el nombre del perfil lo manda
      // `profile.*`, que sigue sin certificar.
      body: { email, password, data },
    });
    if (outcome === null) return failure('SERVICE_ERROR', true);
    if (!outcome.ok) return mapAuthFailure(outcome.status, outcome.body);
    const body = outcome.body;
    const hasSession = body !== null && typeof body === 'object' && typeof (body as Record<string, unknown>).access_token === 'string';
    if (!hasSession) return { ok: true, data: { confirmationRequired: true } };
    const tokens = decodeSessionTokens(body);
    if (tokens === null) return failure('NOT_CONFIRMED');
    install(tokens, 'SIGNED_IN');
    const nextGen = generation;
    const legal = await ensureRegistrationLegal(nextGen);
    if (legal !== null) return legal;
    const boot = await ensureProfileBootstrap(nextGen);
    if (boot !== null) return boot;
    // La hidratación no cambia la respuesta de alta; deja el estado listo para
    // la primera lectura de `auth.getState`.
    await hydrate(nextGen, true);
    return { ok: true, data: { confirmationRequired: false } };
  }

  async function signOut(): Promise<Result<Confirmed>> {
    if (!configured) return failure('BACKEND_NOT_READY');
    const bearer = accessToken;
    // Se cierra primero: el usuario pidió salir y la sesión local no puede
    // sobrevivir a lo que tarde la red.
    clearSession('SIGNED_OUT');
    if (bearer === null) return { ok: true, data: { confirmed: true } };
    const outcome = await request('/auth/v1/logout', { method: 'POST', bearer });
    if (outcome === null) return failure('SERVICE_ERROR', true);
    // 401/403 = el token ya no valía: la sesión ya estaba revocada.
    if (outcome.ok || outcome.status === 401 || outcome.status === 403) return { ok: true, data: { confirmed: true } };
    return failure('SERVICE_ERROR', true);
  }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function defaultRecoveryRedirectTo(explicit: string | undefined): string | undefined {
  if (typeof explicit === 'string' && explicit.length > 0) return explicit;
  if (typeof window === 'undefined') return undefined;
  const origin = window.location?.origin;
  if (typeof origin === 'string' && /^https?:\/\//i.test(origin)) {
    return `${origin.replace(/\/+$/, '')}/restablecer`;
  }
  return undefined;
}

  async function requestRecovery(email: string): Promise<Result<Confirmed>> {
    if (!configured) return failure('BACKEND_NOT_READY');
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) return failure('INVALID_INPUT');
    const redirectTo = defaultRecoveryRedirectTo(options.recoveryRedirectTo);
    const outcome = await request('/auth/v1/recover', {
      method: 'POST',
      body: redirectTo ? { email: cleanEmail, redirect_to: redirectTo } : { email: cleanEmail },
    });
    if (outcome === null) return failure('SERVICE_ERROR', true);
    if (outcome.ok) return { ok: true, data: { confirmed: true } };
    const code = errorCodeOf(outcome.body);
    if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || outcome.status === 429) {
      return failure('RATE_LIMITED', true);
    }
    // Anti-enumeración: un correo inexistente nunca debe revelar su ausencia.
    if (outcome.status === 404 || code === 'user_not_found') {
      return { ok: true, data: { confirmed: true } };
    }
    if (outcome.status >= 500) return failure('SERVICE_ERROR', true);
    return failure('INVALID_INPUT');
  }

  async function completeRecovery(password: string): Promise<Result<Confirmed>> {
    if (!configured) return failure('BACKEND_NOT_READY');
    if (password.length < 8) return failure('INVALID_INPUT');
    if (phase === 'idle' || phase === 'loading') await ensureRestored();
    if (phase !== 'signed_in' || accessToken === null) return failure('AUTH_REQUIRED');
    const gen = generation;
    const outcome = await request('/auth/v1/user', {
      method: 'PUT',
      bearer: accessToken,
      body: { password },
    });
    if (gen !== generation) return failure('SESSION_CHANGED');
    if (outcome === null) return failure('SERVICE_ERROR', true);
    if (!outcome.ok) {
      const code = errorCodeOf(outcome.body);
      if (outcome.status === 401 || outcome.status === 403 || code === 'otp_expired' || code === 'session_not_found') {
        clearSession('SESSION_EXPIRED');
        return failure('AUTH_REQUIRED');
      }
      return mapAuthFailure(outcome.status, outcome.body);
    }
    // Cierra la sesión temporal de recuperación para exigir login real con la
    // nueva contraseña en `/entrar`.
    clearSession('SIGNED_OUT');
    return { ok: true, data: { confirmed: true } };
  }

  return {
    configured,
    target: resolution.ok ? resolution.target : null,
    denial: resolution.ok ? null : resolution.reason,
    getAccessToken: () => (phase === 'signed_in' ? accessToken : null),
    getState,
    signIn,
    signUp,
    signOut,
    requestRecovery,
    completeRecovery,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
