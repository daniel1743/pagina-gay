# V2_MAGIC_PATTERNS_PHASE1_EXTERNAL_VISUAL_EVIDENCE_CAPTURE_R1

| Campo | Valor |
|---|---|
| Gate | `V2_MAGIC_PATTERNS_PHASE1_EXTERNAL_VISUAL_EVIDENCE_CAPTURE_R1` |
| Agente | `AGENTE 1 CIAN` |
| Rol | `INDEPENDENT VISUAL EVIDENCE PRODUCER` |
| Modo | `READ_ONLY / EVIDENCE_CAPTURE_ONLY` |
| Repo | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| Frontend canónico | `v2-integration/approved` |
| Autoridad MAGIC | `C:\Users\Lenovo\Downloads\153402f9-85c7-42cb-8795-d1f302b1e31c.zip` |
| MAGIC SHA-256 | `c4d20d794802eb43aebdcf412f66c2b7087c41eb5677e802fee6b448c69085fe` |
| DESIGN_ID | `4ihzjfkcut2kujfyzysfuz` |
| Directorio de evidencia | `V2_MAGIC_PATTERNS_PHASE1_EVIDENCE_R1/` (nuevo, no pisa evidencia histórica) |
| Fecha | 2026-10-30 (captura 12:23–12:33 hora local / 15:23–15:33 UTC) |

Contexto que cierra este gate: `V2_MAGIC_PATTERNS_PHASE1_VISUAL_CERTIFICATION_AUDIT_R2` cerró con
PERSONAS / AHORA / NOTIFICATIONS = `EVIDENCE_INSUFFICIENT` y PRIVADOS = `BLOCKED_BY_CONTRACT`,
`MAGIC_PHASE1_FAILED_AREAS = 0`, siendo el único bloqueador la ausencia de evidencia AFTER
reproducible del entorno funcional externo. Este documento entrega esa evidencia.

---

## 0. Cumplimiento de la regla absoluta

No se modificó código. No se corrigió nada. No se tocó `src/`, estilos, componentes, rutas,
backend, SQL, Supabase, Production, Vercel, Git, `package.json` ni dependencias.

| Control | Estado | Cómo se verificó |
|---|---|---|
| `CODE_CHANGED` | **NO** | No se ejecutó ningún editor sobre el árbol; toda la herramienta de captura vivió fuera del repo (`%TEMP%\chactivo-magic-evidence-r1\tools\`) |
| `APPROVED_CHANGED` | **NO** (fuente) | Ningún archivo de `v2-integration/approved` fue editado por este agente. Las únicas escrituras bajo `approved/` son artefactos de build (`.output/`, `.wrangler/deploy/config.json`, 15:34Z), excluidos del digest de fuente. Última modificación de fuente: 12:04 local = 15:04Z, **19 min antes** de la primera captura |
| `BACKEND_CHANGED` | **NO** | Ninguna llamada a backend; el harness de review sirve fixtures en memoria y sus mutaciones devuelven `BACKEND_NOT_READY` |
| `SQL_EXECUTED` | **NO** | No se abrió cliente SQL |
| `PRODUCTION_CHANGED` | **NO** | No se accedió a Production; el dataset usado es el de review/QA |
| `DEPLOY` | **NO** | No se desplegó nada |

Cuando se encontró un defecto se capturó y se reporta (§6). No se arregló ninguno.

---

## 1. Procedencia reproducible

### 1.1 Frontend canónico (`v2-integration/approved`)

- `SOURCE_HASH = d8d63f79ece52c56cd93436d5d9e39f2480cafc779bd496e922ee5168ec9aceb`
- Regla exacta (reproducible): SHA-256 sobre las líneas ordenadas `"<ruta relativa>\t<sha256>"` de **todos**
  los archivos regulares bajo `v2-integration/approved`, excluyendo `node_modules`, `.output`,
  `.wrangler`, `dist` y `.nitro`. **795 archivos**.
- Manifiesto completo entregado: `V2_MAGIC_PATTERNS_PHASE1_EVIDENCE_R1/source-manifest-795.sha256.txt`
  (recalcular el digest = `sha256sum` de ese archivo).
- Build/provenance:
  - `node node_modules/vite/bin/vite.js build` → **exit 0** (cliente + SSR + nitro), ejecutado hoy
    **15:34Z**, `outDir` redirigido. Única escritura dentro de `approved/`: `.output/` y
    `.wrangler/deploy/config.json` (12:34 local), ambos fuera del digest de fuente.
  - `./node_modules/.bin/tsgo.exe --noEmit` → **exit 0** (2026-10-30T15:43:47Z) sobre el árbol hasheado.
- Servidor usado para AFTER:
  `node node_modules/vite/bin/vite.js --port 4390 --strictPort --host 127.0.0.1`, cwd =
  `v2-integration/approved`. Sin `bun install`, sin borrar `node_modules`, sin reinstalar dependencias.
- Orden temporal probado: fuente estable desde 15:04Z → capturas 15:23–15:33Z → build 15:34Z →
  typecheck 15:43Z → digest 15:41–15:43Z. La fuente no cambió entre captura y hash.

### 1.2 MAGIC (autoridad del prototipo)

- ZIP verificado: `c4d20d794802eb43aebdcf412f66c2b7087c41eb5677e802fee6b448c69085fe` — **coincide con el
  SHA-256 exigido por el gate**.
- Extraído en un directorio **nuevo y vacío** (`%TEMP%\chactivo-magic-evidence-r1\zipverify`); 149 entradas.
- `node_modules` provisto por **junction** al ya instalado en `v2-integration/.magic-reference-codex-r1/node_modules`
  (no se instaló nada, no se ejecutó el build del prototipo).
- Comparación byte a byte de los 149 archivos del ZIP contra la copia efectivamente servida:
  **149/149 idénticos, 0 archivos de fuente extra**. Contra `v2-integration/.magic-reference-codex-r1`:
  **148/149 idénticos**; el único distinto es `package.json`
  (`4859af2b…44f0` en el ZIP vs `29fc205b…eaaa` en el repo).
  → Servido = ZIP, exactamente. Artefacto: `magic-provenance.json`.
- Servidor usado: `vite 5.4.21 dev @ http://127.0.0.1:5210`, **cwd = el directorio descomprimido del ZIP**
  (Tailwind v3 resuelve sus `content` globs desde cwd; con otro cwd la app no compila).
- Sesión: el prototipo exige login; se usó **su propio formulario** (`/entrar`, `daniel@correo.cl`),
  sin modificar código, sin inyectar estado.

### 1.3 Método de captura

- Chrome headless por **CDP crudo** (WebSocket): `Emulation.setDeviceMetricsOverride` con
  `deviceScaleFactor = 1`, `Page.captureScreenshot`. No se usó `--window-size` (miente el viewport).
- `ZOOM = 100%` en el 100% de las capturas. `DEVICE_SCALE = 1` en el 100% de las capturas.
- `THEME`: claro en todos los viewports; oscuro en 390x844 y 1440x900 (AFTER). MAGIC se capturó en su
  tema claro por defecto (`document.documentElement.className` registrado).
- AFTER vía el harness de review: `/__review?embed=1&path=…&theme=…&plan=free&res=normal&photo=blurred&notif=granted&audit=full`.
  `audit=full` en PERSONAS y AHORA (12 personas, 8 salas); `audit=normal` en NOTIFICATIONS y PRIVADOS.

---

## 2. Dataset declarado

| Área | Dataset | Declaración |
|---|---|---|
| PERSONAS | `REVIEW_FIXTURES audit=full` | 12 personas, 12 comunas: dataset autorizado de QA/review. No hay datos ni usuarios de Production |
| AHORA | `REVIEW_FIXTURES audit=full` | 12 personas / 8 salas, mismas fixtures. El camino `audit=full` sólo existe bajo `/__review` o `/revision-visual` (`src/routes/_app/ahora.tsx`, flag `visualQaFull`) |
| NOTIFICATIONS | `REVIEW_FIXTURES audit=normal` | Feed de fixtures generado en memoria (`createdAt` relativo). **Mutación no confirmada:** `Marcar todas como leídas` devuelve `BACKEND_NOT_READY` (ver §5) |
| PRIVADOS | `REVIEW_FIXTURES audit=normal` | Conversaciones de fixtures; no se inventó ningún favorito |
| MAGIC | `MAGIC_PROTOTYPE_BUILT_IN_DEMO_DATA` | Datos demo del propio prototipo (`c1..c5`, etc.) |

No se activó OPIN ni Esencias en ninguna captura.

---

## 3. Paquetes por área (MAGIC / BEFORE / AFTER)

Todos los registros de los tres tipos llevan los 15 campos exigidos (AREA, EVIDENCE_TYPE, FILE, URL,
VIEWPORT, THEME, ZOOM, DEVICE_SCALE, TIMESTAMP, DATASET_MODE, SCROLL_POSITION, SOURCE_HASH,
BUILD_PROVENANCE, NOTES) en `evidence-index.json` (**124 registros** = 25 MAGIC + 90 AFTER + 9 BEFORE,
con cobertura 1:1 sobre los archivos de imagen de `magic/`, `after/` y `before/`). Aquí se resumen los
campos variables.

### 3.1 PERSONAS

**MAGIC** (5) — `magic/magic-personas-{390x844,430x932,768x1024,1280x800,1440x900}.png`
Grid de 4 columnas a 1280/1440; fotos reales, nombre + edad (`Andrés, 27`), badge `Interés mutuo`,
subestado (`Activo hace 20 min`), acciones corazón/estrella; chips
`Todos / En línea / Interés mutuo / Favoritos / Siguiendo`; buscador `Nombre, comuna o interés`.

**BEFORE** (2) — `before/before-personas-1280.png` (2026-10-27 17:55), `before-personas-320.png` (ibíd.)
Estado previo del mismo frontend: **3 columnas** a 1280, placeholders de degradado verde, chips
`Todos / En línea / Interés mutuo / Siguiendo`, nav con OPIN y Esencias.

**AFTER** (7 primarias) — `after/after-personas-[dark-]{390x844,430x932,768x1024,1280x800,1440x900}.png`
+ 6 de interacción (`after-personas-listado|busqueda|quickview-{1440,390}.png`) + 7 variantes con aviso
de notificaciones (`*_notifprompt.png`).

| Viewport | Tema | Tarjetas | Columnas | docW / innerW | Gate |
|---|---|---|---|---|---|
| 390x844 | claro / oscuro | 12 | 2 | 390/390 | NO |
| 430x932 | claro | 12 | 2 | 430/430 | NO |
| 768x1024 | claro | 12 | 2 | 768/768 | NO |
| 1280x800 | claro | 12 | **4** | 1280/1280 | NO |
| 1440x900 | claro / oscuro | 12 | **4** | 1440/1440 | NO |

Dataset `audit=full` verificado: 12 tarjetas en todos los viewports. Sin recorte ni scroll horizontal
(`docW == innerW`). Búsqueda `Cam`: 12 → 1 tarjeta. Quick view abre y cierra con Escape.

### 3.2 AHORA

**MAGIC** (5) — `magic/magic-ahora-*.png`
`Hola, Daniel` + "Tienes 4 conversaciones esperándote.", `Continuar donde ibas` (4, con badges
`Solicitud` y no leídos), `Disponibles ahora` (3), `Esencias` (5), `OPIN para ti`.

**BEFORE** (2)
- `before/before-ahora-1440-gate.png` (2026-10-22 14:19): la superficie era **"Muy pronto disponible"**
  ("Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.").
- `before/before-ahora-1263-gate.jpg` (2026-10-30 00:13, `evidence/codex-phase1-visual-recovery-r1/ahora/harness-current.jpg`):
  el estado que CODEX calificó insuficiente — **todas** las tarjetas de `Continuar donde ibas` y
  `Disponibles ahora` mostraban `Necesitas una cuenta para entrar. / Crear cuenta`.

**AFTER** (7 primarias) — `after/after-ahora-[dark-]*.png` + 7 variantes `_notifprompt`.

| Viewport | Tema | Gate "Necesitas una cuenta" | Greeting | docW / innerW | docH |
|---|---|---|---|---|---|
| 390x844 | claro / oscuro | **NO** | `Hola, Daniel` | 390/390 | 1655 |
| 430x932 | claro | **NO** | `Hola, Daniel` | 430/430 | 1655 |
| 768x1024 | claro | **NO** | `Hola, Daniel` | 768/768 | 1460 |
| 1280x800 | claro | **NO** | `Hola, Daniel` | 1280/1280 | 1157 |
| 1440x900 | claro / oscuro | **NO** | `Hola, Daniel` | 1440/1440 | 1157 |

**14 cargas de `/__review?path=/ahora&audit=full`** (7 en la tanda principal + 7 en la tanda con aviso de
notificaciones): `gate = false` en **las 14**. Contenido por viewport: `Continuar donde ibas` (5 filas con
`Solicitud` / no leídos), `Disponibles ahora` (4 personas con estado en línea), `Salas con conversación`
(8 salas: Chat Principal, Santiago, Conocer gente, +30, Música, …) y `Ver salas`.
Sin scroll horizontal en ningún viewport.

### 3.3 NOTIFICATIONS

**MAGIC** (5) — `magic/magic-notificaciones-*.png`
`Marcar todas como leídas` (arriba a la derecha), chips `Todas / No leídas 3`, agrupación
**`Hoy` / `Antes`**, marca de no leído por fila, **timestamp por fila** (`hace 1 h`, `hace 2 h`, `Ayer`),
menú `…` por fila, iconos de categoría.

**BEFORE** (3) — `before/before-notificaciones-1280.png`, `before-notificaciones-390.png`,
`before-notificaciones-1280-unreadstate.png` (2026-10-29 16:20)
Estado previo: sin chips de filtro, sin `Marcar todas`, agrupación por categoría
(`SOLICITUDES DE CHAT / OPIN / FOTO Y REVELADOS`), `Marcar leída` por fila, banner de opt-in.

**AFTER** (7 primarias) — `after/after-notificaciones-[dark-]*.png` + 10 de interacción
(`after-notif-{todos,noleidas,marcartodas,modal,escape}-{1280,390}.png`) + 7 variantes `_notifprompt`.

| Viewport | Tema | docW / innerW | Filas (`li`) | `Ver detalle` | Gate |
|---|---|---|---|---|---|
| 390x844 | claro / oscuro | 390/390 | 7 | 3 | NO |
| 430x932 | claro | 430/430 | 7 | 3 | NO |
| 768x1024 | claro | 768/768 | 7 | 3 | NO |
| 1280x800 | claro | 1280/1280 | 7 | 3 | NO |
| 1440x900 | claro / oscuro | 1440/1440 | 7 | 3 | NO |

Estado implementado a la fecha de captura (declarado, no corregido): chips `Todas` / `No leídas`,
`Marcar todas como leídas`, agrupación por **categoría**, `Ver detalle` por fila, modal de detalle con
fecha formateada. **No hay timestamp por fila** ni buckets `Hoy`/`Antes` — ver §6 F1.

### 3.4 PRIVADOS

**MAGIC** (10) — 5 de lista + 5 de hilo (`magic/magic-privado-hilo-*.png`; el marcador de la lista es
`Elige una conversación` en ≥768 y la propia lista a 390/430, donde el prototipo entra directo al listado).
Referencia disponible en el prototipo: tabs `Salas / Privados 2 / Solicitudes 2`, filtros
**`Todos / No leídos 2 / Favoritos`**, timestamp por fila (`14:31`, `hace 2 sem.`), badges de no leídos,
filas de `Cuenta eliminada` y `Bloqueado`. **`Favoritos` existe en MAGIC.**

**BEFORE** (2) — `before/before-privados-1280.png`, `before-privado-hilo-1280.png` (2026-10-29 21:18)
Lista + hilo en dos columnas a 1280.

**AFTER** (14 primarias) — `after/after-privados-*.png` (7) y `after/after-privado-hilo-*.png` (7)
+ 4 de interacción (`after-privados-lista|hilo-{1280,390}.png`).

| Viewport | Tema | Tabs | Favoritos | docW / innerW |
|---|---|---|---|---|
| 390x844 | claro / oscuro | Salas / Privados / Solicitudes | **ausente** | 390/390 |
| 430x932 | claro | Salas / Privados / Solicitudes | **ausente** | 430/430 |
| 768x1024 | claro | Salas / Privados / Solicitudes | **ausente** | 768/768 |
| 1280x800 | claro | Salas / Privados / Solicitudes | **ausente** | 1280/1280 |
| 1440x900 | claro / oscuro | Salas / Privados / Solicitudes | **ausente** | 1440/1440 |

El contrato actual **no tiene** `favorite/favorites`: no se fabricó ninguna pestaña ni fila de Favoritos.
`PRIVADOS_FAVORITES_INVENTED = NO`. La ausencia se declara como `BLOCKED_BY_CONTRACT` (§6 F4).
El hilo abre (`h1 = Camila`) con compositor presente; a 390 el listado y el hilo ocupan la pantalla completa.

---

## 4. Cobertura de viewports

| Viewport | PERSONAS | AHORA | NOTIFICATIONS | PRIVADOS | MAGIC | Resultado |
|---|---|---|---|---|---|---|
| 390x844 | PASS | PASS | PASS | PASS | PASS | **PASS** |
| 430x932 | PASS | PASS | PASS | PASS | PASS | **PASS** |
| 768x1024 | PASS | PASS | PASS | PASS | PASS | **PASS** |
| 1280x800 | PASS | PASS | PASS | PASS | PASS | **PASS** |
| 1440x900 | PASS | PASS | PASS | PASS | PASS | **PASS** |

`VIEWPORTS_COVERED = 5/5`. Criterio de PASS: captura existente en MAGIC y AFTER, superficie renderizada
con su marcador, `docW == innerW` (sin scroll horizontal), zoom 100 % y `deviceScale 1` registrados.

---

## 5. Evidencia conductual reproducible (`after-interactions.json`, `after-focus-check.json`)

Medido en 1280x800 y 390x844, tema claro.

| Comportamiento | Medición | Resultado |
|---|---|---|
| Filtro `No leídas` | filas 7 → 5; `Ver detalle` 3 → 1; `aria-pressed` `[true,false]` → `[false,true]` | **VERIFICADO** |
| `Marcar todas como leídas` | clic → alerta `Función pendiente de habilitación.`; filas sin cambio (5) | **NO OPERATIVO** (`BACKEND_NOT_READY`), sin mutación |
| Abrir detalle | modal `Nueva solicitud de chat`, `22 de octubre de 2026 a 10:58 a. m.`, `Camila interactuó contigo.` | **VERIFICADO** |
| Foco al abrir | foco dentro del diálogo, `BUTTON:Cerrar` | **VERIFICADO** |
| Bloqueo del fondo | `inert` presente (1), `tabbableOutsideDialog = 0` | **VERIFICADO** |
| Escape | cierra el modal | **VERIFICADO** |
| Foco al cerrar | vuelve a `Ver detalle` (el disparador, dentro de `main`) | **VERIFICADO** |
| Búsqueda de personas | `Cam` → 12 → 1 tarjeta | **VERIFICADO** |
| Quick view | abre y cierra con Escape; **el foco no entra al diálogo** (`activeElement = BODY`) | **VERIFICADO con defecto** (§6 F5) |
| Hilo privado | abre con compositor; sin palabras de favoritos | **VERIFICADO** |

Ninguna mutación tocó backend: el puerto de review devuelve `BACKEND_NOT_READY`, por lo que el
`Marcar leídas` / `Marcar todas` no cambian fixtures persistidas.

---

## 6. Hallazgos capturados, NO corregidos

| # | Área | Hallazgo medido | Evidencia | Clasificación sugerida |
|---|---|---|---|---|
| F1 | NOTIFICATIONS | No hay **timestamp por fila** (`hasTimestamp = false` en el feed) ni agrupación `Hoy` / `Antes`; MAGIC tiene ambos. La fecha sólo aparece dentro del modal | `after-notificaciones-1280x800.png`, `after-notif-todos-1280.png`, `magic-notificaciones-1280x800.png`, `after-interactions.json` | Hueco de paridad MAGIC — a adjudicar por CODEX |
| F2 | NOTIFICATIONS | `Marcar todas como leídas` está **montado pero no operativo**: alerta `Función pendiente de habilitación.` y no muta | `after-notif-marcartodas-{1280,390}.png`, `after-interactions.json` | Fail-closed intencional, declarado |
| F3 | NOTIFICATIONS | El modal no tiene `aria-label` propio (sólo título visible) | `after-interactions.json` (`ariaLabel: null`) | Accesibilidad |
| F4 | PRIVADOS | El contrato no incluye **Favoritos**; MAGIC sí tiene el filtro `Favoritos` | `magic-privados-390x844.png` vs `after-privados-390x844.png` | `BLOCKED_BY_CONTRACT` |
| F5 | PERSONAS | La **vista rápida no mueve el foco** al diálogo (`activeElement = BODY`); el modal de notificaciones sí lo hace | `after-personas-quickview-{1440,390}.png`, `after-interactions.json` | Accesibilidad |
| F6 | PERSONAS | En el harness la foto se presenta como **placeholder gris** (sin `src`); MAGIC muestra foto real. Depende del runtime de foto, no del layout | `after-personas-1280x800.png` vs `magic-personas-1280x800.png` | Dependencia de capacidad (foto) |
| F7 | PERSONAS | AFTER no muestra edad (`Andrés, 27`) ni badge `Interés mutuo`; MAGIC sí | ambas capturas de 1280 | Paridad MAGIC — a adjudicar |
| F8 | PRIVADOS | `aria-label` de los badges: `"1 notificaciones sin leer"` (concordancia) | `after-interactions.json` | Copy/a11y menor |
| F9 | Global | El nav AFTER no incluye OPIN ni Esencias (decisión de producto ya tomada); MAGIC sí. Se registra para que la comparación no se lea como pérdida accidental | capturas de nav | Informativo |

---

## 7. Estado de `BEFORE_EVIDENCE` por área

No se inventó ninguna captura BEFORE. Todas son archivos históricos preexistentes, copiados **verbatim**
(SHA-256 por archivo en `before-manifest.json`):

| Área | Archivos | Origen | Fecha | Válido como BEFORE |
|---|---|---|---|---|
| PERSONAS | 2 | `evidence/gate5-evidence-refresh/` | 2026-10-27 17:55 | Sí |
| AHORA | 2 | `delivery/evidence/` y `evidence/codex-phase1-visual-recovery-r1/` | 2026-10-22 14:19 / 2026-10-30 00:13 | Sí (el segundo es el estado "gate" que motivó el gate) |
| NOTIFICATIONS | 3 | `evidence/notifications-model-r1/` | 2026-10-29 16:20 | Sí |
| PRIVADOS | 2 | `evidence/chat-fidelity-recovery-r1/` | 2026-10-29 21:18 | Sí |

Limitación declarada: las capturas BEFORE no registraron `ZOOM`, `DEVICE_SCALE` ni `SCROLL_POSITION`;
se marcan `unknown` en el índice en vez de suponerlos. El árbol de fuente de esas fechas no se conserva
(`approved/` no está versionado), por lo que su `SOURCE_HASH` es `n/a`.

`BEFORE_EVIDENCE = AVAILABLE` para las cuatro áreas.

---

## 8. Índice de archivos de evidencia

```
V2_MAGIC_PATTERNS_PHASE1_EVIDENCE_R1/
  magic/                      25 PNG  (MAGIC: 5 áreas × 5 viewports)
  before/                      9 archivos históricos (2+2+3+2)
  after/                      90 PNG  (35 primarias + 35 variantes _notifprompt + 20 de interacción)
  evidence-index.json       124 registros con los 15 campos (25 MAGIC + 90 AFTER + 9 BEFORE) + bloque provenance
  magic-provenance.json      SHA-256 del ZIP y prueba 149/149
  magic-captures.json        MAGIC crudo (URL, viewport, docH, marco temporal)
  after-captures.json        AFTER crudo (gate, docW/innerW, tarjetas, columnas, heading)
  after-captures-notifprompt.json  AFTER con aviso de notificaciones visible
  after-interactions.json    filtro, marcar todas, modal, escape, foco, inert, búsqueda, quick view
  after-focus-check.json     restauración de foco tras cerrar el modal
  before-manifest.json       origen, fecha y SHA-256 de cada BEFORE
  source-manifest-795.sha256.txt   manifiesto reproducible del árbol canónico
```

No se sobrescribió nada de `evidence/codex-phase1-visual-recovery-r1/` ni de `delivery/evidence/`;
los BEFORE son copias en un directorio nuevo.

---

## OUTPUT

```
PERSONAS_SCREENSHOTS = 7
AHORA_SCREENSHOTS = 7
NOTIFICATIONS_SCREENSHOTS = 7
PRIVADOS_SCREENSHOTS = 14
   (primarias = 5 viewports en claro + 390x844 y 1440x900 en oscuro; PRIVADOS suma lista + hilo.
    Totales por área con interacción y variantes _notifprompt: PERSONAS 20, AHORA 14,
    NOTIFICATIONS 24, PRIVADOS 32 = 90 archivos AFTER. Total del paquete = 25 MAGIC + 9 BEFORE + 90 AFTER)
MAGIC_REFERENCES_CAPTURED = 25
BEFORE_REFERENCES_CAPTURED = 9
AFTER_REFERENCES_CAPTURED = 90
VIEWPORT_390 = PASS
VIEWPORT_430 = PASS
VIEWPORT_768 = PASS
VIEWPORT_1280 = PASS
VIEWPORT_1440 = PASS
VIEWPORTS_COVERED = 5/5
AHORA_ACCOUNT_GATE_VISIBLE = NO
NOTIFICATIONS_FILTER_VERIFIED = YES
NOTIFICATIONS_MARK_ALL_VERIFIED = NO
NOTIFICATIONS_MODAL_VERIFIED = YES
NOTIFICATIONS_ESCAPE_VERIFIED = YES
NOTIFICATIONS_FOCUS_VERIFIED = YES
NOTIFICATIONS_INERT_VERIFIED = YES
PRIVADOS_FAVORITES_INVENTED = NO
FRONTEND_BUILD = PASS
WHOLE_REPO_TYPECHECK = PASS
CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
EVIDENCE_READY_FOR_CODEX = YES
```

Notas de lectura del bloque anterior:
- `NOTIFICATIONS_MARK_ALL_VERIFIED = NO` porque el control **no está operativo**: está montado y responde
  `Función pendiente de habilitación.` (`BACKEND_NOT_READY`), sin mutar nada. Su comportamiento está
  capturado y es reproducible (`after-notif-marcartodas-{1280,390}.png`); lo que no existe es un
  "marcar todas" funcional que verificar. No se corrigió (regla absoluta).
- `PRIVADOS` sigue `BLOCKED_BY_CONTRACT` en la dimensión Favoritos (F4): el contrato no tiene
  `favorite/favorites` y no se inventó ninguno.
- PERSONAS, AHORA y NOTIFICATIONS tienen ahora evidencia AFTER reproducible en los 5 viewports; los
  huecos de paridad con MAGIC quedan listados en §6 para adjudicación de CODEX, no corregidos aquí.

VEREDICTO: `V2_MAGIC_PATTERNS_PHASE1_EXTERNAL_VISUAL_EVIDENCE_CAPTURE_READY`
STOP.
