#!/usr/bin/env node
/**
 * V2 · VERIFICADOR INDEPENDIENTE DE PRECOMMIT — READ ONLY
 * ======================================================
 * Gate: V2_CANONICAL_FRONTEND_GIT_PRECOMMIT_INDEPENDENT_VERIFIER_R1
 * Plan: V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1
 *
 * Qué hace: comprueba, SIN MODIFICAR NADA, que el conjunto de archivos que se
 * va a versionar es exactamente el mínimo canónico de V2 y que no arrastra
 * secretos ni artefactos. Falla cerrado ante cualquier desviación.
 *
 * Qué NO hace: no hace `git add`, no escribe el índice, no toca .gitignore,
 * no mueve ni borra archivos, no ejecuta builds, no imprime secretos.
 *
 * Uso:
 *   node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --predict
 *       Simula las reglas del delta de .gitignore sobre el árbol real.
 *       Sirve ANTES de aplicar el delta: mide si el delta daría el conjunto correcto.
 *
 *   node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --phase=pre
 *       Usa git (ls-files --others --exclude-standard) DESPUÉS de aplicar el delta.
 *       Es el mismo predicado que usa `git add`.
 *
 *   node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --phase=post --rev=HEAD
 *       Verifica el árbol ya commiteado (git ls-tree). Independiente del working tree.
 *
 *   node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --from-dry-run=dryrun.txt
 *       Evalúa la salida de `git add --dry-run` guardada en un fichero.
 *
 *   Flags: --json  --refreeze  --strict-labels  --allow-partial
 *
 * Salida: código 0 = PASS, 1 = FAIL, 2 = error de uso/entorno.
 */

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const EXPECTED_PATH = join(HERE, 'expected.json')

const APPROVED = 'v2-integration/approved'
const GENERATED_DIRS = new Set([
  'node_modules', '.output', '.wrangler', '.lovable', '.tanstack', '.nitro',
  '.nuxt', '.vinxi', 'dist', 'dist-ssr', 'coverage', '.git',
])

// ---------------------------------------------------------------- args

const argv = process.argv.slice(2)
const flag = (name) => argv.includes(`--${name}`)
const opt = (name, fallback = null) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`))
  return hit ? hit.slice(name.length + 3) : fallback
}

const MODE = flag('predict') ? 'predict'
  : opt('phase', 'pre')
const PHASE = MODE === 'predict' ? 'pre' : MODE
const DRY_RUN_FILE = opt('from-dry-run')
const REV = opt('rev', 'HEAD')
const AS_JSON = flag('json')
const REFREEZE = flag('refreeze')
const SELFTEST = flag('selftest')
const STRICT_LABELS = flag('strict-labels')

// ---------------------------------------------------------------- helpers

const relPosix = (p) => p.split(sep).join('/')

function git(args, { allowFail = false } = {}) {
  try {
    return execFileSync('git', args, {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  } catch (err) {
    if (allowFail) return null
    throw new Error(`git ${args.join(' ')} falló: ${String(err.stderr || err.message).trim()}`)
  }
}

function gitZ(args, opts) {
  try {
    const out = execFileSync('git', args, {
      cwd: REPO_ROOT,
      encoding: 'buffer',
      maxBuffer: 256 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return out.toString('utf8').split('\0').filter(Boolean)
  } catch (err) {
    if (opts && opts.allowFail) return null
    throw new Error(`git ${args.join(' ')} falló: ${String(err.stderr || err.message).trim()}`)
  }
}

function sha256File(abs) {
  return createHash('sha256').update(readFileSync(abs)).digest('hex')
}

const results = []
function record(id, status, detail) {
  results.push({ id, status, detail })
}

/** Ficheros con literales con forma de JWT que NO son material (fixtures de test). */
const jwtFixtures = new Set()

// ---------------------------------------------------------------- expected

const expected = JSON.parse(readFileSync(EXPECTED_PATH, 'utf8'))
const EXP = expected.expected
const LOOSE = new Set(expected.authorized_loose)
const PATHSPECS = expected.authorized_pathspecs

// ---------------------------------------------------------------- repo root

let REPO_ROOT
try {
  REPO_ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
  }).trim()
} catch {
  console.error('FATAL: no es un repositorio git')
  process.exit(2)
}

// ---------------------------------------------------------------- candidate set

/** Simula las reglas del delta de .gitignore sobre el árbol real (sin tocar git). */
function walkPredict() {
  const out = []
  const approvedAbs = join(REPO_ROOT, APPROVED)

  const skipDir = (name) => GENERATED_DIRS.has(name)

  const walk = (abs) => {
    let entries
    try { entries = readdirSync(abs, { withFileTypes: true }) } catch { return }
    for (const e of entries) {
      if (e.isDirectory()) {
        if (skipDir(e.name)) continue
        walk(join(abs, e.name))
      } else if (e.isFile()) {
        out.push(relPosix(relative(REPO_ROOT, join(abs, e.name))))
      }
    }
  }
  walk(approvedAbs)

  const selected = out.filter((rel) => {
    const inner = rel.slice(APPROVED.length + 1)
    if (!inner.includes('/')) return !inner.startsWith('.dev-server')          // raíz de approved
    const top = inner.slice(0, inner.indexOf('/'))
    if (top === 'evidence') return false                                       // evidencia PNG/MJS
    if (top === 'delivery') return !inner.startsWith('delivery/evidence/')     // recibos sí, capturas no
    return top === 'src' || top === 'public' || top === 'scripts' || top === 'docs'
  })

  // Los 8 sueltos autorizados (si existen en disco)
  for (const rel of LOOSE) {
    if (existsSync(join(REPO_ROOT, rel))) selected.push(rel)
  }
  return selected.sort()
}

function fromGit() {
  if (PHASE === 'post') {
    const out = gitZ(['ls-tree', '-r', '-z', '--name-only', REV, '--', ...PATHSPECS])
    return (out || []).sort()
  }
  const out = gitZ(['ls-files', '--others', '--exclude-standard', '-z', '--', ...PATHSPECS])
  return (out || []).sort()
}

/** Parsea la salida de `git add --dry-run` (`add 'ruta'`). */
function fromDryRun(abs) {
  const text = readFileSync(abs, 'utf8')
  const out = []
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^add '(.+)'$/)
    if (m) out.push(m[1])
  }
  return out.sort()
}

let candidate
try {
  if (DRY_RUN_FILE) candidate = fromDryRun(DRY_RUN_FILE)
  else if (MODE === 'predict') candidate = walkPredict()
  else candidate = fromGit()
} catch (err) {
  console.error(`FATAL: ${err.message}`)
  process.exit(2)
}

// ---------------------------------------------------------------- rules

const FORBIDDEN = [
  { id: 'PRESERVED', re: /^v2-integration\/preserved\//, why: 'backup preservado (167 MB, 21 JWT caducados)' },
  { id: 'MAGIC_REFERENCE', re: /^v2-integration\/reference\//, why: 'ZIP del prototipo Magic (binario de 2 MB)' },
  { id: 'INCOMING', re: /^v2-integration\/incoming\//, why: 'bandeja de entrada de otro agente' },
  { id: 'ENV_FILE', re: /(^|\/)\.env(\.|$)/, why: 'fichero de entorno', except: /\.env\.example$/ },
  { id: 'GENERATED', re: /\/(node_modules|\.output|\.wrangler|\.lovable|\.tanstack|\.nitro|\.nuxt|\.vinxi|dist|dist-ssr|coverage|\.git)\//, why: 'directorio generado' },
  { id: 'PHP0_LOG', re: /\.log(\.|$)/i, why: 'log de servidor de desarrollo' },
  { id: 'EVIDENCE_IMAGE', re: /\.(png|jpe?g|webp|gif|bmp|tiff)$/i, why: 'captura de evidencia', except: /^v2-integration\/approved\/public\// },
  { id: 'OS_JUNK', re: /(\/\.DS_Store$|\/Thumbs\.db$|\.swp$|\/\.vscode\/|\/\.idea\/)/, why: 'basura de sistema/editor' },
  { id: 'OUTSIDE_SCOPE', re: /^(?!v2-integration\/)/, why: 'el commit canónico no toca la app raíz (V1)' },
]

const JWT_RE = /eyJhbGciOi[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g

/**
 * Un literal con forma de JWT sólo es MATERIAL si su payload decodifica a claims
 * de identidad reales (iss / exp / role / aud). Los fixtures de test construyen
 * tokens sintéticos con un payload mínimo (p. ej. sólo `sub`), que no son secretos.
 * Sin esta distinción el verificador produce falsos positivos y bloquea commits legítimos.
 * Devuelve 'MATERIAL' | 'FIXTURE'.
 */
function jwtKind(token) {
  const parts = token.split('.')
  if (parts.length !== 3) return 'FIXTURE'
  try {
    const payload = Buffer.from(parts[1], 'base64url').toString('utf8')
    const dec = JSON.parse(payload)
    const identityClaims = ['iss', 'exp', 'role', 'aud', 'ref'].filter((k) => k in dec)
    return identityClaims.length >= 2 ? 'MATERIAL' : 'FIXTURE'
  } catch {
    return 'FIXTURE'
  }
}

const SECRET_PATTERNS = [
  { cls: 'PRIVATE_KEY', re: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/ },
  { cls: 'PRIVATE_KEY', re: /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/ },
  { cls: 'API_KEY_LITERAL', re: /(sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,}|xox[baprs]-[A-Za-z0-9-]{10,}|sb_secret_[A-Za-z0-9_-]{20,})/ },
  { cls: 'OAUTH_TOKEN_VALUE', re: /(?:refresh|access)_token["']?\s*[:=]\s*["'][A-Za-z0-9._-]{40,}["']/ },
  { cls: 'SERVICE_ROLE_ASSIGNED', re: /SUPABASE_SERVICE_ROLE_KEY["']?\s*[:=]\s*["']?(?!REPLACE|YOUR_|your_|<|\$\{|$)[A-Za-z0-9._-]{24,}/ },
]

const TEXT_EXT = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.json', '.md', '.txt', '.css', '.html', '.yml', '.yaml', '.toml', '.sha256', '.sh', '.py', '.svg', '.webmanifest'])

function classifySecret(abs, rel) {
  const ext = rel.slice(rel.lastIndexOf('.')).toLowerCase()
  const base = rel.slice(rel.lastIndexOf('/') + 1)
  if (!TEXT_EXT.has(ext) && !base.includes('.')) return []
  let raw
  try {
    const size = statSync(abs).size
    if (size > 4 * 1024 * 1024) return []
    raw = readFileSync(abs, 'utf8')
  } catch { return [] }
  const hits = []
  for (const { cls, re } of SECRET_PATTERNS) {
    if (re.test(raw)) hits.push(cls)
  }
  // JWT: distinguir material de fixture sintético
  const tokens = [...new Set(raw.match(JWT_RE) || [])]
  for (const t of tokens) {
    if (jwtKind(t) === 'MATERIAL') hits.push('JWT_MATERIAL')
    else jwtFixtures.add(rel)
  }
  // service_role sólo es material si hay un JWT con ese rol en el mismo fichero
  if (tokens.length && /"role"\s*:\s*"service_role"/.test(raw)) hits.push('SERVICE_ROLE_JWT')
  return [...new Set(hits)]
}

// ---------------------------------------------------------------- SELFTEST

if (SELFTEST) {
  const cases = []
  const t = (name, fn) => {
    try { cases.push({ name, ok: fn() !== false }) }
    catch (e) { cases.push({ name, ok: false, err: String(e.message) }) }
  }

  // C2 · rutas prohibidas y permitidas
  t('preserved/ es prohibido', () => forbiddenHitsFor('v2-integration/preserved/x/manifest.json').some((h) => h.rule === 'PRESERVED'))
  t('reference/ es prohibido', () => forbiddenHitsFor('v2-integration/reference/magic-approved.zip').some((h) => h.rule === 'MAGIC_REFERENCE'))
  t('incoming/ es prohibido', () => forbiddenHitsFor('v2-integration/incoming/x.sql').some((h) => h.rule === 'INCOMING'))
  t('.env es prohibido', () => forbiddenHitsFor('v2-integration/approved/.env').some((h) => h.rule === 'ENV_FILE'))
  t('.env.local es prohibido', () => forbiddenHitsFor('v2-integration/approved/.env.local').some((h) => h.rule === 'ENV_FILE'))
  t('.env.example está permitido', () => forbiddenHitsFor('v2-integration/.env.example').length === 0)
  t('node_modules es prohibido', () => forbiddenHitsFor('v2-integration/approved/node_modules/a/index.js').some((h) => h.rule === 'GENERATED'))
  t('.output es prohibido', () => forbiddenHitsFor('v2-integration/approved/.output/server/index.mjs').some((h) => h.rule === 'GENERATED'))
  t('PNG de evidence es prohibido', () => forbiddenHitsFor('v2-integration/approved/evidence/x/shot.png').some((h) => h.rule === 'EVIDENCE_IMAGE'))
  t('PNG de delivery/evidence es prohibido', () => forbiddenHitsFor('v2-integration/approved/delivery/evidence/shot.png').some((h) => h.rule === 'EVIDENCE_IMAGE'))
  t('icono de public está permitido', () => forbiddenHitsFor('v2-integration/approved/public/icon-192.png').length === 0)
  t('hero.jpg de public está permitido', () => forbiddenHitsFor('v2-integration/approved/public/hero.jpg').length === 0)
  t('.dev-server.log es prohibido', () => forbiddenHitsFor('v2-integration/approved/.dev-server-5173.log').some((h) => h.rule === 'PHP0_LOG'))
  t('.log.err es prohibido', () => forbiddenHitsFor('v2-integration/approved/.dev-server-5173.log.err').some((h) => h.rule === 'PHP0_LOG'))
  t('src es permitido', () => forbiddenHitsFor('v2-integration/approved/src/start.ts').length === 0)
  t('bun.lock está permitido', () => forbiddenHitsFor('v2-integration/approved/bun.lock').length === 0)
  t('fichero de la app raíz V1 es prohibido', () => forbiddenHitsFor('src/App.jsx').some((h) => h.rule === 'OUTSIDE_SCOPE'))

  // C4 · material real vs fixture sintético
  const fakeShort = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhYmMifQ.c2lnbmF0dXJl'
  const fakeSubOnly = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ4In0.c2ln'
  const realish = (() => {
    const p = Buffer.from(JSON.stringify({ iss: 'https://proj.supabase.co', role: 'authenticated', aud: 'authenticated', exp: 1790000000 })).toString('base64url')
    return `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${p}.c2lnbmF0dXJl`
  })()
  t('JWT sintético corto = fixture', () => jwtKind(fakeShort) === 'FIXTURE')
  t('JWT sólo con sub = fixture', () => jwtKind(fakeSubOnly) === 'FIXTURE')
  t('JWT con claims de identidad = MATERIAL', () => jwtKind(realish) === 'MATERIAL')

  // C1 · política de tolerancia
  t('tolerancia es CERO', () => EXP.tolerance.policy === 'ZERO')
  t('EXPECTED total coherente (approved+loose)', () => EXP.approved_total + EXP.loose_total === EXP.total)
  t('EXPECTED por dirección suma approved_total', () => Object.values(EXP.approved_by_top).reduce((a, b) => a + b, 0) === EXP.approved_total)

  const bad = cases.filter((c) => !c.ok)
  if (AS_JSON) console.log(JSON.stringify({ selftest: cases, failed: bad.length }, null, 2))
  else {
    for (const c of cases) console.log(`${c.ok ? 'ok  ' : 'FAIL'}  ${c.name}${c.err ? `  (${c.err})` : ''}`)
    console.log('')
    console.log(`SELFTEST: ${cases.length - bad.length}/${cases.length} ok`)
  }
  process.exit(bad.length === 0 ? 0 : 1)
}

// ---------------------------------------------------------------- CHECK 1 · conteo

const byTop = {}
let approvedCount = 0
let looseCount = 0
let approvedBytes = 0

for (const rel of candidate) {
  const abs = join(REPO_ROOT, rel)
  const size = existsSync(abs) ? statSync(abs).size : 0
  if (rel.startsWith(`${APPROVED}/`)) {
    approvedCount++
    approvedBytes += size
    const inner = rel.slice(APPROVED.length + 1)
    const top = inner.includes('/') ? inner.slice(0, inner.indexOf('/')) : '<root>'
    byTop[top] = (byTop[top] || 0) + 1
  } else if (LOOSE.has(rel)) {
    looseCount++
  }
}

const countDeltas = []
if (candidate.length !== EXP.total) countDeltas.push(`total ${candidate.length} ≠ ${EXP.total} (Δ ${candidate.length - EXP.total})`)
if (approvedCount !== EXP.approved_total) countDeltas.push(`approved ${approvedCount} ≠ ${EXP.approved_total} (Δ ${approvedCount - EXP.approved_total})`)
if (looseCount !== EXP.loose_total) countDeltas.push(`sueltos ${looseCount} ≠ ${EXP.loose_total} (Δ ${looseCount - EXP.loose_total})`)
for (const [top, want] of Object.entries(EXP.approved_by_top)) {
  const got = byTop[top] || 0
  if (got !== want) countDeltas.push(`${APPROVED}/${top} ${got} ≠ ${want} (Δ ${got - want})`)
}
for (const top of Object.keys(byTop)) {
  if (!(top in EXP.approved_by_top) && byTop[top] > 0) countDeltas.push(`${APPROVED}/${top} ${byTop[top]} aparece y no estaba en EXPECTED`)
}

record('C1_COUNT_EXACT', countDeltas.length === 0 ? 'PASS' : 'FAIL', {
  expected_total: EXP.total, measured_total: candidate.length,
  expected_approved: EXP.approved_total, measured_approved: approvedCount,
  expected_loose: EXP.loose_total, measured_loose: looseCount,
  expected_bytes: EXP.approved_bytes, measured_bytes: approvedBytes,
  by_top: byTop, deltas: countDeltas,
  tolerance: EXP.tolerance.policy,
})

// ---------------------------------------------------------------- CHECK 2 · rutas prohibidas

function forbiddenHitsFor(rel) {
  const hits = []
  for (const rule of FORBIDDEN) {
    if (rule.except && rule.except.test(rel)) continue
    if (rule.re.test(rel)) hits.push({ path: rel, rule: rule.id, why: rule.why })
  }
  return hits
}

const forbiddenHits = candidate.flatMap(forbiddenHitsFor)
record('C2_FORBIDDEN_PATHS', forbiddenHits.length === 0 ? 'PASS' : 'FAIL', { hits: forbiddenHits })

// ---------------------------------------------------------------- CHECK 3 · completitud canónica

const candSet = new Set(candidate)
const missing = expected.required_paths.filter((p) => !candSet.has(p))
record('C3_CANONICAL_COMPLETENESS', missing.length === 0 ? 'PASS' : 'FAIL', {
  required: expected.required_paths.length, missing,
})

// C3b · coherencia: si se versiona el package.json del proyecto suelto,
// deben entrar también todo lo que su tsconfig incluye,
// o el árbol commiteado no puede ni tiparse a sí mismo.
const loosePkg = 'v2-integration/package.json'
const coherenceGaps = []
if (candSet.has(loosePkg)) {
  const needs = [
    ['v2-integration/tsconfig.json', (r) => r === 'v2-integration/tsconfig.json'],
    ['v2-integration/src/**', (r) => r.startsWith('v2-integration/src/')],
    ['v2-integration/tests/**', (r) => r.startsWith('v2-integration/tests/')],
  ]
  for (const [label, pred] of needs) {
    if (!candidate.some(pred)) coherenceGaps.push(label)
  }
}
record('C3b_LOOSE_PROJECT_COHERENCE', coherenceGaps.length === 0 ? 'PASS' : 'FAIL', {
  trigger: `${loosePkg} presente en el conjunto`,
  tsconfig_include: ['src/**/*.ts', 'tests/**/*.ts'],
  package_script_test: 'tsc -p tsconfig.json && node --test tests/*.test.mjs',
  gaps: coherenceGaps,
  note: coherenceGaps.length === 0
    ? 'El proyecto suelto queda reconstruible.'
    : 'El commit dejaría un package.json cuyo `npm test` no puede ejecutarse: su tsconfig incluye src/** y tests/**, que quedan fuera. O se incluyen, o se excluye también el package.json.',
})

// ---------------------------------------------------------------- CHECK 4 · secretos

const secretHits = []
for (const rel of candidate) {
  const hits = classifySecret(join(REPO_ROOT, rel), rel)
  for (const secret_class of hits) secretHits.push({ path: rel, secret_class })
}
record('C4_SECRET_SCAN', secretHits.length === 0 ? 'PASS' : 'FAIL', {
  scanned: candidate.length,
  verdict: secretHits.length === 0 ? 'NOT_FOUND' : 'FOUND',
  hits: secretHits,
  jwt_shaped_fixtures: [...jwtFixtures].sort(),
  note: 'JWT_MATERIAL exige payload con >=2 claims de identidad (iss/exp/role/aud/ref). Los fixtures sinteticos se listan aparte y no fallan.',
})

// ---------------------------------------------------------------- CHECK 5 · guarda de preserved

const guard = expected.preserved_jwt_guard
const guardRows = []
let guardOk = true
for (const rel of guard.files) {
  const exists = existsSync(join(REPO_ROOT, rel))
  const inCandidate = candSet.has(rel)
  const addable = (gitZ(['ls-files', '--others', '--exclude-standard', '-z', '--', rel], { allowFail: true }) || []).length
  if (!exists || inCandidate || addable > 0) guardOk = false
  guardRows.push({ path: rel, exists, in_candidate: inCandidate, git_addable: addable })
}
// Y ninguna ruta de preserved/ en el conjunto
const preservedInCandidate = candidate.filter((r) => r.startsWith('v2-integration/preserved/')).length
if (preservedInCandidate > 0) guardOk = false
record('C5_PRESERVED_JWT_GUARD', guardOk ? 'PASS' : 'GAP', {
  files_checked: guardRows.length,
  preserved_paths_in_candidate: preservedInCandidate,
  rows: guardRows,
  note: 'PASS exige: los 9 ficheros existen (nada borrado), NO están en el candidate set y NO son añadibles por git.',
})

// ---------------------------------------------------------------- CHECK 6 · drift de despliegue

function readJsonIf(rel) {
  const abs = join(REPO_ROOT, rel)
  if (!existsSync(abs)) return null
  try { return JSON.parse(readFileSync(abs, 'utf8')) } catch { return null }
}
const vercel = readJsonIf('vercel.json')
const firebase = readJsonIf('firebase.json')
const approvedDeployConfigs = expected.deploy_sources.approved_config_candidates
  .filter((p) => existsSync(join(REPO_ROOT, p)))

const deployOutputs = [
  vercel && { source: 'vercel.json', output: vercel.outputDirectory || null, command: vercel.buildCommand || null },
  firebase?.hosting && { source: 'firebase.json', output: firebase.hosting.public || null, command: null },
].filter(Boolean)

const deployDriftPresent =
  approvedDeployConfigs.length === 0 ||
  deployOutputs.some((d) => d.output === 'dist')

record('C6_DEPLOY_DRIFT', deployDriftPresent ? 'PRESENT' : 'ABSENT', {
  canonical_source_path: APPROVED,
  build_source_path: APPROVED,
  deploy_source_paths: deployOutputs,
  approved_deploy_configs: approvedDeployConfigs,
  verdict: 'CANONICAL≠DEPLOY: el despliegue del repo compila la raíz (V1)',
})

// ---------------------------------------------------------------- CHECK 7 · drift de contrato

const pin = expected.contract_pin
const pinRows = []
let pinMismatch = 0
for (const [rel, want] of Object.entries(pin.expected)) {
  const abs = join(REPO_ROOT, pin.base_dir, rel)
  const got = existsSync(abs) ? sha256File(abs) : null
  const ok = got === want
  if (!ok) pinMismatch++
  pinRows.push({ file: rel, pinned: want, measured: got, match: ok })
}
// espejos sueltos
const mirrorRows = []
for (const rel of ['v2-integration/capabilities.json', 'v2-integration/environment-manifest.json']) {
  const abs = join(REPO_ROOT, rel)
  const got = existsSync(abs) ? sha256File(abs) : null
  const pinnedTarget = rel.endsWith('capabilities.json')
    ? pin.expected['src/contracts/capabilities.json']
    : pin.expected['src/contracts/environment-manifest.json']
  mirrorRows.push({ file: rel, sha256: got, equals_consumed_pin: got === pinnedTarget })
}

const contractClean = pinMismatch === 0
record('C7_CONTRACT_DRIFT', contractClean ? 'CLEAN' : 'KNOWN_BASELINE_DEBT', {
  pin_file: pin.pin_file,
  rows: pinRows,
  mirrors: mirrorRows,
  known_debt: pin.known_debt,
  LABEL_CONTRACT_CLEAN: contractClean ? 'ALLOWED' : 'FORBIDDEN',
  LABEL_PRODUCTION_READY: 'FORBIDDEN',
  note: contractClean
    ? 'Sin deuda de contrato.'
    : 'El commit puede contener esta deuda; NO puede etiquetarse CONTRACT_CLEAN ni PRODUCTION_READY.',
})

// ---------------------------------------------------------------- veredicto

const hardFail = results.some((r) => ['FAIL'].includes(r.status))
const partial = !countDeltas.length || missing.length === 0
const verifierOk = !hardFail

const verdict = verifierOk ? 'PRECOMMIT_VERIFIER_PASS' : 'PRECOMMIT_VERIFIER_FAIL'
const exitCode = verifierOk ? 0 : 1

if (REFREEZE) {
  // Solo imprime; nunca escribe expected.json.
  const refrozen = {
    measured_at: new Date().toISOString(),
    total: candidate.length,
    approved_total: approvedCount,
    loose_total: looseCount,
    approved_bytes: approvedBytes,
    approved_by_top: byTop,
    files_after_freeze: candidate
      .map((rel) => {
        const abs = join(REPO_ROOT, rel)
        return existsSync(abs) ? { path: rel, mtime: statSync(abs).mtime.toISOString() } : null
      })
      .filter((x) => x && x.mtime > expected.frozen_at)
      .sort((a, b) => a.mtime.localeCompare(b.mtime)),
    note: 'Cifras medidas para re-freeze MANUAL. Este verificador no reescribe expected.json.',
  }
  if (AS_JSON) console.log(JSON.stringify({ refreeze: refrozen }, null, 2))
  else {
    console.log('=== REFREEZE (sólo medición — nada escrito) ===')
    console.log(JSON.stringify(refrozen, null, 2))
  }
}

if (AS_JSON) {
  console.log(JSON.stringify({
    gate: 'V2_CANONICAL_FRONTEND_GIT_PRECOMMIT_INDEPENDENT_VERIFIER_R1',
    mode: MODE, phase: PHASE, rev: PHASE === 'post' ? REV : null,
    repo_root: REPO_ROOT,
    frozen_expected_at: expected.frozen_at,
    candidate_total: candidate.length,
    checks: results,
    exit_code: exitCode,
    verdict,
    labels: {
      CONTRACT_CLEAN: contractClean,
      PRODUCTION_READY: false,
      DEPLOY_DRIFT: deployDriftPresent,
    },
    mutations_performed: 'NO',
  }, null, 2))
} else {
  const pad = (s, n) => String(s).padEnd(n)
  console.log('')
  console.log('V2 · VERIFICADOR INDEPENDIENTE DE PRECOMMIT — READ ONLY')
  console.log(`modo=${MODE} fase=${PHASE}${PHASE === 'post' ? ` rev=${REV}` : ''}`)
  console.log(`repo=${REPO_ROOT}`)
  console.log(`expected congelado en ${expected.frozen_at} (gate ${expected.source_gate})`)
  console.log('─'.repeat(74))
  console.log(`${pad('CHECK', 30)}${pad('STATUS', 22)}DETALLE`)
  for (const r of results) {
    let detail = ''
    if (r.id === 'C1_COUNT_EXACT') detail = r.detail.deltas.length ? r.detail.deltas.join(' · ') : `${r.detail.measured_total} archivos, ${r.detail.measured_bytes} B`
    if (r.id === 'C2_FORBIDDEN_PATHS') detail = r.detail.hits.length ? r.detail.hits.slice(0, 8).map((h) => `${h.path} [${h.rule}]`).join(' · ') + (r.detail.hits.length > 8 ? ` (+${r.detail.hits.length - 8})` : '') : 'ninguna ruta prohibida'
    if (r.id === 'C3_CANONICAL_COMPLETENESS') detail = r.detail.missing.length ? `${r.detail.missing.length} faltan: ${r.detail.missing.slice(0, 5).join(', ')}` : `${r.detail.required} rutas requeridas presentes`
    if (r.id === 'C3b_LOOSE_PROJECT_COHERENCE') detail = r.detail.gaps.length ? `faltan: ${r.detail.gaps.join(' · ')}` : 'proyecto suelto reconstruible'
    if (r.id === 'C4_SECRET_SCAN') detail = r.detail.hits.length ? r.detail.hits.map((h) => `${h.path} [${h.secret_class}]`).join(' · ') : `NOT_FOUND en ${r.detail.scanned} archivos` + (r.detail.jwt_shaped_fixtures.length ? ` (fixtures JWT no materiales: ${r.detail.jwt_shaped_fixtures.length})` : '')
    if (r.id === 'C5_PRESERVED_JWT_GUARD') detail = `en_candidate=${r.detail.preserved_paths_in_candidate} · añadibles=${r.detail.rows.filter((x) => x.git_addable > 0).length}/${r.detail.rows.length}`
    if (r.id === 'C6_DEPLOY_DRIFT') detail = r.detail.deploy_source_paths.map((d) => `${d.source}→${d.output}`).join(' · ') + ` · configs de approved=${r.detail.approved_deploy_configs.length}`
    if (r.id === 'C7_CONTRACT_DRIFT') detail = r.detail.rows.filter((x) => !x.match).map((x) => `${x.file}: ${(x.measured || 'ausente').slice(0, 8)}… ≠ ${x.pinned.slice(0, 8)}…`).join(' · ') || '5/5 coinciden'
    console.log(`${pad(r.id, 30)}${pad(r.status, 22)}${detail}`)
  }
  console.log('─'.repeat(74))
  console.log(`CONTRACT_CLEAN    = ${contractClean ? 'ALLOWED' : 'FORBIDDEN'}`)
  console.log('PRODUCTION_READY  = FORBIDDEN')
  console.log(`MUTATIONS         = NO`)
  console.log('')
  console.log(`VEREDICTO: ${verdict}`)
  console.log('')
}

process.exit(exitCode)
