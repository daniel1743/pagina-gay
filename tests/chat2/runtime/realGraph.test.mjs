import test from 'node:test';
import assert from 'node:assert/strict';
import { openRuntime } from '../../../scripts/chat2-runtime-cert/runtimeHarness.mjs';
import React from 'react';
import { probeProvider } from '../../../scripts/chat2-runtime-cert/providerProbe.mjs';

test('load the actual service graph in a network-denied Vite SSR environment', async (t) => {
  const runtime = await openRuntime(); t.after(() => runtime.close());
  const configuration = await runtime.load('/src/config/supabase.js');
  assert.equal(configuration.isSupabaseAuthEnabled(), true);
  await configuration.supabase.auth.initialize();
  const baseline = { listeners: runtime.audit.listeners.length, intervals: runtime.audit.intervals.length,
    storageWrites: runtime.audit.storageWrites.length };
  const bindings = await runtime.load('/src/integration/chat2/realServices.js');
  const loaded = await bindings.loadChat2RealServices();
  assert.equal(loaded.isAvailable(), true);
  for (const [key, methods] of Object.entries(bindings.REAL_SERVICE_METHODS)) {
    assert.ok(loaded.modules[key], `actual module ${key} loads`);
    for (const method of methods) assert.equal(typeof loaded.modules[key][method], 'function', `${key}.${method}`);
    assert.equal(await bindings.REAL_SERVICE_LOADERS[key](), loaded.modules[key], 'reuse actual module singleton');
  }
  assert.deepEqual(runtime.audit.network, []);
  assert.deepEqual({ listeners: runtime.audit.listeners.length, intervals: runtime.audit.intervals.length,
    storageWrites: runtime.audit.storageWrites.length }, baseline, 'service imports add no listeners, writers or heartbeats');
  const { createChat2HostBindings } = await runtime.load('/src/integration/chat2/index.js');
  const host = await createChat2HostBindings({ readAuth: () => ({ user: null, loading: false, authReady: false }) });
  t.after(() => host.dispose());
  assert.equal(host.ports.auth.getCapabilities().canLogin, false);
  assert.equal((await host.ports.auth.login({ email: 'offline@example.invalid', password: 'offline-password' })).code, 'MISSING_DEPENDENCY');
  assert.deepEqual(runtime.audit.network, []);
});

test('continued real graph certification: safe session lifecycle, capabilities and presentation boundary', async (t) => {
  const runtime = await openRuntime(); t.after(() => runtime.close());
  const configuration = await runtime.load('/src/config/supabase.js');
  await configuration.supabase.auth.initialize();
  const { SupabaseAuthProvider } = await runtime.load('/src/contexts/SupabaseAuthProvider.jsx');
  const probe = probeProvider(React, SupabaseAuthProvider); t.after(() => probe.dispose());
  probe.read(); probe.startEffects();
  for (let i = 0; i < 5; i++) await new Promise(setImmediate);
  const signedOut = probe.read();
  const { mapSupabaseProfileToAppUser } = await runtime.load('/src/services/supabaseProfileService.js');
  const mapMember = (id, bio = 'Private test bio') => mapSupabaseProfileToAppUser({ id, email: 'hidden@example.invalid' },
    { username: 'Runtime alias', bio, age: 30, community_policy_accepted_at: '2026-10-19T00:00:00Z', community_policy_version: 'runtime' });
  // Controlled snapshots exercise lifecycle only. They are not real accounts or SDK sessions.
  const first = mapMember('11111111-1111-4111-8111-111111111111');
  const second = mapMember('22222222-2222-4222-8222-222222222222');
  const { createChat2HostBindings } = await runtime.load('/src/integration/chat2/index.js');
  const { METHOD_CONTRACTS } = await runtime.load('/src/contracts/chat2/catalog.js');
  const { CONTRACT_VERSION } = await runtime.load('/src/contracts/chat2/result.js');
  let context = { ...signedOut, user: first, loading: false };
  const host = await createChat2HostBindings({ readAuth: () => context, readTheme: () => ({ theme: 'light' }) });
  t.after(() => host.dispose());
  const assertNoMetadata = (value) => {
    const hidden = new Set(['email', 'phone', 'role', '_authProvider', 'sessionKey', 'access_token', 'supabase', 'modules', 'services', 'bucket', 'path']);
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) { assert.equal(hidden.has(key), false, key); assertNoMetadata(child); }
  };
  await t.test('all 23 conditional callbacks resolve; PWA stays unavailable without an owner getter', () => {
    assert.equal(CONTRACT_VERSION, '1.0.0');
    const available = METHOD_CONTRACTS.filter((row) => host.ports[row.port].getCapabilities()[row.capability]);
    assert.equal(available.length, 23);
    for (const row of METHOD_CONTRACTS) assert.equal(host.ports[row.port].getCapabilities()[row.capability], !row.blocked && row.port !== 'install', row.port+'.'+row.name);
    assert.equal(host.ports.install.getCapabilities().canReadInstallState, false);
    for (const row of METHOD_CONTRACTS.filter((row) => row.port === 'install')) assert.equal(host.ports.install.getCapabilities()[row.capability], false);
  });
  await t.test('all 76 blocked callbacks return their exact blocker before consulting auth or a service', async () => {
    const saved = context; context = null;
    const blocked = METHOD_CONTRACTS.filter((row) => row.blocked); assert.equal(blocked.length, 76);
    for (const row of blocked) {
      const result = await host.ports[row.port][row.name]({});
      assert.equal(result.ok, false); assert.equal(result.code, row.blocked, row.port+'.'+row.name);
    }
    context = saved;
    assert.deepEqual(runtime.audit.network, []);
  });
  await t.test('real mapper identity and safe pure callbacks expose no SDK/storage metadata', async () => {
    const snapshot = await host.ports.auth.getSnapshot();
    assert.equal(snapshot.data.state, 'member'); assert.equal(snapshot.data.user.id, first.id);
    const own = await host.ports.profile.getOwn(); assert.equal(own.data.id, first.id);
    const policy = await host.ports.policy.getSnapshot(); assert.equal(policy.data.accepted, true);
    const theme = await host.ports.navigation.getTheme(); assert.equal(theme.data.theme, 'light');
    const intent = await host.ports.navigation.intent({ destination: 'own-profile' }); assert.equal(intent.ok, true);
    const image = await host.ports.media.validateImage({ file: { type: 'image/png', size: 100 } }); assert.equal(image.ok, true);
    for (const result of [snapshot, own, policy, theme, intent, image]) assertNoMetadata(result);
    for (const row of METHOD_CONTRACTS) assertNoMetadata(host.ports[row.port].getCapabilities());
  });
  await t.test('real service rejects a controlled actor without an SDK session instead of successful empty data', async () => {
    const result = await host.ports.people.getFavorites();
    assert.equal(result.ok, false); assert.equal(result.code, 'SERVICE_ERROR');
    assertNoMetadata(result); assert.deepEqual(runtime.audit.network, []);
  });
  await t.test('real provider updateProfile false stays a failed Result without remote calls', async () => {
    // The actual provider still has no user. Its own guard returns false.
    assert.equal(probe.read().user, null);
    const result = await host.ports.profile.updateOwn({ bio: 'Not persisted' });
    assert.equal(result.ok, false); assert.equal(result.code, 'NOT_CONFIRMED');
    assert.deepEqual(runtime.audit.network, []);
  });
  await t.test('same-user update preserves scope and reads the newly published canonical value', async () => {
    const resource = host.createReadResource('profile.getOwn'); t.after(() => resource.dispose());
    await resource.load();
    context = { ...context, user: mapMember(first.id, 'Updated locally by owner snapshot') }; host.sync();
    assert.equal(resource.getSnapshot().status, 'populated');
    await resource.load(); assert.equal(resource.getSnapshot().data.bio, context.user.bio);
    context = { ...context, loading: true }; host.sync();
    assert.equal(resource.getSnapshot().data, null);
    assert.equal((await host.ports.auth.getSnapshot()).data.state, 'hydrating');
    assert.equal(host.ports.auth.getCapabilities().canLogin, false);
    context = { ...context, loading: false }; host.sync();
    assert.equal((await host.ports.auth.getSnapshot()).data.state, 'member');
  });
  await t.test('account switch clears published resources and observers from the previous scope', async () => {
    const resource = host.createReadResource('profile.getOwn'), states = [];
    t.after(() => resource.dispose()); resource.subscribe((state) => states.push(state));
    await resource.load(); assert.equal(resource.getSnapshot().data.id, first.id);
    context = { ...context, user: second }; host.sync();
    assert.equal(states.at(-1).data, null); assert.equal(resource.getSnapshot().data, null);
    await resource.load(); assert.equal(resource.getSnapshot().data.id, second.id);
  });
  await t.test('late async projection from the old session cannot be published after account switch', async () => {
    const resource = host.createReadResource('profile.getOwn'), states = [];
    t.after(() => resource.dispose()); resource.subscribe((state) => states.push(state));
    const pending = resource.load();
    context = { ...context, user: first }; host.sync();
    assert.equal((await pending).code, 'SESSION_CHANGED');
    assert.equal(resource.getSnapshot().data, null);
    assert.equal(states.some((state) => state.data?.id === second.id), false);
  });
  await t.test('same-ID canonical session event also invalidates resources', async () => {
    const resource = host.createReadResource('profile.getOwn'); t.after(() => resource.dispose());
    await resource.load(); host.sync({ sessionChanged: true });
    assert.equal(resource.getSnapshot().data, null);
  });
  await t.test('real provider logout with an empty SDK session settles into initialized signed-out state', async () => {
    assert.equal((await configuration.supabase.auth.getSession()).data.session, null);
    const resource = host.createReadResource('profile.getOwn'); t.after(() => resource.dispose());
    await resource.load();
    const result = await host.ports.auth.logout(); assert.equal(result.ok, true);
    assert.equal(resource.getSnapshot().data, null);
    // Simulate React publishing the actual provider value, not a new identity store.
    context = probe.read(); host.sync();
    const snapshot = await host.ports.auth.getSnapshot();
    assert.equal(snapshot.data.state, 'signed-out'); assert.equal(snapshot.data.user, null);
    assert.equal(host.ports.auth.getCapabilities().canLogin, true);
    assert.equal(host.ports.auth.getCapabilities().canRegister, true);
    assert.deepEqual(runtime.audit.network, []);
  });
  await t.test('multiple hosts and repeated sync reuse modules without new listeners or heartbeats', async () => {
    const before = [runtime.audit.listeners.length, runtime.audit.intervals.length];
    const other = await createChat2HostBindings({ readAuth: () => context });
    for (let i = 0; i < 10; i++) { host.sync(); other.sync(); }
    other.dispose();
    assert.deepEqual([runtime.audit.listeners.length, runtime.audit.intervals.length], before);
  });
  await t.test('dispose suppresses a pending real projection and clears the resource', async () => {
    context = { ...signedOut, user: first, loading: false }; host.sync();
    const resource = host.createReadResource('profile.getOwn'), states = [];
    resource.subscribe((state) => states.push(state));
    const pending = resource.load(); host.dispose(); const count = states.length;
    assert.equal((await pending).code, 'DISPOSED'); assert.equal(resource.getSnapshot().data, null);
    assert.equal(states.length, count); assert.equal((await host.ports.auth.getSnapshot()).code, 'DISPOSED');
    assert.equal(host.ports.auth.getCapabilities().canReadSession, false);
  });
  assert.deepEqual(runtime.audit.network, []);
});

test('real missing configuration leaves service/auth action capabilities false without fallback', async (t) => {
  const runtime = await openRuntime({ configured: false }); t.after(() => runtime.close());
  const { createChat2HostBindings } = await runtime.load('/src/integration/chat2/index.js');
  const host = await createChat2HostBindings({ readAuth: () => ({ user: null, loading: false, authReady: false,
    login: () => { throw new Error('must not call'); }, register: () => { throw new Error('must not call'); } }) });
  t.after(() => host.dispose());
  assert.equal((await host.ports.auth.getSnapshot()).data.state, 'signed-out');
  assert.equal(host.ports.auth.getCapabilities().canLogin, false);
  assert.equal(host.ports.people.getCapabilities().canReadFavorites, false);
  assert.equal((await host.ports.auth.login({ email: 'x', password: 'y' })).code, 'MISSING_DEPENDENCY');
  assert.deepEqual(runtime.audit.network, []);
});

test('D01 fixed: actual provider INITIAL_SESSION(null) enables signed-out contract login/register', async (t) => {
  const runtime = await openRuntime(); t.after(() => runtime.close());
  const { SupabaseAuthProvider } = await runtime.load('/src/contexts/SupabaseAuthProvider.jsx');
  const configuration = await runtime.load('/src/config/supabase.js');
  const probe = probeProvider(React, SupabaseAuthProvider); t.after(() => probe.dispose());
  let context = probe.read();
  assert.equal(context.loading, true);
  probe.startEffects();
  await configuration.supabase.auth.initialize();
  for (let i = 0; i < 5; i++) await new Promise(setImmediate);
  context = probe.read();
  assert.equal(context.user, null);
  assert.equal(context.loading, false);
  assert.equal(context.authReady, false);
  assert.equal(typeof context.login, 'function');
  assert.equal(typeof context.register, 'function');
  const { createChat2HostBindings } = await runtime.load('/src/integration/chat2/index.js');
  const host = await createChat2HostBindings({ readAuth: () => context }); t.after(() => host.dispose());
  assert.equal(host.ports.auth.getCapabilities().canLogin, true);
  assert.equal(host.ports.auth.getCapabilities().canRegister, true);
  const snapshot = await host.ports.auth.getSnapshot();
  assert.equal(snapshot.data.state, 'signed-out'); assert.equal(snapshot.data.loading, false);
  assert.equal(snapshot.data.user, null);
  // Exercise validation, never submit credentials to the SDK/remote.
  assert.equal((await host.ports.auth.login({ email: '', password: '' })).code, 'INVALID_INPUT');
  assert.equal((await host.ports.auth.register({})).code, 'INVALID_INPUT');
  assert.deepEqual(runtime.audit.network, []);
});
