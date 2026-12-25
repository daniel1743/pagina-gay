/**
 * V2_CANONICAL_FRONTEND_GIT_CANDIDATE_PREPARATION_R1 · self-containment (READ ONLY)
 * Comprueba, sin git destructivo y sin staging, que el candidate set contiene
 * todo lo que su propio tsconfig/package.json necesita para tiparse y testearse.
 */
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'

const ROOT = process.cwd()
const dry = readFileSync(join(ROOT, 'V2_CANDIDATE_SET_R1/dryrun.txt'), 'utf8')
const files = dry.split(/\r?\n/).filter(Boolean).map((l) => l.match(/^add '(.+)'$/)[1])
const set = new Set(files)
const missing = []
const ok = (cond, id, detail) => {
  if (!cond) missing.push({ id, detail })
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${id}${detail ? `  — ${detail}` : ''}`)
}

ok(files.length === set.size, 'NO_DUPLICATES', `${files.length} entradas, ${set.size} únicas`)
ok(files.every((f) => f.startsWith('v2-integration/')), 'SCOPE_ONLY_V2_INTEGRATION')

// ---------- proyecto suelto v2-integration ----------
const LOOSE_REQUIRED = [
  'v2-integration/package.json',
  'v2-integration/package-lock.json',
  'v2-integration/tsconfig.json',
  'v2-integration/src/models.ts',
  'v2-integration/src/ports.ts',
  'v2-integration/src/runtime.ts',
  'v2-integration/tests/ports.typecheck.ts',
  'v2-integration/tests/runtime.test.mjs',
  'v2-integration/seo/route-transition.json',
  'v2-integration/capabilities.json',
  'v2-integration/environment-manifest.json',
]
const missingLoose = LOOSE_REQUIRED.filter((f) => !set.has(f))
ok(missingLoose.length === 0, 'LOOSE_PROJECT_PRESENT', missingLoose.join(', ') || `${LOOSE_REQUIRED.length} ficheros`)

const loosePkg = JSON.parse(readFileSync('v2-integration/package.json', 'utf8'))
ok(!!loosePkg.scripts?.test, 'LOOSE_PKG_TEST_SCRIPT', loosePkg.scripts?.test || 'ausente')

// tsconfig include -> todo lo que incluye debe estar en el candidate
const looseTs = JSON.parse(readFileSync('v2-integration/tsconfig.json', 'utf8'))
const includeDirs = (looseTs.include || []).map((g) => g.split('**')[0].replace(/\/$/, ''))
const missingInclude = []
for (const rel of files) {
  if (!rel.startsWith('v2-integration/')) continue
  const inner = rel.slice('v2-integration/'.length)
  if (includeDirs.some((d) => inner.startsWith(`${d}/`)) && !set.has(rel)) missingInclude.push(rel)
}
ok(includeDirs.length > 0 && missingInclude.length === 0, 'LOOSE_TSCONFIG_INCLUDE_COVERED', `include=${JSON.stringify(looseTs.include)}`)

// imports relativos del proyecto suelto resuelven dentro del candidate
const relImport = /from\s+['"](\.[^'"]+)['"]/g
const unresolved = []
for (const rel of files.filter((f) => f.startsWith('v2-integration/src/') || f.startsWith('v2-integration/tests/'))) {
  const text = readFileSync(rel, 'utf8')
  for (const m of text.matchAll(relImport)) {
    const base = normalize(join(dirname(rel), m[1])).split('\\').join('/')
    // `./x.js` en el fuente TS es `./x.ts` antes de compilar (NodeNext).
    const asTs = base.endsWith('.js') ? `${base.slice(0, -3)}.ts` : base
    const cands = [base, `${base}.ts`, `${base}.mjs`, `${base}.js`, `${base}/index.ts`, asTs]
    // `.build/` lo produce el propio `npm test` (`tsc -p tsconfig.json`): no se versiona.
    const generatedByOwnTest = /\/\.build\//.test(base)
    if (!generatedByOwnTest && !cands.some((c) => set.has(c))) unresolved.push(`${rel} -> ${m[1]}`)
  }
}
ok(unresolved.length === 0, 'LOOSE_IMPORTS_RESOLVE', unresolved.join(' · ') || 'sin imports relativos rotos')

// ---------- app approved ----------
const APP_REQUIRED = [
  'v2-integration/approved/package.json',
  'v2-integration/approved/bun.lock',
  'v2-integration/approved/tsconfig.json',
  'v2-integration/approved/vite.config.ts',
  'v2-integration/approved/vitest.config.ts',
  'v2-integration/approved/src/start.ts',
  'v2-integration/approved/src/router.tsx',
  'v2-integration/approved/src/routeTree.gen.ts',
  'v2-integration/approved/src/contracts/capabilities.json',
]
const missingApp = APP_REQUIRED.filter((f) => !set.has(f))
ok(missingApp.length === 0, 'APP_BASELINE_PRESENT', missingApp.join(', ') || `${APP_REQUIRED.length} ficheros`)
ok([...set].some((f) => f.startsWith('v2-integration/approved/src/test/')), 'APP_TESTS_PRESENT')

// el candidate no arrastra nada generado ni binario pesado
const BAD = /(?:^|\/)(node_modules|\.output|\.wrangler|\.tanstack|\.lovable|dist|dist-ssr|coverage)\//
const bad = files.filter((f) => BAD.test(f))
ok(bad.length === 0, 'NO_GENERATED_PATHS', bad.slice(0, 5).join(', ') || 'ninguno')

console.log('')
console.log(`SELF_CONTAINED = ${missing.length === 0 ? 'YES' : 'NO'}`)
if (missing.length) console.log(JSON.stringify(missing, null, 2))
process.exit(missing.length === 0 ? 0 : 1)
