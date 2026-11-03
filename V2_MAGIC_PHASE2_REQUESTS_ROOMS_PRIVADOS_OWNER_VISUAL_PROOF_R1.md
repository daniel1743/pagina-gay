# V2_MAGIC_PHASE2_REQUESTS_ROOMS_PRIVADOS_OWNER_VISUAL_PROOF_R1

| Campo | Valor |
|---|---|
| Gate | `V2_MAGIC_PHASE2_REQUESTS_ROOMS_PRIVADOS_OWNER_VISUAL_PROOF_R1` |
| Agente | `AGENTE 1 CIAN` |
| Rol | `INDEPENDENT VISUAL QA / OWNER PREVIEW` |
| Modo | `READ_ONLY EVIDENCE_CAPTURE + PREVIEW_SERVER` |
| Frontend canónico | `v2-integration/approved` |
| Autoridad visual | `magic-approved.zip` (prototipo servido en 5210) |
| Evidencia | `V2_MAGIC_PHASE2_REQUESTS_ROOMS_PRIVADOS_OWNER_VISUAL_PROOF_R1_EVIDENCE/` — 78 archivos |
| Fecha | 2026-10-30 |

Alcance ejecutado: **SOLICITUDES, SALAS y PRIVADOS (regresión)**. Perfil, Personas, Ahora y
Notifications no se capturaron ni se tocaron.

---

## A. Servidores y estabilidad de la fuente

| Servidor | Comando | Puerto | Estado |
|---|---|---|---|
| **V2 canónico real** | `node node_modules/vite/bin/vite.js --port 4390 --strictPort --host 127.0.0.1` (cwd `v2-integration/approved`) | 4390 | **RUNNING** |
| Magic (referencia) | `node node_modules/vite/bin/vite.js --port 5210 --strictPort --host 127.0.0.1` (cwd = prototipo descomprimido del ZIP) | 5210 | RUNNING |

`SOURCE_HASH` del árbol canónico (798 archivos, `node_modules`/`.output`/`.nitro`/`dist` excluidos,
ruta + sha256 ordenados):

```text
SOURCE_HASH_BEFORE = 50f99e297a751933f82311b57f462b8c04f8e39459d7ee01f953799b887e4f3d
SOURCE_HASH_AFTER  = 50f99e297a751933f82311b57f462b8c04f8e39459d7ee01f953799b887e4f3d
SOURCE_CHANGED_DURING_CAPTURE = NO
```

La comparación por archivo (`source-before.tsv` vs `source-after.tsv`, y otra vez tras `vite build`)
salió idéntica byte a byte: **no se mezcló evidencia de dos versiones**. Ningún archivo de
`v2-integration/approved` fue escrito por este gate (`CODE_CHANGED = NO`).

---

## B. Captura

Método: CDP directo (`Emulation.setDeviceMetricsOverride`, `deviceScaleFactor=1`,
`Page.captureScreenshot`), nunca `--window-size`. Magic entra por su propio formulario
(`daniel@correo.cl`), descarta el aviso de cookies y navega por `pushState` + `popstate`.
V2 se captura por el harness de revisión (`/__review?embed=1&path=…`), que monta el router y los
componentes **reales** con fixtures visuales; Privados se recapturó con **exactamente** los parámetros
de la evidencia Phase 1 (`theme=light&plan=free&res=normal&photo=blurred&notif=granted`).

### Artefactos exigidos

| Artefacto | Archivo |
|---|---|
| `MAGIC_REQUESTS_REFERENCE.png` | sí (1440×900) |
| `V2_REQUESTS_AFTER_DESKTOP.png` | sí (1440×900) |
| `V2_REQUESTS_AFTER_MOBILE.png` | sí (390×844) |
| `MAGIC_ROOMS_REFERENCE.png` | sí (1440×900) |
| `V2_ROOMS_AFTER_DESKTOP.png` | sí (1440×900) |
| `V2_ROOMS_AFTER_MOBILE.png` | sí (390×844) |
| `V2_PRIVADOS_REGRESSION_DESKTOP.png` | sí (1440×900) |
| `V2_PRIVADOS_REGRESSION_MOBILE.png` | sí (390×844) |

Además, las 5 vistas por superficie y por lado (`magic-solicitudes-*`, `v2-solicitudes-*`,
`magic-salas-*`, `v2-salas-*`, `magic-salas-seleccion-*`, `v2-salas-seleccion-*`,
`magic-privados-*`, `after-privados-*`, `after-privado-hilo-*`), la densidad de 8 salas
(`v2-salas-8-filas-*`), la variante oscura de Privados (`after-privados-dark-*`) y los tres estados
de recurso por superficie (`v2-{solicitudes,salas}-{empty,loading,error}-{390x844,1440x900}.png`).

Mediciones crudas: `chat-panes-captures.json`, `chat-panes-probe.json`, `chat-panes-states.json`,
`chat-panes-micro.json`, `parity-register.json`, `privados-regression.json`, `url-verification.json`.

---

## C. Registro de deltas — SOLICITUDES

Instrumento: geometría y superficies por `getBoundingClientRect` + `getComputedStyle`, hojas de texto
de la primera fila y píldoras detectadas por forma. Los números de abajo son medidos, no estimados.

### Paridad ya conseguida (no son deltas)

| Elemento | Magic | V2 |
|---|---|---|
| Columna del panel | 380 px (340 desde md) | 380 px (340 desde md) |
| Título «Chat» | 26 px / 800, caja 379×63 en y=64 | idéntico |
| Pestañas de sección | 45 px, ítems 118×44, 14.5/600, subrayado 3 px en (265,168,86,3) | idéntico, misma caja |
| Pestaña activa del filtro | píldora blanca + `shadow-e1` | idéntico |
| Ítems del filtro | 36 px alto, radio 8, 14/600 | idéntico |
| Tarjeta | radio 16, borde 1 px `rgb(226,229,237)`, fondo blanco, sombra nula | idéntico |
| Avatar | 40×40 círculo | 40×40 círculo |
| Badge de estado | radio 6, 12/600, `rgb(239,241,246)`, padding 0 8 | idéntico |
| Botones de acción | 36 px alto, radio 12, 14/600 | idéntico |
| Explicador del panel derecho | título 24/800 en (686,302); 4 ítems 16/600 en y=358/444/530/616; cuerpo 14/400 | idéntico, coordenada por coordenada |
| Estado vacío | llama 28 px + título 15/700, compacto | idéntico |
| Composición móvil y `overflow-x` | 0 en 5/5 | 0 en 5/5 |

### Deltas visibles (21)

| # | ELEMENT | MAGIC | V2 | SEVERITY | CLASIFICACIÓN |
|---|---|---|---|---|---|
| 1 | `MESSAGE_QUOTE` | bloque `bg-surface-muted` con «mensaje» entre identidad y acciones (tarjeta 222 px) | ausente (tarjeta 118 px) | HIGH | `BLOCKED_BY_CONTRACT` — `PrivateRequestVM` no tiene texto de solicitud |
| 2 | `TIMESTAMP` | «hace 1 h» 12 px a la derecha de la fila | ausente | MEDIUM | `VISUAL_CORRECTABLE_NOW` — `createdAt` ya está en el VM |
| 3 | `STATUS_BADGE_POSITION` | abajo a la izquierda, sobre la fila de acciones | arriba a la derecha, junto al nombre | MEDIUM | `VISUAL_CORRECTABLE_NOW` |
| 4 | `STATUS_BADGE_CONTENT` | cuenta regresiva («Vence en 7 días», tono warning si ≤2) | palabra de estado («Pendiente») | MEDIUM | `BLOCKED_BY_DATA` — la fixture emite `expiresAt=null`; `expiryLabel()` existe y se activa con fecha |
| 5 | `SECONDARY_LINE_CONTENT` | origen («Desde tu OPIN «Subir al San Cristóbal»…», «Desde Personas») | ciudad del perfil («Concepción») | MEDIUM | `BLOCKED_BY_CONTRACT` — el VM sólo trae `reasonCode` |
| 6 | `FILTER_TABS_COUNT_BADGE` | «Recibidas 2» con contador de pendientes | sin contador | MEDIUM | `VISUAL_CORRECTABLE_NOW` — el conteo sale de la misma lectura; `SegmentedTabs` ya acepta `badge` |
| 7 | `OVERFLOW_MENU` | «…» con Ver perfil / Reportar / Bloquear | ausente (el perfil se abre tocando la fila) | MEDIUM | `BLOCKED_BY_CONTRACT` — reportar/bloquear desde la solicitud no está en el contrato |
| 8 | `AVATAR_CONTENT` | foto real + punto de presencia | iniciales en la revisión; en producción la foto va desenfocada por diseño | MEDIUM | `OWNER_DECISION_EXCLUSION` — foto fail-closed y presencia retenida a propósito |
| 9 | `ACTION_ORDER` | Rechazar → Aceptar | Aceptar → Rechazar | LOW | `VISUAL_CORRECTABLE_NOW` |
| 10 | `ACTION_ICONS` | X en Rechazar, ✓ en Aceptar | sin iconos | LOW | `VISUAL_CORRECTABLE_NOW` — `Button` ya acepta `leftIcon` |
| 11 | `ACTION_ROW_PLACEMENT` | dentro del padding 14, pegada al borde inferior | fila propia con `px-4 pb-3` | LOW | `VISUAL_CORRECTABLE_NOW` |
| 12 | `CARD_HORIZONTAL_INSET` | 12 px (x=12, w=355) | 8 px desde md (x=8, w=363); 12 px en móvil | LOW | `VISUAL_CORRECTABLE_NOW` |
| 13 | `CARD_INNER_PADDING` | 14 px en los cuatro lados | 16/12 en la fila, 16/12 en las acciones | LOW | `VISUAL_CORRECTABLE_NOW` |
| 14 | `FILTER_TABS_CONTAINER` | 355×44 en x=12 | 379×44 en x=0 | LOW | `VISUAL_CORRECTABLE_NOW` |
| 15 | `NAME_TYPOGRAPHY` | 15 px/600 | 16 px/600 | LOW | `VISUAL_CORRECTABLE_NOW` |
| 16 | `SECONDARY_LINE_TYPOGRAPHY` | 12 px | 13 px | LOW | `VISUAL_CORRECTABLE_NOW` |
| 17 | `NAME_AGE_SUFFIX` | «Diego, 31» | «Diego» | LOW | `BLOCKED_BY_CONTRACT` — `ProfileVM` no tiene edad |
| 18 | `EXPIRY_SUBLABEL` | la cuenta va dentro del badge | «Vence hoy/mañana/en N días» bajo el badge, oculto con `expiresAt=null` | LOW | `BLOCKED_BY_DATA` |
| 19 | `RIGHT_PANEL_EXPLAINER_COPY` | «Vencen en 7 días» / «Si no respondes, la solicitud expira sola…» | «Vencen solas» / «Cada solicitud tiene su propio plazo…» | LOW | `BLOCKED_BY_CONTRACT` — el plazo es una promesa de producto |
| 20 | `EMPTY_STATE_DESCRIPTION` | «Publica un OPIN para que sepan qué buscas.» | sin descripción | LOW | `BLOCKED_BY_CONTRACT` — copy del paquete de producto |
| 21 | `SECTION_TABS_BADGE_COLOR` | `rgb(255,45,149)` (`accent`) | `rgb(224,22,124)` (`accent-strong`) | LOW | `OWNER_DECISION_EXCLUSION` — token de contraste ya decidido; `accent` no es legible como fondo a 11 px |

Regla aplicada al clasificar: **no se aceptó `BLOCKED_BY_DATA` cuando sólo el contenido estaba
bloqueado y la geometría podía corregirse**. Por eso «nombre 16 vs 15», «inset 8 vs 12», «timestamps
ausentes» y «posición del badge» quedan como correctables ahora, aunque el dato que los acompaña falte.

### Estados vacío / cargando / error

V2 los implementa con `ResourceView` y están capturados en ambos tamaños:
vacío («No tienes solicitudes recibidas», llama + título, sin descripción), cargando (esqueleto) y error
(«No se pudo cargar» + Volver al inicio / Reintentar, `role="alert"`). Magic no puede forzar estos
estados (su estado vive en memoria) y su `StatePanel compact` es la referencia: icono, título 15/700 y
descripción 13 px — la geometría coincide; la descripción falta en V2 (delta #20).

---

## D. Registro de deltas — SALAS

### Paridad ya conseguida (no son deltas)

| Elemento | Magic | V2 |
|---|---|---|
| Columna del panel / título / pestañas | 380, «Chat» 26/800, pestañas 45 px | idénticos |
| Inicio de la lista (escritorio) | primera fila en y=178 | y=178 |
| Alto de fila | 64 px escritorio / 77 px móvil | idéntico |
| Padding de fila | 10/12 escritorio, 10/16 móvil | idéntico |
| Radio de fila | 12 desde md, 0 en móvil | idéntico |
| Marca de sala | 44×44, radio 12 | 44×44, radio 12 |
| Tono de la marca | brand / info / accent / warning por sala | mismos tonos medidos (`rgb(23,98,240)`, `rgb(224,239,253)`, …) |
| Título / segunda línea | 15.5/600 y 13.5/400 muted | idénticos |
| Estado seleccionado | fondo `rgb(231,239,254)` + `aria-current="page"` | idéntico, misma caja (`x=8 w=363 h=64`, radio 12) |
| Divisor de fila | 1 px `rgb(226,229,237)` bajo el bloque de texto | idéntico (x=72, w=302 en móvil) |
| Densidad de 8 salas | 8 filas | 8 filas con `audit=full` (4 con la densidad normal de la fixture) |
| Tres columnas con hilo abierto | 380 / 760 / 300 | 380 / 760 / 300 |
| Móvil: sólo lista | sí | sí |
| `overflow-x` | 0 en 5/5 | 0 en 5/5 |

### Deltas visibles (7)

| # | ELEMENT | MAGIC | V2 | SEVERITY | CLASIFICACIÓN |
|---|---|---|---|---|---|
| 1 | `SECONDARY_CONTENT` | último mensaje con autor en color («Andrés: Recuerden: buena onda…») | descripción de la sala | MEDIUM | `BLOCKED_BY_DATA` — `RoomVM` sólo trae `id/title/description/canRead/canSend` |
| 2 | `TIMESTAMP` | «18:24» 12 px a la derecha | ausente | MEDIUM | `BLOCKED_BY_DATA` |
| 3 | `PRESENCE_DOT` | punto 12 px `rgb(22,150,74)` sobre la marca | ausente | MEDIUM | `OWNER_DECISION_EXCLUSION` — sin participantes en el VM y presencia retenida a propósito |
| 4 | `RIGHT_PANEL_PARTICIPANTS` | «En la sala» con 6 personas y su estado | nota de que la lista se activará con la presencia certificada | MEDIUM | `BLOCKED_BY_DATA` |
| 5 | `RIGHT_PANEL_RULES` | reglas reales de la sala | «versión definitiva en preparación» + enlace a normas | MEDIUM | `BLOCKED_BY_CONTRACT` — texto pendiente del paquete legal |
| 6 | `PREVIEW_AUTHOR_NAME` | nombre del autor en color dentro del preview | no aplica sin último mensaje | LOW | `BLOCKED_BY_DATA` |
| 7 | `LIST_TOP_OFFSET_MOBILE` | 6 px bajo las pestañas | 10 px (`pt-2.5`) | LOW | `VISUAL_CORRECTABLE_NOW` |

Salas es la superficie con mayor paridad medida del lote: **la geometría es la misma al píxel**; lo que
falta es contenido que el contrato de `RoomVM` no puede entregar.

---

## E. Paridad derivada (sólo desde el registro)

Fórmula declarada: `MATCHED = 1`, `PARTIAL = 0,5`, `MISSING = 0`, `BLOCKED = 0`;
`paridad = (MATCHED + 0,5 × PARTIAL) / COMPARED`. Calculada por script sobre
`parity-register.json`, no escrita a mano.

| Superficie | COMPARED | MATCHED | PARTIAL | MISSING | BLOCKED | Paridad |
|---|---:|---:|---:|---:|---:|---:|
| SOLICITUDES | 37 | 16 | 10 | 6 | 5 | **56,8 %** |
| SALAS | 25 | 18 | 1 | 3 | 3 | **74,0 %** |

Desglose de los 21 deltas de Solicitudes y los 7 de Salas por clasificación:

| Clasificación | SOLICITUDES | SALAS |
|---|---:|---:|
| `VISUAL_CORRECTABLE_NOW` | 11 | 1 |
| `BLOCKED_BY_DATA` | 2 | 4 |
| `BLOCKED_BY_CONTRACT` | 6 | 1 |
| `OWNER_DECISION_EXCLUSION` | 2 | 1 |

---

## F. PRIVADOS — comprobación de regresión

Baseline: `V2_MAGIC_PATTERNS_PHASE1_EVIDENCE_R1/after/`. Se recapturó con los mismos parámetros y los
mismos viewports, y se comparó **por SHA-256 del PNG**, que es más fuerte que la inspección visual: si
los bytes son iguales, la superficie es indistinguible.

| Archivo | Phase 1 | Ahora | Resultado |
|---|---|---|---|
| `after-privados-390x844.png` | `6593bd9e…` | `6593bd9e…` | idéntico |
| `after-privados-430x932.png` | `199f48ea…` | `199f48ea…` | idéntico |
| `after-privados-768x1024.png` | `06040a11…` | `06040a11…` | idéntico |
| `after-privados-1280x800.png` | `4f102aca…` | `4f102aca…` | idéntico |
| `after-privados-1440x900.png` | `5b174bb0…` | `5b174bb0…` | idéntico |
| `after-privado-hilo-390x844.png` | `a098450f…` | `a098450f…` | idéntico |
| `after-privado-hilo-430x932.png` | `de5513e6…` | `de5513e6…` | idéntico |
| `after-privado-hilo-768x1024.png` | `8021e121…` | `8021e121…` | idéntico |
| `after-privado-hilo-1280x800.png` | `766dfca6…` | `766dfca6…` | idéntico |
| `after-privado-hilo-1440x900.png` | `4de1c486…` | `4de1c486…` | idéntico |
| `after-privados-dark-390x844.png` | `69e78ad5…` | `69e78ad5…` | idéntico |
| `after-privados-dark-1440x900.png` | `f8ccaf0a…` | `f8ccaf0a…` | idéntico |
| `after-privado-hilo-dark-390x844.png` | `2e23c80c…` | `2e23c80c…` | idéntico |
| `after-privado-hilo-dark-1440x900.png` | `22bb3c1b…` | `22bb3c1b…` | idéntico |

**14 de 14 idénticos** (`privados-regression.json`).

Comprobación independiente en fuente: el segmento privado de `ChatShell.tsx` (desde
`function InboxList(` hasta EOF) se rehizo aquí sin normalizar nada:

```text
PRIVATE_SEGMENT_SHA256_NOW = d58d48edcd0602e337ef55126eb71e244b15999551d178e52c1ad99316015ecf
PRIVATE_SEGMENT_BYTES      = 4449
PRIVATE_BASELINE_SHA256    = d58d48edcd0602e337ef55126eb71e244b15999551d178e52c1ad99316015ecf
MATCH                      = YES (bytes y hash)
```

Elementos verificados en las capturas: pestañas, filas, avatares, no leídos, estado seleccionado,
ancho de la lista, hilo, cabecera del hilo, geometría de burbujas, horas, compositor, responsive y los
estados vacío/error. **No se buscaron mejoras**: sólo `UNCHANGED` o `REGRESSION`.

---

## G. Hallazgos fuera de alcance (no se corrigen en este gate)

1. **Píldora de contador sin número.** Cuando la lectura del contador no está disponible (estados
   `empty`, `loading`, `error`), `ChatTabs` sigue pintando la píldora rosa vacía. Se ve en
   `v2-solicitudes-empty-*` y `v2-salas-error-*`. Es cromo de chat de Phase 1, preexistente y ajeno a
   los componentes de Batch B; se reporta, no se toca. `LOW`.
2. **Banner de instalación PWA de Magic.** En 390×844 Magic muestra «Instala Chactativo» y V2 no: PWA
   es manifest-only por decisión. Desplaza las filas 54 px en la referencia; se normalizó al medir.
3. **Barra inferior.** Magic tiene 5 destinos (con OPIN); V2 tiene 4. Ya decidido en otro gate; no es
   Salas ni Solicitudes.
4. **«Estado de presencia».** V2 añade un desplegable en el panel derecho del hilo que Magic no tiene;
   es adición, no pérdida.

---

## H. Preview para el owner

Los dos servidores quedan **RUNNING**; no se detuvo ninguno al terminar las capturas. Las cuatro URLs
responden **HTTP 200** (`curl`, verificado también con navegación real y marcador de superficie):

- `PREVIEW_URL` → `http://localhost:4390/`
- `REQUESTS_PREVIEW_URL` →
  `http://localhost:4390/__review?embed=1&path=%2Fchat%2Fsolicitudes&theme=light&plan=free&res=normal&photo=blurred&notif=granted`
- `ROOMS_PREVIEW_URL` →
  `http://localhost:4390/__review?embed=1&path=%2Fchat%2Fsalas&theme=light&plan=free&res=normal&photo=blurred&notif=granted`
- `PRIVADOS_PREVIEW_URL` →
  `http://localhost:4390/__review?embed=1&path=%2Fchat%2Fprivados&theme=light&plan=free&res=normal&photo=blurred&notif=granted`

Referencia (sólo comparación, no preview): `http://localhost:5210/chat/solicitudes`,
`http://localhost:5210/chat/salas`, `http://localhost:5210/chat/privados`.

Las filas de Solicitudes y Salas se ven con datos de fixture; la ruta real requiere sesión, igual que
en el gate de Perfil.

---

## I. Validación

| Comprobación | Resultado |
|---|---|
| `tsgo.exe --noEmit` | `EXIT 0` |
| `vite build` | `EXIT 0` (Nitro + worker generados) |
| Viewports por superficie | 5/5 en Solicitudes, Salas, Sala seleccionada y Privados (lista e hilo) |
| `overflow-x` | 0 en 5/5 por superficie y por lado |
| `SOURCE_HASH` antes/después (+ tras build) | idéntico, 798 archivos |

---

## J. OUTPUT

```text
GATE = V2_MAGIC_PHASE2_REQUESTS_ROOMS_PRIVADOS_OWNER_VISUAL_PROOF_R1
AGENT = AGENTE 1 CIAN
MODE = READ_ONLY EVIDENCE_CAPTURE + PREVIEW_SERVER

REQUESTS_VISUAL_PARITY = 56.8%
  COMPARED = 37  MATCHED = 16  PARTIAL = 10  MISSING = 6  BLOCKED = 5
  (paridad = MATCHED + 0.5*PARTIAL, derivada de parity-register.json)
REQUESTS_VISIBLE_DELTAS = 21
REQUESTS_CORRECTABLE_NOW = 11
REQUESTS_BLOCKED_BY_DATA = 2
REQUESTS_BLOCKED_BY_CONTRACT = 6
REQUESTS_OWNER_DECISION_EXCLUSION = 2
REQUESTS_DELTAS_HIGH = 1
REQUESTS_DELTAS_MEDIUM = 7
REQUESTS_DELTAS_LOW = 13

ROOMS_VISUAL_PARITY = 74.0%
  COMPARED = 25  MATCHED = 18  PARTIAL = 1  MISSING = 3  BLOCKED = 3
ROOMS_VISIBLE_DELTAS = 7
ROOMS_CORRECTABLE_NOW = 1
ROOMS_BLOCKED_BY_DATA = 4
ROOMS_BLOCKED_BY_CONTRACT = 1
ROOMS_OWNER_DECISION_EXCLUSION = 1
ROOMS_DELTAS_HIGH = 0
ROOMS_DELTAS_MEDIUM = 5
ROOMS_DELTAS_LOW = 2

PRIVADOS_VISUAL_REGRESSION = NO (UNCHANGED)
  PRIVADOS_PNG_BYTE_IDENTICAL = 14/14 (5 vista lista + 5 hilo + 4 oscuro)
  PRIVATE_SEGMENT_SHA256 = d58d48edcd0602e337ef55126eb71e244b15999551d178e52c1ad99316015ecf (4449 bytes)
  PRIVATE_SEGMENT_MATCHES_DECLARED_BASELINE = YES

VIEWPORTS_VALIDATED = 5/5 PER SURFACE (Solicitudes, Salas, Sala seleccionada, Privados lista, Privados hilo)
OWNER_SCREENSHOTS = 8 exigidos + 5 por superficie y lado + 8 salas densidad + 12 estados + 4 oscuro

SOURCE_HASH = 50f99e297a751933f82311b57f462b8c04f8e39459d7ee01f953799b887e4f3d (798 files)
SOURCE_CHANGED_DURING_CAPTURE = NO

PREVIEW_SOURCE = v2-integration/approved
PREVIEW_SERVER_STATUS = RUNNING
PREVIEW_URL = http://localhost:4390/
REQUESTS_PREVIEW_URL = http://localhost:4390/__review?embed=1&path=%2Fchat%2Fsolicitudes&theme=light&plan=free&res=normal&photo=blurred&notif=granted
ROOMS_PREVIEW_URL = http://localhost:4390/__review?embed=1&path=%2Fchat%2Fsalas&theme=light&plan=free&res=normal&photo=blurred&notif=granted
PRIVADOS_PREVIEW_URL = http://localhost:4390/__review?embed=1&path=%2Fchat%2Fprivados&theme=light&plan=free&res=normal&photo=blurred&notif=granted
URLS_VERIFIED_HTTP_200 = 4/4 (superficie correcta confirmada por navegación real y marcador)
MAGIC_REFERENCE_URL = http://localhost:5210/chat/solicitudes (comparación, no preview)

TYPECHECK = PASS
BUILD = PASS
OVERFLOW_X = 0 (5/5 por superficie y lado)

CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PHASE2_REQUESTS_ROOMS_PRIVADOS_OWNER_VISUAL_PROOF_READY
STOP.
```

---

## K. Estado posterior al cierre (2026-10-30)

Con la sesión ya inactiva, el entorno detuvo **los dos servidores en segundo plano por presión de
memoria del sistema**: `4390` (V2 canónico) y `5210` (Magic), ambos `killed`. No fue un fallo de los
servidores ni de la captura — la evidencia completa y la verificación HTTP 200 de las cuatro URLs se
hicieron con ambos arriba y siguen siendo válidas; el `SOURCE_HASH` ya estaba sellado.

`PREVIEW_SERVER_STATUS` queda por tanto en **STOPPED (detenido por el arnés, no por este gate)**. Para
reabrir la preview hay que rearrancar a mano:

```text
cd "…/v2-integration/approved"
node node_modules/vite/bin/vite.js --port 4390 --strictPort --host 127.0.0.1
```

El veredicto no cambia: la evidencia está completa.
