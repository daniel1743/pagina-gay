/**
 * R2_5 Stage B4 — LOCAL E2E over a mocked Supabase transport.
 *
 * Drives the real browser services against a fake client that only answers
 * `r25_safe_*` RPCs. Any raw `from('profiles')` / `from('room_presence')`
 * access from the tested paths fails the run, which is the whole point of the
 * migration.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = {
    calls: [],
    tableCalls: [],
    topRows: [],
    presenceRows: [],
    profiles: new Map(),
  };

  const client = {
    auth: {
      getUser: async () => ({ data: { user: { id: 'viewer-1' } }, error: null }),
    },
    rpc: async (name, args) => {
      state.calls.push({ name, args });
      if (name === 'r25_safe_top_participants') return { data: state.topRows, error: null };
      if (name === 'r25_safe_presence_read') return { data: state.presenceRows, error: null };
      if (name === 'r25_safe_profile_read') {
        const profile = state.profiles.get(args?.target_id);
        return { data: profile ? [profile] : [], error: null };
      }
      return { data: null, error: new Error(`UNEXPECTED_RPC:${name}`) };
    },
    from: (table) => {
      state.tableCalls.push(table);
      throw new Error(`RAW_TABLE_ACCESS:${table}`);
    },
    channel: () => { throw new Error('RAW_REALTIME_CHANNEL'); },
    removeChannel: () => {},
  };

  return { state, client };
});

vi.mock('@/config/supabase', () => ({
  supabase: hoisted.client,
  isSupabaseAuthEnabled: () => true,
}));

const { state } = hoisted;
const {
  subscribeTopParticipantsPublic,
  subscribeRealtimeTopParticipants,
} = await import('@/services/topParticipantsService');
const {
  getRoomPresenceUser,
  subscribeToRoomUsers,
  validateUserAvailabilityInRoom,
} = await import('@/services/supabasePresenceService');
const { resetSafePollingRegistryForTests, getSafePollingRegistrySnapshot } = await import('@/services/r25SafeReadService');

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  resetSafePollingRegistryForTests();
  state.calls.length = 0;
  state.tableCalls.length = 0;
  state.topRows = [
    { id: 'user-a', username: 'Ana', avatar_url: 'a.png', city: 'Santiago', messages_count: 4, activity_score: 4, presence_state: 'ACTIVE_NOW', last_seen_at: 'SECRET', is_online: true, in_private_with: 'SECRET' },
    { id: 'user-b', username: 'Beto', avatar_url: null, city: null, messages_count: 2, activity_score: 2, presence_state: 'ACTIVE_NOW' },
  ];
  state.presenceRows = [
    { user_id: 'user-a', presence_state: 'ACTIVE_NOW', last_seen_at: 'SECRET', is_online: true },
    { user_id: 'user-b', presence_state: 'ACTIVE_RECENTLY' },
  ];
  state.profiles.clear();
  state.profiles.set('user-a', { id: 'user-a', username: 'Ana', display_name: 'Ana', avatar_url: 'a.png', city: 'Santiago', bio: null, interests: [] });
});

afterEach(() => {
  resetSafePollingRegistryForTests();
});

describe('top participants — safe polling only', () => {
  it('ranks through the safe RPC and never touches raw tables', async () => {
    const seen = [];
    const unsubscribe = subscribeTopParticipantsPublic((rows) => seen.push(rows));
    await flush();
    await flush();

    expect(state.tableCalls).toEqual([]);
    expect(state.calls.map((call) => call.name)).toEqual(['r25_safe_top_participants']);
    expect(state.calls[0].args).toMatchObject({ viewer_id: 'viewer-1', room_id: 'principal' });
    expect(seen.at(-1)).toHaveLength(2);
    const [first, second] = seen.at(-1);
    expect(first).toMatchObject({ userId: 'user-a', username: 'Ana', messagesCount: 4, activityScore: 4, isActive: true, displayRank: 1 });
    expect(second).toMatchObject({ userId: 'user-b', displayRank: 2, effectiveBlur: false });

    const serialized = JSON.stringify(seen.at(-1));
    expect(serialized).not.toContain('SECRET');
    expect(serialized).not.toContain('last_seen_at');
    expect(serialized).not.toContain('in_private_with');
    expect(serialized).not.toContain('is_online');

    unsubscribe();
    expect(getSafePollingRegistrySnapshot()).toEqual([]);
  });

  it('shares one timer between the public and realtime entry points', async () => {
    const unsubscribePublic = subscribeTopParticipantsPublic(() => {});
    const unsubscribeRealtime = subscribeRealtimeTopParticipants('principal', () => {});
    await flush();
    await flush();

    expect(getSafePollingRegistrySnapshot()).toHaveLength(1);
    expect(getSafePollingRegistrySnapshot()[0].listeners).toBe(2);
    expect(state.calls).toHaveLength(1);

    unsubscribePublic();
    expect(getSafePollingRegistrySnapshot()[0].listeners).toBe(1);
    unsubscribeRealtime();
    expect(getSafePollingRegistrySnapshot()).toEqual([]);
  });

  it('fails closed to an empty ranking when the RPC errors', async () => {
    const originalRpc = hoisted.client.rpc;
    hoisted.client.rpc = async () => ({ data: null, error: new Error('SAFE_RPC_DOWN') });
    const seen = [];
    const unsubscribe = subscribeTopParticipantsPublic((rows) => seen.push(rows));
    await flush();
    await flush();
    expect(seen.at(-1)).toEqual([]);
    unsubscribe();
    hoisted.client.rpc = originalRpc;
  });
});

describe('presence — derived state only', () => {
  it('returns a safe presence entry without raw columns', async () => {
    const entry = await getRoomPresenceUser('principal', 'user-a');
    expect(entry).toMatchObject({
      userId: 'user-a',
      username: 'Ana',
      presenceState: 'ACTIVE_NOW',
      isOnline: true,
      availableForChat: true,
      lastSeen: null,
      lastSeenAt: null,
      source: 'r25_safe_presence_read',
    });
    expect(state.tableCalls).toEqual([]);
    expect(state.calls.every((call) => call.name.startsWith('r25_safe_'))).toBe(true);
  });

  it('hides an unavailable peer entirely', async () => {
    expect(await getRoomPresenceUser('principal', 'hidden-user')).toBeNull();
    expect(await validateUserAvailabilityInRoom('principal', 'hidden-user')).toBe(false);
  });

  it('subscribes to room users through safe polling without a realtime channel', async () => {
    const seen = [];
    const unsubscribe = subscribeToRoomUsers('principal', (users) => seen.push(users));
    await flush();
    await flush();
    await flush();

    const users = seen.at(-1);
    expect(Array.isArray(users)).toBe(true);
    const ana = users.find((user) => user.userId === 'user-a');
    const beto = users.find((user) => user.userId === 'user-b');
    expect(ana).toMatchObject({ presenceState: 'ACTIVE_NOW', isOnline: true });
    expect(beto).toMatchObject({ presenceState: 'ACTIVE_RECENTLY', isOnline: false });
    expect(ana.lastSeenAt).toBeNull();
    expect(state.tableCalls).toEqual([]);
    expect(getSafePollingRegistrySnapshot()).toHaveLength(1);
    expect(getSafePollingRegistrySnapshot()[0].hasTimer).toBe(true);

    unsubscribe();
    expect(getSafePollingRegistrySnapshot()).toEqual([]);
  });
});
