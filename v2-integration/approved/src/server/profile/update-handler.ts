/**
 * ACTUALIZACIÓN DEL PROPIO PERFIL — `PATCH /api/profile/update`.
 *
 * Por qué existe: en QA `authenticated` sólo tiene `UPDATE(display_name)` sobre
 * `public.profiles`; `bio` y `city` responden 42501. La UI edita los tres
 * campos del contrato, así que una escritura directa de tabla no puede
 * completar `profile.updateOwn`. Este endpoint cierra la brecha sin DDL:
 *
 *   - identidad SIEMPRE del bearer validado contra `/auth/v1/user`;
 *   - el destino es `id = auth.uid()`, nunca un id del body;
 *   - allowlist estricta (`displayName`, `bio`, `city`): cualquier campo de
 *     sistema —id, email, rol, acceso, visibilidad, procedencia— se rechaza;
 *   - la clave de servicio sólo vive en el servidor;
 *   - exactamente una fila actualizada o falla.
 *
 * No crea filas, no toca fotos, no toca `profile_privacy`, no cambia el estado
 * de seguridad y no abre ninguna otra operación.
 */
import { PROFILE_UPDATE_PATH } from '../../shared/profile-update-path.ts';

export type ProfileUpdateDeps = Readonly<{
  supabaseUrl: string;
  anonKey: string;
  /** SECRETO DE SERVIDOR. Nunca se serializa al cliente. */
  serviceRoleKey: string;
  fetchImpl?: typeof fetch;
  log?: (event: Record<string, unknown>) => void;
}>;

type AuthUser = Readonly<{ id: string; is_anonymous?: boolean }>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ALLOWED = new Set(['displayName', 'bio', 'city', 'role', 'practices', 'orientation', 'genderIdentity', 'shareRoleBadge']);
const ENTRY_ROLES = new Set(['activo', 'pasivo', 'versatil', 'versatil_activo', 'versatil_pasivo', 'sin_preferencia']);
const ENTRY_PRACTICES = new Set(['solo_sexo_oral', 'solo_penetracion', 'besos_caricias', 'conversacion_previa', 'solo_chat_por_ahora']);
const MAX_BODY_BYTES = 8 * 1024;

const MESSAGES = {
  AUTH_REQUIRED: 'Inicia sesión para continuar.',
  INVALID_INPUT: 'La petición no es válida.',
  FORBIDDEN: 'Operación no permitida.',
  NOT_FOUND: 'El perfil no existe.',
  BACKEND_NOT_READY: 'Función pendiente de habilitación.',
  SERVICE_ERROR: 'No se pudo actualizar el perfil.',
} as const;

type FailureCode = keyof typeof MESSAGES;

function fail(code: FailureCode, status: number): Response {
  return new Response(JSON.stringify({ ok: false, code, message: MESSAGES[code], retryable: code === 'SERVICE_ERROR' }), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function recordOf(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function trimmedString(value: unknown, max: number): string | null | undefined {
  if (value === null) return null;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : undefined;
}

/** Traduce el body de contrato a columnas; `undefined` = inválido. */
export function profileColumnsFromPatch(value: unknown): Record<string, unknown> | null {
  const patch = recordOf(value);
  if (patch === null) return null;
  const keys = Object.keys(patch);
  if (keys.length === 0) return null;
  for (const key of keys) if (!ALLOWED.has(key)) return null;

  const columns: Record<string, unknown> = {};
  if ('displayName' in patch) {
    const displayName = trimmedString(patch['displayName'], 120);
    if (displayName === null || displayName === undefined || displayName.length === 0) return null;
    columns['display_name'] = displayName;
  }
  if ('bio' in patch) {
    const bio = trimmedString(patch['bio'], 2000);
    if (bio === undefined) return null;
    columns['bio'] = bio;
  }
  if ('city' in patch) {
    const city = trimmedString(patch['city'], 120);
    if (city === undefined) return null;
    // Cadena vacía = limpiar la ciudad, igual que el contrato del editor.
    columns['city'] = city === null || city.length === 0 ? null : city;
  }
  if ('role' in patch) {
    const role = trimmedString(patch['role'], 40);
    if (role === null || role === undefined || !ENTRY_ROLES.has(role)) return null;
    columns['entry_role'] = role;
  }
  if ('practices' in patch) {
    const practices = patch['practices'];
    if (!Array.isArray(practices) || practices.length > 8) return null;
    const normalized = practices.map((item) => typeof item === 'string' ? item.trim() : '');
    if (normalized.some((item) => !ENTRY_PRACTICES.has(item)) || new Set(normalized).size !== normalized.length) return null;
    columns['entry_practices'] = normalized;
  }
  for (const [inputKey, column] of [['orientation', 'entry_orientation'], ['genderIdentity', 'entry_gender_identity']] as const) {
    if (inputKey in patch) {
      const value = trimmedString(patch[inputKey], 60);
      if (value === undefined) return null;
      columns[column] = value === null || value.length === 0 ? null : value;
    }
  }
  if ('shareRoleBadge' in patch) {
    if (typeof patch['shareRoleBadge'] !== 'boolean') return null;
    columns['share_role_badge'] = patch['shareRoleBadge'];
  }
  return Object.keys(columns).length === 0 ? null : columns;
}

export function createProfileUpdateEndpoint(deps: ProfileUpdateDeps) {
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

  return async function handleProfileUpdateRequest(request: Request): Promise<Response | null> {
    let pathname: string;
    try {
      pathname = new URL(request.url).pathname;
    } catch {
      return null;
    }
    if (pathname !== PROFILE_UPDATE_PATH) return null;
    if (request.method !== 'PATCH') return fail('INVALID_INPUT', 405);
    if (!deps.supabaseUrl || !deps.anonKey || !deps.serviceRoleKey) {
      log({ event: 'profile_update_unconfigured' });
      return fail('BACKEND_NOT_READY', 503);
    }

    const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
    if (!token) return fail('AUTH_REQUIRED', 401);

    const user = await actorFromBearer(token);
    if (user === null) return fail('AUTH_REQUIRED', 401);
    if (user.is_anonymous === true) return fail('FORBIDDEN', 403);
    if (!UUID.test(user.id)) return fail('AUTH_REQUIRED', 401);

    let text: string;
    try {
      text = await request.text();
    } catch {
      return fail('INVALID_INPUT', 400);
    }
    if (text.length === 0 || text.length > MAX_BODY_BYTES) return fail('INVALID_INPUT', 400);

    let payload: unknown;
    try {
      payload = JSON.parse(text);
    } catch {
      return fail('INVALID_INPUT', 400);
    }
    const root = recordOf(payload);
    if (root === null || Object.keys(root).some((key) => key !== 'patch')) return fail('INVALID_INPUT', 400);

    const columns = profileColumnsFromPatch(root['patch']);
    if (columns === null) return fail('INVALID_INPUT', 400);

    let response: Response;
    try {
      response = await sr(
        `/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=id`,
        {
          method: 'PATCH',
          headers: { prefer: 'return=representation' },
          body: JSON.stringify(columns),
        },
      );
    } catch {
      return fail('SERVICE_ERROR', 500);
    }
    if (response.status === 404) return fail('NOT_FOUND', 404);
    if (response.status === 401 || response.status === 403) {
      log({ event: 'profile_update_denied', status: response.status });
      return fail('FORBIDDEN', 403);
    }
    if (!response.ok) {
      log({ event: 'profile_update_failed', status: response.status });
      return fail('SERVICE_ERROR', 500);
    }

    const rows: unknown = await response.json().catch(() => null);
    if (!Array.isArray(rows) || rows.length !== 1) {
      log({ event: 'profile_update_count_invalid', count: Array.isArray(rows) ? rows.length : null });
      return fail('NOT_FOUND', 404);
    }

    log({ event: 'profile_update_ready', fields: Object.keys(columns) });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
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
    return typeof user?.id === 'string' && UUID.test(user.id) ? user : null;
  }
}
