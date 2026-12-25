import { describe, expect, it } from 'vitest';
import { canUseAlbumPass, canShareAdditional, grantValid, visibleAlbum } from '@/proposals/album';
import { access, grant, owner, photos } from './album-fixture';

describe('Per-viewer album authorization', () => {
  it('free_viewer_without_pass_sees_primary_plus_owner_selected_one', () => {
    expect(visibleAlbum(access()).map(p => p.id)).toEqual(['primary', 'extra-b']);
  });
  it('two_free_viewers_can_receive_different_additional_photos', () => {
    const grants = [grant('primary'), grant('extra-b'), grant('primary', 'free-b'), grant('extra-a', 'free-b')];
    expect(visibleAlbum(access({ grants })).map(p => p.id)).toEqual(['primary', 'extra-b']);
    expect(visibleAlbum(access({ grants, viewerProfileId: 'free-b', selectedAdditionalPhotoId: 'extra-a' })).map(p => p.id)).toEqual(['primary', 'extra-a']);
  });
  it('premium_viewer_sees_all_explicitly_authorized_photos', () => {
    expect(visibleAlbum(access({ viewerPlan: 'premium' })).map(p => p.id)).toEqual(['primary', 'extra-a', 'extra-b']);
  });
  it('pass_does_not_auto_authorize_unselected_photos', () => {
    expect(visibleAlbum(access({ albumPassActive: true, grants: [grant('primary'), grant('extra-b')] })).map(p => p.id)).toEqual(['primary', 'extra-b']);
  });
  it('revoke_for_one_viewer_does_not_revoke_other_viewers', () => {
    const grants = [grant('primary'), { ...grant('extra-b'), revoked: true }, grant('primary', 'free-b'), grant('extra-a', 'free-b')];
    expect(visibleAlbum(access({ grants })).map(p => p.id)).toEqual(['primary']);
    expect(visibleAlbum(access({ grants, viewerProfileId: 'free-b', selectedAdditionalPhotoId: 'extra-a' })).map(p => p.id)).toEqual(['primary', 'extra-a']);
  });
  it('photo_version_change_invalidates_that_viewer_grant', () => {
    const primary = photos[0]; if (!primary) throw new Error('Missing primary');
    expect(grantValid(grant('primary'), primary, 'free-a')).toBe(true);
    expect(grantValid(grant('primary'), { ...primary, photoVersion: 'v2' }, 'free-a')).toBe(false);
    expect(grantValid(grant('primary'), primary, 'free-b')).toBe(false);
  });
  it('primary is mandatory before granting any additional', () => {
    expect(canShareAdditional(access({ grants: [] }), 'extra-b').reason).toBe('primary_required');
    expect(visibleAlbum(access({ grants: [grant('extra-b')], albumPassActive: true }))).toEqual([]);
  });
  it('does not arbitrarily choose first additional', () => {
    expect(visibleAlbum(access({ selectedAdditionalPhotoId: null })).map(p => p.id)).toEqual(['primary']);
  });
  it('blocking removes every grant in this relationship', () => {
    expect(visibleAlbum(access({ accessRemoved: true, viewerPlan: 'premium' }))).toEqual([]);
  });
});
describe('Pass spender authority', () => {
  const args = { actorIsOwner: true, ownerPlan: owner().ownerPlan, viewerPlan: owner().viewerPlan, passBalance: 1, passAlreadyActive: false };
  it('premium_owner_can_offer_pass_to_specific_free_viewer', () => expect(canUseAlbumPass(args).allowed).toBe(true));
  it('free_viewer_cannot_spend_owner_pass', () => expect(canUseAlbumPass({ ...args, actorIsOwner: false }).reason).toBe('not_owner'));
  it('cost requires one pass from owner balance', () => expect(canUseAlbumPass({ ...args, passBalance: 0 }).reason).toBe('insufficient_passes'));
  it('unknown owner balance is unavailable', () => expect(canUseAlbumPass({ ...args, passBalance: null }).allowed).toBe(false));
  it('free owner cannot spend', () => expect(canUseAlbumPass({ ...args, ownerPlan: 'free' }).allowed).toBe(false));
  it('premium beneficiary does not use pass', () => expect(canUseAlbumPass({ ...args, viewerPlan: 'premium' }).allowed).toBe(false));
  it('active pass cannot be duplicated', () => expect(canUseAlbumPass({ ...args, passAlreadyActive: true }).reason).toBe('already_active'));
});
