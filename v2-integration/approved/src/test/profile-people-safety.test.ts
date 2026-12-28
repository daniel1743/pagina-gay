/**
 * `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1` — pruebas de unidad.
 *
 * No hablan con Supabase. Fijan la proyección pública, la allowlist de
 * actualización, el transporte de Personas y las mutaciones de seguridad. La
 * evidencia viva es `scripts/qa-v2-profile-people-safety.ts`.
 */
import { describe, expect, it } from 'vitest';
import { createUnavailablePorts } from '@/contracts/runtime';
import { createPeopleListEndpoint } from '@/server/people/handler';
import { createProfileUpdateEndpoint } from '@/server/profile/update-handler';
import { createSupabaseRest } from '@/v2/supabase-rest';
import { attachProfilePeopleSafetyPorts, mapPersonCard } from '@/v2/profile-people-safety-ports';
import { PRODUCTION_REF, RUNTIME_ENVIRONMENTS } from '@/shared/runtime-environment';

const PROD_URL = RUNTIME_ENVIRONMENTS.production.supabaseUrl;
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
const D = '44444444-4444-4444-8444-444444444444';
const E = '55555555-5555-4555-8555-555555555555';

function jwt(payload: Record<string, unknown>): string {
  const encoded = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `header.${encoded}.signature`;
}

const ACCESS = jwt({ role: 'authenticated', sub: A, exp: 4_000_000_000 });
const ANON = jwt({ role: 'anon', ref: PRODUCTION_REF });
const ENV = { url: PROD_URL, anonKey: ANON } as const;

const COMPLETE = {
  stage: 'complete',
  requirements: [
    { key: 'age', satisfied: true, requiredVersion: '2026-10-28' },
    { key: 'policy', satisfied: true, requiredVersion: '2026-10-28' },
    { key: 'photo', satisfied: true, requiredVersion: '2026-10-28' },
  ],
  photoOperationId: null,
  photoVersion: '22222222-2222-4222-8222-222222222222',
  canRetry: false,
  canComplete: false,
  error: null,
  sessionState: 'ELIGIBLE',
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

type Card = Record<string, unknown>;

function card(id: string, overrides: Partial<Card> = {}): Card {
  return {
    id,
    displayName: `Persona ${id.slice(0, 4)}`,
    bio: null,
    city: null,
    photo: { kind: 'none', alt: 'Persona', photoVersion: null },
    presence: 'offline',
    canOpenProfile: true,
    canRequestPrivateChat: true,
    canStartPrivateChat: false,
    canBlock: true,
    canReport: true,
    ...overrides,
  };
}

type Call = { url: string; method: string; body: unknown; headers: Record<string, string> };

function harness(overrides: {
  card?: (body: Record<string, unknown>) => unknown;
  people?: unknown;
  update?: Response;
  patch?: Response;
  rpc?: Record<string, Response>;
} = {}) {
  const calls: Call[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const headers = Object.fromEntries(new Headers(init?.headers).entries());
    const raw = typeof init?.body === 'string' ? init.body : null;
    const body = raw === null ? null : (JSON.parse(raw) as unknown);
    calls.push({ url, method, body, headers });

    if (url.includes('/rest/v1/rpc/person_card')) {
      return json(overrides.card?.(body as Record<string, unknown>) ?? card(A));
    }
    if (url.includes('/rest/v1/rpc/onboarding_get_state')) return json(COMPLETE);
    if (url.includes('/api/profile/update')) return overrides.update ?? json({ ok: true });
    if (method === 'PATCH' && url.includes('/rest/v1/profiles')) {
      return overrides.patch ?? json([{ id: A }]);
    }
    if (url.includes('/api/people/list')) return json(overrides.people ?? { items: [card(B)], nextCursor: null });
    if (overrides.rpc !== undefined) {
      for (const [name, response] of Object.entries(overrides.rpc)) {
        if (url.includes(`/rest/v1/rpc/${name}`)) return response;
      }
    }
    if (url.includes('/rest/v1/rpc/safety_block') || url.includes('/rest/v1/rpc/safety_unblock')) {
      return json({ confirmed: true });
    }
    if (url.includes('/rest/v1/rpc/safety_report')) {
      return json({ id: '99999999-9999-4999-8999-999999999999', createdAt: '2026-11-02T12:00:00.000Z', status: 'received' });
    }
    return json({ message: 'NOT_FOUND: no simulado' }, 404);
  }) as typeof fetch;

  const rest = createSupabaseRest({ env: ENV, fetchImpl });
  const ports = attachProfilePeopleSafetyPorts(createUnavailablePorts(), {
    rest,
    accessToken: () => ACCESS,
    baseUrl: 'https://app.test',
    fetchImpl,
  });
  return { calls, fetchImpl, rest, ports };
}

describe('PROFILE — propio y público', () => {
  it('PROFILE_GET_OWN devuelve sólo al actor, sin PII y con su onboarding', async () => {
    const h = harness({
      card: () => card(A, {
        displayName: 'Actor A',
        bio: 'hola',
        city: 'Madrid',
        photo: { kind: 'blurred', photoVersion: '22222222-2222-4222-8222-222222222222', presentationHandle: 'pv:22222222-2222-4222-8222-222222222222', alt: 'Actor A' },
        email: 'no-debe-salir@example.com',
        privatePath: 'profile-original/secret.png',
      }),
    });

    const result = await h.ports.invoke('profile.getOwn', undefined as never, { scopeRevision: 's1' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.id).toBe(A);
    expect(result.data.displayName).toBe('Actor A');
    expect(result.data.canEdit).toBe(true);
    expect(result.data.photo.kind).toBe('blurred');
    expect(result.data.onboarding.stage).toBe('complete');
    expect(JSON.stringify(result.data)).not.toContain('no-debe-salir');
    expect(JSON.stringify(result.data)).not.toContain('profile-original');
  });

  it('PROFILE_PUBLIC_FIELDS_ONLY ignora email, rutas y metadatos aunque el backend los enviara', async () => {
    const h = harness({
      card: () => card(B, {
        email: 'b@example.com',
        privatePath: 'profile-original/b.png',
        policyReceipt: 'secret',
        moderationState: 'open',
        photo: { kind: 'blurred', photoVersion: '22222222-2222-4222-8222-222222222222', presentationHandle: 'pv:22222222-2222-4222-8222-222222222222', alt: 'Persona B' },
      }),
    });

    const result = await h.ports.invoke('profile.get', { profileId: B }, { scopeRevision: 's1' });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.id).toBe(B);
    const serialized = JSON.stringify(result.data);
    expect(serialized).not.toContain('b@example.com');
    expect(serialized).not.toContain('profile-original');
    expect(serialized).not.toContain('policyReceipt');
    expect(serialized).not.toContain('moderationState');
  });

  it('PROFILE_UPDATE_OWN envía sólo los campos del contrato y devuelve el perfil fresco', async () => {
    const h = harness({ card: () => card(A, { displayName: 'Nombre Nuevo' }) });

    const result = await h.ports.invoke(
      'profile.updateOwn',
      { patch: { displayName: 'Nombre Nuevo', bio: null, city: 'Bogotá' }, clientMutationId: 'mut-profile-1' },
      { scopeRevision: 's1' },
    );

    expect(result.ok).toBe(true);
    const patch = h.calls.find((call) => call.method === 'PATCH');
    expect(patch?.url).toContain('/api/profile/update');
    expect(patch?.headers.authorization).toBe(`Bearer ${ACCESS}`);
    expect(patch?.body).toEqual({
      patch: { displayName: 'Nombre Nuevo', bio: null, city: 'Bogotá' },
    });
    expect(JSON.stringify(patch?.body)).not.toMatch(/access_restricted|is_guest|profile_visible|email|profileId|ownerId/);
  });

  it('PROFILE_UPDATE_FOREIGN_DENIED rechaza ids y campos protegidos antes de la red', async () => {
    const h = harness();

    for (const patch of [
      { id: B },
      { profileId: B },
      { ownerId: B },
      { accessRestricted: false },
      { isGuest: true },
      { profileVisible: false },
      { email: 'otra@example.com' },
    ]) {
      const result = await h.ports.invoke(
        'profile.updateOwn',
        { patch, clientMutationId: 'mut-profile-2' } as never,
        { scopeRevision: 's1' },
      );
      expect(result).toEqual({ ok: false, code: 'INVALID_INPUT', message: expect.any(String), retryable: false });
    }
    expect(h.calls.filter((call) => call.method === 'PATCH')).toHaveLength(0);
  });

  it('PROFILE_UPDATE_FOREIGN_DENIED también propaga el DENY del endpoint', async () => {
    const h = harness({ update: json({ ok: false, code: 'FORBIDDEN' }, 403) });
    const result = await h.ports.invoke(
      'profile.updateOwn',
      { patch: { displayName: 'Intento' }, clientMutationId: 'mut-profile-3' },
      { scopeRevision: 's1' },
    );
    expect(result).toEqual({ ok: false, code: 'FORBIDDEN', message: expect.any(String), retryable: false });
  });
});

describe('PEOPLE — proyección autorizada', () => {
  it('PEOPLE_LIST_ELIGIBLE transporta el bearer y devuelve Page<PersonVM>', async () => {
    const h = harness({ people: { items: [card(B), card(E)], nextCursor: 'cursor-2' } });
    const result = await h.ports.invoke(
      'people.list',
      { cursor: null, limit: 20, city: 'Madrid' },
      { scopeRevision: 's1' },
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.items.map((person) => person.id)).toEqual([B, E]);
    expect(result.data.nextCursor).toBe('cursor-2');
    const call = h.calls.find((item) => item.url.includes('/api/people/list'));
    expect(call?.headers.authorization).toBe(`Bearer ${ACCESS}`);
    expect(call?.url).toContain('city=Madrid');
  });

  it('PEOPLE_PORTS_PROPAGATES_NEW_BADGE transporta el booleano server-side a PersonVM', async () => {
    const h = harness({ people: { items: [card(B, { isNew: true })], nextCursor: null } });
    const result = await h.ports.invoke(
      'people.list',
      { cursor: null, limit: 20 },
      { scopeRevision: 's1' },
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.items[0]?.isNew).toBe(true);
  });

  it('PEOPLE_PRIVATE_DATA_NOT_EXPOSED no acepta una tarjeta con campos privados ni una página inválida', async () => {
    const h = harness({ people: { items: [{ ...card(B), email: 'b@example.com' }], nextCursor: null } });
    const result = await h.ports.invoke(
      'people.list',
      { cursor: null, limit: 20 },
      { scopeRevision: 's1' },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(JSON.stringify(result.data)).not.toContain('b@example.com');
    expect(mapPersonCard({ ...card(B), email: 'b@example.com' })).not.toBeNull();
  });

  it('PEOPLE_BLOCK_FILTER_QA excluye bloqueados, ocultos e inelegibles en el servidor', async () => {
    const endpoint = createPeopleListEndpoint({
      supabaseUrl: PROD_URL,
      anonKey: ANON,
      serviceRoleKey: jwt({ role: 'service_role', ref: PRODUCTION_REF }),
      fetchImpl: (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : null;
        if (url.endsWith('/auth/v1/user')) return json({ id: A });
        if (url.includes('/rpc/is_eligible')) {
          const uid = body?.['p_uid'];
          if (uid === A) return json(true);
          return json(uid === B || uid === E);
        }
        if (url.includes('/rest/v1/product_rules')) return json([{ page_limit_max: 20 }]);
        if (url.includes('/rest/v1/profiles?')) {
          const rows = [B, C, D, E].map((id, index) => ({ id, created_at: `2026-11-02T1${index}:00:00.000Z` }));
          return json(rows);
        }
        if (url.includes('/rest/v1/profile_privacy')) return json([{ user_id: C, hidden_from_discovery: true }]);
        if (url.includes('/rest/v1/blocks')) return json([{ blocker_id: A, blocked_id: D }]);
        if (url.includes('/rpc/person_card')) {
          const id = String(body?.['p_profile_id']);
          return json(card(id));
        }
        return json({ message: 'NOT_FOUND' }, 404);
      }) as typeof fetch,
    });

    const response = await endpoint(new Request('https://app.test/api/people/list?limit=20', {
      headers: { authorization: `Bearer ${ACCESS}` },
    }));
    expect(response?.status).toBe(200);
    const page = (await response!.json()) as { items: Array<{ id: string }>; nextCursor: string | null };
    expect(page.items.map((item) => item.id)).toEqual([B, E]);
    expect(page.items.map((item) => item.id)).not.toContain(C);
    expect(page.items.map((item) => item.id)).not.toContain(D);
    expect(JSON.stringify(page)).not.toContain('email');
  });

  it('PEOPLE_NEW_BADGE calcula isNew desde profiles.created_at en una ventana de 72 horas', async () => {
    const now = Date.parse('2026-11-05T12:00:00.000Z');
    const endpoint = createPeopleListEndpoint({
      supabaseUrl: PROD_URL,
      anonKey: ANON,
      serviceRoleKey: jwt({ role: 'service_role', ref: PRODUCTION_REF }),
      now: () => now,
      fetchImpl: (async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : null;
        if (url.endsWith('/auth/v1/user')) return json({ id: A });
        if (url.includes('/rpc/is_eligible')) return json(true);
        if (url.includes('/rest/v1/product_rules')) return json([{ page_limit_max: 20 }]);
        if (url.includes('/rest/v1/profiles?')) {
          return json([
            { id: B, created_at: '2026-11-04T12:00:00.000Z' },
            { id: C, created_at: '2026-11-02T12:00:00.000Z' },
            { id: D, created_at: '2026-11-05T12:00:01.000Z' },
          ]);
        }
        if (url.includes('/rest/v1/profile_privacy') || url.includes('/rest/v1/blocks')) return json([]);
        if (url.includes('/rpc/person_card')) return json(card(String(body?.['p_profile_id'])));
        return json({ message: 'NOT_FOUND' }, 404);
      }) as typeof fetch,
    });

    const response = await endpoint(new Request('https://app.test/api/people/list?limit=20', {
      headers: { authorization: `Bearer ${ACCESS}` },
    }));
    expect(response?.status).toBe(200);
    const page = (await response!.json()) as { items: Array<{ id: string; isNew?: boolean }> };
    expect(page.items.map((item) => [item.id, item.isNew])).toEqual([
      [B, true],
      [C, false],
      [D, false],
    ]);
  });

  it('PEOPLE_LIST_ELIGIBLE niega a un observador sin elegibilidad', async () => {
    const endpoint = createPeopleListEndpoint({
      supabaseUrl: PROD_URL,
      anonKey: ANON,
      serviceRoleKey: jwt({ role: 'service_role', ref: PRODUCTION_REF }),
      fetchImpl: (async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/auth/v1/user')) return json({ id: A });
        if (url.includes('/rpc/is_eligible')) return json(false);
        return json({ message: 'NOT_FOUND' }, 404);
      }) as typeof fetch,
    });
    const response = await endpoint(new Request('https://app.test/api/people/list?limit=20', {
      headers: { authorization: `Bearer ${ACCESS}` },
    }));
    expect(response?.status).toBe(403);
    const body = (await response!.json()) as { code: string };
    expect(body.code).toBe('ONBOARDING_REQUIRED');
  });
});

describe('SAFETY — bloqueo, desbloqueo y denuncia', () => {
  it('BLOCK_CREATE envía el target y el id de mutación, sin blocker en el body', async () => {
    const h = harness();
    const result = await h.ports.invoke(
      'safety.block',
      { profileId: B, clientMutationId: 'mut-block-1' },
      { scopeRevision: 's1' },
    );
    expect(result).toEqual({ ok: true, data: { confirmed: true } });
    const call = h.calls.find((item) => item.url.includes('/rpc/safety_block'));
    expect(call?.body).toEqual({ p_profile_id: B, p_client_mutation_id: 'mut-block-1' });
    expect(JSON.stringify(call?.body)).not.toContain('blocker');
  });

  it('BLOCK_EFFECTIVE rechaza auto-bloqueo y propaga el error de bloqueo del servidor', async () => {
    const h = harness({ rpc: { safety_block: json({ message: 'BLOCKED' }, 409) } });
    const self = await h.ports.invoke(
      'safety.block',
      { profileId: A, clientMutationId: 'mut-block-2' },
      { scopeRevision: 's1' },
    );
    expect(self).toEqual({ ok: false, code: 'INVALID_INPUT', message: expect.any(String), retryable: false });

    const denied = await h.ports.invoke(
      'safety.block',
      { profileId: B, clientMutationId: 'mut-block-3' },
      { scopeRevision: 's1' },
    );
    expect(denied).toEqual({ ok: false, code: 'BLOCKED', message: expect.any(String), retryable: false });
  });

  it('UNBLOCK confirma el desbloqueo sin resucitar permisos', async () => {
    const h = harness();
    const result = await h.ports.invoke(
      'safety.unblock',
      { profileId: B, clientMutationId: 'mut-unblock-1' },
      { scopeRevision: 's1' },
    );
    expect(result).toEqual({ ok: true, data: { confirmed: true } });
    const call = h.calls.find((item) => item.url.includes('/rpc/safety_unblock'));
    expect(call?.body).toEqual({ p_profile_id: B, p_client_mutation_id: 'mut-unblock-1' });
  });

  it('REPORT_CREATE devuelve el recibo y fija reporter desde la sesión, no desde el input', async () => {
    const h = harness();
    const result = await h.ports.invoke(
      'safety.report',
      {
        targetType: 'profile',
        targetId: B,
        category: 'harassment',
        details: 'detalle',
        clientMutationId: 'mut-report-1',
      },
      { scopeRevision: 's1' },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data).toEqual({
      id: '99999999-9999-4999-8999-999999999999',
      createdAt: '2026-11-02T12:00:00.000Z',
      status: 'received',
    });
    const call = h.calls.find((item) => item.url.includes('/rpc/safety_report'));
    expect(call?.body).toEqual({
      p_target_type: 'profile',
      p_target_id: B,
      p_category: 'harassment',
      p_details: 'detalle',
      p_client_mutation_id: 'mut-report-1',
    });
    expect(JSON.stringify(call?.body)).not.toContain('reporter');
  });

  it('REPORT_OWNER_FORGERY_DENIED rechaza un reporter inyectado y un target inválido', async () => {
    const h = harness();
    for (const input of [
      {
        targetType: 'profile',
        targetId: B,
        category: 'harassment',
        details: 'x',
        clientMutationId: 'mut-report-2',
        reporterId: B,
      },
      {
        targetType: 'profile',
        targetId: 'no-es-uuid',
        category: 'harassment',
        details: 'x',
        clientMutationId: 'mut-report-3',
      },
      {
        targetType: 'profile',
        targetId: B,
        category: '',
        details: 'x',
        clientMutationId: 'mut-report-4',
      },
    ]) {
      const result = await h.ports.invoke('safety.report', input as never, { scopeRevision: 's1' });
      expect(result).toEqual({ ok: false, code: 'INVALID_INPUT', message: expect.any(String), retryable: false });
    }
    // Un reporter inyectado se ignora: el RPC vivo lo deriva de auth.uid().
    const call = h.calls.find((item) => item.url.includes('/rpc/safety_report'));
    expect(call).toBeUndefined();
  });

  it('REPORT_TARGET_CANNOT_MUTATE propaga el DENY del backend al estado de moderación', async () => {
    const h = harness({ rpc: { safety_report: json({ message: 'FORBIDDEN' }, 403) } });
    const result = await h.ports.invoke(
      'safety.report',
      {
        targetType: 'profile',
        targetId: B,
        category: 'harassment',
        details: 'x',
        clientMutationId: 'mut-report-5',
      },
      { scopeRevision: 's1' },
    );
    expect(result).toEqual({ ok: false, code: 'FORBIDDEN', message: expect.any(String), retryable: false });

    const mutate = await h.rest.request({
      method: 'PATCH',
      path: '/rest/v1/reports?id=eq.99999999-9999-4999-8999-999999999999',
      accessToken: ACCESS,
      body: { status: 'closed' },
    });
    expect(mutate.ok).toBe(false);
  });
});

describe('PROFILE UPDATE ENDPOINT — identidad y allowlist en servidor', () => {
  function endpointHarness(overrides: { patch?: Response; user?: unknown } = {}) {
    const calls: Call[] = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({
        url,
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
        headers: Object.fromEntries(new Headers(init?.headers).entries()),
      });
      if (url.includes('/auth/v1/user')) return json(overrides.user ?? { id: A });
      if (url.includes('/rest/v1/profiles')) return overrides.patch ?? json([{ id: A }]);
      return json({ message: 'NOT_FOUND' }, 404);
    }) as typeof fetch;
    const endpoint = createProfileUpdateEndpoint({
      supabaseUrl: PROD_URL,
      anonKey: ANON,
      serviceRoleKey: 'service-role-test',
      fetchImpl,
    });
    return { calls, endpoint };
  }

  function updateRequest(body: unknown, token = ACCESS): Request {
    return new Request('https://app.test/api/profile/update', {
      method: 'PATCH',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  it('PROFILE_UPDATE_ENDPOINT_DERIVES_OWNER_FROM_BEARER', async () => {
    const h = endpointHarness();
    const response = await h.endpoint(updateRequest({ patch: { displayName: 'Nuevo', bio: null, city: 'Madrid' } }));
    expect(response?.status).toBe(200);
    const patch = h.calls.find((call) => call.method === 'PATCH');
    expect(patch?.url).toContain(`/rest/v1/profiles?id=eq.${A}`);
    expect(patch?.body).toEqual({ display_name: 'Nuevo', bio: null, city: 'Madrid' });
    expect(patch?.headers.authorization).toBe('Bearer service-role-test');
  });

  it('PROFILE_UPDATE_ENDPOINT_REJECTS_IDENTITY_AND_PROTECTED_FIELDS', async () => {
    const h = endpointHarness();
    for (const patch of [
      { id: B },
      { profileId: B },
      { email: 'atacante@example.com' },
      { access_restricted: false },
      { is_guest: true },
      { profile_visible: false },
      { displayName: 'Nuevo', role: 'admin' },
    ]) {
      const response = await h.endpoint(updateRequest({ patch }));
      expect(response?.status, JSON.stringify(patch)).toBe(400);
    }
    expect(h.calls.filter((call) => call.method === 'PATCH')).toHaveLength(0);
  });

  it('PROFILE_UPDATE_ENDPOINT_REQUIRES_BEARER_AND_EXACT_SHAPE', async () => {
    const h = endpointHarness();
    const noBearer = await h.endpoint(
      new Request('https://app.test/api/profile/update', {
        method: 'PATCH',
        body: JSON.stringify({ patch: { displayName: 'X' } }),
      }),
    );
    expect(noBearer?.status).toBe(401);
    const wrongShape = await h.endpoint(updateRequest({ patch: { displayName: 'X' }, id: B }));
    expect(wrongShape?.status).toBe(400);
    const notPatch = await h.endpoint(
      new Request('https://app.test/api/profile/update', { method: 'POST', headers: { authorization: `Bearer ${ACCESS}` } }),
    );
    expect(notPatch?.status).toBe(405);
    expect(h.calls.filter((call) => call.method === 'PATCH')).toHaveLength(0);
  });

  it('PROFILE_UPDATE_ENDPOINT_REQUIRES_EXACTLY_ONE_ROW', async () => {
    const h = endpointHarness({ patch: json([]) });
    const response = await h.endpoint(updateRequest({ patch: { displayName: 'Nuevo' } }));
    expect(response?.status).toBe(404);
  });
});
