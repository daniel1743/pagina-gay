/**
 * `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1` — pruebas de unidad de la sala
 * Principal. No hablan con Supabase: fijan la proyección, la elegibilidad, el
 * cursor y la idempotencia por `clientId`. La evidencia viva es
 * `scripts/qa-v2-principal.ts` / `AI_PRINCIPAL_QA_EVIDENCE.json`.
 */
import { describe, expect, it } from 'vitest';
import { createUnavailablePorts } from '@/contracts/runtime';
import { PRODUCTION_REF, RUNTIME_ENVIRONMENTS } from '@/shared/runtime-environment';
import { createSupabaseRest } from '@/v2/supabase-rest';
import { attachRoomsPorts } from '@/v2/rooms-ports';

const PRODUCTION_URL = RUNTIME_ENVIRONMENTS.production.supabaseUrl;
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const ROOM = 'principal';
const MSG_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const MSG_2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const CLIENT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const MISSING = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

function jwt(payload: Record<string, unknown>): string {
  const encoded = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `header.${encoded}.signature`;
}

const ACCESS = jwt({ role: 'authenticated', sub: A, exp: 4_000_000_000 });
const ANON = jwt({ role: 'anon', ref: PRODUCTION_REF });
const ENV = { target: 'production', url: PRODUCTION_URL, anonKey: ANON } as const;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function card(id: string, displayName = `Persona ${id.slice(0, 4)}`): Record<string, unknown> {
  return {
    id,
    displayName,
    bio: null,
    city: null,
    photo: { kind: 'none', alt: displayName, photoVersion: null },
    presence: 'offline',
    canOpenProfile: true,
    canRequestPrivateChat: false,
    canStartPrivateChat: false,
    canBlock: true,
    canReport: true,
  };
}

type MessageRow = Record<string, unknown>;

function message(overrides: Partial<MessageRow> = {}): MessageRow {
  return {
    id: MSG_1,
    room_id: ROOM,
    author_id: A,
    content: 'hola',
    message_type: 'text',
    media_path: null,
    created_at: '2026-11-02T12:00:00.000Z',
    deleted_at: null,
    reply_to_id: null,
    legacy_source: null,
    historical_author: null,
    ...overrides,
  };
}

type Call = { url: string; method: string; body: unknown };

function harness(options: {
  eligible?: boolean;
  rooms?: unknown[];
  messages?: MessageRow[];
  insert?: Response | ((body: Record<string, unknown>) => Response);
  existing?: MessageRow[];
  card?: Record<string, unknown>;
} = {}) {
  const calls: Call[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const raw = typeof init?.body === 'string' ? init.body : null;
    const body = raw === null ? null : (JSON.parse(raw) as unknown);
    calls.push({ url, method, body });

    if (url.includes('/rest/v1/rpc/is_eligible')) return json(options.eligible ?? true);
    if (url.includes('/rest/v1/rpc/person_card')) {
      const requested = (body as Record<string, unknown> | null)?.['p_profile_id'];
      return json(options.card ?? card(typeof requested === 'string' ? requested : A));
    }

    if (url.endsWith('/api/rooms/send')) {
      const payload = (body ?? {}) as Record<string, unknown>;
      const upstream = typeof options.insert === 'function'
        ? options.insert(payload)
        : options.insert ?? json([message(payload)], 201);
      if (!upstream.ok) return upstream;
      const rows = await upstream.json().catch(() => null);
      const row = Array.isArray(rows) ? rows[0] : rows;
      return json({ ok: true, data: [
        {
          ...(row && typeof row === 'object' ? row : {}),
          id: payload.clientId,
          room_id: payload.roomId,
          author_id: A,
          content: payload.content,
          message_type: 'text',
          media_path: null,
          deleted_at: null,
          reply_to_id: payload.replyToMessageId ?? null,
          legacy_source: null,
          historical_author: null,
          created_at: '2026-11-02T12:00:00.000Z',
        },
      ] });
    }

    if (method === 'POST' && url.includes('/rest/v1/messages')) {
      const payload = (body ?? {}) as Record<string, unknown>;
      if (typeof options.insert === 'function') return options.insert(payload);
      return options.insert ?? json([message(payload)], 201);
    }

    if (method === 'GET' && url.includes('/rest/v1/messages')) {
      const id = new URL(url).searchParams.get('id');
      if (id !== null && id.startsWith('eq.')) {
        // Reintento por PK (lleva author_id) o resolución de respuesta (no lo lleva).
        if (new URL(url).searchParams.has('author_id')) return json(options.existing ?? []);
        return json([message({ id: id.slice(3) })]);
      }
      return json(options.messages ?? []);
    }

    if (method === 'GET' && url.includes('/rest/v1/rooms')) {
      const id = new URL(url).searchParams.get('id');
      if (id !== null && id.startsWith('eq.') && id !== 'eq.principal') return json([]);
      if (id !== null && id.startsWith('eq.principal')) {
        return json([{ id: ROOM, name: 'Principal', is_active: true, is_public: true }]);
      }
      return json(options.rooms ?? [{ id: ROOM, name: 'Principal', is_active: true, is_public: true }]);
    }

    return json({ message: 'NOT_FOUND: no simulado' }, 404);
  }) as typeof fetch;

  const rest = createSupabaseRest({ env: ENV, fetchImpl });
  const ports = attachRoomsPorts(createUnavailablePorts(), { rest, accessToken: () => ACCESS, fetchImpl });
  return { calls, ports };
}

const ctx = { scopeRevision: 'test-scope' } as const;
const page = { cursor: null, limit: 20 } as const;

describe('rooms.list', () => {
  it('maps only active public rooms and filters by limit', async () => {
    const { ports } = harness();
    const result = await ports.invoke('rooms.list', page as never, ctx);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('inalcanzable');
    expect(result.data.items).toEqual([
      { id: ROOM, title: 'Principal', description: null, canRead: true, canSend: true },
    ]);
    expect(result.data.nextCursor).toBeNull();
  });

  it('denies an ineligible actor before reading rooms', async () => {
    const { ports, calls } = harness({ eligible: false });
    const result = await ports.invoke('rooms.list', page as never, ctx);
    expect(result).toMatchObject({ ok: false, code: 'ONBOARDING_REQUIRED' });
    expect(calls.some((call) => call.url.includes('/rest/v1/rooms'))).toBe(false);
  });

  it('requires a bounded limit', async () => {
    const { ports } = harness();
    const result = await ports.invoke('rooms.list', { cursor: null, limit: 0 } as never, ctx);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('INVALID_INPUT');
  });

  it('fails closed without a session', async () => {
    const rest = createSupabaseRest({ env: ENV, fetchImpl: (async () => json([])) as typeof fetch });
    const ports = attachRoomsPorts(createUnavailablePorts(), { rest, accessToken: () => null });
    const result = await ports.invoke('rooms.list', page as never, ctx);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('AUTH_REQUIRED');
  });
});

describe('rooms.listMessages', () => {
  it('maps canonical and historical authors without private paths', async () => {
    // The REST query is ordered newest-first; the adapter reverses the page
    // before exposing it to the UI.
    const rows = [
      message({ id: MSG_2, author_id: null, historical_author: { username: 'Viejo' }, created_at: '2026-11-02T12:01:00.000Z' }),
      message(),
    ];
    const { ports } = harness({ messages: rows });
    const result = await ports.invoke('rooms.listMessages', { roomId: ROOM, ...page } as never, ctx);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('inalcanzable');
    expect(result.data.items).toHaveLength(2);
    const [own, historical] = result.data.items;
    expect(own).toMatchObject({ id: MSG_1, clientId: MSG_1, isOwn: true, canRemove: false, canReport: false, receipt: 'sent' });
    expect(historical).toMatchObject({
      id: MSG_2,
      clientId: null,
      isOwn: false,
      canReport: false,
      receipt: 'unknown',
      author: { attribution: 'historical_snapshot', authorProfileId: null, authorDisplayName: 'Viejo' },
    });
    expect(JSON.stringify(result.data)).not.toMatch(/media_path|storage|email/i);
  });

  it('exposes nextCursor only when a further page exists', async () => {
    const rows = [message(), message({ id: MSG_2, created_at: '2026-11-02T12:01:00.000Z' })];
    const { ports } = harness({ messages: rows });
    const result = await ports.invoke('rooms.listMessages', { roomId: ROOM, cursor: null, limit: 1 } as never, ctx);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('inalcanzable');
    expect(result.data.items).toHaveLength(1);
    expect(result.data.nextCursor).toBe(`${rows[0]!['created_at']}|${MSG_1}`);
  });

  it('rejects an inactive or unknown room', async () => {
    const { ports } = harness();
    const result = await ports.invoke('rooms.listMessages', { roomId: 'qa-room-old', ...page } as never, ctx);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('NOT_FOUND');
  });

  it('fails closed on a non-text row instead of inventing media', async () => {
    const { ports } = harness({ messages: [message({ message_type: 'image' })] });
    const result = await ports.invoke('rooms.listMessages', { roomId: ROOM, ...page } as never, ctx);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('NOT_CONFIRMED');
  });
});

describe('rooms.send', () => {
  const input = { roomId: ROOM, content: 'hola', clientId: CLIENT, clientMutationId: 'mut-0001' };

  it('uses the stable clientId as the row id and derives the author from the bearer', async () => {
    const { ports, calls } = harness({ insert: (payload) => json([message(payload)], 201) });
    const result = await ports.invoke('rooms.send', input as never, ctx);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('inalcanzable');
    expect(result.data).toMatchObject({ id: CLIENT, clientId: CLIENT, isOwn: true, receipt: 'sent', content: 'hola' });
    const insert = calls.find((call) => call.method === 'POST' && call.url.includes('/api/rooms/send'));
    expect(insert?.body).toMatchObject({ clientId: CLIENT, roomId: ROOM });
  });

  it('a retry with the same payload returns the existing row exactly once', async () => {
    const existing = message({ id: CLIENT, content: 'hola' });
    const { ports } = harness({ insert: json({ message: 'CONFLICT: duplicate key' }, 409), existing: [existing] });
    const result = await ports.invoke('rooms.send', input as never, ctx);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('inalcanzable');
    expect(result.data.id).toBe(CLIENT);
  });

  it('never returns a foreign actor row with the same clientId', async () => {
    const { ports } = harness({ insert: json({ message: 'CONFLICT: duplicate key' }, 409), existing: [] });
    const result = await ports.invoke('rooms.send', input as never, ctx);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('CONFLICT');
  });

  it('does not confirm a reused clientId with different content', async () => {
    const existing = message({ id: CLIENT, content: 'otra cosa' });
    const { ports } = harness({ insert: json({ message: 'CONFLICT: duplicate key' }, 409), existing: [existing] });
    const result = await ports.invoke('rooms.send', input as never, ctx);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('CONFLICT');
  });

  it('rejects empty content, a missing clientMutationId and media', async () => {
    const { ports } = harness();
    for (const bad of [
      { ...input, content: '   ' },
      { ...input, clientMutationId: null },
      { ...input, mediaObjectId: MISSING },
      { ...input, clientId: 'not-a-uuid' },
    ]) {
      const result = await ports.invoke('rooms.send', bad as never, ctx);
      expect(result.ok, JSON.stringify(bad)).toBe(false);
      if (!result.ok) expect(result.code, JSON.stringify(bad)).toBe('INVALID_INPUT');
    }
  });

  it('denies an ineligible actor before writing', async () => {
    const { ports, calls } = harness({ eligible: false });
    const result = await ports.invoke('rooms.send', input as never, ctx);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe('ONBOARDING_REQUIRED');
    expect(calls.some((call) => call.method === 'POST' && call.url.includes('/rest/v1/messages'))).toBe(false);
  });
});

describe('rooms surface scope', () => {
  it('does not open private chat, opinions or premium', async () => {
    const { ports } = harness();
    for (const operation of ['privateChat.list', 'opin.list', 'premium.get'] as const) {
      const result = await ports.invoke(operation as never, {} as never, ctx);
      expect(result.ok, operation).toBe(false);
    }
  });
});
