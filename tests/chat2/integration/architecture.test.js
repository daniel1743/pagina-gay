import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REAL_SERVICE_LOADERS, REAL_SERVICE_METHODS } from '../../../src/integration/chat2/realServices.js';
import { fixture, FILE } from './fixtures.js';
import { ADAPTER_CATALOG, METHOD_CONTRACTS } from '../../../src/contracts/chat2/catalog.js';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const walk = (directory) => readdirSync(path.join(root, directory), { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(`${directory}/${entry.name}`) : [`${directory}/${entry.name}`]);
const files = ['src/integration/chat2', 'src/bridges/chat2'].flatMap(walk);

test('each real loader names an existing module and each bound business method is actually exported there', () => {
  for (const [name, loader] of Object.entries(REAL_SERVICE_LOADERS)) {
    const specifier = loader.toString().match(/import\(['"]([^'"]+)['"]\)/)?.[1]; assert.ok(specifier, name);
    const file = path.posix.normalize(path.posix.join('src/integration/chat2', specifier));
    assert.ok(existsSync(path.join(root, file)), file);
    if (name === 'configuration') {
      assert.match(read(file), /export const isSupabaseAuthEnabled\s*=/);
      continue;
    }
    for (const method of REAL_SERVICE_METHODS[name]) assert.match(read(file), new RegExp(`export\\s+(?:const|(?:async\\s+)?function)\\s+${method}\\b`), `${file}: ${method}`);
  }
});

test('new host/bridges contain no SDK/query/transport, browser listeners, storage or presentation implementation', () => {
  for (const file of files) {
    const source = read(file);
    assert.doesNotMatch(source, /(?:from\s*['"]|import\s*\(['"])(?:@supabase\/|firebase\/|react['"])/, file);
    assert.doesNotMatch(source, /\b(?:fetch|XMLHttpRequest|WebSocket|createClient|initializeApp|setTimeout|setInterval)\s*\(/, file);
    assert.doesNotMatch(source, /\.(?:from|rpc|channel|insert|upsert|update|addEventListener|removeEventListener)\s*\(/, file);
    assert.doesNotMatch(source, /\b(?:localStorage|sessionStorage|indexedDB|import\.meta\.env|process\.env)\b/, file);
    assert.doesNotMatch(source, /\b(?:BrowserRouter|createContext|useState|useEffect|heartbeat)\s*\(/, file);
    const specifiers = [...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
    for (const specifier of specifiers) assert.ok(specifier.includes('chat2/') || specifier.startsWith('./'), `${file}: ${specifier}`);
  }
});

test('namespace imports are narrowed to the permitted real methods, never pending private/notifications APIs', () => {
  assert.deepEqual(REAL_SERVICE_METHODS.favorites, ['getFavorites', 'addToFavorites', 'removeFromFavorites']);
  assert.deepEqual(REAL_SERVICE_METHODS.esencias, ['createEsencia']);
  const names = Object.values(REAL_SERVICE_METHODS).flat().join(' ');
  assert.doesNotMatch(names, /subscribe|sendMessage|createConversation|respondToPrivate|quitarLike|recordUserConnection|updateReportStatus/);
});

test('presentation results and capabilities contain no storage metadata, config, SDK or privileged auth data', async () => {
  const { host } = await fixture();
  const results = await Promise.all([host.ports.auth.getSnapshot(), host.ports.profile.getOwn(), host.ports.people.listBaulCards(), host.ports.people.getFavorites(), host.ports.safety.listOwnReports(), host.ports.media.uploadAvatar({ file: FILE })]);
  const forbidden = new Set(['bucket', 'path', 'mediaBucket', 'mediaPath', 'supabase', 'modules', 'services', 'isAvailable', '_authProvider', 'email', 'phone', 'role', 'sessionKey', 'access_token']);
  const check = (value) => {
    if (!value || typeof value !== 'object') return;
    for (const [key, nested] of Object.entries(value)) { assert.equal(forbidden.has(key), false, key); check(nested); }
  };
  results.forEach(check);
  for (const port of Object.values(host.ports).filter((value) => typeof value === 'object')) check(port.getCapabilities());
});

test('the five host handoff documents cover all adapters, callback sources, flags and blocked reasons', () => {
  const documents = ['CHAT2_HOST_BINDING_MATRIX.md', 'CHAT2_REAL_BINDING_CAPABILITY_MATRIX.md', 'CHAT2_HOST_COMPOSITION_REFERENCE.md', 'CHAT2_LOVABLE_BINDING_HANDOFF.md', 'CHAT2_HOST_BINDING_REPORT.md'];
  for (const file of documents) assert.ok(read(file).length > 500, file);
  const matrix = read(documents[0]), flags = read(documents[1]);
  for (const row of ADAPTER_CATALOG) assert.ok(matrix.includes(row.id), row.id);
  for (const row of METHOD_CONTRACTS) {
    const callback = row.port+'.'+row.name;
    assert.ok(flags.includes(row.capability), row.capability);
    assert.ok(flags.includes(callback), callback);
    if (row.blocked) assert.ok(flags.includes(row.confirmation), callback);
    else assert.ok(matrix.includes(callback), callback);
  }
});
