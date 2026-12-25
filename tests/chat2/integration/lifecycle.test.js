import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, deferred, USER, FILE, AVATAR } from './fixtures.js';

test('account switch clears already-published resources and subscribers immediately on host sync', async () => {
  const f = await fixture(), states = [];
  const resource = f.host.createReadResource('people.getFavorites');
  resource.subscribe((state) => states.push(state));
  assert.equal((await resource.load()).ok, true);
  assert.equal(states.at(-1).data[0].personId, 'peer-1');
  f.setAuth({ ...f.context, user: { ...USER, id: 'actor-2', uid: 'actor-2' } });
  assert.equal(f.host.sync().ok, true);
  assert.deepEqual(states.at(-1), { status: 'idle', data: null, error: null });
  assert.equal(resource.getSnapshot().data, null);
});

test('a delayed result from the previous actor cannot populate a resource or its subscribers', async () => {
  const task = deferred();
  const f = await fixture({ modules: { favorites: { getFavorites: () => task.promise } } });
  const states = [], resource = f.host.createReadResource('people.getFavorites');
  resource.subscribe((state) => states.push(state)); const pending = resource.load();
  f.setAuth({ ...f.context, user: { ...USER, id: 'actor-2', uid: 'actor-2' } });
  // Even without an explicit sync here, the result's session check observes the new context.
  task.resolve([{ profile_id: 'actor-1-private-favorite' }]);
  assert.equal((await pending).code, 'SESSION_CHANGED');
  assert.equal(resource.getSnapshot().data, null);
  assert.equal(states.some((state) => state.data?.[0]?.personId === 'actor-1-private-favorite'), false);
});

test('same-account logout/login creates a different scope and invalidates old media handles', async () => {
  const f = await fixture(), original = f.context;
  const upload = await f.host.ports.media.uploadAvatar({ file: FILE });
  assert.equal(upload.ok, true);
  f.setAuth({ ...original, user: null }); f.host.sync();
  f.setAuth({ ...original, user: { ...USER } }); f.host.sync();
  assert.equal((await f.host.ports.profile.setAvatar({ mediaRef: upload.data.ref })).code, 'FORBIDDEN');
});

test('logout invalidates before awaiting, then waits for the canonical signed-out snapshot', async () => {
  const task = deferred(), f = await fixture({ auth: { logout: () => task.promise } });
  const resource = f.host.createReadResource('profile.getOwn'); await resource.load();
  const pending = f.host.ports.auth.logout();
  assert.equal(resource.getSnapshot().data, null);
  assert.equal(f.host.ports.people.getCapabilities().canReadFavorites, false);
  assert.equal((await f.host.ports.auth.getSnapshot()).data.state, 'hydrating');
  task.resolve(true); assert.deepEqual(await pending, { ok: true, data: { confirmed: true } });
  // A stale React render cannot re-expose the former user's profile after logout=true.
  assert.equal((await f.host.ports.auth.getSnapshot()).data.state, 'hydrating');
  assert.equal((await f.host.ports.profile.getOwn()).code, 'AUTH_PENDING');
  f.setAuth({ ...f.context, user: null }); f.host.sync();
  assert.equal((await f.host.ports.auth.getSnapshot()).data.state, 'signed-out');
});

test('provider logout false is a failure and never fabricates a signed-out state', async () => {
  const f = await fixture({ auth: { logout: async () => false } });
  const resource = f.host.createReadResource('people.getFavorites'); await resource.load();
  assert.equal((await f.host.ports.auth.logout()).code, 'NOT_CONFIRMED');
  assert.equal(resource.getSnapshot().data, null);
  assert.equal((await f.host.ports.auth.getSnapshot()).data.state, 'member');
});

test('hydration and guests cannot call member service dependencies', async () => {
  const f = await fixture();
  for (const context of [{ ...f.context, loading: true }, { ...f.context, loading: undefined, authReady: false }, { ...f.context, user: { ...USER, isGuest: true } }]) {
    f.setAuth(context); f.host.sync();
    assert.equal(f.host.ports.safety.getCapabilities().canBlock, false);
    assert.equal((await f.host.ports.safety.block({ personId: 'peer-1' })).ok, false);
  }
  assert.equal(f.calls.length, 0);
});

test('dispose suppresses pending callbacks and empties all resources; disposal is idempotent', async () => {
  const task = deferred(), f = await fixture({ modules: { favorites: { getFavorites: () => task.promise } } });
  const resource = f.host.createReadResource('people.getFavorites'), states = [];
  resource.subscribe((state) => states.push(state)); const pending = resource.load();
  f.host.ports.dispose(); f.host.dispose(); const emissions = states.length;
  task.resolve([{ profile_id: 'private-after-dispose' }]);
  assert.equal((await pending).code, 'DISPOSED'); assert.equal(resource.getSnapshot().data, null);
  assert.equal(states.length, emissions); assert.equal((await f.host.ports.auth.getSnapshot()).code, 'DISPOSED');
  assert.equal(f.host.ports.auth.getCapabilities().canReadSession, false);
  assert.equal(f.host.sync().code, 'DISPOSED'); assert.throws(() => f.host.createReadResource('profile.getOwn'));
});

test('pending avatar upload cannot publish a handle after host dispose', async () => {
  const task = deferred(), f = await fixture({ modules: { media: { uploadProfilePhotoToSupabase: () => task.promise } } });
  const pending = f.host.ports.media.uploadAvatar({ file: FILE }); f.host.dispose(); task.resolve(AVATAR);
  assert.equal((await pending).code, 'DISPOSED');
});

test('host sync is pull-only; it neither reloads modules nor installs observers', async () => {
  const f = await fixture();
  for (let i = 0; i < 10; i++) assert.equal(f.host.sync().ok, true);
  assert.equal(f.loads, 1); assert.equal(f.calls.length, 0);
});

test('resource errors stay errors and retry invokes the existing service again', async () => {
  let calls = 0;
  const f = await fixture({ modules: { favorites: { getFavorites: async () => { if (++calls === 1) throw new Error('secret'); return []; } } } });
  const resource = f.host.createReadResource('people.getFavorites');
  assert.equal((await resource.load()).ok, false); assert.equal(resource.getSnapshot().status, 'error');
  f.host.sync(); assert.equal(resource.getSnapshot().status, 'error');
  assert.equal((await resource.load()).ok, true); assert.equal(resource.getSnapshot().status, 'empty'); assert.equal(calls, 2);
});

test('only approved read callbacks can create resource controllers', async () => {
  const f = await fixture();
  for (const callback of ['privateChat.send', 'profile.updateOwn', 'unknown', 'safety.report']) assert.throws(() => f.host.createReadResource(callback));
});

test('an unreadable auth source invalidates previously published private resources', async () => {
  const f = await fixture(), resource = f.host.createReadResource('profile.getOwn');
  await resource.load(); assert.equal(resource.getSnapshot().data.id, USER.id);
  f.setAuth(null); assert.equal(f.host.sync().ok, false);
  assert.equal(resource.getSnapshot().data, null);
  assert.equal(f.host.ports.profile.getCapabilities().canReadOwn, false);
});

test('an existing canonical same-ID session event can invalidate scopes without another listener', async () => {
  const f = await fixture(), resource = f.host.createReadResource('profile.getOwn');
  const upload = await f.host.ports.media.uploadAvatar({ file: FILE }); await resource.load();
  f.host.sync({ sessionChanged: true });
  assert.equal(resource.getSnapshot().data, null);
  assert.equal((await f.host.ports.profile.setAvatar({ mediaRef: upload.data.ref })).code, 'FORBIDDEN');
  assert.equal(f.loads, 1);
});

test('a legacy or unmapped identity cannot be used for the target host bindings', async () => {
  const f = await fixture();
  for (const marker of ['firebase', undefined]) {
    f.setAuth({ ...f.context, user: { ...USER, _authProvider: marker } });
    assert.equal(f.host.sync().ok, false);
    assert.equal(f.host.ports.people.getCapabilities().canAddFavorite, false);
    assert.equal((await f.host.ports.people.addFavorite({ personId: 'peer-1' })).code, 'FORBIDDEN');
  }
  assert.equal(f.calls.length, 0);
});
