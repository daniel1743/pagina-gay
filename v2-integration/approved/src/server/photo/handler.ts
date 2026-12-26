/**
 * RUNTIME SERVER-SIDE DE FOTO/REVEAL — `/api/photo/blur` y `/api/photo/original`.
 *
 * Por qué esto vive en el servidor y no en el cliente:
 *   - ningún rol autenticado puede firmar el blur (Storage no tiene política
 *     para `authenticated`), así que sin `service_role` no hay bytes;
 *   - con `service_role` hay bytes SIEMPRE, concedidos o no, así que la
 *     autorización tiene que ejecutarse aquí, en CADA petición.
 *
 * Orden de etapas (medido en
 * `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_INTEGRATION_PREFLIGHT_R1`):
 *   método → identidad (bearer) → handle → fila → [blur: estado + elegibilidad]
 *   | [original: self | photo_authorize_original] → firma corta → bytes.
 *
 * Nunca salen de aquí: la URL firmada, el bucket, la ruta del objeto ni la clave
 * de servicio. El cliente recibe bytes o un `Failure` con código.
 */
import { matchPhotoRoute } from '../../shared/photo-endpoint-paths.ts';

export type PhotoEndpointDeps = Readonly<{
  /** URL del proyecto Supabase (público). */
  supabaseUrl: string;
  /** Clave anon (público): sólo como `apikey` al validar el bearer. */
  anonKey: string;
  /** SECRETO DE SERVIDOR. Su presencia en el bundle del cliente es una fuga. */
  serviceRoleKey: string;
  /** Inyectable para pruebas; por defecto el `fetch` global del host. */
  fetchImpl?: typeof fetch;
  /** Auditoría/observabilidad; nunca debe incluir rutas ni tokens. */
  log?: (event: Record<string, unknown>) => void;
}>;

/** `presentationHandle` que emite el dominio: `pv:<uuid de la versión>`. */
const HANDLE = /^pv:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

/** TTL corto: la URL firmada no debe sobrevivir a la petición que la creó. */
export const PHOTO_SIGN_TTL_SECONDS = 30;

/** Un MIME inesperado del objeto no se reenvía tal cual. */
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

const MESSAGES = {
  AUTH_REQUIRED: 'Inicia sesión para continuar.',
  INVALID_INPUT: 'La petición no es válida.',
  NOT_FOUND: 'Contenido no disponible.',
  /** El dominio dice `NOT_AUTHORIZED`; al cliente se le responde el código del contrato. */
  FORBIDDEN: 'Contenido no disponible.',
  ONBOARDING_REQUIRED: 'Completa tu incorporación.',
  BACKEND_NOT_READY: 'Función pendiente de habilitación.',
} as const;

type FailureCode = keyof typeof MESSAGES;

type VersionRow = Readonly<{
  id: string;
  profile_id: string;
  state: string;
  blurred_path: string | null;
  original_bucket: string | null;
  original_path: string | null;
}>;

export function createPhotoEndpoint(deps: PhotoEndpointDeps) {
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

  return async function handlePhotoRequest(request: Request): Promise<Response | null> {
    const url = new URL(request.url);
    const route = matchPhotoRoute(url.pathname);
    if (!route) return null;
    // Fragmento y otros métodos no tienen semántica aquí: no se adivina.
    if (request.method !== 'GET' && request.method !== 'HEAD') return fail('INVALID_INPUT', 405);

    if (!deps.serviceRoleKey || !deps.anonKey || !deps.supabaseUrl) {
      log({ event: 'photo_endpoint_unconfigured', route });
      return fail('BACKEND_NOT_READY', 503);
    }

    // 1. Identidad: SIEMPRE desde el bearer. Ningún id llega por query/body.
    const uid = await actorFromBearer(request);
    if (!uid) return fail('AUTH_REQUIRED', 401);

    // 2. Handle: formato fijo y coherencia con `photoVersion`.
    const match = HANDLE.exec(url.searchParams.get('h') ?? '');
    const versionId = match?.[1] ?? null;
    if (!versionId || url.searchParams.get('v') !== versionId) return fail('INVALID_INPUT', 400);

    // 3. La fila la lee el servidor; el cliente nunca ve bucket ni ruta.
    const row = await getVersionRow(versionId);
    if (!row) return fail('NOT_FOUND', 404);

    const range = request.headers.get('range');

    if (route === 'blur') {
      if (row.state !== 'ready' || !row.blurred_path) return fail('NOT_FOUND', 404);
      // Storage no comprueba elegibilidad: si el endpoint no lo hace, nadie lo hace.
      // El dueño puede leer su propio derivado durante la incorporación; un
      // tercero sigue necesitando una elegibilidad server-side positiva.
      if (uid !== row.profile_id && !(await isEligible(uid))) return fail('ONBOARDING_REQUIRED', 403);
      return serve({ bucket: 'profile-blurred', path: row.blurred_path, range, uid, route, versionId });
    }

    // 4. Original propio (D-PHOTO-SELF-01): sin reveal, siempre desde el servidor.
    if (uid === row.profile_id) {
      if (row.state !== 'ready' || !row.original_bucket || !row.original_path) return fail('NOT_FOUND', 404);
      const audited = await auditSelfRead(uid);
      if (!audited) return fail('BACKEND_NOT_READY', 503); // sin auditoría no hay entrega
      return serve({ bucket: row.original_bucket, path: row.original_path, range, uid, route, versionId });
    }

    // 5. Original ajeno: la autorización la decide el dominio. `p_viewer_profile_id`
    //    es el uid del token — si viniera del cliente, cualquiera con el id de un
    //    tercero con concesión vería su foto.
    const authorized = await authorizeOriginal(versionId, uid);
    if (!authorized.ok) return fail(authorized.code, authorized.status);
    return serve({ bucket: authorized.bucket, path: authorized.path, range, uid, route, versionId });

    // ── Piezas ─────────────────────────────────────────────────────────────
    async function serve(input: {
      bucket: string;
      path: string;
      range: string | null;
      uid: string;
      route: 'blur' | 'original';
      versionId: string;
    }): Promise<Response> {
      const signed = await sr(
        `/storage/v1/object/sign/${input.bucket}/${encodeURI(input.path)}`,
        { method: 'POST', body: JSON.stringify({ expiresIn: PHOTO_SIGN_TTL_SECONDS }) },
      );
      // Un objeto ausente y un bucket mal configurado se responden igual: no se
      // filtra por qué no hay bytes.
      if (!signed.ok) {
        log({ event: 'photo_sign_failed', route: input.route, status: signed.status });
        return fail('NOT_FOUND', 404);
      }
      const body = (await signed.json().catch(() => null)) as { signedURL?: string } | null;
      const signedPath = body?.signedURL;
      if (!signedPath) return fail('BACKEND_NOT_READY', 503);

      const upstream = await doFetch(`${deps.supabaseUrl}/storage/v1${signedPath}`, {
        headers: input.range ? { range: input.range } : {},
      });
      if (!upstream.ok || !upstream.body) {
        log({ event: 'photo_read_failed', route: input.route, status: upstream.status });
        return fail('NOT_FOUND', 404);
      }

      const mime = (upstream.headers.get('content-type') ?? '').split(';')[0]?.trim() ?? '';
      const headers = new Headers({
        'content-type': ALLOWED_MIME.has(mime) ? mime : 'application/octet-stream',
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
        'cross-origin-resource-policy': 'same-origin',
      });
      for (const key of ['content-range', 'accept-ranges', 'content-length']) {
        const value = upstream.headers.get(key);
        if (value) headers.set(key, value);
      }
      log({ event: 'photo_served', route: input.route, version: input.versionId, status: upstream.status });
      return new Response(upstream.body, { status: upstream.status, headers });
    }

    async function getVersionRow(id: string): Promise<VersionRow | null> {
      const response = await sr(
        `/rest/v1/profile_photo_versions?id=eq.${id}`
        + '&select=id,profile_id,state,blurred_path,original_bucket,original_path',
      );
      if (!response.ok) return null;
      const rows = (await response.json().catch(() => null)) as VersionRow[] | null;
      return rows?.[0] ?? null;
    }

    async function isEligible(actor: string): Promise<boolean> {
      const response = await sr('/rest/v1/rpc/is_eligible', {
        method: 'POST',
        body: JSON.stringify({ p_uid: actor }),
      });
      if (!response.ok) return false; // fail-closed
      return (await response.json().catch(() => false)) === true;
    }

    /** Un evento `read_original` por apertura; la tabla no expone nada al cliente. */
    async function auditSelfRead(actor: string): Promise<boolean> {
      const response = await sr('/rest/v1/photo_reveal_events', {
        method: 'POST',
        headers: { prefer: 'return=minimal' },
        body: JSON.stringify({ actor_profile_id: actor, action: 'read_original' }),
      });
      if (!response.ok) log({ event: 'photo_self_audit_failed', status: response.status });
      return response.ok;
    }

    async function authorizeOriginal(
      photoVersionId: string,
      viewerProfileId: string,
    ): Promise<{ ok: true; bucket: string; path: string } | { ok: false; code: FailureCode; status: number }> {
      const response = await sr('/rest/v1/rpc/photo_authorize_original', {
        method: 'POST',
        body: JSON.stringify({ p_photo_version_id: photoVersionId, p_viewer_profile_id: viewerProfileId }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null;
        return { ok: false, ...mapDomainError(body?.message) };
      }
      const rows = (await response.json().catch(() => null)) as
        | Array<{ original_bucket?: string; original_path?: string }>
        | null;
      const grant = rows?.[0];
      // Sin coordenadas no hay nada que servir: nunca se cae a la ruta de la fila.
      if (!grant?.original_bucket || !grant.original_path) return { ok: false, code: 'FORBIDDEN', status: 403 };
      return { ok: true, bucket: grant.original_bucket, path: grant.original_path };
    }

    async function actorFromBearer(request: Request): Promise<string | null> {
      const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
      if (!token) return null;
      const response = await doFetch(`${deps.supabaseUrl}/auth/v1/user`, {
        headers: { apikey: deps.anonKey, authorization: `Bearer ${token}` },
      });
      if (!response.ok) return null;
      const user = (await response.json().catch(() => null)) as { id?: string } | null;
      return typeof user?.id === 'string' && user.id ? user.id : null;
    }
  };
}

/**
 * `NOT_AUTHORIZED` cubre sin concesión, revocada, expirada, bloqueada e
 * invalidada: el cliente no necesita distinguirlas y el servidor no las revela.
 */
function mapDomainError(message: string | undefined): { code: FailureCode; status: number } {
  switch (message) {
    case 'NOT_AUTHORIZED': return { code: 'FORBIDDEN', status: 403 };
    case 'ONBOARDING_REQUIRED': return { code: 'ONBOARDING_REQUIRED', status: 403 };
    case 'NOT_FOUND': return { code: 'NOT_FOUND', status: 404 };
    case 'INVALID_INPUT: viewer': return { code: 'INVALID_INPUT', status: 400 };
    // Un P0001 desconocido no se convierte en éxito ni en 200 vacío.
    default: return { code: 'BACKEND_NOT_READY', status: 503 };
  }
}

function fail(code: FailureCode, status: number): Response {
  return new Response(
    JSON.stringify({ ok: false, code, message: MESSAGES[code], retryable: false }),
    {
      status,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    },
  );
}
