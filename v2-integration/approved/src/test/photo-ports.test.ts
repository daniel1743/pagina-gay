import { describe, expect, it } from 'vitest';
import { attachPhotoRuntimePorts } from '@/v2/photo-ports';
import { createUnavailablePorts } from '@/contracts/runtime';
import type { Operation, Ports, RequestContext } from '@/contracts/ports';

const CONTEXT: RequestContext = { scopeRevision: 'scope-0' };
const HANDLE = 'pv:33333333-3333-4333-8333-333333333333';
const VERSION = '33333333-3333-4333-8333-333333333333';

function harness(options: { token?: string | null; response?: Response | (() => never) } = {}) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    if (typeof options.response === 'function') return options.response();
    return options.response ?? new Response(new Uint8Array(16), { status: 200 });
  }) as typeof fetch;
  const ports = attachPhotoRuntimePorts(createUnavailablePorts(), {
    accessToken: () => options.token === undefined ? 'user-token' : options.token,
    baseUrl: '',
    fetchImpl,
  });
  return { ports, calls };
}

// Objeto real, no `never`: `never` no se puede expandir (`{ ...readOriginal }`),
// y el test necesita ampliarlo para probar `range`.
const readOriginal = { presentationHandle: HANDLE, photoVersion: VERSION, range: null };

describe('adaptador cliente de foto', () => {
  it('sin sesión no llama a la red y devuelve AUTH_REQUIRED', async () => {
    const { ports, calls } = harness({ token: null });
    const result = await ports.invoke('photo.readOriginal', readOriginal, CONTEXT);
    expect(result).toMatchObject({ ok: false, code: 'AUTH_REQUIRED' });
    expect(calls).toHaveLength(0);
  });

  it('pide bytes al endpoint del servidor con el bearer de la sesión', async () => {
    const { ports, calls } = harness();
    const result = await ports.invoke('photo.readBlurred', readOriginal, CONTEXT);
    expect(result.ok).toBe(true);
    expect(result.ok && (result.data as Blob).size).toBe(16);
    expect(calls[0]?.url).toBe(`/api/photo/blur?h=${encodeURIComponent(HANDLE)}&v=${VERSION}`);
    expect((calls[0]?.init?.headers as Record<string, string>).authorization).toBe('Bearer user-token');
  });

  it('sólo reenvía Range en el original', async () => {
    const original = harness();
    await original.ports.invoke('photo.readOriginal', { ...readOriginal, range: 'bytes=0-9' } as never, CONTEXT);
    expect((original.calls[0]?.init?.headers as Record<string, string>).range).toBe('bytes=0-9');

    const blur = harness();
    await blur.ports.invoke('photo.readBlurred', { ...readOriginal, range: 'bytes=0-9' } as never, CONTEXT);
    expect((blur.calls[0]?.init?.headers as Record<string, string>).range).toBeUndefined();
  });

  it('un handle o una versión que no son texto no llegan a la red', async () => {
    const { ports, calls } = harness();
    const result = await ports.invoke('photo.readOriginal', { presentationHandle: 1, photoVersion: VERSION } as never, CONTEXT);
    expect(result).toMatchObject({ ok: false, code: 'INVALID_INPUT' });
    expect(calls).toHaveLength(0);
  });

  it('mapea el código del endpoint y no inventa éxito', async () => {
    const forbidden = harness({ response: new Response(JSON.stringify({ ok: false, code: 'FORBIDDEN' }), { status: 403 }) });
    expect(await forbidden.ports.invoke('photo.readOriginal', readOriginal, CONTEXT)).toMatchObject({ ok: false, code: 'FORBIDDEN' });

    const unknown = harness({ response: new Response(JSON.stringify({ code: 'ALGO_NUEVO' }), { status: 500 }) });
    expect(await unknown.ports.invoke('photo.readOriginal', readOriginal, CONTEXT)).toMatchObject({ ok: false, code: 'SERVICE_ERROR' });
  });

  it('un cuerpo vacío no es una foto', async () => {
    const { ports } = harness({ response: new Response(new Uint8Array(0), { status: 200 }) });
    expect(await ports.invoke('photo.readBlurred', readOriginal, CONTEXT)).toMatchObject({ ok: false, code: 'NOT_CONFIRMED' });
  });

  it('un fallo de red es service error reintentable', async () => {
    const { ports } = harness({ response: () => { throw new TypeError('offline'); } });
    expect(await ports.invoke('photo.readBlurred', readOriginal, CONTEXT)).toMatchObject({ ok: false, code: 'SERVICE_ERROR', retryable: true });
  });

  it('cualquier otra operación se delega al adaptador base, que sigue cerrado', async () => {
    const { ports, calls } = harness();
    const result = await ports.invoke('chat.sendMessage' as Operation, {} as never, CONTEXT);
    expect(result.ok).toBe(false);
    expect(calls).toHaveLength(0);
    expect(ports.subscribe).toBeTypeOf('function');
  });

  it('una petición abortada no se sirve como si fuera válida', async () => {
    const { ports, calls } = harness();
    const controller = new AbortController();
    controller.abort();
    const result = await ports.invoke('photo.readBlurred', readOriginal, { ...CONTEXT, signal: controller.signal } as RequestContext);
    expect(result).toMatchObject({ ok: false, code: 'SESSION_CHANGED' });
    expect(calls).toHaveLength(0);
  });
});

describe('composición', () => {
  it('el adaptador no toca Storage ni conoce bucket ni ruta', () => {
    const { ports } = harness();
    expect(typeof (ports as Ports).invoke).toBe('function');
    const source = attachPhotoRuntimePorts.toString();
    expect(source).not.toMatch(/profile-original|profile-blurred|supabase\.co|signedURL/);
  });
});
