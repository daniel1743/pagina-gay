import test from 'node:test';
import assert from 'node:assert/strict';
import { listSafeProfiles } from '../src/services/r25SafeReadService.js';

test('safe list adapter sends only bounded safe query arguments and returns a cursor', async () => {
  let call;
  const client = { rpc: async (...args) => { call = args; return { data: [{ id: 'a', username: 'Alpha', city: null }], error: null }; } };
  const result = await listSafeProfiles(client, 'viewer', { searchText: 'al', city: 'Santiago', pageSize: 200 });
  assert.equal(call[0], 'r25_safe_profile_list');
  assert.deepEqual(call[1], { viewer_id: 'viewer', search_text: 'al', city_filter: 'Santiago', after_username: null, after_id: null, page_size: 100 });
  assert.deepEqual(result.nextCursor, { username: 'Alpha', id: 'a' });
});

test('safe list errors do not fall back to a relation', async () => {
  const client = { rpc: async () => ({ data: null, error: new Error('SAFE_LIST_DOWN') }) };
  await assert.rejects(() => listSafeProfiles(client, 'viewer'), /SAFE_LIST_DOWN/);
});
