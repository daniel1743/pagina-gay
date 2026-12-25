# V2 · CERTIFICACIÓN VISUAL DEL OWNER — AHORA R2 (R1)

**Gate:** `V2_MAGIC_CIAN_AHORA_R2_CERTIFICATION_RECOVERY_FINAL_R1`
**Agente:** AGENTE 1 CIAN — READ_ONLY CURRENT-STATE RECOVERY + VISUAL CERTIFICATION
**Modo:** `READ_ONLY` · **Fecha:** 2026-10-30 · HEAD `f2d9d7d1`
**Estado certificado:** `V2_REVIEW_AHORA_MAGIC_VISUAL_PARITY_REMEDIATION_R2`
**Evidencia:** `V2_MAGIC_CIAN_AHORA_R2_OWNER_VISUAL_CERTIFICATION_R1_EVIDENCE/` (4 PNG + 3 JSON)

```
OLD_CONSOLIDATED_REPORT_SUPERSEDED = YES
```

`V2_MAGIC_CIAN_CONSOLIDATED_OWNER_VISUAL_PROOF_AND_HIGH_IMPACT_MAP_R1.md` queda
**histórico**. Su recomendación (`NEXT = AHORA — composición`) describía un Ahora de
**3 bloques**; R2 ya implementó la composición de 6. No se reutilizó ni una captura de
`V2_MAGIC_CIAN_AHORA_FULL_DEMO_OWNER_COMPARISON_R1_EVIDENCE` ni del gate anterior.

---

## PASO 0 · Disco

```
SPACE_FREE_BEFORE = 2361 MB
SPACE_FREE_AFTER_BUILD = 1771 MB   (el build consumió ~590 MB de caché temporal)
```

C: está al **100 % de uso**. 2 361 MB libres > 1 GB ⇒ el build **sí** estaba permitido por
la regla del gate. No se instaló nada, no se limpió nada, no se creó ninguna extracción de
Magic.

---

## PASO 1 · Source recovery

Leídos físicamente los tres archivos. **Los 10 cambios declarados existen en el source actual.**

| # | Cambio declarado | Dónde | Estado |
|---|---|---|---|
| 1 | Ahora route-local `max-w-7xl` | `src/routes/_app/ahora.tsx:384` | **OK** |
| 2 | Disponibles desktop en filas | `ahora.tsx:203` — `flex gap-3 overflow-x-auto … md:block md:space-y-1 md:overflow-visible` | **OK** |
| 3 | demo avatars review-only | `ahora.tsx:141,208,273,300,343` (`ReviewAvatar` + `demoAvatar`) | **OK** |
| 4 | OPIN rich cards | `ahora.tsx:290-315` (imagen, categoría, edad, autor, título, cuerpo, likes, CTA) | **OK** |
| 5 | OPIN 3 columnas desktop | `ahora.tsx:290` — `grid gap-4 lg:grid-cols-3` | **OK** |
| 6 | Tu esencia dashed card | `ahora.tsx:264-269` — `border-dashed border-brand/50` | **OK** |
| 7 | Salas + Novedades side-by-side | `ahora.tsx:318` — `grid gap-6 lg:grid-cols-2` | **OK** |
| 8 | mobile overflow remediation | `overflow-x-auto` en las dos tiras, `break-words`, `min-w-0` | **OK** |
| 9 | `demo-data.ts` presente | `src/review/demo-data.ts` (28 líneas, `demoAvatar` / `demoOpinImage`, SVG inline deterministas) | **OK** |
| 10 | `audit=full` con 6/6 secciones | `ahora.tsx:260` `ReviewNowSections`, montado en `:397` | **OK** |

```
R2_SOURCE_PRESENT = YES
```

**Guarda de producción, leída y no asumida** (`ahora.tsx:71-74`):

```ts
const visualQaFull = typeof window !== 'undefined'
  && ['/__review', '/revision-visual'].includes(window.location.pathname)
  && new URLSearchParams(window.location.search).get('audit') === 'full';
```

`/__review` sólo existe en el plugin de desarrollo; `fixtures` se importa de forma dinámica
dentro de esa rama. **`DEMO_DATA_REACHABLE_IN_PRODUCTION = NO`.**

---

## PASO 2 · Server recovery

```
http://127.0.0.1:4390/__review          → HTTP 200
http://127.0.0.1:4390/src/review/demo-data.ts → HTTP 200   (el servidor sirve el módulo nuevo)
```

No se confió en el nombre del proceso: se abrió el DOM del canonical y se midió.
El servidor no estaba stale — sirve el árbol de `v2-integration/approved` con R2 dentro.

```
SERVER_CURRENT_R2 = YES
```

---

## PASO 3 · Magic

`http://127.0.0.1:4410` responde **200** y corresponde a la extracción autorizada ya
instalada: `<title>Chatactivo Product Design System</title>`, entry `/src/index.tsx`, sirve
`v2-integration/.magic-reference-codex-r1`.

```
MAGIC_SERVER = REUSED (http://127.0.0.1:4410)
MAGIC_REINSTALL = NO     MAGIC_NEW_EXTRACTION = NO     NPM_INSTALL = NO
```

**Detalle operativo, no un defecto:** `App` trae `startSignedIn = false` por defecto
(`src/App.tsx:41`), así que `/ahora` redirige al login. Las capturas Magic se tomaron
iniciando sesión en el prototipo con el usuario demo (`daniel@correo.cl`), en un perfil
temporal de Chrome. Sin ese paso, el prototipo no muestra Ahora.

---

## PASO 4 · DOM probe R2

URL exacta medida (`audit=full`):

```
http://127.0.0.1:4390/__review?embed=1&path=/ahora&theme=light&plan=free&res=normal&notif=granted&stage=complete&audit=full
```

| Medida | 1440x900 | 390x844 | Esperado |
|---|---:|---:|---|
| Contenido (h1 parent) | **1216 px** | 358 px | ≈1216 ✅ |
| Caja `max-w-7xl` | 1280 px | — | — |
| Columnas OPIN | **3** (`394.66px ×3`) | 1 | 3 ✅ |
| Tarjetas OPIN | 5 | 5 | — |
| Imágenes demo (`data:image/svg`) | **25** | 25 | >0 ✅ |
| «Tu esencia» | **sí** (1 tarjeta dashed) | sí | sí ✅ |
| Disponibles desktop | **filas** (`x=1009` fijo, `y` 257/343/429) | tira (`y` fija, `x` 33/189/345) | filas ✅ |
| Salas / Novedades | `y=1756` vs `y=1777` ⇒ **misma fila** | apiladas | side-by-side ✅ |
| `scrollWidth` | 1440 = viewport | 390 = viewport | sin overflow ✅ |
| Alto de página | 2047 px | 3887 px | — |

```
SECTIONS_VISIBLE = 6/6   (Continuar · Disponibles · Esencias · OPIN para ti · Salas · Novedades)
```

Ninguno de los síntomas de servidor stale (`1088 px`, 2 columnas, sin Tu esencia, sin
avatares, Salas/Novedades apiladas) aparece.

---

## PASO 5 · Capturas nuevas (4)

`MAGIC_AHORA_1440x900.png` · `V2_R2_AHORA_1440x900.png` ·
`MAGIC_AHORA_390x844.png` · `V2_R2_AHORA_390x844.png`

```
CAPTURE_MODE = FULL_PAGE_AT_VIEWPORT_WIDTH (1440 y 390)
```

**Por qué página completa y no sólo 900 px de alto:** Ahora mide **2047 px** en escritorio.
Una captura de 900 px contendría únicamente «Continuar» y «Disponibles» y no permitiría
comparar Esencias, OPIN, Salas ni Novedades — es decir, 4 de los 6 elementos pedidos. Se
mantienen los anchos exactos y el total de 4 archivos. La vista de 900 px está registrada en
`dom-probe.json` (alto de página y geometría de cada bloque).

---

## PASO 6 · Comparación

| Elemento | Magic | V2 R2 | Paridad |
|---|---|---|---|
| **Ancho general** | 1216 px de contenido, `max-w-7xl` | **1216 px** de contenido, `max-w-7xl` | **HIGH** |
| **Continuar donde ibas** | 2×2, avatar + preview + chip «Solicitud» | 2×2, avatar demo + preview + chip + hora | **HIGH** |
| **Disponibles ahora** | Panel 380 px, 3 filas compactas (avatar 32) | Panel 340 px, 3 filas en tarjeta (avatar ~44) | **HIGH** |
| **Esencias** | Tira de 5, primera «Tu esencia» con borde dashed | Tira con «Tu esencia» dashed + 5 tarjetas | **HIGH** |
| **OPIN para ti** | 2 tarjetas grandes + columna lateral 380 px | 3 columnas iguales, 5 tarjetas | **MEDIUM** |
| **Salas + Novedades** | 2 columnas; salas con preview/hora/badge; avisos con avatar/texto/hora | Idéntica estructura y jerarquía | **HIGH** |

```
AHORA_VISUAL_PARITY = GOOD
```

Se sostiene `GOOD` y no `EXCELLENT` por OPIN, y no `PARTIAL` porque la estructura de los seis
bloques, el ancho, la densidad y la jerarquía ya coinciden.

### Deltas de owner que quedan (5)

1. **OPIN · rejilla.** V2 usa 3 columnas iguales y deja la 5.ª tarjeta huérfana en la segunda
   fila; Magic compone 2 grandes + 1 columna lateral estrecha.
2. **OPIN · tarjeta.** El cuerpo del post en V2 corta a una línea; el CTA dice «Conversar»
   donde Magic dice «Escribir en privado».
3. **Esencias · recorte.** A 1440 px la tira corta la 6.ª tarjeta a mitad de ancho.
4. **Disponibles · peso.** Filas con borde y avatar grande frente a la lista compacta de Magic.
5. **Altura.** 2047 vs 1812 px en escritorio (+13 %); 3887 vs 3476 px en móvil (+12 %), efecto
   acumulado de 1–4.

### Dos notas que el owner debe leer juntas con la certificación

- Las etiquetas «Solo revisión visual» que aparecen en Esencias, OPIN y Novedades son **cromo
  del arnés**, no producto. No existen fuera de `audit=full`.
- **En producción Ahora sigue mostrando 3 bloques.** El bloque `reviewDemo` sólo se monta con
  `audit=full`; los datos demo están aislados por la guarda de `ahora.tsx:71-74`. La paridad
  certificada aquí es la del **baseline visual de revisión**, no un cambio de comportamiento
  servido. Esencias/OPIN siguen dependiendo de la decisión de producto y Novedades del feed
  de notificaciones, que el contrato no entrega.

---

## BUILD / TYPECHECK

```
TYPECHECK = PASS   (./node_modules/.bin/tsgo.exe --noEmit → exit 0, sin diagnósticos)
BUILD     = PASS   (exit 0 · «✓ built in …» · nitro generó .output/ y .wrangler/)
```

`package.json` declara `build = bun scripts/prepare-public-sitemap.mjs && vite build` y bun
no está en PATH; se ejecutó el equivalente con Node 24.21.0. No se instaló ningún paquete.

---

## NO MUTATIONS

```
CODE_CHANGED       = NO
APPROVED_CHANGED   = NO
PRODUCTION_CHANGED = NO
DEPLOY             = NO
PACKAGE_INSTALL    = NO
DISK_CLEANUP       = NO
SQL_EXECUTED       = NO
GIT_WRITE          = NO
```

Archivos escritos: 1 informe + 1 carpeta de evidencia (4 PNG, 3 JSON). Los scripts de captura
viven en `.visual-qa/`, fuera de `approved/`. El owner no se registró, no inició sesión, no
creó usuarios y no tocó Production. El único inicio de sesión fue en el **prototipo Magic**
(`:4410`), en un perfil temporal de Chrome, para poder fotografiar Ahora.

---

## OUTPUT

```
OLD_CONSOLIDATED_REPORT_SUPERSEDED = YES

SPACE_FREE_BEFORE = 2361 MB          (tras el build: 1771 MB — C: al 100 %)

R2_SOURCE_PRESENT = YES              (10/10 marcadores, ahora.tsx:71-74,260,264,290,318,384)

SERVER_CURRENT_R2 = YES              (4390 sirve demo-data.ts 200 y DOM R2)

V2_CONTENT_WIDTH = 1216
V2_OPIN_COLUMNS_DESKTOP = 3
DEMO_AVATARS_VISIBLE = YES           (25 imágenes data:image/svg)
ESSENCES_CREATE_CARD_VISIBLE = YES
ROOMS_NEWS_SIDE_BY_SIDE = YES
AVAILABLE_DESKTOP_LAYOUT = ROWS
SECTIONS_VISIBLE = 6/6

WIDTH_PARITY = HIGH
CONTINUE_PARITY = HIGH
AVAILABLE_PARITY = HIGH
ESSENCES_PARITY = HIGH
OPIN_PARITY = MEDIUM
ROOMS_NEWS_PARITY = HIGH
AHORA_VISUAL_PARITY = GOOD

OWNER_VISIBLE_DELTAS_REMAINING = 5

AHORA_FREEZE_RECOMMENDATION = YES
  (congela el baseline visual de revisión de Ahora R2; los 5 deltas son de composición,
   no estructurales, y ninguno justifica reabrir el gate)

V2_REVIEW_URL =
  http://127.0.0.1:4390/__review?embed=1&path=/ahora&theme=light&plan=free&res=normal&notif=granted&stage=complete&audit=full
  → HTTP 200

TYPECHECK = PASS
BUILD = PASS
PREVIEW_SERVER_STATUS = RUNNING
PACKAGE_INSTALL = NO
CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

```
VEREDICTO: V2_MAGIC_CIAN_AHORA_R2_OWNER_VISUAL_CERTIFICATION_READY
```

**STOP.**
