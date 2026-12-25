# V2 · AUDITORÍA DE PRESERVACIÓN SEO Y REDIRECTS V1→V2

**Modo:** `READ_ONLY / SEO_ROUTE_AUDIT / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1`
**Decisión de entrada:** `D-LAUNCH-05 = SPANISH_GENERAL_FIRST` · regionales → `POST_LAUNCH_OPTIMIZATION` · **pero sus URLs no se abandonan ni se redirigen indiscriminadamente a `/`**

> Sin código, sin Vercel, sin deploy, sin Production. Nada modificado.

---

# 0 · Resumen

| | |
|---|---|
| URLs en sitemap V1 | **9** |
| Rutas declaradas en `App.jsx` (V1) | **95 entradas** → **~55 rutas canónicas** tras quitar duplicados con barra final |
| Redirects activos en `vercel.json` | **21** (todos 301) + **1 rewrite SPA** |
| Entradas `hreflang` en V1 | **6** (es-CL, x-default, es-MX, es-AR, es-ES, pt-BR) |
| Rutas V2 con equivalente directo | **2** (`/`, `/opin`) |
| URLs V2 en sitemap | **0** — el archivo se genera vacío |
| Rutas V2 indexables por defecto | **0** — todas emiten `noindex, nofollow` |
| Riesgo principal | **El switch, tal como está V2, desindexa el sitio** |

**Lectura en una línea:** no es que V2 pierda «algunas» rutas. **V2 no puede indexar nada hoy**: su sitemap se genera vacío, su `robots` permite todo sin proteger nada, y cada página pública emite `noindex, nofollow` salvo que una variable de entorno se ponga a `true` en producción. Sustituir V1 por V2 sin corregir eso no conserva tráfico: lo apaga.

---

# 0.1 Evidencia disponible y sus límites

**Lo que hay:**

| Fuente | Qué aporta | Fecha |
|---|---|---|
| `public/sitemap.xml` (V1) | 9 URLs con `priority` — declaración explícita de intención indexable | 2026-08-27 |
| `public/robots.txt` (V1) | `Allow`/`Disallow` por ruta — mapa de qué se quiso indexar | 2026-08-27 |
| `vercel.json` | 21 redirects 301 vigentes — historia de consolidación de rutas | — |
| `index.html` | canonical estático + runtime, 6 `hreflang` | — |
| `documentacion_md/03-…/CAMBIOS_META_TAGS_2025-12-11.md` | **CTR documentado de 4,4 %** antes de una reescritura de meta tags; objetivo declarado 15-20 % | 2025-12-11 |
| `documentacion_md/04-…/FIX_NOINDEX_AUTH.md` | `/auth` fue indexado por error y se corrigió con tres cambios | — |

**Lo que NO hay — y no se va a inventar:**

- **No hay exportación de Search Console** en el repositorio: ni impresiones, ni clics, ni posiciones, ni lista de consultas.
- **No hay Analytics en V2** y no se ha podido atribuir tráfico actual a ninguna ruta.
- El dato de **CTR 4,4 %** es documental, de **2025-12-11**, y **no se ha verificado hoy**. Se cita como lo que es: indicio de que el sitio tuvo impresiones suficientes para medir CTR. **No se usa para ordenar rutas por valor.**

En consecuencia, la columna `KNOWN_SEO_VALUE` sólo distingue **intención declarada** (sitemap / `Allow` / `hreflang`) de **ausencia de declaración**. Nunca una estimación de tráfico.

---

# 1 · Inventario V1

## 1.1 Tabla A — identificación y valor declarado

`INDEXABLE` se decide por lo que el propio sitio declara: presencia en sitemap, `Allow`/`Disallow` en `robots.txt` y `hreflang`. No por suposición.

| `V1_ROUTE` | `CURRENT_PURPOSE` | `INDEXABLE` | `KNOWN_SEO_VALUE` |
|---|---|---|---|
| `/` | Landing global; también `es-CL` y `x-default` | **SÍ** | **Alto declarado**: sitemap `priority 1.0` + `hreflang` ×2 + canonical base |
| `/global` | Landing global temática | **SÍ** | **Alto declarado**: sitemap `0.9` |
| `/santiago` | Landing Santiago / Chile | **SÍ** | **Alto declarado**: sitemap `0.9`; destino de 3 redirects 301 |
| `/mas-30` | Landing +30 | **SÍ** | **Alto declarado**: sitemap; destino de un 301 |
| `/es` | Landing España (`es-ES`) | **SÍ** | **Alto declarado**: sitemap + `hreflang` + `Allow` + 301 |
| `/br` | Landing Brasil (`pt-BR`) | **SÍ** | **Alto declarado**: sitemap + `hreflang` + `Allow` + 301 |
| `/mx` | Landing México (`es-MX`) | **SÍ** | **Alto declarado**: sitemap + `hreflang` + `Allow` + 301 |
| `/ar` | Landing Argentina (`es-AR`) | **SÍ** | **Alto declarado**: sitemap + `hreflang` + `Allow` + 301 |
| `/faq` | Preguntas frecuentes | **SÍ** | **Medio declarado**: sitemap + `Allow` |
| `/chat-gay-chile` | Landing Chile | **SÍ** | **Medio declarado**: `Allow` explícito, fuera de sitemap |
| `/mx/cdmx` · `/ar/buenos-aires` · `/es/madrid` · `/br/sao-paulo` | Landings de ciudad | **SÍ** | **Medio declarado**: `Allow` explícito por ruta, fuera de sitemap |
| `/opin` | Superficie OPIN | **Condicional** | **Bajo declarado**: `Allow` pero **noindex dinámico** y fuera de sitemap (comentario en `robots.txt`) |
| `/chat/principal` | Sala pública principal | **No** | **Permitido sólo para que el crawler lea su `noindex`** (comentario en `robots.txt`) |
| `/normas-comunidad` | Política de comunidad | **SÍ** | **Medio declarado**: ni en sitemap ni en `Disallow` → indexable por defecto |
| `/anonymous-chat` | Chat anónimo | **SÍ** | **Bajo declarado**: `Allow` explícito, fuera de sitemap. **Contradice `D-LAUNCH-02`** |
| `/premium` | Página premium | **No** | `noindex` por meta; excluida del sitemap a propósito (comentario en `App.jsx`) |
| `/lobby` · `/home` · `/inicio` | Superficies autenticadas | **No** | `Disallow` explícito |
| `/auth` | Login | **No** | `Disallow` + `noindex` (precedente `FIX_NOINDEX_AUTH`) |
| `/profile/:userId` | Perfil | **No** | `Disallow` |
| `/baul` | BAÚL | **No** | `NOT_NEEDED_V2`; sin `Disallow` explícito |
| `/thread/:threadId` | Hilo de foro | **No** | `Disallow: /thread/` |
| `/chat/:roomId` · `/chat-secondary/:roomId` | Salas | **No** | `Allow: /chat/principal` sólo; el resto sin intención indexable |
| `/gay` · `/landing` | Alias de `/` | **SÍ (por defecto)** | **Sin valor declarado** — duplicados sin canonical propio |
| `/argentina` · `/brasil` · `/mexico` · `/españa` | Alias regionales | **SÍ (por defecto)** | **Sin valor declarado** — sin `hreflang`, sin sitemap |
| `/argentina/buenos-aires` · `/brasil/sao-paulo` | Alias de ciudad | **SÍ (por defecto)** | **Sin valor declarado** — canibalizan a `/ar/buenos-aires`, `/br/sao-paulo` |
| `/preguntas-frecuentes` | Alias de `/faq` | **SÍ (por defecto)** | **Sin valor declarado** — duplica `/faq` |
| `/modal-arg` · `/modal-br` · `/modal-mx` · `/modal-es` | Variantes modales de landing | **SÍ (por defecto)** | **Sin valor declarado** |
| `/gaming` · `/chat/gaming` · `/video-chat-gay` · `/eventos` | Verticales pausados | **No** | `Disallow` «temporal» desde 2026-03-06 |
| `/hetero` · `/hetero/chat` · `/hetero/amistad` · `/chat/hetero-general` | Vertical en obra | **No** | `Disallow` desde 2026-03-24 |
| `/foro-gay` · `/anonymous-forum` | Foro | **No** | Ya **301** a `/chat/principal` |
| `/test` · `/test-modal` · `/es-test` | Pruebas | **No debería** | **Sin `Disallow`** — hueco |
| `/admin` · `/api/` | Interno | **No** | `Disallow` correcto |

## 1.2 Estado técnico SEO de V1 (lo que hay que reproducir)

| Pieza | Estado actual en V1 |
|---|---|
| **Canonical** | `<link rel="canonical" href="https://chactivo.com/">` en `index.html`, **reescrito en runtime** por ruta con `toAbsoluteSeoUrl(canonicalPath)` |
| **hreflang** | **6 entradas**: `es-CL`→`/`, `x-default`→`/`, `es-MX`→`/mx`, `es-AR`→`/ar`, `es-ES`→`/es`, `pt-BR`→`/br` — replicadas en `SEOLanding.jsx` y en un bloque generado de `index.html` |
| **Sitemap** | 9 URLs, `priority` por URL, `mobile:mobile`, `lastmod` 2026-08-27 |
| **Robots** | Lista fina de `Allow`/`Disallow` (≈40 líneas) con comentarios que explican cada decisión |
| **Meta robots** | `index, follow, max-snippet:-1, max-image-preview:large` por defecto; `noindex` en `/auth`, `/premium` y superficies dinámicas |
| **Redirects** | 21 × 301 en `vercel.json` |
| **Rewrite** | 1 rewrite SPA: todo lo que no sea API/asset va a `/index.html` |
| **Host** | `www.chactivo.com` → `chactivo.com` (301 permanente) |

## 1.3 Estado técnico SEO de V2 — las seis carencias

| Pieza | V2 hoy | Consecuencia |
|---|---|---|
| **Meta robots** | `publicHead()` emite **`noindex, nofollow`** salvo `VITE_PUBLIC_INDEXABLE === 'true' && PROD` (`src/v2/seo.ts`) | **Con el flag ausente, el sitio entero es invisible.** Es la carencia nº 1 |
| **Sitemap** | `scripts/prepare-public-sitemap.mjs` genera **`<urlset></urlset>` vacío** si el flag no está; y aun con flag, máximo **4 URLs** (`/`, `/entrar`, `/crear-cuenta`, `/recuperar`) | Sustituye 9 URLs por 0–4, y **ninguna regional** |
| **Robots** | `Allow: /` para todos + `Sitemap:` apuntando a un sitemap vacío | Se pierde toda la lista `Disallow` de V1: `/auth`, `/lobby`, `/profile`, `/admin`, `/thread/`, `/user/`, `/private/`, `/api/` |
| **hreflang** | **No existe** en `src/v2/` | Se pierde el clúster de 6 entradas |
| **Legal** | `publicHead(..., indexable=false)` → `/legal/*` es **`noindex`** | `/normas-comunidad` es indexable hoy; su equivalente V2 no lo sería |
| **Deploy** | **Sin `vercel.json`**, sin rewrite SPA | Rutas profundas dan 404 al recargar; no hay redirects; se pierde el 301 de `www` |

**Dos notas de implementación que Agent 1 encontrará al tocar esto:**

- El `build` de V2 es `bun scripts/prepare-public-sitemap.mjs && vite build` — **y `bun` no está en el PATH de esta máquina**. El comando de build hay que resolverlo antes de discutir redirects.
- El salto de V1 (Vite → `dist`) a V2 puede chocar con `outputDirectory` de Vercel si se usa la salida Nitro (`.output`). No se decide aquí; se señala.

---

# 2 · Mapa V1 → V2

## 2.1 Tabla B — equivalencia y acción

| `V1_ROUTE` | `V2_EQUIVALENT` | `REDIRECT_TYPE` | `REDIRECT_TARGET` | `KEEP_ROUTE_AS_STATIC` | `DROP` | `RISK_IF_REMOVED` |
|---|---|---|---|---|---|---|
| `/` | `/` | — (misma URL) | — | **SÍ** | No | **Crítico**: es la portada y `x-default`. Si V2 llega con `noindex`, se pierde la entrada principal |
| `/global` | **ninguno** | — | — | **SÍ** | **No** | Alto: `priority 0.9` en sitemap. Redirigir a `/` es exactamente lo que `D-LAUNCH-05` prohíbe |
| `/santiago` | **ninguno** | — | — | **SÍ** | **No** | Alto: `0.9` y destino de 3 redirects. Su pérdida rompe una cadena 301 ya consolidada |
| `/mas-30` | **ninguno** | — | — | **SÍ** | **No** | Alto: destino de `/chat/mas-30` (301 existente). Borrarlo deja un 301 apuntando a 404 |
| `/es` | **ninguno** | — | — | **SÍ** | **No** | Alto: `hreflang es-ES` + destino de 301 |
| `/br` | **ninguno** | — | — | **SÍ** | **No** | Alto: única URL `pt-BR`. **No inventar traducción**; conservar el contenido existente |
| `/mx` | **ninguno** | — | — | **SÍ** | **No** | Alto: `hreflang es-MX` + destino de 301 |
| `/ar` | **ninguno** | — | — | **SÍ** | **No** | Alto: `hreflang es-AR` + destino de 301 |
| `/faq` | **ninguno** | — | — | **SÍ** | **No** | Medio-alto: `D-LAUNCH-05` la admite como `STATIC_MINIMUM_SEO_AND_USER_HELP_SURFACE`. 142 líneas de V1 reutilizables |
| `/chat-gay-chile` | **ninguno** | — | — | **SÍ** | **No** | Medio: `Allow` explícito; contenido propio |
| `/mx/cdmx`, `/ar/buenos-aires`, `/es/madrid`, `/br/sao-paulo` | **ninguno** | — | — | **SÍ** | **No** | Medio: `Allow` explícito uno por uno. Son las únicas rutas de ciudad con intención declarada |
| `/normas-comunidad` | `/legal/normas` | **301** | `/legal/normas` | Alternativa: SÍ | No | Medio: hoy es indexable; **V2 la sirve `noindex`** → hay que hacer indexable ese documento o conservar la ruta estática |
| `/preguntas-frecuentes` | `/faq` (si se conserva) | **301** | `/faq` | No | No | Bajo, **si** el destino existe. Sin `/faq`, es un 301 a 404 |
| `/gay`, `/landing` | `/` | **301** | `/` | No | No | Bajo: duplicados sin canonical propio. **Consolidar es una mejora**, no una pérdida |
| `/argentina` → `/ar`; `/brasil` → `/br`; `/mexico` → `/mx`; `/españa` → `/es` | `/ar` `/br` `/mx` `/es` | **301** | región correspondiente | No | No | Bajo: canibalización. **Redirigir a la región, nunca a `/`** |
| `/argentina/buenos-aires` → `/ar/buenos-aires`; `/brasil/sao-paulo` → `/br/sao-paulo` | ciudad correspondiente | **301** | `/ar/buenos-aires`, `/br/sao-paulo` | No | No | Bajo: duplicados de ciudad |
| `/modal-arg`, `/modal-br`, `/modal-mx`, `/modal-es` | — | **301** | región correspondiente | No | No | Bajo, pero **son indexables por defecto**: conviene consolidarlas |
| `/auth` | `/entrar` | **301** | `/entrar` | No | No | Bajo en SEO (hoy `noindex`), **alto en usuarios**: hay enlaces y marcadores |
| `/lobby` | `/chat/salas` | **301** | `/chat/salas` | No | No | Bajo en SEO (`Disallow`), alto en usuarios |
| `/home`, `/inicio` | `/ahora` | **301** | `/ahora` | No | No | Bajo en SEO, alto en usuarios |
| `/profile/:userId` | `/u/$personId` | **301** con parámetro | `/u/:id` | No | No | Bajo en SEO (`Disallow`), alto en usuarios |
| `/chat/:roomId` | `/chat/salas/$threadId` | **301** con parámetro | `/chat/salas/:id` | No | No | Bajo en SEO, alto en usuarios |
| `/chat-secondary/:roomId` | `/chat/salas/$threadId` | **301** con parámetro | `/chat/salas/:id` | No | No | Bajo |
| `/chat/principal` | `/chat/salas` | **301** | `/chat/salas` | No | No | **Medio**: hoy es `Allow` para que el crawler lea su `noindex`. Al 301, el `noindex` debe vivir en el destino |
| `/opin` | `/opin` | — (misma URL) | — | — | **No** | **Conflicto registrado**: si OPIN queda `HIDE_UNTIL_READY` (`D-LAUNCH-04`), esta URL desaparece aunque su valor SEO declarado sea bajo |
| `/chat/hablar-primero` | `/chat/salas` | **301** (ya existe) | `/chat/principal` → `/chat/salas` | No | No | Bajo: cadena de dos saltos; conviene aplanarla |
| `/chat/mas-30` → `/mas-30`; `/chat/santiago` → `/santiago`; `/chat/{es,br,mx,ar}-main` → `/es` `/br` `/mx` `/ar` | idem | **301** (ya existen) | se mantienen | No | No | **Alto si se borra el destino**: los cinco 301 quedan apuntando a 404 |
| `/chat-gay-santiago-centro` | `/santiago` | **301** (ya existe) | `/santiago` | No | No | Alto por la misma razón: depende de que `/santiago` exista |
| `/foro-gay`, `/anonymous-forum` | `/chat/salas` | **301** (ya existen → `/chat/principal`) | actualizar destino | No | No | Bajo; conviene reapuntar a `/chat/salas` directamente |
| `/anonymous-chat` | **ninguno** | **301** | **`/entrar`** | No | **SÍ** | **Medio y sensible**: `D-LAUNCH-02` elimina invitados. Redirigir a `/` sería engañoso; **`/entrar` explica qué hacer** |
| `/baul` | **ninguno** (BAÚL fuera de V2) | **410** propuesto | — | No | **SÍ** | Bajo-medio: sin `Disallow` explícito. **Registrar la consecuencia** antes de retirar |
| `/thread/:threadId` | **ninguno** (foro fuera de V2) | **410** propuesto | — | No | **SÍ** | Bajo (`Disallow: /thread/`), pero es contenido con autoría. **Registrar antes de retirar** |
| `/premium` | **ninguno** | **301** propuesto | `/` | Alternativa: SÍ (estática `noindex`) | Revisar | Bajo: hoy `noindex` y excluida del sitemap a propósito. Promete compra no habilitada |
| `/gaming`, `/chat/gaming`, `/video-chat-gay`, `/eventos` | **ninguno** | **410** | — | No | **SÍ** | **Nulo en SEO** (`Disallow` desde 2026-03-06). Retirar es coherente con `NOT_NEEDED_V2` |
| `/hetero`, `/hetero/chat`, `/hetero/amistad`, `/chat/hetero-general` | **ninguno** | **410** | — | No | **SÍ** | **Nulo en SEO** (`Disallow` desde 2026-03-24, «rehabilitar cuando esté listo») |
| `/test`, `/test-modal`, `/es-test` | **ninguno** | **410** | — | No | **SÍ** | **Nulo** — y su retirada **cierra el hueco** de no estar en `Disallow` |
| `/admin`, `/api/` | — | — | — | No | No | Nulo: `Disallow` correcto, debe **reproducirse** en V2 |

## 2.2 Clasificación exigida

| Clase | Rutas | Nota |
|---|---|---|
| `DIRECT_EQUIVALENT` | `/` · `/opin` | Sólo dos. Y `/opin` tiene el conflicto de §5.2 |
| `SEMANTIC_EQUIVALENT` | `/auth`→`/entrar` · `/lobby`→`/chat/salas` · `/home`,`/inicio`→`/ahora` · `/profile/:id`→`/u/:id` · `/chat/:roomId`,`/chat-secondary/:roomId`→`/chat/salas/:id` · `/normas-comunidad`→`/legal/normas` | Misma intención, distinta ruta |
| `STATIC_PRESERVE` | `/global` · `/santiago` · `/mas-30` · `/es` · `/br` · `/mx` · `/ar` · `/faq` · `/chat-gay-chile` · las 4 de ciudad | **Ocho de las nueve URLs del sitemap no tienen equivalente V2.** Son exactamente las que `D-LAUNCH-05` prohíbe abandonar |
| `REDIRECT_REQUIRED` | 21 existentes + `/gay`, `/landing`, `/preguntas-frecuentes`, los 4 `/modal-*`, los 6 alias regionales/ciudad, `/anonymous-chat`, `/premium` | Ver §3 |
| `NO_EQUIVALENT` | `/anonymous-chat` · `/baul` · `/thread/:id` · las 4 de gaming · las 4 de hetero · `/eventos` | Diferencia clave: **unas se redirigen, otras se retiran** |
| `REMOVE_AFTER_REVIEW` | `/baul` · `/thread/:id` · `/test*` · `/es-test` · verticales pausados | **Ninguna se retira sin registrar su consecuencia** |

---

# 3 · Redirects P0

Ordenados por criticidad. **Ninguno apunta a `/` salvo que el destino real sea la portada.**

## 3.1 P0-A · Cadenas ya existentes que **dependen de destinos que V2 no tiene**

Éstas son las más urgentes porque **hoy ya están activas** y su destino desaparecería:

| Origen (301 vigente) | Destino actual | Destino en V2 | Acción |
|---|---|---|---|
| `/chat/mas-30` · `/chat/mas-30/` | `/mas-30` | **no existe** | **Preservar `/mas-30` como estática** |
| `/chat/santiago` · `/chat/santiago/` | `/santiago` | **no existe** | **Preservar `/santiago`** |
| `/chat/es-main` · `/chat/es-main/` | `/es` | **no existe** | **Preservar `/es`** |
| `/chat/br-main` · `/chat/br-main/` | `/br` | **no existe** | **Preservar `/br`** |
| `/chat/mx-main` · `/chat/mx-main/` | `/mx` | **no existe** | **Preservar `/mx`** |
| `/chat/ar-main` · `/chat/ar-main/` | `/ar` | **no existe** | **Preservar `/ar`** |
| `/chat-gay-santiago-centro` · con barra | `/santiago` | **no existe** | **Preservar `/santiago`** |

**Siete de los 21 redirects activos apuntan a rutas que V2 no tiene.** Si se sustituye V1 por V2 sin preservarlas, esos siete 301 pasan a apuntar a un 404 — que es peor que no tener redirect, porque Google retira la URL origen y también la de destino.

## 3.2 P0-B · Redirects que hay que crear

| Origen | Destino | Tipo | Por qué |
|---|---|---|---|
| `/normas-comunidad` | `/legal/normas` | 301 | Equivalente semántico directo |
| `/preguntas-frecuentes` | `/faq` | 301 | Duplicado exacto |
| `/gay`, `/landing` | `/` | 301 | Duplicado de portada |
| `/argentina` → `/ar` · `/brasil` → `/br` · `/mexico` → `/mx` · `/españa` → `/es` | región | 301 | Alias sin `hreflang` |
| `/argentina/buenos-aires` → `/ar/buenos-aires` · `/brasil/sao-paulo` → `/br/sao-paulo` | ciudad | 301 | Alias de ciudad |
| `/modal-arg` · `/modal-br` · `/modal-mx` · `/modal-es` | región | 301 | Variantes modales indexables |
| `/auth` | `/entrar` | 301 | Equivalente semántico |
| `/lobby` | `/chat/salas` | 301 | Equivalente semántico |
| `/home`, `/inicio` | `/ahora` | 301 | Equivalente semántico |
| `/chat/principal` | `/chat/salas` | 301 | Equivalente semántico |
| `/profile/:id` | `/u/:id` | 301 con parámetro | Equivalente semántico |
| `/chat/:roomId`, `/chat-secondary/:roomId` | `/chat/salas/:id` | 301 con parámetro | Equivalente semántico |
| **`/anonymous-chat`** | **`/entrar`** | 301 | `D-LAUNCH-02`. **No a `/`**: sería engañoso |
| `/premium` | `/` | 301 **o** estática `noindex` | Hoy ya es `noindex`; la decisión es de producto |
| `/baul`, `/thread/:id`, `/test*`, `/es-test`, verticales pausados | **410 Gone** | 410 | Retirada explícita y registrada |

## 3.3 P0-C · Infraestructura de redirección

| Pieza | Acción |
|---|---|
| **Rewrite SPA** | Replicar `/((?!api\|_next\|assets\|static\|.*\..*).*)` → `/index.html`. **Sin él, toda ruta profunda da 404 al recargar** |
| **Host** | Replicar `www.*` → apex, 301 permanente |
| **Cadena de dos saltos** | `/chat/hablar-primero` → `/chat/principal` → `/chat/salas`: **aplanar** a un solo salto |
| **Destinos muertos por diseño** | `/foro-gay`, `/anonymous-forum` hoy van a `/chat/principal`; en V2 deben ir a `/chat/salas` |

---

# 4 · Rutas estáticas que conviene conservar

## 4.1 Las ocho del sitemap, más Chile y las cuatro de ciudad

| Ruta | Forma recomendada | Contenido | Coste |
|---|---|---|---|
| `/global`, `/santiago`, `/mas-30` | Página estática en V2 | Reutilizar el contenido V1 (`GlobalLandingPage` 202 l., `Mas30LandingPage` 247 l., Santiago) | **Bajo**: texto, no backend |
| `/es`, `/mx`, `/ar` | Página estática | `SpainLandingPage` 515 l., `MexicoLandingPage` 245 l., `ArgentinaLandingPage` 288 l. | **Bajo** |
| `/br` | Página estática | `BrazilLandingPage` 500 l. — **contenido ya existente en portugués** | **Bajo**. **No se inventa portugués: se reutiliza el que hay** |
| `/faq` | Página estática | `FAQPage` 142 l. | **Bajo** |
| `/chat-gay-chile` | Página estática | Contenido V1 | Bajo |
| `/mx/cdmx`, `/ar/buenos-aires`, `/es/madrid`, `/br/sao-paulo` | Página estática o sección de la regional | Contenido V1 | Bajo-medio |

**Total: ~1.997 líneas de landing ya escritas** (`GlobalLandingPage` + `SpainLandingPage` + `ArgentinaLandingPage` + `BrazilLandingPage` + `MexicoLandingPage` + `Mas30LandingPage`) más la FAQ. **No hay que escribir producto nuevo: hay que trasladar página existente.** Eso es compatible con `SPANISH_GENERAL_FIRST` sin abandonar una sola URL.

## 4.2 Lo que estas rutas arrastran

- **`hreflang` de 6 entradas** debe reponerse en V2 — no existe hoy.
- **Sitemap** debe listar al menos las 9 originales, no 4 como máximo técnico actual.
- **`/legal/normas`** debe ser **indexable** en V2 (hoy `publicHead(..., false)`), o `/normas-comunidad` se conserva estática.
- **`/opin`** debe tener su propio `noindex` coherente con el de V1 (hoy es «permitido pero noindex»; V2 lo trata con `publicHead` indexable si el flag está activo → **cambio de comportamiento silencioso**).

---

# 5 · Riesgos SEO

## 5.1 Los cinco que apagan el sitio

| # | Riesgo | Severidad | Mitigación |
|---|---|---|---|
| 1 | **`noindex, nofollow` por defecto en todas las páginas V2** si `VITE_PUBLIC_INDEXABLE` no se activa en producción | **Crítica** | Es la **primera** casilla del checklist: verificar el meta robots en el HTML servido, no en el código |
| 2 | **Sitemap vacío** generado en build | **Crítica** | El script debe emitir las URLs conservadas de §4 |
| 3 | **Siete 301 existentes apuntando a rutas que V2 no tiene** | **Crítica** | §3.1: preservar destinos antes de cambiar |
| 4 | **Sin rewrite SPA** → 404 en recarga de cualquier ruta profunda | **Crítica** | §3.3 |
| 5 | **`robots.txt` de V2 permite todo** | **Alta** | Reponer la lista `Disallow` de V1 (`/auth`, `/lobby`, `/profile`, `/admin`, `/thread/`, `/user/`, `/private/`, `/api/`) |

## 5.2 Los cuatro que degradan sin apagar

| # | Riesgo | Nota |
|---|---|---|
| 6 | **Pérdida del clúster `hreflang`** | 6 entradas → 0. Afecta a la asociación regional aunque las URLs sigan vivas |
| 7 | **`/legal/normas` pasa de indexable a `noindex`** | Cambio silencioso de comportamiento |
| 8 | **`/opin` pasa de `noindex` a indexable** (o al revés) | V1 lo mantiene rastreado con `noindex` dinámico; V2 lo indexaría si el flag está activo |
| 9 | **Conflicto OPIN ↔ `D-LAUNCH-04`** | Si OPIN queda `HIDE_UNTIL_READY`, `/opin` desaparece. Su valor declarado es bajo (fuera de sitemap, `noindex`), pero **la portada de V2 lo anuncia** → hay que retirar también el texto |

## 5.3 Riesgo de ejecución

**El `build` de V2 usa `bun`, y `bun` no está en el PATH de esta máquina.** Antes de discutir el sitemap generado hay que resolver con qué se compila. No se decide aquí.

---

# 6 · `PUBLIC_SWITCH_SEO_CHECKLIST`

Para que Agent 1 lo ejecute sin volver a investigar. **Ordenado; no saltar.**

## Fase 1 · Antes de tocar nada (verificación de línea base)

- [ ] Exportar y archivar el `robots.txt` y el `sitemap.xml` **que están en producción hoy**, con fecha.
- [ ] Guardar captura del `<head>` servido en `/`, `/es`, `/br`, `/mx`, `/ar`, `/faq`, `/global`, `/santiago`, `/mas-30` — canonical y `hreflang` incluidos.
- [ ] Si hay acceso a Search Console: **exportar el informe de páginas indexadas**. Si no lo hay, escribir esa carencia en el propio paquete de evidencia.

## Fase 2 · Contenido estático (no depende de backend)

- [ ] Crear las rutas estáticas: `/global`, `/santiago`, `/mas-30`, `/es`, `/mx`, `/ar`, `/br`, `/faq`, `/chat-gay-chile`.
- [ ] Conservar las cuatro de ciudad: `/mx/cdmx`, `/ar/buenos-aires`, `/es/madrid`, `/br/sao-paulo`.
- [ ] Reutilizar el contenido V1 existente. **No redactar regiones nuevas. No inventar portugués.**
- [ ] Verificar que cada una emite `index, follow` y su canonical propio.

## Fase 3 · Meta y canonical

- [ ] Definir `VITE_PUBLIC_INDEXABLE=true` **sólo** en el entorno de producción, y documentarlo en el paquete.
- [ ] Confirmar en el **HTML servido** (no en el código) que `/` y las estáticas emiten `index, follow`.
- [ ] Confirmar que `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer`, `/incorporacion*`, `/ahora`, `/chat/*`, `/personas`, `/perfil`, `/u/*`, `/ajustes/*`, `/notificaciones`, `/soporte/*` emiten `noindex, nofollow`.
- [ ] Hacer **indexable** `/legal/normas` (o conservar `/normas-comunidad` estática).
- [ ] Reponer el clúster `hreflang` de 6 entradas: `es-CL`→`/`, `x-default`→`/`, `es-MX`→`/mx`, `es-AR`→`/ar`, `es-ES`→`/es`, `pt-BR`→`/br`.
- [ ] Revisar el canonical de `/opin` para que coincida con la intención de V1 (`noindex`) o con una decisión explícita de cambiarla.

## Fase 4 · Sitemap y robots

- [ ] Que `prepare-public-sitemap.mjs` emita: `/`, `/global`, `/santiago`, `/mas-30`, `/es`, `/br`, `/mx`, `/ar`, `/faq`, `/chat-gay-chile` y las cuatro de ciudad.
- [ ] Que **no** emita `/entrar`, `/crear-cuenta`, `/legal/*` ni ninguna autenticada.
- [ ] Reponer en `robots.txt` los `Disallow`: `/auth`, `/lobby`, `/profile`, `/admin`, `/api/`, `/thread/`, `/user/`, `/private/`, `/*.json$`, `/*?*auth=`, `/*?*token=`, `/*?*session=`.
- [ ] Mantener `Allow: /chat/principal` **sólo si** el destino conserva su `noindex`; si se redirige a `/chat/salas`, asegurar el `noindex` allí.

## Fase 5 · Redirects

- [ ] Reproducir los **21** de `vercel.json` con los destinos actualizados (§3.1, §3.2).
- [ ] Añadir los nuevos (§3.2). **Ninguno a `/` salvo `/gay`, `/landing`, `/premium`.**
- [ ] Aplanar `/chat/hablar-primero` a un solo salto.
- [ ] Reapuntar `/foro-gay` y `/anonymous-forum` a `/chat/salas`.
- [ ] `/anonymous-chat` → **`/entrar`**.
- [ ] Emitir **410** para `/baul`, `/thread/*`, `/test*`, `/es-test`, verticales pausados — **con registro previo de la consecuencia**.
- [ ] Reproducir el rewrite SPA y el 301 de `www` → apex.

## Fase 6 · Verificación post-despliegue (preview, **no** público)

- [ ] Recorrer las 14 URLs conservadas y comparar `<head>` con la captura de Fase 1.
- [ ] Recorrer los 21 redirects y comprobar **un solo salto** y destino 200.
- [ ] Recargar 10 rutas profundas y comprobar que no hay 404.
- [ ] Comprobar que el sitemap servido tiene > 0 URLs.
- [ ] Comprobar que `/auth`, `/lobby`, `/profile` no son accesibles al crawler.

**Este checklist se ejecuta en preview.** El cambio a público es el paso 5 de `PUBLIC_SWITCH_LAST_STEP`, y no antes.

---

# 7 · Rutas post-lanzamiento

No bloquean el switch, pero deben quedar registradas para no perderse:

| Ruta | Estado post-launch |
|---|---|
| `/es/madrid`, `/ar/buenos-aires`, `/br/sao-paulo`, `/mx/cdmx` con contenido regional real | `POST_LAUNCH_OPTIMIZATION` |
| Variantes regionales completas (`es/ar/br/mx`) con producto, no sólo landing | `POST_LAUNCH_OPTIMIZATION` |
| `/faq` ampliada desde la superficie de ayuda de V2 | Post-launch |
| Cualquier URL nueva de OPIN, Esencias o Personas | Sólo cuando exista capability y `D-LAUNCH-04` lo permita |

---

# 8 · Veredicto

`V2_SEO_REDIRECT_PRESERVATION_MAP_READY`

**Inventario:** 9 URLs en sitemap, ~55 rutas canónicas en `App.jsx`, 21 redirects 301 vigentes, 1 rewrite SPA, 6 entradas `hreflang`, y una `robots.txt` con ≈40 reglas comentadas.

**Mapa:** sólo **2** rutas tienen equivalente directo en V2. **Ocho de las nueve URLs del sitemap no tienen equivalente alguno** — y son exactamente las que `D-LAUNCH-05` prohíbe abandonar. El camino no es redirigirlas a `/`: es **conservarlas como estáticas reutilizando ~1.997 líneas de landing que ya existen**, incluido el portugués de `/br`.

**El hallazgo que domina:** V2 **no puede indexar nada** en su estado actual — sitemap vacío generado en build, meta robots `noindex` por defecto, `robots.txt` que permite todo, cero `hreflang`, sin `vercel.json`. Sustituir V1 por V2 sin corregir eso **no pierde «algunas» rutas: apaga el sitio**. Y **siete de los 21 redirects activos apuntan ya a destinos que V2 no tiene**.

**Riesgos:** cinco que apagan (§5.1), cuatro que degradan (§5.2) y uno de ejecución (`bun` fuera del PATH).

**Checklist de seis fases** entregado para Agent 1, con la verificación en preview y el cambio público como paso 5.

**Límite declarado:** no hay exportación de Search Console en el repositorio. `KNOWN_SEO_VALUE` registra **intención declarada** (sitemap, `Allow`, `hreflang`), nunca tráfico estimado. El único dato de rendimiento es documental y de 2025-12-11 (CTR 4,4 %), y se cita sin usarlo para ordenar rutas.

Sin código, sin Vercel, sin deploy, sin Production. Nada modificado.
