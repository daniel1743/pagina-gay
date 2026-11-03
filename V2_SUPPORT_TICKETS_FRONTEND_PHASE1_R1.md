# V2_SUPPORT_TICKETS_FRONTEND_PHASE1_R1

**Modo:** `FRONTEND_IMPLEMENTATION / BACKEND_HONEST / SAFE_SUBSET_ONLY`
**Workspace:** `v2-integration/approved` (frontend V2 canónico, contrato `2.0.0-design.2`)
**Precedentes:** `V2_SUPPORT_TICKETS_UX_SPEC_READY`, `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_READY`, `V2_SUPPORT_TICKETS_IMPLEMENTATION_REQUIREMENTS_READY`, `V2_SUPPORT_STAFF_OPERATIONS_SPEC_READY`, `STAFF_AUTHORITY_DECISIONS_CLOSED`
**Fecha:** 2026-10-28
**Alcance:** superficie P0 de soporte para el usuario — `/soporte`, `/soporte/nuevo`, `/soporte/$ticketId`.

> Sin backend. Sin SQL. Sin Supabase. Sin Production. Sin cambios semánticos a contratos existentes. Sin operaciones inventadas. Sin consola de staff.

---

## 1. Veredicto

**`V2_SUPPORT_TICKETS_FRONTEND_PHASE1_READY`**

Las tres rutas existen en el router real, con los estados del brief, accesibles por teclado y sin desbordamiento en 390 y 1280, claro y oscuro. **No se encontró ni una sola operación real de soporte**: no hay grupo `support` en `capabilities.json`, ni una operación `support.*` en `src/contracts/`. Por eso el soporte vive en `src/proposals/support.ts` (seis puertos tipados) y la composición de producción responde `BACKEND_NOT_READY` en los seis. La consecuencia visible y honesta: con el backend vacío, `/soporte` muestra el panel «Muy pronto disponible» **sin botón de creación**, `/soporte/nuevo` no muestra formulario, y `/soporte/$ticketId` no muestra hilo. Los estados con datos que aparecen en la evidencia existen **sólo en el harness de revisión**, y el harness tampoco finge éxito: las tres mutaciones fallan y la captura muestra la pantalla real de fallo.

Typecheck, 470 tests (46 archivos), lint real sobre los archivos tocados y build pasan.

---

## 2. Rutas añadidas

| Ruta | Archivo | `routeId` | Título (noindex) | Contenido |
| --- | --- | --- | --- | --- |
| `/soporte` | `src/routes/_app/soporte/index.tsx` | `/_app/soporte/` | Ayuda y soporte | Intro, acceso a crear, lista, enlaces de autoservicio |
| `/soporte/nuevo` | `src/routes/_app/soporte/nuevo.tsx` | `/_app/soporte/nuevo` | Nueva solicitud de soporte | Triage de 4 puertas + formulario |
| `/soporte/$ticketId` | `src/routes/_app/soporte/$ticketId.tsx` | `/_app/soporte/$ticketId` | Solicitud de soporte | Detalle con hilo, compositor y cierre |

Las tres cuelgan del layout sin path `_app` (cadena `[root, '/_app', id]`) y usan `privateHead` (noindex), como el resto de rutas de negocio.

**Árbol de rutas: 31** (antes 28). `src/test/route-coverage.test.tsx` se actualizó a 31 y añade `params` para `/soporte/ticket-1`; el resto del test sigue exigiendo que ninguna ruta del árbol quede sin cubrir.

`/soporte/nuevo` declara `validateSearch` que **sólo** acepta `relacion?: string`; el resto de search params se descarta antes de llegar al componente.

---

## 3. Requisitos del brief

| Requisito | Estado | Dónde |
| --- | --- | --- |
| **§1** Intro breve + acceso «Nueva solicitud» | ✅ | `SupportHome` |
| **§1** Lista **sólo** con operación real; si no, estado pendiente honesto | ✅ | La lista vive **dentro** del `ResourceView` de `getRules`; con puertos de producción nunca se dibuja |
| **§1** loading / vacío / error | ✅ | `ResourceView` + `StatePanel kind="empty"` + reintento sólo si `retryable` |
| **§1** Sin mocks permanentes | ✅ | Producción: cero fixtures. Los datos visuales viven en `src/review/shims/support.ts`, cargado sólo por el harness |
| **§2** Categorías `cuenta` / `app` / `otro` | ✅ | Vienen de `rules.categories` (`SupportRules`), no hardcodeadas en el componente |
| **§2** Subtemas del contrato de producto | ✅ | `privacidad`, `moderacion`, `mi_contenido`, `otro_mas` desde `rules.topics`; `pagos` **fuera** (no hay checkout) |
| **§2** Acoso/seguridad → REPORT, no ticket | ✅ | Puerta A: panel «Esto se denuncia, no se abre una solicitud» + enlaces a Personas, conversación, OPIN y Esencia. Nunca abre formulario |
| **§2** Descripción = primer `SUPPORT_MESSAGE` | ✅ | `createTicket({ description })`; el hilo la renderiza como mensaje de usuario |
| **§2** Sin adjuntos en P0 | ✅ | `rules.allowAttachments === false` y no existe control alguno |
| **§2** Sin SLA ni horarios | ✅ | Copy fijo: «No podemos prometer un tiempo de respuesta.» (test lo prohíbe con regex) |
| **§2** Sin tickets falsos | ✅ | El recibo sólo se muestra con `r.ok` real |
| **§2** Envío deshabilitado / BACKEND_NOT_READY honesto | ✅ | Habilitado con el formulario válido; el puerto real responde `Función pendiente de habilitación. Tu texto se conserva.` |
| **§3** Cinco estados (`recibido`, `en_revision`, `esperando_usuario`, `resuelto`, `cerrado`) | ✅ | `SUPPORT_STATUS` con etiqueta y tono; probados uno por uno |
| **§3** Asunto y categoría visibles | ✅ | Cabecera del detalle |
| **§3** Historial **sólo** con datos reales | ✅ | `ticket.messages`; sin mensajes no hay hilo |
| **§3** Compositor sólo si la capacidad lo permite | ✅ | Sólo si `ticket.canReply` |
| **§3** loading / error / not-found | ✅ | Esqueleto con `role="status"`; `failureView` con reintento si aplica; `NOT_FOUND` |
| **§3** Ajena o inexistente ⇒ mismo NOT_FOUND | ✅ | Mismo título y descripción para ambos: no revela existencia |
| **§3** Sin asignación, notas internas, identidades, SLA, reapertura ni cancelación | ✅ | Ninguna de esas superficies existe; el cierre pide confirmación y no hay «reabrir» |
| **§4** Separación REPORT ≠ SUPPORT | ✅ | Puerta A + copy de la intro |
| **§4** Sin exposición de notas internas | ✅ | El VM no tiene campo para ellas y el hilo sólo pinta `body` |
| **§4** Sin rol público de staff | ✅ | Etiqueta `authorLabel` del servidor o «Equipo de soporte» |
| **§4** Sin promesas de retención / push inventado | ✅ | Ausentes por diseño |
| **§5** Verificar capacidades antes de implementar | ✅ | §4 de este informe |
| **§5** Sin stub que simule éxito | ✅ | Las tres mutaciones fallan en producción **y** en el harness |
| **§6** 390 / 1280, claro / oscuro, teclado, labels, foco, errores, sin overflow | ✅ | §8 |
| **§7** typecheck, vitest, eslint, build, evidencia | ✅ | §7 y §8 |

---

## 4. Backend: lo que existe y lo que no

**Encontrado:** nada. No hay grupo `support` en `src/contracts/capabilities.json` (los grupos son `additional, ahora, album, auth, excluded, notifications, onboarding, opinLive, opinReplies, people, photo, preferences, presence, privateChat, profiles, push, requests, rooms, rules, safety, …`), no hay `"id": "support…"`, y `src/contracts/*` sólo menciona «support» como el código de error `UNSUPPORTED`.

Por eso no se usó `useOp`/`useCapability` (no hay operación que consultar) y se siguió el patrón ya aprobado de las propuestas: puertos tipados en `src/proposals/support.ts` con adaptadores de producción que siempre fallan. **No se modificó ni importó nada de `src/contracts/`.**

### Matriz exigida por §5

| `UI_SURFACE` | `REQUIRED_OPERATION` | `CURRENT_STATE` | `FRONTEND_BEHAVIOR` |
| --- | --- | --- | --- |
| Triage de `/soporte/nuevo` | — (estático) | ACTIVO | Cuatro puertas; la A explica dónde denunciar y no crea ticket |
| Reglas del formulario (categorías, temas, urgencias, longitudes) | `support.getRules` | NOT_IMPLEMENTED | `ResourceView` ⇒ panel `pending` «Muy pronto disponible». Sin reglas no hay formulario ni CTA de creación |
| «Mis solicitudes» | `support.listOwnTickets({cursor,limit})` | NOT_IMPLEMENTED | No se dibuja la lista; tampoco el estado vacío (no se puede afirmar «no tienes solicitudes» sin haber preguntado con éxito) |
| «Ver más» (paginación) | `support.listOwnTickets({cursor})` | NOT_IMPLEMENTED | Sólo aparece con `nextCursor` real; el fallo es un `role="alert"`, nunca filas sintéticas |
| Enviar solicitud | `support.createTicket` | NOT_IMPLEMENTED | Llamada real ⇒ `BACKEND_NOT_READY`; `FormAlert` de error y **borrador intacto**. Sin recibo falso |
| Detalle `/soporte/$ticketId` | `support.getTicket({ticketId})` | NOT_IMPLEMENTED | Panel `pending`; `NOT_FOUND` ⇒ «Esta solicitud no está disponible» |
| Responder en el hilo | `support.addMessage` | NOT_IMPLEMENTED | Compositor sólo si `canReply`; fallo ⇒ error visible y texto conservado |
| Cerrar solicitud | `support.closeTicket` | NOT_IMPLEMENTED | `ConfirmDialog`; el fallo se muestra en el diálogo y además como alerta en el hilo |
| Adjuntos | — (P0) | NO EXISTE | No hay control; `allowAttachments: false` |
| SLA / tiempo de respuesta | — | NO EXISTE | Copy explícito de que no se promete |
| Reapertura / cancelación | — | NO EXISTE | `reopenAllowed: false`; sin botón |
| Identidad del equipo | `SupportMessageVM.authorLabel` | Según servidor | Alias del servidor o «Equipo de soporte»; nunca un correo (test lo prohíbe) |
| Derivación desde una denuncia | — (query) | ACTIVO | `?relacion=denuncia:<id-opaco>` preselecciona «Otra consulta» + Moderación y muestra `Denuncia: #<id>` con «Quitar» |
| Consola de staff | — | FUERA DE ALCANCE | No se creó nada |

---

## 5. Decisiones de diseño (y los dos conflictos resueltos)

1. **Categorías y longitudes desde `getRules`, no desde el componente.** La UX spec pide «cero categorías hardcodeadas»; el brief pide exactamente `cuenta/app/otro` con subtemas. Se conciliaron así: el vocabulario cerrado vive en `SupportRules` (tipos del proposal) y el componente sólo pinta lo que el servidor manda. Sin reglas no hay formulario. `SUPPORT_CATEGORY_LABEL` / `SUPPORT_TOPIC_LABEL` son sólo etiquetas de presentación.
2. **`pagos` no se ofrece.** Es una de las cinco categorías cerradas del producto, pero el owner excluyó pagos (no hay checkout). Se resolvió no inventar un campo `disabledTopics` en las reglas: el servidor simplemente no lo devuelve. La fixture del harness refleja esa decisión.
3. **Enviar se habilita con el formulario válido y falla de forma honesta**, en lugar de un botón permanentemente «pendiente». La spec de implementación sugería `OperationalButton` deshabilitado; se siguió el precedente ya aprobado de las propuestas (Esencias): la mutación llama al puerto, producción responde `BACKEND_NOT_READY`, el error se lee y el texto se conserva. El harness hace lo mismo, así que **ninguna captura muestra una confirmación inventada**. Regla de fondo intacta: la UI no simula éxito.
4. **REPORT ≠ SUPPORT de forma estructural.** La puerta A no es un formulario con otro texto: es un panel informativo con enlaces a las superficies donde se denuncia de verdad, y no existe ruta de código desde ella a `createTicket`.
5. **`?relacion=` transporta sólo un identificador opaco.** `parseSupportRelation` acepta `denuncia:<id>` con `/^[A-Za-z0-9_-]{1,64}$/` y descarta cualquier otra forma (espacios, dos puntos extra, otro prefijo, id largo). Nunca viaja el texto de la denuncia.
6. **Una solicitud ajena y una inexistente son indistinguibles.** Mismo `StatePanel kind="notfound"`, mismo texto; el backend es el único que sabe si existe.
7. **Sin entrada en la navegación global (decisión abierta, §11).** No se tocó `AppShell`/menú de cuenta: cambiar la navegación afecta a las 28 rutas existentes y a la evidencia de fases ya aprobadas, y el brief no lo pidió.

---

## 6. Archivos

### Creados

| Archivo | Rol |
| --- | --- |
| `src/proposals/support.ts` | Tipos, reglas, copy, validación pura, `parseSupportRelation`, seis puertos y `createUnavailableSupportPorts()` |
| `src/components/v2/Support.tsx` | `SupportStatusBadge`, `SupportTicketRow`, `SupportTicketList` (cursor explícito), `SupportHelpLinks`, `SupportHome` |
| `src/components/v2/SupportNew.tsx` | Triage de 4 puertas, panel de denuncia, formulario, recibo |
| `src/components/v2/SupportThread.tsx` | Detalle: cabecera, hilo, compositor, cierre con confirmación |
| `src/components/v2/support-time.ts` | `relativeActivity` / `messageTime` (inyectables, sin actividad inventada) |
| `src/components/v2/support-styles.ts` | Constantes de enlace con tokens aprobados |
| `src/routes/_app/soporte/index.tsx` | Ruta `/soporte` |
| `src/routes/_app/soporte/nuevo.tsx` | Ruta `/soporte/nuevo` + `validateSearch` |
| `src/routes/_app/soporte/$ticketId.tsx` | Ruta `/soporte/$ticketId` |
| `src/review/shims/support.ts` | Fixtures visuales del harness; las tres mutaciones **fallan** |
| `src/test/support-tickets.test.tsx` | 27 casos (§7) |
| `evidence/support-phase1/capture.mjs` | Captura CDP + métricas + teclado + claro/oscuro |
| `evidence/support-phase1/*.png` | 23 capturas (§8) |

### Modificados

| Archivo | Cambio |
| --- | --- |
| `src/test/route-coverage.test.tsx` | 28 → 31 rutas, tres filas nuevas, `params` del dinámico |
| `src/review/importmap.ts` | Remapeo de `/src/proposals/support.ts` al shim |
| `src/review/screens.ts` | Sección «Soporte» con 8 pantallas |
| `src/review/ReviewApp.tsx` | El router en memoria ahora reenvía `relacion` (además de `motivo`) para poder mostrar el estado real de derivación |
| `src/routeTree.gen.ts` | Regenerado por el plugin de TanStack (generado, no editado a mano) |

### Sin tocar

`src/contracts/**` (incluido `capabilities.json`), `src/v2/**`, `src/styles.css`, `package.json`, `.sql`, cualquier cosa de Production.

---

## 7. Validación ejecutada

> `bun` no está en el PATH de esta máquina: se ejecutaron los binarios de `node_modules` con Node. `package.json` no se modificó.

| Gate | Comando | Resultado |
| --- | --- | --- |
| Typecheck | `node node_modules/@typescript/native-preview/bin/tsgo --noEmit` | **exit 0** |
| Tests | `node node_modules/vitest/vitest.mjs run` | **46 archivos, 470 tests, 0 fallos** (antes 45/443: +1 archivo, +27 tests) |
| Lint real | `eslint --rule '{"prettier/prettier":"off"}'` sobre los 16 archivos tocados | **0 errores, 0 warnings** |
| Build | `node scripts/prepare-public-sitemap.mjs && vite build` | **exit 0**; el soporte queda en los chunks `Support-*.js`, `_ticketId-*.js` y en el SSR |
| Evidencia | `node evidence/support-phase1/capture.mjs http://localhost:4174` | 23 capturas + métricas (§8) |

### Qué cubren los 27 tests

- Los cinco estados con etiqueta y tono propios; los dos copies fijos (urgencia y seguridad) **literales**, y un test que prohíbe SLA/horarios en el copy.
- Triage: cuatro puertas y sus categorías; la puerta A **no** abre formulario.
- Validación desde reglas: asunto, descripción, subtema obligatorio en `otro`, subtema prohibido en las demás, subtema fuera de las reglas.
- `parseSupportRelation`: válido, id largo, espacio, dos puntos extra, otro prefijo, ausente.
- `/soporte`: lista con estado en texto, vacío con CTA, y sin backend ⇒ panel pendiente **sin** «Nueva solicitud».
- `/soporte/nuevo`: puerta A sin formulario; puerta B con envío deshabilitado → habilitado → **fallo real conservando el texto**; `otro` exigiendo tema; derivación con referencia precargada; sin reglas ⇒ sin formulario.
- Detalle: los cinco estados; aviso del equipo anunciado; cerrada sin compositor ni cierre y con «Abrir una nueva solicitud»; alias del equipo y **cero correos** en el DOM; NOT_FOUND idéntico para ajena/inexistente; sin backend ⇒ pendiente; respuesta fallida conservando el texto.
- Producción: las **seis** operaciones responden `BACKEND_NOT_READY`.

---

## 8. Evidencia (router real, harness `/__review`, CDP)

Servidor `vite --port 4174`, detenido al terminar. Valores medidos, transcritos literalmente.

```
390 · /soporte
  {"h1":"Ayuda y soporte","h2":["Mis solicitudes","Antes de escribir"],
   "estados":["Recibido","Esperando tu respuesta"],"docWidth":390,"viewport":390}
390 · sin solicitudes
  {"empty":true,"estados":[],"docWidth":390,"viewport":390}
390 · servicio no habilitado
  {"notReady":true,"list":false,"docWidth":390,"viewport":390}
390 · triage
  {"doors":["Alguien me acosa o hay contenido que revisar…","B No puedo entrar o mi cuenta puede estar en riesgo…",
            "C Algo de la app no funciona…","D Otra consulta…"],"docWidth":390,"viewport":390}
390 · puerta A (denuncia)
  {"reportOnly":true,"submit":null,"subject":null,"docWidth":390,"viewport":390}
390 · formulario vacío
  {"submit":{"disabled":true,"hint":"Termina los campos para poder enviar."},
   "radios":["normal","seguridad","cuenta_comprometida"],"safety":true,"urgencyCopy":true,
   "docWidth":390,"viewport":390}
390 · formulario válido
  {"submit":{"disabled":false,"hint":"Sólo tú y el equipo de soporte podrán ver esta solicitud."},
   "description":"Desde ayer el acceso me devuelve a la pantalla de entrada.","liveRegions":["58/1200"]}
390 · fallo del puerto
  {"alerts":["No se pudo enviar — Función pendiente de habilitación. Tu texto se conserva."],
   "subject":"No puedo entrar a mi cuenta","description":"Desde ayer el acceso me devuelve a la pantalla de entrada.",
   "docWidth":390,"viewport":390}
390 · otro sin tema
  {"hasSelect":true,"options":["","privacidad","moderacion","mi_contenido","otro_mas"],"submit":true}
390 · derivación
  {"category":"Otra consulta","topic":"moderacion","reference":true,"triage":false,
   "docWidth":390,"viewport":390}
390 · detalle recibido / en revisión / esperando / resuelto / cerrado
  {"estados":["Recibido"],"composer":true,"closeButton":true}
  {"estados":["En revisión"],"composer":true,"closeButton":true}
  {"estados":["Esperando tu respuesta"],"composer":true,
   "system":["El equipo necesita más información."],
   "liveRegions":["Tienes un mensaje nuevo del equipo de soporte.","0/1200",""]}
  {"estados":["Resuelto"],"composer":false,"closeButton":false,"system":["La solicitud se marcó como resuelta."]}
  {"estados":["Cerrado"],"composer":false,"closeButton":false,"closed":true,"system":["La solicitud está cerrada."]}
390 · not found
  {"notfound":true,"h1":null,"composer":false,"docWidth":390,"viewport":390}
390 · orden de foco (Tab)
  ["Saltar al contenido","Chactivo, ir a Ahora","Cambiar a tema oscuro","Notificaciones","Menú de cuenta",
   "Cambiar","«Asunto» (input)","«Cuéntanos qué pasa» (textarea)","«Puedo esperar» (input)","Activar notificaciones"]
390 · foco desde la urgencia (formulario válido)
  ["Enviar","Activar notificaciones","Ahora no"]
390 · envío descrito
  {"disabled":false,"describedBy":"support-submit-hint","hint":"Sólo tú y el equipo de soporte podrán ver esta solicitud."}
390 · oscuro
  {"themeClass":"dark","bodyBg":"rgb(8, 11, 20)","bodyFg":"rgb(236, 239, 246)","cardBg":"rgb(16, 20, 33)",
   "docWidth":390,"viewport":390}
390 · oscuro detalle
  {"themeClass":"dark","bodyBg":"rgb(8, 11, 20)","cardBg":"rgb(28, 34, 52)","docWidth":390,"viewport":390}
1280 · /soporte / triage / detalle / esperando
  {"h2":["Mis solicitudes","Antes de escribir"],"estados":["Recibido","Esperando tu respuesta"],
   "docWidth":1280,"viewport":1280}
  {"triage":true,"docWidth":1280,"viewport":1280}
  {"estados":["Recibido"],"composer":true,"docWidth":1280,"viewport":1280}
  {"estados":["Esperando tu respuesta"],"system":["El equipo necesita más información."],"docWidth":1280,"viewport":1280}
1280 · oscuro formulario
  {"themeClass":"dark","bodyBg":"rgb(8, 11, 20)","docWidth":1280,"viewport":1280}
```

`docWidth === viewport` en **todas** las mediciones: no hay desbordamiento horizontal en ninguno de los tres tamaños de contenido probados.

| Captura | Viewport | Qué prueba |
| --- | --- | --- |
| `soporte-390.png` | 390×844 | Lista con estado en texto, referencia, «Mensaje nuevo», última actividad, enlaces de autoservicio |
| `soporte-390-vacio.png` | 390×844 | Vacío honesto con CTA |
| `soporte-390-pendiente.png` | 390×844 | Backend ausente: panel pendiente, sin lista y **sin** CTA de creación |
| `soporte-390-nuevo.png` | 390×844 | Triage de cuatro puertas |
| `soporte-390-denuncia.png` | 390×844 | Puerta A: se denuncia, no se abre solicitud |
| `soporte-390-form.png` | 390×844 | Formulario vacío: envío deshabilitado y aviso de seguridad |
| `soporte-390-form-lleno.png` | 390×844 | Envío habilitado con los campos completos |
| `soporte-390-form-error.png` | 390×844 | Fallo real del puerto, borrador conservado |
| `soporte-390-otro.png` | 390×844 | «Otra consulta» con subtema obligatorio (sin `pagos`) |
| `soporte-390-relacion.png` | 390×844 | Derivación: tema Moderación + `Denuncia: #rep-1` + Quitar |
| `soporte-390-detalle-recibido.png` | 390×844 | Hilo con usuario y equipo, compositor y cierre |
| `soporte-390-detalle-en_revision.png` | 390×844 | Estado «En revisión» |
| `soporte-390-detalle-esperando_usuario.png` | 390×844 | Aviso del sistema centrado + región `aria-live` |
| `soporte-390-detalle-resuelto.png` | 390×844 | Resuelto sin compositor ni cierre |
| `soporte-390-detalle-cerrado.png` | 390×844 | Cerrada: panel bloqueado + «Abrir una nueva solicitud» |
| `soporte-390-notfound.png` | 390×844 | Ajena/inexistente indistinguibles |
| `soporte-390-dark.png` | 390×844 | Claro/oscuro con tokens existentes |
| `soporte-390-dark-detalle.png` | 390×844 | Detalle en oscuro |
| `soporte-1280-soporte.png` | 1280×900 | Escritorio: columna legible, sin overflow |
| `soporte-1280-nuevo.png` | 1280×900 | Triage a dos columnas (`sm:grid-cols-2`) |
| `soporte-1280-detalle.png` | 1280×900 | Detalle en escritorio |
| `soporte-1280-esperando.png` | 1280×900 | Esperando respuesta en escritorio |
| `soporte-1280-dark.png` | 1280×900 | Formulario en oscuro |

Reproducible con `node evidence/support-phase1/capture.mjs http://localhost:4174` (dev server + Chrome; la captura espera la pantalla real, no un tiempo fijo, para no fotografiar el lienzo vacío).

---

## 9. Límites de este paquete (sin inventar PASS)

1. **No hay E2E de soporte y no puede haberlo.** No existe backend, ni SQL, ni operación: ningún test llama a un servidor. Lo que se certifica es la presentación, la validación y el comportamiento de fallo.
2. **Los datos que se ven en la evidencia son fixtures del harness** (`src/review/shims/support.ts`), cargadas sólo por `/__review` mediante el import map. En producción la misma superficie muestra los paneles pendientes. El harness **no** finge éxito: `createTicket`, `addMessage` y `closeTicket` fallan con `BACKEND_NOT_READY`.
3. **El estado «pendiente» y el «no habilitado» comparten el mismo panel.** No se distingue «no implementado» de «apagado»; el contrato no expresa esa diferencia y no se inventó un código nuevo.
4. **La categoría «cuenta comprometida» es una urgencia, no un canal.** Marcarla no escala a nada: no hay promesa de prioridad ni de tiempo, y el copy lo dice.
5. **`canReply`/`canClose` son campos del servidor.** En la fixture se apagan en `resuelto` y `cerrado` porque no existe reapertura; el frontend no los deriva de otro dato.
6. **El wrapper del harness reenvía search params de forma explícita.** `ReviewFrame` sólo pasa `motivo` y `relacion` al router en memoria; cualquier otro param que una ruta real necesite leer con `validateSearch` habría que añadirlo ahí. Los shims, en cambio, leen la URL del iframe directamente.
7. **Reduced motion no se probó en esta fase** (no hay animación propia de soporte); el `MotionConfig` global sigue aplicando.
8. **La evidencia usa el prompt de notificaciones en `granted`** para que no tape la superficie; es una decisión de captura, no un cambio de producto.

---

## 10. Lo que NO se implementó

Adjuntos, SLA, horario de atención, promesa de tiempo de respuesta, asignación de agente, notas internas, identidades del staff, rol público de soporte, reapertura, cancelación, borrado de la solicitud, notificaciones push propias de soporte, plantillas de respuesta, consola de staff, integración con denuncias (más allá de la referencia opaca) y cualquier operación nueva en el contrato. Nada de eso se simuló.

---

## 11. Decisiones que esperan al owner

1. **Punto de entrada.** `/soporte` existe y funciona, pero **no está en la navegación global** (no se tocó el shell). Opciones: una fila «Ayuda y soporte» en el menú de cuenta (cambio de una línea, afecta la evidencia de todas las fases) o dejarlo para cuando exista backend y se decida el lugar definitivo.
2. **`pagos` como categoría.** Hoy no se ofrece porque no hay checkout. Si se habilita, es una fila en `rules.topics` — sin cambio de frontend.
3. **Botón deshabilitado vs. fallo honesto.** Se eligió fallo honesto (precedente Esencias). Si el owner prefiere «pendiente» deshabilitado en producción, es un `if` en `SupportTicketForm`.
4. **Notificación al crear una solicitud.** El producto exige «una acción = una notificación», pero no hay productor de eventos: queda para el paquete de backend.
5. **Retención y privacidad de los adjuntos** no se declaran porque no existen adjuntos en P0.

---

## 12. Siguiente paso sugerido (no ejecutado)

Revisión visual del owner sobre `evidence/support-phase1/`. La FASE 2 sólo tiene sentido con un paquete de backend que defina las seis operaciones (reglas, lista, detalle, alta, respuesta, cierre) y su política de permisos; el frontend seguro ya está agotado sin él.

**`V2_SUPPORT_TICKETS_FRONTEND_PHASE1_READY`**
