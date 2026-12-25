# PREVIEW_BUILD_PLAN

Plan de build de V2 para Vercel Preview. Todo lo que sigue está **medido** en el árbol real,
con la ruta y la línea cuando aplica. Nada se asume.

Raíz de build: `v2-integration/approved`.

---

## §1 · Determinaciones

```
CANONICAL_ROOT            = v2-integration/approved
                            (no la raíz del repo: la raíz contiene V1 en src/, dist/, vercel.json)

WORKING_DIRECTORY         = v2-integration/approved

PACKAGE_MANAGER           = bun@1.3.3
                            package.json:4  "packageManager": "bun@1.3.3"
                            bun.lock presente (lockfileVersion 1)
                            NO existe package-lock.json / yarn.lock / pnpm-lock.yaml en approved

INSTALL_COMMAND           = bun install --frozen-lockfile

BUILD_COMMAND (PREVIEW)   = bun scripts/prepare-public-sitemap.mjs && vite build --mode qa
BUILD_COMMAND (PRODUCTION)= bun run build        ← NO se usa en G1, NO se ejecuta

NITRO_PRESET              = vercel              ← hoy NO está puesto; ver VERCEL_CONFIG_CANDIDATE.md
                            (el valor vigente por defecto es cloudflare-module)

OUTPUT_DIR                = v2-integration/approved/.vercel/output   (Build Output API v3)
OUTPUT_ALTERNATIVO (hoy)  = v2-integration/approved/.output          (Cloudflare; NO sirve a Vercel)

SSR_ROUTES                = sí: TanStack Start con entry propio en src/server.ts
                            (tanstackStart.server.entry = "server", vite.config.ts:69)
```

## §2 · Por qué `bun` y no `npm`

| evidencia | valor |
|---|---|
| `approved/package.json` → `packageManager` | `bun@1.3.3` |
| `approved/bun.lock` | existe, `lockfileVersion: 1` |
| `approved/bunfig.toml` | `[install] saveTextLockfile = true`, `minimumReleaseAge = 86400` |
| `approved/package.json` → `scripts.build` | `bun scripts/prepare-public-sitemap.mjs && vite build` (nombra el binario `bun`) |
| `node_modules/.bin` | `vite.exe`, `vitest.exe` presentes (instalación hecha con bun) |
| lockfiles npm/yarn/pnpm en `approved` | **ninguno** |

Vercel detecta `bun.lock` y usa bun. Aun así el comando de build **nombra** `bun`, así que si la
imagen de build no lo tuviera, el build falla cerrado (bien) en vez de construir otra cosa.

**Riesgo específico de `bunfig.toml`:** `minimumReleaseAge = 86400` (guarda de cadena de suministro
de 24 h) puede hacer fallar `bun install` si bun intentara **re-resolver** una versión publicada
hace menos de un día. Con `--frozen-lockfile` no se re-resuelve: se instala exactamente lo que fija
`bun.lock`. Por eso el install command **debe** llevar `--frozen-lockfile`; sin él, un preview podría
fallar por una razón que nada tiene que ver con el producto. `minimumReleaseAgeExcludes` ya exceptúa
los paquetes `@lovable.dev/*`; no se toca.

## §3 · Determinación del preset Nitro (verificable, con línea)

El plugin de configuración construye la llamada a `nitro()`:

```
node_modules/@lovable.dev/vite-tanstack-config/dist/index.js:1184-1186
    const nitroOpts = { defaultPreset: "cloudflare-module", ...userNitroOpts };
```

y nitro resuelve el preset así:

```
node_modules/nitro/dist/_chunks/nitro.mjs:532
    let preset = configOverrides.preset || process.env.NITRO_PRESET || process.env.SERVER_PRESET;
node_modules/nitro/dist/_chunks/nitro.mjs:554-563
    else if (!preset) { const defaultPreset = getConf("defaultPreset"); … resolvePreset("", { defaultPreset }) }
node_modules/nitro/dist/_presets.mjs:1900-1905
    if (opts.defaultPreset) { if (typeof opts.defaultPreset === "string") return resolvePreset(opts.defaultPreset, …) }
```

Orden real de precedencia:

```
preset explícito  >  NITRO_PRESET  >  SERVER_PRESET  >  defaultPreset = "cloudflare-module"
```

`vercel.json#bunVersion` (si existiera en el rootDir) sólo cambia el **runtime** de la función, no el
preset (`_presets.mjs:1522`).

No hay autodetección de Vercel: en `nitro@3.0.260603-beta` las únicas lecturas de entorno Vercel son
`VERCEL_DEPLOYMENT_ID` y `VERCEL_SKEW_PROTECTION_ENABLED` (`_presets.mjs:1637,1639,1706,1707`).

**Estado vigente = `cloudflare-module`**, comprobado en el artefacto existente:
`v2-integration/approved/.output/nitro.json` → `"preset": "cloudflare-module"`,
`"commands": { "preview": "npx wrangler --cwd ./ dev", "deploy": "npx wrangler --cwd ./ deploy" }`.

### Qué emite el preset `vercel` (leído del propio paquete, no de la documentación)

```
node_modules/nitro/dist/_presets.mjs:1634-1650
    entry:  "./vercel/runtime/vercel.{format}"
    output: dir        = "{{ rootDir }}/.vercel/output"
            serverDir  = "{{ output.dir }}/functions/__server.func"
            publicDir  = "{{ output.dir }}/static/{{ baseURL }}"
    commands: deploy   = "npx vercel deploy --prebuilt"
    hooks.compiled     → generateFunctionFiles(nitro)   (escribe .vercel/output/config.json)
```

Estructura esperada tras el build:

```
v2-integration/approved/.vercel/
  output/
    config.json                      ← Build Output API, version 3   (P-1)
    static/                          ← .output/public (assets, fonts, robots.txt, sitemap.xml, iconos)
    functions/__server.func/
      index.mjs                      ← worker SSR (TanStack Start + src/server.ts)

## §4 · Comandos exactos de build (los futuros, **no** ejecutados)

Desde `v2-integration/approved`, con las variables de `PREVIEW_ENV_MATRIX.md` ya en el proceso
(o inyectadas por `vercel build`, que es lo recomendable).

```powershell
# 0 · contexto
Set-Location 'v2-integration/approved'

# 1 · instalación reproducible (B-04: requiere bun 1.3.3 en PATH)
bun install --frozen-lockfile

# 2 · build de preview (QA + preset vercel)
$env:NITRO_PRESET          = 'vercel'
$env:RUNTIME_TARGET        = 'qa'
$env:VITE_RUNTIME_TARGET   = 'qa'
$env:QA_ALLOWED_REF        = 'lbabocnkvdxjuddbaarn'
$env:VITE_QA_ALLOWED_REF   = 'lbabocnkvdxjuddbaarn'
$env:VITE_SUPABASE_URL     = 'https://lbabocnkvdxjuddbaarn.supabase.co'
$env:VITE_PUBLIC_INDEXABLE = 'false'
# VITE_SUPABASE_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY: los pone el entorno, NO se escriben aquí

bun scripts/prepare-public-sitemap.mjs
bunx vite build --mode qa
```

> `vite build` y **no** `bun run build`: el script `build` es el de producción (`vite build` sin
> `--mode`), y con `RUNTIME_TARGET=qa` ese comando **falla a propósito** (`qa_in_production_build`).
> Ver `README.md` §4.
>
> Si el entorno no resuelve el binario `vite` desde `node_modules/.bin`, la forma equivalente y
> explícita es `bunx vite build --mode qa`.

**Alternativa sin bun local (build remoto):** lo ejecuta Vercel; el comando de build del proyecto es
el mismo de arriba sin los `$env:` (se sustituyen por variables de Preview).
Ver `PREVIEW_DEPLOY_COMMANDS.md` §A-3.

## §5 · Qué debe producir el build, y cómo se comprueba

| # | artefacto | dónde | comprobación | criterio |
|---|---|---|---|---|
| P-1 | `config.json` de Build Output API | `.vercel/output/config.json` | `(Get-Content … -Raw \| ConvertFrom-Json).version` | existe y `version == 3` |
| P-2 | worker SSR | `.vercel/output/functions/__server.func/index.mjs` | `Test-Path` | existe y > 100 KB |
| P-3 | estáticos | `.vercel/output/static/` | `Get-ChildItem` | `assets/`, `fonts/`, `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, iconos |
| P-4 | **sin** artefacto Cloudflare | `.vercel/output/**/wrangler.json` | `Get-ChildItem -Recurse -Filter wrangler.json` | 0 resultados dentro de `.vercel/output` |
| P-5 | marcador de salud en el worker | `.vercel/output/functions/__server.func/**/*.mjs` | `Select-String 'api/health'` | ≥ 1 ocurrencia (el `.output` actual tiene **0**, ver `README.md` §3) |
| P-6 | robots fail-closed | `.vercel/output/static/robots.txt` | `Select-String '^Disallow: /$'` | presente |
| P-7 | sitemap no indexable | `.vercel/output/static/sitemap.xml` | contar `<loc>` | **0** |
| P-8 | `index.html` **no** existe | `.vercel/output/static/index.html` | `Test-Path` | `False` — el HTML lo genera el servidor |

Si P-1, P-4, P-5 o P-8 fallan, **no se despliega**: el problema es de build, no de despliegue.

## §6 · Rutas SSR y superficie servida

El SSR no es genérico: `src/server.ts` intercepta **antes** del handler de TanStack Start, en este
orden exacto (`src/server.ts:134-177`):

| orden | capa | rutas |
|---|---|---|
| 1 | sonda de salud | `/api/health` (`GET`, `HEAD`) |
| 2 | preservación V1 | host `www` → apex, 301 del mapa P0, 410 de superficies retiradas |
| 3 | asistente | `/api/assistant/ask` |
| 4 | foto/reveal | `/api/photo/blur`, `/api/photo/original` |
| 5 | perfil | `/api/profile/bootstrap`, `/api/profile/update` |
| 6 | personas | `/api/people/list` |
| 7 | SSR TanStack Start | todo lo demás → normalización de errores h3 → `localizeDocumentLang` (`/br`, `/br/sao-paulo`) |

Superficie `/api/*` completa, medida con `Select-String` sobre `src/**/*.ts`:
`/api/health`, `/api/assistant/ask`, `/api/photo/blur`, `/api/photo/original`,
`/api/profile/bootstrap`, `/api/profile/update`, `/api/people/list`. **No hay más.**

### `/api/health`

```
src/server.ts:58-75
GET|HEAD /api/health  →  200 application/json
  { "ok": true, "service": "chactivo-v2", "runtimeTarget": "qa" | "production" | "unknown" }
  cabeceras: cache-control: no-store · x-robots-tag: noindex
otro método           →  405  allow: GET, HEAD
```

`runtimeTarget` = `process.env.RUNTIME_TARGET ?? process.env.VITE_RUNTIME_TARGET`; cualquier valor que
no sea `qa`/`production`/ausente se degrada a `"unknown"`. **Es la única señal de entorno que el
producto expone** y por eso es la pieza central de la guarda QA.

### `robots.txt` y `sitemap.xml`

Los genera `scripts/prepare-public-sitemap.mjs` en **cada** build y los escribe en `public/`
(archivos de producto; hoy ya están en estado fail-closed — medido):

```
VITE_PUBLIC_INDEXABLE !== 'true'  →
  public/robots.txt  : "User-agent: *" + "Disallow: /"      (292 B medidos)
  public/sitemap.xml : <urlset> vacío, 0 <loc>              (111 B medidos)
VITE_PUBLIC_INDEXABLE === 'true'  →   sólo producción futura: URLs P0 + Disallow de privadas
```

Detalle honesto para el verificador: el robots de preview **sí** contiene la línea
`Sitemap: https://chactivo.com/sitemap.xml`, porque `baseUrl` viene de `src/v2/public-routes.json`
y es el dominio de producción. No es un riesgo de indexación (`Disallow: /` bloquea todo el
rastreo), pero **un test que exija «cero referencias a chactivo.com en el preview» dará rojo** y
debe saber por qué: la referencia es de `baseUrl`, no del backend.

## §7 · `import.meta.env.PROD` en un build `--mode qa`

Medido en `vite/dist/node/chunks/node.js`:

```
32930: return resolveConfig(inlineConfig, "build", "production", "production", false, …)
35588: async function resolveConfig(inlineConfig, command, defaultMode = "development", defaultNodeEnv = "development", …)
35608: if (!isNodeEnvSet) process.env.NODE_ENV = defaultNodeEnv;
```

`--mode qa` cambia `mode` (y por tanto `import.meta.env.MODE` y lo que ve el guard del manifiesto),
pero `NODE_ENV` sigue resolviéndose a `production` porque `defaultNodeEnv` del comando `build` es
`"production"`. Consecuencias:

- `import.meta.env.PROD === true` → `publicHead` no cambia de rama por el modo.
- `src/v2/seo.ts:73` exige `PROD && VITE_PUBLIC_INDEXABLE === 'true'` para indexar. En preview el
  flag es `false` → `noindex, nofollow` en todas las superficies, incluida `/`.
- `src/routes/__root.tsx:27` ya trae `<meta name="robots" content="noindex, nofollow" />` como valor
  por defecto del documento: el fail-closed tiene **dos capas independientes**.

## §8 · Riesgos del plan

| id | riesgo | mitigación |
|---|---|---|
| B-04 | `bun` ausente en esta máquina → no se puede reproducir el build local | instalar bun 1.3.3, o usar el build remoto de Vercel |
| R-01 | 21,07 GB libres; ~640 MB por build | no encadenar builds; vaciar `.output` antes de reconstruir |
| R-02 | preset `vercel` en nitro beta | P-1 y P-4 antes de desplegar; nunca «desplegar y ver» |
| R-04 | `prepare-public-sitemap.mjs` **escribe** `public/robots.txt` y `public/sitemap.xml` dentro del árbol de producto | el build de G1 corre sobre el árbol congelado por G0 y el contenido fail-closed es idéntico al actual, así que el diff debe salir limpio. Si sale sucio, el freeze se rompió: **parar** |
| R-05 | `vercel link` crea `approved/.vercel/project.json` (id de proyecto y de org) | CANDIDATE 3: añadir `.vercel` al `.gitignore` de `approved` **antes** del link (hoy **no** está ignorado) |


