# V2 · REQUISITOS DE IMPLEMENTACIÓN DE SOPORTE (R1)

**Modo:** `PRODUCT_CONTRACT_REQUIREMENTS_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · contrato `2.0.0-design.2`
**Precedentes cerrados:** `V2_SUPPORT_TICKETS_UX_SPEC_READY` · `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_READY` · `V2_SUPPORT_NOTIFICATIONS_OWNER_DECISIONS_READY`
**Hermano:** `V2_SUPPORT_TICKETS_CAPABILITY_DEPENDENCY_MAP_R1.md`

> **Decisiones del owner fijadas y no reabiertas:** OD-S1 sin horario ni SLA · OD-S2 retención objetivo 12 meses, sin prometer purga · OD-S3 sin adjuntos · OD-S4 sin reapertura · OD-S5 denuncias en `system` · OD-S6 `report_status_changed` fuera de P0 · OD-S7 push fuera de P0 · OD-S8 sin recordatorio de inactividad.
>
> **No se implementa nada.** Sin frontend, sin backend, sin SQL, sin Supabase, sin deploy, sin modificar contratos. Esto traduce producto a requisitos para que Agent 1 y Agent 2 trabajen sin ambigüedad.

---

# 0 · Resumen

| | |
|---|---|
| Entidades de cliente | **2** (`SUPPORT_TICKET`, `SUPPORT_MESSAGE`) |
| Entidad descartada | **1** (`SUPPORT_STATUS_HISTORY`, §1.3) |
| Operaciones de cliente | **6** |
| Operaciones de administración | **3** (no van al cliente) |
| Superficies | **3** |
| Estados | **5** cerrados |
| Códigos de error usados | **11 de los 22 existentes** — ninguno nuevo |
| Criterios de aceptación | **28** |

**Principio rector:** el cliente **lee** lo que necesita para pintar y **escribe** sólo lo que el usuario declaró. Todo lo demás —autor, asignación, prioridad interna, notas, disposición— existe en el servidor y no cruza la frontera.

---

# 1 · Modelo funcional P0

## 1.1 `SUPPORT_TICKET`

| FIELD | TYPE_CONCEPTUAL | REQUIRED | CLIENT_READ | CLIENT_WRITE | SERVER_ONLY | NOTES |
|---|---|---|---|---|---|---|
| `id` | `ID` opaco | ✔ | ✔ | ✗ | ✗ | Nunca secuencial ni predecible |
| `reference` | `string(6)` | ✔ | ✔ | ✗ | ✔ generado | Corta y legible (`#A7K2`). Única por usuario, **no enumerable** |
| `subject` | `string(1..160)` | ✔ | ✔ | ✔ sólo en creación | ✗ | Inmutable después de crear |
| `status` | `enum` (5) | ✔ | ✔ | ✗ | ✗ | Sólo cambia por operación; nunca por PATCH libre |
| `category` | `enum` (3) | ✔ | ✔ | ✔ sólo en creación | ✗ | `cuenta` \| `app` \| `otro` |
| `topic` | `enum` (5) \| `null` | condicional | ✔ | ✔ sólo en creación | ✗ | Obligatorio si `category='otro'`; **prohibido** en otro caso |
| `urgency` | `enum` (3) | ✔ | ✔ | ✔ sólo en creación | ✗ | `normal` \| `seguridad` \| `cuenta_comprometida`. **No** es prioridad |
| `relatedReportRef` | `ID` \| `null` | ✗ | ✔ | ✔ sólo en creación | ✗ | Id opaco. **Nunca** copia texto, motivo ni pruebas de la denuncia |
| `createdAt` | `UTC` | ✔ | ✔ | ✗ | ✗ | |
| `updatedAt` | `UTC` | ✔ | ✔ | ✗ | ✗ | |
| `lastActivityAt` | `UTC` | ✔ | ✔ | ✗ | ✗ | Criterio de orden de la lista |
| `unreadForUser` | `boolean` | ✔ | ✔ | ✗ | ✗ | Derivado: hay mensaje posterior a la última visita del autor |
| `canReply` | `boolean` | ✔ | ✔ | ✗ | ✗ | Derivado del estado; la UI **no** lo recalcula |
| `canClose` | `boolean` | ✔ | ✔ | ✗ | ✗ | Derivado del estado |
| `authorUserId` | `ID` | ✔ | ✗ | ✗ | ✔ | **Inmutable.** El autor no se transfiere ni se cede |
| `assignedTo` | `ID` \| `null` | ✗ | ✗ | ✗ | ✔ | Asignación interna |
| `internalPriority` | `enum` | ✗ | ✗ | ✗ | ✔ | Distinta de `urgency`; nunca se expone |
| `disposition` | `enum` | ✗ | ✗ | ✗ | ✔ | Incluye `spam`. Nunca se expone: el autor ve `cerrado` |
| `internalNotes` | `text` | ✗ | ✗ | ✗ | ✔ | Nunca al cliente, en ninguna operación |
| `attachments` | — | — | — | — | — | **No existe en P0** (OD-S3) |

**Sin `description` como campo del ticket.** La descripción de la creación se materializa como **el primer `SUPPORT_MESSAGE`** con `authorKind='user'`. Una sola fuente de verdad; el hilo no duplica el texto. (El legado ya lo hacía así: `ticketService.js:145` inserta la descripción como primer mensaje.)

## 1.2 `SUPPORT_MESSAGE`

| FIELD | TYPE_CONCEPTUAL | REQUIRED | CLIENT_READ | CLIENT_WRITE | SERVER_ONLY | NOTES |
|---|---|---|---|---|---|---|
| `id` | `ID` opaco | ✔ | ✔ | ✗ | ✗ | |
| `ticketId` | `ID` | ✔ | ✔ | ✗ | ✗ | Implícito en el hilo; puede omitirse del VM |
| `authorKind` | `enum` | ✔ | ✔ | ✗ | ✗ | `user` \| `support` \| `system`. **El cliente no elige** |
| `authorLabel` | `string(1..40)` \| `null` | condicional | ✔ | ✗ | ✗ | Obligatorio si `support` (alias, p. ej. «Equipo de soporte»); `null` si `system`; el alias del autor si `user` |
| `body` | `string(1..2000)` | ✔ | ✔ | ✔ sólo en `addMessage` | ✗ | Texto plano. **No** se interpreta HTML ni markdown |
| `createdAt` | `UTC` | ✔ | ✔ | ✗ | ✗ | |
| `authorUserId` | `ID` \| `null` | ✔ | ✗ | ✗ | ✔ | `null` para `system` |
| `visibility` | `enum` | ✔ | ✗ | ✗ | ✔ | `external` \| `internal`. Se **filtra en servidor**; el campo no viaja al cliente |
| `attachments` | — | ✗ | — | — | — | **No existe en P0** |

**Los mensajes `system` son opcionales y los genera el servidor.** El cliente los pinta si llegan y **nunca** los sintetiza: un aviso de «el equipo necesita más información» inventado en cliente sería producto falso.

## 1.3 `SUPPORT_STATUS_HISTORY` — **no hace falta**

Tres razones para no crear la entidad:

1. **El hilo ya la cuenta.** Los cambios de estado con significado (`esperando_usuario`, `resuelto`, `cerrado`) pueden acompañarse de un mensaje `system`; el estado actual lo dice el badge.
2. **El cliente no tiene nada que hacer con el historial.** No hay pantalla de auditoría en P0 y no la habrá.
3. **Es un asunto del servidor.** El legado ya tenía `ticket_logs` con lectura restringida a administración (`202608270018_tickets.sql:59-60`). Eso sigue siendo server-only y fuera del contrato de cliente.

Si algún día se quiere «ver el recorrido del caso», será una operación nueva con su propia decisión de producto, no un campo que se cuela ahora.

## 1.4 Estados P0 — cerrados

```
SupportStatus = 'recibido' | 'en_revision' | 'esperando_usuario' | 'resuelto' | 'cerrado'
```

| Estado | Texto de UI | `canReply` | `canClose` | Terminal |
|---|---|---|---|---|
| `recibido` | Recibido | ✔ | ✔ | ✗ |
| `en_revision` | En revisión | ✔ | ✔ | ✗ |
| `esperando_usuario` | Esperando tu respuesta | ✔ | ✔ | ✗ |
| `resuelto` | Resuelto | ✔ | ✔ | ✗ |
| `cerrado` | Cerrado | ✗ | ✗ | ✔ |

**Transiciones permitidas** (cualquier otra es `CONFLICT`):

```
recibido           → en_revision | cerrado
en_revision        → esperando_usuario | resuelto | cerrado
esperando_usuario  → en_revision | cerrado
resuelto           → en_revision (respuesta del usuario) | cerrado
cerrado            → — (terminal en P0; OD-S4)
```

- `en_revision` se alcanza **respondiendo** (staff) o **respondiendo el usuario** desde `esperando_usuario`/`resuelto`. No hay operación «abrir ticket»: abrir sin escribir no produce nada visible y no existe en P0.
- La disposición `spam` **no es un estado**. Vive en `disposition`, es server-only, y el autor ve `cerrado`.

---

# 2 · Operaciones

## 2.0 Frontera

| Grupo | Dónde vive | Quién lo implementa |
|---|---|---|
| **6 operaciones de cliente** | Puertos del contrato (`support.*`) | Agent 2 en backend, Agent 1 las consume |
| **3 operaciones de administración** | Consola de soporte, **fuera** del contrato de cliente | Agent 2 |

`staffReply`, `staffResolve` y `staffClose` **no son puertos de cliente** y no aparecen en `src/contracts/ports.ts`. Si Agent 1 las necesita para algo, es un error de diseño.

## 2.1 `support.getRules` — read

| | |
|---|---|
| **INPUT** | `void` |
| **OUTPUT** | `SupportRules` |
| **AUTHORITY** | Cualquier sesión válida; no requiere onboarding completo para consultar, pero crear sí lo exige |
| **VALIDATION** | Ninguna |
| **ERROR STATES** | `AUTH_REQUIRED` · `BACKEND_NOT_READY` |
| **IDEMPOTENCY** | Lectura; no aplica |
| **NOTIFICATION CONSEQUENCE** | Ninguna |

**Forma de `SupportRules`:** `categories` (3) · `topics` (5) · `urgencies` (3) · `subjectMin`/`subjectMax` · `bodyMin`/`bodyMax` · `maxOpenTickets` · `createCooldownSeconds` · `pageLimitMax` · `allowAttachments: false` · `reopenAllowed: false`.

**Sin campo de tiempo de respuesta, horario ni SLA** (OD-S1). Si alguien añade uno, está rompiendo la decisión del owner.

## 2.2 `support.createTicket` — mutation

| | |
|---|---|
| **INPUT** | `Mutation` + `{ subject, description, category, topic?, urgency, relatedReportRef? }` |
| **OUTPUT** | `{ id, reference, status: 'recibido', createdAt }` |
| **AUTHORITY** | Sesión autenticada **y** onboarding completo. El autor es siempre el actor: no hay campo de autor en el input |
| **VALIDATION** | `subject` 1..160 · `description` `bodyMin..bodyMax` · `category` ∈ reglas · `topic` obligatorio sii `category='otro'` · `urgency` ∈ reglas · `relatedReportRef`, si viene, debe ser una denuncia **del propio actor** · `maxOpenTickets` y `createCooldownSeconds` desde reglas |
| **ERROR STATES** | `AUTH_REQUIRED` · `ONBOARDING_REQUIRED` · `POLICY_REQUIRED` · `INVALID_INPUT` · `RATE_LIMITED` (máximo abierto o cooldown) · `CONFLICT` (duplicado reciente: devuelve `{ existingId, reference }`) · `SESSION_CHANGED` · `SERVICE_ERROR` |
| **IDEMPOTENCY** | Por `clientMutationId`: el mismo id devuelve el mismo ticket, nunca dos |
| **NOTIFICATION CONSEQUENCE** | **Ninguna.** Es acción propia con recibo en pantalla (AC-N-05) |

## 2.3 `support.listOwnTickets` — read paginada

| | |
|---|---|
| **INPUT** | `PageInput { cursor, limit }` |
| **OUTPUT** | `Page<SupportTicketSummaryVM>` |
| **AUTHORITY** | Filtro de autor **en servidor**, derivado del actor. No existe parámetro de usuario |
| **VALIDATION** | `limit` 1..`pageLimitMax`; cursor opaco e inválido → `INVALID_INPUT` |
| **ERROR STATES** | `AUTH_REQUIRED` · `INVALID_INPUT` · `BACKEND_NOT_READY` · `SERVICE_ERROR` |
| **IDEMPOTENCY** | Lectura; no aplica |
| **NOTIFICATION CONSEQUENCE** | Ninguna |

**Orden:** `lastActivityAt DESC`, **desempate por `id`** para que la paginación por cursor no repita ni salte filas. `SummaryVM` = `id, reference, subject, status, category, createdAt, lastActivityAt, unreadForUser`.

## 2.4 `support.getTicket` — read

| | |
|---|---|
| **INPUT** | `{ ticketId }` |
| **OUTPUT** | `SupportTicketVM` = resumen + `{ urgency, topic, relatedReportRef, canReply, canClose, messages }` |
| **AUTHORITY** | Sólo el autor. Si el ticket es ajeno, **`NOT_FOUND`**, nunca `FORBIDDEN` — no se confirma la existencia |
| **VALIDATION** | `ticketId` con forma válida |
| **ERROR STATES** | `AUTH_REQUIRED` · `NOT_FOUND` · `BACKEND_NOT_READY` · `SERVICE_ERROR` |
| **IDEMPOTENCY** | Lectura. **Efecto secundario declarado:** abrir el hilo marca `unreadForUser=false` y marca leídas las notificaciones de ese ticket |
| **NOTIFICATION CONSEQUENCE** | Marca leídas; no crea |

## 2.5 `support.addMessage` — mutation

| | |
|---|---|
| **INPUT** | `Mutation` + `{ ticketId, body }` |
| **OUTPUT** | `SupportMessageVM` + `{ status }` (el estado resultante) |
| **AUTHORITY** | Sólo el autor del ticket. `authorKind` siempre `user`; el cliente no lo envía |
| **VALIDATION** | `body` `bodyMin..bodyMax` · `canReply` debe ser `true` · sin adjuntos |
| **ERROR STATES** | `AUTH_REQUIRED` · `NOT_FOUND` (ajeno o inexistente) · `INVALID_INPUT` · `CONFLICT` (ticket `cerrado`) · `RATE_LIMITED` · `SESSION_CHANGED` · `SERVICE_ERROR` |
| **IDEMPOTENCY** | Por `clientMutationId`: reintentar no duplica el mensaje |
| **NOTIFICATION CONSEQUENCE** | **Ninguna para el usuario.** No se notifica a agentes en P0. Efecto de estado: desde `esperando_usuario` o `resuelto` pasa a `en_revision`; desde `cerrado` no se permite (`CONFLICT`) |

## 2.6 `support.closeTicket` — mutation

| | |
|---|---|
| **INPUT** | `Mutation` + `{ ticketId }` + `Confirmed` |
| **OUTPUT** | `{ status: 'cerrado', closedAt }` |
| **AUTHORITY** | Sólo el autor. Requiere confirmación explícita («Si cierras, el equipo deja de revisarla») |
| **VALIDATION** | `canClose` debe ser `true`; ya `cerrado` → `CONFLICT` |
| **ERROR STATES** | `AUTH_REQUIRED` · `NOT_FOUND` · `CONFLICT` · `NOT_CONFIRMED` · `SESSION_CHANGED` · `SERVICE_ERROR` |
| **IDEMPOTENCY** | Por `clientMutationId`; cerrar dos veces devuelve el mismo estado final sin error si el id coincide |
| **NOTIFICATION CONSEQUENCE** | **Ninguna.** Acción propia (AC-N-05) |

> **No existe `cancel`.** La spec cerrada no lo tiene y no hay caso de uso que `closeTicket` no cubra.

## 2.7 `staffReply` — administración, no cliente

| | |
|---|---|
| **INPUT** | `{ ticketId, body, expectsUserReply: boolean }` |
| **OUTPUT** | `{ messageId, status }` |
| **AUTHORITY** | Rol de soporte. Verificado en servidor; no es un cliente de la app |
| **VALIDATION** | `body` no vacío; el ticket no está `cerrado` |
| **ERROR STATES** | `FORBIDDEN` · `NOT_FOUND` · `CONFLICT` (cerrado) · `INVALID_INPUT` |
| **IDEMPOTENCY** | Por clave del emisor, para que un reintento de la consola no duplique el mensaje |
| **NOTIFICATION CONSEQUENCE** | **`support_ticket_reply`**, siempre, con `messageId` para el ancla. `expectsUserReply=true` pone el estado en `esperando_usuario`; `false`, en `en_revision`. **Nunca dos notificaciones por una llamada** |

## 2.8 `staffResolve` — administración, no cliente

| | |
|---|---|
| **INPUT** | `{ ticketId, note?: string }` |
| **OUTPUT** | `{ status: 'resuelto' }` |
| **AUTHORITY** | Rol de soporte |
| **VALIDATION** | El ticket no está `cerrado` |
| **ERROR STATES** | `FORBIDDEN` · `NOT_FOUND` · `CONFLICT` |
| **IDEMPOTENCY** | Por clave del emisor; resolver dos veces no duplica el aviso |
| **NOTIFICATION CONSEQUENCE** | Con `note` → emite **`support_ticket_reply`** (la nota es un mensaje). Sin `note` → emite **`support_ticket_resolved`**. **Una sola notificación en ambos casos** |

## 2.9 `staffClose` — administración, no cliente

| | |
|---|---|
| **INPUT** | `{ ticketId, disposition }` |
| **OUTPUT** | `{ status: 'cerrado' }` |
| **AUTHORITY** | Rol de soporte |
| **VALIDATION** | Transición permitida desde el estado actual |
| **ERROR STATES** | `FORBIDDEN` · `NOT_FOUND` · `CONFLICT` |
| **IDEMPOTENCY** | Por clave del emisor |
| **NOTIFICATION CONSEQUENCE** | **`support_ticket_closed`**, salvo que la misma acción incluya un mensaje, en cuyo caso la notificación es `support_ticket_reply` (precedencia). `disposition` **nunca** aparece en la notificación |

> `staffClose` no estaba en la lista del encargo, pero **no es una decisión nueva**: el evento `support_ticket_closed` ya está cerrado en el producto y necesita una operación que lo produzca. Sin ella, el evento sería inalcanzable.

## 2.10 Tabla de errores usados

Sólo códigos existentes de `ErrorCode` (`models.ts:4-8`). Ninguno nuevo.

| Código | Cuándo aquí | Reintentable |
|---|---|---|
| `AUTH_REQUIRED` | Sin sesión | No |
| `ONBOARDING_REQUIRED` | Crear sin onboarding completo | No |
| `POLICY_REQUIRED` | Crear sin política aceptada | No |
| `FORBIDDEN` | Operación de administración sin rol | No |
| `NOT_FOUND` | Ticket inexistente **o ajeno** | No |
| `INVALID_INPUT` | Validación de campos | No |
| `CONFLICT` | Transición ilegal, duplicado, ya cerrado | No |
| `RATE_LIMITED` | Máximo abierto o cooldown | Sí, tras espera |
| `NOT_CONFIRMED` | Cerrar sin pasar por la confirmación | No |
| `SESSION_CHANGED` | Cambió el actor a mitad | Sí, tras reautenticar |
| `SERVICE_ERROR` | Fallo del servidor | Sí |

`BACKEND_NOT_READY` no es un error de la operación: es el estado de la capacidad mientras no esté certificada, y lo aplica `gatePorts` antes de llegar al backend.

---

# 3 · Autoridad y privacidad

1. **El usuario sólo ve sus tickets.** Filtro derivado del actor en servidor, no un parámetro. No existe operación que liste tickets de otro.
2. **El autor es inmutable.** No se transfiere, no se cede, no se comparte. Ni siquiera administración cambia `authorUserId`.
3. **`assignedTo` es server-only.** Ni en el resumen ni en el detalle ni en una notificación.
4. **Las notas internas jamás llegan al cliente.** Ni como campo, ni dentro de un mensaje `external`, ni en un error.
5. **`disposition`/`spam` jamás llega al cliente.** El autor de un ticket marcado como spam ve `cerrado`, sin motivo.
6. **Denuncia ≠ soporte.** Un ticket nunca se crea desde una denuncia y una denuncia nunca se muestra dentro del hilo. `relatedReportRef` es un id opaco: no viaja el texto, ni el motivo, ni las pruebas.
7. **El acoso va por `safety.report`, no por soporte.** La puerta A del triage no crea ticket. Soporte no es un canal para denunciar conducta.
8. **Sin adjuntos en P0.** Ni campo, ni botón, ni texto de «próximamente».
9. **Sin tiempos prometidos.** Ningún texto, ni de UI ni de notificación, menciona plazos, horarios ni duraciones. `SupportRules` no tiene campo para ello.

**Corolario de IDOR:** un ticket ajeno responde `NOT_FOUND`, no `FORBIDDEN`. Distinguirlos convierte la API en un oráculo de existencia.

**Corolario de error:** ningún mensaje de error repite el contenido del ticket. Un `INVALID_INPUT` dice qué campo falló, no qué se escribió.

---

# 4 · Superficies de frontend

No se implementan. Definición de lo que Agent 1 debe construir.

## S-1 · `/soporte`

| | |
|---|---|
| **DATA_REQUIRED** | `support.listOwnTickets` (página, cursor) · estado de capacidad `support.listOwnTickets` · `support.getRules` (sólo `pageLimitMax`) |
| **ACTIONS** | «Nueva solicitud» · abrir fila · «Ver más» |
| **EMPTY** | «No tienes solicitudes» / «Cuando escribas al equipo de soporte, verás aquí el estado y las respuestas.» + CTA |
| **LOADING** | Tres `SkeletonRow` |
| **ERROR** | `failureView` con «Reintentar» si `retryable`; `AUTH_REQUIRED` → panel de sesión |
| **ACCESSIBILITY** | Un `h1`; lista semántica; estado **con texto**, nunca sólo color; targets ≥ 44 px; foco visible |
| **NOTIFICATION_DEEP_LINK** | Ninguno propio: las notificaciones apuntan al detalle |

Con `BACKEND_NOT_READY`: `StatePanel kind="pending"` — «Muy pronto disponible» — **sin** botón de creación.

## S-2 · `/soporte/nuevo`

| | |
|---|---|
| **DATA_REQUIRED** | `support.getRules` completo |
| **ACTIONS** | Elegir puerta (A/B/C/D) · rellenar formulario · enviar · descartar con confirmación |
| **EMPTY** | No aplica. Si el actor ya tiene un ticket abierto, bloque informativo con enlace, no bloqueo |
| **LOADING** | Reglas cargando → formulario deshabilitado |
| **ERROR** | `FormAlert` con el mensaje del puerto; **el texto se conserva**; reintento con el mismo `clientMutationId`; `RATE_LIMITED` explica el límite y enlaza al ticket abierto |
| **ACCESSIBILITY** | Etiquetas asociadas; contador con `aria-describedby`; errores `role="alert"`; botón sticky con `env(safe-area-inset-bottom)`; orden de tabulación = orden visual |
| **NOTIFICATION_DEEP_LINK** | **Sí, de entrada:** `?relacion=denuncia:{id}` desde el recibo de denuncia. Precarga `category='otro'`, `topic='moderacion'` y `relatedReportRef`. **Nunca** copia el contenido de la denuncia |

La puerta A **no** navega a este formulario: lleva al flujo de denuncia.

## S-3 · `/soporte/$ticketId`

| | |
|---|---|
| **DATA_REQUIRED** | `support.getTicket` · `support.getRules` (límites del compositor) |
| **ACTIONS** | Responder · cerrar (con `ConfirmDialog`, sólo si `canClose`) · volver |
| **EMPTY** | `NOT_FOUND` → «Esta solicitud no está disponible» sin revelar si existe |
| **LOADING** | Skeleton de cabecera e hilo |
| **ERROR** | `failureView`; `CONFLICT` al responder un ticket cerrado → recargar y mostrar estado terminal |
| **ACCESSIBILITY** | Mensajes nuevos con `aria-live="polite"` sin robar foco; avisos `system` con `role="status"`; cabecera con estado en texto; compositor etiquetado |
| **NOTIFICATION_DEEP_LINK** | **Destino de `support_ticket_reply`** con intent `support{ticketId, messageId}`: al abrir debe anclar y resaltar el mensaje nuevo |

Con `cerrado`: sin compositor, «Esta solicitud está cerrada» + «Abrir una nueva solicitud».

---

# 5 · Condiciones de aceptación P0

24 criterios verificables. Cada uno dice cómo se comprueba.

## Creación

| # | Criterio | Verificación |
|---|---|---|
| AC-P0-01 | Crear produce un ticket `recibido` con referencia corta | Test de operación |
| AC-P0-02 | El mismo `clientMutationId` no crea dos tickets | Doble envío → un ticket |
| AC-P0-03 | Un fallo de red conserva el texto íntegro | Puerto que falla; el campo no se limpia |
| AC-P0-04 | Pasado `maxOpenTickets` responde `RATE_LIMITED` con enlace al abierto | Test con límite bajo |
| AC-P0-05 | Un duplicado reciente devuelve `CONFLICT` con `existingId` | Dos creaciones idénticas seguidas |

## Listado

| # | Criterio | Verificación |
|---|---|---|
| AC-P0-06 | Sólo aparecen tickets del actor | Dos actores; cada uno ve los suyos |
| AC-P0-07 | Orden por `lastActivityAt DESC` con desempate estable | Dos tickets con la misma marca no se repiten entre páginas |
| AC-P0-08 | La paginación por cursor no repite ni salta | Recorrer con `limit=1` |

## Detalle

| # | Criterio | Verificación |
|---|---|---|
| AC-P0-09 | El hilo muestra `user`, `support` y `system` con tratamiento distinto | Fixture con los tres |
| AC-P0-10 | Un mensaje `internal` **no** llega al cliente | Fixture con nota interna ausente en la respuesta |
| AC-P0-11 | El cuerpo se pinta como texto plano | `<script>` se ve literal, no se ejecuta |

## Respuesta

| # | Criterio | Verificación |
|---|---|---|
| AC-P0-12 | Responder desde `esperando_usuario` o `resuelto` devuelve el ticket a `en_revision` | Test de transición |
| AC-P0-13 | Responder en `cerrado` da `CONFLICT` | Test de transición |
| AC-P0-14 | El mensaje del usuario no genera notificación | Contador no cambia |

## Cambio de estado

| # | Criterio | Verificación |
|---|---|---|
| AC-P0-15 | Sólo las 5 transiciones de §1.4 son válidas; el resto `CONFLICT` | Tabla de transiciones completa |
| AC-P0-16 | Cerrar exige confirmación; sin ella `NOT_CONFIRMED` | Test de operación |
| AC-P0-17 | `disposition=spam` no se ve: el autor ve `cerrado` | Test de proyección |

## Own-only

| # | Criterio | Verificación |
|---|---|---|
| AC-P0-18 | `getTicket` de un ticket ajeno devuelve `NOT_FOUND`, no `FORBIDDEN` | Dos actores |
| AC-P0-19 | `addMessage`/`closeTicket` de un ticket ajeno devuelven `NOT_FOUND` | Dos actores |
| AC-P0-20 | Ninguna operación acepta un id de usuario como parámetro | Revisión de firmas |

## Privacidad

| # | Criterio | Verificación |
|---|---|---|
| AC-P0-21 | `assignedTo`, `internalPriority`, `disposition`, `internalNotes` y `authorUserId` no aparecen en ninguna respuesta | Test de serialización sobre las 3 lecturas |
| AC-P0-22 | Crear desde una denuncia no copia su contenido | Ticket con `relatedReportRef` no contiene `CENTINELA_DENUNCIA` |
| AC-P0-23 | Ningún texto de UI ni de notificación menciona plazo, horario o duración | Grep de «24», «hora», «breve», «pronto», «inmediat», «SLA» |

## Unread, notificación y deep-link

| # | Criterio | Verificación |
|---|---|---|
| AC-P0-24 | Abrir el ticket limpia `unreadForUser` y marca leídas sus notificaciones | Test E2E |
| AC-P0-25 | `support_ticket_reply` abre `/soporte/{ticketId}` anclado a `messageId` | Test E2E |
| AC-P0-26 | Una acción de soporte produce como máximo una notificación | Responder+resolver = 1 |

## Fail-closed

| # | Criterio | Verificación |
|---|---|---|
| AC-P0-27 | Con capacidad sin certificar: «Muy pronto disponible», sin datos de ejemplo, sin CTA de creación | Inspección con capacidades a `false` |
| AC-P0-28 | Ninguna mutación se ejecuta sin certificación (`gatePorts`) | Test con puertos no disponibles |

> Son **28** criterios, no 24: el encargo pedía 10 áreas y al cerrarlas salieron 28 comprobaciones. Prefiero el número real.

---

# 6 · Lo que este documento NO decide

- Nombres de tablas, columnas, RPC, políticas o índices → backend (`AGENTS.md`).
- Contratos definitivos: se **solicitan** 6 operaciones y 2 tipos; no se modifican.
- Consola de soporte (UI de agente): fuera de alcance.
- Push, adjuntos, reapertura, recordatorios: cerrados por OD-S3, OD-S4, OD-S7, OD-S8.

---

# 7 · Veredicto

`V2_SUPPORT_TICKETS_IMPLEMENTATION_REQUIREMENTS_READY`

2 entidades de cliente, 1 descartada con motivo, 6 operaciones de cliente, 3 de administración, 3 superficies, 5 estados cerrados, 11 códigos de error existentes y 28 criterios de aceptación verificables. **Sin implementación, sin SQL, sin Supabase, sin deploy, sin contratos modificados.**
