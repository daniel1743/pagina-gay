import { describe, expect, it, vi } from 'vitest';
import { maybeHandleRoomSendRequest } from '@/server/rooms/route';
import { PRODUCTION_REF, RUNTIME_ENVIRONMENTS } from '@/shared/runtime-environment';

const UID = '11111111-1111-4111-8111-111111111111';
const ROOM = 'principal';
const CLIENT_ID = '22222222-2222-4222-8222-222222222222';

function jwt(payload: Record<string, unknown>): string {
  const encoded = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `header.${encoded}.signature`;
}

const ANON = jwt({ role: 'anon', ref: PRODUCTION_REF });
const SERVICE = jwt({ role: 'service_role', ref: PRODUCTION_REF });
const ACCESS = jwt({ role: 'authenticated', sub: UID });
const ENV = {
  VITE_RUNTIME_TARGET: 'production',
  VITE_SUPABASE_URL: RUNTIME_ENVIRONMENTS.production.supabaseUrl,
  VITE_SUPABASE_ANON_KEY: ANON,
  SUPABASE_SERVICE_ROLE_KEY: SERVICE,
};

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function messageRow(content: string) {
  return {
    id: CLIENT_ID, room_id: ROOM, author_id: UID, content, message_type: 'text', media_path: null,
    created_at: '2026-12-24T20:00:00.000Z', deleted_at: null, reply_to_id: null,
    legacy_source: null, historical_author: null,
  };
}

function installFetch(options: { blockedContext?: boolean; conflict?: boolean; lockBusy?: boolean } = {}) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    calls.push({ url, init });
    if (url.endsWith('/auth/v1/user')) return response({ id: UID, is_anonymous: false });
    if (url.includes('/rpc/is_eligible')) return response(true);
    if (url.includes('/rpc/moderation_lock_acquire')) return response(options.lockBusy ? false : true);
    if (url.includes('/rpc/moderation_lock_release')) return response(true);
    if (url.includes('/rest/v1/rooms?')) return response([{ id: ROOM, is_active: true, is_public: true }]);
    if (url.includes('/rest/v1/messages?')) {
      if (options.blockedContext) {
        return response([{ author_id: UID, room_id: ROOM, content: 'te paso mi numero', created_at: '2026-12-24T19:59:30.000Z' }]);
      }
      return response([]);
    }
    if (url.includes('/rpc/moderated_message_insert')) {
      if (options.conflict) return response({ code: 'CONFLICT' }, 409);
      const body = JSON.parse(String(init.body)) as { p_content: string };
      return response([messageRow(body.p_content)]);
    }
    throw new Error(`unexpected fetch ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, calls };
}

describe('R34 moderation write path', () => {
  it('verifies identity, eligibility and moderation before persisting an allowed message', async () => {
    const { fetchMock, calls } = installFetch();
    const result = await maybeHandleRoomSendRequest(new Request('https://chactivo.test/api/rooms/send', {
      method: 'POST', headers: { authorization: `Bearer ${ACCESS}`, 'content-type': 'application/json' },
      body: JSON.stringify({ roomId: ROOM, content: 'Hola, ¿cómo estás?', clientId: CLIENT_ID, clientMutationId: 'mutation-123', mediaObjectId: null, replyToMessageId: null }),
    }), ENV);

    expect(result?.status).toBe(200);
    expect(await result?.json()).toMatchObject({ ok: true, data: { author_id: UID, content: 'Hola, ¿cómo estás?' } });
    expect(fetchMock).toHaveBeenCalled();
    expect(calls.some(({ url }) => url.includes('/rpc/moderated_message_insert'))).toBe(true);
    expect(calls.some(({ url, init }) => url.endsWith('/rest/v1/messages') && init.method === 'POST')).toBe(false);
    expect(calls.every(({ init }) => !String(init.body ?? '').includes(SERVICE))).toBe(true);
  });

  it('blocks prohibited content and never reaches the insert', async () => {
    const { calls } = installFetch();
    const result = await maybeHandleRoomSendRequest(new Request('https://chactivo.test/api/rooms/send', {
      method: 'POST', headers: { authorization: `Bearer ${ACCESS}`, 'content-type': 'application/json' },
      body: JSON.stringify({ roomId: ROOM, content: 'te paso mi numero 987654321', clientId: CLIENT_ID, clientMutationId: 'mutation-123', mediaObjectId: null, replyToMessageId: null }),
    }), ENV);

    expect(result?.status).toBe(422);
    expect(await result?.json()).toMatchObject({ ok: false, code: 'BLOCKED' });
    expect(calls.some(({ url, init }) => url.includes('/rpc/moderated_message_insert') && init.method === 'POST')).toBe(false);
  });

  it('fails closed without a bearer and does not touch Supabase', async () => {
    const { fetchMock } = installFetch();
    const result = await maybeHandleRoomSendRequest(new Request('https://chactivo.test/api/rooms/send', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
    }), ENV);
    expect(result?.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('serializes concurrent work through the distributed lock and fails closed when busy', async () => {
    const { calls } = installFetch({ lockBusy: true });
    const result = await maybeHandleRoomSendRequest(new Request('https://chactivo.test/api/rooms/send', {
      method: 'POST', headers: { authorization: `Bearer ${ACCESS}`, 'content-type': 'application/json' },
      body: JSON.stringify({ roomId: ROOM, content: 'Segundo envío', clientId: CLIENT_ID, clientMutationId: 'mutation-123', mediaObjectId: null, replyToMessageId: null }),
    }), ENV);

    expect(result?.status).toBe(409);
    expect(await result?.json()).toMatchObject({ ok: false, code: 'CONFLICT', retryable: true });
    expect(calls.some(({ url }) => url.endsWith('/rest/v1/messages'))).toBe(false);
  });
});
