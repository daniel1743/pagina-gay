# V2 · Migración del build a Vercel — preflight previo a HG-03

| campo | valor |
|---|---|
| Gate | `V2_VERCEL_BUILD_MIGRATION_R1_READONLY_PREFLIGHT` |
| Agente | AGENTE 1 CIAN · **Modo:** `READ_ONLY PREFLIGHT` |
| Repo | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` · **Canonical:** `v2-integration/approved` |
| Fecha | 2026-10-31 |
| Evidencia | `V2_VERCEL_BUILD_MIGRATION_R1_READONLY_PREFLIGHT_EVIDENCE/` (`measurements.json`, `redirect-coverage.json`) |

Este gate **no implementa** `V2_VERCEL_BUILD_MIGRATION_R1`. Prepara su delta exacto. No se ha editado
ningún archivo del producto: CODEX puede estar tocando el frontend de Chat y el árbol se deja quieto.

---

## §1 · Inspección

| elemento | estado medido |
|---|---|
| `v2-integration/approved/vite.config.ts` | `defineConfig({ tanstackStart, vite })`. **No** pasa opción `nitro`. El preset lo pone el plugin de Lovable como `defaultPreset: "cloudflare-module"` |
| `v2-integration/approved/package.json` | `build: "bun scripts/prepare-public-sitemap.mjs && vite build"` · `packageManager: bun@1.3.3` · `nitro 3.0.260603-beta` · `vite 8.1.5` |
| `v2-integration/approved/vercel.json` | **no existe** |
| `vercel.json` (raíz) | **es de V1**: `buildCommand: npm run build`, `outputDirectory: dist`, `framework: vite`, 21 redirects, 1 rewrite SPA, 7 grupos de cabeceras |
| `.output/` (raíz) | **no existe** |
| `v2-integration/approved/.output/` | existe (4,2 MB): `public/`, `server/index.mjs` (worker `export default` de Cloudflare), `server/wrangler.json`, `nitro.json` con `"preset": "cloudflare-module"` |
| `.vercel/output/` | **no existe** ni en la raíz ni en `approved` |
| `wrangler.json` | no hay ninguno en el repo; el único es **generado** en `.output/server/wrangler.json` (388 B) |
| Redirects legacy | `src/v2/legacy-routes.json` (41 reglas) + `src/v2/legacy-routes.ts` + resueltos en `src/server.ts` **antes** del SSR, incluido `legacyHostRedirect` para `www.` |
| Cabeceras actuales | **ninguna en código de V2**. El único `_headers` es generado por nitro para Cloudflare: `/assets/*` → `cache-control: public, max-age=31536000, immutable` (sin `Access-Control-Allow-Origin`) |
| Preset Nitro actual | `cloudflare-module` (`config: { cloudflare: { deployConfig: true, nodeCompat: true } }`) |
| Enlace Vercel de la raíz | `.vercel/project.json` → `"projectName": "pagina-gay."`, `projectId: prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk` (proyecto de **V1**) |
| `approved` en Git | **0 archivos versionados** (`git ls-files v2-integration` = 0); no hay `.git` anidado; no está ignorado |

---

## §2 · Medidas

```
CURRENT_NITRO_PRESET = cloudflare-module
CURRENT_BUILD_OUTPUT = v2-integration/approved/.output/{public,server,package.json,nitro.json}
                       (worker Cloudflare + .output/server/wrangler.json; sin .vercel/output)

APPROVED_VERCEL_JSON_EXISTS = NO
ROOT_VERCEL_JSON_IS_V1      = YES
VERCEL_OUTPUT_CONFIG_EXISTS = NO
WRANGLER_OUTPUT_PRESENT     = YES   (.output/server/wrangler.json, 388 B, generado)

LEGACY_REDIRECTS_CODE_COVERAGE = 21/21
HEADERS_AVAILABLE_IN_APPROVED  = 0/7  (1/7 parcial)
```

### 2.1 Redirects — 21/21, con una diferencia que conviene registrar

Los 21 redirects de `vercel.json` (raíz) tienen regla equivalente en `src/v2/legacy-routes.json`,
incluidas las variantes con barra final, porque `normalizeLegacyPath()` colapsa barras y quita la
barra final antes de comparar (`legacy-routes.ts:32-37`).

| cobertura | n |
|---|---|
| host `www.chactivo.com` → apex | 1 (`legacyHostRedirect`) |
| misma ruta, mismo destino | 14 |
| misma ruta, **un salto más** en V2 | 6 |
| **sin cobertura** | **0** |

Los 6 del salto extra son `/chat/hablar-primero`, `/anonymous-forum` y `/foro-gay` (×2 cada uno por la
barra final): V1 los manda a `/chat/principal` y V2 los manda a `/chat/salas`, que es donde
`/chat/principal` acaba igualmente —es una regla del mismo mapa—. **El destino final coincide; el
recorrido tiene un 301 intermedio.** No es un defecto, pero un test que compare la cabecera `Location`
del primer salto contra `vercel.json` dará rojo y hay que saber por qué.

### 2.2 Cabeceras — 7 grupos de V1, 0 completos en V2

| # | fuente | cabeceras | ¿en `approved`? |
|---|---|---|---|
| 1 | `/(.*)` | ACAO · ACAM · ACAH · `X-Content-Type-Options` · `X-Frame-Options` · `X-XSS-Protection` · `Referrer-Policy` | **NO** |
| 2 | `/anonymous-chat` | `X-Robots-Tag: noindex, follow` | **NO** (la ruta hoy **301** → `/entrar`) |
| 3 | `/anonymous-chat/` | idem | **NO** (idem) |
| 4 | `/static/(.*)` | ACAO `*` · `Cache-Control` immutable | **NO** |
| 5 | `/assets/(.*)` | ACAO `*` · `Cache-Control` immutable | **PARCIAL** — sólo `Cache-Control`, y sólo por el `_headers` de Cloudflare |
| 6 | `/sitemap.xml` | `Content-Type: application/xml; charset=utf-8` · `Cache-Control: 3600` | **NO** |
| 7 | `/robots.txt` | `Content-Type: text/plain; charset=utf-8` · `Cache-Control: 3600` | **NO** |

Dos matices medidos, para no inflar el hueco ni minimizarlo:

- Los grupos **2 y 3** apuntan a una ruta que V2 ya no sirve: `/anonymous-chat` está en el mapa como
  `301 → /entrar`. Exigir `X-Robots-Tag` sobre un 301 no aporta nada. Cuentan como hueco formal,
  no como hueco de comportamiento.
- Los `Content-Type` de los grupos 6 y 7 los infiere la plataforma por extensión (`.xml`, `.txt`).
  Lo que **no** se hereda es el `Cache-Control` ni el charset explícito.

Con todo, `HEADERS_AVAILABLE_IN_APPROVED = 0/7` en sentido estricto (ningún grupo completo) y el
objetivo del gate —7/7— exige implementarlos.

### 2.3 Un detalle de T-3 que el preflight destapa

El bundle de cliente contiene **los dos** refs de Supabase (`uvggszuvxdrdbaaedqyr` Production y
`lbabocnkvdxjuddbaarn` QA) en `public/assets/runtime-*.js`: es el mapa `RUNTIME_ENVIRONMENTS`, no una
selección. La elección ocurre por `RUNTIME_TARGET`, con Production por ausencia
(`DEFAULT_RUNTIME_TARGET = 'production'`, `runtime-environment.ts:33`; `PRODUCTION_REF`, `:35`).

**Trampa:** un `grep lbabocnkvdxjuddbaarn` sobre el artefacto dará hit y **no** prueba un target
equivocado. T-3 se mide por el valor resuelto, no por la presencia del literal.

---

## §3 · Delta exacto de HG-03

```
FILES_THAT_HG03_MUST_CHANGE = [
  "v2-integration/approved/vite.config.ts",
  "v2-integration/approved/nitro.config.ts   (NUEVO)",
  "v2-integration/approved/package.json",
  "v2-integration/approved/.gitignore"
]
```

**Por qué las cabeceras no caben en `vite.config.ts`:** el tipo `nitro` que expone
`@lovable.dev/vite-tanstack-config` sólo admite `preset`, `output` y `cloudflare`
(`dist/index.d.ts:66-77`) — **no** `routeRules`. Pasarlo ahí es un error de tipos y `typecheck`
caería. Nitro carga además `nitro.config.ts` desde `rootDir` vía c12 y las claves inline tienen
precedencia por clave (`_loadUserConfig`, `_chunks/nitro.mjs:527-556`), así que el reparto correcto es:
**preset por la opción tipada, `routeRules` por el archivo**.

### 3.1 `v2-integration/approved/vite.config.ts`

| | |
|---|---|
| **CURRENT_STATE** | `defineConfig({ tanstackStart: {...}, vite: { plugins: [reviewHarnessPlugin(), runtimeEnvironmentGuard()] } })`. Sin opción `nitro`, así que el plugin aplica `defaultPreset: "cloudflare-module"` → `.output/` de Cloudflare con `wrangler.json`. |
| **REQUIRED_CHANGE** | Añadir **una** clave: `nitro: { preset: 'vercel' }`. Nada más — el resto va en `nitro.config.ts` (§3.2). |
| **WHY** | El preset `vercel` de nitro 3.0.260603-beta escribe `.vercel/output/{config.json,functions/__server.func,static/}` (Build Output API v3, `_presets.mjs:1633-1703`) y **traduce `routeRules.headers` a `routes[].headers` de `config.json`** (`generateBuildConfig`, `_presets.mjs:1422-1450`). Es la única vía soportada por el plugin de Lovable para salir de Cloudflare fuera del sandbox: `LOVABLE_NITRO_PRESETS` sólo admite `cloudflare-module` y `lovable-fetch-bundle` **dentro** del sandbox, y aquí no se está en sandbox (`index.js:1184-1215`). |
| **ROLLBACK** | Revertir el commit de HG-03. El build vuelve a `cloudflare-module` y a `.output/`; no hay estado remoto que deshacer, porque el cambio vive en el árbol de build. `ROLLBACK_TO_EXPOSED_BUILD` no aplica: no toca Firebase ni el V1. |

### 3.2 `v2-integration/approved/nitro.config.ts` (NUEVO)

| | |
|---|---|
| **CURRENT_STATE** | El archivo **no existe**. `nitro.config.ts` y `nitro.json` están ausentes de `approved/`: nitro arranca sin configuración de usuario y `routeRules` queda vacío, así que el artefacto no puede emitir ninguna de las 7 cabeceras de §2.2. |
| **REQUIRED_CHANGE** | Crear el archivo con los 7 grupos traducidos a `routeRules.headers`, `defineConfig` importado de `nitro/config` (export real: `['defineConfig', 'defineNitroConfig']`, medido). Sin `preset`: el preset sigue viniendo de `vite.config.ts` (§3.1) y la clave inline gana por clave. |

```ts
// v2-integration/approved/nitro.config.ts — NUEVO en HG-03
import { defineConfig } from 'nitro/config'

const IMMUTABLE = 'public, max-age=31536000, immutable'

export default defineConfig({
  routeRules: {
    '/**': {
      headers: {
        'Access-Control-Allow-Origin': 'https://chactivo.com',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'X-Requested-With, Content-Type, Authorization',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    },
    '/static/**': { headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': IMMUTABLE } },
    '/assets/**': { headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': IMMUTABLE } },
    '/sitemap.xml': {
      headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
    },
    '/robots.txt': {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
    },
    '/anonymous-chat': { headers: { 'X-Robots-Tag': 'noindex, follow' } },
    '/anonymous-chat/': { headers: { 'X-Robots-Tag': 'noindex, follow' } },
  },
})
```

| | |
|---|---|
| **WHY** | `generateBuildConfig` (`_presets.mjs:1422-1450`) recorre `nitro.options.routeRules`, convierte cada clave con `path.replace("/**", "/(.*)")` y emite `routes[].headers`. La traducción es **literal**: `/**` → `/(.*)`, `/assets/**` → `/assets/(.*)`, es decir los mismos `source` que `vercel.json`, sin reescribir comodines a mano. Es la única vía de implementar las cabeceras: el tipo `nitro` del plugin no las acepta (§3, nota) y `routeRules` sí existe en la configuración de nitro que carga c12. |
| **ROLLBACK** | Borrar el archivo. El build sigue compilando (nitro sin config de usuario) y vuelve a `HEADERS_AVAILABLE_IN_APPROVED = 0/7`; no hay efecto en runtime ni en `dev`. |

**Dos matices medidos que HG-03 debe conocer de antemano:**

- **Grupos 2 y 3 (`/anonymous-chat`) son formales, no de comportamiento.** V2 sirve esa ruta como
  `301 → /entrar` (`legacy-routes.json`), así que la cabecera viaja sobre un 301. Mantenerlos cierra
  `HEADERS_GAP` a 0/7 sin cambiar nada observable; quitarlos deja 5/7 y hay que declarar la renuncia.
  El código de arriba los mantiene, que es la opción que no pierde nada.
- **El orden de emisión de nitro está invertido respecto a V1.** `generateBuildConfig` ordena
  `routeRules` por profundidad **descendente** (`b[0].split(/\/(?!\*)/).length - a[0]...`, `:1423`):
  concreta primero, `/(.*)` **al final**. `vercel.json` declara `/(.*)` **primero**. Las dos únicas
  claves que colisionan son `Access-Control-Allow-Origin` —`https://chactivo.com` en el grupo 1, `*`
  en los grupos 4 y 5—. Si el CDN aplica la última regla que casa como ganadora, un asset saldría con
  ACAO `https://chactivo.com` en vez de `*`. **No se asume ninguna de las dos cosas**: P-3 (§5) mide
  `Access-Control-Allow-Origin` sobre `/assets/<hash>.js` y exige `*`. Si sale el valor del grupo 1,
  la corrección es declarar los grupos 4 y 5 en `vercel: { config: { routes: [...] } }` dentro de
  este mismo archivo, no en `vite.config.ts`.

### 3.3 `v2-integration/approved/package.json`

| | |
|---|---|
| **CURRENT_STATE** | `"build": "bun scripts/prepare-public-sitemap.mjs && vite build"`. **`bun` no está en PATH de esta máquina** (`node v24.21.0`, `npm 11.19.0`). |
| **REQUIRED_CHANGE** | `"build": "node scripts/prepare-public-sitemap.mjs && vite build"`, y opcionalmente `"build:vercel": "VITE_PUBLIC_INDEXABLE=true npm run build"`. El script `.mjs` sólo usa `node:fs`; es compatible tal cual. |
| **WHY** | Con `bun` en el comando, `npm run build` **falla aquí** antes de compilar: HG-03 no podría generar `.vercel/output` en local. Es el runner, no el script: `scripts/prepare-public-sitemap.mjs:1` importa `node:fs` y no necesita Bun. |
| **ROLLBACK** | Revertir el commit. Nada más depende del runner; `dev`, `typecheck`, `test` no cambian. |

### 3.4 `v2-integration/approved/.gitignore`

| | |
|---|---|
| **CURRENT_STATE** | Ignora `node_modules`, `dist`, `.output`, `.nitro`, `.wrangler/`, `.dev.vars`. **No** ignora `.vercel`. |
| **REQUIRED_CHANGE** | Añadir `.vercel` (y `.vercel/output`). |
| **WHY** | `vercel link` crea `approved/.vercel/project.json` —un id de proyecto y de org— y el build deja `.vercel/output/`. Sin la entrada, el día que `approved` entre en Git se versionaría un artefacto de 4 MB y un id de proyecto por entorno. |
| **ROLLBACK** | Quitar la línea. Sin efecto en runtime. |

### 3.5 Lo que HG-03 **no** debe crear

- **`v2-integration/approved/vercel.json`**: con Build Output API, la configuración de rutas y
  cabeceras vive en `.vercel/output/config.json`, que nitro genera. Añadir un `vercel.json` aparte
  crea dos fuentes de verdad para lo mismo. Sólo tendría sentido en la ruta B (§4.1), y entonces
  contendría `buildCommand` y nada de cabeceras.
- **`wrangler.json` en el repo**: hoy no existe y no debe existir; es un artefacto de nitro.
- **Ningún archivo de `src/`**: ni redirects ni cabeceras requieren código de aplicación.

---

## §4 · Matriz T-1 … T-5

| test | CURRENT | EXPECTED_AFTER_HG03 | por qué el estado actual |
|---|---|---|---|
| **T-1** proyecto ≠ V1 | **FAIL** | PASS | El único proyecto enlazado es el de la raíz: `.vercel/project.json` → `pagina-gay.` (`prj_oKQg9eR…`). `approved` no tiene `.vercel/`. HG-03 obliga a `vercel link` sobre un proyecto **nuevo** |
| **T-2** deployment existe y listo | **NOT_RUN** | PASS | No hay ningún deployment de V2: no existe `.vercel/output` ni id de deployment |
| **T-3** ref del build = Production | **PASS** (source) | PASS | `DEFAULT_RUNTIME_TARGET = 'production'` y `RUNTIME_ENVIRONMENTS.production.projectRef = uvggszuvxdrdbaaedqyr`. Debe **re-medirse sobre el artefacto desplegado** (§2.3) |
| **T-4** `RUNTIME_TARGET` ≠ `qa` | **PASS** | PASS | `runtimeEnvironmentGuard()` (plugin `apply: 'build'`) lanza `qa_in_production_build` si el servidor resuelve QA, y falla si `RUNTIME_TARGET` y `VITE_RUNTIME_TARGET` discrepan (`vite.config.ts:28-58`) |
| **T-5** el dominio asignado es el apex | **NOT_RUN** | PASS | La asignación de dominio ocurre en HG-03; hoy el apex sirve V1 |

Ninguno de los cinco puede darse por bueno después de HG-03 sin medirlo sobre el deployment real:
T-1 y T-5 lo exige el panel, T-2 el id, T-3/T-4 el artefacto.

---

## §5 · Plan de preview (lo que verificaremos **después**)

Se ejecuta sobre el deployment de preview de HG-03, **antes** de asignar `chactivo.com`.

| # | comprobación | cómo | criterio |
|---|---|---|---|
| P-1 | `.vercel/output/config.json` existe | `test -f v2-integration/approved/.vercel/output/config.json` y `jq '.version'` | existe y `version == 3` |
| P-2 | `wrangler.json` **ausente** del artefacto Vercel | `find .vercel/output -name 'wrangler.json'` y `ls .output/server/wrangler.json 2>/dev/null` | 0 resultados; el `.output/` de Cloudflare no se usa |
| P-3 | 7/7 cabeceras | `curl -sSI` sobre `/`, `/assets/<hash>.js`, `/static/…`, `/sitemap.xml`, `/robots.txt`, `/anonymous-chat` | cada grupo con **todas** sus cabeceras, valores idénticos a `vercel.json`, salvo los grupos 2/3 si se declaran obsoletos. **Criterio duro:** `Access-Control-Allow-Origin` en `/assets/<hash>.js` y en `/static/…` debe ser `*`, **no** `https://chactivo.com` — es donde el orden invertido de §3.2 se manifestaría |
| P-4 | preview `/` = HTTP 200 | `curl -sS -o /dev/null -w '%{http_code}'` | `200` y HTML con `<html lang="es">` |
| P-5 | 21 redirects medibles después | script `redirect-coverage` + `curl -sSI` de las 21 URLs contra el preview | 21/21 con `301` y `Location` correcto; los 6 del salto extra se comparan contra su destino **final** |
| P-6 | T-1…T-5 sobre el deployment | `vercel inspect <id>` + panel | los cinco en PASS |

Además, dos comprobaciones que el plan de preview **no** debe olvidar aunque el gate no las enumere:

- **P-7** — `VITE_PUBLIC_INDEXABLE=true` en el build de producción. Sin el flag, `prepare-public-sitemap.mjs`
  es fail-closed: no publica ni una URL y `robots.txt` bloquea todo el rastreo. Un preview de HG-03
  sin el flag es correcto; el build de **producción** sin el flag, no.
- **P-8** — `/__review` debe devolver 404 en el deployment. El arnés es `apply: 'serve'`; si aparece,
  algo lo empaquetó y hay que parar.

---

## §6 · Freeze

```
CODE_CHANGED       = NO
APPROVED_CHANGED   = NO
PRODUCTION_CHANGED = NO
VERCEL_CHANGED     = NO
DEPLOY             = NO

FROZEN_REGRESSIONS    = 0
UNRELATED_FILES_CHANGED = 0
```

Sin `git add`/`commit`/`push`, sin `vercel link`, sin `vercel deploy`, sin tocar el proyecto de V1 ni
`chactivo.com`. Los únicos artefactos escritos son este informe y dos JSON de evidencia.

---

## §7 · Bloqueadores y riesgos

| id | clase | descripción | quién lo cierra |
|---|---|---|---|
| **B-01** | **BLOQUEADOR de la ruta B** | `v2-integration/approved` tiene **0 archivos en Git**. Un proyecto Vercel con integración Git y Root Directory `v2-integration/approved` construiría un árbol vacío. | Decisión del owner: **ruta A** (recomendada, `vercel deploy --prebuilt` desde local, sin Git) o **ruta B** (versionar `approved`; cambia el repo) |
| **B-02** | BLOQUEADOR | `HEADERS_GAP = 7/7`: ninguna de las 7 agrupaciones existe en V2. | HG-03 vía `nitro.config.ts` / `routeRules` (§3.2) |
| **B-03** | BLOQUEADOR | Preset `cloudflare-module` → no hay `.vercel/output`. | HG-03 vía la opción `nitro.preset` en `vite.config.ts` (§3.1) |
| **B-04** | BLOQUEADOR de entorno | `bun` no está en PATH y `build` lo invoca → `npm run build` falla aquí. | HG-03 (§3.3) |
| **B-05** | Acción del owner | Crear y enlazar el proyecto Vercel de V2 (`vercel link`) con Root Directory correcto. Requiere credenciales; **no** se ejecuta en este gate. | Owner |
| **B-06** | Acción del owner | `VITE_PUBLIC_INDEXABLE=true` en el entorno de build de producción del proyecto nuevo. Sin el flag, `robots.txt` bloquea todo. | Owner |
| **R-01** | Riesgo | **Disco: 1,7 GB libres de 476 GB (100 %)**. Un build de este repo consumió ~640 MB en la medición de ayer; queda margen para uno, no para dos seguidos. Sin limpieza automática (prohibida por gate). | Owner, si se encadenan builds |
| **R-02** | Riesgo | El preset `vercel` de nitro `3.0.260603-beta` es **beta**: la primera ejecución de HG-03 debe validar `.vercel/output/config.json` antes de desplegar, no después. | HG-03 (P-1/P-2) |
| **R-03** | Riesgo de instrumento | `grep` del ref QA en el bundle de cliente da hit legítimo (§2.3). Un test que lo use como criterio produce un falso `TARGET_MISMATCH`. | Quien escriba los tests |

---

## §8 · OUTPUT

```
HG03_IMPLEMENTATION_READY = YES
FILES_TO_CHANGE = 4
HEADERS_GAP = 7/7
BUILD_MIGRATION_GAP = YES

OWNER_MANUAL_ACTION_REQUIRED = YES
BLOCKERS = [
  B-01 approved sin trackear en Git (ruta A --prebuilt o ruta B versionar),
  B-02 cabeceras 0/7,
  B-03 preset cloudflare-module sin .vercel/output,
  B-04 bun ausente en PATH dentro de build,
  B-05 crear/enlazar proyecto Vercel V2 (owner),
  B-06 VITE_PUBLIC_INDEXABLE=true en build de producción (owner),
  R-01 disco 1,7 GB libres,
  R-02 preset vercel en nitro beta
]

CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO: V2_VERCEL_BUILD_MIGRATION_R1_PREFLIGHT_READY
STOP.
```
