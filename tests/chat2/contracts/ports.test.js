import test from 'node:test';
import assert from 'node:assert/strict';
import { createChat2Ports } from '../../../src/adapters/chat2/index.js';
import { ADAPTER_CATALOG, METHOD_CONTRACTS } from '../../../src/contracts/chat2/catalog.js';
import { memberSession, USER, FILE, AVATAR, ESENCIA } from './fixtures.js';

function setup(services = {}) {
  let state = memberSession();
  return { ports: createChat2Ports({ getSession: () => state, services }), state: () => state, setState: (value) => { state = value; } };
}
const deferred = () => { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; };
const failure = (result, code) => { assert.equal(result.ok, false); if (code) assert.equal(result.code, code); assert.equal(typeof result.message, 'string'); assert.equal('data' in result, false); };

test('all nineteen adapter statuses are explicit and each callback exists', () => {
  const { ports } = setup();
  assert.equal(ADAPTER_CATALOG.length, 19);
  assert.equal(new Set(ADAPTER_CATALOG.map((c) => c.id)).size, 19);
  for (const row of ADAPTER_CATALOG) assert.ok(['READY', 'PARTIAL', 'BLOCKED_CH01', 'BLOCKED_PRODUCT_DECISION', 'UNSUPPORTED'].includes(row.status));
  for (const row of METHOD_CONTRACTS) assert.equal(typeof ports[row.port][row.name], 'function');
});
for (const row of METHOD_CONTRACTS.filter((c) => c.blocked)) {
  test(`${row.port}.${row.name}: blocked even with injected legacy/pending methods`, async () => {
    let calls = 0;
    const services = Object.fromEntries(['opin', 'rooms', 'privateChat', 'requests', 'notifications', 'moderation', 'auth', 'preferences', 'media'].map((key) => [key, new Proxy({}, { get: () => () => { calls++; return true; } })]));
    const { ports } = setup(services);
    assert.equal(ports[row.port].getCapabilities()[row.capability], false);
    failure(await ports[row.port][row.name]({ force: true, certified: true }), row.blocked);
    assert.equal(calls, 0);
  });
}
test('missing dependencies never enable an available-looking button', async () => {
  const { ports } = setup();
  assert.equal(ports.safety.getCapabilities().canBlock, false);
  assert.equal(ports.media.getCapabilities().canUploadAvatar, false);
  failure(await ports.safety.block({ personId: 'peer-1' }), 'MISSING_DEPENDENCY');
});
for (const bad of [false, undefined, null, {}, { error: new Error('secret SQL and credentials') }, { success: false }, { ok: false }]) {
  test(`boolean auth mutation rejects ${JSON.stringify(bad)}`, async () => {
    const { ports } = setup({ auth: { login: async () => bad } });
    const result = await ports.auth.login({ email: 'a@example.test', password: 'validpass' });
    failure(result); assert.ok(!result.message.includes('secret'));
  });
}
test('login/logout propagate exact existing arguments and true confirmation', async () => {
  const calls = [];
  const { ports } = setup({ auth: { login: async (...args) => { calls.push(args); return true; }, logout: async () => true } });
  assert.deepEqual(await ports.auth.login({ email: 'a@example.test', password: 'validpass' }), { ok: true, data: { confirmed: true } });
  assert.deepEqual(calls, [['a@example.test', 'validpass']]);
  assert.equal((await ports.auth.logout()).ok, true);
});
test('register false is ambiguous and never asserts account creation or email sent', async () => {
  let count = 0;
  const { ports } = setup({ auth: { register: async () => { count++; return false; } } });
  const result = await ports.auth.register({ username: 'Ana', email: 'a@example.test', password: 'validpass', age: 30, profileRole: 'activo', communityPolicyAccepted: true, communityPolicyVersion: 'v1' });
  failure(result, 'REGISTRATION_UNCONFIRMED'); assert.equal(count, 1);
});
test('register validates real age/profile role/policy contract and rejects authorization injection', async () => {
  let received;
  const { ports } = setup({ auth: { register: async (data) => { received = data; return true; } } });
  const data = { username: 'Ana', email: 'a@example.test', password: 'validpass', age: 30, profileRole: 'activo', communityPolicyAccepted: true, communityPolicyVersion: 'v1' };
  for (const patch of [{ age: 17 }, { age: '30' }, { profileRole: 'admin' }, { profileRole: undefined }, { communityPolicyAccepted: false }, { role: 'admin' }]) failure(await ports.auth.register({ ...data, ...patch }), 'INVALID_INPUT');
  assert.equal(received, undefined);
  assert.equal((await ports.auth.register(data)).ok, true); assert.equal(received.profileRole, 'Activo');
});
test('session hydration, guests and alias IDs cannot write or choose another actor', async () => {
  let writes = 0;
  const fixture = setup({ blocks: { blockUser: async () => { writes++; return true; } } });
  for (const state of [
    { ...memberSession(), loading: true },
    { ...memberSession(), authReady: false },
    { ...memberSession(), user: { ...USER, isGuest: true } },
    { ...memberSession(), user: null },
    { ...memberSession(), sessionKey: null },
    { ...memberSession(), user: { ...USER, uid: 'other' } },
  ]) {
    fixture.setState(state); assert.equal(fixture.ports.safety.getCapabilities().canBlock, false);
    failure(await fixture.ports.safety.block({ personId: 'peer-1' }));
  }
  fixture.setState(memberSession());
  failure(await fixture.ports.safety.block({ personId: 'me' }), 'INVALID_INPUT');
  failure(await fixture.ports.safety.block({ personId: 'peer-1', blockerId: 'other' }), 'INVALID_INPUT');
  assert.equal(writes, 0);
});
test('pending mutation rejects a second invocation and session changes discard the returned data', async () => {
  const deferredWrite = deferred(); let count = 0;
  const fixture = setup({ blocks: { blockUser: () => { count++; return deferredWrite.promise; } } });
  const first = fixture.ports.safety.block({ personId: 'peer-1' });
  failure(await fixture.ports.safety.block({ personId: 'peer-1' }), 'BUSY');
  fixture.setState({ ...memberSession(), sessionKey: 'new-login' });
  deferredWrite.resolve(true); failure(await first, 'SESSION_CHANGED'); assert.equal(count, 1);
});
test('profile projection is private-safe; unsupported patches fail without touching source', async () => {
  const updates = [];
  const { ports } = setup({ auth: { updateProfile: async (patch) => { updates.push(patch); return true; } } });
  const own = await ports.profile.getOwn(); assert.equal(own.ok, true); assert.equal('email' in own.data, false);
  for (const input of [{ role: 'admin' }, { verified: true }, { isPremium: true }, { description: 'ignored today' }, { profileVisible: false }, { phone: 'private' }, { avatar: 'https://arbitrary.test/a' }, { age: 17 }, { bio: 'x'.repeat(801) }, {}]) failure(await ports.profile.updateOwn(input), 'INVALID_INPUT');
  assert.equal(updates.length, 0);
  assert.equal((await ports.profile.updateOwn({ username: 'New', bio: null, age: 25 })).ok, true);
  assert.deepEqual(updates, [{ username: 'New', bio: null, age: 25 }]);
});
test('profile provider false is not saved', async () => {
  const { ports } = setup({ auth: { updateProfile: async () => false } });
  failure(await ports.profile.updateOwn({ bio: 'hello' }), 'NOT_CONFIRMED');
});
test('avatar upload uses the actor and an opaque handle; profile changes only after explicit setAvatar', async () => {
  const calls = [];
  const fixture = setup({ media: { uploadProfilePhotoToSupabase: async (...args) => { calls.push(args); return AVATAR; } }, auth: { updateProfile: async (patch) => { calls.push(patch); return true; } } });
  const result = await fixture.ports.media.uploadAvatar({ file: FILE });
  assert.equal(result.ok, true); assert.deepEqual(Object.keys(result.data), ['ref', 'url', 'mimeType', 'size']);
  assert.equal(calls.length, 1); assert.equal(calls[0][1], 'actor-1');
  assert.equal((await fixture.ports.profile.setAvatar({ mediaRef: result.data.ref })).ok, true);
  assert.deepEqual(calls[1], { avatar: AVATAR.url });
  fixture.setState({ ...memberSession(), sessionKey: 'other-login' });
  failure(await fixture.ports.profile.setAvatar({ mediaRef: result.data.ref }), 'FORBIDDEN');
});
test('invalid files and false storage confirmation do not produce uploaded media', async () => {
  for (const file of [{ ...FILE, type: 'image/heic' }, { ...FILE, size: 0 }, { ...FILE, size: 11 * 1024 * 1024 }]) {
    let calls = 0; const { ports } = setup({ media: { uploadProfilePhotoToSupabase: async () => { calls++; return AVATAR; } } });
    failure(await ports.media.uploadAvatar({ file }), 'INVALID_INPUT'); assert.equal(calls, 0);
  }
  for (const raw of [undefined, false, { error: 'secret' }, { ...AVATAR, url: 'blob:fake' }, { ...AVATAR, size: 90000 }, { ...AVATAR, path: 'other-user/file' }]) {
    const { ports } = setup({ media: { uploadProfilePhotoToSupabase: async () => raw } });
    failure(await ports.media.uploadAvatar({ file: FILE }));
  }
});
test('image validation requires both real validation and explicit valid=true', async () => {
  const { ports } = setup({ media: { validateSupabaseImage: () => ({ valid: true }) } });
  assert.deepEqual(await ports.media.validateImage({ file: FILE }), { ok: true, data: { valid: true, mimeType: FILE.type, size: FILE.size } });
  const bad = setup({ media: { validateSupabaseImage: () => ({ valid: false, error: 'private error' }) } });
  failure(await bad.ports.media.validateImage({ file: FILE }));
});
test('favorites keep actor and profile IDs separate; missing success marker fails', async () => {
  const calls = [];
  const { ports } = setup({ favorites: {
    getFavorites: async (id) => { calls.push(id); return [{ profile_id: 'peer-1', created_at: null }]; },
    addToFavorites: async (...args) => { calls.push(args); return { success: true }; }, removeFromFavorites: async () => ({ success: false }),
  } });
  assert.deepEqual((await ports.people.getFavorites()).data, [{ personId: 'peer-1', createdAt: null }]);
  assert.equal((await ports.people.addFavorite({ personId: 'peer-1' })).ok, true);
  assert.deepEqual(calls, ['actor-1', ['actor-1', 'peer-1']]);
  failure(await ports.people.removeFavorite({ personId: 'peer-1' }), 'NOT_CONFIRMED');
});
test('Baul reads are limited; adding interest requires liked=true and never opens a chat', async () => {
  const calls = [];
  const { ports } = setup({ baul: {
    obtenerTarjetasRecientes: async (...args) => { calls.push(args); return [{ id: 'peer-1', nombre: 'Peer', edad: null, estaOnline: true }]; },
    darLike: async (id) => { calls.push(id); return { success: true, liked: true, isMatch: true, matchKey: 'server-key' }; },
    quitarLike: async () => ({ success: true, liked: false, isMatch: false, matchKey: null }),
  } });
  const cards = await ports.people.listBaulCards({ limit: 10 }); assert.equal(cards.data[0].presence, 'unknown');
  const result = await ports.people.addBaulInterest({ personId: 'peer-1' });
  assert.deepEqual(result, { ok: true, data: { personId: 'peer-1', domain: 'baul', interested: true, matched: true, matchId: 'server-key' } });
  assert.deepEqual(calls, [['actor-1', 10], 'peer-1']);
  failure(await ports.people.setBaulInterest({ personId: 'peer-1', interested: false }), 'UNOBSERVABLE_READ');
  assert.equal(ports.people.getCapabilities().canRemoveBaulInterest, false);
  assert.equal(ports.people.getCapabilities().canSetPersonInterest, false);
});
test('Baul mismatching response cannot confirm requested mutation', async () => {
  const { ports } = setup({ baul: { darLike: async () => ({ success: true, liked: false, isMatch: false }) } });
  failure(await ports.people.addBaulInterest({ personId: 'peer-1' }), 'NOT_CONFIRMED');
});
test('READY A13: block and unblock confirm true from the existing source', async () => {
  const calls = [];
  const { ports } = setup({ blocks: { blockUser: async (...args) => { calls.push(args); return true; }, unblockUser: async (...args) => { calls.push(args); return true; } } });
  assert.equal(ports.safety.getCapabilities().canBlock, true);
  assert.equal((await ports.safety.block({ personId: 'peer-1', reason: 'reason' })).ok, true);
  assert.equal((await ports.safety.unblock({ personId: 'peer-1' })).ok, true);
  assert.deepEqual(calls, [['actor-1', 'peer-1', { reason: 'reason' }], ['actor-1', 'peer-1']]);
});
test('READY A13: report payloads never put content ID in the user FK', async () => {
  const calls = [];
  const { ports } = setup({ reports: { createReport: async (payload) => { calls.push(payload); return 'server-report-id'; } } });
  for (const type of ['user', 'public-message', 'private-message']) {
    const result = await ports.safety.report({ targetType: type, targetId: type === 'user' ? 'peer-1' : 'content-id', personId: 'peer-1', reason: 'spam', details: 'Real context' });
    assert.deepEqual(result, { ok: true, data: { id: 'server-report-id', status: 'open' } });
  }
  assert.ok(calls.every((p) => p.reportedUserId === 'peer-1' && !('targetId' in p) && !('reporterId' in p)));
  assert.equal(calls[1].messageId, 'content-id'); assert.equal(calls[2].privateMessageId, 'content-id');
  for (const targetType of ['opin', 'photo', 'esencia', 'profile-comment']) failure(await ports.safety.report({ targetType, targetId: 'content-id', personId: 'peer-1', reason: 'spam' }), 'UNSUPPORTED');
  failure(await ports.safety.report({ targetType: 'user', targetId: 'peer-1', reason: 'spam', evidence: FILE }), 'INVALID_INPUT');
  assert.equal(calls.length, 3);
});
test('READY A13: own report listing has no private reporter fields; errors remain failures', async () => {
  const { ports } = setup({ reports: { getUserReports: async (id) => { assert.equal(id, 'actor-1'); return [{ id: 'r', reporterId: 'secret', status: 'open' }]; } } });
  assert.equal((await ports.safety.listOwnReports()).ok, true);
  assert.equal('reporterId' in (await ports.safety.listOwnReports()).data[0], false);
  const broken = setup({ reports: { getUserReports: async () => { throw new Error('SQL secrets'); } } });
  const result = await broken.ports.safety.listOwnReports(); failure(result, 'SERVICE_ERROR'); assert.ok(!result.message.includes('SQL'));
});
test('activity verification is not selfie and null is not an unverified person', async () => {
  const { ports } = setup({ verification: { getUserVerificationStatus: async () => ({ verified: false, consecutiveDays: 3 }) } });
  assert.deepEqual((await ports.security.getActivityVerification()).data, { kind: 'activity', verified: false, consecutiveDays: 3 });
  assert.equal(ports.security.getCapabilities().hasIdentityVerification, false);
  const broken = setup({ verification: { getUserVerificationStatus: async () => null } });
  failure(await broken.ports.security.getActivityVerification(), 'UNOBSERVABLE_READ');
});
test('esencias invoke the real service with session author and propagate returned identity', async () => {
  let args;
  const { ports } = setup({ esencias: { createEsencia: async (...values) => { args = values; return ESENCIA; } } });
  assert.equal((await ports.ahora.createEsencia({ body: 'Hola mundo' })).ok, true);
  assert.deepEqual(args, ['actor-1', USER.username, USER.avatar, 'Hola mundo']);
  failure(await ports.ahora.createEsencia({ body: 'ok' }), 'INVALID_INPUT');
});
test('cached Esencias emissions cannot turn source errors into an empty success', async () => {
  let starts = 0;
  const { ports } = setup({ esencias: { subscribeToActiveEsencias: () => { starts++; return () => {}; } } });
  failure(await ports.ahora.watchEsencias(() => {}), 'UNOBSERVABLE_READ');
  assert.equal(ports.ahora.getCapabilities().canWatchEsencias, false);
  assert.equal(starts, 0);
});
test('navigation describes destinations only, with no route or policy mutation', async () => {
  const { ports } = setup();
  assert.deepEqual(await ports.navigation.intent({ destination: 'profile', entityId: 'peer-1' }), { ok: true, data: { destination: 'profile', entityId: 'peer-1' } });
  for (const input of [{ destination: 'https://evil.test' }, { destination: 'profile', entityId: 'me' }, { destination: 'landing', entityId: 'anything' }, { destination: 'admin', role: 'moderator' }]) failure(await ports.navigation.intent(input), 'INVALID_INPUT');
});
test('theme read is source state; existing void toggle is not acknowledged as saved', async () => {
  const { ports } = setup({ theme: { getSnapshot: () => ({ theme: 'dark' }) } });
  assert.deepEqual((await ports.navigation.getTheme()).data, { theme: 'dark', persistsDarkOnReload: false });
  assert.equal(ports.navigation.getCapabilities().canToggleTheme, false);
});
test('READY A19: native install accepted does not assert installed; a prompt is consumed once', async () => {
  let isInstalled = false, count = 0;
  const event = { prompt: async () => { count++; }, userChoice: Promise.resolve({ outcome: 'accepted' }) };
  const { ports } = setup({ install: { getPromptEvent: () => event, isInstalled: () => isInstalled } });
  assert.equal(ports.install.getCapabilities().canPrompt, true);
  assert.deepEqual(await ports.install.prompt(), { ok: true, data: { outcome: 'accepted', installed: false } });
  assert.equal(ports.install.getCapabilities().canPrompt, false); failure(await ports.install.prompt(), 'UNSUPPORTED'); assert.equal(count, 1);
  isInstalled = true; assert.deepEqual((await ports.install.getSnapshot()).data, { canPrompt: false, installed: true });
});
test('READY A19: absent/dismissed/rejected native install is honest', async () => {
  const absent = setup({ install: { getPromptEvent: () => null, isInstalled: () => false } });
  assert.equal(absent.ports.install.getCapabilities().canPrompt, false); failure(await absent.ports.install.prompt(), 'UNSUPPORTED');
  const dismissed = setup({ install: { getPromptEvent: () => ({ prompt: async () => {}, userChoice: Promise.resolve({ outcome: 'dismissed' }) }), isInstalled: () => false } });
  assert.equal((await dismissed.ports.install.prompt()).data.outcome, 'dismissed');
  const rejected = setup({ install: { getPromptEvent: () => ({ prompt: async () => { throw new Error('browser secret'); }, userChoice: Promise.resolve({ outcome: 'accepted' }) }), isInstalled: () => false } });
  failure(await rejected.ports.install.prompt(), 'SERVICE_ERROR');
});
test('dispose removes callbacks and capabilities and never authorizes later writes', async () => {
  const { ports } = setup({ blocks: { blockUser: async () => true } });
  ports.dispose(); assert.equal(ports.safety.getCapabilities().canBlock, false);
  failure(await ports.safety.block({ personId: 'peer-1' }), 'DISPOSED');
});

test('dispose discards pending upload confirmation and never retains a media handle', async () => {
  const task = deferred();
  const { ports } = setup({ media: { uploadProfilePhotoToSupabase: () => task.promise }, auth: { updateProfile: async () => true } });
  const pending = ports.media.uploadAvatar({ file: FILE });
  ports.dispose(); task.resolve(AVATAR);
  failure(await pending, 'DISPOSED');
  failure(await ports.profile.setAvatar({ mediaRef: 'upload:1' }), 'DISPOSED');
});
