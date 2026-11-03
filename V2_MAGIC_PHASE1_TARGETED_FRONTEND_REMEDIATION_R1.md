# V2_MAGIC_PHASE1_TARGETED_FRONTEND_REMEDIATION_R1

| Campo | Valor |
|---|---|
| Gate | `V2_MAGIC_PHASE1_TARGETED_FRONTEND_REMEDIATION_R1` |
| Agente | `AGENTE 1 CIAN` |
| Rol | `FRONTEND / ACCESSIBILITY / PHASE1 SURGICAL REMEDIATION` |
| Modo | `SURGICAL_IMPLEMENTATION` |
| Frontend canónico | `v2-integration/approved` |
| Autoridad | `V2_MAGIC_PATTERNS_PHASE1_VISUAL_CERTIFICATION_AUDIT_R2_REEVALUATION` |
| Base visual | `V2_MAGIC_PATTERNS_PHASE1_EVIDENCE_R1/` (paquete de evidencia del gate anterior) |
| Evidencia de este gate | `V2_MAGIC_PHASE1_TARGETED_FRONTEND_REMEDIATION_R1_EVIDENCE/` (35 PNG + `remediation-verify.json`) |
| Fecha | 2026-10-30 |

---

## A. Análisis previo a editar (§"ANTES DE EDITAR")

| ELEMENT | CURRENT_STATUS | FROZEN? | EXACT_GAP | ACTION |
|---|---|---|---|---|
| `notificaciones.tsx` → `NotificationFeed` | Agrupa sólo por categoría (`SOLICITUDES DE CHAT`, `OPIN`, `FOTO Y REVELADOS`) | No (es el target F1) | No existe eje temporal `Hoy` / `Antes` | Añadir eje temporal como agrupación primaria; la categoría pasa a subgrupo para no perder `N-FE-05b` |
| `NotificationFeed.tsx` → `NotificationRow` | Sin marca de tiempo visible; sólo `Sin leer.` en `sr-only` | No (target F1) | Falta timestamp por fila | Añadir `<time dateTime={createdAt}>` con `formatListTimestamp` (helper existente, ya usado por las listas de chat) |
| `review/fixtures.ts` → `notification()` | Las 3 notificaciones están ancladas a `2026-10-22T14:00Z` → con el reloj real caen **todas** en `Antes` | No (fixtures dev-only) | Sin filas de hoy no hay evidencia posible de `Hoy` | Repartir el fixture en hoy (2) y anterior (1) **sin tocar** `ago()` (lo comparten chat/OPIN y su evidencia visual está congelada) |
| `notificaciones.tsx` → `<Modal>` | `aria-labelledby={titleId}` ya presente; `title` = título de la notificación | Sí (primitiva a11y certificada) | CODEX reportó "sin nombre accesible"; el atributo `aria-label` no existe, pero el nombre **calculado** puede venir de `aria-labelledby` | Verificar el nombre accesible **calculado** (árbol AX de CDP). Corregir sólo si es `null`/vacío; no duplicar copy |
| `ui/Modal.tsx` → autofoco | `querySelector('…, button:not([data-close])')` incluye botones **deshabilitados**; en Quick View el primero es `Interés` (disabled) y `.focus()` no hace nada | Sí (primitiva a11y certificada) | El foco no entra al diálogo; queda en `body` | Excluir `:disabled` del selector de autofoco. Cambio de una línea, sin tocar trampa de foco, Escape, `inert` ni restauración |
| `personas.tsx` → `QuickView` | Usa `Modal` (`variant="drawer"`) | No (target F5) | Hereda el defecto de autofoco | Sin cambios propios: se corrige en la primitiva |
| `NotificationOptIn.tsx` → `UnreadBadge` | `aria-label={`${unread} notificaciones sin leer`}` | No (target F8) | `1 notificaciones sin leer` | Pluralización por regla (`1 notificación` / `N notificaciones`), sin hardcodear el 1 |
| `Marcar todas como leídas` (F2) | Montado, responde `Función pendiente de habilitación.` | Fuera de scope | — | **No tocar** |
| Favoritos (F4), fotos (F6), edad/Interés mutuo (F7) | Ausentes por contrato | Fuera de scope | — | **No tocar** |

### FILES_EXPECTED_TO_CHANGE

```
src/components/v2/notifications/NotificationFeed.tsx      F1 (agrupación temporal + timestamp por fila)
src/routes/_app/notificaciones.tsx                        F1 (paso del reloj a la agrupación; modal intacto)
src/components/v2/notifications/NotificationOptIn.tsx     F8 (aria-label del badge)
src/components/v2/ui/Modal.tsx                            F5 (autofoco ignora disabled)
src/review/fixtures.ts                                    F1 (dataset dev con Hoy y Antes)
src/test/notifications-model-reconciliation.test.tsx      ajuste de nivel de encabezado por el nuevo eje
```

**Corrección medida al cerrar:** `src/routes/_app/notificaciones.tsx` **no** se modificó. La agrupación
por día se resolvió dentro de `NotificationFeed` (que ya recibe `items` y decide su jerarquía), así que
la página y —sobre todo— su `<Modal>` quedaron intactos. El listado real fue de 5 archivos, ninguno de
ellos una ruta.

Sin cambios en: `styles.css`, primitivas de chat, Privados, Ahora, grid de Personas,
`src/contracts/`, backend, SQL, Supabase, `package.json`.

---

## B. Cambios aplicados

| Archivo | Antes (sha256) | Después (sha256) | Qué cambia |
|---|---|---|---|
| `src/components/v2/notifications/NotificationFeed.tsx` | `3d7a08784609…` | `b3ad3523ceff5299e13863b20028b81e81b17859a032d964a26230014b3d5c35` | Nuevo `groupByDay()` + tipos `NotificationDayId`/`NotificationDayGroup`; `<h2>` = día (`Hoy`/`Antes`), `<h3>` = categoría; `<time dateTime>` por fila con `formatListTimestamp` |
| `src/components/v2/notifications/NotificationOptIn.tsx` | `3a8b705c203f…` | `14a99e87c376aab606f29e4b282265c91a4a267e1972f227cd7ae45a3a3af839` | `unreadLabel(n)`: `1 notificación` / `N notificaciones`; el badge usa esa etiqueta |
| `src/components/v2/ui/Modal.tsx` | `050a064c31f4…` | `593a17e6b8db981d85f4ff2aef1909baf39ad94bb80b9d66ea94ae9f6109a80a` | Autofoco: sólo enfocables reales (`input/textarea/select:not(:disabled)`, `button:not([data-close]):not(:disabled)`); si no hay ninguno, el foco va al panel |
| `src/review/fixtures.ts` | `e1ad07afd864…` | `334945549ad90bd48ee371da1498a9e587fee685ae030638b0d59cbcbb50bb61` | `notification(i)`: las dos primeras filas usan `minutesAgo()` (reloj real → `Hoy`); `ago()` intacto (ancla chat y OPIN) |
| `src/test/notifications-model-reconciliation.test.tsx` | `dd68424e7c3b…` | `7106c21937718acf4496624db5d7653fc7101da1d86112e51cb0d882444dcc8a` | Encabezados pasan a dos niveles (día → categoría); los tests de copy congelado descuentan el `<time>` antes de comparar; describe `E` para el eje temporal y la pluralización |

### Detalle de F1

```ts
export function groupByDay(items: readonly NotificationVM[], now: Date = new Date()): NotificationDayGroup[] {
  const todayStart = startOfDay(now);
  const tomorrowStart = todayStart + 86_400_000;
  // … una fila cuya `createdAt` no es parseable cae en `Antes`: nunca se adivina.
  if (!Number.isNaN(time) && time >= todayStart && time < tomorrowStart) today.push(item); else earlier.push(item);
  // …
}
```

- Sólo se usa `createdAt`, el campo que el contrato ya declara (`NotificationVM.createdAt: UTC`). No se
  inventó ningún campo nuevo, ni `updatedAt`, ni un `dayLabel` del backend.
- La categoría **no** desaparece: sigue siendo un `<h3>` por día, de modo que `N-FE-05b` (agrupar por
  categoría y no por evento) se mantiene y sigue cubierto por tests.
- La marca de la fila es texto + `<time dateTime>`; con fecha inválida `formatListTimestamp` devuelve
  `''` y la fila no pinta el nodo (`spans` no vacíos).

---

## C. Validación

Servidor: `vite` del frontend canónico en `http://127.0.0.1:4390`, harness `MODO REVISIÓN`
(`/__review?embed=1&path=…`, fixtures, sin backend). Captura por CDP
(`Emulation.setDeviceMetricsOverride`, `deviceScaleFactor=1`), nunca por `--window-size`.

### Matriz por viewport (5/5 medidos)

| Viewport | Notificaciones `h2` | Categorías (`h3`) | Filas / con `<time>` | Filtro `No leídas` | Modal: nombre accesible | Foco en diálogo | `inert` | Escape cierra | Foco devuelto | Overflow | Personas: tarjetas / columnas |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 390×844 | `["Hoy","Antes"]` | 3 | 3 / 3 | 1 fila | `Nueva solicitud de chat` | sí | 1 | sí | `Ver detalle` | no | 12 / 2 |
| 430×932 | `["Hoy","Antes"]` | 3 | 3 / 3 | 1 fila | `Nueva solicitud de chat` | sí | 1 | sí | `Ver detalle` | no | 12 / 2 |
| 768×1024 | `["Hoy","Antes"]` | 3 | 3 / 3 | 1 fila | `Nueva solicitud de chat` | sí | 1 | sí | `Ver detalle` | no | 12 / 2 |
| 1280×800 | `["Hoy","Antes"]` | 3 | 3 / 3 | 1 fila | `Nueva solicitud de chat` | sí | 1 | sí | `Ver detalle` | no | 12 / 4 |
| 1440×900 | `["Hoy","Antes"]` | 3 | 3 / 3 | 1 fila | `Nueva solicitud de chat` | sí | 1 | sí | `Ver detalle` | no | 12 / 4 |

Personas (misma matriz, `audit=full`): búsqueda `Cam` → 1 tarjeta; Quick View abre, el foco entra al
diálogo, `inert=1` en el fondo, `inert=0` al cerrar, `role=dialog` con nombre calculado `Vista rápida`,
Escape cierra y el foco vuelve al disparador `Vista rápida de Matías` en los 5 viewports.

### Timestamps medidos (una muestra; `dt` es el ISO real de la fixture)

| Fila | Texto | `datetime` |
|---|---|---|
| 1 (Hoy) | `14:01` | `2026-10-30T17:01:09.744Z` |
| 2 (Hoy) | `13:26` | `2026-10-30T16:26:09.744Z` |
| 3 (Antes) | `20 oct` | `2026-10-20T13:30:00.000Z` |

### Resultado por target

| Target | Resultado | Evidencia |
|---|---|---|
| **F1 · timestamps por fila** | `PASS` | 3/3 filas con `<time dateTime>` en los 5 viewports; valores derivados sólo de `createdAt` |
| **F1 · agrupación Hoy/Antes** | `PASS` | `h2` = `Hoy`, `Antes`; `h3` = categorías; 0 overflow; filtros `Todas`/`No leídas` y modal siguen operando |
| **F3 · nombre accesible del modal** | `PASS` (sin cambio de código) | Árbol AX de CDP: `role=dialog`, `name="Nueva solicitud de chat"`, `modal=true`. Ya venía de `aria-labelledby` + `<h2 id>` visible: duplicar copy habría sido ruido |
| **F5 · foco entra al Quick View** | `PASS` | `activeElement` dentro del diálogo en los 5 viewports; antes quedaba en `body` porque el primer candidato (`Interés`) está `disabled` |
| **F5 · Escape cierra** | `PASS` | `[role=dialog]` desaparece en los 5 viewports |
| **F5 · foco devuelto** | `PASS` | Vuelve al `BUTTON` disparador (`Vista rápida de Matías`) |
| **F8 · pluralización** | `PASS` | Conteo real = 1 → `1 notificación sin leer` (medido en el DOM, 5/5 viewports) |

Observación sin acción (no es regresión, no es de este gate): en Quick View, cuando **todos** los
controles están deshabilitados por capacidad, el foco cae en el panel del diálogo, que lleva
`focus:outline-none`; el diálogo sí se anuncia, pero no hay indicador visual de foco. Cambiarlo
implicaría tocar la primitiva compartida por diálogos congelados, así que se reporta en vez de alterarse.

### Pruebas

| Comprobación | Resultado |
|---|---|
| `tsgo --noEmit` | `EXIT 0` |
| `vitest run` (suite completa) | `944 passed · 4 failed` de 948 |
| Tests del modelo de notificaciones | 16/16 `PASS` (incluye los 4 nuevos del describe `E`) |
| `vite build` | `EXIT 0` (Nitro + worker generados) |

### Fallos preexistentes (no de este gate)

| Test | Por qué es `PREEXISTING` |
|---|---|
| `resource-state-integrity` → `no source file assigns an empty retry function` | La aserción escanea `src/routes/_app/ahora.tsx`, cuyo sha256 (`bd0b8c36…`) es **idéntico** al manifiesto previo al gate (`source-manifest-795.sha256.txt`) |
| `resource-state-integrity` → `Ahora never passes the summary resource itself to a panel` | Mismo archivo, misma igualdad byte a byte |
| `revision6` → `review_fixtures_not_imported_by_production_entry` | Igual: hace match sobre `import('@/review/fixtures')` en `ahora.tsx`, también sin cambios |
| `chat-composer-emoji` → `is fully operable with the keyboard` | `FLAKY` bajo carga paralela (timeout de `waitFor` a 5,7 s en la suite completa); **3/3 PASS** aislado. Ni `Composer` ni `EmojiPicker` están en el diff del gate |

---

## D. Disciplina de alcance

- Diff del gate: **5 archivos**, todos los declarados (menos la ruta, que no hizo falta).
- `UNRELATED_FILES_CHANGED = 0` **por este gate**: el último `Edit/Write` de esta sesión sobre
  `ChatShell.tsx` es anterior al gate (2026-10-30T00:07Z) y `ProfileHeader.tsx`, `RequestsPane.tsx`,
  `RoomsPane.tsx` y `_app/u/$personId.tsx` no fueron tocados nunca por esta sesión.
- **Anomalía a atribuir fuera de este gate:** durante la ventana del gate el árbol recibió cambios
  ajenos a él — `ChatShell.tsx`, `ProfileHeader.tsx`, `_app/perfil.tsx`, `_app/u/$personId.tsx` y dos
  archivos nuevos `RequestsPane.tsx`/`RoomsPane.tsx` (refactor de paneles de chat), además del
  artefacto de build `.wrangler/deploy/config.json`. Están fuera del set declarado, su contenido no
  toca F1/F3/F5/F8 y ni el `typecheck` ni la suite ni el build se ven afectados; se reportan para que
  CODEX los atribuya a quien los produjo (proceso concurrente en el mismo directorio).
- `FROZEN_REGRESSIONS = 0` en lo que este gate puede atribuirse: la validación de Notificaciones y
  Personas se hizo **con** esos cambios ajenos ya presentes, y ninguna superficie congelada
  (overlay de notificaciones, privados, geometría de chat, footer) fue editada aquí.

---

## E. OUTPUT

```text
GATE = V2_MAGIC_PHASE1_TARGETED_FRONTEND_REMEDIATION_R1
AGENT = AGENTE 1 CIAN
MODE = SURGICAL_IMPLEMENTATION

F1_TIMESTAMPS = PASS
F1_TEMPORAL_GROUPING = PASS
F3_MODAL_ACCESSIBLE_NAME = PASS
F5_QUICKVIEW_FOCUS_ENTRY = PASS
F5_QUICKVIEW_ESCAPE = PASS
F5_QUICKVIEW_FOCUS_RESTORE = PASS
F8_PLURALIZATION = PASS

PHASE1_FRONTEND_GAPS_TARGETED = 4
PHASE1_FRONTEND_GAPS_CLOSED = 4
PHASE1_FRONTEND_GAPS_BLOCKED = 0

FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
FILES_CHANGED = 5
CONCURRENT_EXTERNAL_CHANGES_OBSERVED = 6

VIEWPORTS_VALIDATED = 5/5 (390x844, 430x932, 768x1024, 1280x800, 1440x900)
OVERFLOW_X = 0
INERT_BACKGROUND = YES
FOCUS_RESTORE = YES

TYPECHECK = PASS
TESTS = FAIL_WITH_PREEXISTING (944 passed / 4 failed: 3 preexisting established + 1 flaky 3/3 in isolation)
BUILD = PASS

SQL_EXECUTED = NO
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PHASE1_TARGETED_FRONTEND_REMEDIATION_READY
STOP.
```
