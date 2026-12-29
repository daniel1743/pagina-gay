import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import type { InboxItem, Page, Resource, Result } from '@/contracts/models';

const OFFICIAL_SEED: InboxItem[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    source: 'system',
    kind: 'official',
    title: 'Bienvenido a Chactivo',
    preview: 'Tu espacio para conversar con respeto y a tu ritmo.',
    body: 'Te damos la bienvenida a Chactivo. Puedes explorar Ahora, revisar las Esencias recientes o entrar a la Sala Principal.',
    ctaLabel: 'Ir a Sala Principal',
    ctaPath: '/chat/salas/principal',
    createdAt: '2026-12-29T10:00:00Z',
    isRead: false,
    actor: null,
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    source: 'system',
    kind: 'official',
    title: 'Normas de la comunidad',
    preview: 'Reglas claras para mantener un espacio seguro y respetuoso.',
    body: 'En Chactivo cuidamos el trato respetuoso y el consentimiento. Revisa nuestras normas antes de participar.',
    ctaLabel: 'Leer normas de la comunidad',
    ctaPath: '/legal/normas',
    createdAt: '2026-12-29T09:59:00Z',
    isRead: false,
    actor: null,
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    source: 'system',
    kind: 'official',
    title: 'Privacidad y consejos de uso',
    preview: 'Tus fotografías originales se mantienen privadas y tú decides cuándo compartir.',
    body: 'Tu fotografía de perfil se muestra difuminada en espacios públicos y el original nunca se expone de forma abierta.',
    ctaLabel: null,
    ctaPath: null,
    createdAt: '2026-12-29T09:58:00Z',
    isRead: false,
    actor: null,
  },
];

let serverItems: InboxItem[] = [];
let forceRerenderListeners: Array<() => void> = [];
const markReadSpy = vi.fn<(input: { id: string }) => Promise<Result<{ id: string }>>>();

vi.mock('@/v2/capability', () => ({
  useCapability: (op: string) => ({
    operation: op,
    allowed: op === 'systemMessages.list' || op === 'systemMessages.markRead',
    reasonCode: null,
  }),
}));

vi.mock('@/v2/runtime', async () => {
  const React = await import('react');
  return {
    useOp: (): Resource<Page<InboxItem>> & { retry: () => void } => {
      const [, setTick] = React.useState(0);
      const retry = React.useCallback(() => {
        setTick((t) => t + 1);
        forceRerenderListeners.forEach((fn) => fn());
      }, []);
      return {
        status: 'populated',
        data: { items: serverItems.map((item) => ({ ...item })), nextCursor: null },
        error: null,
        scopeRevision: 'scope-0',
        retry,
      };
    },
    useMutation: () => ({
      pending: false,
      error: null,
      run: async (input: { id: string }) => markReadSpy(input),
      reset: () => {},
    }),
  };
});

import { UnreadMessagesCard } from '@/components/v2/UnreadMessagesCard';

afterEach(async () => {
  await act(async () => {});
  cleanup();
  forceRerenderListeners = [];
  markReadSpy.mockReset();
});

describe('UnreadMessagesCard (Inbox MVP)', () => {
  it('opens an official message, decreases unread count, exposes /legal/normas CTA, and persists after remount (F5)', async () => {
    serverItems = OFFICIAL_SEED.map((item) => ({ ...item }));
    markReadSpy.mockImplementation(async ({ id }) => {
      serverItems = serverItems.map((item) => (item.id === id ? { ...item, isRead: true } : item));
      return { ok: true, data: { id } };
    });

    const firstMount = await renderSettled(<UnreadMessagesCard />);

    expect(screen.getByText('3 mensajes no leídos')).toBeInTheDocument();
    expect(screen.getByText('Bienvenido a Chactivo')).toBeInTheDocument();
    expect(screen.getByText('Normas de la comunidad')).toBeInTheDocument();
    expect(screen.getByText('Privacidad y consejos de uso')).toBeInTheDocument();

    // Open "Normas de la comunidad"
    fireEvent.click(screen.getByRole('button', { name: /Normas de la comunidad/i }));

    await waitFor(() => {
      expect(markReadSpy).toHaveBeenCalledWith({ id: '00000000-0000-4000-8000-000000000002' });
    });

    // Counter decreases from 3 to 2
    expect(await screen.findByText('2 mensajes no leídos')).toBeInTheDocument();

    // Modal displays full body and CTA pointing to /legal/normas
    const ctaLink = screen.getByRole('link', { name: /Leer normas de la comunidad/i });
    expect(ctaLink).toHaveAttribute('href', '/legal/normas');

    // Simulate F5 reload by unmounting and remounting from server-backed state
    firstMount.unmount();
    await renderSettled(<UnreadMessagesCard />);

    expect(screen.getByText('2 mensajes no leídos')).toBeInTheDocument();
    expect(screen.getAllByLabelText('No leído')).toHaveLength(2);
  });
});
