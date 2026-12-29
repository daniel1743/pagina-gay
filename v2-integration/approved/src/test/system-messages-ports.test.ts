import { describe, expect, it, vi } from 'vitest';
import type { SupabaseRest } from '@/v2/supabase-rest';
import { attachSystemMessagesPorts } from '@/v2/system-messages-ports';
import { createUnavailablePorts } from '@/contracts/runtime';

const ID = '11111111-1111-4111-8111-111111111111';
const TOKEN = 'access-token';

function harness(response: unknown) {
  const calls: Array<{ name: string; body: Record<string, unknown> }> = [];
  const rpc = vi.fn(async <T>(name: string, body: Record<string, unknown>) => {
    calls.push({ name, body });
    return { ok: true as const, data: response as T };
  });
  const rest = { rpc, configured: true, target: 'qa', denial: null } as unknown as SupabaseRest;
  const ports = attachSystemMessagesPorts(createUnavailablePorts(), { rest, accessToken: () => TOKEN });
  return { ports, calls };
}

describe('system messages MVP ports', () => {
  it('maps only server-authored official messages and preserves the legal CTA', async () => {
    const { ports, calls } = harness([{
      id: ID,
      title: 'Normas de la comunidad',
      preview: 'Conoce las reglas de convivencia.',
      body: 'Lee las normas vigentes de Chactivo.',
      cta_label: 'Leer las normas',
      cta_path: '/legal/normas',
      created_at: '2026-12-29T12:00:00.000Z',
      is_read: false,
    }]);
    const result = await ports.invoke('systemMessages.list', { cursor: null, limit: 20 }, { scopeRevision: 'scope-0' });
    expect(result).toEqual({ ok: true, data: { items: [{
      id: ID,
      source: 'system',
      kind: 'official',
      title: 'Normas de la comunidad',
      preview: 'Conoce las reglas de convivencia.',
      body: 'Lee las normas vigentes de Chactivo.',
      ctaLabel: 'Leer las normas',
      ctaPath: '/legal/normas',
      actor: null,
      createdAt: '2026-12-29T12:00:00.000Z',
      isRead: false,
    }], nextCursor: null } });
    expect(calls).toEqual([{ name: 'list_system_messages_mvp', body: { target_limit: 20 } }]);
  });

  it('persists read state through the canonical RPC and only then confirms locally', async () => {
    const { ports, calls } = harness(null);
    const result = await ports.invoke('systemMessages.markRead', { id: ID }, { scopeRevision: 'scope-0' });
    expect(result).toEqual({ ok: true, data: { id: ID, isRead: true } });
    expect(calls).toEqual([{ name: 'mark_system_message_read_mvp', body: { target_message_id: ID } }]);
  });

  it('fails closed for malformed rows, external CTAs and unauthenticated calls', async () => {
    const malformed = harness([{
      id: ID,
      title: 'Aviso',
      preview: 'Preview',
      created_at: '2026-12-29T12:00:00.000Z',
      cta_path: 'https://evil.example/redirect',
    }]);
    expect(await malformed.ports.invoke('systemMessages.list', { cursor: null, limit: 20 }, { scopeRevision: 'scope-0' })).toMatchObject({ ok: false, code: 'NOT_CONFIRMED' });
    const unauthenticated = attachSystemMessagesPorts(createUnavailablePorts(), { rest: {} as SupabaseRest, accessToken: () => null });
    expect(await unauthenticated.invoke('systemMessages.markRead', { id: ID }, { scopeRevision: 'scope-0' })).toMatchObject({ ok: false, code: 'AUTH_REQUIRED' });
  });
  it('removes the unverified privacy CTA instead of inventing a route', async () => {
    const { ports } = harness([{
      id: ID,
      title: 'Privacidad y consejos de uso',
      preview: 'Cuida tus datos.',
      cta_label: 'Ver centro de seguridad',
      cta_path: '/centro-de-seguridad',
      created_at: '2026-12-29T12:00:00.000Z',
      is_read: false,
    }]);
    const result = await ports.invoke('systemMessages.list', { cursor: null, limit: 20 }, { scopeRevision: 'scope-0' });
    expect(result).toMatchObject({ ok: true, data: { items: [{ ctaLabel: null, ctaPath: null }] } });
  });
});
