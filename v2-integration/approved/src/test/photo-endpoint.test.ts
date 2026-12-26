import { describe, expect, it, vi } from 'vitest';
import { createPhotoEndpoint, PHOTO_SIGN_TTL_SECONDS } from '@/server/photo/handler';
import { isValidServiceRoleKey, maybeHandlePhotoRequest } from '@/server/photo/route';

const URL_BASE = 'https://qaabc.supabase.co';
const UID_OWNER = '11111111-1111-4111-8111-111111111111';
const UID_VIEWER = '22222222-2222-4222-8222-222222222222';
const VERSION = '33333333-3333-4333-8333-333333333333';
const HANDLE = `pv:${VERSION}`;
const ORIGINAL_PATH = `${UID_OWNER}/v1/original.jpg`;
const BLUR_PATH = `${UID_OWNER}/v1/original-blur.jpg`;

type Overrides = {
  actor?: string | null;
  row?: Record<string, unknown> | null;
  eligible?: boolean;
  authorize?: { status: number; message?: string } | { rows: Array<Record<string, unknown>> } | null;
  auditOk?: boolean;
  signOk?: boolean;
  upstream?: { status: number; bytes: number; mime: string };
};

function fakeFetch(overrides: Overrides = {}) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const impl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith('/auth/v1/user')) {
      return overrides.actor === null
        ? new Response('{}', { status: 401 })
        : Response.json({ id: overrides.actor ?? UID_OWNER });
    }
    if (url.includes('/rest/v1/profile_photo_versions')) {
      const row = overrides.row === undefined
        ? { id: VERSION, profile_id: UID_OWNER, state: 'ready', blurred_path: BLUR_PATH,
            original_bucket: 'profile-original', original_path: ORIGINAL_PATH }
        : overrides.row;
      return Response.json(row === null ? [] : [row]);
    }
    if (url.endsWith('/rpc/is_eligible')) {
      return Response.json(overrides.eligible ?? true);
    }
    if (url.endsWith('/rpc/photo_authorize_original')) {
      const authorize = overrides.authorize ?? { rows: [{ original_bucket: 'profile-original', original_path: ORIGINAL_PATH }] };
      if ('status' in authorize) return new Response(JSON.stringify({ message: authorize.message }), { status: authorize.status });
      return Response.json(authorize.rows);
    }
    if (url.includes('/rest/v1/photo_reveal_events')) {
      return new Response(null, { status: overrides.auditOk === false ? 500 : 201 });
    }
    // La URL firmada se pide ANTES que la de firma: comparten prefijo.
    if (url.endsWith('/object/sign/signed-token')) {
      const upstream = overrides.upstream ?? { status: 200, bytes: 4, mime: 'image/jpeg' };
      return new Response(new Uint8Array(upstream.bytes).fill(0xff), {
        status: upstream.status,
        headers: { 'content-type': upstream.mime, 'content-range': upstream.status === 206 ? 'bytes 0-3/4' : '' },
      });
    }
    if (url.includes('/storage/v1/object/sign/')) {
      if (overrides.signOk === false) return new Response('{"error":"not_found"}', { status: 400 });
      return Response.json({ signedURL: '/object/sign/signed-token' });
    }
    throw new Error(`unexpected fetch: ${url}`);
  }) as typeof fetch;
  return { impl, calls };
}

function endpoint(overrides: Overrides = {}) {
  const { impl, calls } = fakeFetch(overrides);
  const handle = createPhotoEndpoint({ supabaseUrl: URL_BASE, anonKey: 'anon-key', serviceRoleKey: 'sr-key', fetchImpl: impl });
  return { handle, calls };
}

function request(route: 'blur' | 'original', query: string, token: string | null = 'user-token', init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (token) headers.set('authorization', `Bearer ${token}`);
  return new Request(`${URL_BASE}${route === 'blur' ? '/api/photo/blur' : '/api/photo/original'}?${query}`, { ...init, headers });
}

const ok = `h=${encodeURIComponent(HANDLE)}&v=${VERSION}`;

describe('runtime de foto — contrato de superficie', () => {
  it('no responde a otras rutas', async () => {
    const { handle } = endpoint();
    expect(await handle(new Request('https://x/api/photo/otra'))).toBeNull();
    expect(await handle(new Request('https://x/api/assistant/ask'))).toBeNull();
  });

  it('rechaza métodos que no son GET/HEAD sin ejecutar nada', async () => {
    const { handle, calls } = endpoint();
    const response = await handle(request('blur', ok, 'user-token', { method: 'POST' }));
    expect(response?.status).toBe(405);
    expect(calls).toHaveLength(0);
  });

  it('exige bearer: sin token no se consulta la base', async () => {
    const { handle, calls } = endpoint();
    const response = await handle(request('blur', ok, null));
    expect(response?.status).toBe(401);
    expect((await response!.json()).code).toBe('AUTH_REQUIRED');
    expect(calls).toHaveLength(0);
  });

  it('rechaza handle malformado y versión incoherente antes de consultar', async () => {
    const { handle, calls } = endpoint();
    expect((await handle(request('blur', `h=pv:not-a-uuid&v=${VERSION}`)))?.status).toBe(400);
    expect((await handle(request('blur', `h=${encodeURIComponent(HANDLE)}&v=44444444-4444-4444-8444-444444444444`)))?.status).toBe(400);
    expect(calls.filter((call) => call.url.includes('/rest/v1/'))).toHaveLength(0);
  });

  it('una versión retirada no se sirve', async () => {
    const { handle } = endpoint({ row: { id: VERSION, profile_id: UID_OWNER, state: 'retired', blurred_path: BLUR_PATH,
      original_bucket: 'profile-original', original_path: ORIGINAL_PATH } });
    expect((await handle(request('blur', ok)))?.status).toBe(404);
  });
});

describe('blur', () => {
  it('sirve el derivado propio durante onboarding sin exigir elegibilidad', async () => {
    const { handle, calls } = endpoint({ actor: UID_OWNER, eligible: false });
    const response = await handle(request('blur', ok));
    expect(response?.status).toBe(200);
    expect(calls.some((call) => call.url.endsWith('/rpc/is_eligible'))).toBe(false);
  });

  it('no firma si el actor no es elegible', async () => {
    const { handle, calls } = endpoint({ actor: UID_VIEWER, eligible: false });
    const response = await handle(request('blur', ok));
    expect(response?.status).toBe(403);
    expect((await response!.json()).code).toBe('ONBOARDING_REQUIRED');
    expect(calls.some((call) => call.url.includes('/storage/v1/object/sign/'))).toBe(false);
  });

  it('sirve bytes con TTL corto y sin exponer bucket ni ruta', async () => {
    const { handle, calls } = endpoint({ actor: UID_VIEWER, upstream: { status: 200, bytes: 8, mime: 'image/jpeg' } });
    const response = await handle(request('blur', ok));
    expect(response?.status).toBe(200);
    expect(response?.headers.get('content-type')).toBe('image/jpeg');
    expect(response?.headers.get('cache-control')).toBe('private, no-store');
    expect((await response!.arrayBuffer()).byteLength).toBe(8);

    const sign = calls.find((call) => call.url.includes('/object/sign/'));
    expect(sign?.url).toContain('profile-blurred');
    expect(JSON.parse(String(sign?.init?.body))).toEqual({ expiresIn: PHOTO_SIGN_TTL_SECONDS });
    expect(String(sign?.init?.headers)).toBeDefined();
    expect(JSON.stringify([...response!.headers.entries()])).not.toContain('signed-token');
  });

  it('un objeto ausente se responde 404 sin filtrar la causa', async () => {
    const { handle } = endpoint({ actor: UID_VIEWER, signOk: false });
    const response = await handle(request('blur', ok));
    expect(response?.status).toBe(404);
  });
});

describe('original ajeno', () => {
  it('autoriza con el uid del token, nunca con un id de la petición', async () => {
    const { handle, calls } = endpoint({ actor: UID_VIEWER });
    const response = await handle(request('original', `${ok}&viewer=${UID_OWNER}&viewer_profile_id=${UID_OWNER}`));
    expect(response?.status).toBe(200);
    const authorize = calls.find((call) => call.url.endsWith('/rpc/photo_authorize_original'));
    expect(JSON.parse(String(authorize?.init?.body))).toEqual({
      p_photo_version_id: VERSION,
      p_viewer_profile_id: UID_VIEWER,
    });
  });

  it('sin concesión responde FORBIDDEN y no firma nada', async () => {
    const { handle, calls } = endpoint({ actor: UID_VIEWER, authorize: { status: 400, message: 'NOT_AUTHORIZED' } });
    const response = await handle(request('original', ok));
    expect(response?.status).toBe(403);
    expect((await response!.json()).code).toBe('FORBIDDEN');
    expect(calls.some((call) => call.url.includes('/storage/v1/object/sign/'))).toBe(false);
  });

  it('un P0001 desconocido no se convierte en éxito', async () => {
    const { handle } = endpoint({ actor: UID_VIEWER, authorize: { status: 400, message: 'ALGO_NUEVO' } });
    const response = await handle(request('original', ok));
    expect(response?.status).toBe(503);
    expect((await response!.json()).code).toBe('BACKEND_NOT_READY');
  });

  it('reenvía Range y devuelve 206', async () => {
    const { handle, calls } = endpoint({ actor: UID_VIEWER, upstream: { status: 206, bytes: 4, mime: 'image/jpeg' } });
    const response = await handle(request('original', ok, 'user-token', { headers: { range: 'bytes=0-3' } }));
    expect(response?.status).toBe(206);
    expect(response?.headers.get('content-range')).toBe('bytes 0-3/4');
    expect(calls.some((call) => call.init?.headers && 'range' in (call.init.headers as Record<string, string>))).toBe(true);
  });
});

describe('original propio (D-PHOTO-SELF-01)', () => {
  it('se sirve sin reveal y sin llamar a photo_authorize_original', async () => {
    const { handle, calls } = endpoint({ actor: UID_OWNER });
    const response = await handle(request('original', ok));
    expect(response?.status).toBe(200);
    expect(calls.some((call) => call.url.endsWith('/rpc/photo_authorize_original'))).toBe(false);
  });

  it('deja auditoría de la apertura', async () => {
    const { handle, calls } = endpoint({ actor: UID_OWNER });
    await handle(request('original', ok));
    const audit = calls.find((call) => call.url.includes('/rest/v1/photo_reveal_events'));
    expect(JSON.parse(String(audit?.init?.body))).toEqual({ actor_profile_id: UID_OWNER, action: 'read_original' });
  });

  it('sin auditoría no hay entrega', async () => {
    const { handle } = endpoint({ actor: UID_OWNER, auditOk: false });
    expect((await handle(request('original', ok)))?.status).toBe(503);
  });

  it('una versión retirada del propio dueño tampoco se sirve', async () => {
    const { handle } = endpoint({ actor: UID_OWNER, row: { id: VERSION, profile_id: UID_OWNER, state: 'retired',
      blurred_path: BLUR_PATH, original_bucket: 'profile-original', original_path: ORIGINAL_PATH } });
    expect((await handle(request('original', ok)))?.status).toBe(404);
  });
});

describe('composición del endpoint', () => {
  const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const jwt = (payload: Record<string, unknown>) => `h.${b64(payload)}.s`;
  const env = (key: string) => ({ VITE_SUPABASE_URL: URL_BASE, VITE_SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: key });

  it('sólo acepta una clave service_role del mismo proyecto', () => {
    expect(isValidServiceRoleKey(jwt({ role: 'service_role', ref: 'qaabc' }), URL_BASE)).toBe(true);
    expect(isValidServiceRoleKey(jwt({ role: 'anon', ref: 'qaabc' }), URL_BASE)).toBe(false);
    expect(isValidServiceRoleKey(jwt({ role: 'service_role', ref: 'zzzother' }), URL_BASE)).toBe(false);
    expect(isValidServiceRoleKey('no-es-un-jwt', URL_BASE)).toBe(false);
  });

  it('sin clave, con clave anon o con otro proyecto responde 503 fail-closed', async () => {
    const url = `${URL_BASE}/api/photo/blur?${ok}`;
    expect((await maybeHandlePhotoRequest(new Request(url), {}))?.status).toBe(503);
    expect((await maybeHandlePhotoRequest(new Request(url), env(jwt({ role: 'anon', ref: 'qaabc' }))))?.status).toBe(503);
    expect((await maybeHandlePhotoRequest(new Request(url), env(jwt({ role: 'service_role', ref: 'zzzother' }))))?.status).toBe(503);
  });

  it('deja pasar las rutas ajenas sin componer nada', async () => {
    expect(await maybeHandlePhotoRequest(new Request(`${URL_BASE}/otra`), {})).toBeNull();
  });
});
