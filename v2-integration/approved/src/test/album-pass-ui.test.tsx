import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { AppProvider } from '@/v2/runtime';
import { AlbumPassAction, OwnerSharingPanel, ViewerAlbumPanel } from '@/components/v2/AlbumPanel';
import { createUnavailableAlbumPorts } from '@/proposals/album';
import { access, certifiedAlbumPorts, owner } from './album-fixture';
import { failure } from '@/contracts/runtime';
afterEach(async () => { await act(async () => {}); cleanup(); });

describe('Owner-only pass UI', () => {
  it('requires explicit confirmation and identifies beneficiary', async () => {
    const useAlbumPass = vi.fn(async (_i: { clientMutationId: string; viewerProfileId: string }) => ({ ok: true as const, data: { confirmed: true as const } }));
    await renderSettled(<AppProvider><AlbumPassAction album={owner()} adapter={certifiedAlbumPorts({ useAlbumPass })} /></AppProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Usar 1 Pase de Álbum' }));
    expect(useAlbumPass).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar uso de 1 Pase' }));
    await waitFor(() => expect(useAlbumPass).toHaveBeenCalledTimes(1));
    expect(useAlbumPass.mock.calls[0]?.[0]).toEqual({ viewerProfileId: 'free-a', clientMutationId: expect.any(String) });
  });
  it('unknown owner balance is disabled', async () => {
    await renderSettled(<AppProvider><AlbumPassAction album={owner({ ownerPassBalance: null })} /></AppProvider>);
    expect(screen.getByRole('button', { name: 'Usar 1 Pase de Álbum' })).toBeDisabled();
  });
  it('uncertified proposal never appears operable even with DTO permissions', async () => {
    await renderSettled(<AppProvider><AlbumPassAction album={owner()} adapter={createUnavailableAlbumPorts()} /></AppProvider>);
    expect(screen.getByRole('button', { name: 'Usar 1 Pase de Álbum' })).toBeDisabled();
  });
  it('failure keeps payload identity on retry and never grants locally', async () => {
    const useAlbumPass = vi.fn(async () => failure('SERVICE_ERROR', true));
    await renderSettled(<AppProvider><AlbumPassAction album={owner()} adapter={certifiedAlbumPorts({ useAlbumPass })} /></AppProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Usar 1 Pase de Álbum' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar uso de 1 Pase' }));
    await waitFor(() => expect(useAlbumPass).toHaveBeenCalledTimes(1));
    await act(async () => {});
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar uso de 1 Pase' }));
    await waitFor(() => expect(useAlbumPass).toHaveBeenCalledTimes(2));
    expect(useAlbumPass.mock.calls[0]).toEqual(useAlbumPass.mock.calls[1]);
    expect(screen.queryByText(/Pase activo para/)).not.toBeInTheDocument();
  });
  it('viewer cannot spend owner pass or modify grants', async () => {
    await renderSettled(<AppProvider><ViewerAlbumPanel profileId="owner" adapter={certifiedAlbumPorts({ getViewerAlbum: async () => ({ ok: true, data: access() }) })} /></AppProvider>);
    await screen.findByRole('list', { name: 'Fotos compartidas contigo' });
    expect(screen.queryByRole('button', { name: /Pase|Compartir|Revocar/ })).not.toBeInTheDocument();
  });
  it('sharing_grant_contains_target_viewer', async () => {
    const grantPhoto = vi.fn(async (_i: unknown) => ({ ok: true as const, data: { confirmed: true as const } }));
    await renderSettled(<AppProvider><OwnerSharingPanel viewerProfileId="free-a" adapter={certifiedAlbumPorts({ getSharingAlbum: async () => ({ ok: true, data: owner({ grants: [], selectedAdditionalPhotoId: null }) }), grantPhoto })} /></AppProvider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Compartir' }));
    await waitFor(() => expect(grantPhoto).toHaveBeenCalledTimes(1));
    expect(grantPhoto.mock.calls[0]?.[0]).toEqual(expect.objectContaining({ viewerProfileId: 'free-a', photoId: 'primary', photoVersion: 'v1', selectAsFreeAdditional: false }));
  });
});
