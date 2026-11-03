/** MODO REVISIÓN — álbum visual según ?plan=free|premium&album=default|pass. */
// @ts-expect-error -- URL con query servida por Vite.
export * from '/src/proposals/album.ts?real';
const q = new URLSearchParams(window.location.search);
const plan = q.get('plan') === 'premium' ? 'premium' : 'free';
const pass = q.get('album') === 'pass';
const photos = ['primary', 'extra-a', 'extra-b', 'private'].map((id) => ({ id, isPrimary: id === 'primary', photoVersion: 'v1' }));
const grant = (photoId: string, viewerProfileId: string) => ({ viewerProfileId, photoId, photoVersion: 'v1', revoked: false, blocked: false });
const ok = <T,>(data: T) => Promise.resolve({ ok: true as const, data });
const access = (viewerProfileId: string) => ({ viewerProfileId, viewerPlan: plan, albumPassActive: pass, accessRemoved: false, selectedAdditionalPhotoId: 'extra-a', photos, grants: [grant('primary', viewerProfileId), grant('extra-a', viewerProfileId), grant('extra-b', viewerProfileId)] });
export const albumPorts = {
  certification: () => ({ classification: 'CERTIFIED_AVAILABLE', available: true, evidence: 'review-fixture-visual-only' }),
  getOwnAlbum: () => ok({ photos }),
  getSharingAlbum: ({ viewerProfileId }: { viewerProfileId: string }) => ok({ ...access(viewerProfileId), viewerPlan: 'free', ownerPlan: plan, ownerPassBalance: plan === 'premium' ? 3 : 0, canManage: true, canUsePass: plan === 'premium' && !pass }),
  getViewerAlbum: ({ profileId }: { profileId: string }) => ok(access(profileId)),
  grantPhoto: () => ok({ confirmed: true }), revokePhoto: () => ok({ confirmed: true }), revokeAll: () => ok({ confirmed: true }),
  useAlbumPass: () => ok({ confirmed: true }), revokeAlbumAccess: () => ok({ confirmed: true }),
};
