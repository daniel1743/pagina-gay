import test from 'node:test';
import assert from 'node:assert/strict';
import { getSafeProfile, getSafePresence } from '../src/services/r25SafeReadService.js';

test('safe profile adapter maps the approved projection and never queries a relation', async () => {
  const calls = [];
  const client = { rpc: async (name, args) => {
    calls.push([name, args]);
    return { data: [{ id: 'b', username: 'B', display_name: 'Bee', city: null, interests: [] }], error: null };
  } };
  const profile = await getSafeProfile(client, 'a', 'b');
  assert.deepEqual(profile, { id: 'b', username: 'B', displayName: 'Bee', avatarUrl: null, pronouns: null, ageRange: null, city: null, bio: null, interests: [] });
  assert.deepEqual(calls, [['r25_safe_profile_read', { viewer_id: 'a', target_id: 'b' }]]);
});

test('safe presence adapter exposes only derived states', async () => {
  const client = { rpc: async () => ({ data: [{ user_id: 'b', presence_state: 'ACTIVE_RECENTLY', last_seen_at: 'secret' }], error: null }) };
  assert.deepEqual(await getSafePresence(client, 'b'), { userId: 'b', state: 'ACTIVE_RECENTLY' });
});

test('safe RPC errors fail closed without a raw fallback', async () => {
  const client = { rpc: async () => ({ data: null, error: new Error('RPC_DOWN') }) };
  await assert.rejects(() => getSafeProfile(client, 'a', 'b'), /RPC_DOWN/);
  assert.equal(await getSafePresence({ rpc: async () => ({ data: [], error: null }) }, 'b'), null);
});
