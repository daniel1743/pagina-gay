import test from 'node:test';
import assert from 'node:assert/strict';
import { loadChat2RealServices, REAL_SERVICE_METHODS } from '../../../src/integration/chat2/realServices.js';
import { createChat2HostBindings } from '../../../src/integration/chat2/index.js';

const loaders = (configuration, keys = []) => ({ configuration: async () => configuration,
  ...Object.fromEntries(Object.keys(REAL_SERVICE_METHODS).map((key) => [key, async () => { keys.push(key); return { [REAL_SERVICE_METHODS[key][0]]: () => true }; }])) });

test('existing configuration must be usable before real service modules are imported', async () => {
  for (const configuration of [{}, { isSupabaseAuthEnabled: () => false, supabase: {} }, { isSupabaseAuthEnabled: () => true, supabase: null }]) {
    const imported = [], result = await loadChat2RealServices(loaders(configuration, imported));
    assert.equal(result.isAvailable(), false); assert.deepEqual(result.modules, {}); assert.equal(imported.length, 0);
  }
});

test('approved modules are loaded once each; one failed import does not invent a fallback', async () => {
  const imported = [], source = loaders({ isSupabaseAuthEnabled: () => true, supabase: {} }, imported);
  source.favorites = async () => { imported.push('favorites'); throw new Error('private resolution path'); };
  const loaded = await loadChat2RealServices(source);
  assert.equal(loaded.isAvailable(), true); assert.equal('favorites' in loaded.modules, false);
  assert.equal(imported.length, 7); assert.equal(new Set(imported).size, 7);
  assert.ok(loaded.modules.media);
});

test('configuration errors and synchronously absent loader are gated, never successful empty reads', async () => {
  const failed = await loadChat2RealServices({ configuration: async () => { throw new Error('private'); } });
  assert.equal(failed.isAvailable(), false);
  const missing = await loadChat2RealServices({ configuration: async () => ({ isSupabaseAuthEnabled: () => true, supabase: {} }) });
  assert.deepEqual(missing.modules, {});
  const host = await createChat2HostBindings({ loadServices: async () => { throw new Error('private file path'); } });
  assert.equal(host.ports.people.getCapabilities().canReadFavorites, false);
  assert.equal((await host.ports.people.getFavorites()).code, 'MISSING_DEPENDENCY');
});
