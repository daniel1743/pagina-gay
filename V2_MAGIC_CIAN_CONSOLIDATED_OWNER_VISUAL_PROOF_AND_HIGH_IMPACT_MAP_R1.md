# V2 · PRUEBA VISUAL DEL OWNER + MAPA DE ALTO IMPACTO — MAGIC CIAN (R1)

**Gate:** `V2_MAGIC_CIAN_CONSOLIDATED_OWNER_VISUAL_PROOF_AND_HIGH_IMPACT_MAP_R1`
**Agente:** AGENTE 1 CIAN — READ-ONLY VISUAL QA + OWNER PREVIEW
**Modo:** `READ_ONLY` · **Fecha:** 2026-10-30 · HEAD `f2d9d7d1`
**Canónico medido:** `v2-integration/approved` · contrato `2.0.0-design.2`
**Autoridad visual:** `magic-approved.zip` (SHA-256 `C4D20D79…485FE`, verificado en
`V2_MAGIC_PATTERNS_PHASE1_EVIDENCE_R1/magic-provenance.json`)

```
Un solo informe. Una sola carpeta de evidencia. 14 capturas de owner en total.
Nada de este documento modifica código, contrato, backend ni producción.
```

---

## §0 · Método y regla de eficiencia

Este gate fusiona lo que antes eran dos entregas (prueba SSR + mapa de alto impacto).
Se aplicó la regla pedida:

- **No** se midió 1px, 2px, radio micro, sombra menor, line-height ni offset de foco.
- **No** se re-midió desde cero: se reutilizan las capturas Magic ya certificadas
  (390x844 y 1440x900) y el registro de paridad existente; sólo se capturó **de nuevo
  el lado V2**, que es el que CODEX puede haber movido.
- **No** hay 90 archivos de evidencia: hay **14 PNG + 1 JSON**.

**Carpeta única:** `V2_MAGIC_CIAN_CONSOLIDATED_VISUAL_PROOF_R1_EVIDENCE/`

| Archivo | Qué prueba |
|---|---|
| `SSR_MOBILE.png` · `SSR_DESKTOP.png` | Fase A, la página de error real a 390x844 y 1440x900 |
| `AHORA_{V2,MAGIC}_{390x844,1440x900}.png` | TOP 1, par completo |
| `SOLICITUDES_{V2,MAGIC}_{390x844,1440x900}.png` | TOP 2, par completo |
| `PERSONAS_{V2,MAGIC}_{390x844,1440x900}.png` | TOP 3, par completo |
| `v2-captures.json` | Rutas, viewports, hash de slice antes/después y sonda DOM de cada captura V2 |

**Fuentes usadas sin volver a medir:** `V2_MAGIC_PATTERNS_FULL_PRODUCT_FIDELITY_AUDIT_R1.md`,
`V2_MAGIC_PHASE2_REQUESTS_ROOMS_PRIVADOS_OWNER_VISUAL_PROOF_R1_EVIDENCE/parity-register.json`,
`V2_MAGIC_PHASE2_C2_STATE_SURFACES_OWNER_VISUAL_PROOF_R1_EVIDENCE/`,
`V2_MAGIC_PHASE2_HIGH_IMPACT_{SSR_ERROR_FALLBACK,FAQ_PRESERVED_SHELL}_VISUAL_IMPLEMENTATION_R1.md`
y las capturas Magic de `V2_MAGIC_PATTERNS_PHASE1_EVIDENCE_R1/magic/`.

**Corrección de premisa medida en este gate:** el informe de auditoría anterior decía
`Personas = 3 columnas V2 vs 4 Magic` (`PERSONAS-001`, severidad alta). **Ya no es
cierto**: `src/routes/_app/personas.tsx:235` compone
`grid-cols-2 sm:gap-4 xl:grid-cols-4`. La captura de hoy muestra 4 columnas. Ese gap
está cerrado y no se vuelve a reportar.

---

# PHASE A — FALLBACK SSR DE ERROR · PRUEBA VISUAL DEL OWNER

## A1 · Render y servicio (fuera de `approved/`)

```
SOURCE        = v2-integration/approved/src/lib/error-page.ts  (renderErrorPage, 197 líneas)
RENDER        = import directo del .ts desde Node 24.21.0 (--experimental-strip-types)
SALIDA        = .visual-qa/ssr-preview/ssr-error.html   (7 209 bytes)
SERVIDOR      = http://127.0.0.1:4394   (4393 ocupado por un listado de directorio)
RUTAS         = /ssr-error.html  y  /  → la misma página;  /favicon-chactivo.svg → asset REAL
UBICACIÓN     = .visual-qa/  — FUERA de v2-integration/approved/
CODE_CHANGED  = NO   (no se tocó error-page.ts ni ningún otro archivo del producto)
```

El servidor mapea `/favicon-chactivo.svg` al PNG/SVG real de `approved/public`, para que
la comprobación del logo mida el comportamiento de producción y no un artefacto del arnés.

## A2 · Capturas (`SSR_MOBILE`, `SSR_DESKTOP`)

| Viewport | Sonda DOM |
|---|---|
| 390x844 | `scrollWidth = 390` (sin desbordamiento horizontal) · tarjeta 366 px · `tagline` oculto (regla `max-width: 420px`) · acciones en **columna**, ancho completo |
| 1440x900 | `scrollWidth = 1440` · tarjeta 640 px · `tagline` «Conecta a tu manera» visible · acciones en **fila** centradas |

## A3 · LOOK_HERE — cinco zonas, y nada más

| # | Zona | Lo que el owner debe mirar |
|---|---|---|
| 1 | **Header / marca** | Logo real + «Chactivo» + tagline en escritorio (oculta a ≤420 px). Salida «Ir al inicio» a la derecha. |
| 2 | **Icono de estado** | Cuadrado rojo suave (`danger-soft`) con triángulo de alerta. Es el único color no azul de la página, y es deliberado: el estado es un error. |
| 3 | **Título y copy** | «Esta página no cargó» en display 28→36 px, luego «Algo salió mal. Puedes reintentar o volver al inicio.» en gris. No expone stack, causa ni backend. |
| 4 | **Botones** | `Reintentar` (azul, primario) + `Ir al inicio` (blanco con borde). Escritorio: fila. Móvil: columna a ancho completo. |
| 5 | **Composición móvil vs escritorio** | Móvil: tarjeta casi a sangre (366/390), mancha azul suave al corte superior derecho. Escritorio: tarjeta centrada de 640 px sobre lienzo `#f6f8fc`. |

## A4 · Comprobaciones críticas de runtime

| Comprobación | Método | Resultado |
|---|---|---|
| `LOGO_REQUEST_STATUS` | `Network.responseReceived` + `img.naturalWidth` | **HTTP 200** · `image/svg+xml` · 1 229 bytes · `naturalWidth = 920` |
| `LOGO_RENDERED` | `img.complete === true` y ancho natural > 0 | **YES** |
| `BROKEN_IMAGE_VISIBLE` | ícono de imagen roto o caja vacía | **NO** |
| `RETRY_ACTION` | click real sobre `Reintentar` y lectura de `performance.navigation.type` | **WORKS** — `type = "reload"` |
| `HOME_ACTION` | click real sobre `Ir al inicio` | **WORKS (resolución de URL)** — navega a `/` y completa la carga |

**Por qué `RETRY_ACTION = WORKS` y no `CSP_BLOCKED`.** El botón usa
`onclick="location.reload()"` en línea. Se verificó que **no existe ninguna
Content-Security-Policy** en el proyecto: 0 coincidencias de `Content-Security-Policy` /
`script-src` en `approved/src`, ningún `vercel.json` en `approved/` y ninguno en la raíz;
la respuesta 500 de `src/server.ts:36` sólo envía `content-type`. El handler se ejecutó y
la recarga ocurrió. **No se relajó ninguna CSP y no se añadió `unsafe-inline`.**

**Límite honesto de `HOME_ACTION`.** El servidor temporal sirve la misma página para `/`,
así que lo probado es que el enlace resuelve a la raíz y navega. **No** prueba el
contenido del destino (la app real). Se declara como `WORKS` de resolución, no de destino.

## A5 · Clasificación frente a Magic

```
MAGIC_COMPARISON_TYPE = NEAREST_PUBLIC_SHELL
```

Magic **no tiene página de error 500**. Tiene `/sistema` con `NotFound`
(`v2-integration/.magic-reference-codex-r1/src/pages/SystemPages.tsx:7`): header público
+ `BrandFire` + «Esta página no existe» + un solo botón, **sin tarjeta**. Por eso **no**
se declara `DIRECT`: la página de V2 es una composición nueva (tarjeta con marco, icono de
estado, dos acciones) dentro del *chrome* público que sí es de Magic. Se compara por
shell, no por estado.

**Observación, no defecto (`OBS_SSR_1`).** La página de error no declara
`<link rel="icon">`, así que el navegador pide `/favicon.ico`, que no existe ni en el
servidor temporal ni en `approved/public`. Consecuencia visible: la **pestaña** no muestra
el logo en el estado de error; el logo del header sí se ve. Es LOW y **no se corrigió**
(este gate es read-only).

---

# PHASE B — MAPA DE IMPACTO VISUAL

## B1 · Mapa por superficie

`SAFE_TO_IMPLEMENT` = se puede mover con copy/composición hoy, sin contrato nuevo ni datos falsos.

| ÁREA | ROUTE | MAGIC_REFERENCE_AVAILABLE | OWNER_VISIBLE_DELTA | VISUAL_CORRECTABLE_NOW | BLOCKED_BY_DATA | BLOCKED_BY_CONTRACT | SAFE_TO_IMPLEMENT |
|---|---|---|---|---|---|---|---|
| **Ahora** | `/ahora` | YES (390/1440) | **HIGH** | PARCIAL (sólo composición) | YES (fotos, presencia) | YES (`«mensaje»` de solicitud) | PARCIAL |
| **Solicitudes** | `/chat/solicitudes` | YES (390/1440) | **MEDIUM-HIGH** | NO | YES (`expiresAt` nulo en fixture) | **YES (`PrivateRequestVM` no tiene mensaje)** | NO |
| **Personas** | `/personas` | YES (390/1440) | MEDIUM | NO | YES (fotos reales) | YES (edad, verificación, interés mutuo) | NO |
| Perfil | `/perfil` | YES (390/1440) | MEDIUM | NO | YES (álbum, comentarios) | YES (tabs sociales) | NO |
| Salas | `/chat/salas` | YES (390/1440) | LOW-MEDIUM | NO | YES (preview, hora, presencia de sala) | YES (`RoomVM` sólo título/descripción) | NO |
| Ajustes | `/ajustes/*` | YES (390/1440) | **NONE** | — | — | — | NO (probado por el owner el 2026-10-30, 0 deltas) |
| FAQ | `/faq` | **NO** | N/A vs Magic | — | NO | NO | SÍ, pero **ya implementado** (HIGH, CODEX); falta prueba visual del owner |
| Legal (shell) | `/legal/*` | YES (390/1440) | **NONE** | — | — | — | NO (C2, 0 deltas) |
| Navegación móvil | `AppShell` | YES (390) | LOW | NO | NO | NO | No: falta OPIN es **decisión de producto** |
| Shell escritorio | `AppShell` | YES (1440) | LOW-MEDIUM | NO | NO | NO | No: falta OPIN es **decisión de producto** |
| Auth / landing | `/`, `/entrar`, `/crear-cuenta` | YES (fuente) | MEDIUM (copy) | NO | NO | NO | Landing sí; **`/entrar` no es capturable en el arnés** (con sesión redirige a `/ahora`) |
| Privados | `/chat/privados` | — | `FROZEN_100` | — | — | — | **NO (congelado)** |
| C2 · estados y soporte | `/soporte/*`, estados | Magic **no tiene soporte** | `FROZEN_100` | — | — | — | **NO (congelado)** |

**Lo que este mapa dice en una línea:** el diseño ya no es el problema; **el contrato sí**.
De las nueve superficies con referencia Magic, **cinco** tienen su distancia principal
bloqueada por un campo que no existe (`PrivateRequestVM.message`, `ProfileVM.age`/
`verified`, `RoomVM` preview) o por datos que el arnés no tiene (fotos, `expiresAt`).

## B2 · TOP 3

Criterios, en orden: (1) diferencia Magic↔V2, (2) impacto de usuario, (3) implementabilidad
real, (4) sin datos falsos, (5) sin contrato inexistente.

| # | Área | (1) | (2) | (3) | (4) | (5) | Veredicto |
|---|---|---|---|---|---|---|---|
| **1** | **Ahora** | Alta: Magic compone **6** bloques; V2 compone **3** (`src/routes/_app/ahora.tsx:123,182` + salas) | Alta: es la pantalla de entrada tras el login | Media: sólo la composición; el resto está bloqueado | No para el bloque, sí para la composición | **No** para el `«mensaje»` | **TOP 1** |
| **2** | **Solicitudes** | Media-alta: la tarjeta de Magic muestra **el mensaje del solicitante**; la de V2 no | Alta: se acepta o rechaza **sin leer qué escribió** | Baja hoy: necesita un campo de contrato | Sí (bloqueado) | **Sí, bloqueado** | **TOP 2** |
| **3** | **Personas** | Media: 4 columnas ya coinciden; faltan edad, verificación, estado social | Media | Baja | Sí | Sí | **TOP 3** |

### TOP 1 — AHORA

**Pares:** `AHORA_V2_390x844` ↔ `AHORA_MAGIC_390x844` · `AHORA_V2_1440x900` ↔ `AHORA_MAGIC_1440x900`

Lo que el owner ve distinto:

1. **Bloques que faltan.** Magic: Continuar · Disponibles ahora · **Esencias** · **OPIN para
   ti** · Salas con conversación · **Novedades**. V2: Continuar · Disponibles ahora · Salas.
   Esencias y OPIN están ocultas **por decisión de producto**; Novedades no se puede
   componer porque `AhoraSnapshot` sólo entrega `unreadNotifications: Resource<number>`
   —un contador, no un feed—.
2. **Fila de solicitud sin contexto.** Magic: `«Vi tu OPIN del San Cristóbal. ¿Conversamos?»`.
   V2: `Diego quiere conversar` + `22 oct`. El mensaje no existe en el contrato.
3. **Avatares vacíos.** En V2 nadie tiene foto en QA: círculos grises donde Magic pone caras.
   Es dato, no diseño — en producción se llena.
4. **«Disponibles ahora» en móvil.** Magic lo compone como **tira horizontal de avatares**;
   V2 como lista vertical de filas. Misma información, otra forma.
5. **Banner «Instala Chactivo».** Magic lo muestra; V2 no lo tiene (PWA es manifest-only,
   sin service worker). No es un defecto de diseño: es una capacidad que no existe.

**Implementable sin contrato:** sólo (4) y parte de (1) —reordenar/componer—. Lo demás
requiere `PrivateRequestVM.message`, el feed de notificaciones y la decisión Esencias/OPIN.

### TOP 2 — SOLICITUDES

**Pares:** `SOLICITUDES_V2_390x844` ↔ `SOLICITUDES_MAGIC_390x844` · `SOLICITUDES_V2_1440x900` ↔ `SOLICITUDES_MAGIC_1440x900`

1. **El mensaje del solicitante no se muestra.** Magic: bloque `«…»` con el texto. V2:
   nombre, ciudad, «hace 8 días» y dos botones. `PrivateRequestVM`
   (`src/contracts/models.ts:83-88`) tiene `reasonCode` pero **no** un mensaje.
2. **Origen de la solicitud.** Magic: «Desde tu OPIN «Subir el San Cristóbal»» / «Desde
   Personas». V2 no lo muestra: tampoco hay campo.
3. **Vencimiento.** `RequestsPane.tsx:20-29` ya sabe pintar «Vence en N días», pero en la
   captura no aparece porque el fixture trae `expiresAt = null`. **No es un defecto de
   código**; no se reporta como tal.
4. Lo que **sí** coincide: badge «Recibidas 2», orden Rechazar→Aceptar, pestañas, tarjetas
   con borde y radio de 16 px, panel de ayuda a la derecha.

**Nada de esto es corregible hoy sin contrato.** El arreglo real es un campo, no CSS.

### TOP 3 — PERSONAS

**Pares:** `PERSONAS_V2_390x844` ↔ `PERSONAS_MAGIC_390x844` · `PERSONAS_V2_1440x900` ↔ `PERSONAS_MAGIC_1440x900`

1. **Fotos.** Magic: retratos reales. V2: tarjetas casi vacías con la etiqueta «Foto
   desenfocada». Es privacidad + ausencia de fotos en QA, no composición. **Bloqueado por dato.**
2. **Edad, verificación y estado social** («Interés mutuo», «Activo hace 20 min»): no existen
   en `ProfileVM` (`displayName`, `bio`, `city`, `photo`, `presence`, flags).
3. **Filtros.** «Interés mutuo / Favoritos / Siguiendo» están presentes pero atenuados: sus
   operaciones no están certificadas. Correcto y deliberado: un filtro que no filtra no debe
   parecer operable.
4. **Lo que ya coincide** y no se debe volver a tocar: 4 columnas en escritorio, 2 en móvil,
   badge de presencia, pie oscuro con ciudad, búsqueda y el aviso de privacidad de comuna.

## B3 · LOW enviados al owner

```
LOW_SENT_TO_OWNER = 0
```

No se envió ninguna captura de detalle fino, ni de hover, ni de foco, ni de estados de
carga. Las únicas observaciones LOW del gate (`OBS_SSR_1`, favicon de pestaña) van escritas
en §A5, sin captura y sin cambio.

---

## §3 · Concurrencia (CODEX puede estar escribiendo)

Se calculó un hash del slice antes y después de **cada** captura V2:

```
SLICE  = sha256 recursivo de v2-integration/approved/src  (*.ts,*.tsx,*.css,*.json)
VALOR  = a61464425c62fef3   (idéntico antes y después de las 12 capturas)
CAPTURE_INVALIDATED_BY_CONCURRENT_WRITE = 0
```

Ninguna captura quedó invalidada. Las capturas Magic son las ya certificadas; su hash de
ZIP coincide con la procedencia registrada.

---

## §4 · Validación (una vez, al final)

```
TYPECHECK = PASS   (./node_modules/.bin/tsgo.exe --noEmit → exit 0, sin diagnósticos)
BUILD     = PASS   (exit 0 · «✓ built in 6.52s» · nitro generó .output/ y .wrangler/)
```

Artefactos del build, no cambios de fuente: `.output/`, `.wrangler/` y
`public/sitemap.xml` regenerado (111 bytes — sin URLs públicas indexables, como debe ser
con `VITE_PUBLIC_INDEXABLE` apagado). Ningún archivo de `src/` cambió.

`package.json` declara `build = bun scripts/prepare-public-sitemap.mjs && vite build` y
**bun no está en PATH** en esta máquina (`bun: MISSING`). Se ejecutó el equivalente con
Node 24.21.0: `node scripts/prepare-public-sitemap.mjs && node node_modules/vite/bin/vite.js build`.

---

## §5 · No mutaciones

```
CODE_CHANGED       = NO
APPROVED_CHANGED   = NO
CONTRACT_CHANGED   = NO
BACKEND_CHANGED    = NO
PRODUCTION_CHANGED = NO
FIREBASE_TOUCHED   = NO
SUPABASE_TOUCHED   = NO
SQL_EXECUTED       = NO
DEPLOY             = NO
GIT_WRITE          = NO
OWNER_SIGNED_FOR   = NO
```

Archivos escritos: **1 informe** (este) + **1 carpeta de evidencia** con 14 PNG y 1 JSON,
en la raíz del repositorio. Los scripts de captura y el servidor temporal viven en
`.visual-qa/` — **fuera** de `v2-integration/approved/`. El owner **no** se registró, **no**
inició sesión, **no** creó usuarios y **no** tocó Production: el arnés de revisión sirve las
pantallas con sesión ficticia en `127.0.0.1:4390`.

---

## §6 · Salida

### PHASE A

```
SSR_SOURCE                = v2-integration/approved/src/lib/error-page.ts
SSR_SERVED_FROM           = .visual-qa/ssr-preview/  (FUERA de approved/)
PREVIEW_URL               = http://127.0.0.1:4394/ssr-error.html
SSR_MOBILE                = 390x844   OK
SSR_DESKTOP               = 1440x900  OK
LOOK_HERE_ZONES           = 5
MAGIC_COMPARISON_TYPE     = NEAREST_PUBLIC_SHELL
LOGO_REQUEST_STATUS       = HTTP 200 (image/svg+xml, 1229 bytes)
LOGO_RENDERED             = YES
BROKEN_IMAGE_VISIBLE      = NO
RETRY_ACTION              = WORKS
HOME_ACTION               = WORKS (resolución de URL; destino no testeable en preview)
CSP_RELAXED               = NO
UNSAFE_INLINE_ADDED       = NO
```

### PHASE B

```
SURFACES_EVALUATED        = 13
TOP_3                     = AHORA · SOLICITUDES · PERSONAS
TOP_3_MAGIC_REFERENCE     = YES en las tres
PHASE_B_SCREENSHOTS       = 12  (TOP 3 × Magic/V2 × 390x844/1440x900)
LOW_SENT_TO_OWNER         = 0
VISUAL_CORRECTABLE_NOW    = 1  (AHORA · composición de «Disponibles ahora» y orden de bloques)
BLOCKED_BY_CONTRACT       = 3  (SOLICITUDES · PERSONAS · AHORA)
BLOCKED_BY_DATA           = 5
BLOCKED_BY_OWNER_DECISION = 2  (Esencias/OPIN en Ahora y en la navegación)
```

### GLOBAL

```
TOTAL_OWNER_SCREENSHOTS   = 14   (2 Fase A + 12 Fase B)
EVIDENCE_FILES            = 15   (14 PNG + 1 JSON)
PREVIEW_SERVER_STATUS     = 4390 /__review → HTTP 200 (vivo) · 4394 SSR preview → HTTP 200 durante la captura, CERRADO después (reproducible con `node .visual-qa/ssr-preview/serve.mjs`)
TYPECHECK                 = PASS
BUILD                     = PASS
CODE_CHANGED              = NO
PRODUCTION_CHANGED        = NO
DEPLOY                    = NO
NEXT_RECOMMENDED_IMPLEMENTATION_AREA =
  AHORA — composición de «Continuar donde ibas» y «Disponibles ahora»
  (única superficie del TOP 3 con una rebanada frontend-only real: reordenar y componer
   con campos que ya existen. El resto de Ahora exige `PrivateRequestVM.message`, el feed
   de notificaciones y la decisión Esencias/OPIN; no se propone como trabajo de hoy.)
```

```
VEREDICTO: V2_MAGIC_CIAN_CONSOLIDATED_OWNER_VISUAL_PROOF_AND_HIGH_IMPACT_MAP_READY
```

**STOP.**
