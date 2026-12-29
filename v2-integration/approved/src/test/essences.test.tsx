import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { AppProvider, ports } from '@/v2/runtime';
import { EssenceCard, EssenceComposer, EssenceFeed } from '@/components/v2/Essences';
import { createUnavailableEssencesPorts, type EssenceDTO, type EssencesPorts } from '@/proposals/essences';
import { failure } from '@/contracts/runtime';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, params, 'aria-label': ariaLabel, className }: { children: React.ReactNode; to?: string; params?: Record<string, string>; 'aria-label'?: string; className?: string }) => {
    const href = to && params ? Object.entries(params).reduce((acc, [k, v]) => acc.replace(`$${k}`, v), to) : (to ?? '#');
    return <a href={href} aria-label={ariaLabel} className={className}>{children}</a>;
  },
  useNavigate: () => vi.fn(),
}));
afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); });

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
  it('renders the server-authorized Nuevo badge without opening advanced actions', async () => {
    await renderSettled(<AppProvider><EssenceCard essence={{ ...base, author: { ...base.author, isNew72h: true } }} /></AppProvider>);
    expect(screen.getByText('Nuevo')).toBeInTheDocument();
  });
  it('renders the permitted temporary avatar in the EssenceCard', async () => {
    await renderSettled(<AppProvider><EssenceCard essence={{ ...base, author: { ...base.author, temporaryAvatarVariant: 7 } }} /></AppProvider>);
    expect(screen.getByRole('img', { name: 'Avatar temporal temp-07' })).toBeInTheDocument();
    expect(screen.queryByText('https://private.invalid/photo')).not.toBeInTheDocument();
  });
  it('falls back to author initials when the safe blur cannot be read', async () => {
    vi.spyOn(ports, 'invoke').mockResolvedValue(failure('FORBIDDEN') as never);
    await renderSettled(<AppProvider><EssenceCard essence={{ ...base, author: {
      ...base.author,
      photo: {
        kind: 'blurred', alt: 'Foto de Autora Test', photoVersion: '44444444-4444-4444-8444-444444444444',
        presentationHandle: 'pv:44444444-4444-4444-8444-444444444444', canRequestReveal: false,
        revealState: 'none', canOpenOriginal: false,
      },
    } }} /></AppProvider>);
    expect(await screen.findByText('AT')).toBeInTheDocument();
  });
  it('advanced_actions_remain_closed_in_the_mvp', async () => {
    await renderSettled(<AppProvider><EssenceCard essence={base} /></AppProvider>);
    expect(screen.queryByRole('button', { name: '3' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /guardar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /compartir/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/respuestas/)).not.toBeInTheDocument();
  });
  it('links the author avatar to the public profile only when canOpenProfile is true', async () => {
    await renderSettled(
      <AppProvider>
        <EssenceCard essence={{ ...base, author: { ...base.author, id: 'u-open', displayName: 'Mateo', canOpenProfile: true } }} />
        <EssenceCard essence={{ ...base, id: 'e-closed', author: { ...base.author, id: 'u-closed', displayName: 'Privado', canOpenProfile: false } }} />
      </AppProvider>,
    );
    const openAvatarLink = screen.getByRole('link', { name: 'Ver perfil de Mateo' });
    expect(openAvatarLink).toHaveAttribute('href', '/u/u-open');
    expect(screen.queryByRole('link', { name: 'Ver perfil de Privado' })).toBeNull();
  });

  it('keeps the card compact, reportable, and without a closed detail link', async () => {
    await renderSettled(<AppProvider><EssenceCard essence={base} /></AppProvider>);
    const card = screen.getByText('Texto de prueba de la esencia').closest('section');
    expect(card).toHaveClass('p-2.5', 'sm:p-3', 'min-h-[104px]', 'h-full', 'flex-col');
    expect(card?.querySelector('time')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reportar/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Texto de prueba de la esencia' })).not.toBeInTheDocument();
  });
  it('opens the existing report flow from the compact card', async () => {
    await renderSettled(<AppProvider><EssenceCard essence={base} /></AppProvider>);
    fireEvent.click(screen.getByRole('button', { name: /reportar/i }));
    expect(await screen.findByRole('dialog', { name: 'Reportar Esencia' })).toBeInTheDocument();
  });
  it('short_text_composer_is_bounded', async () => {
    await renderSettled(<AppProvider><EssenceComposer adapter={harnessPorts()} /></AppProvider>);
    expect(screen.getByLabelText('Comparte una Esencia')).toHaveAttribute('maxlength', '280');
    expect(screen.getByText('Máximo 280 caracteres')).toBeInTheDocument();
  });
  it('production_has_no_fixture_feed_and_fails_closed_without_session', async () => {
    await renderSettled(<AppProvider><EssenceFeed limit={10} /></AppProvider>);
    expect(await screen.findByText('Necesitas una cuenta para entrar.')).toBeInTheDocument();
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
