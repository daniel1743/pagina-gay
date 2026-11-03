import { failure } from '@/contracts/runtime';
import { attachLocalVisualQaAlbum } from '@/qa/overlay';
import type { ProposalResult } from '@/v2/proposal';

/** Proposed per-relationship DTOs only. Codex owns future server authority. */
export type ViewerPlan = 'free' | 'premium';
export type AlbumPhoto = { id: string; photoVersion: string; isPrimary: boolean };
export type AlbumGrant = { viewerProfileId: string; photoId: string; photoVersion: string; revoked: boolean; blocked: boolean };
export const FREE_VIEWER_MAX_PHOTOS = 2;
export function grantValid(grant: AlbumGrant, photo: AlbumPhoto, viewerProfileId: string): boolean {
  return grant.viewerProfileId === viewerProfileId && !grant.revoked && !grant.blocked && grant.photoId === photo.id && grant.photoVersion === photo.photoVersion;
}
export type AlbumAccess = {
  viewerProfileId: string; viewerPlan: ViewerPlan; albumPassActive: boolean;
  accessRemoved: boolean; selectedAdditionalPhotoId: string | null;
  photos: AlbumPhoto[]; grants: AlbumGrant[];
};
export function visibleAlbum(args: AlbumAccess): AlbumPhoto[] {
  if (args.accessRemoved) return [];
  const authorized = args.photos.filter((p) => args.grants.some((g) => grantValid(g, p, args.viewerProfileId)));
  const primary = authorized.find((p) => p.isPrimary);
  if (!primary) return [];
  if (args.viewerPlan === 'premium' || args.albumPassActive) return authorized;
  const selected = authorized.find((p) => !p.isPrimary && p.id === args.selectedAdditionalPhotoId);
  return selected ? [primary, selected] : [primary];
}
export function canShareAdditional(access: AlbumAccess, photoId: string): { allowed: boolean; reason: 'ok' | 'not_found' | 'is_primary' | 'primary_required' } {
  const photo = access.photos.find((p) => p.id === photoId);
  if (!photo) return { allowed: false, reason: 'not_found' };
  if (photo.isPrimary) return { allowed: false, reason: 'is_primary' };
  const primary = access.photos.find((p) => p.isPrimary);
  if (!primary || !access.grants.some((g) => grantValid(g, primary, access.viewerProfileId))) return { allowed: false, reason: 'primary_required' };
  return { allowed: true, reason: 'ok' };
}
export function canUseAlbumPass(args: { actorIsOwner: boolean; ownerPlan: ViewerPlan; viewerPlan: ViewerPlan; passBalance: number | null; passAlreadyActive: boolean }): { allowed: boolean; reason: 'ok' | 'not_owner' | 'owner_not_premium' | 'viewer_is_premium' | 'insufficient_passes' | 'already_active' } {
  if (!args.actorIsOwner) return { allowed: false, reason: 'not_owner' };
  if (args.ownerPlan !== 'premium') return { allowed: false, reason: 'owner_not_premium' };
  if (args.viewerPlan === 'premium') return { allowed: false, reason: 'viewer_is_premium' };
  if (args.passAlreadyActive) return { allowed: false, reason: 'already_active' };
  if (args.passBalance == null || args.passBalance < 1) return { allowed: false, reason: 'insufficient_passes' };
  return { allowed: true, reason: 'ok' };
}
export type OwnerSharingAlbum = AlbumAccess & { ownerPlan: ViewerPlan; ownerPassBalance: number | null; canManage: boolean; canUsePass: boolean };
export type AlbumAction = 'grantPhoto' | 'revokePhoto' | 'revokeAll' | 'useAlbumPass' | 'revokeAlbumAccess';
export type AlbumCertification = { classification: 'CERTIFIED_AVAILABLE' | 'NOT_IMPLEMENTED_YET'; available: boolean; evidence: string | null };
export interface AlbumPorts {
  certification(action: AlbumAction): AlbumCertification;
  getOwnAlbum(): Promise<ProposalResult<{ photos: AlbumPhoto[] }>>;
  getSharingAlbum(input: { viewerProfileId: string }): Promise<ProposalResult<OwnerSharingAlbum>>;
  getViewerAlbum(input: { profileId: string }): Promise<ProposalResult<AlbumAccess>>;
  grantPhoto(input: { clientMutationId: string; viewerProfileId: string; photoId: string; photoVersion: string; selectAsFreeAdditional: boolean }): Promise<ProposalResult<{ confirmed: true }>>;
  revokePhoto(input: { clientMutationId: string; viewerProfileId: string; photoId: string; photoVersion: string }): Promise<ProposalResult<{ confirmed: true }>>;
  revokeAll(input: { clientMutationId: string; viewerProfileId: string }): Promise<ProposalResult<{ confirmed: true }>>;
  useAlbumPass(input: { clientMutationId: string; viewerProfileId: string }): Promise<ProposalResult<{ confirmed: true }>>;
  revokeAlbumAccess(input: { clientMutationId: string; viewerProfileId: string }): Promise<ProposalResult<{ confirmed: true }>>;
}
const unavailable = <T,>(): Promise<ProposalResult<T>> => Promise.resolve(failure('BACKEND_NOT_READY'));
export function createUnavailableAlbumPorts(): AlbumPorts {
  return {
    certification: () => ({ classification: 'NOT_IMPLEMENTED_YET', available: false, evidence: null }),
    getOwnAlbum: () => unavailable(), getSharingAlbum: () => unavailable(), getViewerAlbum: () => unavailable(),
    grantPhoto: () => unavailable(), revokePhoto: () => unavailable(), revokeAll: () => unavailable(),
    useAlbumPass: () => unavailable(), revokeAlbumAccess: () => unavailable(),
  };
}
/** Dev-only seam for `LOCAL VISUAL QA`: reads may be answered locally; actions never are. */
export const albumPorts = attachLocalVisualQaAlbum(createUnavailableAlbumPorts());
