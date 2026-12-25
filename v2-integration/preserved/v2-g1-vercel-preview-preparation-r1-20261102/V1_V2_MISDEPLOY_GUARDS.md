# V1_V2_MISDEPLOY_GUARDS

Guarda contra el fallo más caro y más probable de este proyecto: **publicar V1 creyendo que es V2**.

No es hipotético. La raíz del repo **es** V1 y está lista para desplegarse:

| evidencia de la raíz | valor |
|---|---|
| `<raíz>/vercel.json` | `buildCommand: npm run build`, `outputDirectory: dist`, `framework: vite`, 21 redirects, 1 rewrite SPA, 7 grupos de cabeceras |
| `<raíz>/.vercel/project.json` | `projectName: pagina-gay.`, `prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk` |
| `<raíz>/dist/` | build de V1 presente: `index.html` (22.740 B) con `id="root"`, `manifest.json`, `firebase-messaging-sw.js`, `version.json`, `sitemap-index.xml`, `.htaccess` |
| `<raíz>/package.json` → `build` | `node scripts/verify-no-secrets.mjs && vite build` (nombra `npm` en `vercel.json`) |
| `v2-integration/approved` en Git | **0 archivos** → un deploy por Git con Root Directory `approved` construiría vacío |

Un `vercel link` distraído, un Root Directory vacío o un deploy desde la raíz producen V1 en preview
sin que nada chille. Estas guardas existen para que chille en 5 segundos.

---

## §1 · Señales, medidas y clasificadas

### 1.1 Exclusivas de **V2** (su presencia prueba V2)

| # | señal | valor esperado | por qué es exclusiva |
|---|---|---|---|
| S1 | `GET /api/health` | `200` + `{"ok":true,"service":"chactivo-v2","runtimeTarget":"qa"}` | `src/server.ts:58-75`; V1 no tiene esa ruta y su rewrite excluye `/api` (`/((?!api\|_next\|assets\|static\|.*\..*).*)`) → **404** en V1 |
| S2 | HTML de `/` con marcador de streaming de TanStack Start | contiene `data-tsr-stream-part` **y** `$_TSR` | SSR de V2. V1 es SPA: su HTML es un shell con `<div id="root">` |
| S3 | `manifest` del documento | `<link rel="manifest" href="/manifest.webmanifest">` | V2 usa `.webmanifest`; V1 usa `/manifest.json` |
| S4 | `<meta name="robots">` en preview | `noindex, nofollow` | fail-closed de V2 (`__root.tsx:27`, `seo.ts:73`). V1 indexa |
| S5 | canonical | `https://chactivo.com/<ruta>` emitido por servidor en `/` | V2 lo genera en SSR (`seo.ts:91`); V1 lo inyecta en cliente |
| S6 | `/foro-gay` y `/normas-comunidad` | `301 → /chat/salas` y `301 → /legal/normas` | mapa de preservación de V2 (`src/v2/legacy-routes.json`, resuelto en `src/server.ts:83-107`). V1 manda `/foro-gay → /chat/principal` |
| S7 | artefacto de build | `.vercel/output/config.json` con `version: 3` y `functions/__server.func/` | Build Output API de V2. V1 despliega `dist/` estático |

### 1.2 Exclusivas de **V1** (su presencia prueba V1)

| # | señal | valor en V1 | por qué es exclusiva |
|---|---|---|---|
| V1a | `/manifest.json` | `200` | V1 lo publica (`public/manifest.json`, 1.938 B). V2 no lo tiene |
| V1b | `/firebase-messaging-sw.js` | `200` | sólo V1 |
| V1c | `/version.json` | `200` + `{"version":"…","gitHash":"…","buildDate":"…"}` | sólo V1 (`public/version.json`) |
| V1d | `/sitemap-index.xml` | `200` | sólo V1 (publica `sitemap-index.xml`, `sitemap-gay.xml`, `sitemap-hetero.xml`) |
| V1e | `/aviso-legal.html`, `/politica-privacidad.html`, `/terminos-condiciones.html` | `200` | superficies sueltas de V1; en V2 la autoridad es `/legal/*` |
| V1f | HTML de `/` con `<div id="root"></div>` y sin marcadores SSR | sí | shell de SPA |
| V1g | `.htaccess` en el output | sí | V1 lo copia de `public/` |

### 1.3 Señales **compartidas** — no valen como prueba

`/favicon-chactivo.svg`, `/icon-192.png`, `/apple-touch-icon.png`, `/assets/*` con hash,
`/robots.txt` y `/sitemap.xml` existen en los dos. **Nunca** se decide con ellas.

> Trampa ya medida (R-03): el bundle de cliente de V2 contiene **los dos** refs de Supabase
> (`RUNTIME_ENVIRONMENTS`). Un `grep uvggszuvxdrdbaaedqyr` sobre el artefacto del preview da hit
> **legítimo**. El target se mide por S1 (`runtimeTarget`), no por el literal.

## §2 · Dos fases, y por qué no se puede saltar la primera

| fase | cuándo | qué mira | si falla |
|---|---|---|---|
| **pre-deploy** | después del build, antes de `vercel deploy` | el **artefacto** (`.vercel/output`) | no se despliega. Coste: 0 |
| **post-deploy** | después del deploy | el **HTTP** del preview | se retira el preview (`PREVIEW_ROLLBACK.md`). Coste: minutos |

La fase pre-deploy es la que de verdad protege: detecta el misdeploy **antes** de que exista una URL
pública. La post-deploy existe porque el deploy remoto (A-3bis) no permite inspeccionar antes.

## §3 · Guarda pre-deploy (script listo para ejecutar en G1)

Ejecutar **dentro de** `v2-integration/approved`, después del build, antes de desplegar.
Sale con código ≠ 0 si algo no cuadra.

```powershell
# GUARD_ARTPROBE · pre-deploy · v2-integration/approved
$fail = @()
function Ok($cond, $msg) { if ($cond) { Write-Host "  PASS  $msg" } else { Write-Host "  FAIL  $msg" -ForegroundColor Red; $script:fail += $msg } }

$out = '.vercel/output'
$cfg = Join-Path $out 'config.json'
$fn  = Join-Path $out 'functions/__server.func/index.mjs'

Ok (Test-Path $cfg) 'P-1 config.json existe'
if (Test-Path $cfg) {
  $v = (Get-Content $cfg -Raw | ConvertFrom-Json).version
  Ok ($v -eq 3) "P-1b config.json version = 3 (leido: $v)"
}
Ok (Test-Path $fn) 'P-2 worker __server.func/index.mjs existe'
if (Test-Path $fn) { Ok ((Get-Item $fn).Length -gt 100000) "P-2b worker > 100 KB ($((Get-Item $fn).Length) B)" }
Ok (Test-Path (Join-Path $out 'static')) 'P-3 static/ existe'

$wranglers = @(Get-ChildItem $out -Recurse -Filter 'wrangler.json' -ErrorAction SilentlyContinue)
Ok ($wranglers.Count -eq 0) "P-4 sin wrangler.json en .vercel/output (encontrados: $($wranglers.Count))"

$healthHits = 0
Get-ChildItem (Join-Path $out 'functions') -Recurse -Include '*.mjs','*.js' -ErrorAction SilentlyContinue |
  ForEach-Object { $healthHits += ([regex]::Matches((Get-Content $_.FullName -Raw), 'api/health')).Count }
Ok ($healthHits -ge 1) "P-5 marcador 'api/health' en el worker (ocurrencias: $healthHits)"

$robots = Join-Path $out 'static/robots.txt'
Ok ((Test-Path $robots) -and ((Get-Content $robots -Raw) -match '(?m)^Disallow: /$')) 'P-6 robots.txt fail-closed (Disallow: /)'

$sitemap = Join-Path $out 'static/sitemap.xml'
if (Test-Path $sitemap) {
  $locs = ([regex]::Matches((Get-Content $sitemap -Raw), '<loc>')).Count
  Ok ($locs -eq 0) "P-7 sitemap.xml sin URLs indexables (loc: $locs)"
} else { Ok $false 'P-7 sitemap.xml ausente' }

Ok (-not (Test-Path (Join-Path $out 'static/index.html'))) 'P-8 sin index.html estatico (HTML lo genera el servidor)'

# Señal de contexto: qué preset produjo el artefacto de Cloudflare, si existe
if (Test-Path '.output/nitro.json') {
  Write-Host "  INFO  .output/nitro.json preset = $((Get-Content '.output/nitro.json' -Raw | ConvertFrom-Json).preset)"
}

if ($fail.Count -gt 0) {
  Write-Host "`nGUARD_ARTPROBE = FAIL  ($($fail.Count) fallos) -> NO DESPLEGAR" -ForegroundColor Red
  exit 1
}
Write-Host "`nGUARD_ARTPROBE = PASS -> apto para vercel deploy --prebuilt" -ForegroundColor Green
```

## §4 · La ambigüedad que hay que entender: `/api/health` 404 **no** es prueba de V1

Medido hoy sobre el artefacto local existente:

```
/api/health  →  404  (página 404 de TanStack, text/html)
```

No porque sea V1, sino porque **el artefacto es anterior a la ruta** (`README.md` §3: `.output`
18:40, `src/server.ts` 19:31, 0 ocurrencias de `api/health` en el worker construido). V1 también
devuelve 404 ahí. Las dos causas coinciden en el mismo síntoma.

Regla, por tanto:

| observación | conclusión |
|---|---|
| `/api/health` → 200 + `service: chactivo-v2` | **es V2** (prueba positiva) |
| `/api/health` → 404 **y** `/manifest.json` → 200 | es **V1** |
| `/api/health` → 404 **y** `/manifest.json` → 404 **y** `/manifest.webmanifest` → 200 | **V2 con artefacto desfasado**: build viejo. Reconstruir |
| `/api/health` → 200 pero `runtimeTarget` ≠ `qa` | V2 apuntando a otro entorno → **parar** |

## §5 · Guarda post-deploy (script listo para ejecutar en G1)

```powershell
# GUARD_HTTPPROBE · post-deploy · recibe la URL del preview
param([Parameter(Mandatory=$true)][string]$Base)
$fail = @()
function Ok($cond, $msg) { if ($cond) { Write-Host "  PASS  $msg" } else { Write-Host "  FAIL  $msg" -ForegroundColor Red; $script:fail += $msg } }
function Try-Get($u) { try { return Invoke-WebRequest -Uri $u -MaximumRedirection 0 -SkipHttpErrorCheck -TimeoutSec 20 } catch { return $null } }

# S1 — prueba positiva de V2
$h = Try-Get "$Base/api/health"
if ($h -and $h.StatusCode -eq 200) {
  $j = $h.Content | ConvertFrom-Json
  Ok ($j.service -eq 'chactivo-v2') "S1 health.service = chactivo-v2 (leido: $($j.service))"
  Ok ($j.runtimeTarget -eq 'qa')     "S1b health.runtimeTarget = qa (leido: $($j.runtimeTarget))"
} else { Ok $false "S1 /api/health = $($h.StatusCode) (esperado 200)" }

# V1a/V1b — contrapruebas de V1
$m1 = Try-Get "$Base/manifest.json"
Ok (-not ($m1 -and $m1.StatusCode -eq 200)) 'V1a /manifest.json NO sirve 200 (si sirve: V1 desplegada)'
$v1 = Try-Get "$Base/firebase-messaging-sw.js"
Ok (-not ($v1 -and $v1.StatusCode -eq 200)) 'V1b /firebase-messaging-sw.js NO sirve 200'

# S3 — manifiesto PWA de V2
$m2 = Try-Get "$Base/manifest.webmanifest"
Ok ($m2 -and $m2.StatusCode -eq 200) 'S3 /manifest.webmanifest = 200'

# S6 — mapa de preservación de V2
$leg = Try-Get "$Base/foro-gay"
Ok ($leg.StatusCode -eq 301 -and $leg.Headers.Location -eq '/chat/salas') "S6 /foro-gay -> 301 /chat/salas (leido: $($leg.Headers.Location))"

# S2/S4/V1f — HTML servido
$root = Try-Get "$Base/"
Ok ($root.StatusCode -eq 200) 'S-root / = 200'
Ok ($root.Content -match 'data-tsr-stream-part') 'S2 HTML con SSR de TanStack Start'
Ok ($root.Content -match '<meta name="robots" content="noindex, nofollow"') 'S4 meta robots noindex, nofollow'
Ok ($root.Content -notmatch 'id="root"') 'V1f HTML sin shell de SPA'

if ($fail.Count -gt 0) { Write-Host "`nGUARD_HTTPPROBE = FAIL -> retirar preview" -ForegroundColor Red; exit 1 }
Write-Host "`nGUARD_HTTPPROBE = PASS -> es V2 correcta" -ForegroundColor Green
```

## §6 · Matriz de decisión

| S1 `/api/health` | V1a `/manifest.json` | S2 SSR | S3 webmanifest | veredicto | acción |
|---|---|---|---|---|---|
| 200 `chactivo-v2` | 404 | sí | 200 | **V2 correcta** | seguir al verificador |
| 200 `chactivo-v2` | 200 | sí | 200 | V2 sirviendo además estáticos de V1 | investigar contaminación de `public/` |
| 404 | 200 | no | 404 | **V1 desplegada** | retirar preview ya |
| 404 | 404 | sí | 200 | V2 con build desfasado | reconstruir; **no** es V1 |
| 200, `runtimeTarget != qa` | — | — | — | V2 apuntando mal | parar; `PREVIEW_ENV_MATRIX.md` |
| sin respuesta / 5xx | — | — | — | build roto | retirar; leer logs del deployment |

## §7 · Por qué estas guardas no pueden «pasar en falso»

- No usan `favicon`, `assets` ni `robots.txt` (señales compartidas por V1 y V2).
- No usan la presencia del ref de Supabase (mapa completo, R-03).
- S1 y S6 son **comportamiento de servidor**, no texto de build: los produce `src/server.ts` en
  ejecución. Un sitio estático de V1 no puede fabricarlos.
- V1a/V1b/V1c/V1d son archivos que V2 **no publica**: su 200 sólo puede venir de V1.
- El script distingue explícitamente «artefacto desfasado» de «misdeploy». Un guard que confundiera
  ambos bloquearía el preview legítimo y empujaría a saltárselo — el peor resultado posible.

## §8 · Huella de build como tercera opinión (opcional, sin red)

Si hay dudas sobre qué se desplegó, el artefacto local las resuelve:

```powershell
# ¿qué preset construyó?
(Get-Content '.output/nitro.json' -Raw | ConvertFrom-Json).preset      # cloudflare-module = NO es Vercel
# ¿qué contiene el output de Vercel?
Get-ChildItem '.vercel/output' -Force | Select-Object Name             # config.json static functions
# ¿hay worker de Cloudflare mezclado?
Get-ChildItem '.vercel/output' -Recurse -Filter 'wrangler.json'        # debe ser vacío
```

Y la huella de V1, por si se construyó la raíz por error:

```powershell
Test-Path '<raíz>/dist/index.html'                                     # True = existe artefacto de V1
Select-String '<raíz>/dist/index.html' -Pattern 'id="root"'            # línea 551 = shell de SPA de V1
```

```
MISDEPLOY_GUARD_PRE_DEPLOY  = READY (no ejecutado)
MISDEPLOY_GUARD_POST_DEPLOY = READY (no ejecutado)
V1_DEPLOYED_DETECTED        = NO (no hay deployment alguno)
```


