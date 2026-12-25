# V2_SUPPORT_TICKETS_BACKEND_HANDOFF_R1

**Gate:** `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1`
**Destinatario:** MORADO — runtime / capabilities / autorización / eventos
**Modo:** `REQUIREMENTS_ONLY` — **este documento no contiene SQL y no debe convertirse en SQL sin su propio gate**
**Contrato de producto que aplica:** `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1.md`
**Fecha:** 2026-10-29 · Contrato `2.0.0-design.2` · `capabilitiesRevision r7-design2-20261022.1`

```
SQL_EJECUTADO     = NO
BACKEND_MUTADO    = NO
PRODUCTION_TOCADO = NO
DEPLOY            = NO
```

---

## §0 · Punto de partida medido

| Objeto | Estado real | Evidencia |
|---|---|---|
| Grupo `support` en `capabilities.json` | **No existe** | `V2_SUPPORT_TICKETS_CAPABILITY_DEPENDENCY_MAP_R1.md:0` |
| Operaciones `support.*` en el contrato | **0** | ídem §2 |
| Puertos de cliente | 6, en `src/proposals/support.ts`, adapter `BACKEND_NOT_READY` | ídem |
| Operaciones de administración | 3, **fuera del cliente** | ídem §3 |
| Eventos `support_ticket_*` | 3, **definidos** con copy, categoría e `intent`; **ninguno emitible** | `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md:78-80` |
| Categoría `support` en notificaciones | Definida | ídem §2.2 |
| `intent` `{kind:'support'}` | Definido; **cero consumidores** en el centro | `…CAPABILITY_DEPENDENCY_MAP_R1.md:5` |
| `staff_memberships` | **No existe físicamente**; hoy `profiles.role` binario + `is_admin_user()` | `V2_SUPPORT_STAFF_OPERATIONS_SPEC_R1.md:0.2` |
| Superficie de staff en V2 | **Ninguna** | `…ADMIN_HIDDEN_FRONTEND_RECONCILIATION_R1.md:56` |
| Créditos de QA medidos | **0** — ninguna operación existe para probar | `V2_SUPPORT_STAFF_ACCEPTANCE_MATRIX_R1.md:0` |

**Lectura en una línea.** No hay una pieza a medias: hay **seis piezas nuevas a la vez** (grupo de capacidad, seis operaciones, tres de administración, tres eventos, una categoría, un `intent`) y un sustrato de autoridad que no existe. El orden de abajo importa más de lo normal, porque cada pieza depende de la anterior sin excepción.

---

## §1 · Bloqueo raíz y orden

| Paso | Quién | Qué | Desbloquea |
|---|---|---|---|
| 1 | Contrato | Tipo `SupportRules`, 6 puertos, +1 valor en `NotificationEventName`, +1 categoría, +1 `intent` | Todo |
| 2 | Backend | Grupo `support` en el manifiesto, `available: false` | Que el frontend pueda consumir sin fingir |
| 3 | Backend | Las 6 operaciones de cliente | Producto visible |
| 4 | Backend | Las 3 de administración | Los 3 eventos son alcanzables |
| 5 | Backend | Autoridad de staff (`staff_memberships`) | La consola existe |
| 6 | Backend | Enforcement de preferencias **en el productor** | Preferencias honestas |

**El paso 5 no es opcional y no se puede saltar con `is_admin_user()`.** Usarlo como autoridad de la consola deja abierta en producción la llave compartida que `AUTH-3` prohíbe: quien entra a soporte entra a moderación, rewards y eventos.

---

## §2 · Entidades

### §2.1 De cliente

| Entidad | Campos expuestos | Nota |
|---|---|---|
| **Ticket** | `id`, `reference`, `subject`, `status`, `category`, `topic`, `urgency`, `relatedReportRef`, `createdAt`, `lastActivityAt`, `unreadForUser`, `canReply`, `canClose` | `reference` es corta y legible (`#A7K2`), no el id |
| **Message** | `id`, `authorKind` (`user` \| `support` \| `system`), `authorLabel`, `body`, `createdAt` | Texto plano; no se interpreta HTML ni markdown |

### §2.2 Sólo de staff (no cruzan al cliente)

`assignedTo` (alias interno) · `internalPriority` · `disposition` · `awaitingStaff` · `messageCount` · notas internas · rastro de auditoría.

### §2.3 Descartada, con motivo

**Un contador de no leídos por miembro del equipo.** Sería una fila por (ticket, staff), se desincroniza cuando dos personas miran el mismo caso y no responde a la pregunta real. `awaitingStaff` se deriva de datos existentes:

```
awaitingStaff = (status = 'recibido') or (último mensaje externo es de authorKind 'user')
```

### §2.4 Invariantes de la entidad

| # | Invariante |
|---|---|
| 2.4.1 | El autor de un ticket es **inmutable**. No hay transferencia ni cesión |
| 2.4.2 | Una nota interna **nunca** viaja al cliente: se filtra en la proyección, no en el render, y `visibility` no aparece en el payload |
| 2.4.3 | `disposition`, `internalPriority` y `assignedTo` no aparecen en **ninguna** respuesta de cliente |
| 2.4.4 | `spam` no es un estado. Es una disposición; el autor ve `cerrado` sin motivo |
| 2.4.5 | `subject` y `description` no aparecen en **ninguna** notificación |
| 2.4.6 | `relatedReportRef` guarda **sólo** el id opaco de la denuncia; ni texto, ni motivo, ni pruebas |

---

## §3 · Operaciones

### §3.1 Cliente (6)

| Operación | Entrada | Salida | Autorización | Idempotencia | Errores |
|---|---|---|---|---|---|
| `support.getRules` | — | `SupportRules` (categorías, subtemas, urgencias, longitudes, `maxOpenTickets`, `createCooldownSeconds`, `pageLimitMax`, `canCreate:false`, `allowAttachments:false`, `reopenAllowed:false`) | Sesión | — | `AUTH_REQUIRED` |
| `support.listOwnTickets` | `PageInput` | `Page<SummaryVM>` | Autor = token | — | `AUTH_REQUIRED` |
| `support.getTicket` | `{ticketId}` | `TicketVM` | Autor = token **o** `SUPPORT_VIEW` | — | `NOT_FOUND` (ajeno), `AUTH_REQUIRED` |
| `support.createTicket` | `subject`, `description`, `category`, `topic`, `urgency`, `relatedReportRef`, `clientMutationId` | `Receipt{id, reference, status:'recibido', createdAt}` | Sesión **elegible** | `clientMutationId` estable | `INVALID_INPUT`, `LIMIT_REACHED`, `COOLDOWN`, `AUTH_REQUIRED` |
| `support.addMessage` | `{ticketId, body}`, `clientMutationId` | `{message, status}` | Autor | ídem | `NOT_FOUND`, `INVALID_INPUT` (cerrado), `LIMIT_REACHED` |
| `support.closeTicket` | `{ticketId}`, `clientMutationId` | `{status:'cerrado', closedAt}` | Autor | ídem (cierre repetido = mismo resultado) | `NOT_FOUND` |

### §3.2 Administración (3, fuera del contrato de cliente)

`staffReply` · `staffResolve` · `staffClose`. **No aparecen en `ports.ts`.** Sin ellas, los tres eventos están definidos y son inemitibles — es el caso de hoy.

| Operación | Cambia estado | Emite | Requiere |
|---|---|---|---|
| `staffReply(body, expectsUserReply)` | → `esperando_usuario` si `true`; → `en_revision` si `false` | `support_ticket_reply` (exactamente una) | `SUPPORT_HANDLE` |
| `staffResolve(note?)` | → `resuelto` | `note` → `_reply` · sin `note` → `_resolved` | `SUPPORT_CLOSE` |
| `staffClose(note?, disposition)` | → `cerrado` | `note` → `_reply` · sin `note` → `_closed` | `SUPPORT_CLOSE` |

### §3.3 Reglas transversales

1. **Ninguna acción cambia lo que ve el usuario sin que él pueda saberlo.** Por eso `esperando_usuario` **no es una acción**: es el efecto de un mensaje.
2. **Abrir un ticket (`recibido → en_revision`) no notifica.** No es un hueco: es la regla.
3. **Una acción de soporte produce como máximo una notificación**, en ese orden de precedencia (§5.2).
4. **El cierre del propio usuario no notifica** y no emite `_closed`.
5. **Toda mutación exige `clientMutationId`** y es idempotente por payload.

---

## §4 · Autorización

### §4.1 Resolución de capacidad

```
sin fila vigente de staff_memberships  →  sin capacidades  →  FORBIDDEN en toda operación de staff
```

Fail-closed, sin rol por defecto. `profiles.role` **no concede** `SUPPORT_*` en el estado final (`AUTH-1`); durante la coexistencia puede servir para *derivar* una membresía, nunca para resolver la capacidad en tiempo de ejecución.

### §4.2 Frontera (`AUTH-3`)

| Capacidad | Permite | **No** permite |
|---|---|---|
| `SUPPORT_VIEW` | Leer cola, hilo y notas internas | Escribir nada |
| `SUPPORT_HANDLE` | Asignar, responder, anotar | Resolver, cerrar, disponer |
| `SUPPORT_CLOSE` | Resolver, cerrar, disponer | Nada de moderación |

`SUPPORT_*` **no concede** moderación, denuncias, sanciones, rewards, eventos, chats privados ni auditoría de moderación. Un actor con ambas facultades las tiene por **dos membresías revocables por separado** (`ST-06`).

### §4.3 Concesión

Sólo la máxima autoridad (`owner` para `owner`/`admin`; `admin` para `supervisor`/`moderator`/`support`). Nadie se concede ni se amplía a sí mismo. **La consola de soporte no es un lugar donde se administran permisos** — no existe la operación. Grant y revoke auditados server-side.

### §4.4 Prohibiciones con nombre propio

| Prohibición | Motivo |
|---|---|
| `SUPPORT_CANNOT_READ_PRIVATE_CHATS = TRUE` | No existe operación; no hay excepción por urgencia ni por escalado |
| `SUPPORT_CANNOT_SEE_MODERATION_CONTEXT` | `MODERATION_CONTEXT` es de `moderator`+. Soporte responde «no lo sé» y guía a apelación |
| `TICKET_NEVER_BECOMES_MODERATION_CASE_AUTOMATICALLY` | Derivar es responder + cerrar con disposición, no crear un caso |
| `REPORT_NEVER_BECOMES_TICKET_AUTOMATICALLY` | Sólo puede llegar el id opaco por enlace |
| `NO_ANONYMOUS_TICKET` | El autor sale del token o no hay ticket |

---

## §5 · Eventos de notificación

### §5.1 Producción

| Evento | Condición exacta | Destinatario | Se suprime si |
|---|---|---|---|
| `support_ticket_reply` | Mensaje externo del equipo | Autor | `actor = recipient` · preferencia `support.inApp = false` · ticket cerrado |
| `support_ticket_resolved` | Resolución **sin** mensaje | Autor | ídem |
| `support_ticket_closed` | Cierre **sin** mensaje **por staff** | Autor | ídem · **y nunca** en cierre del usuario |

### §5.2 Precedencia (anti doble aviso)

```
con mensaje   → support_ticket_reply   (el estado que cambie da igual)
sin mensaje   → _resolved | _closed    (el evento del estado)
sin efecto visible → NINGUNO
```

### §5.3 Datos que el evento nunca transporta

Asunto · categoría · urgencia · texto de la respuesta · disposición · alias o nombre de un agente · cualquier URL libre. Sólo `ticketId`, `messageId` y la referencia corta.

### §5.4 Requisitos de entrega

| # | Requisito |
|---|---|
| 5.4.1 | `intent = {kind:'support', ticketId, messageId \| null}`; **nunca** un `link` de texto |
| 5.4.2 | Dedupe: `(recipient, ticketId, messageId)`; `(recipient, ticketId, 'resolved')`; `(recipient, ticketId, 'closed')` |
| 5.4.3 | Una respuesta no leída del mismo ticket en 15 min **actualiza** la fila, no inserta otra |
| 5.4.4 | Preferencias aplicadas **en el productor**; un `inApp=false` no debe generar fila ni incrementar no leídas |
| 5.4.5 | Push **fuera de P0** (`OD-S7`): si algún día existe, es igual o más restrictivo |
| 5.4.6 | Un `event` desconocido en el cliente se ignora sin romper el centro (el cliente no cambia; el contrato sí) |

---

## §6 · Proyección y privacidad

| # | Requisito |
|---|---|
| 6.1 | `listOwnTickets` filtra por autor **en servidor**; no existe una lectura de cliente que devuelva tickets ajenos |
| 6.2 | `getTicket` de un ticket ajeno → `NOT_FOUND`, no `FORBIDDEN` |
| 6.3 | Los mensajes se filtran por `visibility='external'` **en la proyección**; `visibility` no viaja |
| 6.4 | `email` y `usernameSnapshot` **no** se sirven en la cola. Si se necesitan, se piden en el detalle con motivo |
| 6.5 | Ningún payload contiene `assignedTo`, `internalPriority`, `disposition`, `authorUserId`, notas ni auditoría |
| 6.6 | Orden de la lista: `lastActivityAt DESC` con desempate por `id`; paginación keyset con cursor opaco |
| 6.7 | `pageLimitMax` desde `app.getRules`, nunca en cliente |
| 6.8 | `canClose`/`canReply` calculadas en servidor; el cliente no las deduce del estado |
| 6.9 | Texto de usuario se sirve como texto plano; el cliente no interpreta HTML |
| 6.10 | Sin identificadores internos en URL: el id es opaco; la referencia es sólo para mostrar |

---

## §7 · Auditoría

| Acción | Se registra |
|---|---|
| `assign` / `claim` / `unassign` | Actor, destino, anterior y nuevo |
| `staffReply` | Actor, id del mensaje, estado anterior y nuevo |
| `internalNote` | Actor, id de la nota — **sin el cuerpo** |
| `setDisposition` | Actor, anterior y nuevo |
| `staffResolve` | Actor, estado anterior, si hubo nota |
| `staffClose` | Actor, estado anterior, disposición |
| `grant` / `revoke` de membresía | Actor que concede, destinatario, ámbito, motivo — **fuera de la auditoría de tickets** |

**Reglas:** append-only · toda acción que cambia algo deja fila · el actor nunca es nulo · se registra el «antes» y el «después» · **nunca** se guarda el cuerpo de una nota, el de una respuesta, PII del usuario ni el contenido de una denuncia · la auditoría **no** se expone al usuario como historial del caso.

---

## §8 · Retención

```
CLASE      = R-CLASS-SUPPORT
DURACIÓN   = PENDING_LEGAL_REVIEW_AND_PURGE
```

| # | Requisito |
|---|---|
| 8.1 | Ningún plazo implementado por defecto. No se elige 6, 12 ni 24 meses para «no dejarlo vacío» |
| 8.2 | Notas y mensajes heredan la clase del ticket; no crean la suya |
| 8.3 | `R-CLASS-LEGAL_HOLD` prevalece sobre `R-CLASS-SUPPORT`; `R-CLASS-MODERATION` también |
| 8.4 | Sin purga automática hasta que exista plazo aprobado y con revisión jurídica |
| 8.5 | La UI no puede anunciar borrado mientras `DURACIÓN = PENDING` |

---

## §9 · Matriz de QA (propuesta, **no ejecutada**)

Identidades necesarias: **A** (elegible), **B** (elegible distinta), **C** (onboarding incompleto), **G** (visitante), **S1** (`SUPPORT_VIEW`), **S2** (`SUPPORT_HANDLE`), **S3** (`SUPPORT_CLOSE`), **S4** (staff sin `SUPPORT_CLOSE`), **M** (`moderator`, sin `support`).

| ID | Caso | Esperado |
|---|---|---|
| `SUP-BE-01` | A crea ticket | `receipt.status = 'recibido'`, una sola fila con doble clic |
| `SUP-BE-02` | A crea ticket | **cero** notificaciones emitidas |
| `SUP-BE-03` | B pide el ticket de A | `NOT_FOUND` |
| `SUP-BE-04` | G sin sesión | `AUTH_REQUIRED` en las seis |
| `SUP-BE-05` | C (incompleto) intenta crear | rechazado, código distinguible |
| `SUP-BE-06` | A supera `maxOpenTickets` | `LIMIT_REACHED` con referencia al ticket abierto |
| `SUP-BE-07` | A repite el mismo payload | un solo ticket |
| `SUP-BE-08` | S2 responde | `support_ticket_reply`, exactamente una, con `messageId` |
| `SUP-BE-09` | S3 responde **y** resuelve en una acción | **una** notificación: `_reply` |
| `SUP-BE-10` | S3 resuelve sin mensaje | `_resolved` |
| `SUP-BE-11` | S3 cierra con disposición `spam` | `_closed`; el autor ve `cerrado`; ninguna respuesta contiene `spam` |
| `SUP-BE-12` | A cierra su ticket | `cerrado`, **sin** notificación |
| `SUP-BE-13` | S4 (sin `CLOSE`) intenta resolver | `FORBIDDEN` |
| `SUP-BE-14` | M (moderator sin `support`) | `FORBIDDEN` en toda la cola; y S1 no ve **ningún** contexto de moderación |
| `SUP-BE-15` | S1 con `VIEW` intenta responder | `FORBIDDEN` |
| `SUP-BE-16` | Serialización de la cola | sin `email`, `usernameSnapshot`, `assignedTo`, `internalPriority`, `disposition`, notas |
| `SUP-BE-17` | Serialización del hilo | cero mensajes con `visibility='internal'` |
| `SUP-BE-18` | Cuerpo de toda notificación | sin asunto, categoría, urgencia ni texto |
| `SUP-BE-19` | Ticket creado desde `?relacion=denuncia:<id>` | contiene el id y **no** el texto de la denuncia (fixture centinela) |
| `SUP-BE-20` | Preferencia `support.inApp = false` | ni fila ni incremento de no leídas |
| `SUP-BE-21` | Revocar membresía de S1 | la siguiente petición falla; sin sesión con permisos «de antes» |
| `SUP-BE-22` | `staff_memberships` vacío | toda la consola `FORBIDDEN`; no hay rol por defecto |

`SUP-BE-02`, `SUP-BE-09`, `SUP-BE-11`, `SUP-BE-14` y `SUP-BE-22` son los que un backend apresurado rompería primero.

---

## §10 · Lo que este handoff no decide

- **No propone esquema**, nombres de tablas, columnas, RPC, políticas ni índices. Eso es diseño de Agent 2 con su propio gate.
- **No reabre** categorías, estados, eventos ni retención: están cerrados en el contrato de producto.
- **No decide** `S-01` (canal para quien no puede iniciar sesión); si el owner lo abre, este handoff cambia en §3.1 y §4.
- **No autoriza** activar nada: el manifiesto sigue en `available: false` hasta que exista certificación con evidencia.

**STOP. NO SQL. NO Production. NO deploy.**
