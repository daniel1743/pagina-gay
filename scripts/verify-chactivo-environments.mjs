#!/usr/bin/env node
/**
 * Guardrail de destino Supabase — Chactivo
 * Gate: V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1
 *
 * Regla que impone:
 *   - Todo trabajo QA debe apuntar a `lbabocnkvdxjuddbaarn` y a ningún otro.
 *   - Ningún trabajo QA puede apuntar a Production (`uvggszuvxdrdbaaedqyr`).
 *   - Todo trabajo de Production debe apuntar a Production.
 *
 * No lee ni imprime claves. Sólo refs y URLs públicas.
 *
 * Uso:
 *   node scripts/verify-chactivo-environments.mjs                    # QA, .env.qa-temp.local
 *   node scripts/verify-chactivo-environments.mjs --target PRODUCTION # .env
 *   node scripts/verify-chactivo-environments.mjs --ref <ref|url>
 *
 * Uso desde otro script:
 *   import { assertQaTarget } from './verify-chactivo-environments.mjs';
 *   assertQaTarget(process.env.VITE_SUPABASE_URL); // lanza si el destino no es el QA canónico
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SOT_PATH = path.resolve(HERE, '..', 'CHACTIVO_SUPABASE_ENVIRONMENTS.json');

export class QaTargetError extends Error {
  constructor(code, detail) {
    super(`${code}: ${detail}`);
    this.code = code;
    this.detail = detail;
  }
}

export const loadEnvironments = () => JSON.parse(fs.readFileSync(SOT_PATH, 'utf8'));

/** Extrae la ref de un valor que puede ser una URL, un host o una ref pelada. */
export const extractRef = (value = '') => {
  const raw = String(value).trim().replace(/^["']|["']$/g, '');
  if (!raw) return '';
  const m = raw.match(/([a-z0-9]{10,40})\.supabase\.(co|in)/i);
  if (m) return m[1].toLowerCase();
  return raw.toLowerCase();
};

const isValidRefShape = (ref) => /^[a-z0-9]{20}$/.test(ref);

const isRetired = (envs, ref) =>
  (envs.retired_qa || []).some((r) => r.project_ref === ref);

/**
 * Valida un destino contra la fuente única de verdad.
 * @param {'QA'|'PRODUCTION'} target
 * @param {string} candidate valor crudo (URL, host o ref)
 * @returns {{ref: string, target: string}}
 * @throws {QaTargetError}
 */
export const assertTarget = (target, candidate) => {
  const envs = loadEnvironments();
  const want = String(target || '').toUpperCase();
  const ref = extractRef(candidate);

  if (!ref) throw new QaTargetError('ABORT_NO_TARGET', 'no se indicó ningún proyecto');
  if (!isValidRefShape(ref)) {
    throw new QaTargetError(
      'ABORT_MALFORMED_PROJECT_REF',
      `"${ref}" tiene ${ref.length} caracteres; una ref de Supabase tiene 20`,
    );
  }

  if (want === 'QA') {
    if (ref === envs.production.project_ref) {
      throw new QaTargetError(
        'ABORT_PRODUCTION_TARGET_FOR_QA',
        `${ref} es PRODUCTION_CANONICAL y no puede ser destino de QA`,
      );
    }
    if (ref !== envs.qa.project_ref) {
      const code = isRetired(envs, ref) ? 'ABORT_LEGACY_QA_PROJECT' : 'ABORT_WRONG_QA_PROJECT';
      throw new QaTargetError(
        code,
        `destino QA "${ref}"; el único autorizado es ${envs.qa.project_ref}`,
      );
    }
    return { ref, target: 'QA' };
  }

  if (want === 'PRODUCTION') {
    if (ref !== envs.production.project_ref) {
      throw new QaTargetError(
        'ABORT_WRONG_PRODUCTION_PROJECT',
        `destino Production "${ref}"; el autorizado es ${envs.production.project_ref}`,
      );
    }
    return { ref, target: 'PRODUCTION' };
  }

  throw new QaTargetError('ABORT_UNKNOWN_TARGET', `target "${target}" (use QA o PRODUCTION)`);
};

/** Atajo para scripts de QA. Lanza QaTargetError si el destino no es el QA canónico. */
export const assertQaTarget = (candidate) => assertTarget('QA', candidate);

/* ------------------------------------------------------------------ CLI --- */

const parseArgs = (argv) => {
  const args = { target: 'QA', envFile: null, ref: null };
  const valued = { '--target': 'target', '--env-file': 'envFile', '--ref': 'ref', '--url': 'ref' };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const eq = a.indexOf('=');
    const flag = eq > 0 ? a.slice(0, eq) : a;
    const key = valued[flag];
    if (!key) continue;
    if (eq > 0) args[key] = a.slice(eq + 1);
    else if (i + 1 < argv.length) {
      args[key] = argv[i + 1];
      i += 1;
    }
  }
  return args;
};

const readEnvKey = (file, keys) => {
  if (!fs.existsSync(file)) return { value: '', key: '' };
  const raw = fs.readFileSync(file, 'utf8');
  for (const key of keys) {
    const m = raw.match(new RegExp(`^${key}=(.*)$`, 'm'));
    if (m) return { value: m[1].trim(), key };
  }
  return { value: '', key: '' };
};

const main = () => {
  const args = parseArgs(process.argv.slice(2));
  const envs = loadEnvironments();
  const target = String(args.target || 'QA').toUpperCase();
  const envFile = args.envFile
    || (target === 'PRODUCTION' ? envs.production.env_file : envs.qa.env_file);

  let candidate = args.ref;
  let source = 'argv';
  if (!candidate) {
    const keys = ['VITE_SUPABASE_URL', 'SUPABASE_URL', 'SUPABASE_PROJECT_REF', 'PROJECT_REF'];
    const found = readEnvKey(path.resolve(process.cwd(), envFile), keys);
    candidate = found.value;
    source = found.key ? `${envFile}:${found.key}` : `${envFile} (sin URL)`;
  }

  try {
    const ok = assertTarget(target, candidate);
    console.log(`OK ${ok.target}_TARGET_OK ref=${ok.ref} origen=${source}`);
    console.log(`   canonical=${target === 'QA' ? envs.qa.project_ref : envs.production.project_ref}`);
    return 0;
  } catch (err) {
    if (err instanceof QaTargetError) {
      console.error(`ABORT ${err.code}`);
      console.error(`   ${err.detail}`);
      console.error(`   origen=${source}`);
      return 1;
    }
    throw err;
  }
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main());
}
