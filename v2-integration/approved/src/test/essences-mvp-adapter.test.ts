import { describe, expect, it, vi } from 'vitest';
import type { SupabaseRest } from '@/v2/supabase-rest';
import { createEssencesMvpPorts } from '@/v2/essences-ports';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const ESSENCE_ID = '22222222-2222-4222-8222-222222222222';
const REPORT_ID = '33333333-3333-4333-8333-333333333333';
const CLIENT_MUTATION_ID = 'mutation-esencia-001';
const PHOTO_VERSION = '44444444-4444-4444-8444-444444444444';
const SAFE_PHOTO_REF = `/api/photo/blur?h=pv:${PHOTO_VERSION}&v=${PHOTO_VERSION}`;

function jwt(payload: Record<string, unknown>): string {
  const encoded = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `header.${encoded}.signature`;
}

const ACCESS_TOKEN = jwt({ sub: USER_ID, role: 'authenticated' });

function row(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: ESSENCE_ID,
    user_id: USER_ID,
    message: 'Una esencia real',
    created_at: '2026-12-27T12:00:00.000Z',
    expires_at: '2026-12-28T12:00:00.000Z',
    author_username: 'daniel',
    author_display_name: 'Daniel',
    author_avatar_url: null,
    author_can_open_profile: true,
    can_remove: true,
    ...overrides,
  };
}

function harness(responses: Record<string, unknown> = {}) {
  const calls: Array<{ name: string; body: Record<string, unknown>; accessToken: string }> = [];
  const rpc = vi.fn(async <T>(name: string, body: Record<string, unknown>, accessToken: string) => {
    calls.push({ name, body, accessToken });
    return { ok: true as const, data: responses[name] as T };
  });
  const rest = { configured: true, target: null, denial: null, rpc, request: vi.fn() } as unknown as SupabaseRest;
  return { calls, ports: createEssencesMvpPorts({ rest, accessToken: () => ACCESS_TOKEN }) };
}

describe('Esencias MVP adapter contract', () => {
  it('uses the exact list RPC and maps a table row into the closed MVP shape', async () => {
    const { calls, ports } = harness({ list_esencias_mvp: [row()] });
    const result = await ports.listEssences({ filter: 'all', cursor: null, limit: 20 });

    expect(result.ok).toBe(true);
    expect(calls).toEqual([{
      name: 'list_esencias_mvp',
      body: { target_before: null, target_limit: 20 },
      accessToken: ACCESS_TOKEN,
    }]);
    if (!result.ok) return;
    expect(result.data.items[0]).toMatchObject({
      id: ESSENCE_ID,
      type: 'essence',
      author: { id: USER_ID, displayName: 'Daniel', canOpenProfile: true },
      content: 'Una esencia real',
      canReport: false,
      canRemove: true,
    });
    expect(result.data.items[0]).toMatchObject({
      likeCount: 0,
      replyCount: 0,
      repostCount: 0,
      canReply: false,
      canLike: false,
      canRepost: false,
      canSave: false,
      canShare: false,
    });
    expect(result.data.nextCursor).toBe(`${row().created_at}|${ESSENCE_ID}`);
  });

  it('maps only the server-projected blurred photo and the server-computed Nuevo badge', async () => {
    const { ports } = harness({
      list_esencias_mvp: [row({ author_avatar_kind: 'profile-blurred', author_avatar_ref: SAFE_PHOTO_REF, author_avatar_url: 'ignored', is_new: true })],
    });
    const result = await ports.listEssences({ filter: 'all', cursor: null, limit: 20 });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.items[0]?.author).toMatchObject({
      photo: {
        kind: 'blurred',
        photoVersion: PHOTO_VERSION,
        presentationHandle: `pv:${PHOTO_VERSION}`,
        canRequestReveal: false,
        canOpenOriginal: false,
      },
      isNew72h: true,
    });
  });

  it('rejects malformed or external blur references instead of creating a photo read', async () => {
    const malformed = harness({
      list_esencias_mvp: [row({ author_avatar_kind: 'profile-blurred', author_avatar_ref: 'https://evil.invalid/api/photo/blur?h=pv:44444444-4444-4444-8444-444444444444&v=44444444-4444-4444-8444-444444444444' })],
    });
    const result = await malformed.ports.listEssences({ filter: 'all', cursor: null, limit: 20 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.items[0]?.author.photo).toBeUndefined();
  });

  it('uses a bounded temporary-avatar variant (object or SQL webp path) and rejects original-photo payloads', async () => {
    const temporary = harness({
      list_esencias_mvp: [
        row({ author_avatar_kind: 'temporary-avatar', author_avatar_ref: { variant: 7 } }),
        row({ id: '99999999-9999-4999-8999-999999999999', author_avatar_kind: 'temporary-avatar', author_avatar_ref: '/temporary-avatars/avatar-temporal-012.webp' }),
      ],
    });
    const temporaryResult = await temporary.ports.listEssences({ filter: 'all', cursor: null, limit: 20 });
    expect(temporaryResult.ok).toBe(true);
    if (!temporaryResult.ok) return;
    expect(temporaryResult.data.items[0]?.author.temporaryAvatarVariant).toBe(7);
    expect(temporaryResult.data.items[1]?.author.temporaryAvatarVariant).toBe(12);

    const original = harness({
      list_esencias_mvp: [row({ author_avatar_kind: 'profile-original', author_avatar_ref: 'profile-original/private.png', author_avatar_url: 'https://private.invalid/photo' })],
    });
    const originalResult = await original.ports.listEssences({ filter: 'all', cursor: null, limit: 20 });
    expect(originalResult.ok).toBe(true);
    if (!originalResult.ok) return;
    expect(originalResult.data.items[0]?.author.photo).toBeUndefined();
    expect(JSON.stringify(originalResult.data)).not.toContain('private.invalid');
    expect(JSON.stringify(originalResult.data)).not.toContain('profile-original');
  });

  it('falls back to initials when no permitted avatar kind exists', async () => {
    const { ports } = harness({
      list_esencias_mvp: [row({ author_avatar_kind: 'unknown', author_avatar_ref: 'anything' })],
    });
    const result = await ports.listEssences({ filter: 'all', cursor: null, limit: 20 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.items[0]?.author.photo).toBeUndefined();
    expect(result.data.items[0]?.author.temporaryAvatarVariant).toBeUndefined();
  });

  it('uses the exact create RPC and accepts PostgREST table-array responses', async () => {
    const { calls, ports } = harness({ create_esencia_mvp: [{ ...row(), can_remove: false }] });
    const result = await ports.createEssence({
      clientMutationId: CLIENT_MUTATION_ID,
      type: 'essence',
      content: 'Una esencia real',
    });

    expect(result.ok).toBe(true);
    expect(calls).toEqual([{
      name: 'create_esencia_mvp',
      body: { target_client_mutation_id: CLIENT_MUTATION_ID, target_message: 'Una esencia real' },
      accessToken: ACCESS_TOKEN,
    }]);
    if (!result.ok) return;
    expect(result.data).toMatchObject({
      id: ESSENCE_ID,
      content: 'Una esencia real',
      author: { id: USER_ID, displayName: 'Tú', canOpenProfile: false },
    });
  });

  it('uses the exact report RPC and maps its table-array response', async () => {
    const { calls, ports } = harness({ report_esencia_mvp: [{ report_id: REPORT_ID, status: 'open' }] });
    const result = await ports.reportEssence({
      clientMutationId: CLIENT_MUTATION_ID,
      essenceId: ESSENCE_ID,
      category: 'harassment',
      details: 'Detalle de prueba',
    });

    expect(result).toEqual({ ok: true, data: { id: REPORT_ID, status: 'open' } });
    expect(calls).toEqual([{
      name: 'report_esencia_mvp',
      body: {
        target_essence_id: ESSENCE_ID,
        target_category: 'harassment',
        target_details: 'Detalle de prueba',
      },
      accessToken: ACCESS_TOKEN,
    }]);
  });

  it('keeps unsupported capabilities closed and fails closed without a session', async () => {
    const { ports } = harness({ list_esencias_mvp: [] });
    expect(await ports.listEssences({ filter: 'topics', cursor: null, limit: 20 })).toMatchObject({ ok: false, code: 'UNSUPPORTED' });
    expect(await ports.getEssence({ essenceId: ESSENCE_ID })).toMatchObject({ ok: false, code: 'UNSUPPORTED' });
    expect(await ports.setEssenceLike({ clientMutationId: CLIENT_MUTATION_ID, essenceId: ESSENCE_ID, desired: true })).toMatchObject({ ok: false, code: 'UNSUPPORTED' });

    const noSession = createEssencesMvpPorts({
      rest: {} as SupabaseRest,
      accessToken: () => null,
    });
    expect(await noSession.listEssences({ filter: 'all', cursor: null, limit: 20 })).toMatchObject({ ok: false, code: 'AUTH_REQUIRED' });
  });

  it('rejects malformed backend data instead of inventing a confirmed result', async () => {
    const { ports } = harness({ list_esencias_mvp: [{ id: 'not-a-uuid' }] });
    expect(await ports.listEssences({ filter: 'all', cursor: null, limit: 20 })).toMatchObject({ ok: false, code: 'NOT_CONFIRMED' });

    const malformedReport = harness({ report_esencia_mvp: [{ report_id: REPORT_ID, status: 'unknown' }] });
    expect(await malformedReport.ports.reportEssence({
      clientMutationId: CLIENT_MUTATION_ID,
      essenceId: ESSENCE_ID,
      category: 'spam',
      details: '',
    })).toMatchObject({ ok: false, code: 'NOT_CONFIRMED' });
  });
});
