# PREVIEW_VERIFIER

Verificación **posterior** al deploy de preview. Se ejecuta sobre la URL del deployment, nunca sobre
`chactivo.com`.

> # ⚠ ESTE VERIFICADOR NO CERTIFICA FUNCIONALIDADES
> Comprueba que el preview es **V2**, que habla con **QA** y que**no es indexable**. No dice «el
> chat funciona», «la foto funciona» ni «las normas están aprobadas». Un PASS aquí significa
> *«el deployment es el artefacto correcto en el entorno correcto»*, nada más.

Alcance: HTTP 200 · V2 real · health · superficie Auth · onboarding · foto · perfil · personas ·
Principal · legal · noindex · Supabase QA · ausencia de dependencia de Production.

---

## §0 · Preparación

```powershell
$Base = 'https://chactivo-v2-<hash>-<team>.vercel.app'   # URL del deployment de preview
$ev   = 'v2-integration/preserved/<paquete-de-evidencia>/'
```

Se registra, para cada chequeo: `id`, `url`, `status`, `cabeceras relevantes`, `fragmento de cuerpo`
y `veredicto`. La evidencia se guarda con el deployment id.

## §1 · Matriz de chequeos

| id | superficie | petición | criterio de PASS |
|---|---|---|---|
| **V-01** | disponibilidad raíz | `GET /` | `200`, `content-type: text/html` |
| **V-02** | V2 real | `GET /` | HTML contiene `data-tsr-stream-part`; **no** contiene `id="root"` |
| **V-03** | health | `GET /api/health` | `200`, `{"ok":true,"service":"chactivo-v2","runtimeTarget":"qa"}`, `cache-control: no-store`, `x-robots-tag: noindex` |
| **V-04** | health HEAD/método | `HEAD /api/health`, `POST /api/health` | HEAD `200` sin cuerpo; POST `405` + `allow: GET, HEAD` |
| **V-05** | Auth (entrada) | `GET /entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer` | `200` HTML SSR, `noindex, nofollow` |
| **V-06** | Auth (callback) | `GET /auth/callback` | no `5xx`; sin `error` de SSR genérico |
| **V-07** | onboarding | `GET /incorporacion` sin sesión | redirección a la superficie de entrada (`3xx`) **o** `200` con el gate; nunca `5xx` |
| **V-08** | onboarding foto | `GET /incorporacion/foto` sin sesión | idem V-07 |
| **V-09** | foto (endpoint) | `GET /api/photo/blur?versionId=x` sin bearer | **`401 AUTH_REQUIRED`** (no `503`) |
| **V-10** | foto (endpoint) | `GET /api/photo/original?versionId=x` sin bearer | idem V-09 |
| **V-11** | perfil (pantalla) | `GET /perfil` sin sesión | como V-07 |
| **V-12** | perfil (api) | `GET /api/profile/bootstrap` sin bearer | `401` (no `503`) |
| **V-13** | personas (pantalla) | `GET /personas` sin sesión | como V-07 |
| **V-14** | personas (api) | `GET /api/people/list` sin bearer | `401` (no `503`) |
| **V-15** | Principal | `GET /ahora`, `/chat/salas`, `/chat/privados`, `/chat/solicitudes` sin sesión | como V-07; `/chat` → `3xx` a `/chat/salas` |
| **V-16** | legal | `GET /legal/normas`, `/legal/terminos`, `/legal/privacidad`, `/legal/seguridad` | `200` HTML SSR, `noindex, nofollow` |
| **V-17** | legal legacy | `GET /normas-comunidad` | `301` → `/legal/normas` |
| **V-18** | noindex (meta) | todas las anteriores con HTML | `<meta name="robots" content="noindex, nofollow">` |
| **V-19** | noindex (robots) | `GET /robots.txt` | `User-agent: *` + `Disallow: /` |
| **V-20** | sitemap | `GET /sitemap.xml` | `0` etiquetas `<loc>` |
| **V-21** | Supabase QA | `/api/health` + V-09 | `runtimeTarget=qa` **y** V-09 `401`. Cualquier `503` con `reason` de entorno ⇒ **FAIL** |
| **V-22** | sin Production | ver §4 | ninguna petición del preview a `uvggszuvxdrdbaaedqyr` |
| **V-23** | static assets | `GET /assets/<hash>.js` extraído del HTML | `200`, `content-type: javascript`, cuerpo no vacío |
| **V-24** | PWA | `GET /manifest.webmanifest` | `200`, JSON parseable |
| **V-25** | V1 ausente | `GET /manifest.json`, `/firebase-messaging-sw.js`, `/version.json` | **no** `200` en ninguno |

`V-25` es la contraprueba dura de `V1_V2_MISDEPLOY_GUARDS.md`: si cualquiera de esos tres responde
`200`, **el preview no es V2 limpio** y se retira.

## §2 · Bloque de ejecución (copiar y adaptar)

```powershell
function T($u) { try { Invoke-WebRequest -Uri $u -MaximumRedirection 0 -SkipHttpErrorCheck -TimeoutSec 25 } catch { $null } }
$rows = @()

# V-01..V-04
$root = T "$Base/";                     $rows += [pscustomobject]@{ id='V-01'; code=$root.StatusCode; ct=$root.Headers.'Content-Type' }
$rows += [pscustomobject]@{ id='V-02'; ssr=($root.Content -match 'data-tsr-stream-part'); rootDiv=($root.Content -match 'id="root"') }
$h = T "$Base/api/health"; $hj = $h.Content | ConvertFrom-Json
$rows += [pscustomobject]@{ id='V-03'; code=$h.StatusCode; service=$hj.service; target=$hj.runtimeTarget }

# V-09/V-10/V-12/V-14 — la prueba decisiva del entorno QA
foreach ($p in '/api/photo/blur?versionId=x','/api/photo/original?versionId=x','/api/profile/bootstrap','/api/people/list') {
  $r = T "$Base$p"
  $rows += [pscustomobject]@{ id=$p; code=$r.StatusCode; body=($r.Content -replace '\s+',' ').Substring(0,[Math]::Min(120,$r.Content.Length)) }
}

# V-19/V-20
$rb = T "$Base/robots.txt";  $rows += [pscustomobject]@{ id='V-19'; disallowAll=($rb.Content -match '(?m)^Disallow: /$') }
$sm = T "$Base/sitemap.xml"; $rows += [pscustomobject]@{ id='V-20'; locs=([regex]::Matches($sm.Content,'<loc>')).Count }

# V-25 — V1 ausente
foreach ($p in '/manifest.json','/firebase-messaging-sw.js','/version.json') {
  $r = T "$Base$p"; $rows += [pscustomobject]@{ id="V-25 $p"; code=$r.StatusCode; pass=($r.StatusCode -ne 200) }
}

$rows | Format-Table -AutoSize
```

## §3 · Notas por superficie (qué se mira y qué **no**)

**Auth (V-05, V-06).** Se comprueba que las cuatro pantallas se sirven por SSR con `noindex` y que
el callback no revienta. **No** se prueba un login real: es una acción con credenciales y en este
gate nadie inicia sesión. Un `200` con formulario es PASS; un `500` con
`{"unhandled":true,"message":"HTTPError"}` es FAIL (ese JSON concreto ya lo detecta
`normalizeCatastrophicSsrResponse` y lo sustituye por la página de error: si aparece, el SSR está
roto aguas arriba).

**Onboarding (V-07, V-08).** Sin sesión, la superficie debe resolver por redirección o por gate. Lo
que se verifica es **que no se sirva contenido de onboarding a un anónimo** y que no haya `5xx`.
Elegibilidad y contrato de incorporación **no** se certifican.

**Foto (V-09, V-10).** Es la prueba más informativa del verificador: un solo `GET` distingue tres
cosas distintas.

```
401 AUTH_REQUIRED                                   → entorno QA resuelto, endpoint vivo        PASS
503 { code: BACKEND_NOT_READY, reason: <motivo> }   → entorno NO resuelto                       FAIL
5xx genérico / HTML                                 → ruta ausente del artefacto (build viejo)   FAIL
```

Los `reason` posibles y su significado están en `PREVIEW_ENV_MATRIX.md` §5. **No** se prueba subida,
ni derivado, ni reveal: eso es funcionalidad.

**Perfil y Personas (V-11…V-14).** La pantalla, como V-07. La API, `401` sin bearer. Privacidad de
la foto, bloqueo bilateral y proyección pública **no** se verifican aquí: tienen su propio gate.

**Principal (V-15).** Accesibilidad y comportamiento de sesión de `/ahora`, `/chat/salas`,
`/chat/privados` y `/chat/solicitudes`, más el redirect `/chat` → `/chat/salas`. Si el cierre de
MORADO renombra o añade una superficie bajo «Principal», **se añade la fila**: el verificador no
decide qué es Principal, sólo comprueba que lo declarado responde y está gateado.

**Legal (V-16, V-17).** Cuatro documentos declarados en `src/routes/legal/$slug.tsx:19-45`
(`terminos`, `privacidad`, `normas`, `seguridad`). Todos `noindex` **por diseño**: el head se
construye con `publicHead(..., false)` (`legal/$slug.tsx:51`). Si el texto de las normas está
aprobado es decisión del owner, **no** de este verificador.

**Indexabilidad (V-18…V-20).** Tres capas independientes; basta que una falle para que el gate sea
FAIL:

| capa | fuente | valor en preview |
|---|---|---|
| `meta robots` por documento | `src/routes/__root.tsx:27` + `src/v2/seo.ts:73-87` | `noindex, nofollow` |
| `robots.txt` | `scripts/prepare-public-sitemap.mjs:108-116` | `Disallow: /` |
| `sitemap.xml` | `scripts/prepare-public-sitemap.mjs:18-37` | `<urlset>` sin `<loc>` |

**PWA (V-24).** `200` y JSON válido. No se verifica instalación ni service worker.

## §4 · V-22 · «Ninguna referencia a Production», definido sin trampa

Esta comprobación se hace mal con facilidad. Lo que **no** es un fallo:

| observación | ¿fallo? | por qué |
|---|---|---|
| el HTML/canonical dice `https://chactivo.com/...` | **no** | `baseUrl` viene de `src/v2/public-routes.json`; el canonical del preview es el de producción por diseño hasta que exista dominio propio |
| `robots.txt` contiene `Sitemap: https://chactivo.com/sitemap.xml` | **no** | misma razón; con `Disallow: /` no hay riesgo de indexación |
| el bundle contiene el literal `uvggszuvxdrdbaaedqyr` | **no** | `RUNTIME_ENVIRONMENTS` es un mapa completo (`runtime-environment.ts:46-57`). R-03 |
| enlaces del pie a páginas legales de `chactivo.com` | **no** | contenido, no backend |

Lo que **sí** es un fallo:

| observación | cómo se mide |
|---|---|
| `/api/health` dice `runtimeTarget: production` | V-03 |
| `/api/photo/*` responde `503` con `reason` de entorno | V-09 / V-10 / V-21 |
| el navegador pide `https://uvggszuvxdrdbaaedqyr.supabase.co` | DevTools → Network filtrando `supabase.co` |
| una variable del proyecto de Preview contiene el ref de producción | se infiere del comportamiento: §5 |

Procedimiento manual de V-22 (el único paso no automatizable sin sesión):

1. Abrir la URL del preview en una ventana privada.
2. DevTools → Network → filtrar `supabase`.
3. Recargar `/entrar` y `/legal/normas`.
4. **Todas** las peticiones deben ir a `lbabocnkvdxjuddbaarn.supabase.co`. Cero peticiones al ref de
   producción.
5. Captura de la lista de dominios como evidencia.

## §5 · Plantilla de evidencia

```json
{
  "gate": "V2_G1_VERCEL_PREVIEW_PREPARATION_R1",
  "deployment": {
    "id": "dpl_...",
    "url": "https://chactivo-v2-...vercel.app",
    "target": "preview",
    "created_at": "...",
    "git_metadata": "absent (deploy por CLI, no por Git)"
  },
  "checks": [
    { "id": "V-03", "status": 200,
      "body": { "ok": true, "service": "chactivo-v2", "runtimeTarget": "qa" },
      "verdict": "PASS" }
  ],
  "indexability": { "meta_noindex": true, "robots_disallow_all": true, "sitemap_locs": 0 },
  "qa_ref": { "health_target": "qa", "photo_endpoint": 401, "production_ref_observed": false },
  "v1_signals": { "manifest_json": 404, "firebase_sw": 404, "version_json": 404 },
  "not_certified": [
    "Auth real (login/logout/callback con credenciales)",
    "Onboarding y elegibilidad",
    "Subida, derivado y reveal de foto",
    "Perfil: privacidad y contrato de escritura",
    "Personas: privacidad, bloqueo bilateral, proyeccion publica",
    "Principal: contenido y funcionalidad",
    "Legal: aprobacion del texto de normas",
    "Cabeceras de V1 (B-02: 0/7, fuera de alcance de G1)"
  ]
}
```

## §6 · Criterio de salida

```
PREVIEW_VERIFIER = PASS   ⟺   V-01…V-25 en PASS, y V-22 con evidencia manual adjunta
```

Si algo falla, no se «arregla» el producto desde este frente: se documenta, se retira el preview si
procede (`PREVIEW_ROLLBACK.md`) y se devuelve al owner del área.

## §7 · Lo que este verificador **no** puede declarar (por si alguien lo olvida)

```
CERTIFICA     : el deployment es V2, habla con QA y no es indexable.
NO_CERTIFICA  : que el producto funcione.
```

Ni «Norms cerrado», ni «Principal cerrado», ni «Auth certificado», ni «foto certificada». Esos
cierres tienen dueño propio (MORADO y los gates de área). Un verificador de preview que se
pronuncie sobre funcionalidad se convierte en una certificación falsa, y una certificación falsa es
peor que ninguna.


