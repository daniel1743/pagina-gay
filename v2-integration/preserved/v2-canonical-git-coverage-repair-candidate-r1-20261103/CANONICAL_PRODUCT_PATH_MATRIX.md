# CANONICAL PRODUCT PATH MATRIX

**Medido:** 2026-11-03 · HEAD `f2d9d7d1` · árbol `v2-integration/approved`
**Predicado autoritativo:** `git ls-files --others --exclude-standard -- <ruta>` (1 línea = sí se
versionaría · 0 líneas = ignorada). `CANDIDATE_INCLUDED` proviene de la simulación en repo
desechable (`POST_CANDIDATE_COVERAGE_SIMULATION.md`), no de una suposición.

Clases: `CANONICAL_PRODUCT` · `CANONICAL_RECEIPT` · `CONFIG` · `DOCS` · `RELEASE_EVIDENCE` ·
`LOCAL_PRESERVED` · `GENERATED` · `SENSITIVE` · `SECRET`.

---

## A · Superficies de producto obligatorias (gate §2)

| PATH | EXISTS | CURRENTLY_INCLUDED | CANDIDATE_INCLUDED | CLASSIFICATION | REASON |
|---|---|---|---|---|---|
| `approved/src/**` | YES · 343 f · 2 166 798 B | YES · 343 | YES · 343 | CANONICAL_PRODUCT | V:12 `!approved/src/` — es el frontend; `src/test/**` (66 f) audita el árbol real |
| `approved/public/**` | YES · 10 f · 306 605 B | YES · 10 | YES · 10 | CANONICAL_PRODUCT | V:13 — assets, PWA manifest, `robots.txt`, `sitemap.xml`, fuentes Inter auto-hospedadas |
| `approved/scripts/**` | YES · 6 f · 110 959 B | YES · 6 | YES · 6 | CANONICAL_PRODUCT | V:14 — `prepare-public-sitemap.mjs` corre antes de `vite build`; `qa-v2-*.ts` |
| `approved/tools/**` | YES · 6 f · 57 325 B | **NO · 0** | **YES · 6** | **CANONICAL_PRODUCT** | **V:7 sin negación → `ACCIDENTALLY_EXCLUDED`**. Candidato añade `!approved/tools/` |
| `approved/docs/**` | YES · 4 f · 10 193 B | YES · 4 | YES · 4 | DOCS (producto) | V:15 — `docs/proposals/*` es contrato de trabajo |
| `approved/delivery/**` (sin `evidence/`) | YES · 16 f | YES · 16 | YES · 16 | CANONICAL_RECEIPT | V:16 — `CONTRACTS.sha256`, `FROZEN_FILES*.sha256`, `PENDING_CAPABILITIES.json`, licencias |
| `approved/delivery/evidence/**` | YES · 128 f | NO · 0 | NO · 0 | RELEASE_EVIDENCE | V:34 explícito — PNG de revisión, no producto |
| `approved/evidence/**` | YES · 344 f | NO · 0 | NO · 0 | RELEASE_EVIDENCE | V:33 explícito — incluye `e2e-runner-r1/e2e-runner.mjs` (`E2E_RUNNER_AVAILABLE=YES`, no versionado por diseño) |

---

## B · Archivos de configuración y contrato (raíz de `approved/`)

| PATH | EXISTS | CURRENTLY_INCLUDED | CANDIDATE_INCLUDED | CLASSIFICATION | REASON |
|---|---|---|---|---|---|
| `approved/package.json` | YES · 3 451 B | YES | YES | CONFIG | V:17 |
| `approved/bun.lock` | YES · 172 240 B | YES | YES | CONFIG | V:18 · candidato `bun.lock*` (cubre `bun.lockb`) |
| `approved/bun.lockb` | **NO** | n/a | YES (si aparece) | CONFIG | generalización `bun.lock*` |
| `approved/bunfig.toml` | YES · 407 B | YES | YES | CONFIG | V:19 |
| `approved/components.json` | YES · 443 B | YES | YES | CONFIG | V:20 (shadcn/ui) |
| `approved/tsconfig.json` | YES · 915 B | YES | YES | CONFIG | V:22 → candidato `tsconfig*.json` |
| `approved/tsconfig.node.json` / `tsconfig.app.json` | **NO** | n/a | YES (si aparecen) | CONFIG | generalización `tsconfig*.json` |
| `approved/vite.config.ts` | YES · 3 818 B | YES | YES | CONFIG | V:23 → candidato `*.config.*` |
| `approved/vitest.config.ts` | YES · 594 B | YES | YES | CONFIG | V:24 → candidato `*.config.*` |
| `approved/eslint.config.js` | YES · 1 250 B | YES | YES | CONFIG | V:21 → candidato `*.config.*` |
| `approved/nitro.config.*` | **NO** | n/a | YES (si aparece) | CONFIG | gate §2 "(cuando exista)"; cubierto por `*.config.*` |
| `approved/tailwind*` | **NO** | n/a | YES (si aparece) | CONFIG | gate §2; cubierto por `*.config.*` |
| `approved/postcss*` | **NO** | n/a | YES (si aparece) | CONFIG | gate §2; cubierto por `*.config.*` |
| `approved/*.config.*` (cualquier otro) | **NO** | n/a | YES (si aparece) | CONFIG | gate §2; cubierto por `*.config.*` (ver `GAP-3`) |
| `approved/.prettierrc` | YES · 90 B | YES | YES | CONFIG | V:25 |
| `approved/.prettierignore` | YES · 92 B | YES | YES | CONFIG | V:26 |
| `approved/.gitignore` | YES · 334 B | YES | YES | CONFIG | V:27 (`check-ignore` lo reporta como “match” de una negación: es INCLUIDO) |
| `approved/.gitkeep` | YES · 1 B | YES | YES | CONFIG | V:8 |
| `approved/AGENTS.md` | YES · 4 555 B | YES | YES | DOCS | V:28 |
| `approved/README.md` | YES · 10 492 B | YES | YES | DOCS | V:29 |
| `approved/roadmap.md` | YES · 1 202 B | YES | YES | DOCS | V:30 |
| `approved/V2_*.md` (8 archivos) | YES · 8 f | YES · 8 | YES · 8 | DOCS | V:31 |

**Subtotal config/docs de raíz: 23 incluibles hoy (incluye `.gitkeep`) → 23 tras el candidato.**
Ninguno de los archivos del gate §2 que hoy **no existen** se inventa: sólo se prepara la regla.

---

## C · Zonas que deben seguir FUERA (generados, secretos, evidencia, preservado)

| PATH | EXISTS | CURRENTLY_INCLUDED | CANDIDATE_INCLUDED | CLASSIFICATION | REASON |
|---|---|---|---|---|---|
| `approved/node_modules/**` | YES · 37 833 f | NO | NO | GENERATED | A:10 `node_modules` + V:36 `approved/**/node_modules/` |
| `approved/tools/photo-worker/node_modules/**` | YES · 125 f | NO | NO | GENERATED | hoy V:7 (el directorio ni se atraviesa); tras el candidato A:10 `node_modules` + V:36 |
| `approved/.output/**` | YES · 246 f | NO | NO | GENERATED | A:13 `.output` |
| `approved/.wrangler/**` | YES · 1 f | NO | NO | GENERATED | A:20 `.wrangler/` |
| `approved/.tanstack/**` | YES · 0 f | NO | NO | GENERATED | A:15 `.tanstack/**` |
| `approved/.lovable/**` | YES · 1 f | NO | NO | GENERATED (tool state) | V:7 (sin negación) |
| `approved/.dev-server-5173.log` | YES · 147 B | NO | NO | GENERATED | A:3 `*.log` (y R:3) |
| `approved/.dev-server-5173.log.err` | YES · 228 B | NO | NO | GENERATED | V:35 `approved/.dev-server-*.log*` |
| `approved/**/.env` / `.env.local` | **NO** (0 en `approved/`) | NO | NO | SECRET | V:3-4 `.env` `.env.local` + R:24-35 |
| `approved/**/.dev.vars` | **NO** | NO | NO | SECRET | A:21 `.dev.vars` |
| `approved/**/*.local` | **NO** | NO | NO | SENSITIVE | A:17 + R:39 |
| `approved/secrets.json`, `credentials.json`, `config.local.js`, `cors.json` | **NO** | NO | NO | SECRET | R:62-64, R:71 |
| `approved/src/routeTree.gen.ts` | YES | YES | YES | GENERATED (versionado a propósito) | TanStack Router codegen; hoy entra por V:12 y **debe** seguir entrando (build/typecheck) |
| `v2-integration/preserved/**` | YES · 4 866 ignorados | NO | NO | LOCAL_PRESERVED | V:41 `preserved/` — **ownership histórico intacto** (incluye este paquete) |
| `v2-integration/reference/**` | YES · 2 ignorados | NO | NO | LOCAL_PRESERVED | V:42 `reference/` |
| `v2-integration/incoming/**` | YES · 1 ignorado | NO | NO | REGENERABLE (buzón) | V:5-6, V:43 |

---

## D · Totales y demostración exigida

| Métrica | Hoy | Tras candidato |
|---|---:|---:|
| Archivos en disco bajo `approved/` | **39 088** | 39 088 (nada se mueve) |
| Incluibles bajo `approved/` | **402** | **408** |
| de los cuales `approved/tools/**` | **0** | **6** |
| Ignorados bajo `approved/` (total) | 38 686 | 38 680 |
| → de esos, generados/evidencia legítimos | **38 680** | **38 680 (sin cambio)** |
| → de esos, producto mal ignorado (`tools/photo-worker` 6 f) | **6** | **0** |
| Rastreados (`TRACKED_FILES`) | **0** | **0** (el candidato no se aplica ni se `add`ea) |

Desglose de los 38 680 ignorados legítimos: `approved/node_modules` 37 833 ·
`approved/tools/photo-worker/node_modules` 125 · `approved/evidence` 344 ·
`approved/delivery/evidence` 128 · `approved/.output` 246 · `approved/.wrangler` 1 ·
`approved/.lovable` 1 · logs dev 2.

```text
PHOTO_WORKER_INCLUDED_AFTER_CANDIDATE = YES
  · 6/6 archivos: worker.ts · e2e.ts · package.json · bun.lock · secret-scan.ts · PRODUCTION_CANDIDATE.md
  · probado en simulación: `git ls-files --others --exclude-standard` los devuelve los 6
  · probado que `node_modules/`, `.env`, `.dev.vars`, `dist/` del worker SIGUEN ignorados
```

Rutas que el gate §2 enumera y **no existen** (registradas, no inventadas):
`approved/nitro.config.*` · `approved/tailwind*` · `approved/postcss*` · `approved/tsconfig*`
distinto de `tsconfig.json` · `approved/bun.lock*` distinto de `bun.lock`.
