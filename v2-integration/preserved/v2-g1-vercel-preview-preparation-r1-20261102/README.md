# V2 · G1 — Preparación de Preview en Vercel (paquete de release)

| campo | valor |
|---|---|
| Gate | `V2_G1_VERCEL_PREVIEW_PREPARATION_R1` |
| Rol | `RELEASE / VERCEL / PREVIEW PREPARATION` |
| Modo | `PREPARATION / READ-ONLY` — **no** deploy, **no** push, **no** Production |
| Fecha | 2026-11-02 |
| Repo | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| Raíz canónica | `v2-integration/approved` |
| HEAD observado | `f2d9d7d1` |
| Paquete | `v2-integration/preserved/v2-g1-vercel-preview-preparation-r1-20261102/` |

---

## §0 · Qué es este paquete

Todo lo necesario para que, cuando MORADO cierre Norms + Principal y exista **freeze final**,
se pase de `G0` a `PREVIEW` **ejecutando**, no investigando.

Este paquete **no implementa** nada, **no despliega** nada y **no modifica** ningún archivo del
producto. Contiene el plan verificado, la matriz de entorno, los candidatos de configuración
(sin aplicar), los comandos futuros exactos, el verificador posterior, el rollback y las guardas
anti-despliegue de V1.

## §1 · Contenido

| archivo | para qué |
|---|---|
| `README.md` | este documento: alcance, freeze, bloqueadores |
| `PREVIEW_BUILD_PLAN.md` | working dir, package manager, install/build, preset Nitro, output, SSR, health, robots, sitemap |
| `PREVIEW_ENV_MATRIX.md` | inventario exacto de variables CLIENT `VITE_*` y SERVER, con guarda QA |
| `VERCEL_CONFIG_CANDIDATE.md` | candidatos y diffs exactos **no aplicados** |
| `PREVIEW_DEPLOY_COMMANDS.md` | comandos futuros, PREVIEW separado visualmente de PRODUCTION |
| `PREVIEW_VERIFIER.md` | chequeos posteriores al deploy de preview |
| `PREVIEW_ROLLBACK.md` | retirar preview defectuoso, volver al anterior, no tocar Production, conservar evidencia |
| `V1_V2_MISDEPLOY_GUARDS.md` | detección inmediata de `V1 desplegada` vs `V2 correcta` |
| `STATUS.json` | estado legible por máquina + bloqueadores + puntos de reanudación |
| `SHA256SUMS.txt` | integridad del paquete |

## §2 · El hallazgo que ordena todo el gate

El preset Nitro con el que se construye hoy **no es Vercel**. Medido en el propio código
instalado, no supuesto:

```
@lovable.dev/vite-tanstack-config 2.26.5 · dist/index.js:1184
    nitroOpts = { defaultPreset: "cloudflare-module", ...userNitroOpts }

nitro 3.0.260603-beta · dist/_chunks/nitro.mjs:532
    let preset = configOverrides.preset || process.env.NITRO_PRESET || process.env.SERVER_PRESET;
    # si no hay preset → dist/_presets.mjs:1900-1913 → resolvePreset(opts.defaultPreset) = cloudflare-module
```

No existe autodetección por `VERCEL=1`: en `nitro@3.0.260603-beta` no hay ninguna lectura de
`process.env.VERCEL*` fuera de `VERCEL_DEPLOYMENT_ID` y `VERCEL_SKEW_PROTECTION_ENABLED`.

Consecuencia: **con la configuración actual, un build en Vercel emite un worker de Cloudflare en
`.output/` y nunca `.vercel/output`.** Sin `.vercel/output` no hay Build Output API, y Vercel cae a
su detección de framework (`vite` → `dist/`), que en `v2-integration/approved` **no existe**.
Ese es el fallo que G1 evita: no es un fallo de producto, es de plataforma, y se corrige sin tocar
producto (`NITRO_PRESET=vercel`) o con un cambio de 4 líneas en `vite.config.ts` (CANDIDATE 2, ver
`VERCEL_CONFIG_CANDIDATE.md`).

## §3 · Segundo hallazgo: el artefacto local está desfasado

| medida | valor |
|---|---|
| `v2-integration/approved/.output/nitro.json` → `date` | `2026-11-02T18:40:27.966Z` |
| `src/server.ts` mtime (UTC) | `2026-11-02 19:31:42` |
| `api/health` en `.output/server/_ssr/ssr.mjs` | **0 ocurrencias** |
| `api/health` en `src/server.ts` | **presente** (`healthResponse`, líneas 58-75) |

El artefacto es 51 minutos más antiguo que la ruta de salud. Por tanto: **el preview exige un
build nuevo después del freeze** y la guarda pre-deploy tiene que afirmar que el marcador de
`/api/health` está dentro del artefacto. Un `vercel deploy --prebuilt` sobre el `.output` actual
publicaría un preview sin `/api/health`, y el verificador lo leería como anomalía.

> Corolario para el verificador: **`/api/health` 404 no prueba que sea V1** (V1 también responde
> 404 ahí por su rewrite). Prueba que el artefacto está desfasado. Ver `V1_V2_MISDEPLOY_GUARDS.md` §4.

## §4 · Tercer hallazgo: un build QA no puede usar el comando de build de producción

`src/shared/runtime-environment.ts:157-162` + `vite.config.ts:39-47` (plugin `chactivo:runtime-environment-guard`):

```
mode === 'production' && RUNTIME_TARGET === 'qa'  →  throw 'qa_in_production_build'   (el build falla)
RUNTIME_TARGET y VITE_RUNTIME_TARGET definidos y distintos  →  throw 'entorno incoherente'
```

`vite build` sin `--mode` resuelve `mode = "production"` (`vite/dist/node/chunks/node.js:32930`
→ `resolveConfig(inlineConfig, "build", "production", "production")`).

Por tanto el preview **no** se construye con `bun run build` + `RUNTIME_TARGET=qa`: eso falla a
propósito. El comando de build del preview es `vite build --mode qa`. Verificado además que
`--mode qa` **no** degrada el artefacto: `NODE_ENV` sigue siendo `production` (sólo cambia
`import.meta.env.MODE`), así que `import.meta.env.PROD` continúa en `true` y el código no cambia
de rama.

## §5 · Freeze de este gate

```
CODE_CHANGED             = NO      (0 archivos de producto editados)
APPROVED_CHANGED         = NO      (0 archivos creados o modificados en v2-integration/approved)
SQL_CHANGED              = NO
SUPABASE_QA_CHANGED      = NO
SUPABASE_PROD_CHANGED    = NO
PRODUCTION_CHANGED       = NO
VERCEL_CHANGED           = NO      (ni link, ni env, ni proyecto, ni deployment)
DEPLOY                   = NO
PUSH                     = NO
BUILD_EXECUTED           = NO      (el .output existente es anterior a este gate)
```

Artefactos escritos: **este paquete, y nada más**. La sonda sobre `.output` se hizo con `node`
importando el worker **ya construido**: sin ejecutar build y sin red.

## §6 · Bloqueadores vigentes (heredados; ninguno introducido aquí)

| id | bloqueador | quién lo cierra | estado |
|---|---|---|---|
| **B-01** | `v2-integration/approved` tiene **0 archivos en Git** (`git ls-files v2-integration` → 0). Un proyecto Vercel con integración Git y Root Directory `v2-integration/approved` construiría un árbol vacío. | Owner: **ruta A** (deploy desde local, sin Git) o **ruta B** (versionar `approved`, exige push) | **ABIERTO** — condiciona `PREVIEW_DEPLOY_COMMANDS.md` |
| **B-02** | Cabeceras de V1: `HEADERS_AVAILABLE_IN_APPROVED = 0/7`. El preset `vercel` no las crea; exigen `nitro.config.ts` con `routeRules`. | HG-03 (fuera de G1) | **ABIERTO** — el verificador **no** las certifica |
| **B-03** | Preset `cloudflare-module` → sin `.vercel/output`. | CANDIDATE 1 (`NITRO_PRESET=vercel`, sin tocar producto) o CANDIDATE 2 (código) | **RESUELTO EN PAPEL** — no aplicado |
| **B-04** | `bun` no está en PATH en esta máquina (`bun --version` → no reconocido) y el script `build` lo invoca. | Owner: instalar bun 1.3.3 **o** usar `vercel deploy` (build remoto) | **ABIERTO** |
| **B-05** | No existe proyecto Vercel de V2 ni `.vercel/` en `approved`; el único enlazado es el de V1 (`<raíz>/.vercel/project.json` → `pagina-gay.`, `prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk`). | Owner: `vercel link` sobre `approved` | **ABIERTO** — acción del owner |
| **B-06** | `VITE_PUBLIC_INDEXABLE=false` en Preview; `true` sólo en el build de producción futuro. | Owner, al crear variables | **PLANIFICADO** |
| **R-01** | Disco: **21,07 GB libres** (medido hoy). Un build de este repo consumió ~640 MB en la medición del 2026-10-31. Margen para uno; no para encadenar cinco. | Owner si se encadenan builds | riesgo |
| **R-02** | El preset `vercel` de `nitro@3.0.260603-beta` es **beta**. La primera ejecución valida `.vercel/output/config.json` **antes** de desplegar, no después. | Ejecutor de G1 | riesgo |
| **R-03** | El bundle de cliente contiene **los dos** refs de Supabase (`RUNTIME_ENVIRONMENTS`). Un `grep uvggszuvxdrdbaaedqyr` sobre el artefacto da hit legítimo y **no** prueba target equivocado. | Quien escriba los tests | riesgo de instrumento |

## §7 · G0

```
G0_EXECUTED = NO
G0_STATE    = G0_WAITING_FOR_FINAL_PRODUCT_WRITES
```

MORADO sigue escribiendo Norms + Principal. G1 **no** espera a G0 para quedar listo: el paquete se
completa igual. Lo único que G0 habilita es **congelar las hashes** de lo que G1 va a construir y
disparar el build.

## §8 · Orden de ejecución cuando llegue el freeze

1. `G0` cierra y MORADO declara freeze.
2. Re-medir `git` y mtimes; registrar el hash de `src/` **en ese momento** (este paquete no las fija).
3. Cerrar **B-04** (bun) y **B-05** (proyecto Vercel + `vercel link`).
4. Aplicar **una** de las dos correcciones de preset (CANDIDATE 1 preferida).
5. Crear variables de Preview según `PREVIEW_ENV_MATRIX.md` (QA-only).
6. Build según `PREVIEW_BUILD_PLAN.md` §4.
7. Guardas pre-deploy de `V1_V2_MISDEPLOY_GUARDS.md` §3 — si una falla, **no se despliega**.
8. Deploy de preview con `PREVIEW_DEPLOY_COMMANDS.md` §A.
9. Verificador de `PREVIEW_VERIFIER.md` con evidencia guardada.
10. Sólo entonces, otro gate decide Production.

```
FINAL_VERDICT = G1_PREVIEW_PACKAGE_READY
```
