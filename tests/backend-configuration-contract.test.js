import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AUTH_PROVIDER_VALUES,
  DEFAULT_AUTH_PROVIDER,
  AUTH_PROVIDER_INVALID,
  AUTH_PROVIDER_UNSET,
  buildAuthProviderWarning,
  describeAuthProvider,
  normalizeAuthProvider,
} from '../src/config/authProvider.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(root, relativePath), 'utf8');

/** Flags declaradas en los .env locales pero con 0 consumidores reales (CH-01 A4). */
const DEPRECATED_FLAGS = [
  'VITE_USE_SUPABASE_AUTH',
  'VITE_DATA_BACKEND',
  'VITE_USE_SUPABASE_CHAT',
  'VITE_USE_SUPABASE_OPIN',
  'VITE_CHACTIVO_IDENTITY_SOURCE',
  'VITE_CHACTIVO_PUBLIC_CHAT_SOURCE',
  'VITE_CHACTIVO_PUBLIC_CHAT_WRITE_SOURCE',
  'VITE_SUPABASE_AUTH_BRIDGE_ENABLED',
];

const collectSourceFiles = (dir) => {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...collectSourceFiles(full));
    else if (/\.(js|jsx)$/.test(entry)) out.push(full);
  }
  return out;
};

const srcRoot = path.join(root, 'src');
const sourceFiles = collectSourceFiles(srcRoot);
const relativeOf = (full) => path.relative(root, full).split(path.sep).join('/');

describe('contrato de configuración de backend (CH-01 A4)', () => {
  it('el dominio de VITE_AUTH_PROVIDER es exactamente firebase|supabase', () => {
    expect(AUTH_PROVIDER_VALUES).toEqual(['firebase', 'supabase']);
    expect(DEFAULT_AUTH_PROVIDER).toBe('firebase');
  });

  it('normaliza valores válidos tolerando mayúsculas y espacios', () => {
    expect(normalizeAuthProvider('supabase')).toBe('supabase');
    expect(normalizeAuthProvider('  SUPABASE  ')).toBe('supabase');
    expect(normalizeAuthProvider('Firebase')).toBe('firebase');
  });

  it('rechaza cualquier valor fuera del dominio y cae al default de forma visible', () => {
    for (const invalid of ['supa', 'Supabase!', '1', 'true', 'firebasee', 'postgres']) {
      expect(normalizeAuthProvider(invalid)).toBeNull();
      const diagnostics = describeAuthProvider(invalid);
      expect(diagnostics.invalid).toBe(true);
      expect(diagnostics.reason).toBe(AUTH_PROVIDER_INVALID);
      expect(diagnostics.provider).toBe(DEFAULT_AUTH_PROVIDER);
      expect(buildAuthProviderWarning(diagnostics)).toContain('no es un valor válido');
    }
  });

  it('declara el estado del selector: no declarado usa el default', () => {
    const unset = describeAuthProvider(undefined);
    expect(unset.declared).toBe(false);
    expect(unset.invalid).toBe(false);
    expect(unset.reason).toBe(AUTH_PROVIDER_UNSET);
    expect(unset.provider).toBe(DEFAULT_AUTH_PROVIDER);
  });

  it('el valor efectivo del entorno es válido o no está declarado (sin fallback silencioso)', () => {
    const live = describeAuthProvider(import.meta.env.VITE_AUTH_PROVIDER);
    expect(live.invalid).toBe(false);
    expect(AUTH_PROVIDER_VALUES).toContain(live.provider);
  });

  it('sólo src/config/supabase.js lee VITE_AUTH_PROVIDER', () => {
    const readers = sourceFiles
      .filter((file) => /import\.meta\.env\.VITE_AUTH_PROVIDER/.test(readFileSync(file, 'utf8')))
      .map(relativeOf);
    expect(readers).toEqual(['src/config/supabase.js']);
  });

  it('ninguna variable deprecated tiene lectores en src/', () => {
    const offenders = [];
    for (const file of sourceFiles) {
      const content = readFileSync(file, 'utf8');
      for (const flag of DEPRECATED_FLAGS) {
        const accessPattern = new RegExp(
          `(?:import\\.meta\\.env|process\\.env|\\benv)\\s*[.\\[]\\s*['"]?${flag}`
        );
        if (accessPattern.test(content)) offenders.push(`${relativeOf(file)} → ${flag}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('el documento canónico lista las variables efectivas y las deprecated', () => {
    const doc = read('docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md');
    expect(doc).toContain('VITE_AUTH_PROVIDER');
    expect(doc).toContain('VITE_ENABLE_SUPABASE');
    expect(doc).toContain('EFECTIVAS');
    expect(doc).toContain('DEPRECATED');
    for (const flag of DEPRECATED_FLAGS) expect(doc).toContain(flag);
  });

  it('la plantilla .env.example no promete variables que el runtime no lee', () => {
    const template = read('.env.example');
    expect(template).toContain('VITE_AUTH_PROVIDER=firebase');
    expect(template).toContain('VITE_ENABLE_SUPABASE=false');
    expect(template).toContain('docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md');
    // Cada flag deprecated sólo puede aparecer comentada en la plantilla.
    for (const flag of DEPRECATED_FLAGS) {
      const activeAssignment = new RegExp(`^${flag}\\s*=`, 'm');
      expect(activeAssignment.test(template)).toBe(false);
    }
  });
});
