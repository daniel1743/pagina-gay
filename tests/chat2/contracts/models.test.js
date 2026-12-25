import test from 'node:test';
import assert from 'node:assert/strict';
import { VIEW_MODELS, mapAuth, mapOpin, mapPrivateMessage, mapConversation, mapPrivateRequest, toISO, displayURL } from '../../../src/viewmodels/chat2/models.js';
import { MODEL_INPUTS, MODEL_FIELDS, USER } from './fixtures.js';

const forbidden = new Set(['bucket', 'path', 'mediaBucket', 'mediaPath', '_backend', '_authProvider', 'role', 'isAdmin', 'email', 'phone', 'access_token', 'refresh_token', 'resource_type', 'from_user_id', 'reported_user_id']);
function assertNoInternals(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) { assert.ok(!forbidden.has(key), key); assertNoInternals(child); }
}
for (const [name, mapper] of Object.entries(VIEW_MODELS)) {
  test(`${name}: stable public keys, JSON-safe output, no raw metadata`, () => {
    const input = MODEL_INPUTS[name];
    const before = JSON.stringify(input);
    const output = mapper(...input);
    assert.deepEqual(Object.keys(output), MODEL_FIELDS[name]); assertNoInternals(output);
    assert.deepEqual(JSON.parse(JSON.stringify(output)), output);
    assert.equal(JSON.stringify(input), before);
  });
}
test('hydration never reveals the previous user or policy', () => {
  assert.deepEqual(mapAuth({ user: USER, authReady: false, loading: true }), { state: 'hydrating', loading: true, user: null, communityPolicy: { accepted: null, version: null } });
});
test('missing identity is not converted to Magic me', () => {
  assert.throws(() => VIEW_MODELS.User({ username: 'No id' }));
  assert.throws(() => VIEW_MODELS.User({ id: 'me' }));
});
test('OPIN raw status is preserved through display grouping', () => {
  for (const status of ['buscando', 'hablando', 'quiero_mas']) {
    const row = mapOpin({ id: 'p', userId: 'a', status });
    assert.equal(row.rawStatus, status); assert.equal(row.status, 'active');
  }
  assert.equal(mapOpin({ id: 'p', userId: 'a', status: 'hidden' }).status, 'unavailable');
  assert.equal(mapOpin({ id: 'p', userId: 'a', status: 'moderated' }).status, 'unknown');
});
test('own receipt does not prove counterpart delivery or read', () => {
  const row = MODEL_INPUTS.PrivateMessage[0];
  assert.equal(mapPrivateMessage(row).status, 'sent');
  assert.equal(mapPrivateMessage({ ...row, deliveredTo: ['actor-1', 'peer-1'] }).status, 'delivered');
  assert.equal(mapPrivateMessage({ ...row, readBy: ['actor-1', 'peer-1'] }).status, 'read');
});
test('unread boolean never becomes an invented message count', () => {
  const row = mapConversation({ id: 'c', unread: true, participants: ['a', 'b'] }, 'a');
  assert.equal(row.counterpartId, 'b'); assert.equal(row.unreadMessageCount, null);
  assert.equal(mapConversation({ id: 'c', participants: ['a', 'b', 'd'] }, 'a').counterpartId, null);
});
test('request has no invented seven-day expiry', () => assert.equal(mapPrivateRequest(MODEL_INPUTS.PrivateRequest[0]).expiresAt, null));
test('time and image parsing do not invent now or expose object paths', () => {
  assert.equal(toISO(undefined), null); assert.equal(toISO('invalid'), null);
  assert.equal(toISO(0), '1970-01-01T00:00:00.000Z');
  assert.equal(toISO({ seconds: 1 }), '1970-01-01T00:00:01.000Z');
  assert.equal(displayURL('blob:local'), null); assert.equal(displayURL('javascript:alert(1)'), null);
  assert.equal(displayURL('//evil.test'), null); assert.equal(displayURL('user/bucket/file'), null);
});
