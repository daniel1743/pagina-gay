import { createUnavailableAlbumPorts, type AlbumAccess, type AlbumGrant, type AlbumPhoto, type AlbumPorts, type OwnerSharingAlbum } from '@/proposals/album';

/** Test/evidence only, never imported by production composition. */
export const photos: AlbumPhoto[] = ['primary', 'extra-a', 'extra-b', 'private'].map((id) => ({ id, isPrimary: id === 'primary', photoVersion: 'v1' }));
export const grant = (photoId: string, viewerProfileId = 'free-a'): AlbumGrant => ({ viewerProfileId, photoId, photoVersion: 'v1', revoked: false, blocked: false });
export function access(patch: Partial<AlbumAccess> = {}): AlbumAccess {
  return { viewerProfileId: 'free-a', viewerPlan: 'free', albumPassActive: false, accessRemoved: false, selectedAdditionalPhotoId: 'extra-b', photos, grants: [grant('primary'), grant('extra-a'), grant('extra-b')], ...patch };
}
export function owner(patch: Partial<OwnerSharingAlbum> = {}): OwnerSharingAlbum {
  return { ...access(), ownerPlan: 'premium', ownerPassBalance: 2, canManage: true, canUsePass: true, ...patch };
}
export function certifiedAlbumPorts(patch: Partial<AlbumPorts> = {}): AlbumPorts {
  return { ...createUnavailableAlbumPorts(), certification: () => ({ classification: 'CERTIFIED_AVAILABLE', available: true, evidence: 'isolated-test-evidence' }), ...patch };
}