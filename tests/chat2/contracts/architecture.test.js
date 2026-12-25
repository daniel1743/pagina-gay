import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ADAPTER_CATALOG, METHOD_CONTRACTS } from '../../../src/contracts/chat2/catalog.js';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const walk = (directory) => readdirSync(path.join(root, directory), { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? walk(`${directory}/${entry.name}`) : [`${directory}/${entry.name}`]);
const runtimeFiles = ['src/adapters/chat2', 'src/controllers/chat2', 'src/viewmodels/chat2', 'src/contracts/chat2'].flatMap(walk);

test('CHAT2 runtime has no SDK, transport, persistence, backend selector, timers or UI imports', () => {
  for (const file of runtimeFiles) {
    assert.ok(file.endsWith('.js'), file);
    const source = read(file);
    assert.doesNotMatch(source, /\b(?:fetch|XMLHttpRequest|WebSocket|setTimeout|setInterval|createClient|initializeApp)\s*\(/, file);
    assert.doesNotMatch(source, /\b(?:localStorage|sessionStorage|indexedDB|process\.env|import\.meta\.env)\b/, file);
    assert.doesNotMatch(source, /\b(?:isSupabase\w*Enabled|isFirebase\w*Enabled)\s*\(/, file);
    assert.doesNotMatch(source, /\.(?:from|rpc|channel|insert|upsert|update)\s*\(/, file);
    assert.doesNotMatch(source, /\b(?:require|import)\s*\(/, file);
    const imports = [...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
    for (const specifier of imports) {
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
      assert.ok(runtimeFiles.includes(resolved) || resolved === 'src/config/profileRoles.js', `${file}: ${specifier}`);
      assert.doesNotMatch(specifier, /(?:supabase|firebase|react|services|components|pages|routing)/i, file);
    }
  }
});

test('documented available methods exist in the named existing service contracts', () => {
  const bindings = {
    auth: 'src/contexts/SupabaseAuthProvider.jsx', esencias: 'src/services/esenciasService.js',
    baul: 'src/services/supabaseBaulService.js', favorites: 'src/services/supabasePrivateChatService.js',
    blocks: 'src/services/blockService.js', reports: 'src/services/reportService.js',
    verification: 'src/services/verificationService.js', media: 'src/services/supabaseMediaService.js',
  };
  for (const row of METHOD_CONTRACTS.filter((contract) => !contract.blocked && bindings[contract.dependency])) {
    const source = read(bindings[row.dependency]);
    assert.match(source, new RegExp(`\\b${row.method}\\b`), `${row.port}.${row.name}: missing existing method`);
  }
  for (const row of ADAPTER_CATALOG) {
    for (const file of row.source.split('; ').filter((value) => value.startsWith('src/'))) assert.ok(existsSync(path.join(root, file)), file);
  }
});

test('all requested handoff documents cover the exported contract and screen lifecycle', () => {
  const files = ['CHAT2_A01_A19_IMPLEMENTATION_STATUS.md', 'CHAT2_FRONTEND_PORTS_REFERENCE.md', 'CHAT2_VIEW_MODEL_REFERENCE.md', 'CHAT2_CAPABILITY_MATRIX.md', 'CHAT2_LOVABLE_CALLBACK_CONTRACT.md', 'CHAT2_BLOCKED_FUNCTIONS.md', 'CHAT2_INTEGRATION_LAYER_REPORT.md'];
  for (const file of files) assert.ok(read(file).length > 100, file);
  const status = read(files[0]), ports = read(files[1]), capabilities = read(files[3]);
  for (const row of ADAPTER_CATALOG) assert.ok(status.includes(row.id) && status.includes(row.status), row.id);
  for (const row of METHOD_CONTRACTS) {
    assert.ok(ports.includes(`${row.port}.${row.name}`), `${row.port}.${row.name}`);
    assert.ok(capabilities.includes(row.capability), row.capability);
  }
  const screens = read(files[4]);
  for (const term of ['Props', 'Callbacks', 'Carga', 'Error', 'Vacío', 'Capabilities', 'No soportado', 'Intención']) assert.ok(screens.includes(term), term);
});
