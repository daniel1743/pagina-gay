# HEADER_MATRIX

Las **7 familias** de `<raíz>/vercel.json` (V1, líneas 126-230) traducidas a `routeRules` de nitro.
Cada familia con `HEADER / VALUE / ROUTES / REASON / COMPATIBILITY_RISK / PREVIEW_EXPECTED /
PRODUCTION_EXPECTED`.

```
HEADER_GROUPS_REQUIRED = 7
HEADER_GROUPS_PREPARED = 7     (G1 … G7; G1 se declara en dos reglas: G1 y G1b — ver §4 D-01)
ROUTE_RULES_IN_CANDIDATE = 8   (7 familias, 8 claves de routeRules)
```

---

## G1 · Seguridad global

| campo | valor |
|---|---|
| **HEADER** | `X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy` |
| **VALUE** | `nosniff` · `DENY` · `1; mode=block` · `strict-origin-when-cross-origin` |
| **ROUTES** | `/**` → emitido como `src: "/(.*)"` |
| **REASON** | V1 grupo 1 (`vercel.json:127-159`). Anti-sniffing de MIME, anti-embedding, filtro XSS heredado y política de referer. Es la base que cualquier auditor de seguridad espera ver en un HTML servido |
| **COMPATIBILITY_RISK** | **SAFE**, con dos matices medidos: (a) no hay ningún `<iframe>` en el producto (`Select-String '<iframe'` → 0 resultados fuera del arnés de review), así que `DENY` no rompe nada embebido; (b) `X-XSS-Protection` está obsoleto y los navegadores modernos lo ignoran — se mantiene por paridad y se recomienda retirarlo en un gate propio, no aquí |
| **PREVIEW_EXPECTED** | presente y con el valor exacto en `/`, `/entrar`, `/legal/normas` y `/api/health` |
| **PRODUCTION_EXPECTED** | idéntico. No depende del entorno |

```ts
'/**': {
  headers: {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  },
},
```

## G1b · CORS de la superficie de API (partición de G1)

| campo | valor |
|---|---|
| **HEADER** | `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers` |
| **VALUE** | `https://chactivo.com` · `GET, POST, PUT, DELETE, OPTIONS` · `X-Requested-With, Content-Type, Authorization` |
| **ROUTES** | `/api/**` → `src: "/api/(.*)"` |
| **REASON** | V1 los declara en `/(.*)`, es decir sobre todo el sitio. En V2 se declaran donde tienen efecto: las 7 rutas `/api/*`. Mismos valores que V1, ver D-01 |
| **COMPATIBILITY_RISK** | **SAFE**. El cliente llama a `/api/*` desde el mismo origen, así que CORS no interviene; la cabecera no puede romper nada. **No** se declara `Access-Control-Allow-Credentials`: V1 tampoco lo declara, y añadirlo con `*` en otro grupo sería inválido |
| **PREVIEW_EXPECTED** | presente en `/api/health` y en cualquier `/api/*`, con el valor exacto. **No** se espera en `/` (ver D-01) |
| **PRODUCTION_EXPECTED** | idéntico |

## G2 · `/anonymous-chat` sin barra

| campo | valor |
|---|---|
| **HEADER** | `X-Robots-Tag` |
| **VALUE** | `noindex, follow` |
| **ROUTES** | `/anonymous-chat` (exacta) |
| **REASON** | V1 grupo 2 (`vercel.json:160-168`). Cierra el hueco formal de paridad |
| **COMPATIBILITY_RISK** | **SAFE, pero FORMAL**. V2 ya no sirve esa superficie: `src/v2/legacy-routes.json` la manda `301 → /entrar` y `src/server.ts:83-107` la resuelve antes del SSR. La cabecera viaja sobre un 301. Mantenerla cuesta cero y cierra 7/7; quitarla deja 6/7 y hay que declarar la renuncia por escrito |
| **PREVIEW_EXPECTED** | `301` con `location: /entrar` **y** `X-Robots-Tag: noindex, follow` |
| **PRODUCTION_EXPECTED** | idéntico |

## G3 · `/anonymous-chat/` con barra

| campo | valor |
|---|---|
| **HEADER** | `X-Robots-Tag` |
| **VALUE** | `noindex, follow` |
| **ROUTES** | `/anonymous-chat/` (exacta, con barra final) |
| **REASON** | V1 grupo 3 (`vercel.json:169-177`). V1 declaraba las dos variantes porque su CDN las trata como rutas distintas |
| **COMPATIBILITY_RISK** | **SAFE / FORMAL** — idéntico a G2. Detalle: `normalizeLegacyPath()` colapsa la barra final antes de comparar, así que en V2 el 301 sale igual con y sin barra; la regla de cabecera existe para no dejar el grupo a medias |
| **PREVIEW_EXPECTED** | `301` con la cabecera, igual que G2 |
| **PRODUCTION_EXPECTED** | idéntico |

## G4 · `/static/**` — estáticos con CORS abierto

| campo | valor |
|---|---|
| **HEADER** | `Access-Control-Allow-Origin`, `Cache-Control` |
| **VALUE** | `*` · `public, max-age=31536000, immutable` |
| **ROUTES** | `/static/**` → `src: "/static/(.*)"` |
| **REASON** | V1 grupo 4 (`vercel.json:178-190`). Recursos estáticos inmutables, servibles desde cualquier origen |
| **COMPATIBILITY_RISK** | **SAFE / FORMAL**. En V2 **no existe** `/static/`: el build publica `assets/`, `fonts/` y las imágenes en la raíz de `public/`. La regla nunca coincide; se conserva por paridad y para no reabrir el mapa SEO si alguna URL antigua reaparece |
| **PREVIEW_EXPECTED** | `404` en `/static/<cualquiera>`, con las cabeceras presentes sobre ese 404. **No** se exige `200`: no hay contenido que servir |
| **PRODUCTION_EXPECTED** | idéntico |

## G5 · `/assets/**` — bundles con hash

| campo | valor |
|---|---|
| **HEADER** | `Access-Control-Allow-Origin`, `Cache-Control` |
| **VALUE** | `*` · `public, max-age=31536000, immutable` |
| **ROUTES** | `/assets/**` → `src: "/assets/(.*)"` |
| **REASON** | V1 grupo 5 (`vercel.json:191-203`). Los bundles llevan hash en el nombre: cache inmutable de un año es correcto y es lo que ya hace el build actual en `.output/public/_headers` (`/assets/*` → `cache-control: public, max-age=31536000, immutable`, medido) |
| **COMPATIBILITY_RISK** | **SAFE**. `Cache-Control` coincide exactamente con el que el plugin de vite inyecta en `routeRules['/assets/**']` (`vite.mjs:110-117`), y ese plugin **sólo** rellena la clave si falta, así que no hay duplicación contradictoria. `ACAO: *` es lo que P-3 exige comprobar de forma expresa |
| **PREVIEW_EXPECTED** | `200` en `/assets/<hash>.js` extraído del HTML de `/`; `ACAO: *`; `Cache-Control` con `immutable` |
| **PRODUCTION_EXPECTED** | idéntico |

## G6 · `/sitemap.xml`

| campo | valor |
|---|---|
| **HEADER** | `Content-Type`, `Cache-Control` |
| **VALUE** | `application/xml; charset=utf-8` · `public, max-age=3600` |
| **ROUTES** | `/sitemap.xml` (exacta) |
| **REASON** | V1 grupo 6 (`vercel.json:204-216`). Charset explícito y refresco de una hora para un documento que cambia con cada release |
| **COMPATIBILITY_RISK** | **SAFE**. En el preview el documento es un `<urlset>` vacío (fail-closed, `prepare-public-sitemap.mjs:18-37`); la cabecera no altera el contenido. Riesgo real: si la plataforma ignorase la regla, el `Content-Type` lo inferiría por la extensión (`.xml`) y se perdería sólo el charset y el `max-age=3600` |
| **PREVIEW_EXPECTED** | `200`, `content-type` con `xml`, `cache-control` con `max-age=3600`, cuerpo con **0** etiquetas `<loc>` |
| **PRODUCTION_EXPECTED** | `200`, mismas cabeceras, con las URLs P0 cuando `VITE_PUBLIC_INDEXABLE=true` |

## G7 · `/robots.txt`

| campo | valor |
|---|---|
| **HEADER** | `Content-Type`, `Cache-Control` |
| **VALUE** | `text/plain; charset=utf-8` · `public, max-age=3600` |
| **ROUTES** | `/robots.txt` (exacta) |
| **REASON** | V1 grupo 7 (`vercel.json:217-229`). El `max-age=3600` no es cosmético: con caché inmutable, un cambio de `robots.txt` tardaría un año en propagarse |
| **COMPATIBILITY_RISK** | **SAFE**, y además **necesario**: sin esta regla explícita el archivo heredaría el comportamiento por defecto de estáticos de la plataforma, que no es `max-age=3600` |
| **PREVIEW_EXPECTED** | `200`, `content-type` `text/plain`, `cache-control` con `max-age=3600`, cuerpo con `Disallow: /` |
| **PRODUCTION_EXPECTED** | `200`, mismas cabeceras, cuerpo con `Allow: /` + `Disallow` de privadas (`VITE_PUBLIC_INDEXABLE=true`) |

---

## §4 · D-01 — la desviación, explícita

| | V1 | HG-03 |
|---|---|---|
| `Access-Control-Allow-Origin` en HTML | `https://chactivo.com` | **ausente** |
| `Access-Control-Allow-Origin` en `/api/*` | `https://chactivo.com` (heredado de `/(.*)`) | `https://chactivo.com` (explícito) |
| `Access-Control-Allow-Origin` en `/assets/*`, `/static/*` | `*` | `*` |

**Por qué se mueve y no se copia:** nitro emite `/(.*)` al final (`_presets.mjs:1423`), V1 lo emitía
al principio. Copiar la estructura literal deja el resultado en manos de una precedencia que este
gate no puede medir. Mover la cabecera a `/api/**` conserva el único caso en que CORS cambia algo y
elimina la posibilidad de que un asset salga con el origen del sitio en lugar de `*`.

**Qué se pierde, con honestidad:** un tercero que hiciera `fetch()` **no credentialed** a una página
HTML de Chactivo desde otro origen ya no recibiría `ACAO`. Nada del producto lo hace, nadie lo
consume, y V1 tampoco lo necesitaba.

### Variante de paridad literal (`VARIANT_PARITY_EXACT`) — no es el candidato

Si el owner exige el conjunto idéntico de V1 en el HTML, el cambio es **añadir tres líneas** a la
regla `/**` y retirar `/api/**`:

```diff
 '/**': {
   headers: {
+    'Access-Control-Allow-Origin': 'https://chactivo.com',
+    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
+    'Access-Control-Allow-Headers': 'X-Requested-With, Content-Type, Authorization',
     'X-Content-Type-Options': 'nosniff',
```

…y entonces **P-3 pasa a tener un criterio obligatorio**: `ACAO` en `/assets/<hash>.js` debe ser `*`.
Si sale `https://chactivo.com`, esa variante se rechaza y se vuelve al candidato. Es exactamente el
criterio duro que G1 dejó escrito en su P-3 y la razón de ser de D-01.

---

## §5 · CSP — preparada, **desactivada**, `REQUIRES_PREVIEW_PROOF`

No es una de las 7 familias (V1 no tenía CSP). Se prepara porque es la cabecera que un release serio
pide, y porque el momento de decidirla **no** es la ventana de release.

### Lo que el producto exige hoy, medido

| directiva | qué la motiva | evidencia |
|---|---|---|
| `script-src 'self' 'unsafe-inline'` | el HTML servido por SSR **lleva scripts inline**: el bloque de streaming y `document.currentScript.remove()` | sonda de G1 sobre `.output`: `data-tsr-stream-part`, `$_TSR`, `<script type="module">` |
| `style-src 'self' 'unsafe-inline'` | atributos `style={{…}}` en componentes y el CSS propio | `src/**/*.tsx` con `style={` |
| `img-src 'self' data: blob:` + origen Supabase | imágenes locales (`/hero.jpg`, iconos) y fotos que puede servir el backend; `blob:` para previews locales de archivo | `photo-ports.ts:261` construye URL de Supabase Storage |
| `connect-src 'self'` + origen Supabase | `auth/v1`, `rest/v1`, `storage/v1` desde el navegador | `supabase-rest.ts:117` usa `resolution.supabaseUrl` |
| `font-src 'self'` | fuentes locales, **no** Google Fonts | `.output/public/fonts/inter-*.woff2`; 0 coincidencias de `googleapis|gstatic` en `src/` |
| `frame-ancestors 'none'` | equivalente a `X-Frame-Options: DENY` | no hay `<iframe>` en producto |
| `base-uri 'self'`, `object-src 'none'`, `form-action 'self'` | endurecimiento mínimo sin efecto observable | — |

### Por qué no va activa

1. **`'unsafe-inline'` en `script-src`** es obligatorio mientras TanStack Start emita scripts inline
   sin nonce. Sin nonce, una CSP con `script-src 'self'` **rompe la hidratación**: la página carga
   pero no arranca. Añadir `'unsafe-inline'` deja una CSP que protege menos de lo que promete.
2. El origen de Supabase **cambia entre entornos**. Se puede derivar en build desde
   `VITE_SUPABASE_URL`/`RUNTIME_TARGET` (el `nitro.config.ts` se evalúa en build, no en runtime),
   pero si la variable falta, la política quedaría incompleta y rompería Auth.
3. `wss://` **no** se necesita hoy: no hay `WebSocket` ni `EventSource` en el código de producto y el
   modelo de realtime es fail-closed (`overlays/availability.ts`: `realtime stays fail-closed`). El
   día que se active, `connect-src` tendrá que incluirlo.

**Regla del candidato:** el bloque CSP va **comentado**, con la derivación escrita y un `TODO`
explícito. Se activa en un gate propio (`HG-04`), después de que P-3 certifique que nada se rompe, y
preferiblemente cuando exista nonce. No se inventan hashes ni dominios.

### Borrador de derivación (para ese gate, no para éste)

```ts
const supabaseOrigin = (() => {
  const raw = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL;
  if (!raw) return null;
  try { return new URL(raw).origin; } catch { return null; }
})();
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  `img-src 'self' data: blob:${supabaseOrigin ? ` ${supabaseOrigin}` : ''}`,
  `connect-src 'self'${supabaseOrigin ? ` ${supabaseOrigin}` : ''}`,
].join('; ');
```

Si `supabaseOrigin` es `null`, **no** se emite CSP (mejor sin cabecera que con una que rompa Auth), y
el build lo avisa por consola.

## §6 · Camino B — si U-01 sale mal (`continue: true`)

`VercelBuildConfigV3.routes` está tipado con `continue?: boolean` (`index.d.mts:423-433`) y
`NitroConfig.vercel.config` acepta esa estructura (`:524`). El merge de nitro es
`defu(vercel.config, { …generated… })`, y **defu concatena arrays dejando primero el primer
argumento** — medido:

```
defu({routes:[{src:'/user'}]}, {routes:[{src:'/gen'}]})  →  {routes:[{src:'/user'},{src:'/gen'}]}
```

Es decir: las rutas del usuario se emiten **antes** que las generadas, con control total del orden y
del flag `continue`. Si P-3 demuestra que las rutas de sólo cabeceras cortan la cadena, la corrección
es mover los grupos a `vercel.config.routes` con `continue: true` en cada una. Sigue siendo **un solo
archivo**, y el preset sigue sin tocarse.

```
U-01_CONTINGENCY = vercel.config.routes + continue:true   (documentado, no aplicado)
U-02_CONTINGENCY = innecesario (D-01 elimina la colisión)
```


