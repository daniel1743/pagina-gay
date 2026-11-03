# V2_NOTIFICATIONS_FRONTEND_MODEL_RECONCILIATION_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 / UX / ACCESSIBILITY / NOTIFICATIONS
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1` · contrato `2.0.0-design.2`
**Modo:** FRONTEND ONLY. Cero SQL, cero mutación de backend, cero Production, cero deploy.
**Frontend canónico:** `v2-integration/approved`

---

## 0. Bloque de reporte

| Campo | Valor |
|---|---|
| `NOTIFICATION_CATEGORY_MODEL` | **CANONICAL** — 8 categorías literales del maestro, en su orden, en una fuente única de frontend |
| `CATEGORY_COUNT` | **8** |
| `NON_CANONICAL_EVENT_IDS` | **0** en el modelo · **2 eliminados** de la UI (`private_request`, `request_accepted`) |
| `PREFERENCES_BY_CATEGORY` | **YES** — modelo 8 × 2 canales; la UI lista categorías y **no** ofrece interruptores |
| `FAKE_PREFERENCE_PERSISTENCE` | **NO** — cero `localStorage`, cero `sessionStorage`, cero toggles |
| `NULL_CATEGORY_HANDLING` | **NEUTRAL_GROUP** — grupo «Otros», nunca categoría adivinada |
| `UNKNOWN_INTENT_FALLBACK` | **NONE** — texto sin enlace; no `/`, no `/notificaciones`, no modal |
| `BACKEND_AVAILABILITY_OVERSTATED` | **NO** — la ausencia de interruptores se deriva del manifiesto, no de una promesa |
| `BUILD` | **PASS** |
| `FULL_SUITE` | **688/688 · 57 archivos · 0 FAIL** · `tsgo --noEmit` limpio |

**Veredicto: `V2_NOTIFICATIONS_FRONTEND_MODEL_READY`**

---

## A. Auditoría: qué había y cómo se clasifica

| Objeto | Estado anterior | Clasificación | Estado ahora |
|---|---|---|---|
| `NOTIFICATION_CATEGORIES` (`NotificationOptIn.tsx:177-191`) | 13 etiquetas **por evento**, con 2 ids inexistentes (`private_request`, `request_accepted`); sin `private_request_rejected`, `album_access_changed`, los 3 de soporte, `report_status_changed` ni los 2 de moderación | **MISNAMED + NON_CANONICAL** | **ELIMINADO**. Sustituido por 8 categorías canónicas en `taxonomy.ts` |
| Panel «Categorías» (`NotificationSettings`) | Lista estática de esas 13 etiquetas bajo el nombre de categorías | **MISNAMED** | 8 categorías canónicas, cero controles, estado no operativo derivado de la capacidad |
| Centro de notificaciones (`notificaciones.tsx`) | Stub: pinta toda fila, ignora `category`, ignora `intent`, sin descarte de eventos desconocidos | **STALE** | Agrupa por categoría, descarta eventos no canónicos antes de pintar y contar, filas sin destino |
| Contador de la campana (`UnreadCount`) | Contaba toda fila entregada | **STALE** | Aplica la misma regla de descarte antes de contar |
| `design2-contract.test.ts:110-119` | Fija 15 eventos / 7 categorías | **CORRECT hoy / se actualizará con el delta** | **No se tocó** (`N-FE-02`) |
| `notificationPreferences.read/update` | `NOT_IMPLEMENTED_YET`, `available:false` | **BACKEND_BLOCKED** | La UI lo declara y no pinta interruptores |
| `notificationPreferences.read` en componentes | Sólo en `models.ts`/`ports.ts` | **BACKEND_BLOCKED** | El panel consulta la capacidad y deriva su copy |

**Ninguna superficie de preferencias existía.** Lo que había era una lista de etiquetas: no era un control muerto, enseñaba el modelo equivocado. Eso es exactamente lo que se corrigió.

---

## B. Las 8 categorías, literales

`src/components/v2/notifications/taxonomy.ts` es la **fuente única**:

| Código | Etiqueta de pantalla |
|---|---|
| `messages` | Mensajes privados |
| `private_requests` | Solicitudes de chat |
| `opin` | OPIN |
| `essences` | Esencias |
| `photo_reveal` | Foto y revelados |
| `album` | Álbumes |
| `support` | Soporte |
| `system` | Avisos del sistema |

- **No hay novena categoría.** `report` y `moderation` **no** son categorías: los dos eventos de moderación van a `system` (§C.3 del maestro). Un test falla si aparecen.
- `others` («Otros») es un **grupo de render**, no una categoría: no está en `NOTIFICATION_CATEGORIES`, no tiene preferencia y no puede recibir un interruptor.
- **Desvío declarado:** el maestro fija los **códigos** y la matriz R2 fija el **copy por evento**, pero **ningún documento fija etiquetas visibles de categoría**. Estas 8 etiquetas son la elección de frontend, continuando las 3 que ya existían (`messages`, `private_requests`, `system`). Si producto quiere otras, es un cambio de una línea por fila.

---

## C. Los 21 eventos siguen siendo eventos

`NOTIFICATION_EVENTS` declara los 21 con su categoría y su intent, en el orden del maestro §A.1:

- **0 eventos inventados.** Los 2 ids falsos (`private_request`, `request_accepted`) desaparecieron junto con la lista que los contenía.
- **`EXCLUDED_NOTIFICATION_NAMES`** deja escrito lo que no se reintroduce: los 6 de soporte no adoptados, `private_contact_request`, `private_contact_accepted`, `report_update` y los 2 mal nombrados.
- **Ningún evento es una preferencia.** La UI no mapea eventos a interruptores: no existen.
- La relación `evento → categoría` se usa sólo como documentación del modelo, **no** para adivinar la categoría de una fila: si el servidor manda `category: null`, la fila va a «Otros» aunque el evento tenga categoría canónica.

---

## D. Preferencias: por categoría, y hoy no operativas

Modelo (`taxonomy.ts`): `NotificationPreferencesModel` = 8 categorías × `{ inApp, push }`; `preferencePatch(category, channel, value)` produce un parche de **una** categoría y **un** canal. `globalInApp` no se expone (no es mutable en el contrato); `globalPush` tampoco tiene pantalla.

Lo que la UI hace hoy:

| Comprobación | Resultado |
|---|---|
| Interruptores | **0** — ni `checkbox`, ni `[role=switch]`, ni `aria-disabled` |
| Persistencia | **0** claves de `localStorage`/`sessionStorage` (el único uso de `sessionStorage` en el módulo es el aviso de bienvenida, que no es una preferencia) |
| Honestidad | El panel consulta `useCapability('notificationPreferences.read')`; con el manifiesto en `available:false` dice: «Hoy no hay ningún interruptor disponible: el servicio de preferencias por categoría todavía no está certificado.» |
| Modelo explicado | «Se ajustan por categoría —ocho— y nunca por aviso: no hay veintiún interruptores.» |

**No se construyó la pantalla operativa.** El handoff (§11) la declara fuera de este gate y `N-3` (qué categorías merecen interruptor) sigue abierta. Construirla ahora habría sido cablear un control contra un backend que nada puede confirmar.

---

## E. `category: null` no inventa categoría

`groupNotifications()` manda cualquier fila con `category` ausente o no canónica al grupo **«Otros»**, que se pinta al final y sólo existe si hay filas. Nunca se rellena con la categoría del evento ni se crea una novena categoría. Medido en test y en el render.

---

## F. `intent` sin superficie: texto, nunca enlace

`INTENT_TARGETS` declara los 10 intents con su superficie y su estado. **Ninguno está `OPEN` hoy**:

| Intent | Superficie declarada | Estado |
|---|---|---|
| `conversation` | `/chat/privados/$conversationId` | `BACKEND_BLOCKED` |
| `request` | `/chat/solicitudes` | `BACKEND_BLOCKED` |
| `support` | `/soporte/$ticketId` (sirve `SupportUnavailable`) | `BACKEND_BLOCKED` |
| `opin` | `/opin/$postId` | `SURFACE_HIDDEN` (feature oculto) |
| `essence` | `/esencias/$essenceId` | `SURFACE_HIDDEN` |
| `reveal` | — | `NO_SURFACE` |
| `album` | — | `NO_SURFACE` |
| `report` | — | `NO_SURFACE` |
| `moderation` | — | `NO_SURFACE` |
| `none` | — | `NO_SURFACE` |

`destinationFor(intent)` devuelve `null` salvo que el estado sea `OPEN`. Las tres reglas, en orden: sin `intent` → texto; `kind` no canónico → texto; superficie no abierta → texto. **No hay destino por defecto**: ni `/`, ni `/notificaciones`, ni un modal.

**Por qué `support` no navega:** la ruta existe, pero el canal de tickets no (`capabilities.json` no declara `support.*`) y el handoff §3 dice explícitamente «Fila **no navegable** hasta que la pantalla esté montada». Mandar a `SupportUnavailable` desde un aviso sería un destino que promete algo que no hay.

---

## G. No se inventan superficies

- No hay pantalla de moderación ni de apelación, ni enlace a una.
- No hay pantalla de preferencias: sólo la lista informativa.
- El centro no crea rutas, no monta datos ficticios en producción y no usa `notification.link` (vector de phishing del legado): sólo `intent` cerrado.

---

## H. Copy: R2 manda

- El render **no reescribe** `title` ni `body`: pinta el texto del servidor. Un test recorre los 21 eventos con su título y cuerpo de R2 y comprueba que la fila contiene exactamente `title + body`.
- `body: ""` no reserva línea. El aviso de sanción (`Tu cuenta está suspendida`, cuerpo vacío por diseño) se pinta con **un solo párrafo** y no añade «más información», «soporte», «ayuda» ni `/faq`.
- Copy nuevo de este gate: dos frases del panel de ajustes, ninguna de ellas en R2. No se reescribió ninguna pieza aprobada.

---

## I. Accesibilidad y responsive (CDP, dev server real)

`evidence/notifications-model-r1/` — 3 superficies × 2 viewports (390×844 y 1280×800), 6 capturas + `surfaces.json`:

| Comprobación | Resultado |
|---|---|
| Jerarquía | `H1:Notificaciones` → `H2` por grupo (Solicitudes de chat · OPIN · Foto y revelados); en Ajustes, `H1:Ajustes` sin saltos |
| Categorías en Ajustes | **8**, con los ids canónicos exactos en `data-category` |
| Controles | **0** en las 6 mediciones |
| Semántica | `ul[aria-label="Categorías de notificación"]`; cada grupo es `section[aria-labelledby]` con su `h2` |
| No leída | `sr-only` «Sin leer.» — nunca sólo color |
| Filas navegables | **0** enlaces dentro de las filas (los únicos enlaces son la nav del shell) |
| Desbordamiento a 390 px | **0 px** en las 6 mediciones |
| Foco visible con teclado | PASS — enlaces por `outline`, botones por anillo (`ring`) del design system; medido con `box-shadow` |
| Overlay de Vite / errores de consola | ninguno |

**Observación honesta, fuera de alcance:** en `/ajustes/notificaciones` el orden de tabulación muestra **dos** botones «Activar notificaciones» — el del panel y el de la bienvenida global (`GlobalNotificationPrompt`, en `AppShell`). Es anterior a esta puerta y no lo introduce este cambio; se registra porque el tab order lo hace visible. Si se corrige, es ocultar el aviso global en la propia pantalla de ajustes.

---

## J. Tests, build y suite

`src/test/notifications-model-reconciliation.test.tsx` — **12 tests**: los 9 casos de UI exigidos (los otros dos —build y suite— se ejecutan aparte), más el descarte de eventos desconocidos como caso propio y la agrupación por categoría:

1. Exactamente 8 categorías canónicas, en el orden del maestro; ni `report` ni `moderation`.
2. Ningún id de evento inventado: 21 eventos, los 2 ids falsos y los 9 excluidos no son eventos.
3. Eventos y categorías son conjuntos distintos; cada evento tiene categoría canónica; las 8 se usan.
4. Ajustes muestra 8 categorías y **0** interruptores; sin `aria-disabled`; sin etiquetas de evento.
5. `category: null` → una sola sección «Otros», ninguna categoría canónica.
6. `intent` desconocido, `report`, `moderation`, `support`, `album` o ausente → `null` y **cero** enlaces.
7. Cero claves de preferencias en `localStorage`/`sessionStorage`; canales `inApp`/`push`, sin `globalInApp`.
8. `notificationPreferences.read/update` sin certificar en el manifiesto, el puerto falla cerrado y la UI no pinta controles.
9. Los 21 títulos/cuerpos de R2 se pintan sin añadir nada.
10. El aviso de sanción no rellena su cuerpo vacío (un párrafo, sin «más información»/`/faq`).
11. Un evento no canónico no produce fila ni suma al contador.
12. El centro agrupa por categoría (2 filas de `opin` en un solo grupo), no por evento.

**Suite completa: 57 archivos / 688 tests / 0 FAIL.** `tsgo --noEmit`: limpio. `node node_modules/vite/bin/vite.js build` (+ `prepare-public-sitemap`): **PASS**.

> Nota de proceso: `settings-legal-reconciliation.test.tsx` renderizaba `NotificationSettings` sin `AppProvider`. El panel ahora **deriva** su honestidad de la capacidad certificada, que vive en el scope; el test se actualizó para montar el provider. No se cambió ninguna aserción.

---

## K. Archivos tocados

| Archivo | Cambio |
|---|---|
| `src/components/v2/notifications/taxonomy.ts` | **nuevo** — 8 categorías, 21 eventos, 10 intents, tabla de superficies, modelo de preferencias por categoría |
| `src/components/v2/notifications/NotificationFeed.tsx` | **nuevo** — agrupación por categoría, descarte de eventos desconocidos, filas sin destino, cuerpo vacío sin línea |
| `src/components/v2/notifications/NotificationOptIn.tsx` | Lista de 13 eventos eliminada; panel con 8 categorías y estado derivado de la capacidad; el contador descarta eventos desconocidos |
| `src/routes/_app/notificaciones.tsx` | Usa `NotificationFeed`; una lista sólo de eventos desconocidos se lee como «Estás al día» |
| `src/test/notifications-model-reconciliation.test.tsx` | **nuevo** — 12 tests |
| `src/test/settings-legal-reconciliation.test.tsx` | Envuelve el panel en `AppProvider` (dependencia legítima nueva) |
| `evidence/notifications-model-r1/` | **nuevo** — script, `surfaces.json`, 6 capturas |

**No se tocó** `src/contracts/` (models, ports, capabilities), ni `src/test/design2-contract.test.ts`, ni ningún adapter de backend.

---

## L. Lo que no se hizo

- **No se cambió el contrato.** Sigue en `2.0.0-design.2` con 15 eventos / 7 categorías. El modelo de 21/8/10 vive en el frontend y se reconciliará con el delta (`N-FE-02`).
- **No se tocó `design2-contract.test.ts`.** Se actualiza en el mismo commit que el delta de tipos, no antes.
- **No se construyó la pantalla de preferencias operativa** ni se encendió ningún interruptor.
- **No se abrió ningún destino.** Ninguna fila del centro es un enlace hoy.
- **No hubo SQL, ni Production, ni deploy.**

### Decisiones que siguen esperando

| # | Decisión | Efecto en este código |
|---|---|---|
| 1 | Etiquetas visibles de las 8 categorías | Una línea por fila en `taxonomy.ts` |
| 2 | `OPEN_UX_RULE N-3` (qué categorías merecen interruptor) | Bloquea la pantalla operativa, no esta lista |
| 3 | `OD-S5` (`report_status_changed` en `system` o en categoría propia) | Una celda de categoría; hoy `system` |
| 4 | Delta de contrato 15→21 / 7→8 / 6→10 | Al llegar, se abre `destinationFor()` por superficie certificada y se actualiza el test de contrato en el mismo commit |

---

**STOP.** Sin SQL. Sin Production. Sin deploy.
