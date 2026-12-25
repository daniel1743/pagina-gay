import { describe, expect, it } from 'vitest';
import { attachPhotoRuntimePorts } from '@/v2/photo-ports';
import { createUnavailablePorts } from '@/contracts/runtime';
import type { RequestContext } from '@/contracts/ports';

const CONTEXT: RequestContext = { scopeRevision: 'scope-0' };
const OWNER = '11111111-1111-4111-8111-111111111111';
const VERSION = '33333333-3333-4333-8333-333333333333';
const FOLDER = '75f3909d-bee7-43f5-a3cc-6cc80470c02c';
const SUPABASE = { url: 'https://qa.supabase.co', anonKey: 'anon-key' } as const;

type Call = { url: string; init?: RequestInit };
type Reply = Response | ((call: Call) => Response);

function vm(overrides: Record<string, unknown> = {}) {
  return {
    operationId: VERSION,
    photoVersion: VERSION,
    state: 'pending_upload',
    presentation: { kind: 'none', alt: '', photoVersion: null },
    error: null,
    uploadBucket: 'profile-original',
    uploadPath: `${OWNER}/${FOLDER}/original.jpg`,
    uploadToken: null,
    ...overrides,
  };
}

function harness(replies: Reply[], options: { token?: string | null; withSupabase?: boolean } = {}) {
  const calls: Call[] = [];
  const queue = [...replies];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = { url: String(input), init };
    calls.push(call);
    const reply = queue.shift();
    if (reply === undefined) throw new Error(`unexpected fetch: ${call.url}`);
    return typeof reply === 'function' ? reply(call) : reply;
  }) as typeof fetch;

  const ports = attachPhotoRuntimePorts(createUnavailablePorts(), {
    accessToken: () => (options.token === undefined ? 'user-token' : options.token),
    supabase: options.withSupabase === false ? undefined : SUPABASE,
    fetchImpl,
  });
  return { ports, calls };
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('foto — mutaciones cliente', () => {
  it('beginUpload llama al RPC server-side y no expone ruta ni bucket', async () => {
    const { ports, calls } = harness([json(vm())]);
    const result = await ports.invoke('photo.beginUpload', { byteSize: 1234, mimeType: 'image/jpeg' } as never, CONTEXT);

    expect(result.ok).toBe(true);
    expect(result.ok && result.data).toEqual({
      operationId: VERSION,
      photoVersion: VERSION,
      state: 'pending_upload',
      presentation: { kind: 'none', alt: '', photoVersion: null },
      error: null,
    });
    expect(JSON.stringify(result)).not.toMatch(/uploadPath|uploadBucket|profile-original/);
    expect(calls[0]?.url).toBe('https://qa.supabase.co/rest/v1/rpc/photo_begin_upload');
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ p_byte_size: 1234, p_mime: 'image/jpeg' }));
    const headers = calls[0]?.init?.headers as Record<string, string>;
    expect(headers.authorization).toBe('Bearer user-token');
    expect(headers.apikey).toBe('anon-key');
    expect(headers.authorization).not.toContain('service');
  });

  it('upload escribe en la ruta exacta emitida por el servidor, con el JWT del usuario', async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });
    const { ports, calls } = harness([
      json(vm()),
      json({ Key: `${OWNER}/${FOLDER}/original.jpg` }),
    ]);
    const result = await ports.invoke('photo.upload', { operationId: VERSION, bytes: blob } as never, CONTEXT);

    expect(result.ok).toBe(true);
    expect(result.ok && result.data).toMatchObject({ operationId: VERSION, state: 'pending_upload' });
    expect(calls).toHaveLength(2);
    expect(calls[0]?.url).toContain('/rest/v1/rpc/photo_begin_upload');
    expect(calls[1]?.url).toBe(`https://qa.supabase.co/storage/v1/object/profile-original/${OWNER}/${FOLDER}/original.jpg`);
    expect(calls[1]?.init?.method).toBe('POST');
    const headers = calls[1]?.init?.headers as Record<string, string>;
    expect(headers.authorization).toBe('Bearer user-token');
    // Sin upsert: el bucket sólo concede INSERT; un UPDATE exigiría una policy
    // que permitiría sobrescribir el original activo.
    expect(headers['x-upsert']).toBeUndefined();
    expect(headers['content-type']).toBe('image/jpeg');
    expect(JSON.stringify(result)).not.toMatch(/profile-original|original\.jpg/);
  });

  it('un reintento sobre la misma ruta (409 Duplicate) es idempotente, no un fallo', async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' });
    const { ports } = harness([
      json(vm()),
      json({ statusCode: '409', error: 'Duplicate', message: 'The resource already exists' }, 409),
    ]);
    const result = await ports.invoke('photo.upload', { operationId: VERSION, bytes: blob } as never, CONTEXT);
    expect(result).toMatchObject({ ok: true, data: { operationId: VERSION, state: 'pending_upload' } });
  });

  it('una ruta emitida fuera del contrato no llega a Storage', async () => {
    const blob = new Blob([new Uint8Array([1])], { type: 'image/jpeg' });
    for (const uploadPath of ['qa/20261028/a-1.jpg', `${OWNER}/../x/original.jpg`, `${OWNER}/${FOLDER}/../../x`]) {
      const { ports, calls } = harness([json(vm({ uploadPath }))]);
      const result = await ports.invoke('photo.upload', { operationId: VERSION, bytes: blob } as never, CONTEXT);
      expect(result).toMatchObject({ ok: false, code: 'BACKEND_NOT_READY' });
      expect(calls).toHaveLength(1);
    }
  });

  it('activate envía la versión esperada y mapea processing', async () => {
    const { ports, calls } = harness([json(vm({ state: 'processing' }))]);
    const result = await ports.invoke('photo.activate', {
      operationId: VERSION,
      expectedPhotoVersion: '44444444-4444-4444-8444-444444444444',
      clientMutationId: 'm1',
    } as never, CONTEXT);

    expect(result.ok && result.data).toMatchObject({ state: 'processing' });
    expect(calls[0]?.url).toContain('/rest/v1/rpc/photo_activate');
    expect(calls[0]?.init?.body).toBe(JSON.stringify({
      p_operation_id: VERSION,
      p_expected_photo_version: '44444444-4444-4444-8444-444444444444',
      p_client_mutation_id: 'm1',
    }));
  });

  it('getRules proyecta los siete campos del RPC', async () => {
    const { ports } = harness([json({
      revision: '2026-10-28', recipeVersion: 'blur-v1', mimeTypes: ['image/jpeg'],
      maxBytes: 10485760, minWidth: 320, minHeight: 320, maxPixels: 40000000,
    })]);
    const result = await ports.invoke('photo.getRules', undefined as never, CONTEXT);
    expect(result).toEqual({
      ok: true,
      data: {
        revision: '2026-10-28', recipeVersion: 'blur-v1', mimeTypes: ['image/jpeg'],
        maxBytes: 10485760, minWidth: 320, minHeight: 320, maxPixels: 40000000,
      },
    });
  });

  it('traduce errores de dominio sin inventar éxito', async () => {
    const changed = harness([json({ code: 'P0001', message: 'PHOTO_VERSION_CHANGED' }, 400)]);
    expect(await changed.ports.invoke('photo.activate', { operationId: VERSION, expectedPhotoVersion: null } as never, CONTEXT))
      .toMatchObject({ ok: false, code: 'PHOTO_VERSION_CHANGED', retryable: false });

    const inProgress = harness([json({ code: 'P0001', message: 'PHOTO_IN_PROGRESS' }, 400)]);
    expect(await inProgress.ports.invoke('photo.beginUpload', { byteSize: 1, mimeType: 'image/jpeg' } as never, CONTEXT))
      .toMatchObject({ ok: false, code: 'PHOTO_PROCESSING', retryable: true });

    const unknown = harness([json({ code: 'P0001', message: 'ALGO_NUEVO' }, 500)]);
    expect(await unknown.ports.invoke('photo.getOperation', { operationId: VERSION } as never, CONTEXT))
      .toMatchObject({ ok: false, code: 'SERVICE_ERROR', retryable: true });
  });

  it('sin sesión o sin configuración pública falla cerrado y no toca la red', async () => {
    const noToken = harness([], { token: null });
    expect(await noToken.ports.invoke('photo.beginUpload', { byteSize: 1, mimeType: 'image/jpeg' } as never, CONTEXT))
      .toMatchObject({ ok: false, code: 'AUTH_REQUIRED' });
    expect(noToken.calls).toHaveLength(0);

    const noConfig = harness([], { withSupabase: false });
    expect(await noConfig.ports.invoke('photo.getRules', undefined as never, CONTEXT))
      .toMatchObject({ ok: false, code: 'BACKEND_NOT_READY' });
    expect(noConfig.calls).toHaveLength(0);
  });

  it('un fallo de red en la subida es reintentable', async () => {
    const blob = new Blob([new Uint8Array([1])], { type: 'image/jpeg' });
    const { ports } = harness([json(vm()), () => { throw new TypeError('offline'); }]);
    expect(await ports.invoke('photo.upload', { operationId: VERSION, bytes: blob } as never, CONTEXT))
      .toMatchObject({ ok: false, code: 'SERVICE_ERROR', retryable: true });
  });
});
