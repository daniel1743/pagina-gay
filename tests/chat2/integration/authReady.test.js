import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthBridge } from '../../../src/bridges/chat2/authBridge.js';
import { fixture, USER } from './fixtures.js';

test('D01: explicit loading=false makes a signed-out provider ready without fabricating a user', async () => {
  const f = await fixture({ auth: { user: null, loading: false, authReady: false } });
  const snapshot = await f.host.ports.auth.getSnapshot();
  assert.equal(snapshot.data.state, 'signed-out'); assert.equal(snapshot.data.loading, false);
  assert.equal(snapshot.data.user, null);
  assert.equal(f.host.ports.auth.getCapabilities().canLogin, true);
  assert.equal(f.host.ports.auth.getCapabilities().canRegister, true);
  assert.equal(f.host.ports.profile.getCapabilities().canReadOwn, false);
  assert.equal((await f.host.ports.auth.login({ email: 'a@example.invalid', password: 'validpass' })).ok, true);
  assert.deepEqual(f.calls, [['login', 'a@example.invalid', 'validpass']]);
  f.host.dispose();
});

test('D01: loading=true dominates legacy ready=true and blocks actions until resolution', async () => {
  const f = await fixture({ auth: { user: null, loading: true, authReady: true } });
  assert.equal((await f.host.ports.auth.getSnapshot()).data.state, 'hydrating');
  assert.equal(f.host.ports.auth.getCapabilities().canLogin, false);
  assert.equal(f.host.ports.auth.getCapabilities().canRegister, false);
  assert.equal((await f.host.ports.auth.login({ email: 'a@example.invalid', password: 'validpass' })).code, 'AUTH_PENDING');
  assert.equal(f.calls.length, 0);
  f.setAuth({ ...f.context, loading: false, authReady: false }); f.host.sync();
  assert.equal((await f.host.ports.auth.getSnapshot()).data.state, 'signed-out');
  assert.equal(f.host.ports.auth.getCapabilities().canLogin, true);
  f.host.dispose();
});

test('D01: signed-in identity remains canonical even if provider legacy readiness is false', async () => {
  const f = await fixture({ auth: { loading: false, authReady: false } });
  assert.equal((await f.host.ports.auth.getSnapshot()).data.state, 'member');
  assert.equal((await f.host.ports.profile.getOwn()).data.id, USER.id);
  f.setAuth({ ...f.context, loading: true }); f.host.sync();
  assert.equal(f.host.ports.profile.getCapabilities().canReadOwn, false);
  f.setAuth({ ...f.context, loading: false }); f.host.sync();
  assert.equal((await f.host.ports.profile.getOwn()).data.id, USER.id);
  f.host.dispose();
});

test('D01: logout publication settles into signed-out ready and re-enables login/register', async () => {
  const f = await fixture({ auth: { authReady: false } });
  assert.equal((await f.host.ports.auth.logout()).ok, true);
  assert.equal(f.context.user, null); assert.equal(f.context.authReady, false);
  assert.equal((await f.host.ports.auth.getSnapshot()).data.state, 'signed-out');
  assert.equal(f.host.ports.auth.getCapabilities().canLogin, true);
  assert.equal(f.host.ports.auth.getCapabilities().canRegister, true);
  f.host.dispose();
});

for (const ready of [true, false]) test(`D01: controlled source missing loading falls back only to explicit authReady=${ready}`, () => {
  const bridge = createAuthBridge({ readAuth: () => ({ user: null, authReady: ready }) });
  assert.deepEqual(bridge.getSnapshot(), { user: null, loading: !ready, authReady: ready, sessionKey: 'chat2-host:1' });
  bridge.dispose();
});

for (const source of [null, {}, { user: null }, { user: null, authReady: 'true' },
  { user: null, loading: null, authReady: true }, { user: null, loading: 'false', authReady: true },
  { loading: false }, { user: { ...USER, _authProvider: 'firebase' }, loading: false }]) {
  test(`D01: malformed/unknown source fails closed (${JSON.stringify(source)})`, () => {
    const bridge = createAuthBridge({ readAuth: () => source });
    assert.throws(() => bridge.getSnapshot()); assert.equal(bridge.hasAction('login'), false);
    bridge.dispose();
  });
}

test('D01: legacy authReady changes alone do not reset an initialized same-user resource', async () => {
  const f = await fixture(), resource = f.host.createReadResource('profile.getOwn');
  await resource.load();
  f.setAuth({ ...f.context, authReady: false }); f.host.sync();
  assert.equal(resource.getSnapshot().status, 'populated');
  assert.equal(resource.getSnapshot().data.id, USER.id);
  f.host.dispose();
});
