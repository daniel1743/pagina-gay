/**
 * LISTADO DE PERSONAS — `GET /api/people/list`.
 *
 * Por qué existe: `people.list` es una proyección de descubrimiento, no una
 * lectura cruda de `profiles`. PostgREST expone `profiles` con RLS de
 * visibilidad, pero no puede exigir elegibilidad del observador, aplicar
 * `hidden_from_discovery`, filtrar bloqueos bilaterales ni recortar la
 * proyección a `PersonVM`. Este endpoint lo hace en el servidor.
 *
 * Seguridad:
 *   - La identidad sale SIEMPRE del bearer validado contra `/auth/v1/user`.
 *   - La elegibilidad del observador se decide con `is_eligible(auth.uid())`.
 *   - Sólo se devuelven campos de `person_card()`: nunca email, rutas de
 *     Storage, recibos de política ni metadatos de moderación.
 *   - El cliente nunca ve la clave de servicio.
 *   - Falla cerrado: sin entorno, sin bearer o sin elegibilidad no hay lista.
 */
import { PEOPLE_LIST_PATH } from '../../shared/people-list-path.ts';

export type PeopleListDeps = Readonly<{
  supabaseUrl: string;
  anonKey: string;
  /** SECRETO DE SERVIDOR. Nunca se serializa al cliente. */
  serviceRoleKey: string;
  fetchImpl?: typeof fetch;
  log?: (event: Record<string, unknown>) => void;
  /** Injectable only for deterministic tests; production uses the server clock. */
  now?: () => number;
}>;

type AuthUser = Readonly<{ id: string; is_anonymous?: boolean }>;
type Row = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DEFAULT_LIMIT_MAX = 20;
const HARD_LIMIT_MAX = 100;
const NEW_PROFILE_WINDOW_MS = 72 * 60 * 60 * 1000;

const MESSAGES = {
  AUTH_REQUIRED: 'Inicia sesión para continuar.',
  ONBOARDING_REQUIRED: 'Completa tu incorporación para ver Personas.',
  FORBIDDEN: 'Operación no permitida.',
  INVALID_INPUT: 'La petición no es válida.',
  BACKEND_NOT_READY: 'Función pendiente de habilitación.',
  SERVICE_ERROR: 'No se pudo cargar Personas.',
} as const;

type FailureCode = keyof typeof MESSAGES;

function fail(code: FailureCode, status: number): Response {
  return new Response(JSON.stringify({ ok: false, code, message: MESSAGES[code], retryable: code === 'SERVICE_ERROR' }), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function recordOf(value: unknown): Row | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Row) : null;
}

function stringOf(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function isNewWithin72Hours(value: unknown, nowMs: number): boolean {
  if (typeof value !== 'string') return false;
  const createdAt = Date.parse(value);
  if (!Number.isFinite(createdAt)) return false;
  const age = nowMs - createdAt;
  return age >= 0 && age < NEW_PROFILE_WINDOW_MS;
}

/** Cursor keyset `created_at|id`; ambos componentes se validan. */
function parseCursor(value: string | null): { createdAt: string; id: string } | null | 'invalid' {
  if (value === null || value.length === 0) return null;
  if (value.length > 200) return 'invalid';
  const separator = value.lastIndexOf('|');
  if (separator <= 0) return 'invalid';
  const createdAt = value.slice(0, separator);
  const id = value.slice(separator + 1);
  if (!UUID.test(id)) return 'invalid';
  const time = Date.parse(createdAt);
  if (!Number.isFinite(time)) return 'invalid';
  return { createdAt, id };
}

export function createPeopleListEndpoint(deps: PeopleListDeps) {
  const doFetch = deps.fetchImpl ?? globalThis.fetch;
  const log = deps.log ?? (() => {});
  const now = deps.now ?? Date.now;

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

  return async function handlePeopleListRequest(request: Request): Promise<Response | null> {
    let url: URL;
    try {
      url = new URL(request.url);
    } catch {
      return null;
    }
    if (url.pathname !== PEOPLE_LIST_PATH) return null;
    if (request.method !== 'GET') return fail('INVALID_INPUT', 405);
    if (!deps.supabaseUrl || !deps.anonKey || !deps.serviceRoleKey) {
      log({ event: 'people_list_unconfigured' });
      return fail('BACKEND_NOT_READY', 503);
    }

    const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
    if (!token) return fail('AUTH_REQUIRED', 401);

    const user = await actorFromBearer(token);
    if (user === null) return fail('AUTH_REQUIRED', 401);
    if (user.is_anonymous === true) return fail('FORBIDDEN', 403);

    const eligible = await isEligible(token, user.id);
    if (eligible === null) return fail('BACKEND_NOT_READY', 503);
    if (!eligible) return fail('ONBOARDING_REQUIRED', 403);

    const limitRaw = url.searchParams.get('limit');
    const limit = limitRaw === null ? null : Number(limitRaw);
    if (limit === null || !Number.isSafeInteger(limit) || limit < 1 || limit > HARD_LIMIT_MAX) {
      return fail('INVALID_INPUT', 400);
    }
    const cursor = parseCursor(url.searchParams.get('cursor'));
    if (cursor === 'invalid') return fail('INVALID_INPUT', 400);
    const cityRaw = url.searchParams.get('city');
    if (cityRaw !== null && cityRaw.length > 120) return fail('INVALID_INPUT', 400);
    const city = cityRaw === null || cityRaw.trim().length === 0 ? null : cityRaw.trim();
    if (city !== null && /[(),*"\\]/.test(city)) return fail('INVALID_INPUT', 400);

    const max = await pageLimitMax();
    if (max === null) return fail('BACKEND_NOT_READY', 503);
    const pageSize = Math.min(limit, max);

    // Se sobre-lectura para poder descartar privacidad, bloqueo e inelegibles
    // sin devolver una página vacía por un primer tramo contaminado.
    const fetchSize = Math.min(Math.max(pageSize * 4, pageSize + 20), HARD_LIMIT_MAX);
    const candidates = await queryCandidates({ viewer: user.id, pageSize: fetchSize, city, cursor });
    if (candidates === null) return fail('SERVICE_ERROR', 500);

    const allowed = await filterCandidates(candidates, user.id, pageSize);
    if (allowed === null) return fail('SERVICE_ERROR', 500);

    const selected = allowed.slice(0, pageSize);
    const last = selected[selected.length - 1];
    // Hay más si el tramo leído estaba lleno (no sabemos si después hay más
    // elegibles) o si ya devolvimos una página completa. El cliente vuelve a
    // pedir desde la última fila devuelta; los filtrados no se repiten.
    const hasMore = candidates.length === fetchSize || selected.length === pageSize;
    const nextCursor =
      hasMore && last !== undefined
        ? `${String(last['created_at'])}|${String(last['id'])}`
        : null;

    const items: unknown[] = [];
    for (const row of selected) {
      const card = await personCard(token, String(row['id']));
      if (card === null) {
        log({ event: 'people_list_card_failed', profileId: row['id'] });
        return fail('SERVICE_ERROR', 500);
      }
      const cardRecord = recordOf(card);
      if (cardRecord === null) return fail('SERVICE_ERROR', 500);
      items.push({ ...cardRecord, isNew: isNewWithin72Hours(row['created_at'], now()) });
    }

    log({ event: 'people_list_ready', count: items.length, next: nextCursor !== null });
    return new Response(JSON.stringify({ items, nextCursor }), {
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

  async function isEligible(token: string, uid: string): Promise<boolean | null> {
    let response: Response;
    try {
      response = await doFetch(`${deps.supabaseUrl}/rest/v1/rpc/is_eligible`, {
        method: 'POST',
        headers: { apikey: deps.anonKey, authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ p_uid: uid }),
      });
    } catch {
      return null;
    }
    if (!response.ok) return null;
    const value: unknown = await response.json().catch(() => null);
    return typeof value === 'boolean' ? value : null;
  }

  async function pageLimitMax(): Promise<number | null> {
    let response: Response;
    try {
      response = await sr('/rest/v1/product_rules?select=page_limit_max&is_active=eq.true&limit=1');
    } catch {
      return null;
    }
    if (!response.ok) return null;
    const rows = (await response.json().catch(() => null)) as Row[] | null;
    const value = rows?.[0]?.['page_limit_max'];
    return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
      ? Math.min(value, HARD_LIMIT_MAX)
      : DEFAULT_LIMIT_MAX;
  }

  async function queryCandidates(args: {
    viewer: string;
    pageSize: number;
    city: string | null;
    cursor: { createdAt: string; id: string } | null;
  }): Promise<Row[] | null> {
    const query = new URLSearchParams();
    query.set('select', 'id,created_at');
    query.set('profile_visible', 'eq.true');
    query.set('is_guest', 'eq.false');
    query.set('access_restricted', 'eq.false');
    query.set('id', `neq.${args.viewer}`);
    if (args.city !== null) query.set('city', `eq.${args.city}`);
    query.set('order', 'created_at.desc,id.desc');
    query.set('limit', String(args.pageSize));
    if (args.cursor !== null) {
      const ts = args.cursor.createdAt.replace(/[(),]/g, '');
      query.set('or', `(created_at.lt.${ts},and(created_at.eq.${ts},id.lt.${args.cursor.id}))`);
    }
    let response: Response;
    try {
      response = await sr(`/rest/v1/profiles?${query.toString()}`);
    } catch {
      return null;
    }
    if (!response.ok) {
      log({ event: 'people_list_profiles_failed', status: response.status });
      return null;
    }
    const rows = (await response.json().catch(() => null)) as unknown;
    return Array.isArray(rows) ? (rows as Row[]) : null;
  }

  async function filterCandidates(rows: Row[], viewer: string, stopAfter: number): Promise<Row[] | null> {
    if (rows.length === 0) return [];

    const ids = rows.map((row) => stringOf(row['id'])).filter((id): id is string => id !== null);
    if (ids.length !== rows.length) return null;

    const [privacy, blocked] = await Promise.all([hiddenIds(ids), blockedIds(viewer)]);
    if (privacy === null || blocked === null) return null;

    const allowed: Row[] = [];
    for (const row of rows) {
      const id = String(row['id']);
      if (privacy.has(id) || blocked.has(id)) continue;
      const targetEligible = await targetIsEligible(id);
      if (targetEligible === null) return null;
      if (targetEligible) {
        allowed.push(row);
        if (allowed.length >= stopAfter) break;
      }
    }
    return allowed;
  }

  async function hiddenIds(ids: string[]): Promise<Set<string> | null> {
    let response: Response;
    try {
      response = await sr(
        `/rest/v1/profile_privacy?select=user_id,hidden_from_discovery&user_id=in.(${ids.join(',')})`,
      );
    } catch {
      return null;
    }
    if (!response.ok) return null;
    const rows = (await response.json().catch(() => null)) as Row[] | null;
    if (!Array.isArray(rows)) return null;
    const hidden = new Set<string>();
    for (const row of rows) {
      if (row['hidden_from_discovery'] === true && typeof row['user_id'] === 'string') hidden.add(row['user_id']);
    }
    return hidden;
  }

  async function blockedIds(viewer: string): Promise<Set<string> | null> {
    let response: Response;
    try {
      response = await sr(
        `/rest/v1/blocks?select=blocker_id,blocked_id&or=(blocker_id.eq.${viewer},blocked_id.eq.${viewer})&limit=1000`,
      );
    } catch {
      return null;
    }
    if (!response.ok) return null;
    const rows = (await response.json().catch(() => null)) as Row[] | null;
    if (!Array.isArray(rows)) return null;
    const blocked = new Set<string>();
    for (const row of rows) {
      const blocker = stringOf(row['blocker_id']);
      const target = stringOf(row['blocked_id']);
      if (blocker === viewer && target !== null) blocked.add(target);
      if (target === viewer && blocker !== null) blocked.add(blocker);
    }
    return blocked;
  }

  async function targetIsEligible(uid: string): Promise<boolean | null> {
    let response: Response;
    try {
      response = await sr('/rest/v1/rpc/is_eligible', {
        method: 'POST',
        body: JSON.stringify({ p_uid: uid }),
      });
    } catch {
      return null;
    }
    if (!response.ok) return null;
    const value: unknown = await response.json().catch(() => null);
    return typeof value === 'boolean' ? value : null;
  }

  async function personCard(token: string, profileId: string): Promise<unknown | null> {
    let response: Response;
    try {
      response = await doFetch(`${deps.supabaseUrl}/rest/v1/rpc/person_card`, {
        method: 'POST',
        headers: { apikey: deps.anonKey, authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ p_profile_id: profileId }),
      });
    } catch {
      return null;
    }
    if (!response.ok) return null;
    const card: unknown = await response.json().catch(() => null);
    return recordOf(card) === null ? null : card;
  }
}
