# POST-CANDIDATE COVERAGE SIMULATION

**Objetivo:** demostrar empíricamente que `PHOTO_WORKER_INCLUDED_AFTER_CANDIDATE = YES` y que
nada más cambia de bando, **sin aplicar** el candidato al repo real.

---

## 1 · Método

| Decisión | Valor |
|---|---|
| ¿Se modificó `v2-integration/.gitignore` del repo real? | **NO** |
| ¿Se usó `git add -n` / `--dry-run` en el repo real? | **NO** (se evitó según gate §7: riesgo de interacción con el índice) |
| Predicado usado | `git ls-files --others --exclude-standard` — el mismo que usa `git add` |
| Simulación | **repo desechable fuera del repo real**: `%TEMP%\gcc-r1\sim` con `git init` (sin `add`, sin `commit`), réplica de estructura y copia literal de los 3 `.gitignore` |
| Réplica | 51 rutas: superficies de producto, configs de raíz, `tools/photo-worker/**` (incl. `node_modules`, `.env`, `.dev.vars`, `dist`), `evidence/`, `delivery/evidence/`, `.output`, `.wrangler`, `.tanstack`, `preserved/`, `reference/`, `incoming/` |
| Repeticiones | 2 — baseline con reglas vigentes · candidato con el diff aplicado a la réplica |

Precedente: el plan `V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1` §I ya validó su delta en un
repo desechable (`%LOCALAPPDATA%/Temp/gi-probe`), nunca en el real.

---

## 2 · Resultado agregado

| Estado | Entradas incluibles en la réplica | Δ |
|---|---:|---|
| Baseline (reglas vigentes) | **28** | — |
| Candidato (descontando 1 artefacto de la propia simulación) | **37** | **+9** |

Δ real = **10 rutas** nuevas:
- **6** son `approved/tools/photo-worker/**` (producto: el objetivo del gate),
- **4** son configs que hoy no existen y que el gate §2 exige cubrir cuando aparezcan
  (`nitro.config.ts`, `tailwind.config.js`, `postcss.config.js`, `tsconfig.node.json`).

**Ninguna ruta pasó de `INCLUDED` a `EXCLUDED`.**

---

## 3 · Antes / después, ruta por ruta

### 3.1 · Lo que el candidato **añade**

```text
+ v2-integration/approved/tools/photo-worker/PRODUCTION_CANDIDATE.md
+ v2-integration/approved/tools/photo-worker/bun.lock
+ v2-integration/approved/tools/photo-worker/e2e.ts
+ v2-integration/approved/tools/photo-worker/package.json
+ v2-integration/approved/tools/photo-worker/secret-scan.ts
+ v2-integration/approved/tools/photo-worker/worker.ts
+ v2-integration/approved/nitro.config.ts        (future-proof · hoy no existe)
+ v2-integration/approved/postcss.config.js      (future-proof · hoy no existe)
+ v2-integration/approved/tailwind.config.js     (future-proof · hoy no existe)
+ v2-integration/approved/tsconfig.node.json     (future-proof · hoy no existe)
```

### 3.2 · Lo que **se mantiene incluido** (sin cambio)

```text
v2-integration/approved/src/main.tsx
v2-integration/approved/src/routeTree.gen.ts
v2-integration/approved/src/routes/_app/chat/index.tsx
v2-integration/approved/src/server/photo/route.ts
v2-integration/approved/public/manifest.webmanifest
v2-integration/approved/scripts/prepare-public-sitemap.mjs
v2-integration/approved/docs/proposals/a.md
v2-integration/approved/delivery/CONTRACTS.sha256
v2-integration/approved/delivery/licenses/lucide.txt
v2-integration/approved/package.json
v2-integration/approved/bun.lock
v2-integration/approved/bunfig.toml
v2-integration/approved/components.json
v2-integration/approved/eslint.config.js
v2-integration/approved/tsconfig.json
v2-integration/approved/vite.config.ts
v2-integration/approved/vitest.config.ts
v2-integration/approved/.gitignore
v2-integration/approved/.gitkeep
v2-integration/approved/.prettierrc
v2-integration/approved/.prettierignore
v2-integration/approved/AGENTS.md
v2-integration/approved/README.md
v2-integration/approved/roadmap.md
v2-integration/approved/V2_TEST_DOC_R1.md
v2-integration/.env.example
v2-integration/.gitignore
```

### 3.3 · Lo que **sigue excluido** después del candidato (probado)

```text
IGNORED  approved/tools/photo-worker/.env                      <= v2-integration/.gitignore:3  (.env)
IGNORED  approved/tools/photo-worker/.dev.vars                 <= approved/.gitignore:21      (.dev.vars)
IGNORED  approved/tools/photo-worker/dist/out.js               <= approved/.gitignore:11      (dist)
IGNORED  approved/tools/photo-worker/node_modules/dep/index.js <= approved/.gitignore:10      (node_modules)
IGNORED  approved/evidence/e2e-runner-r1/e2e-runner.mjs        <= v2-integration/.gitignore:33 (approved/evidence/)
IGNORED  approved/evidence/photo-runtime-boundary-r1/shot.png  <= v2-integration/.gitignore:33
IGNORED  approved/delivery/evidence/rev6/shot.png              <= v2-integration/.gitignore:34
IGNORED  approved/node_modules/dep/index.js                    <= approved/.gitignore:10
IGNORED  approved/.output/server/index.mjs                     <= approved/.gitignore:13      (.output)
IGNORED  approved/.wrangler/state/x.json                       <= approved/.gitignore:20      (.wrangler/)
IGNORED  approved/.tanstack/tmp/x                              <= approved/.gitignore:15      (.tanstack/**)
IGNORED  approved/.dev-server-5173.log                         <= approved/.gitignore:3       (*.log)
IGNORED  approved/.dev-server-5173.log.err                     <= v2-integration/.gitignore:35
IGNORED  v2-integration/preserved/token.json                   <= v2-integration/.gitignore:41 (preserved/)
IGNORED  v2-integration/reference/magic.zip                    <= v2-integration/.gitignore:42
IGNORED  v2-integration/incoming/a.txt                         <= v2-integration/.gitignore:43
```

---

## 4 · Hallazgo lateral de la simulación (no bloquea)

En la réplica se incluyó `approved/docs/V2_RESUMEN_TEST.md` para probar el `.gitignore` **raíz**:

```text
$ git ls-files --others --exclude-standard | grep V2_RESUMEN
→ 0 líneas       (ignorado por R:68 `*RESUMEN*.md`)
```

Es decir: **una regla de la raíz puede sacar documentación de producto del versionado sin que
ningún `.gitignore` de `v2-integration` lo muestre**. Hoy el árbol real no tiene víctimas
(0 coincidencias de `*RESUMEN*`, `*MIGRACION*`, `CONFIGURAR-*`, `VERIFICAR-*`, `*.local`, `*.bak`,
`*.tmp`, `*.backup` en `approved/src|public|scripts|docs|delivery|tools`). Registrado como
`GAP-2`: el guard de G0 debe comparar archivos en disco vs incluibles por superficie.

---

## 5 · Validez del diff (sin aplicarlo)

| Comprobación | Resultado |
|---|---|
| `git hash-object v2-integration/.gitignore` | `7a99e219…8a85c7` — coincide con la línea `index` del diff |
| `git hash-object <candidato>` | `645bc21b…e1dd90` — coincide con la línea `index` del diff |
| `git apply --check <diff>` en repo desechable con el mismo archivo | **EXIT 0** |
| `git apply <diff>` en repo desechable + comparación con el candidato | **resultado idéntico** (`RESULT_EQUALS_CANDIDATE = True`) |
| `git apply --check <diff>` en el repo real | **EOL estricto**: falla sólo por fin de línea (`core.autocrlf=true` vs archivo en LF) |
| `git apply --check --ignore-whitespace <diff>` en el repo real | **EXIT 0** |
| `git -c core.autocrlf=input apply --check <diff>` en el repo real | **EXIT 0** |

Recomendación para el checkpoint futuro (copia literal):

```text
git apply --ignore-whitespace <diff>      # o:  git -c core.autocrlf=input apply <diff>
```

Ninguna de estas comprobaciones escribió en el índice ni en el worktree del repo real
(`git status` sigue igual: 26 `M` + `?? v2-integration/`).

---

## 6 · Conclusión de la simulación

```text
CRITERIO EXIGIDO POR EL GATE           RESULTADO
PHOTO_WORKER_INCLUDED_AFTER_CANDIDATE  YES  (6/6)
GENERATED_STILL_IGNORED                YES  (node_modules, dist, .output, .wrangler, logs)
SECRETS_STILL_IGNORED                  YES  (.env, .dev.vars, *.local)
EVIDENCE_STILL_EXCLUDED                YES  (approved/evidence, delivery/evidence)
PRESERVED_STILL_EXCLUDED               YES  (preserved/, reference/, incoming/)
TRACKED_FILES_CHANGED                  NO   (0 → 0)
```
