import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { LocalOpinMinimumSimulator } from '@/v2/opin-minimum-simulation';
import { OpinMinimumFeed } from '@/components/v2/OpinMinimumFeed';
import { handleOpinCreateRequest, maybeHandleOpinCreateRequest } from '@/server/opin/route';
import { attachOpinPorts, deterministicPostId, mapSafeOpinAvatar } from '@/v2/opin-ports';
import { createUnavailablePorts } from '@/contracts/runtime';
import type { SupabaseRest } from '@/v2/supabase-rest';

const ROOT = process.cwd();

function makeJwt(payload: Record<string, unknown>): string {
  const b64 = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.sig`;
}

const VALID_ENV = {
  RUNTIME_TARGET: 'production',
  SUPABASE_URL: 'https://lbabocnkvdxjuddbaarn.supabase.co',
  SUPABASE_ANON_KEY: makeJwt({ ref: 'lbabocnkvdxjuddbaarn', role: 'anon' }),
  SUPABASE_SERVICE_ROLE_KEY: makeJwt({ ref: 'lbabocnkvdxjuddbaarn', role: 'service_role' }),
};

const USER_A = '22222222-2222-4222-8222-222222222221';
const USER_B = '22222222-2222-4222-8222-222222222222';
const USER_UNAUTH = '22222222-2222-4222-8222-222222222223';
const POST_UUID = '33333333-3333-4333-8333-333333333331';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GAP-020 · OPIN mínimo: flujo de 2 usuarios, moderación, permisos, bloqueos y denuncias', () => {
  it('Usuario A publica texto, Usuario B lo visualiza en orden cronológico y persiste tras recargar', () => {
    const sim = new LocalOpinMinimumSimulator();
    sim.registerUser({ id: USER_A, displayName: 'Matías', eligible: true });
    sim.registerUser({ id: USER_B, displayName: 'Diego', eligible: true });

    const p1 = sim.createPost(USER_A, 'Busco buena conversación esta noche en Santiago.');
    const p2 = sim.createPost(USER_A, '¿Alguien conectado por Providencia?');
    expect(p1.ok && p2.ok).toBe(true);

    const feedB1 = sim.listPosts(USER_B);
    expect(feedB1.ok).toBe(true);
    if (feedB1.ok) {
      expect(feedB1.data).toHaveLength(2);
      expect(feedB1.data[0]?.content).toBe('¿Alguien conectado por Providencia?');
      expect(feedB1.data[1]?.content).toBe('Busco buena conversación esta noche en Santiago.');
      expect(feedB1.data[0]?.authorDisplayName).toBe('Matías');
    }

    const feedB2 = sim.listPosts(USER_B);
    expect(feedB2.ok).toBe(true);
    if (feedB2.ok) expect(feedB2.data).toHaveLength(2);

    if (p1.ok) {
      const rep = sim.reportPost(USER_B, p1.data.id, 'spam');
      expect(rep.ok).toBe(true);
    }
  });

  it('bloquea contenido prohibido antes de almacenar y niega publicación a usuario no autorizado', () => {
    const sim = new LocalOpinMinimumSimulator();
    sim.registerUser({ id: USER_A, displayName: 'Matías', eligible: true });
    sim.registerUser({ id: USER_UNAUTH, displayName: 'Invitado', eligible: false });

    const phoneBlocked = sim.createPost(USER_A, 'Háblame al +56 9 8765 4321');
    expect(phoneBlocked.ok).toBe(false);
    if (!phoneBlocked.ok) expect(phoneBlocked.code).toBe('MODERATION_BLOCKED');

    const drugBlocked = sim.createPost(USER_A, 'Vendo tusi y cristal entrega inmediata');
    expect(drugBlocked.ok).toBe(false);
    if (!drugBlocked.ok) expect(drugBlocked.code).toBe('MODERATION_BLOCKED');

    const unauthBlocked = sim.createPost(USER_UNAUTH, 'Hola a todos');
    expect(unauthBlocked.ok).toBe(false);
    if (!unauthBlocked.ok) expect(unauthBlocked.code).toBe('FORBIDDEN');

    expect(sim.totalStoredPosts).toBe(0);
  });

  it('respeta bloqueos mutuos ocultando publicaciones entre usuarios bloqueados', () => {
    const sim = new LocalOpinMinimumSimulator();
    sim.registerUser({ id: USER_A, displayName: 'Matías', eligible: true });
    sim.registerUser({ id: USER_B, displayName: 'Diego', eligible: true });

    expect(sim.createPost(USER_A, 'Publicación visible inicialmente').ok).toBe(true);
    sim.blockUser(USER_B, USER_A);

    const feedB = sim.listPosts(USER_B);
    expect(feedB.ok).toBe(true);
    if (feedB.ok) expect(feedB.data).toHaveLength(0);
  });
});

describe('GAP-020 · Endpoint atómico (/api/opin/create): escritura autorizada, lease expirado, idempotencia y moderación', () => {
  it('ejecuta escritura autorizada vía RPC atómica moderated_opin_insert y libera el lease', async () => {
    const calls: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith('/auth/v1/user')) {
        return new Response(JSON.stringify({ id: USER_A, is_anonymous: false }), { status: 200 });
      }
      if (url.endsWith('/rest/v1/rpc/is_eligible')) {
        return new Response(JSON.stringify(true), { status: 200 });
      }
      if (url.endsWith('/rest/v1/rpc/moderation_lock_acquire')) {
        return new Response(JSON.stringify(true), { status: 200 });
      }
      if (url.includes('/rest/v1/opin_posts?')) {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      if (url.endsWith('/rest/v1/rpc/moderated_opin_insert')) {
        return new Response(
          JSON.stringify([{ id: POST_UUID, author_id: USER_A, content: 'Hola comunidad', created_at: '2026-12-24T22:50:00Z' }]),
          { status: 200 },
        );
      }
      if (url.endsWith('/rest/v1/rpc/moderation_lock_release')) {
        return new Response(JSON.stringify(true), { status: 200 });
      }
      return new Response(null, { status: 404 });
    });

    const req = new Request('http://localhost/api/opin/create', {
      method: 'POST',
      headers: { authorization: 'Bearer user-jwt', 'content-type': 'application/json' },
      body: JSON.stringify({ postId: POST_UUID, content: 'Hola comunidad', clientMutationId: 'mut-12345678' }),
    });
    const res = await maybeHandleOpinCreateRequest(req, VALID_ENV);
    expect(res?.status).toBe(201);
    expect(calls.some((u) => u.endsWith('/rest/v1/rpc/moderated_opin_insert'))).toBe(true);
    expect(calls.some((u) => u.endsWith('/rest/v1/rpc/moderation_lock_release'))).toBe(true);
  });

  it('impide inserción con lease expirado (55P03) y detecta conflicto de idempotencia (23505)', async () => {
    const mockWithInsertError = (pgCode: string) =>
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
        const url = String(input);
        if (url.endsWith('/auth/v1/user')) return new Response(JSON.stringify({ id: USER_A }), { status: 200 });
        if (url.endsWith('/rest/v1/rpc/is_eligible')) return new Response(JSON.stringify(true), { status: 200 });
        if (url.endsWith('/rest/v1/rpc/moderation_lock_acquire')) return new Response(JSON.stringify(true), { status: 200 });
        if (url.includes('/rest/v1/opin_posts?')) return new Response(JSON.stringify([]), { status: 200 });
        if (url.endsWith('/rest/v1/rpc/moderated_opin_insert')) {
          return new Response(JSON.stringify({ code: pgCode, message: 'err' }), { status: 409 });
        }
        return new Response(JSON.stringify(true), { status: 200 });
      });

    mockWithInsertError('55P03');
    const expiredRes = await handleOpinCreateRequest(
      new Request('http://localhost/api/opin/create', {
        method: 'POST',
        headers: { authorization: 'Bearer jwt', 'content-type': 'application/json' },
        body: JSON.stringify({ postId: POST_UUID, content: 'Hola comunidad', clientMutationId: 'mut-12345678' }),
      }),
      VALID_ENV,
    );
    expect(expiredRes.status).toBe(409);

    vi.restoreAllMocks();
    mockWithInsertError('23505');
    const conflictRes = await handleOpinCreateRequest(
      new Request('http://localhost/api/opin/create', {
        method: 'POST',
        headers: { authorization: 'Bearer jwt', 'content-type': 'application/json' },
        body: JSON.stringify({ postId: POST_UUID, content: 'Otro texto', clientMutationId: 'mut-12345678' }),
      }),
      VALID_ENV,
    );
    expect(conflictRes.status).toBe(409);
  });

  it('adaptador opin-ports lee vía RLS, deriva postId determinista para reintentos y nunca escribe directo a /rest/v1/opin_posts', async () => {
    const restRpcSpy = vi.fn().mockImplementation(async (name: string) => {
      if (name === 'opin_list') {
        return {
          ok: true,
          data: [
            {
              id: POST_UUID,
              author_id: USER_A,
              content: 'Hola desde RPC',
              created_at: '2026-12-24T22:55:00Z',
              updated_at: '2026-12-24T22:55:00Z',
              author_avatar_presentation: {
                kind: 'blurred',
                photoVersion: 'pv-1',
                presentationHandle: 'opaque-handle-1',
              },
            },
          ],
        };
      }
      if (name === 'opin_create') {
        return {
          ok: true,
          data: [
            {
              id: deterministicPostId('retry-key-001'),
              author_id: USER_A,
              content: 'Texto seguro',
              created_at: '2026-12-24T22:56:00Z',
              author_display_name: 'Matías',
              author_avatar_presentation: { kind: 'none' },
            },
          ],
        };
      }
      return { ok: true, data: [] };
    });

    const restRequestSpy = vi.fn().mockImplementation(async (spec: { method: string; path: string }) => {
      if (spec.method === 'GET' && spec.path.startsWith('/rest/v1/profiles')) {
        return { ok: true, data: [{ id: USER_A, display_name: 'Matías' }] };
      }
      return { ok: true, data: [] };
    });

    const fakeRest = { request: restRequestSpy, rpc: restRpcSpy } as unknown as SupabaseRest;

    const ports = attachOpinPorts(createUnavailablePorts(), {
      rest: fakeRest,
      accessToken: () => 'bearer-token',
    });

    const listed = await ports.invoke('opin.list', { cursor: null, limit: 20, mode: 'live' }, { scopeRevision: 's1' });
    expect(listed.ok).toBe(true);
    if (listed.ok) {
      expect(listed.data.items).toHaveLength(1);
      expect(listed.data.items[0]?.authorDisplayName).toBe('Matías');
      expect(listed.data.items[0]?.authorAvatarPresentation.kind).toBe('blurred');
    }
    expect(restRpcSpy).toHaveBeenCalledWith('opin_list', { p_limit: 20, p_before: null }, 'bearer-token', undefined);
    expect(restRequestSpy.mock.calls.some((c) => String((c[0] as { path: string }).path).includes('opin_posts'))).toBe(false);

    // Privacidad: nunca expone profile-original
    const unsafeAvatar = mapSafeOpinAvatar(
      { author_avatar_presentation: { kind: 'original', photoVersion: 'pv-1', presentationHandle: 'h-1' } },
      'Matías',
    );
    expect(unsafeAvatar.kind).toBe('none');

    const id1 = deterministicPostId('retry-key-001');
    const id2 = deterministicPostId('retry-key-001');
    expect(id1).toBe(id2);

    const created = await ports.invoke('opin.create', { clientMutationId: 'retry-key-001', content: 'Texto seguro' }, { scopeRevision: 's1' });
    expect(created.ok).toBe(true);
    expect(restRpcSpy).toHaveBeenCalledWith(
      'opin_create',
      { p_content: 'Texto seguro', p_request_id: id1 },
      'bearer-token',
      undefined,
    );
    expect(restRequestSpy.mock.calls.some((c) => (c[0] as { method: string }).method === 'POST')).toBe(false);
  });
});

describe('GAP-020 · OpinMinimumFeed UI, fail-closed y cero Firebase', () => {
  it('renderiza estado vacío, publica texto, muestra feed y registra denuncia', async () => {
    const onPublish = vi.fn().mockResolvedValue(true);
    const onReport = vi.fn();

    const { rerender } = render(
      <OpinMinimumFeed posts={[]} canPublish simulationMode onPublish={onPublish} onReportPost={onReport} />,
    );

    expect(screen.getByText(/Todavía no hay publicaciones en OPIN/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Comparte una publicación en OPIN/i), { target: { value: 'Hola comunidad OPIN' } });
    fireEvent.click(screen.getByRole('button', { name: /Publicar/i }));
    await waitFor(() => expect(onPublish).toHaveBeenCalledWith('Hola comunidad OPIN'));

    const sim = new LocalOpinMinimumSimulator();
    sim.registerUser({ id: USER_A, displayName: 'Matías', eligible: true });
    const created = sim.createPost(USER_A, 'Hola comunidad OPIN');
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    rerender(
      <OpinMinimumFeed
        posts={[{ ...created.data, canOpenAuthorProfile: false }]}
        canPublish
        simulationMode
        onPublish={onPublish}
        onReportPost={onReport}
      />,
    );

    expect(screen.getByText('Hola comunidad OPIN')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Denunciar publicación de Matías/i }));
    expect(onReport).toHaveBeenCalledWith(created.data.id);
  });

  it('mantiene capabilities.json acotado a R8 certificado (resto fail-closed) y cero dependencias Firebase', () => {
    const cap = JSON.parse(readFileSync(join(ROOT, 'src/contracts/capabilities.json'), 'utf8')) as {
      features: Array<{ operation: string; available: boolean }>;
    };
    const certifiedR8 = new Set([
      'opin.list',
      'opin.create',
      'opin.update',
      'opin.remove',
      'opin.listComments',
      'opin.addComment',
      'opin.reply',
      'opin.removeComment',
      'opin.setReaction',
      'opin.sendInboxMessage',
    ]);
    const opinFeatures = cap.features.filter((f) => f.operation.startsWith('opin.'));
    expect(opinFeatures.length).toBeGreaterThan(0);
    for (const f of opinFeatures) {
      expect(f.available, `${f.operation} debe coincidir con certificación R8`).toBe(certifiedR8.has(f.operation));
    }

    for (const rel of [
      'src/server/opin/route.ts',
      'src/v2/opin-ports.ts',
      'src/v2/opin-minimum-simulation.ts',
      'src/components/v2/OpinMinimumFeed.tsx',
    ]) {
      const code = readFileSync(join(ROOT, rel), 'utf8');
      expect(code).not.toMatch(/from\s+['"]firebase/i);
    }
  });
});
