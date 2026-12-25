import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, USER, FILE, ESENCIA } from './fixtures.js';
import { createChat2HostBindings } from '../../../src/integration/chat2/index.js';
import { METHOD_CONTRACTS } from '../../../src/contracts/chat2/catalog.js';

const failure = (result, code) => { assert.equal(result.ok, false); assert.equal(typeof result.message, 'string'); if (code) assert.equal(result.code, code); assert.equal('data' in result, false); };

test('composition keeps every 1.0.0 callback and capability shape; no modules are exposed', async () => {
  const { host } = await fixture();
  assert.deepEqual(Object.keys(host).sort(), ['createReadResource', 'dispose', 'ports', 'sync']);
  for (const row of METHOD_CONTRACTS) {
    assert.equal(typeof host.ports[row.port][row.name], 'function');
    assert.equal(typeof host.ports[row.port].getCapabilities()[row.capability], 'boolean');
    assert.equal(host.ports[row.port].getCapabilities()[row.capability], !row.blocked && row.port !== 'install');
  }
  assert.equal(Object.isFrozen(host.ports), true);
  assert.equal('services' in host.ports, false);
});

test('live canonical auth value supplies snapshots, actions and policy without another provider', async () => {
  const f = await fixture(), p = f.host.ports;
  const snapshot = await p.auth.getSnapshot(); assert.equal(snapshot.data.user.id, USER.id);
  assert.equal('email' in snapshot.data.user, false); assert.equal('_authProvider' in snapshot.data.user, false);
  assert.deepEqual((await p.policy.getSnapshot()).data, { accepted: true, version: USER.communityPolicyVersion });
  await p.auth.login({ email: 'a@example.test', password: 'realpass' });
  const replacement = async (...args) => { f.calls.push(['latest-login', ...args]); return true; };
  f.setAuth({ ...f.context, login: replacement }); f.host.sync();
  assert.equal((await p.auth.login({ email: 'b@example.test', password: 'realpass' })).ok, true);
  assert.deepEqual(f.calls.at(-1), ['latest-login', 'b@example.test', 'realpass']);
});

test('registration uses the existing boolean result, canonical role and exact metadata', async () => {
  const f = await fixture();
  const data = { username: 'Alias', email: 'a@example.test', password: 'realpass', age: 30, profileRole: 'activo', communityPolicyAccepted: true, communityPolicyVersion: 'v1' };
  assert.equal((await f.host.ports.auth.register(data)).ok, true);
  assert.deepEqual(f.calls[0], ['register', { ...data, profileRole: 'Activo' }]);
  f.setAuth({ ...f.context, register: async () => false });
  failure(await f.host.ports.auth.register(data), 'REGISTRATION_UNCONFIRMED');
});

for (const value of [false, undefined, { error: new Error('private SDK details') }, { success: false }, { ok: false }]) {
  test(`provider confirmation propagates ${JSON.stringify(value)} as failure`, async () => {
    const f = await fixture({ auth: { login: async () => value, updateProfile: async () => value } });
    failure(await f.host.ports.auth.login({ email: 'a@example.test', password: 'realpass' }));
    const result = await f.host.ports.profile.updateOwn({ bio: 'Nuevo' }); failure(result);
    assert.equal(result.message.includes('SDK'), false);
  });
}

test('own-profile and avatar binding preserve both separate confirmations and opaque metadata', async () => {
  const f = await fixture(), p = f.host.ports;
  assert.equal((await p.profile.getOwn()).data.displayName, USER.username);
  assert.deepEqual(await p.profile.updateOwn({ bio: 'Nuevo' }), { ok: true, data: { confirmed: true } });
  assert.equal((await p.media.validateImage({ file: FILE })).data.valid, true);
  const upload = await p.media.uploadAvatar({ file: FILE }); assert.equal(upload.ok, true);
  assert.deepEqual(Object.keys(upload.data).sort(), ['mimeType', 'ref', 'size', 'url']);
  assert.equal(f.calls.filter(([name]) => name === 'updateProfile').length, 1);
  assert.equal((await p.profile.setAvatar({ mediaRef: upload.data.ref })).ok, true);
  assert.equal(f.calls.filter(([name]) => name === 'updateProfile').length, 2);
  assert.deepEqual(f.calls.find(([name]) => name === 'uploadProfilePhotoToSupabase').slice(1), [FILE, USER.id]);
});

test('favorites and Baul call only their existing exact methods and derive the actor', async () => {
  const f = await fixture(), p = f.host.ports;
  assert.equal((await p.people.getFavorites()).data[0].personId, 'peer-1');
  await p.people.addFavorite({ personId: 'peer-1' }); await p.people.removeFavorite({ personId: 'peer-1' });
  const cards = await p.people.listBaulCards({ limit: 12 }); assert.equal(cards.data[0].presence, 'unknown');
  assert.equal((await p.people.addBaulInterest({ personId: 'peer-1' })).data.domain, 'baul');
  assert.deepEqual(f.calls, [['getFavorites', USER.id], ['addToFavorites', USER.id, 'peer-1'], ['removeFromFavorites', USER.id, 'peer-1'], ['obtenerTarjetasRecientes', USER.id, 12], ['darLike', 'peer-1']]);
  failure(await p.people.addFavorite({ personId: 'peer-1', actorId: 'someone-else' }), 'INVALID_INPUT');
});

test('supported safety targets preserve typed IDs and source confirmations', async () => {
  const f = await fixture(), p = f.host.ports;
  assert.equal((await p.safety.block({ personId: 'peer-1' })).ok, true);
  assert.equal((await p.safety.unblock({ personId: 'peer-1' })).ok, true);
  for (const targetType of ['user', 'public-message', 'private-message']) {
    const result = await p.safety.report({ targetType, targetId: targetType === 'user' ? 'peer-1' : 'content-id', personId: 'peer-1', reason: 'spam' });
    assert.equal(result.data.id, 'real-report-id');
  }
  const reports = await p.safety.listOwnReports(); assert.equal('reporter_id' in reports.data[0], false);
  assert.ok(f.calls.filter(([name]) => name === 'createReport').every(([, payload]) => !('targetId' in payload) && payload.reportedUserId === 'peer-1'));
});

test('activity verification and Esencia creation do not acquire identity or OPIN semantics', async () => {
  const f = await fixture(), p = f.host.ports;
  assert.deepEqual((await p.security.getActivityVerification()).data, { kind: 'activity', verified: true, consecutiveDays: 30 });
  assert.equal((await p.ahora.createEsencia({ body: 'Hola mundo' })).data.id, ESENCIA.esenciaId);
  assert.deepEqual(f.calls.at(-1), ['createEsencia', USER.id, USER.username, USER.avatar, 'Hola mundo']);
  assert.equal(p.ahora.getCapabilities().canWatchEsencias, false);
});

for (const contract of METHOD_CONTRACTS.filter((row) => row.blocked)) {
  test(`blocked ${contract.port}.${contract.name} never invokes source or auth`, async () => {
    let calls = 0;
    const poison = new Proxy({}, { get: () => { calls++; throw new Error('must not inspect blocked dependency'); } });
    const host = await createChat2HostBindings({ readAuth: () => { calls++; throw new Error('must not inspect blocked auth'); }, loadServices: async () => ({ modules: {}, isAvailable: () => true }) });
    const result = await host.ports[contract.port][contract.name](poison);
    failure(result, contract.blocked); assert.equal(calls, 0);
    assert.equal(host.ports[contract.port].getCapabilities()[contract.capability], false);
  });
}

test('missing real module/method lowers its capabilities without reporting empty data', async () => {
  const f = await fixture({ modules: { favorites: {}, media: {} } }), p = f.host.ports;
  assert.equal(p.people.getCapabilities().canReadFavorites, false);
  assert.equal(p.profile.getCapabilities().canSetAvatar, false);
  assert.equal(p.media.getCapabilities().canUploadAvatar, false);
  failure(await p.people.getFavorites(), 'MISSING_DEPENDENCY');
  failure(await p.profile.setAvatar({ mediaRef: 'upload:1' }), 'MISSING_DEPENDENCY');
});

test('configuration compatibility is a guard, never a Firebase fallback or certification override', async () => {
  const f = await fixture({ runtime: false }), p = f.host.ports;
  for (const name of ['canLogin', 'canRegister', 'canLogout']) assert.equal(p.auth.getCapabilities()[name], false);
  assert.equal(p.people.getCapabilities().canReadFavorites, false);
  assert.equal((await p.auth.getSnapshot()).ok, true);
  assert.equal((await p.navigation.intent({ destination: 'login' })).ok, true);
  failure(await p.people.addFavorite({ personId: 'peer-1' }), 'MISSING_DEPENDENCY');
  assert.equal(f.calls.length, 0);
  f.setEnabled(true); assert.equal(p.people.getCapabilities().canReadFavorites, true);
  assert.equal(p.privateChat.getCapabilities().canSend, false);
});

test('loss of a live auth method changes both its flag and callback without stale closures', async () => {
  const f = await fixture(); f.setAuth({ ...f.context, updateProfile: undefined });
  assert.equal(f.host.ports.profile.getCapabilities().canUpdateOwn, false);
  failure(await f.host.ports.profile.updateOwn({ bio: 'Nuevo' }), 'MISSING_DEPENDENCY');
  assert.equal(f.calls.length, 0);
});
