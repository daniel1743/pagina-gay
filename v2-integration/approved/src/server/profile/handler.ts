/**
 * BOOTSTRAP DE PERFIL — `POST /api/profile/bootstrap`.
 *
 * Por qué existe: el alta de `auth.users` y la fila de `public.profiles` viven
 * en tablas distintas. En QA el trigger `on_auth_user_created_profile` no está
 * instalado y `authenticated` no tiene `INSERT` sobre `profiles`; sin perfil,
 * el recibo de onboarding falla por FK y la elegibilidad es imposible. Este
 * endpoint cierra esa brecha de forma automática e idempotente, sin que el
 * dueño cree filas a mano.
 *
 * Seguridad:
 *   - La identidad sale SIEMPRE del bearer validado contra `/auth/v1/user`.
 *     Ningún id, email ni nombre llega por body/query.
 *   - El cliente nunca ve la clave de servicio; sólo este módulo de servidor.
 *   - `id = auth user id`, `is_guest = false`; no se aceptan campos de sistema.
 *   - Idempotente: si el perfil ya existe no se toca. Exactamente una fila.
 *   - No crea cuentas anónimas (`is_anonymous` → FORBIDDEN).
 */
import { PROFILE_BOOTSTRAP_PATH } from '../../shared/profile-bootstrap-path.ts';

export type ProfileBootstrapDeps = Readonly<{
  /** URL del proyecto Supabase (público). */
  supabaseUrl: string;
  /** Clave anon (público): sólo como `apikey` al validar el bearer. */
  anonKey: string;
  /** SECRETO DE SERVIDOR. Nunca se serializa al cliente. */
  serviceRoleKey: string;
  fetchImpl?: typeof fetch;
  log?: (event: Record<string, unknown>) => void;
}>;

type AuthUser = Readonly<{
  id: string;
  email?: string | null;
  is_anonymous?: boolean;
  user_metadata?: Record<string, unknown> | null;
}>;

const EMAIL_LIKE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MESSAGES = {
  AUTH_REQUIRED: 'Inicia sesión para continuar.',
  INVALID_INPUT: 'La petición no es válida.',
  FORBIDDEN: 'Operación no permitida.',
  BACKEND_NOT_READY: 'Función pendiente de habilitación.',
} as const;

type FailureCode = keyof typeof MESSAGES;

export function createProfileBootstrapEndpoint(deps: ProfileBootstrapDeps) {
  const doFetch = deps.fetchImpl ?? globalThis.fetch;
  const log = deps.log ?? (() => {});

  const sr = (path: string, init: RequestInit = {}) =>
    doFetch(`${deps.supabaseUrl}${path}`, {
      ...init,
      headers: {
        apikey: deps.serviceRoleKey,
        authorization: `Bearer ${deps.serviceRoleKey}`,
        'content-type': 'application/json',
        ...(init.headers as Record<string, string> | undefined),
      },
    });

  return async function handleProfileBootstrapRequest(request: Request): Promise<Response | null> {
    let pathname: string;
    try {
      pathname = new URL(request.url).pathname;
    } catch {
      return null;
    }
    if (pathname !== PROFILE_BOOTSTRAP_PATH) return null;
    if (request.method !== 'POST') return fail('INVALID_INPUT', 405);
    if (!deps.supabaseUrl || !deps.anonKey || !deps.serviceRoleKey) {
      log({ event: 'profile_bootstrap_unconfigured' });
      return fail('BACKEND_NOT_READY', 503);
    }

    const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
    if (!token) return fail('AUTH_REQUIRED', 401);

    const user = await actorFromBearer(token);
    if (user === null) return fail('AUTH_REQUIRED', 401);
    if (user.is_anonymous === true) return fail('FORBIDDEN', 403);

    const uid = user.id;
    const existing = await countProfiles(uid);
    if (existing === null) return fail('BACKEND_NOT_READY', 503);
    if (existing > 0) return ok(uid, false);

    const displayName = displayNameOf(user);
    const baseUsername = usernameOf(uid);
    const preferred =
      typeof user.user_metadata?.username === 'string'
        ? user.user_metadata.username.trim().slice(0, 40)
        : '';
    const username = preferred.length >= 2 ? preferred : baseUsername;

    let inserted = await insertProfile(uid, username, user.email ?? null, displayName);
    // Un choque de `username` (índice único) se resuelve con el nombre derivado
    // del UUID, que es único por construcción y cabe en 40 caracteres.
    if (!inserted.ok && inserted.status === 409 && username !== baseUsername) {
      inserted = await insertProfile(uid, baseUsername, user.email ?? null, displayName);
    }
    if (!inserted.ok) {
      log({ event: 'profile_bootstrap_insert_failed', status: inserted.status });
      return fail('BACKEND_NOT_READY', 503);
    }

    // Filas auxiliares del dominio; su ausencia no invalida la identidad, pero
    // se informa para que el operador sepa si el bootstrap quedó completo.
    const auxiliary = await ensureAuxiliary(uid);

    const confirmed = await countProfiles(uid);
    if (confirmed !== 1) {
      log({ event: 'profile_bootstrap_count_invalid', count: confirmed });
      return fail('BACKEND_NOT_READY', 503);
    }

    log({ event: 'profile_bootstrap_ready', created: true, auxiliary });
    return ok(uid, true, auxiliary);
  };

  async function actorFromBearer(token: string): Promise<AuthUser | null> {
    let response: Response;
    try {
      response = await doFetch(`${deps.supabaseUrl}/auth/v1/user`, {
        headers: { apikey: deps.anonKey, authorization: `Bearer ${token}` },
      });
    } catch {
      return null;
    }
    if (!response.ok) return null;
    const user = (await response.json().catch(() => null)) as AuthUser | null;
    return typeof user?.id === 'string' && user.id.length > 0 ? user : null;
  }

  async function countProfiles(uid: string): Promise<number | null> {
    let response: Response;
    try {
      response = await sr(`/rest/v1/profiles?id=eq.${encodeURIComponent(uid)}&select=id`);
    } catch {
      return null;
    }
    if (!response.ok) return null;
    const rows = (await response.json().catch(() => null)) as unknown;
    return Array.isArray(rows) ? rows.length : null;
  }

  async function insertProfile(
    uid: string,
    username: string,
    email: string | null,
    displayName: string,
  ): Promise<{ ok: boolean; status: number }> {
    try {
      const response = await sr('/rest/v1/profiles?on_conflict=id', {
        method: 'POST',
        headers: { prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify({
          id: uid,
          username,
          email: email === null ? null : email.toLowerCase(),
          display_name: displayName,
          is_guest: false,
        }),
      });
      return { ok: response.ok, status: response.status };
    } catch {
      return { ok: false, status: 0 };
    }
  }

  async function ensureAuxiliary(uid: string): Promise<boolean> {
    let all = true;
    for (const path of ['/rest/v1/profile_private_settings?on_conflict=user_id', '/rest/v1/user_preferences?on_conflict=user_id']) {
      try {
        const response = await sr(path, {
          method: 'POST',
          headers: { prefer: 'resolution=ignore-duplicates,return=minimal' },
          body: JSON.stringify({ user_id: uid }),
        });
        if (!response.ok) all = false;
      } catch {
        all = false;
      }
    }
    return all;
  }

  function ok(profileId: string, created: boolean, auxiliary = true): Response {
    return new Response(
      JSON.stringify({ ok: true, profileId, created, count: 1, auxiliary }),
      { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } },
    );
  }
}

function displayNameOf(user: AuthUser): string {
  const raw = user.user_metadata?.display_name;
  if (typeof raw !== 'string') return 'Usuario';
  const trimmed = raw.trim().slice(0, 120);
  return trimmed.length >= 2 && !EMAIL_LIKE.test(trimmed) ? trimmed : 'Usuario';
}

/**
 * `Usuario_` + UUID sin guiones = 40 caracteres exactos. Es determinista,
 * único por usuario y respeta el CHECK `char_length(username) between 2 and 40`.
 */
function usernameOf(uid: string): string {
  return `Usuario_${uid.replace(/-/g, '')}`.slice(0, 40);
}

function fail(code: FailureCode, status: number): Response {
  return new Response(
    JSON.stringify({ ok: false, code, message: MESSAGES[code], retryable: false }),
    { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } },
  );
}
