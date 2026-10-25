#!/usr/bin/env node
/**
 * Chactivo build/CI secret guard.
 * Fails the build when a private provider credential or a client-exposed
 * provider variable name is found in source, public assets or build output.
 * Never prints the matched value: only path, line and SHA-256 prefix.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = process.cwd();
const DEFAULT_TARGETS = ['dist', 'public', 'src', 'v2-integration/approved/src'];
const SKIP_DIRS = new Set(['node_modules', '.git', '.output', '.wrangler', '__pycache__', '.vite']);
const TEXT_EXT = new Set(['.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.json', '.html', '.css',
  '.map', '.md', '.txt', '.sql', '.yml', '.yaml', '.toml', '.env', '.sh', '.svg', '.xml']);

const VALUE_PATTERNS = [
  ['openai_project', /sk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{20,}/g],
  ['openai_legacy', /sk-[A-Za-z0-9]{32,}/g],
  ['deepseek_hex32', /sk-[a-f0-9]{32}/g],
  ['anthropic', /sk-ant-[A-Za-z0-9_-]{20,}/g],
];
const NAME_PATTERN = /VITE_[A-Z0-9_]*(OPENAI|DEEPSEEK|QWEN|DASHSCOPE)[A-Z0-9_]*\s*=/;
const PROVIDER_ENDPOINT_PATTERN = /api\.openai\.com|api\.deepseek\.com|dashscope\.aliyuncs\.com/;
const JWT_PATTERN = /eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;

function jwtRole(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(Buffer.from(payload, 'base64').toString('utf8'));
    return typeof decoded?.role === 'string' ? decoded.role : null;
  } catch {
    return null;
  }
}

const failures = [];

function walk(dir) {
  let entries;
  try { entries = readdirSync(dir); } catch { return; }
  for (const name of entries) {
    const full = join(dir, name);
    let st;
    try { st = statSync(full); } catch { continue; }
    if (st.isDirectory()) {
      if (!SKIP_DIRS.has(name)) walk(full);
      continue;
    }
    const ext = extname(name).toLowerCase();
    if (!TEXT_EXT.has(ext) && !name.toLowerCase().startsWith('.env')) continue;
    if (st.size > 12_000_000) continue;
    const data = readFileSync(full, 'utf8');
    const rel = relative(ROOT, full).replace(/\\/g, '/');
    const lines = data.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      for (const [kind, rx] of VALUE_PATTERNS) {
        rx.lastIndex = 0;
        let m;
        while ((m = rx.exec(lines[i])) !== null) {
          failures.push({
            kind, path: rel, line: i + 1,
            sha256: createHash('sha256').update(m[0]).digest('hex'),
          });
        }
      }
      if (NAME_PATTERN.test(lines[i])) {
        failures.push({ kind: 'client_exposed_provider_var', path: rel, line: i + 1, sha256: null });
      }
      if (PROVIDER_ENDPOINT_PATTERN.test(lines[i])) {
        failures.push({ kind: 'direct_provider_endpoint', path: rel, line: i + 1, sha256: null });
      }
      for (const match of lines[i].matchAll(JWT_PATTERN)) {
        if (jwtRole(match[0]) === 'service_role') {
          failures.push({ kind: 'service_role_jwt', path: rel, line: i + 1, sha256: null });
        }
      }
    }
  }
}

const targets = process.argv.slice(2).filter((a) => !a.startsWith('--'));
for (const t of (targets.length ? targets : DEFAULT_TARGETS)) walk(join(ROOT, t));

for (const [name, value] of Object.entries(process.env)) {
  if (/^VITE_/i.test(name) && /(OPENAI|DEEPSEEK|QWEN|DASHSCOPE)/i.test(name) && value) {
    failures.push({ kind: 'client_exposed_provider_env', path: '<process.env>', line: 0, name });
  }
}

if (failures.length) {
  console.error('[secret-guard] FAIL: private provider secret or client-exposed provider variable detected');
  for (const f of failures) {
    console.error(JSON.stringify({ kind: f.kind, path: f.path, line: f.line, sha256: f.sha256, name: f.name }));
  }
  process.exit(1);
}
console.log('[secret-guard] PASS: no private provider credentials or VITE_ provider variables found');
