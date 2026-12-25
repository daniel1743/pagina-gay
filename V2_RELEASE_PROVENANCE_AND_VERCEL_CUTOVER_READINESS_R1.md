# V2_RELEASE_PROVENANCE_AND_VERCEL_CUTOVER_READINESS_R1

**Gate:** `V2_RELEASE_PROVENANCE_AND_VERCEL_CUTOVER_READINESS_R1` · **Agente:** AGENTE 1
**Modo:** AUDIT / RECON / RELEASE READINESS ONLY · **Prioridad:** P0_PREPRODUCTION
**Repositorio:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**Fecha:** 2026-10-31
**Veredicto:** `V2_RELEASE_PROVENANCE_AND_VERCEL_CUTOVER_READINESS_R1_PARTIAL`

> **Resumen en una línea:** el V2 auditado existe íntegro en disco, pero **no está en Git**
> (0 archivos rastreados) y la raíz del repositorio sigue configurada para compilar y
> publicar **V1** en Vercel y en Firebase Hosting. El árbol es correcto; el release no existe.

---

## 0. Garantías de solo lectura

- **No** se modificó código, `.gitignore`, Vercel, Firebase, QA ni Production.
- **No** se ejecutó `git add`, commit, push, stash, checkout, tag ni build.
- **No** se desplegó nada.
- Sólo lecturas: `git status/ls-files/check-ignore/log/worktree`, `cat`, `grep`, `find`.
- No se imprimieron valores de secretos; sólo **nombres** de variables.
- `FROZEN_100` respetado: ningún archivo aprobado fue tocado.

---

## 1. Precheck físico

```text
PHYSICAL_REPO_PATH = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat
ACTIVE_WORKTREE    = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat
ACTIVE_BRANCH      = integrar-cambios
GIT_HEAD           = f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc

GIT_STATUS_COUNT    = 1038
GIT_STAGED_COUNT    = 0
GIT_MODIFIED_COUNT  = 26
GIT_UNTRACKED_COUNT = 1012
GIT_UNMERGED_COUNT  = 0
GIT_TAGS            = 0

CANONICAL_FRONTEND = v2-integration/approved
LEGACY_FRONTEND    = src/

APPROVED_EXISTS              = YES
APPROVED_TRACKED_FILE_COUNT  = 0
APPROVED_UNTRACKED_FILE_COUNT = 379 (visibles a Git tras reglas de ignore)
                                 1.063 (físicos, sin node_modules)
                                 38.897 (físicos totales; 400 MB son node_modules)
```

**Worktrees activos (dos escritores):**

| Ruta | HEAD | Rama | Sucios |
|---|---|---|---|
| `gay chat` | `f2d9d7d1` | `integrar-cambios` | 1.038 |
| `chactivo-clean-build-4634076a` | `4634076a` | `security/clean-build-4634076a` | 3 |

**Divergencia:** `origin/main` (`c6cbad65`) ← `HEAD` tiene **3 commits sin publicar**
(`4634076a`, `8796d7fb`, `f2d9d7d1`). `origin/integrar-cambios` ya apunta a `f2d9d7d1`;
`main` local está en `a7f1c9e0`, por detrás.

Verificado con Git, no por archivos visibles.

---

## 2. Mapa del árbol de release

| PATH | PURPOSE | TRACKED/UNTRACKED | SHOULD_ENTER_RELEASE | REASON | RISK |
|---|---|---|---|---|---|
| `v2-integration/approved/` | Frontend V2 canónico | **UNTRACKED (0 / 379 visibles)** | **YES** | Es la unidad de release | **CRÍTICO**: no existe commit; se pierde con un checkout o limpieza |
| `v2-integration/approved/src/` | 50 rutas SSR + componentes | untracked | YES | Código | ALTO |
| `v2-integration/approved/public/` | fuentes Inter, iconos, manifest | untracked | YES | Activos de runtime | ALTO |
| `v2-integration/approved/scripts/` | sitemap + guard de indexabilidad | untracked | YES | `build` los ejecuta | ALTO |
| `v2-integration/approved/.output/` | build Nitro (cloudflare-module) | ignored | NO | Artefacto regenerable | MEDIO (deriva) |
| `v2-integration/approved/evidence/` | 295 capturas de evidencia | ignored | NO | Evidencia, no runtime | BAJO |
| `v2-integration/approved/delivery/` | 144 docs + capturas | parcial (9 visibles) | NO | Documentación de entrega | BAJO |
| `v2-integration/approved/node_modules/` | 400 MB | ignored | NO | Dependencias | BAJO |
| `v2-integration/.chat-before-codex-r1/` | copia previa + caché Vite | **ADDABLE (348)** | NO | Snapshot de trabajo | **ALTO** si se usa `git add -A` |
| `v2-integration/.magic-reference-codex-r1/` | prototipo Magic (549 MB) | **ADDABLE (1.386)** | NO | Referencia visual | **ALTO**: 549 MB con `node_modules` |
| `v2-integration/preserved/` | 4.629 archivos de batches | ignored | NO | Histórico | BAJO |
| `v2-integration/reference/` | `magic-approved.zip` + manifest | ignored | NO | Autoridad visual (ojo: la copia válida es el ZIP `c4d20d79…`) | MEDIO si se cita el ZIP viejo |
| `v2-integration/incoming/` | sólo `.gitkeep` | ignored | NO | Zona de entrada | BAJO |
| `v2-integration/{package.json,tsconfig,capabilities.json,environment-manifest.json,tests,src,seo,push-architecture}` | contrato de recepción | untracked, **addable** | NO (salvo manifiestos) | No es runtime | MEDIO (se confunde con release) |
| `src/` (raíz) | **V1 legacy**, 347 archivos | tracked | NO | Sigue siendo lo desplegado | **CRÍTICO** si se elimina antes del cutover |
| `scripts/` (raíz) | 7 tracked + 18 untracked (build V1) | mixto | NO | Build V1 | MEDIO |
| `dist/` (raíz) | build V1, 14 MB, del 2026-10-24 | ignored | NO | Artefacto obsoleto | MEDIO |
| `functions/` | Firebase Functions V1 (3 tracked) | tracked | NO | Legacy | BAJO |
| `_local_cert_qa_foundation/` | scratch de certificación | untracked | NO | Basura local | BAJO |
| `_win*.log`, `_z.txt`, `_w.cjs` | logs de sesión | untracked | NO | Temporales | BAJO |
| 44 × `AI_*.json`, `resp_anon_*.txt`, `a52_*.{sql,json}`, `pre_prod.json` | exports de auditoría y migración | untracked | NO | Pueden contener datos sensibles | MEDIO (deben quedar fuera o ignorarse) |
| `.env`, `.env.local`, `.env.qa-temp.local`, `.env.qa.local.LEGACY_QA_DO_NOT_USE`, `functions/.env` | secretos locales | ignored | NO | — | BAJO (protegidos) |
| `qa-gay-page-firebase-adminsdk.json` | credencial de QA | ignored | NO | — | BAJO (protegido) |

**Conteo de lo que un `git add -A` arrastraría hoy:** 1.012 entradas no rastreadas, de las
cuales **1.386 archivos / 549 MB** vienen del prototipo Magic y **348 / 11 MB** de la copia
previa. Por eso el gate prohíbe `git add -A`.

---

## 3. Gitignore / cortafuegos

Existe un cortafuegos real, en dos capas:

**Capa raíz (`.gitignore`)** — protege correctamente:

| Objetivo | Regla | Estado |
|---|---|---|
| `.env` y variantes | `.env`, `.env.local`, `.env.*.local`, `.env*LEGACY_QA_DO_NOT_USE` | ✅ |
| Credencial Firebase | `qa-gay-page-firebase-adminsdk.json` | ✅ |
| Service accounts genéricos | `credentials.json`, `secrets.json`, `config.local.js` | ✅ |
| `.vercel` | `.vercel` | ✅ |
| `node_modules`, `dist`, `build`, `coverage` | ✅ | ✅ |
| `.firebase/`, logs de emulador | ✅ | ✅ |
| Prototipo Magic antiguo | `nuevo estilo magic patterns/` | ✅ |

**Capa `v2-integration/.gitignore`** — cortafuegos del árbol V2:

- `approved/*` excluido por defecto, **con lista blanca** (`!approved/src/`, `!approved/public/`,
  `!approved/scripts/`, `!approved/package.json`, `!approved/bun.lock`, …). La lista blanca
  **funciona**: `git check-ignore` confirma que `approved/src`, `approved/package.json` y
  `approved/vite.config.ts` son **addable**. Lo que falta no es la regla: es el commit.
- `approved/evidence/`, `approved/delivery/evidence/`, `approved/.dev-server-*.log*`,
  `approved/**/node_modules/` quedan fuera explícitamente. ✅
- `preserved/`, `reference/`, `incoming/*` fuera. ✅

**Gaps reales (no modificar `.gitignore` en este gate):**

| Gap | Riesgo | Clasificación |
|---|---|---|
| `v2-integration/.chat-before-codex-r1/` no ignorado (348 archivos, incluye `.vite-cache`) | Un `git add -A` lo versiona | P0_5 |
| `v2-integration/.magic-reference-codex-r1/` no ignorado (1.386 archivos, **549 MB**, incluye `node_modules` y `.npm-cache`) | Infla el repo de forma irreversible | **BLOCKER_P0** para cualquier `add -A` |
| 44 exports de auditoría en la raíz sin regla | Pueden contener PII y entrar por accidente | P0_5 |
| `_local_cert_qa_foundation/` sin regla | Basura local | P1 |
| `_win*.log` (sí cubiertos por `*.log`), pero `_win*.err` no | Ruido | P1 |
| No hay regla para `*.zip` fuera de `reference/` | Copias de prototipo podrían versionarse | P1 |

Ningún `.env` ni credencial está **rastreado**: `git ls-files` devuelve sólo `.env.example`
(placeholders) y `scripts/verify-no-secrets.mjs`.

---

## 4. Release provenance

### ¿Es posible responder «qué commit representa Chactivo V2»?

**NO.**

Evidencia:

1. `git ls-files v2-integration | wc -l` → **0**. `git log --all -- v2-integration` → **vacío**.
   No existe ningún commit, en ninguna rama, que contenga el árbol V2.
2. El commit llamado `8796d7fb release: Chactivo V2 Stage B safe-read baseline` **no contiene V2**:
   modifica `index.html`, `package.json`, `public/*`, `src/*` — el árbol **V1**.
   El nombre del commit y su contenido discrepan.
3. `HEAD` está 3 commits por delante de `origin/main`, con 26 archivos V1 modificados sin commit.
4. No hay tags (`git tag` → 0), ni manifiesto de release, ni `TREE_HASH`, ni `DEPLOYMENT_ID`.
5. Hay **dos worktrees** vivos sobre el mismo repo, uno en `4634076a`, con cambios propios.

La única «identidad» de release hoy es el `public/version.json` de V1
(`1792933914434-f2d9d7d1`) y el build de `dist/` del 2026-10-24 — ambos de V1.

### Propuesta conceptual `V2_RELEASE_MANIFEST_R1` (no creada)

```text
RELEASE_ID        = chactivo-v2-2026.10-r1
BRANCH            = release/v2-r1
COMMIT            = <primer commit canónico — aún no existe>
CANONICAL_TREE    = v2-integration/approved
TREE_HASH         = da0c94f95664799c0203b269e6c5b077c6f925e86daa7fdb26c8ddd4d9c6a53c
                    (provisional: 379 archivos addable, 2.708.569 bytes; cambia con cada edición)
BUILD_COMMAND     = bun install --frozen-lockfile && bun run build
RUNTIME           = nitro 3.0.260603-beta · preset cloudflare-module
ENVIRONMENT       = production | qa (RUNTIME_TARGET; ausencia = production)
BACKEND_PROJECT_REF = uvggszuvxdrdbaaedqyr  (Production; QA_ALLOWED_REF = lbabocnkvdxjuddbaarn)
ARTIFACT_HASH     = <sha256 del .output empaquetado — pendiente>
DEPLOYMENT_ID     = <id del proveedor — inexistente>
ROLLBACK_TARGET   = deployment V1 actual + commit del dist de V1
```

**Advertencia:** el `TREE_HASH` provisional cubre sólo archivos; no sustituye a un commit.
Sin commit no hay procedencia, sólo una foto.

---

## 5. Vercel actual

| Elemento | Hallazgo |
|---|---|
| `vercel.json` (raíz) | `framework: vite`, `buildCommand: npm run build`, `outputDirectory: dist`, `installCommand: npm install` |
| Reglas | 21 redirects (incluye `www.chactivo.com → chactivo.com` y rutas legacy `/chat/*`, `/anonymous-forum`, `/foro-gay`), **1 rewrite SPA** a `/index.html`, 7 bloques de headers |
| `.vercel/project.json` | `projectId prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk`, `projectName "pagina-gay."`, org `team_deX8lDbMqrcHEh7o3LiG7aNk` |
| `.vercel` en Git | no rastreado (`git ls-files .vercel` → 0), ignorado por `.gitignore` |
| V2 en Vercel | **no hay** `vercel.json` ni `.vercel/` en `v2-integration/approved` |
| Segundo vector de deploy | `firebase.json` sigue con `hosting.public: "dist"` para `chat-gay-3016f`; `npm run deploy` = build + `firebase deploy` |

```text
CURRENT_VERCEL_CONFIG_TARGETS_V1 = YES
CURRENT_VERCEL_CONFIG_TARGETS_V2 = NO
V2_RUNTIME   = TanStack Start SSR sobre Nitro 3, preset cloudflare-module (Workers)
ROOT_RUNTIME = Vite + React SPA (V1), salida dist/
RUNTIME_DIVERGENCE = CONFIRMED — no es una diferencia de configuración: son dos runtimes
                     incompatibles (Worker ESM vs SPA estática)
```

El propio repo lo documenta en `V2_QA_ENVIRONMENT_PIN_DECISION_R1.md:21`:
«`preset: "cloudflare-module"` … **No hay `vercel.json`**. Vercel sería hoy un destino
hipotético, no el pipeline real.»

---

## 6. Build target de V2

| Aspecto | Valor verificado |
|---|---|
| Framework | TanStack Start `1.168.60` + TanStack Router `1.170.41` |
| Bundler | Vite `8.1.5` vía `@lovable.dev/vite-tanstack-config` |
| Servidor | Nitro `3.0.260603-beta`, **preset `cloudflare-module`** |
| Entry servidor | `src/server.ts` (wrapper SSR de errores) → `.output/server/index.mjs` |
| Salida | `.output/server` + `.output/public`; `nitro.json` del `2026-10-31T01:03Z` |
| Comandos declarados | `preview: npx wrangler dev`, `deploy: npx wrangler deploy` |
| Gestor | `bun@1.3.3` (`packageManager`), `bun.lock` 172 KB, `bunfig.toml` con guard de 24 h |
| Scripts | `build` = `prepare-public-sitemap.mjs` + `vite build`; `verify:release` = verificador de indexabilidad |
| Guard de entorno | plugin `runtimeEnvironmentGuard` falla el build si `RUNTIME_TARGET` y `VITE_RUNTIME_TARGET` discrepan o si un build de production apunta a QA |
| Rutas | 50 archivos de ruta; SSR real (no SPA) |
| **No es Vercel-nativo** | Un preset `cloudflare-module` **no corre en Vercel**. Para Vercel haría falta `NITRO_PRESET=vercel` y su propio `vercel.json` |

`dist/` **no** es el output de V2. Cualquier pipeline que asuma `dist/` está publicando V1.

**Nota de entorno local:** `bun` no está en `PATH` (vive en `~/.bun`), Node v24.21.0.
Un build reproducible exige invocar bun por ruta absoluta o instalarlo en el runner.

---

## 7. Si se hiciera deploy hoy

> Si alguien ejecutara el deploy de Production desde la raíz actual, ¿qué código existe
> riesgo de publicar?

**V1.** El proyecto Vercel `pagina-gay.` compila la raíz con `npm run build` → `dist/`
(SPA V1, 14 MB, del 2026-10-24) y publica 21 redirects y 1 rewrite de V1. En paralelo,
`firebase.json` sigue apuntando `hosting.public` a `dist/` para `chat-gay-3016f`.

```text
DEPLOY_SOURCE_CERTAINTY   = LOW — dos pipelines (Vercel raíz + Firebase Hosting), ambos V1
V1_DEPLOY_RISK            = HIGH — es el resultado por defecto, no el accidental
WRONG_ROOT_RISK           = HIGH — approved está en subdirectorio y no es un proyecto Vercel
UNTRACKED_SOURCE_RISK     = HIGH — 0 archivos de V2 en Git; el deploy dependería del disco
BUILD_ARTIFACT_DRIFT_RISK = HIGH — dist/ (24-oct, V1) vs .output/ (31-oct, V2) vs HEAD
ROLLBACK_REPRODUCIBLE     = NO — no hay deployment_id ni commit de V2 que restaurar
```

---

## 8. Variables de entorno (sólo nombres)

**V1-only (raíz, `.env.example`):**
`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`,
`VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_MEASUREMENT_ID`,
`VITE_USE_FIREBASE_EMULATOR`, `VITE_FIRESTORE_FORCE_LONG_POLLING`, `VITE_AUTH_PROVIDER`,
`VITE_ENABLE_SUPABASE` (transición).

**V2-required:**

| Variable | Clase | Nota |
|---|---|---|
| `VITE_SUPABASE_URL` | pública | debe resolver `https://uvggszuvxdrdbaaedqyr.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | pública (clave de cliente) | el manifest la marca `provided: false` |
| `RUNTIME_TARGET` | servidor | `production` (ausente) o `qa` |
| `VITE_RUNTIME_TARGET` | pública | debe coincidir con `RUNTIME_TARGET` o el build falla |
| `VITE_PUBLIC_INDEXABLE` | pública | controla indexabilidad/SEO |

**QA-only:** `VITE_QA_ALLOWED_REF` (segunda llave, `= lbabocnkvdxjuddbaarn`),
`VITE_LOCAL_VISUAL_QA` (harness `/__review`, dev-only), `VITE_RUNTIME_TARGET=qa`.

**Secretos de servidor:** `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY` —
declarados en `src/contracts/environment-manifest.json` como `server-secret-store`,
`allowedInClient: false`.

**Prohibido en cliente:** cualquier `VITE_*` con service role o `sb_secret`.
`VITE_SUPABASE_SERVICE_ROLE_KEY` aparece **sólo** en tests negativos
(`assistant-server-truth-guards.test.ts:861`), nunca en código de producción.
El uso real (`src/server/photo/route.ts:110`) lee `SUPABASE_SERVICE_ROLE_KEY` sin prefijo
`VITE_`, en el servidor.

**Riesgo de secreto en el árbol de release: BAJO.** `.env*` y la credencial de Firebase
están fuera de Git; la guarda `verify-no-secrets.mjs` escanea `dist`, `public`, `src` y
`v2-integration/approved/src`, detecta JWT `service_role` y no imprime valores.

---

## 9. Fuera de alcance

Este gate **no** declara a Chactivo listo para Production. `capabilities.json` sigue con
`remoteCertification: false` y operaciones `NOT_IMPLEMENTED_YET / BACKEND_NOT_READY`.
La conclusión aquí es sólo mecánica: **procedencia de release + cutover de build/proveedor**.

---

## 10. Plan mínimo de corrección (no ejecutado)

| STEP | ACTION | MUTATES_GIT | MUTATES_VERCEL | DEPENDENCY | RISK | VERIFY |
|---|---|---|---|---|---|---|
| 1 | Crear rama `release/v2-r1` desde `f2d9d7d1` | YES | NO | — | BAJO | `git rev-parse` |
| 2 | Ampliar `.gitignore`: `.chat-before-codex-r1/`, `.magic-reference-codex-r1/`, exports raíz | YES | NO | 1 | BAJO | `git status -uall` baja de 1.038 |
| 3 | `git add` **selectivo** de `v2-integration/approved` + manifiestos de contrato (nunca `-A`) | YES | NO | 2 | MEDIO | staging = 379 archivos, 2,7 MB |
| 4 | Primer commit canónico V2 con `TREE_HASH` real | YES | NO | 3 | MEDIO | `git ls-files v2-integration/approved` ≠ 0 |
| 5 | Crear `V2_RELEASE_MANIFEST_R1.json` con los 12 campos | YES | NO | 4 | BAJO | hash/commit coinciden |
| 6 | Decidir runtime: **Cloudflare (actual)** o **Vercel** (`NITRO_PRESET=vercel` + `vercel.json` en approved) | NO | NO | — | **ALTO**: cambia el artefacto | build local con el preset elegido |
| 7 | Build reproducible en worktree limpio (`bun install --frozen-lockfile && bun run build && bun run verify:release`) | NO | NO | 4,6 | MEDIO | hash del `.output` estable entre dos builds |
| 8 | Proyecto Vercel **Preview** separado de `pagina-gay.`, `rootDirectory` = `v2-integration/approved`, matriz de env Preview≠Production | NO | YES | 6,7 | MEDIO | preview responde SSR, sin assets V1 |
| 9 | Smoke de preview (rutas, 404, redirects, guard de entorno) y fijar `DEPLOYMENT_ID` + rollback | NO | YES | 8 | BAJO | checklist firmado |

La promoción a Production queda **fuera** de este plan: exige los gates de backend.

---

## 11. Clasificación

| # | Hallazgo | Clase |
|---|---|---|
| 1 | `v2-integration/approved` con **0 archivos rastreados**; no existe commit de V2 | **BLOCKER_P0** |
| 2 | Raíz configurada para publicar **V1** en Vercel (`pagina-gay.`) y en Firebase Hosting (`dist/`) | **BLOCKER_P0** |
| 3 | V2 compila a **cloudflare-module**; no hay configuración Vercel ni preset compatible | **BLOCKER_P0** |
| 4 | `.magic-reference-codex-r1` (549 MB) y `.chat-before-codex-r1` (348 archivos) **addable** → `git add -A` contamina el repo | P0_5 |
| 5 | Sin `RELEASE_MANIFEST`, sin tag, sin `DEPLOYMENT_ID` → rollback no reproducible | P0_5 |
| 6 | 44 exports de auditoría/migración sin ignorar en la raíz | P0_5 |
| 7 | `dist/` V1 obsoleto y `.output/` V2 conviviendo en disco | P1 |
| 8 | `bun` fuera de `PATH` en el entorno local; build no reproducible tal cual | P1 |
| 9 | Segundo worktree activo como escritor simultáneo | P1 |
| 10 | Logs y scratch local (`_win*.err`, `_local_cert_qa_foundation/`) | P1 |
| 11 | `.env*` y credencial de Firebase presentes en disco | NOT_BLOCKER (ignorados, no rastreados) |
| 12 | `VITE_SUPABASE_SERVICE_ROLE_KEY` en el árbol | NOT_BLOCKER (sólo tests negativos) |
| 13 | `evidence/`, `preserved/`, `reference/` | NOT_BLOCKER (ignorados) |

---

## Salida final

```text
GATE = V2_RELEASE_PROVENANCE_AND_VERCEL_CUTOVER_READINESS_R1

PHYSICAL_REPO_PATH = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat
BRANCH = integrar-cambios
HEAD = f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc

APPROVED_TRACKED_FILE_COUNT = 0
APPROVED_RELEASE_READY = NO

CURRENT_RELEASE_REPRODUCIBLE = NO
V1_DEPLOY_RISK = HIGH
V2_BUILD_TARGET_IDENTIFIED = YES (TanStack Start + Vite + Nitro, preset cloudflare-module)
V2_VERCEL_CONFIG_READY = NO
ROLLBACK_REPRODUCIBLE = NO

SECRET_RISK_IN_RELEASE_TREE = LOW
UNTRACKED_SOURCE_RISK = HIGH

REAL_P0_BLOCKERS =
1. v2-integration/approved no tiene ningún archivo rastreado: no existe commit que represente V2.
2. La raíz despliega V1 en Vercel (pagina-gay.) y Firebase Hosting (dist/).
3. V2 compila para cloudflare-module; no hay vercel.json ni preset Vercel.

FALSE_OR_STALE_BLOCKERS_REMOVED =
- .env y qa-gay-page-firebase-adminsdk.json NO están rastreados (ignorados y ausentes de Git).
- VITE_SUPABASE_SERVICE_ROLE_KEY no es un secreto vivo: sólo aparece en tests negativos.
- El cortafuegos de .gitignore para approved YA existe con lista blanca; falta el commit, no la regla.
- evidence/, preserved/, reference/ e incoming/ ya están fuera de Git.

MINIMUM_RELEASE_FREEZE_STEPS = 9 (rama → ignore → add selectivo → commit → manifest →
runtime → build reproducible → preview Vercel → smoke + rollback)

SAFE_PREVIEW_DEPLOY_PLAN_DEFINED = YES

QA_CHANGED = NO
PRODUCTION_CHANGED = NO
VERCEL_DEPLOYED = NO
GIT_COMMIT = NO
GIT_PUSH = NO

FINAL_VERDICT = V2_RELEASE_PROVENANCE_AND_VERCEL_CUTOVER_READINESS_R1_PARTIAL
```

**STOP.** No se implementan los hallazgos. No se congela, no se commitea, no se despliega.
