/**
 * `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` — pruebas de unidad del camino
 * real REGISTER → LOGIN → SESSION → RULES → ONBOARDING → ELIGIBILITY.
 *
 * Ninguna de estas pruebas habla con Supabase: todas usan un `fetch` de mentira
 * y un almacén de sesión en memoria. La evidencia viva es el runner de QA
 * (`scripts/qa-v2-auth-rules-eligibility.ts`), que sí crea actores desechables.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMemorySessionVault } from '@/v2/auth/session-vault';
import { createSupabaseAuthSession } from '@/v2/auth/supabase-auth-session';
import { setPhotoRuntimeAccessToken } from '@/v2/photo-ports';
import {
  attachOnboardingPorts,
  loadOnboardingSession,
  mapOnboardingState,
  mapProductRules,
} from '@/v2/onboarding-ports';
import { createSupabaseRest } from '@/v2/supabase-rest';
import { createUnavailablePorts } from '@/contracts/runtime';
import { createProfileBootstrapEndpoint } from '@/server/profile/handler';
import { QA_ALLOWED_REF, RUNTIME_ENVIRONMENTS } from '@/shared/runtime-environment';

const QA_URL = RUNTIME_ENVIRONMENTS.qa.supabaseUrl;
const UID = '11111111-1111-4111-8111-111111111111';

function jwt(payload: Record<string, unknown>): string {
  const encoded = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `header.${encoded}.signature`;
}

const ACCESS = jwt({ role: 'authenticated', sub: UID, exp: 4_000_000_000 });
const REFRESHED = jwt({ role: 'authenticated', sub: UID, exp: 4_000_000_001 });
const ANON = jwt({ role: 'anon', ref: QA_ALLOWED_REF });

const ENV = {
  target: 'qa',
  qaAllowedRef: QA_ALLOWED_REF,
  url: QA_URL,
  anonKey: ANON,
} as const;

const AGE_POLICY_PENDING = {
  stage: 'age_policy',
  requirements: [
    { key: 'age', satisfied: false, requiredVersion: '2026-10-28' },
    { key: 'policy', satisfied: false, requiredVersion: '2026-10-28' },
    { key: 'photo', satisfied: false, requiredVersion: '2026-10-28' },
  ],
  photoOperationId: null,
  photoVersion: null,
  canRetry: true,
  canComplete: false,
  error: null,
  sessionState: 'BOOTSTRAP',
};

const COMPLETE_ELIGIBLE = {
  stage: 'complete',
  requirements: [
    { key: 'age', satisfied: true, requiredVersion: '2026-10-28' },
    { key: 'policy', satisfied: true, requiredVersion: '2026-10-28' },
    { key: 'photo', satisfied: true, requiredVersion: '2026-10-28' },
  ],
  photoOperationId: null,
  photoVersion: 'pv:22222222-2222-4222-8222-222222222222',
  canRetry: false,
  canComplete: false,
  error: null,
  sessionState: 'ELIGIBLE',
};

const BLOCKED_STATE = {
  stage: 'blocked',
  requirements: [
    { key: 'age', satisfied: true, requiredVersion: '2026-10-28' },
    { key: 'policy', satisfied: true, requiredVersion: '2026-10-28' },
    { key: 'photo', satisfied: false, requiredVersion: '2026-10-28' },
  ],
  photoOperationId: null,
  photoVersion: null,
  canRetry: false,
  canComplete: false,
  error: null,
  sessionState: 'BLOCKED',
};

const RULES = {
  revision: '2026-10-28',
  opinBody: { min: 1, max: 2000 },
  commentBody: { min: 1, max: 500 },
  requestMessageMax: 500,
  pageLimitMax: 20,
  reactions: ['like', 'love'],
  reportCategories: ['spam', 'abuse'],
  rates: { opinCreate: { limit: 10, windowSeconds: 3600 } },
};

type SessionBody = { access_token: string; refresh_token: string; expires_in: number; user: { id: string } };

function sessionBody(accessToken = ACCESS, refreshToken = 'refresh-1'): SessionBody {
  return { access_token: accessToken, refresh_token: refreshToken, expires_in: 3600, user: { id: UID } };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

type Harness = {
  fetchImpl: typeof fetch;
  calls: Array<{ url: string; method: string; headers: Record<string, string>; body: unknown }>;
  setOnboarding(value: unknown): void;
  setEligible(value: boolean): void;
};

function harness(initial: { onboarding?: unknown; eligible?: boolean } = {}): Harness {
  let onboarding: unknown = initial.onboarding ?? AGE_POLICY_PENDING;
  let eligible = initial.eligible ?? false;
  const calls: Harness['calls'] = [];

  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    const rawBody = typeof init?.body === 'string' ? init.body : null;
    calls.push({ url, method, headers, body: rawBody === null ? null : JSON.parse(rawBody) });

    if (url.includes('/auth/v1/token?grant_type=password')) return json(sessionBody());
    if (url.includes('/auth/v1/token?grant_type=refresh_token')) return json(sessionBody(REFRESHED, 'refresh-2'));
    if (url.includes('/auth/v1/signup')) return json(sessionBody());
    if (url.includes('/auth/v1/logout')) return new Response(null, { status: 204 });
    if (url.includes('/rest/v1/rpc/onboarding_get_state')) return json(onboarding);
    if (url.includes('/rest/v1/rpc/is_eligible')) return json(eligible);
    if (url.includes('/rest/v1/rpc/app_get_rules')) return json(RULES);
    if (url.includes('/rest/v1/rpc/onboarding_accept_policy_age')) {
      onboarding = {
        ...AGE_POLICY_PENDING,
        requirements: [
          { key: 'age', satisfied: true, requiredVersion: '2026-10-28' },
          { key: 'policy', satisfied: true, requiredVersion: '2026-10-28' },
          { key: 'photo', satisfied: false, requiredVersion: '2026-10-28' },
        ],
      };
      return json(onboarding);
    }
    if (url.includes('/rest/v1/rpc/onboarding_complete')) return json(COMPLETE_ELIGIBLE);
    if (url.includes('/api/profile/bootstrap')) return json({ ok: true, profileId: UID, created: true, count: 1 });
    return json({ message: 'NOT_FOUND: ruta no simulada' }, 404);
  }) as typeof fetch;

  return {
    fetchImpl,
    calls,
    setOnboarding: (value) => {
      onboarding = value;
    },
    setEligible: (value) => {
      eligible = value;
    },
  };
}

function auth(options: {
  fetchImpl: typeof fetch;
  vault?: ReturnType<typeof createMemorySessionVault>;
  hydrate?: (token: string) => Promise<import('@/contracts/models').Result<import('@/v2/onboarding-ports').SessionHydration>>;
  bootstrap?: (token: string) => Promise<import('@/contracts/models').Result<{ confirmed: true }>>;
}) {
  return createSupabaseAuthSession({
    env: ENV,
    fetchImpl: options.fetchImpl,
    vault: options.vault ?? createMemorySessionVault(),
    timers: noWait,
    hydrate: options.hydrate,
    bootstrapProfile: options.bootstrap,
  });
}

const noWait = { setTimeout: () => 0, clearTimeout: () => {} };

describe('AUTH / RULES / ELIGIBILITY — camino real', () => {
  beforeEach(() => {
    // El bearer global de foto se limpia entre pruebas; ninguna fuga de sesión.
    setPhotoRuntimeAccessToken(null);
  });

  it('AUTH_SIGNUP confirma la cuenta, instala sesión real y crea el perfil una sola vez', async () => {
    const h = harness();
    const bootstrap = vi.fn(async (_token: string) => ({ ok: true as const, data: { confirmed: true as const } }));
    const hydrate = vi.fn(async (_token: string) => ({
      ok: true as const,
      data: { onboarding: mapOnboardingState(AGE_POLICY_PENDING)!, status: 'bootstrap' as const },
    }));
    const session = createSupabaseAuthSession({
      env: ENV,
      fetchImpl: h.fetchImpl,
      vault: createMemorySessionVault(),
      timers: noWait,
      hydrate,
      bootstrapProfile: bootstrap,
    });

    const result = await session.signUp('nueva@qa.test', 'Secreto-12345', 'Nueva Persona');

    expect(result).toEqual({ ok: true, data: { confirmationRequired: false } });
    expect(session.getAccessToken()).toBe(ACCESS);
    expect(bootstrap).toHaveBeenCalledTimes(1);
    expect(bootstrap.mock.calls[0]![0]).toBe(ACCESS);
    expect(hydrate).toHaveBeenCalledWith(ACCESS);
    const signup = h.calls.find((c) => c.url.includes('/auth/v1/signup'));
    expect(signup?.body).toMatchObject({ email: 'nueva@qa.test', data: { display_name: 'Nueva Persona' } });
  });

  it('AUTH_LOGIN devuelve el estado real y lleva el bearer a las RPC protegidas', async () => {
    const h = harness({ onboarding: COMPLETE_ELIGIBLE, eligible: true });
    const rest = createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl });
    const bootstrap = vi.fn(async () => ({ ok: true as const, data: { confirmed: true as const } }));
    const session = auth({
      fetchImpl: h.fetchImpl,
      bootstrap,
      hydrate: (token) => loadOnboardingSession(rest, token),
    });

    const result = await session.signIn('actor@qa.test', 'Secreto-12345');

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.status).toBe('eligible');
    expect(result.data.ownProfileId).toBe(UID);
    expect(result.data.onboarding?.sessionState).toBe('ELIGIBLE');
    expect(bootstrap).toHaveBeenCalledTimes(1);
    const eligibleCall = h.calls.find((c) => c.url.includes('/rest/v1/rpc/is_eligible'));
    expect(eligibleCall?.headers.authorization).toBe(`Bearer ${ACCESS}`);
    expect(eligibleCall?.headers.apikey).toBe(ANON);
    expect(eligibleCall?.body).toEqual({ p_uid: UID });
  });

  it('AUTH_GET_STATE mide onboarding y elegibilidad en cada lectura', async () => {
    const h = harness({ onboarding: AGE_POLICY_PENDING, eligible: false });
    const rest = createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl });
    const session = auth({
      fetchImpl: h.fetchImpl,
      bootstrap: async () => ({ ok: true, data: { confirmed: true } }),
      hydrate: (token) => loadOnboardingSession(rest, token),
    });
    await session.signIn('actor@qa.test', 'Secreto-12345');
    h.setOnboarding(COMPLETE_ELIGIBLE);
    h.setEligible(true);

    const result = await session.getState();

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.status).toBe('eligible');
    expect(result.data.onboarding?.stage).toBe('complete');
    expect(h.calls.filter((c) => c.url.includes('onboarding_get_state')).length).toBeGreaterThanOrEqual(2);
  });

  it('AUTH_RELOAD restaura la sesión canjeando el refresh token guardado', async () => {
    const vault = createMemorySessionVault();
    vault.write({ v: 1, userId: UID, refreshToken: 'refresh-1' });
    const h = harness({ onboarding: COMPLETE_ELIGIBLE, eligible: true });
    const rest = createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl });
    const session = auth({
      fetchImpl: h.fetchImpl,
      vault,
      bootstrap: async () => ({ ok: true, data: { confirmed: true } }),
      hydrate: (token) => loadOnboardingSession(rest, token),
    });

    const result = await session.getState();

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.status).toBe('eligible');
    expect(session.getAccessToken()).toBe(REFRESHED);
    expect(vault.read()?.refreshToken).toBe('refresh-2');
    // El token de acceso NUNCA se escribe en la caja.
    expect(JSON.stringify(vault.read())).not.toContain(REFRESHED);
  });

  it('AUTH_LOGOUT cierra la sesión local, vacía el bearer y avisa SIGNED_OUT', async () => {
    const vault = createMemorySessionVault();
    const h = harness({ onboarding: COMPLETE_ELIGIBLE, eligible: true });
    const rest = createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl });
    const events: string[] = [];
    const session = auth({
      fetchImpl: h.fetchImpl,
      vault,
      bootstrap: async () => ({ ok: true, data: { confirmed: true } }),
      hydrate: (token) => loadOnboardingSession(rest, token),
    });
    session.subscribe((event) => events.push(event.kind));
    await session.signIn('actor@qa.test', 'Secreto-12345');
    expect(session.getAccessToken()).toBe(ACCESS);

    const out = await session.signOut();

    expect(out).toEqual({ ok: true, data: { confirmed: true } });
    expect(session.getAccessToken()).toBeNull();
    expect(vault.read()).toBeNull();
    expect(events).toContain('SIGNED_OUT');
    const state = await session.getState();
    expect(state.ok).toBe(true);
    if (state.ok) {
      expect(state.data.status).toBe('signed_out');
      expect(state.data.ownProfileId).toBeNull();
      expect(state.data.onboarding).toBeNull();
    }
  });

  it('ANONYMOUS no obtiene estado autenticado ni token', async () => {
    const h = harness({ onboarding: COMPLETE_ELIGIBLE, eligible: true });
    const session = auth({
      fetchImpl: h.fetchImpl,
      hydrate: async () => ({ ok: false, code: 'AUTH_REQUIRED', message: '', retryable: false }),
    });

    const state = await session.getState();

    expect(state.ok).toBe(true);
    if (!state.ok) return;
    expect(state.data.status).toBe('signed_out');
    expect(state.data.ownProfileId).toBeNull();
    expect(session.getAccessToken()).toBeNull();
    expect(h.calls.some((c) => c.url.includes('/auth/v1/token'))).toBe(false);
  });
});

describe('PROFILE_BOOTSTRAP — endpoint de servidor idempotente', () => {
  type Profile = { id: string; username: string; email: string | null; display_name: string; is_guest: boolean };

  function serverHarness(user: Record<string, unknown> | null) {
    const profiles: Profile[] = [];
    const calls: string[] = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push(`${init?.method ?? 'GET'} ${url}`);
      if (url.endsWith('/auth/v1/user')) {
        const headers = new Headers(init?.headers);
        if (headers.get('authorization') !== `Bearer ${ACCESS}`) return json({ message: 'invalid token' }, 401);
        return json(user);
      }
      if (url.includes(`/rest/v1/profiles?id=eq.${UID}`)) return json(profiles.map((p) => ({ id: p.id })));
      if (url.includes('/rest/v1/profiles?on_conflict=id') && init?.method === 'POST') {
        const body = JSON.parse(String(init.body)) as Profile;
        profiles.push(body);
        return json([{ id: body.id }]);
      }
      if (url.includes('/rest/v1/profile_private_settings') || url.includes('/rest/v1/user_preferences')) return json({}, 201);
      return json({ message: 'NOT_FOUND' }, 404);
    }) as typeof fetch;

    const handler = createProfileBootstrapEndpoint({
      supabaseUrl: QA_URL,
      anonKey: ANON,
      serviceRoleKey: 'service-secret-never-serialized',
      fetchImpl,
    });
    return { handler, profiles, calls };
  }

  const post = (token?: string) =>
    new Request('https://chactivo.test/api/profile/bootstrap', {
      method: 'POST',
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });

  it('PROFILE_BOOTSTRAP crea exactamente un perfil y no duplica al repetir', async () => {
    const { handler, profiles } = serverHarness({
      id: UID,
      email: 'Actor.QA@Example.test',
      user_metadata: { display_name: 'Actor QA' },
    });

    const first = await handler(post(ACCESS));
    expect(first?.status).toBe(200);
    const firstBody = (await first!.json()) as Record<string, unknown>;
    expect(firstBody).toMatchObject({ ok: true, profileId: UID, created: true, count: 1 });
    expect(JSON.stringify(firstBody)).not.toContain('service-secret');

    const second = await handler(post(ACCESS));
    const secondBody = (await second!.json()) as Record<string, unknown>;
    expect(secondBody).toMatchObject({ ok: true, profileId: UID, created: false, count: 1 });
    expect(profiles).toHaveLength(1);
    expect(profiles[0]).toMatchObject({ id: UID, email: 'actor.qa@example.test', display_name: 'Actor QA', is_guest: false });
    expect(profiles[0]!.username).toHaveLength(40);
    expect(profiles[0]!.username.startsWith('Usuario_')).toBe(true);
  });

  it('PROFILE_BOOTSTRAP exige bearer y rechaza cuentas anónimas', async () => {
    const missing = await serverHarness(null).handler(post());
    expect(missing?.status).toBe(401);

    const anonymous = await serverHarness({ id: UID, is_anonymous: true }).handler(post(ACCESS));
    expect(anonymous?.status).toBe(403);
  });

  it('PROFILE_BOOTSTRAP no intercepta otras rutas ni otros métodos', async () => {
    const { handler } = serverHarness({ id: UID });
    expect(await handler(new Request('https://chactivo.test/api/otra'))).toBeNull();
    const get = await handler(new Request('https://chactivo.test/api/profile/bootstrap'));
    expect(get?.status).toBe(405);
  });
});

describe('RULES / ONBOARDING / ELIGIBILITY — proyección estricta', () => {
  function portsFor(h: Harness, token: string | null = ACCESS) {
    const rest = createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl });
    return attachOnboardingPorts(createUnavailablePorts(), { rest, accessToken: () => token });
  }

  it('RULES_GET lee la política real del servidor; sin sesión no hay reglas', async () => {
    const h = harness();
    const ports = portsFor(h);
    const result = await ports.invoke('app.getRules', undefined as never, { scopeRevision: 's' } as never);
    expect(result).toEqual({ ok: true, data: RULES });

    const anonymous = portsFor(h, null);
    const denied = await anonymous.invoke('app.getRules', undefined as never, { scopeRevision: 's' } as never);
    expect(denied).toMatchObject({ ok: false, code: 'AUTH_REQUIRED' });
  });

  it('RULES_GET rechaza una forma inesperada en vez de inventar reglas', () => {
    expect(mapProductRules({ ...RULES, pageLimitMax: '20' })).toBeNull();
    expect(mapProductRules({ ...RULES, opinions: [] })).toEqual(RULES);
  });

  it('POLICY_RECEIPT envía las versiones vigentes y el bearer real', async () => {
    const h = harness();
    const ports = portsFor(h);
    const result = await ports.invoke(
      'onboarding.acceptPolicyAge',
      { policyVersion: '2026-10-28', ageRuleVersion: '2026-10-28', ageAttestation: true, clientMutationId: 'mut-12345678' } as never,
      { scopeRevision: 's' } as never,
    );

    expect(result.ok).toBe(true);
    const call = h.calls.find((c) => c.url.includes('onboarding_accept_policy_age'));
    expect(call?.headers.authorization).toBe(`Bearer ${ACCESS}`);
    expect(call?.body).toEqual({
      p_policy_version: '2026-10-28',
      p_age_rule_version: '2026-10-28',
      p_age_attestation: true,
      p_client_mutation_id: 'mut-12345678',
    });
  });

  it('AGE_RECEIPT no se emite sin atestación explícita', async () => {
    const h = harness();
    const ports = portsFor(h);
    const denied = await ports.invoke(
      'onboarding.acceptPolicyAge',
      { policyVersion: '2026-10-28', ageRuleVersion: '2026-10-28', ageAttestation: false, clientMutationId: 'mut-12345678' } as never,
      { scopeRevision: 's' } as never,
    );
    expect(denied).toMatchObject({ ok: false, code: 'CONSENT_REQUIRED' });
    expect(h.calls.some((c) => c.url.includes('onboarding_accept_policy_age'))).toBe(false);
  });

  it('ONBOARDING_STATE expone requisitos, foto y estado del servidor sin inventarlos', async () => {
    const h = harness({ onboarding: COMPLETE_ELIGIBLE, eligible: true });
    const rest = createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl });
    const result = await loadOnboardingSession(rest, ACCESS);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.onboarding.requirements).toHaveLength(3);
    expect(result.data.onboarding.photoVersion).toContain('pv:');
    expect(result.data.status).toBe('eligible');

    expect(mapOnboardingState({ ...COMPLETE_ELIGIBLE, stage: 'inventado' })).toBeNull();
    expect(mapOnboardingState({ ...COMPLETE_ELIGIBLE, requirements: [{ key: 'age' }] })).toBeNull();
  });

  it('ELIGIBILITY_DENY_INCOMPLETE: registrado sin onboarding no pasa', async () => {
    const h = harness({ onboarding: AGE_POLICY_PENDING, eligible: false });
    const rest = createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl });
    const result = await loadOnboardingSession(rest, ACCESS);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.status).toBe('bootstrap');
    expect(result.data.onboarding.sessionState).toBe('BOOTSTRAP');
  });

  it('ELIGIBILITY_ALLOW_COMPLETE: sólo la decisión del servidor habilita', async () => {
    const h = harness({ onboarding: COMPLETE_ELIGIBLE, eligible: true });
    const rest = createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl });
    const result = await loadOnboardingSession(rest, ACCESS);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.status).toBe('eligible');
    expect(result.data.onboarding.sessionState).toBe('ELIGIBLE');

    // Aunque el estado local parezca completo, si `is_eligible` dice que no,
    // no se concede elegibilidad.
    h.setEligible(false);
    const denied = await loadOnboardingSession(createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl }), ACCESS);
    expect(denied.ok).toBe(true);
    if (denied.ok) expect(denied.data.status).toBe('bootstrap');
  });

  it('BLOCKED_DENY: una cuenta restringida nunca es elegible', async () => {
    const h = harness({ onboarding: BLOCKED_STATE, eligible: false });
    const rest = createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl });
    const result = await loadOnboardingSession(rest, ACCESS);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.status).toBe('blocked');
    expect(result.data.onboarding.sessionState).toBe('BLOCKED');
  });

  it('READ_ONLY se representa sólo cuando el servidor lo declara', async () => {
    const readOnly = { ...AGE_POLICY_PENDING, stage: 'photo', sessionState: 'READ_ONLY' };
    const h = harness({ onboarding: readOnly, eligible: false });
    const rest = createSupabaseRest({ env: ENV, fetchImpl: h.fetchImpl });
    const result = await loadOnboardingSession(rest, ACCESS);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.status).toBe('read_only');
    expect(result.data.onboarding.sessionState).toBe('READ_ONLY');
  });

  it('COMPLETE exige la versión de foto vigente y un id de mutación', async () => {
    const h = harness({ onboarding: COMPLETE_ELIGIBLE, eligible: true });
    const ports = portsFor(h);
    const missingVersion = await ports.invoke(
      'onboarding.complete',
      { clientMutationId: 'mut-12345678' } as never,
      { scopeRevision: 's' } as never,
    );
    expect(missingVersion).toMatchObject({ ok: false, code: 'INVALID_INPUT' });

    const result = await ports.invoke(
      'onboarding.complete',
      { expectedPhotoVersion: 'pv:22222222-2222-4222-8222-222222222222', clientMutationId: 'mut-12345678' } as never,
      { scopeRevision: 's' } as never,
    );
    expect(result.ok).toBe(true);
    const call = h.calls.find((c) => c.url.includes('onboarding_complete'));
    expect(call?.body).toEqual({
      p_expected_photo_version: 'pv:22222222-2222-4222-8222-222222222222',
      p_client_mutation_id: 'mut-12345678',
    });
  });
});
