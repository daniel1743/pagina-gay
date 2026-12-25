import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { AppProvider } from '@/v2/runtime';
import { EssenceCard, EssenceComposer, EssenceFeed } from '@/components/v2/Essences';
import { createUnavailableEssencesPorts, type EssenceDTO, type EssencesPorts } from '@/proposals/essences';
import { failure } from '@/contracts/runtime';

vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>, useNavigate: () => vi.fn() }));
afterEach(async () => { await act(async () => {}); cleanup(); });

const base: EssenceDTO = {
  id: 'e1', type: 'essence', content: 'Texto de prueba de la esencia', createdAt: '2026-10-20T12:00:00Z',
  author: { id: 'u1', displayName: 'Autora Test', canOpenProfile: true },
  likeCount: 3, replyCount: 2, repostCount: 1, myLike: false, myRepost: false, mySave: false,
  canReply: true, canLike: true, canRepost: true, canSave: true, canShare: true, canReport: true, canRemove: false,
  repostOf: null,
};

function harnessPorts(overrides: Partial<EssencesPorts> = {}): EssencesPorts {
  return { ...createUnavailableEssencesPorts(), ...overrides };
}

describe('Esencias presentation (isolated harness adapter)', () => {
  it('essence_normal_renders', async () => {
    await renderSettled(<AppProvider><EssenceCard essence={base} /></AppProvider>);
    expect(screen.getByText('Texto de prueba de la esencia')).toBeInTheDocument();
    expect(screen.getByText('Autora Test')).toBeInTheDocument();
  });
  it('essence_topic_renders', async () => {
    await renderSettled(<AppProvider><EssenceCard essence={{ ...base, type: 'topic' }} /></AppProvider>);
    expect(screen.getByText('Tema Esencia')).toBeInTheDocument();
  });
  it('reply_action_is_gated by entity capability', async () => {
    await renderSettled(<AppProvider><EssenceCard essence={{ ...base, canReply: false }} /></AppProvider>);
    expect(screen.queryByText(/respuestas/)).not.toBeInTheDocument();
  });
  it('like_action_is_gated by entity capability', async () => {
    await renderSettled(<AppProvider><EssenceCard essence={{ ...base, canLike: false }} /></AppProvider>);
    expect(screen.queryByRole('button', { name: '3' })).not.toBeInTheDocument();
  });
  it('repost_preserves_original_reference', async () => {
    const repost: EssenceDTO = { ...base, id: 'e2', author: { id: 'u2', displayName: 'Reposteador', canOpenProfile: false }, repostOf: { essenceId: 'e1', authorName: 'Autora Test', preview: 'Texto de prueba' } };
    await renderSettled(<AppProvider><EssenceCard essence={repost} /></AppProvider>);
    expect(screen.getByText(/Republicado de/)).toBeInTheDocument();
    expect(screen.getByText('Autora Test')).toBeInTheDocument();
  });
  it('save_is_private_presentation', async () => {
    await renderSettled(<AppProvider><EssenceCard essence={base} /></AppProvider>);
    expect(screen.getByRole('button', { name: /Guardar \(sólo visible para ti\)/ })).toBeInTheDocument();
  });
  it('production_has_no_fixture_feed', async () => {
    await renderSettled(<AppProvider><EssenceFeed limit={10} /></AppProvider>);
    expect(await screen.findByText('Esto todavía no está listo.')).toBeInTheDocument();
    expect(screen.queryByText('Texto de prueba de la esencia')).not.toBeInTheDocument();
  });
  it('composer preserves the draft on failure and reports honestly', async () => {
    const createEssence = vi.fn(async () => failure('BACKEND_NOT_READY'));
    await renderSettled(<AppProvider><EssenceComposer adapter={harnessPorts({ createEssence })} /></AppProvider>);
    fireEvent.change(screen.getByLabelText('Comparte una Esencia'), { target: { value: 'Borrador que no se pierde' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    await waitFor(() => expect(createEssence).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('No se pudo publicar')).toBeInTheDocument();
    expect(screen.getByLabelText('Comparte una Esencia')).toHaveValue('Borrador que no se pierde');
  });
  it('stable clientMutationId across retries of the same payload', async () => {
    const createEssence = vi.fn(async (_input: { clientMutationId: string; type: 'essence' | 'topic'; content: string }) => failure('SERVICE_ERROR', true));
    await renderSettled(<AppProvider><EssenceComposer adapter={harnessPorts({ createEssence })} /></AppProvider>);
    fireEvent.change(screen.getByLabelText('Comparte una Esencia'), { target: { value: 'Mismo texto' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    await waitFor(() => expect(createEssence).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));
    await waitFor(() => expect(createEssence).toHaveBeenCalledTimes(2));
    expect(createEssence.mock.calls[0]?.[0].clientMutationId).toBe(createEssence.mock.calls[1]?.[0].clientMutationId);
  });
});
