import { describe, expect, it } from 'vitest';
import manifest from '@/contracts/capabilities.json';
import { derivePushState, failure } from '@/contracts/runtime';
import { effectiveAvailability } from '@/v2/availability';
import { makeFixtures, readReviewState } from '@/review/fixtures';
import type { Operation } from '@/contracts/ports';
import type {
  NotificationCategory,
  NotificationEventName,
  NotificationIntent,
  NotificationVM,
  Page,
  PushPermission,
  PushStatusVM,
  PushSubscriptionVM,
} from '@/contracts/models';

/**
 * Design.2 proposal checks. Lives in the proposal copy only; not part of the
 * canonical approved/ tree. Compile-time assertions are intentional: if a
 * required operation is renamed or the server-only capability leaks into the
 * client port surface, `typecheck` fails.
 */
type Assert<T extends true> = T;
type IsOperation<K extends string> = K extends Operation ? true : false;
export type _SubscribeIsOperation = Assert<IsOperation<'push.subscribe'>>;
export type _UnsubscribeIsOperation = Assert<IsOperation<'push.unsubscribe'>>;
export type _StatusIsOperation = Assert<IsOperation<'push.subscriptionStatus'>>;
export type _PreferencesReadIsOperation = Assert<IsOperation<'notificationPreferences.read'>>;
export type _PreferencesUpdateIsOperation = Assert<IsOperation<'notificationPreferences.update'>>;
export type _MarkAllReadIsOperation = Assert<IsOperation<'notifications.markAllRead'>>;
export type _DeliveryIsNotOperation = Assert<IsOperation<'push.delivery.serverOnly'> extends true ? false : true>;

/**
 * `event` and `category` are deliberately required. These assertions fail the
 * typecheck if a later edit weakens them back to optional to dodge callers.
 * `category` is nullable, so only `event` is checked for mere presence there.
 */
export type _EventIsRequired = Assert<{} extends Pick<NotificationVM, 'event'> ? false : true>;
export type _CategoryFieldIsRequired = Assert<{} extends Pick<NotificationVM, 'category'> ? false : true>;

const EVENTS: Record<NotificationEventName, true> = {
  private_message: true,
  private_request_received: true,
  private_request_accepted: true,
  private_request_rejected: true,
  opin_comment: true,
  opin_reply: true,
  opin_reaction: true,
  essence_reply: true,
  essence_like: true,
  essence_repost: true,
  photo_reveal_request: true,
  photo_reveal_granted: true,
  photo_reveal_rejected: true,
  album_access_changed: true,
  system_notification: true,
};

const CATEGORIES: Record<NotificationCategory, true> = {
  messages: true,
  private_requests: true,
  opin: true,
  essences: true,
  photo_reveal: true,
  album: true,
  system: true,
};

const REQUIRED_CAPABILITIES = [
  'notifications.list',
  'notifications.markRead',
  'notifications.markAllRead',
  'notificationPreferences.read',
  'notificationPreferences.update',
  'push.subscribe',
  'push.unsubscribe',
  'push.subscriptionStatus',
  'push.delivery.serverOnly',
] as const;

const features = (manifest as {
  contractVersion: string;
  features: Array<{ operation: string; classification: string; available: boolean; evidence: string | null }>;
});
const byOperation = new Map(features.features.map((f) => [f.operation, f]));

const sub: PushSubscriptionVM = {
  id: 's1',
  deviceLabel: null,
  platform: 'unknown',
  createdAt: '2026-10-22T00:00:00Z',
  lastSuccessAt: null,
  revokedAt: null,
};

function status(overrides: Partial<PushStatusVM> = {}): PushStatusVM {
  return {
    pushEnabledByUser: true,
    pushEnabledByServer: true,
    vapidPublicKey: 'public-vapid-key',
    current: sub,
    subscriptions: [sub],
    revision: '1',
    ...overrides,
  };
}

describe('design.2 — notification taxonomy', () => {
  it('declares exactly the 15 canonical events', () => {
    expect(Object.keys(EVENTS)).toHaveLength(15);
  });

  it('declares exactly the 7 preference categories, including album', () => {
    expect(Object.keys(CATEGORIES).sort()).toEqual(
      ['album', 'essences', 'messages', 'opin', 'photo_reveal', 'private_requests', 'system'],
    );
  });
});

describe('design.2 — capability manifest', () => {
  it('is the proposal revision, not design.1', () => {
    expect(features.contractVersion).toBe('2.0.0-design.2');
  });

  it('removes the superseded pushExternal classification', () => {
    expect(byOperation.has('pushExternal')).toBe(false);
  });

  it('no longer classifies the approved album domain as not needed', () => {
    const album = byOperation.get('socialAlbum');
    expect(album).toBeDefined();
    expect(album?.classification).not.toBe('NOT_NEEDED_V2');
    expect(album?.classification).toBe('NOT_IMPLEMENTED_YET');
    expect(album?.available).toBe(false);
  });

  it.each(REQUIRED_CAPABILITIES)('%s exists in the manifest', (operation) => {
    expect(byOperation.get(operation)).toBeDefined();
  });

  it.each(REQUIRED_CAPABILITIES)('%s fails closed before certification', (operation) => {
    expect(effectiveAvailability(operation).allowed).toBe(false);
  });

  it('keeps server-only delivery out of the client port surface', () => {
    const feature = byOperation.get('push.delivery.serverOnly');
    expect(feature).toBeDefined();
    expect(feature?.available).toBe(false);
    expect(feature?.classification).toBe('NOT_IMPLEMENTED_YET');
  });

  // La propiedad que importa no es «nada está disponible» sino «nada está
  // disponible sin certificación con evidencia». `V2_PHOTO_UPLOAD_PROCESSING_
  // PRIVACY_QA_CLOSURE_R1` suma el ciclo de subida a las dos lecturas de bytes
  // ya certificadas; el conjunto se fija aparte para que cualquier certificación
  // futura tenga que venir a decirlo aquí.
  it('no feature is allowed without a certified manifest entry and evidence', () => {
    for (const feature of features.features) {
      if (!effectiveAvailability(feature.operation).allowed) continue;
      expect(feature.classification, feature.operation).toBe('CERTIFIED_AVAILABLE');
      expect(feature.available, feature.operation).toBe(true);
      expect(feature.evidence, feature.operation).not.toBeNull();
    }
  });

  it('exactly the operations certified by their own gates are available', () => {
    const allowed = features.features
      .filter((feature) => effectiveAvailability(feature.operation).allowed)
      .map((feature) => feature.operation);
    expect(allowed.sort()).toEqual([
      'app.getRules',
      'auth.getState',
      'auth.signIn',
      'auth.signOut',
      'auth.signUp',
      'onboarding.acceptPolicyAge',
      'onboarding.complete',
      'onboarding.getState',
      'people.list',
      'photo.activate',
      'photo.beginUpload',
      'photo.cancel',
      'photo.getOperation',
      'photo.getRules',
      'photo.readBlurred',
      'photo.readOriginal',
      'photo.upload',
      'profile.get',
      'profile.getOwn',
      'profile.updateOwn',
      'rooms.list',
      'rooms.listMessages',
      'rooms.send',
      'safety.block',
      'safety.report',
      'safety.unblock',
    ]);
  });
});

describe('design.2 — push state derivation', () => {
  it.each<[string, PushPermission, PushStatusVM | null, string | null, string]>([
    ['unsupported browser wins', 'unsupported', status(), 'https://push.example/1', 'unsupported'],
    ['denied wins over server facts', 'denied', status(), null, 'denied'],
    ['default stays default', 'default', status(), null, 'default'],
    ['no server status yet', 'granted', null, null, 'granted'],
    ['server disables delivery', 'granted', status({ pushEnabledByServer: false }), 'https://push.example/1', 'disabled_by_server'],
    ['user disables push', 'granted', status({ pushEnabledByUser: false }), 'https://push.example/1', 'disabled_by_user'],
    ['browser subscription matches server row', 'granted', status(), 'https://push.example/1', 'subscribed'],
    ['browser subscription missing on server', 'granted', status({ current: null, subscriptions: [] }), 'https://push.example/1', 'subscription_invalid'],
    ['another device registered, this one not', 'granted', status(), null, 'granted'],
  ])('%s', (_label, permission, current, endpoint, expected) => {
    expect(derivePushState(permission, current, endpoint)).toBe(expected);
  });

  it('never reports subscribed when the server has no current row', () => {
    expect(derivePushState('granted', status({ current: null }), 'https://push.example/1')).not.toBe('subscribed');
  });

  it('exposes a dedicated failure code for missing browser permission', () => {
    const f = failure('PUSH_PERMISSION_REQUIRED');
    expect(f.ok).toBe(false);
    expect(f.message.length).toBeGreaterThan(0);
  });
});

describe('design.2 — NotificationVM compatibility', () => {
  it('every review-fixture notification satisfies the required taxonomy', async () => {
    const { ports } = makeFixtures(readReviewState(''));
    const result = await ports.invoke(
      'notifications.list',
      { cursor: null, limit: 20 },
      { scopeRevision: 'review' },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const page = result.data as Page<NotificationVM>;
    expect(page.items.length).toBeGreaterThan(0);
    for (const notification of page.items) {
      expect(EVENTS[notification.event], notification.id).toBe(true);
      expect(notification.category === null || CATEGORIES[notification.category] === true, notification.id).toBe(true);
    }
  });

  it('fixture notifications map each intent to a consistent category', async () => {
    const { ports } = makeFixtures(readReviewState(''));
    const result = await ports.invoke(
      'notifications.list',
      { cursor: null, limit: 20 },
      { scopeRevision: 'review' },
    );
    if (!result.ok) throw new Error('fixture adapter must populate notifications');
    const categoryByIntent: Partial<Record<NotificationIntent['kind'], NotificationCategory>> = {
      request: 'private_requests',
      opin: 'opin',
      reveal: 'photo_reveal',
    };
    for (const notification of result.data.items) {
      expect(notification.category, notification.id).toBe(categoryByIntent[notification.intent.kind]);
    }
  });
});
