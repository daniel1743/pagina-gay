import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { AppProvider, ports } from '@/v2/runtime';
import { failure } from '@/contracts/runtime';
import type { PersonVM, ProductRules, ProfileVM, RoomVM } from '@/contracts/models';
import type { Ports } from '@/contracts/ports';
import { essencesPorts, type EssenceDTO } from '@/proposals/essences';
import { Route } from '@/routes/_app/ahora';

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => options,
  Link: ({ children, to, params, className }: { children: React.ReactNode; to: string; params?: Record<string, string>; className?: string }) => {
    const href = params ? Object.entries(params).reduce((acc, [k, v]) => acc.replace(`$${k}`, v), to) : to;
    return <a href={href} className={className}>{children}</a>;
  },
}));

afterEach(async () => {
  await act(async () => {});
  cleanup();
  vi.restoreAllMocks();
});

const AhoraPage = (Route as unknown as { component: React.ComponentType }).component;

const RULES: ProductRules = {
  revision: 'test-rules',
  opinBody: { min: 1, max: 500 },
  commentBody: { min: 1, max: 300 },
  requestMessageMax: 300,
  pageLimitMax: 10,
  reactions: ['like'],
  reportCategories: ['spam'],
  rates: {},
};

const ELIGIBLE = { status: 'eligible', ownProfileId: 'me', scopeRevision: 'server-1', onboarding: null };

const PEOPLE: PersonVM[] = [
  { id: 'p1', displayName: 'Mateo', city: 'Providencia', photo: { kind: 'none' }, presence: 'online', canOpenProfile: true, isNew: true } as unknown as PersonVM,
];

const ROOMS: RoomVM[] = [
  { id: 'principal', title: 'Principal', description: 'Sala abierta de la comunidad Chactivo.' } as unknown as RoomVM,
];

const INITIAL_ESSENCES: EssenceDTO[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    type: 'essence',
    author: { id: '22222222-2222-4222-8222-222222222222', displayName: 'Diego', canOpenProfile: true },
    content: 'Buscando buena conversa en Santiago hoy.',
    createdAt: '2026-12-28T15:00:00.000Z',
    likeCount: 0,
    replyCount: 0,
    repostCount: 0,
    myLike: false,
    myRepost: false,
    mySave: false,
    repostOf: null,
    canReply: false,
    canLike: false,
    canRepost: false,
    canSave: false,
    canShare: false,
    canReport: true,
    canRemove: false,
  },
];

describe('CHACTIVO_AHORA_ESENCIAS_INTEGRATION', () => {
  it('replaces Proximamente in /ahora with live Esencias list, textual create, and report while keeping advanced actions closed', async () => {
    const items = [...INITIAL_ESSENCES];
    const listSpy = vi.spyOn(essencesPorts, 'listEssences').mockImplementation(async () => ({
      ok: true,
      data: { items: [...items], nextCursor: null },
    }));
    const createSpy = vi.spyOn(essencesPorts, 'createEssence').mockImplementation(async ({ content }) => {
      const created: EssenceDTO = {
        ...INITIAL_ESSENCES[0]!,
        id: '33333333-3333-4333-8333-333333333333',
        author: { id: 'me', displayName: 'Tú', canOpenProfile: false },
        content,
        canReport: false,
      };
      items.unshift(created);
      return { ok: true, data: created };
    });
    const reportSpy = vi.spyOn(essencesPorts, 'reportEssence').mockResolvedValue({ ok: true, data: { id: 'rep-1', status: 'open' } });

    vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
      if (op === 'app.getRules') return { ok: true, data: RULES };
      if (op === 'auth.getState') return { ok: true, data: ELIGIBLE };
      if (op === 'profile.getOwn') return { ok: true, data: { id: 'me', displayName: 'Daniel', photo: { kind: 'none' } } as unknown as ProfileVM };
      if (op === 'people.list') return { ok: true, data: { items: PEOPLE, nextCursor: null } };
      if (op === 'rooms.list') return { ok: true, data: { items: ROOMS, nextCursor: null } };
      if (op === 'systemMessages.list') return { ok: true, data: { items: [], nextCursor: null } };
      return failure('BACKEND_NOT_READY');
    }) as Ports['invoke']);

    await renderSettled(<AppProvider><AhoraPage /></AppProvider>);

    expect(await screen.findByRole('heading', { name: 'Hola, Daniel' })).toBeInTheDocument();
    expect(screen.queryByText('Próximamente')).not.toBeInTheDocument();
    expect(screen.queryByText('Aún no disponible')).not.toBeInTheDocument();
    expect(screen.queryByText('Esto todavía no está listo.')).not.toBeInTheDocument();

    // Live Esencias list + Personas; la única sala no se duplica en Ahora.
    expect(await screen.findByText('Buscando buena conversa en Santiago hoy.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Salas de chat' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Mateo').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Nuevo')).toBeInTheDocument();
    expect(screen.queryByText('En línea')).not.toBeInTheDocument();

    // Report button is available; likes/reposts/saves/replies remain closed
    expect(screen.getByRole('button', { name: /Reportar/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Me gusta|Like/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Repost/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Guardar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Responder/i })).not.toBeInTheDocument();

    // Publish textual Essence from /ahora and confirm feed refresh
    fireEvent.click(screen.getByRole('button', { name: /Crear Esencia/i }));
    const textarea = await screen.findByPlaceholderText('¿Qué estás pensando?');
    fireEvent.change(textarea, { target: { value: 'Hola comunidad desde Ahora' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));

    await waitFor(() => expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({
      type: 'essence',
      content: 'Hola comunidad desde Ahora',
    })));
    expect(await screen.findByText('Hola comunidad desde Ahora')).toBeInTheDocument();
    expect(listSpy.mock.calls.length).toBeGreaterThanOrEqual(2);

    // Report flow remains functional
    fireEvent.click(screen.getByRole('button', { name: /Reportar/i }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Describe el motivo'), { target: { value: 'Contenido inapropiado' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Enviar reporte' }));
    await waitFor(() => expect(reportSpy).toHaveBeenCalledWith(expect.objectContaining({
      essenceId: INITIAL_ESSENCES[0]!.id,
      details: 'Contenido inapropiado',
    })));
  });
});
