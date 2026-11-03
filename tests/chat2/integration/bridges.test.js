import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, deferred } from './fixtures.js';
import { createChat2HostBindings } from '../../../src/integration/chat2/index.js';

test('theme reads the current canonical value, exposes no writer and does not promise dark persistence', async () => {
  const f = await fixture({ theme: { theme: 'light', toggleTheme: () => { throw new Error('must not toggle'); } } });
  assert.deepEqual((await f.host.ports.navigation.getTheme()).data, { theme: 'light', persistsDarkOnReload: false });
  f.setTheme({ theme: 'dark' });
  assert.equal((await f.host.ports.navigation.getTheme()).data.theme, 'dark');
  assert.equal(f.host.ports.navigation.getCapabilities().canToggleTheme, false);
  assert.equal((await f.host.ports.navigation.toggleTheme()).code, 'UNSUPPORTED');
});

test('missing or invalid theme/PWA sources remain unavailable without fabricated fallback', async () => {
  const host = await createChat2HostBindings({ loadServices: async () => ({}) });
  assert.equal(host.ports.navigation.getCapabilities().canReadTheme, false);
  assert.equal(host.ports.install.getCapabilities().canReadInstallState, false);
  assert.equal((await host.ports.install.getSnapshot()).code, 'MISSING_DEPENDENCY');
  const f = await fixture({ theme: { theme: 'invented' }, pwa: { isInstalled: 'yes', deferredPrompt: null } });
  assert.equal(f.host.ports.navigation.getCapabilities().canReadTheme, false);
  assert.equal(f.host.ports.install.getCapabilities().canReadInstallState, false);
});

test('native prompt is forwarded exactly once, accepted is not installed, signal remains authoritative', async () => {
  let prompted = 0;
  const event = { prompt: async () => { prompted++; }, userChoice: Promise.resolve({ outcome: 'accepted' }) };
  const f = await fixture({ pwa: { deferredPrompt: event, isInstalled: false } });
  assert.equal(f.host.ports.install.getCapabilities().canPrompt, true);
  assert.deepEqual(await f.host.ports.install.prompt(), { ok: true, data: { outcome: 'accepted', installed: false } });
  assert.equal(f.host.ports.install.getCapabilities().canPrompt, false);
  assert.equal((await f.host.ports.install.prompt()).code, 'UNSUPPORTED'); assert.equal(prompted, 1);
  f.setPwa({ deferredPrompt: null, isInstalled: true });
  assert.deepEqual((await f.host.ports.install.getSnapshot()).data, { canPrompt: false, installed: true });
});

test('PWA absent event, dismissal, browser rejection and unconfirmed choice are distinct', async () => {
  const absent = await fixture({ pwa: { deferredPrompt: null, isInstalled: false } });
  assert.equal(absent.host.ports.install.getCapabilities().canReadInstallState, true);
  assert.equal(absent.host.ports.install.getCapabilities().canPrompt, false);
  for (const outcome of ['dismissed', 'invented']) {
    const f = await fixture({ pwa: { isInstalled: false, deferredPrompt: { prompt: async () => {}, userChoice: Promise.resolve({ outcome }) } } });
    const result = await f.host.ports.install.prompt();
    assert.equal(result.ok, outcome === 'dismissed');
  }
  const rejected = await fixture({ pwa: { isInstalled: false, deferredPrompt: { prompt: async () => { throw new Error('private browser error'); }, userChoice: Promise.resolve({ outcome: 'accepted' }) } } });
  const result = await rejected.host.ports.install.prompt(); assert.equal(result.code, 'SERVICE_ERROR'); assert.equal(result.message.includes('private'), false);
});

test('disposing while the native prompt is pending ignores its eventual acceptance', async () => {
  const choice = deferred();
  const f = await fixture({ pwa: { isInstalled: false, deferredPrompt: { prompt: async () => {}, userChoice: choice.promise } } });
  const pending = f.host.ports.install.prompt(); f.host.dispose(); choice.resolve({ outcome: 'accepted' });
  assert.equal((await pending).code, 'DISPOSED');
});
