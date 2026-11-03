import { renderSettled } from './render-settled';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from '@tanstack/react-router';
import { AppProvider, ports } from '@/v2/runtime';
import { GlobalNotificationPrompt, UnreadBadge } from '@/components/v2/notifications/NotificationOptIn';
import { ViewerAlbumPanel } from '@/components/v2/AlbumPanel';
import { canShareAdditional, visibleAlbum } from '@/proposals/album';
import { access, certifiedAlbumPorts } from './album-fixture';
import { Route as landingRoute } from '@/routes/index';

afterEach(async () => { await act(async () => {}); cleanup(); vi.unstubAllGlobals(); });
beforeEach(() => { sessionStorage.clear(); });

function stubNotification(permission: 'default' | 'granted' | 'denied') {
  const requestPermission = vi.fn(async () => permission);
  vi.stubGlobal('Notification', { permission, requestPermission });
  return requestPermission;
}

describe('Revisão 4 — prompt global de notificações', () => {
  it('notification_global_prompt_not_native_on_mount', async () => {
    const requestPermission = stubNotification('default');
    await renderSettled(<GlobalNotificationPrompt />);
    expect(screen.getByRole('dialog', { name: 'Activar notificaciones' })).toBeInTheDocument();
    expect(requestPermission).not.toHaveBeenCalled();
  });
  it('notification_native_permission_after_click_only', async () => {
    const requestPermission = stubNotification('default');
    await renderSettled(<GlobalNotificationPrompt />);
    fireEvent.click(screen.getByRole('button', { name: 'Activar notificaciones' }));
    await waitFor(() => expect(requestPermission).toHaveBeenCalledTimes(1));
  });
  it('notification_now_not_dismisses_for_session', async () => {
    stubNotification('default');
    const first = await renderSettled(<GlobalNotificationPrompt />);
    fireEvent.click(screen.getByRole('button', { name: 'Ahora no' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    first.unmount();
    await renderSettled(<GlobalNotificationPrompt />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('Revisão 4 — badge de não lidas', () => {
  it('unread_badge_hidden_when_unknown', async () => {
    const { container } = await renderSettled(<UnreadBadge unread={null} />);
    expect(container).toBeEmptyDOMElement();
  });
  it('unread_badge_hidden_when_zero', async () => {
    const { container } = await renderSettled(<UnreadBadge unread={0} />);
    expect(container).toBeEmptyDOMElement();
  });
  it('unread_badge_shows_real_count', async () => {
    await renderSettled(<UnreadBadge unread={3} />);
    expect(screen.getByLabelText('3 notificaciones sin leer')).toBeInTheDocument();
  });
});

describe('Revision 4 album regressions updated to per-viewer revision 5', () => {
  it('free max two uses the selected grant', () => expect(visibleAlbum(access())).toHaveLength(2));
  it('primary is required', () => expect(canShareAdditional(access({ grants: [] }), 'extra-b').reason).toBe('primary_required'));
  it('visitor surface never mounts spend action', async () => {
    await renderSettled(<AppProvider><ViewerAlbumPanel profileId="owner" adapter={certifiedAlbumPorts({ getViewerAlbum: async () => ({ ok: true, data: access() }) })} /></AppProvider>);
    await screen.findByRole('list', { name: 'Fotos compartidas contigo' });
    expect(screen.queryByRole('button', { name: /Usar.*Pase/ })).not.toBeInTheDocument();
  });
  it('premium receives authorized album', async () => {
    await renderSettled(<AppProvider><ViewerAlbumPanel profileId="owner" adapter={certifiedAlbumPorts({ getViewerAlbum: async () => ({ ok: true, data: access({ viewerPlan: 'premium' }) }) })} /></AppProvider>);
    await screen.findByRole('list', { name: 'Fotos compartidas contigo' });
    expect(visibleAlbum(access({ viewerPlan: 'premium' })).map(p => p.id)).toEqual(['primary', 'extra-a', 'extra-b']);
  });
});

describe('Revisão 4 — gate global de disponibilidade', () => {
  it('all_canonical_action_surfaces_fail_closed_when_uncertified', async () => {
    const operations = [
      // Sesión, reglas y onboarding están certificados por
      // `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1`: ya no son superficies
      // cerradas. Recuperación sigue sin callback autorizado.
      'auth.requestRecovery', 'auth.completeRecovery',
      'photo.requestReveal', 'photo.respondReveal', 'photo.cancelReveal',
      'photo.revokeReveal', 'photo.listRevealRequests',
      'opin.list', 'opin.get', 'opin.create', 'opin.update', 'opin.remove', 'opin.setState', 'opin.setLike',
      'opin.setReaction', 'opin.setFavorite', 'opin.listFavorites', 'opin.shareIntent', 'opin.addComment',
      'opin.reply', 'opin.removeComment', 'opin.listComments',
      'requests.send', 'requests.respond', 'requests.cancel', 'requests.list',
      'notifications.list', 'notifications.markRead',
      'safety.listBlocked', 'safety.listOwnReports',
      'presence.heartbeat', 'presence.join', 'presence.leave',
      'ahora.getSummary', 'app.getAvailability',
      'preferences.get', 'preferences.updatePrivacy', 'preferences.updateTheme',
      'privateChat.list', 'privateChat.open', 'privateChat.getMessages', 'privateChat.send',
      'privateChat.markDelivered', 'privateChat.markRead',
    ] as const;
    for (const op of operations) {
      const r = await ports.invoke(op as never, {} as never, { scopeRevision: 'test-scope' });
      expect(r.ok, `${op} deve falhar fechado`).toBe(false);
      if (!r.ok) expect(r.code, `${op} deve reportar BACKEND_NOT_READY`).toBe('BACKEND_NOT_READY');
    }
  });

  // `safety.block`, `safety.unblock` y `safety.report` quedaron
  // `CERTIFIED_AVAILABLE` en `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1`.
  // La certificación no sustituye la sesión: sin bearer el adaptador corta antes
  // de tocar la red.
  it('certified_safety_still_fail_closed_without_a_session', async () => {
    const cases: [string, unknown][] = [
      ['safety.block', { profileId: '22222222-2222-4222-8222-222222222222', clientMutationId: 'mut-1' }],
      ['safety.unblock', { profileId: '22222222-2222-4222-8222-222222222222', clientMutationId: 'mut-1' }],
      ['safety.report', { targetType: 'profile', targetId: '22222222-2222-4222-8222-222222222222', category: 'harassment', details: null, clientMutationId: 'mut-1' }],
    ];
    for (const [op, input] of cases) {
      const fetchImpl = vi.fn();
      vi.stubGlobal('fetch', fetchImpl);
      const r = await ports.invoke(op as never, input as never, { scopeRevision: 'test-scope' });
      expect(r.ok, `${op} devolveu dados sen sesión`).toBe(false);
      if (!r.ok) expect(r.code, `${op} deve pedir sesión`).toBe('AUTH_REQUIRED');
      expect(fetchImpl, `${op} llamou á rede sen sesión`).not.toHaveBeenCalled();
    }
  });

  // `rooms.list`, `rooms.listMessages` y `rooms.send` quedaron
  // `CERTIFIED_AVAILABLE` en `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1`.
  // La certificación no sustituye la sesión: sin bearer el adaptador corta antes
  // de tocar la red.
  it('certified_rooms_still_fail_closed_without_a_session', async () => {
    const cases: [string, unknown][] = [
      ['rooms.list', { cursor: null, limit: 20 }],
      ['rooms.listMessages', { roomId: 'principal', cursor: null, limit: 20 }],
      ['rooms.send', { roomId: 'principal', content: 'hola', clientId: '33333333-3333-4333-8333-333333333333', clientMutationId: 'mut-1' }],
    ];
    for (const [op, input] of cases) {
      const fetchImpl = vi.fn();
      vi.stubGlobal('fetch', fetchImpl);
      const r = await ports.invoke(op as never, input as never, { scopeRevision: 'test-scope' });
      expect(r.ok, `${op} devolveu dados sen sesión`).toBe(false);
      if (!r.ok) expect(r.code, `${op} deve pedir sesión`).toBe('AUTH_REQUIRED');
      expect(fetchImpl, `${op} llamou á rede sen sesión`).not.toHaveBeenCalled();
    }
  });

  // Los dos únicos bytes de foto certificados (`V2_P0_..._RUNTIME_QA_R1`). Pasan
  // el gate del manifiesto, pero sin bearer en el puente de sesión no salen a la
  // red: el adaptador corta antes con AUTH_REQUIRED. Lo que este test prohíbe es
  // que devuelvan datos sin sesión; cómo fallan es lo único que cambió.
  it('certified_photo_bytes_still_fail_closed_without_a_session', async () => {
    for (const op of ['photo.readBlurred', 'photo.readOriginal'] as const) {
      const fetchImpl = vi.fn();
      vi.stubGlobal('fetch', fetchImpl);
      const r = await ports.invoke(op, { presentationHandle: 'pv:00000000-0000-4000-8000-000000000000', photoVersion: '00000000-0000-4000-8000-000000000000', range: null } as never, { scopeRevision: 'test-scope' });
      expect(r.ok, `${op} devolveu bytes sen sesión`).toBe(false);
      if (!r.ok) expect(r.code, `${op} deve pedir sesión`).toBe('AUTH_REQUIRED');
      expect(fetchImpl, `${op} llamou á rede sen sesión`).not.toHaveBeenCalled();
    }
  });

  // El pipeline de subida quedó `CERTIFIED_AVAILABLE` en
  // `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1`, pero la certificación no
  // sustituye la sesión: sin bearer el adaptador corta antes de tocar la red.
  it('certified_photo_mutations_still_fail_closed_without_a_session', async () => {
    const cases: [string, unknown][] = [
      ['photo.getRules', undefined],
      ['photo.beginUpload', { byteSize: 1, mimeType: 'image/jpeg' }],
      ['photo.upload', { operationId: '00000000-0000-4000-8000-000000000000', bytes: new Blob([new Uint8Array([1])], { type: 'image/jpeg' }) }],
      ['photo.getOperation', { operationId: '00000000-0000-4000-8000-000000000000' }],
      ['photo.activate', { operationId: '00000000-0000-4000-8000-000000000000', expectedPhotoVersion: null }],
      ['photo.cancel', { operationId: '00000000-0000-4000-8000-000000000000' }],
    ];
    for (const [op, input] of cases) {
      const fetchImpl = vi.fn();
      vi.stubGlobal('fetch', fetchImpl);
      const r = await ports.invoke(op as never, input as never, { scopeRevision: 'test-scope' });
      expect(r.ok, `${op} devolveu dados sen sesión`).toBe(false);
      if (!r.ok) expect(r.code, `${op} deve pedir sesión`).toBe('AUTH_REQUIRED');
      expect(fetchImpl, `${op} llamou á rede sen sesión`).not.toHaveBeenCalled();
    }
  });
});

describe('Revisão 4 — landing conversacional', () => {
  it('assistant_visible_in_primary_landing_composition', async () => {
    const Landing = landingRoute.options.component;
    expect(Landing).toBeDefined();
    const rootRoute = createRootRoute({ component: Outlet });
    const index = createRoute({ getParentRoute: () => rootRoute, path: '/', component: Landing });
    const router = createRouter({ routeTree: rootRoute.addChildren([index]), history: createMemoryHistory({ initialEntries: ['/'] }) });
    await renderSettled(<AppProvider><RouterProvider router={router} /></AppProvider>);
    const label = await screen.findByText('Pregúntale a Chactivo');
    const main = label.closest('main');
    expect(main, 'o asistente deve estar dentro do conteúdo principal do herói').not.toBeNull();
    expect(main?.querySelector('#assistant-question'), 'o input deve estar no herói').not.toBeNull();
    expect(document.querySelector('section[aria-label="Asistente de Chactivo"]'), 'não pode existir uma segunda seção de asistente').toBeNull();
    expect(screen.getByRole('link', { name: 'Crear cuenta es gratis' })).toBeInTheDocument();
  });
});
