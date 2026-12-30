/**
 * `V2_AUTH_SESSION_CLIENT_ADAPTER_AND_PHOTO_BEARER_BRIDGE_R1` — adaptador de
 * sesión de cliente y puente del bearer de foto.
 *
 * Cada `it` lleva el número de la prueba del gate. Las que miden código
 * (`10c`, `12`) leen el árbol real; las demás ejecutan el adaptador con un
 * `fetch` de mentira: **ninguna habla con Supabase**, ni crea usuarios, ni
 * toca Production.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { effectiveAvailability } from '@/v2/availability';
import { createUnavailablePorts } from '@/contracts/runtime';
import { PHOTO_ENDPOINT_PATHS } from '@/shared/photo-endpoint-paths';
import { PRODUCTION_REF, QA_ALLOWED_REF, RUNTIME_ENVIRONMENTS } from '@/shared/runtime-environment';
import {
  createSessionStorageVault,
  createMemorySessionVault,
  decodeStoredSession,
  defaultSessionVault,
  SESSION_STORAGE_KEY,
} from '@/v2/auth/session-vault';
import {
  createSupabaseAuthSession,
  decodeSessionTokens,
  mapAuthFailure,
  type AuthEnvironment,
  type AuthEventKind,
} from '@/v2/auth/supabase-auth-session';
import { attachAuthSessionPorts } from '@/v2/auth/auth-ports';
import {
  attachPhotoRuntimePorts,
  photoRuntimeAccessToken,
  setPhotoRuntimeAccessToken,
} from '@/v2/photo-ports';
import type { RegistrationLegalIntent } from '@/contracts/models';

const ROOT = join(__dirname, '..', '..');
const PROD_URL = RUNTIME_ENVIRONMENTS.production.supabaseUrl;
const QA_URL = RUNTIME_ENVIRONMENTS.qa.supabaseUrl;

const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const anonJwt = (ref: string) => `h.${b64({ role: 'anon', ref })}.s`;
const userJwt = (sub: string, nonce: string) => `h.${b64({ role: 'authenticated', sub, s: nonce })}.s`;

const PROD_ENV = { url: PROD_URL, anonKey: anonJwt(PRODUCTION_REF) } as const;
const QA_ENV = { target: 'qa', qaAllowedRef: QA_ALLOWED_REF, url: QA_URL, anonKey: anonJwt(QA_ALLOWED_REF) } as const;

type Call = Readonly<{ url: string; init: RequestInit }>;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function sessionBody(options: { userId?: string; nonce?: string; refreshToken?: string; expiresIn?: number } = {}) {
  const userId = options.userId ?? 'user-a';
  const nonce = options.nonce ?? 'n1';
  return {
    access_token: userJwt(userId, nonce),
    refresh_token: options.refreshToken ?? 'rt-1',
    expires_in: options.expiresIn ?? 3600,
    user: { id: userId },
  };
}

/**
 * Un `fetch` que sólo responde lo que la prueba decide. Ninguna URL sale de
 * aquí: si una prueba llama a una ruta no declarada, recibe un 500 y falla.
 */
function recorder(handler: (call: Call) => Response) {
  const calls: Call[] = [];
  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const call: Call = { url: String(input), init: init ?? {} };
    calls.push(call);
    return handler(call);
  };
  return { calls, fetchImpl: fetchImpl as unknown as typeof fetch };
}

function route(table: {
  password?: () => Response;
  refresh?: () => Response;
  signup?: () => Response;
  logout?: () => Response;
}) {
  return (call: Call): Response => {
    if (call.url.includes('grant_type=password') && table.password) return table.password();
    if (call.url.includes('grant_type=refresh_token') && table.refresh) return table.refresh();
    if (call.url.endsWith('/auth/v1/signup') && table.signup) return table.signup();
    if (call.url.endsWith('/auth/v1/logout') && table.logout) return table.logout();
    return json({ msg: `ruta no declarada en esta prueba: ${call.url}` }, 500);
  };
}

/** Temporizadores de mentira: la prueba decide cuándo se renueva. */
function fakeTimers() {
  const pending = new Map<number, () => void>();
  let next = 1;
  return {
    timers: {
      setTimeout(handler: () => void, _ms: number) {
        const id = next++;
        pending.set(id, handler);
        return id;
      },
      clearTimeout(id: unknown) {
        pending.delete(id as number);
      },
    },
    get size() {
      return pending.size;
    },
    fire() {
      const handlers = [...pending.values()];
      pending.clear();
      for (const handler of handlers) handler();
    },
  };
}

const settle = async (rounds = 4) => {
  for (let i = 0; i < rounds; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

type Harness = Readonly<{
  session: ReturnType<typeof createSupabaseAuthSession>;
  calls: Call[];
  clock: { now: number };
  timers: ReturnType<typeof fakeTimers>;
  events: AuthEventKind[];
  vault: ReturnType<typeof createMemorySessionVault>;
}>;

function harness(
  env: Record<string, unknown>,
  handler: (call: Call) => Response | Promise<Response>,
  options: { stored?: { v: 1; userId: string; refreshToken: string } | null } = {},
): Harness {
  const calls: Call[] = [];
  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const call: Call = { url: String(input), init: init ?? {} };
    calls.push(call);
    return handler(call);
  };
  const clock = { now: 1_000_000 };
  const timers = fakeTimers();
  const vault = createMemorySessionVault();
  if (options.stored) vault.write(options.stored);
  const session = createSupabaseAuthSession({
    env: env as AuthEnvironment,
    fetchImpl: fetchImpl as unknown as typeof fetch,
    vault,
    now: () => clock.now,
    timers: timers.timers,
  });
  const events: AuthEventKind[] = [];
  session.subscribe((event) => events.push(event.kind));
  return { session, calls, clock, timers, events, vault };
}

beforeEach(() => {
  setPhotoRuntimeAccessToken(null);
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('A. adaptador de sesión: entorno resuelto por runtime-environment-v1', () => {
  it('8. un entorno inválido deja el adaptador NO configurado y no hace ninguna petición', async () => {
    const mismatched = harness({ url: 'https://otro.supabase.co', anonKey: anonJwt(PRODUCTION_REF) }, () => json({}));
    expect(mismatched.session.configured).toBe(false);
    expect(mismatched.session.denial).toBe('url_mismatch');
    expect(mismatched.session.target).toBeNull();
    const state = await mismatched.session.getState();
    expect(state.ok).toBe(false);
    if (!state.ok) expect(state.code).toBe('BACKEND_NOT_READY');
    expect(mismatched.calls).toHaveLength(0);

    const unknown = harness({ target: 'staging', url: PROD_URL, anonKey: anonJwt(PRODUCTION_REF) }, () => json({}));
    expect(unknown.session.configured).toBe(false);
    expect(unknown.session.denial).toBe('unknown_target');
    await expect(unknown.session.signIn('a@b.c', 'x')).resolves.toMatchObject({ ok: false, code: 'BACKEND_NOT_READY' });
    expect(unknown.calls).toHaveLength(0);
  });

  it('QA autorizado requiere ref explícito; Production es el valor por ausencia', async () => {
    const prod = harness(PROD_ENV, () => json({}));
    expect(prod.session.configured).toBe(true);
    expect(prod.session.target).toBe('production');

    const qa = harness(QA_ENV, () => json({}));
    expect(qa.session.configured).toBe(true);
    expect(qa.session.denial).toBeNull();

    const qaWithoutKey = harness({ target: 'qa', url: QA_URL, anonKey: anonJwt(QA_ALLOWED_REF) }, () => json({}));
    expect(qaWithoutKey.session.configured).toBe(false);
    expect(qaWithoutKey.session.denial).toBe('qa_not_authorized');

    // Como QA y Production comparten el ref autorizado, la URL coincide; sin
    // target explícito debe prevalecer Production por ausencia.
    const qaUrlAsProd = harness({ url: QA_URL, anonKey: anonJwt(QA_ALLOWED_REF) }, () => json({}));
    expect(qaUrlAsProd.session.configured).toBe(true);
    expect(qaUrlAsProd.session.target).toBe('production');
  });

  it('9. el navegador no puede inyectar un project ref arbitrario', async () => {
    // El tipo `AuthEnvironment` no declara ningún campo de ref; si alguien lo
    // cuela en tiempo de ejecución, se ignora por completo.
    const injected = harness({ ...PROD_ENV, ref: 'proyecto-ajeno', projectRef: 'proyecto-ajeno' }, () => json({}));
    expect(injected.session.configured).toBe(true);
    expect(injected.session.target).toBe('production');

    const foreignUrl = harness({ url: 'https://proyecto-ajeno.supabase.co', anonKey: anonJwt(PRODUCTION_REF) }, () => json({}));
    expect(foreignUrl.session.denial).toBe('url_mismatch');

    // Clave de un proyecto distinto con URL de Production: tampoco.
    const foreignKey = harness({ url: PROD_URL, anonKey: anonJwt('zzzthird') }, () => json({}));
    expect(foreignKey.session.denial).toBe('key_ref_mismatch');
  });

  it('10a. una clave privilegiada en el cliente se rechaza antes de cualquier red', async () => {
    const privileged = harness({ url: PROD_URL, anonKey: `h.${b64({ role: 'service_role', ref: PRODUCTION_REF })}.s` }, () => json({}));
    expect(privileged.session.configured).toBe(false);
    expect(privileged.session.denial).toBe('key_not_anon');
    expect(privileged.calls).toHaveLength(0);
  });
});

describe('B/C. sesión: sin sesión, con sesión, restauración y suscripción', () => {
  it('construir el adaptador no conecta: sin sesión guardada no hay ninguna petición', async () => {
    const h = harness(PROD_ENV, route({}));
    expect(h.calls).toHaveLength(0);
    const state = await h.session.getState();
    expect(state.ok).toBe(true);
    if (state.ok) {
      expect(state.data.status).toBe('signed_out');
      expect(state.data.ownProfileId).toBeNull();
      expect(state.data.onboarding).toBeNull();
    }
    expect(h.calls).toHaveLength(0);
    expect(photoRuntimeAccessToken()).toBeNull();
  });

  it('1. sin sesión, el estado es signed_out y no se inventa identidad', async () => {
    const h = harness(PROD_ENV, route({}));
    const first = await h.session.getState();
    const second = await h.session.getState();
    expect(first.ok && first.data.status).toBe('signed_out');
    // La segunda lectura reutiliza la restauración: no vuelve a la red.
    expect(second.ok && second.data.status).toBe('signed_out');
    expect(h.calls).toHaveLength(0);
    expect(h.events).toEqual([]);
  });

  it('2. con sesión, el estado es bootstrap con el id del usuario y el bearer puesto', async () => {
    const body = sessionBody();
    const h = harness(PROD_ENV, route({ password: () => json(body) }));
    const result = await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    expect(result.ok).toBe(true);
    if (result.ok) {
      // No hay estado 'signed_in' en el contrato: autenticado sin incorporación
      // resuelta = 'bootstrap', y sin `onboarding` la app no deja pasar.
      expect(result.data.status).toBe('bootstrap');
      expect(result.data.ownProfileId).toBe('user-a');
      expect(result.data.onboarding).toBeNull();
    }
    expect(photoRuntimeAccessToken()).toBe(body.access_token);
    expect(h.events).toEqual(['SIGNED_IN']);

    // La petición lleva la clave anon y NUNCA una clave privilegiada.
    const sent = h.calls[0]!;
    expect((sent.init.headers as Record<string, string>).apikey).toBe(PROD_ENV.anonKey);
    expect(sent.url.startsWith(`${PROD_URL}/auth/v1/token?grant_type=password`)).toBe(true);
  });

  it('3. restaurar: el refresh token guardado se canjea contra el servidor y rota', async () => {
    const h = harness(
      PROD_ENV,
      route({ refresh: () => json(sessionBody({ userId: 'user-a', nonce: 'restored', refreshToken: 'rt-new' })) }),
      { stored: { v: 1, userId: 'user-a', refreshToken: 'rt-old' } },
    );
    const state = await h.session.getState();
    expect(state.ok && state.data.status).toBe('bootstrap');
    expect(state.ok && state.data.ownProfileId).toBe('user-a');
    expect(h.calls).toHaveLength(1);
    expect(h.calls[0]!.url).toContain('grant_type=refresh_token');
    expect(JSON.parse(String(h.calls[0]!.init.body))).toEqual({ refresh_token: 'rt-old' });
    // Rotación: lo guardado es el token nuevo, no el viejo.
    expect(h.vault.read()?.refreshToken).toBe('rt-new');
    expect(h.events).toEqual(['SIGNED_IN']);
    expect(photoRuntimeAccessToken()).toBe(userJwt('user-a', 'restored'));
  });

  it('3b. restaurar con el refresh token rechazado cierra la sesión y la borra', async () => {
    const h = harness(PROD_ENV, route({ refresh: () => json({ error_code: 'refresh_token_not_found' }, 400) }), {
      stored: { v: 1, userId: 'user-a', refreshToken: 'rt-muerto' },
    });
    const state = await h.session.getState();
    expect(state.ok && state.data.status).toBe('signed_out');
    expect(h.vault.read()).toBeNull();
    expect(h.events).toEqual(['SESSION_EXPIRED']);
    expect(photoRuntimeAccessToken()).toBeNull();
  });

  it('3c. si no se puede comprobar, no se declara nada: SERVICE_ERROR y la sesión guardada se conserva', async () => {
    const h = harness(PROD_ENV, () => json({ msg: 'boom' }, 503), {
      stored: { v: 1, userId: 'user-a', refreshToken: 'rt-vivo' },
    });
    const state = await h.session.getState();
    expect(state.ok).toBe(false);
    if (!state.ok) {
      expect(state.code).toBe('SERVICE_ERROR');
      expect(state.retryable).toBe(true);
    }
    expect(h.vault.read()?.refreshToken).toBe('rt-vivo');
    expect(h.events).toEqual([]);
  });

  it('4. la suscripción recibe los cambios de estado en orden', async () => {
    const seen: Array<[AuthEventKind, string | null]> = [];
    const h = harness(PROD_ENV, route({
      password: () => json(sessionBody()),
      logout: () => new Response(null, { status: 204 }),
    }));
    h.session.subscribe((event) => seen.push([event.kind, event.userId]));
    await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    await h.session.signOut();
    expect(seen).toEqual([
      ['SIGNED_IN', 'user-a'],
      ['SIGNED_OUT', null],
    ]);
  });

  it('un oyente que lanza no rompe la sesión ni impide el siguiente aviso', async () => {
    const h = harness(PROD_ENV, route({ password: () => json(sessionBody()) }));
    const seen: AuthEventKind[] = [];
    h.session.subscribe(() => {
      throw new Error('oyente roto');
    });
    h.session.subscribe((event) => seen.push(event.kind));
    const result = await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    expect(result.ok).toBe(true);
    expect(seen).toEqual(['SIGNED_IN']);
  });
});

describe('D. puente del bearer de foto', () => {
  it('5. TOKEN_REFRESHED reemplaza el bearer y no cambia el scope', async () => {
    let nonce = 'n1';
    const h = harness(PROD_ENV, route({
      password: () => json(sessionBody({ nonce })),
      refresh: () => json(sessionBody({ nonce })),
    }));
    const signed = await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    const firstToken = photoRuntimeAccessToken();
    const firstScope = signed.ok ? signed.data.scopeRevision : null;
    expect(h.timers.size).toBe(1);

    nonce = 'n2';
    h.timers.fire();
    await settle();

    const renewed = photoRuntimeAccessToken();
    expect(renewed).not.toBe(firstToken);
    expect(renewed).toBe(userJwt('user-a', 'n2'));
    expect(h.events).toEqual(['SIGNED_IN', 'TOKEN_REFRESHED']);
    const after = await h.session.getState();
    expect(after.ok && after.data.scopeRevision).toBe(firstScope);
    expect(h.vault.read()?.refreshToken).toBe('rt-1');
  });

  it('5b. con el token caducado, la siguiente lectura renueva antes de responder', async () => {
    let nonce = 'n1';
    const h = harness(PROD_ENV, route({
      password: () => json(sessionBody({ nonce, expiresIn: 3600 })),
      refresh: () => json(sessionBody({ nonce })),
    }));
    await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    nonce = 'n2';
    h.clock.now += 3_600_000;
    const state = await h.session.getState();
    expect(state.ok && state.data.status).toBe('bootstrap');
    expect(photoRuntimeAccessToken()).toBe(userJwt('user-a', 'n2'));
    expect(h.calls.filter((call) => call.url.includes('grant_type=refresh_token'))).toHaveLength(1);
  });

  it('6. SIGNED_OUT vacía el bearer, borra lo guardado y no resucita', async () => {
    const h = harness(PROD_ENV, route({
      password: () => json(sessionBody()),
      logout: () => new Response(null, { status: 204 }),
    }));
    await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    expect(photoRuntimeAccessToken()).not.toBeNull();

    const out = await h.session.signOut();
    expect(out).toEqual({ ok: true, data: { confirmed: true } });
    expect(photoRuntimeAccessToken()).toBeNull();
    expect(h.vault.read()).toBeNull();
    expect(h.timers.size).toBe(0);

    const state = await h.session.getState();
    expect(state.ok && state.data.status).toBe('signed_out');
    expect(photoRuntimeAccessToken()).toBeNull();
  });

  it('6b. si la revocación remota no llega, la sesión local se cierra igual y se informa', async () => {
    const h = harness(PROD_ENV, route({
      password: () => json(sessionBody()),
      logout: () => {
        throw new Error('sin red');
      },
    }));
    await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    const out = await h.session.signOut();
    expect(out.ok).toBe(false);
    expect(photoRuntimeAccessToken()).toBeNull();
    expect(h.vault.read()).toBeNull();
  });

  it('7. el cambio de usuario se distingue y reemplaza el bearer', async () => {
    const h = harness(PROD_ENV, route({
      password: () => json(sessionBody({ userId: 'user-a', nonce: 'a1' })),
    }));
    await h.session.signIn('a@ejemplo.test', 'contraseña-larga');
    expect(photoRuntimeAccessToken()).toBe(userJwt('user-a', 'a1'));

    // Dentro del MISMO adaptador, cambiar de usuario emite USER_SWITCHED.
    let current = 'user-a';
    const switching = createSupabaseAuthSession({
      env: PROD_ENV,
      vault: createMemorySessionVault(),
      now: () => 1_000_000,
      timers: fakeTimers().timers,
      fetchImpl: (async (input: RequestInfo | URL) =>
        String(input).includes('grant_type=password')
          ? json(sessionBody({ userId: current, nonce: `${current}-1` }))
          : json({}, 500)) as unknown as typeof fetch,
    });
    const seen: AuthEventKind[] = [];
    switching.subscribe((event) => seen.push(event.kind));
    const first = await switching.signIn('a@ejemplo.test', 'contraseña-larga');
    const firstScope = first.ok ? first.data.scopeRevision : null;
    current = 'user-b';
    const second = await switching.signIn('b@ejemplo.test', 'contraseña-larga');
    expect(seen).toEqual(['SIGNED_IN', 'USER_SWITCHED']);
    expect(second.ok && second.data.ownProfileId).toBe('user-b');
    expect(second.ok && second.data.scopeRevision).not.toBe(firstScope);
    expect(photoRuntimeAccessToken()).toBe(userJwt('user-b', 'user-b-1'));
  });

  it('10b. un token de sesión que no es del usuario se rechaza (no se instala nada)', async () => {
    const body = { ...sessionBody(), access_token: `h.${b64({ role: 'service_role', sub: 'user-a' })}.s` };
    const h = harness(PROD_ENV, route({ password: () => json(body) }));
    const result = await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('NOT_CONFIRMED');
    expect(photoRuntimeAccessToken()).toBeNull();
    expect(h.vault.read()).toBeNull();

    const otherUser = { ...sessionBody(), access_token: userJwt('user-z', 'x') };
    const mismatched = harness(PROD_ENV, route({ password: () => json(otherUser) }));
    const r2 = await mismatched.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    expect(r2.ok).toBe(false);
    expect(photoRuntimeAccessToken()).toBeNull();
  });

  it('11. el refresh token nunca viaja al runtime de foto; el bearer es el de acceso', async () => {
    const body = sessionBody();
    const h = harness(PROD_ENV, route({ password: () => json(body) }));
    await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');

    const photo = recorder(() => new Response(new Blob(['bytes']), { status: 200 }));
    const ports = attachPhotoRuntimePorts(createUnavailablePorts(), {
      accessToken: photoRuntimeAccessToken,
      fetchImpl: photo.fetchImpl,
    });
    const read = await ports.invoke(
      'photo.readBlurred',
      { presentationHandle: 'pv:00000000-0000-4000-8000-000000000000', photoVersion: 'v1' } as never,
      { scopeRevision: 'scope-0' },
    );
    expect(read.ok).toBe(true);
    expect(photo.calls).toHaveLength(1);
    const call = photo.calls[0]!;
    expect(call.url).toBe(`${PHOTO_ENDPOINT_PATHS.blur}?h=pv%3A00000000-0000-4000-8000-000000000000&v=v1`);
    expect((call.init.headers as Record<string, string>).authorization).toBe(`Bearer ${body.access_token}`);
    const everything = JSON.stringify({ url: call.url, init: call.init });
    expect(everything).not.toContain(body.refresh_token);
    expect(everything).not.toContain('apikey');
  });

  it('11b. sin sesión, el runtime de foto sigue devolviendo AUTH_REQUIRED sin tocar la red', async () => {
    const photo = recorder(() => new Response(new Blob(['bytes'])));
    const ports = attachPhotoRuntimePorts(createUnavailablePorts(), { accessToken: photoRuntimeAccessToken, fetchImpl: photo.fetchImpl });
    const read = await ports.invoke(
      'photo.readBlurred',
      { presentationHandle: 'pv:00000000-0000-4000-8000-000000000000', photoVersion: 'v1' } as never,
      { scopeRevision: 'scope-0' },
    );
    expect(read.ok).toBe(false);
    if (!read.ok) expect(read.code).toBe('AUTH_REQUIRED');
    expect(photo.calls).toHaveLength(0);
  });
});

describe('E. carreras: el estado tiene que ser honesto', () => {
  it('la hidratación comparte una sola restauración', async () => {
    const h = harness(PROD_ENV, route({ refresh: () => json(sessionBody({ nonce: 'restored' })) }), {
      stored: { v: 1, userId: 'user-a', refreshToken: 'rt-old' },
    });
    const [a, b, c] = await Promise.all([h.session.getState(), h.session.getState(), h.session.getState()]);
    expect(a.ok && b.ok && c.ok).toBe(true);
    expect(h.calls.filter((call) => call.url.includes('grant_type=refresh_token'))).toHaveLength(1);
  });

  it('la renovación es de una sola petición en vuelo aunque el timer coincida con una lectura', async () => {
    let refreshes = 0;
    const h = harness(PROD_ENV, route({
      password: () => json(sessionBody({ expiresIn: 3600 })),
      refresh: () => {
        refreshes += 1;
        return json(sessionBody({ nonce: `r${refreshes}` }));
      },
    }));
    await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    h.clock.now += 3_600_000;
    h.timers.fire(); // el timer deja una renovación en vuelo
    const [a, b] = await Promise.all([h.session.getState(), h.session.getState()]);
    expect(a.ok && b.ok).toBe(true);
    expect(refreshes).toBe(1);
  });

  it('signOut con una renovación en vuelo: la respuesta tardía no reinstala el bearer', async () => {
    let release: (response: Response) => void = () => {};
    const gate = new Promise<Response>((resolve) => {
      release = resolve;
    });
    const h = harness(PROD_ENV, (call) => {
      if (call.url.includes('grant_type=password')) return json(sessionBody({ expiresIn: 3600 }));
      if (call.url.includes('grant_type=refresh_token')) return gate;
      return new Response(null, { status: 204 });
    });
    await h.session.signIn('persona@ejemplo.test', 'contraseña-larga');
    h.timers.fire(); // renovación en vuelo
    await h.session.signOut();
    expect(photoRuntimeAccessToken()).toBeNull();

    release(json(sessionBody({ nonce: 'tardia' })));
    await settle();
    expect(photoRuntimeAccessToken()).toBeNull();
    expect(h.vault.read()).toBeNull();
    expect(h.events).toEqual(['SIGNED_IN', 'SIGNED_OUT']);
  });

  it('cambio de usuario con una renovación del anterior en vuelo: se descarta', async () => {
    let release: (response: Response) => void = () => {};
    const gate = new Promise<Response>((resolve) => {
      release = resolve;
    });
    let current = 'user-a';
    const h = harness(PROD_ENV, (call) => {
      if (call.url.includes('grant_type=password')) return json(sessionBody({ userId: current, nonce: `${current}-1` }));
      if (call.url.includes('grant_type=refresh_token')) return gate;
      return new Response(null, { status: 204 });
    });
    await h.session.signIn('a@ejemplo.test', 'contraseña-larga');
    h.timers.fire(); // renovación de A en vuelo
    current = 'user-b';
    await h.session.signIn('b@ejemplo.test', 'contraseña-larga');
    expect(photoRuntimeAccessToken()).toBe(userJwt('user-b', 'user-b-1'));

    release(json(sessionBody({ userId: 'user-a', nonce: 'a-tardia' })));
    await settle();
    expect(photoRuntimeAccessToken()).toBe(userJwt('user-b', 'user-b-1'));
    expect(h.events).toEqual(['SIGNED_IN', 'USER_SWITCHED']);
  });

  it('el ámbito cancelado no llega al adaptador', async () => {
    const h = harness(PROD_ENV, route({ password: () => json(sessionBody()) }));
    const ports = attachAuthSessionPorts(createUnavailablePorts(), h.session);
    const controller = new AbortController();
    controller.abort();
    const result = await ports.invoke('auth.signIn', { email: 'a@b.c', password: 'x' } as never, {
      scopeRevision: 'scope-0',
      signal: controller.signal,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('SESSION_CHANGED');
    expect(h.calls).toHaveLength(0);
  });
});

describe('C/F. cableado y límites', () => {
  it('las entradas mal formadas no llegan al adaptador', async () => {
    const h = harness(PROD_ENV, route({}));
    const ports = attachAuthSessionPorts(createUnavailablePorts(), h.session);
    const bad = await ports.invoke('auth.signIn', { email: 42 } as never, { scopeRevision: 'scope-0' });
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.code).toBe('INVALID_INPUT');
    const badSignUp = await ports.invoke('auth.signUp', { email: 'a@b.c', password: 'x' } as never, { scopeRevision: 'scope-0' });
    expect(badSignUp.ok).toBe(false);
    if (!badSignUp.ok) expect(badSignUp.code).toBe('INVALID_INPUT');
    expect(h.calls).toHaveLength(0);
  });

  it('las operaciones de recuperación siguen fail-closed cuando el adaptador no está configurado', async () => {
    const h = harness({}, route({}));
    const ports = attachAuthSessionPorts(createUnavailablePorts(), h.session);
    for (const op of ['auth.requestRecovery', 'auth.completeRecovery'] as const) {
      const result = await ports.invoke(op, { email: 'a@b.c', password: 'password123' } as never, { scopeRevision: 'scope-0' });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.code).toBe('BACKEND_NOT_READY');
    }
  });

  it('G. sólo las operaciones medidas están promocionadas; recuperación sigue cerrada', () => {
    // Certificadas por `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1`.
    for (const op of ['auth.getState', 'auth.signIn', 'auth.signUp', 'auth.signOut'] as const) {
      expect(effectiveAvailability(op)).toEqual({ allowed: true });
    }
    // El enlace de recuperación sigue sin callback autorizado: no se promociona.
    expect(effectiveAvailability('auth.requestRecovery')).toEqual({ allowed: false, reason: 'not_certified' });
    expect(effectiveAvailability('auth.completeRecovery')).toEqual({ allowed: false, reason: 'not_certified' });
  });

  it('G2. la composición de producción deja ambos adaptadores por debajo del gate', () => {
    const source = readFileSync(join(ROOT, 'src', 'v2', 'runtime.tsx'), 'utf8');
    const gate = source.indexOf('gatePorts(');
    expect(gate).toBeGreaterThan(-1);
    expect(source.indexOf('attachAuthSessionPorts(')).toBeGreaterThan(gate);
    expect(source.indexOf('attachPhotoRuntimePorts(')).toBeGreaterThan(gate);
    expect(source.indexOf('attachOnboardingPorts(')).toBeGreaterThan(gate);
    expect(source).toContain('createSupabaseAuthSession(');
  });

  it('12. setPhotoRuntimeAccessToken tiene un llamante real, no de prueba', () => {
    const callers = walk(join(ROOT, 'src'))
      .filter((file) => !file.startsWith(join(ROOT, 'src', 'test')))
      // El harness de revisión es dev-only y sustituye el puerto completo; no
      // forma parte de la composición de producción que este test certifica.
      .filter((file) => !file.startsWith(join(ROOT, 'src', 'review')))
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .filter((file) => readFileSync(file, 'utf8').includes('setPhotoRuntimeAccessToken('))
      .map((file) => relative(join(ROOT, 'src'), file).split(sep).join('/'))
      .sort();
    expect(callers).toEqual(['v2/auth/supabase-auth-session.ts', 'v2/photo-ports.ts']);
    // Y es una llamada, no sólo la declaración/importación.
    const adapter = readFileSync(join(ROOT, 'src', 'v2', 'auth', 'supabase-auth-session.ts'), 'utf8');
    expect(adapter).toMatch(/setPhotoRuntimeAccessToken\(tokens\.accessToken\)/);
    expect(adapter).toMatch(/setPhotoRuntimeAccessToken\(null\)/);
  });

  it('10c. ningún archivo de cliente nombra una clave privilegiada ni la variable de secreto', () => {
    const offenders = walk(join(ROOT, 'src'))
      .filter((file) => !file.startsWith(join(ROOT, 'src', 'test')))
      .filter((file) => !file.startsWith(join(ROOT, 'src', 'server')))
      .filter((file) => /\.(ts|tsx|js|jsx)$/.test(file))
      .filter((file) => {
        const text = readFileSync(file, 'utf8');
        return text.includes('service_role') || text.includes('SUPABASE_SERVICE_ROLE_KEY');
      })
      .map((file) => relative(ROOT, file));
    expect(offenders).toEqual([]);
  });
});

describe('caja del refresh token', () => {
  it('sólo guarda el refresh token, nunca el de acceso; persiste sólo el refresh token', () => {
    const vault = createSessionStorageVault(window.sessionStorage);
    vault.write({ v: 1, userId: 'user-a', refreshToken: 'rt-1' });
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    expect(raw).toContain('rt-1');
    expect(JSON.parse(String(raw))).toEqual({ v: 1, userId: 'user-a', refreshToken: 'rt-1' });
    expect(window.sessionStorage.length).toBe(1);
    expect(window.localStorage.length).toBe(0);
    expect(vault.read()).toEqual({ v: 1, userId: 'user-a', refreshToken: 'rt-1' });
    vault.clear();
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(defaultSessionVault().kind).toBe('persistent');
  });

  it('el arranque sin entorno no toca el almacenamiento del navegador', async () => {
    const touched = vi.spyOn(window.sessionStorage, 'getItem').mockImplementation(() => null);
    const session = createSupabaseAuthSession({
      env: { url: 'https://otro.supabase.co', anonKey: 'sin-clave' },
      fetchImpl: (async () => json({}, 500)) as unknown as typeof fetch,
    });
    await session.getState();
    expect(session.configured).toBe(false);
    expect(touched).not.toHaveBeenCalled();
    touched.mockRestore();
    // Y en el caso configurado, la sonda es una lectura: nada se escribe al arrancar.
    let writes = 0;
    const setItem = vi.spyOn(window.sessionStorage, 'setItem').mockImplementation(() => {
      writes += 1;
    });
    const configured = harness(PROD_ENV, route({}));
    await configured.session.getState();
    expect(writes).toBe(0);
    setItem.mockRestore();
  });

  it('una entrada corrupta se descarta en vez de repararse', () => {
    expect(decodeStoredSession(null)).toBeNull();
    expect(decodeStoredSession('{')).toBeNull();
    expect(decodeStoredSession(JSON.stringify({ v: 2, userId: 'a', refreshToken: 'b' }))).toBeNull();
    expect(decodeStoredSession(JSON.stringify({ v: 1, userId: '', refreshToken: 'b' }))).toBeNull();
    expect(decodeStoredSession(JSON.stringify({ v: 1, userId: 'a', refreshToken: '' }))).toBeNull();

    window.sessionStorage.setItem(SESSION_STORAGE_KEY, 'no es json');
    const vault = createSessionStorageVault(window.sessionStorage);
    expect(vault.read()).toBeNull();
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('un sessionStorage denegado cae a memoria sin lanzar', () => {
    const denied = {
      getItem() {
        throw new Error('denegado');
      },
      setItem() {
        throw new Error('denegado');
      },
      removeItem() {
        throw new Error('denegado');
      },
    } as unknown as Storage;
    const vault = createSessionStorageVault(denied);
    expect(vault.read()).toBeNull();
    expect(() => vault.write({ v: 1, userId: 'a', refreshToken: 'b' })).not.toThrow();
    expect(() => vault.clear()).not.toThrow();
  });
});

describe('traducción de errores de GoTrue', () => {
  it('usa sólo códigos del contrato', () => {
    expect(mapAuthFailure(400, { error_code: 'invalid_credentials' }).code).toBe('INVALID_INPUT');
    expect(mapAuthFailure(400, { error_code: 'email_not_confirmed' }).code).toBe('NOT_CONFIRMED');
    expect(mapAuthFailure(422, { error_code: 'weak_password' }).code).toBe('INVALID_INPUT');
    expect(mapAuthFailure(429, {})).toMatchObject({ code: 'RATE_LIMITED', retryable: true });
    expect(mapAuthFailure(500, {})).toMatchObject({ code: 'SERVICE_ERROR', retryable: true });
    expect(mapAuthFailure(418, {})).toMatchObject({ code: 'SERVICE_ERROR', retryable: false });
  });

  it('un cuerpo de tokens incompleto no es una sesión', () => {
    expect(decodeSessionTokens(null)).toBeNull();
    expect(decodeSessionTokens({ access_token: 'x', refresh_token: 'y' })).toBeNull();
    expect(decodeSessionTokens({ ...sessionBody(), access_token: 'no-es-un-jwt' })).toBeNull();
  });
});

describe('signUp', () => {
  it('sin sesión devuelta, la confirmación por correo es la respuesta honesta', async () => {
    const h = harness(PROD_ENV, route({ signup: () => json({ id: 'user-a' }) }));
    const result = await h.session.signUp('persona@ejemplo.test', 'contraseña-larga', 'Daniel');
    expect(result).toEqual({ ok: true, data: { confirmationRequired: true } });
    expect(photoRuntimeAccessToken()).toBeNull();
    const body = JSON.parse(String(h.calls[0]!.init.body));
    expect(body).toEqual({ email: 'persona@ejemplo.test', password: 'contraseña-larga', data: { display_name: 'Daniel' } });
  });

  it('transporta una intención legal server-side, no recibos ni versiones, mientras espera confirmación', async () => {
    const h = harness(PROD_ENV, route({ signup: () => json({ id: 'user-a' }) }));
    const intent: RegistrationLegalIntent = { adult: true, documents: ['terms', 'privacy', 'community_policy'] };
    const result = await h.session.signUp('persona@ejemplo.test', 'contraseña-larga', 'Daniel', intent);
    expect(result).toEqual({ ok: true, data: { confirmationRequired: true } });
    const body = JSON.parse(String(h.calls[0]!.init.body)) as { data: Record<string, unknown> };
    expect(body.data.display_name).toBe('Daniel');
    expect(body.data).not.toHaveProperty('terms');
    expect(body.data).not.toHaveProperty('privacy');
    expect(body.data).not.toHaveProperty('community_policy');
    expect(body.data.chactivo_registration_legal).toMatchObject({
      schema: 1,
      adult: true,
      documents: ['terms', 'privacy', 'community_policy'],
    });
    expect(body.data.chactivo_registration_legal).not.toHaveProperty('documentVersion');
    expect(body.data.chactivo_registration_legal).not.toHaveProperty('acceptanceId');
  });

  it('reconcilia la intención una sola vez al entrar con la cuenta ya confirmada', async () => {
    const pending = {
      schema: 1,
      nonce: 'nonce-confirmed-123456',
      adult: true,
      documents: ['terms', 'privacy', 'community_policy'],
    } as const;
    const calls: Call[] = [];
    const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const call: Call = { url: String(input), init: init ?? {} };
      calls.push(call);
      if (call.url.endsWith('/auth/v1/token?grant_type=password')) return json(sessionBody());
      if (call.url.endsWith('/auth/v1/user')) return json({ user_metadata: { chactivo_registration_legal: pending } });
      return json({ msg: `ruta no declarada: ${call.url}` }, 500);
    };
    const reconciled: unknown[] = [];
    const session = createSupabaseAuthSession({
      env: PROD_ENV,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      vault: createMemorySessionVault(),
      reconcileRegistrationLegal: async (token, value) => {
        reconciled.push({ token, value });
        return { ok: true, data: { confirmed: true } };
      },
    });
    const result = await session.signIn('persona@ejemplo.test', 'contraseña-larga');
    expect(result.ok).toBe(true);
    expect(reconciled).toEqual([{ token: expect.any(String), value: pending }]);
    expect(calls.map((call) => call.url)).toEqual([
      expect.stringContaining('/auth/v1/token?grant_type=password'),
      expect.stringContaining('/auth/v1/user'),
    ]);
    await session.getState();
    expect(calls.filter((call) => call.url.endsWith('/auth/v1/user'))).toHaveLength(1);
  });

  it('con sesión devuelta, entra directamente y pone el bearer', async () => {
    const body = sessionBody();
    const h = harness(PROD_ENV, route({ signup: () => json(body) }));
    const result = await h.session.signUp('persona@ejemplo.test', 'contraseña-larga', 'Daniel');
    expect(result).toEqual({ ok: true, data: { confirmationRequired: false } });
    expect(photoRuntimeAccessToken()).toBe(body.access_token);
    expect(h.events).toEqual(['SIGNED_IN']);
  });
});

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}
