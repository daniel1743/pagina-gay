# V2 · ESPECIFICACIÓN DE OPERACIONES DE SOPORTE (STAFF) — R1

**Modo:** `PRODUCT / OPERATIONS / DESIGN_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`
**Precedentes cerrados:** `V2_SUPPORT_TICKETS_UX_SPEC_READY` · `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_READY` · `V2_SUPPORT_NOTIFICATIONS_OWNER_DECISIONS_READY` · `V2_SUPPORT_TICKETS_IMPLEMENTATION_REQUIREMENTS_READY`
**Hermano:** `V2_SUPPORT_STAFF_ACCEPTANCE_MATRIX_R1.md`

> **No se reabre ninguna decisión anterior.** OD-S1…OD-S8 siguen fijas.
>
> **AUTORIDAD CERRADA:** `STAFF_AUTHORITY_DECISIONS_CLOSED` (AUTH-1, AUTH-2, AUTH-3). Ver §0.
>
> **No se implementa nada.** Sin frontend, sin backend, sin SQL, sin Supabase, sin deploy, sin tocar contratos. Esto define cómo trabaja el equipo interno; la UI del usuario ya está especificada en otro documento.

---

# 0 · Autoridad: decisiones cerradas

## 0.1 Las tres decisiones

| ID | Decisión | Estado |
|---|---|---|
| **AUTH-1** | `staff_memberships` es la **autoridad canónica** de staff en V2. `profiles.role` queda como **legado/transición** y **no** será la autoridad final. | **CERRADA** |
| **AUTH-2** | Sólo una autoridad administrativa de máximo nivel, controlada por owner/admin autorizado, puede conceder o revocar membresías. Un miembro de soporte o un moderador **no puede** conceder ni promover. Grant y revoke **auditados server-side**. | **CERRADA** |
| **AUTH-3** | Acceso a soporte **no** implica acceso a moderación. Soporte queda aislado de moderación general, rewards, eventos y demás facultades. `is_admin_user()` puede existir durante la coexistencia, pero **no es la autoridad final** de la consola de soporte V2. | **CERRADA** |

## 0.2 Lo que sigue siendo cierto

**`staff_memberships` no existe físicamente.** La decisión de AUTH-1 fija el destino, no crea el sustrato. Hoy el proyecto sólo tiene `profiles.role in ('user','moderator','admin')` + `is_admin_user()` (`202608270001_identity_profiles.sql:20` · `202608270004_rls_storage_realtime.sql:21-33`): binario, sin ámbitos, y la misma llave que abre moderación, recompensas y eventos.

Su diseño y su implementación son **responsabilidad exclusiva de Agent 2**. Este documento no los define, no los anticipa y no los suple.

## 0.3 Consecuencia

§5 ya no describe «dos caminos posibles». Describe **un destino** (§5.4) y **una transición acotada** (§5.5). Todo lo demás de este documento —cola, acciones, notas, triage, auditoría— es independiente del sustrato y no cambia.

---

# 1 · Cola de soporte

## 1.1 Campos

| FIELD | PURPOSE | STAFF_VISIBLE | SORTABLE | FILTERABLE |
|---|---|---|---|---|
| `reference` | Nombrar el caso en conversación y en logs sin exponer el id | ✔ | ✗ | ✔ (exacta) |
| `subject` | Vistazo para decidir si se abre | ✔ | ✗ | ✔ (texto) |
| `status` | Estado del caso | ✔ | ✔ | ✔ |
| `category` | Puerta de entrada (`cuenta`·`app`·`otro`) | ✔ | ✔ | ✔ |
| `topic` | Subtema, si lo hay | ✔ | ✗ | ✔ |
| `urgency` | Lo que **declaró el usuario** | ✔ | ✔ | ✔ |
| `awaitingStaff` | Si el caso espera al equipo | ✔ | ✔ | ✔ |
| `lastActivityAt` | Orden por defecto de la cola | ✔ | ✔ (default) | ✔ (rango) |
| `createdAt` | Antigüedad real del caso | ✔ | ✔ | ✔ (rango) |
| `assignedTo` | Quién lo tiene | ✔ (alias interno) | ✔ | ✔ (mío · sin asignar · cualquiera) |
| `internalPriority` | Prioridad del equipo | ✔ | ✔ | ✔ |
| `disposition` | Clasificación interna (incluye `spam`) | ✔ | ✗ | ✔ |
| `authorHandle` | Identidad del autor para reconocer reincidencias | ✔ (alias) | ✗ | ✔ |
| `relatedReportRef` | Que el caso viene de una denuncia | ✔ (referencia) | ✗ | ✔ (sí/no) |
| `messageCount` | Tamaño del hilo | ✔ | ✔ | ✗ |
| `email` | — | **✗** | — | — |
| `usernameSnapshot` | — | **✗** | — | — |
| `attachments` | — | **✗** (no existen en P0) | — | — |

## 1.2 `awaitingStaff` — y por qué **no** hay unread interno

El encargo pregunta «unread interno si realmente hace falta». **No hace falta, y conviene no crearlo.**

Un contador de no leídos por miembro del equipo es estado por-persona sobre un objeto compartido: exige una fila por (ticket, staff), se desincroniza en cuanto dos personas miran el mismo caso y no responde a la pregunta que el equipo realmente se hace en la cola, que es *«¿esto espera a alguien de nuestro lado?»*.

`awaitingStaff` responde eso sin estado por-persona y se deriva de datos que ya están:

```
awaitingStaff = (status = 'recibido')
             or (último mensaje external es de authorKind 'user')
```

Es determinista, idéntica para todo el equipo, y no puede quedar «leída» por error de una persona mientras las demás siguen sin verla.

## 1.3 Lo que la cola no muestra

- **`email` y `usernameSnapshot`.** Existen en el sustrato legacy (`202608270018_tickets.sql:6-7`) y son un snapshot de PII. En la cola no aportan nada que el alias no dé; si alguna vez hacen falta, se piden en el detalle con una razón, no se listan por defecto.
- **Contenido del hilo.** La cola lista casos; el texto se lee al abrir.
- **Adjuntos.** No existen en P0 (OD-S3).

---

# 2 · Acciones del equipo

## 2.0 Regla que ordena todas las acciones

**Ninguna acción cambia lo que ve el usuario sin que él pueda saberlo.** Un cambio de estado silencioso produce un ticket que dice «Esperando tu respuesta» sin que nadie haya escrito nada. Por eso `esperando_usuario` y `en_revision` **no son acciones**: son efectos de §2.5 y §2.7.

## 2.1 `assign` / `claim`

| | |
|---|---|
| **PRECONDITION** | Capacidad `SUPPORT_HANDLE` · el destino es staff vigente · el ticket no está `cerrado` |
| **RESULTING_STATE** | Sin cambio de estado. `assignedTo` = destino (`claim` es `assign` con destino = uno mismo) |
| **USER_VISIBLE_EFFECT** | **Ninguno.** El usuario no sabe quién lo atiende, y no debe saberlo: nombrar a una persona crea expectativa de disponibilidad |
| **NOTIFICATION_EFFECT** | **Ninguna** |
| **AUDIT_REQUIREMENT** | `action='assign'`, actor, `metadata={from, to}` |

## 2.2 `unassign`

| | |
|---|---|
| **PRECONDITION** | `SUPPORT_HANDLE` · el ticket tiene asignado |
| **RESULTING_STATE** | `assignedTo = null`. Estado sin cambio |
| **USER_VISIBLE_EFFECT** | Ninguno |
| **NOTIFICATION_EFFECT** | Ninguna |
| **AUDIT_REQUIREMENT** | `action='unassign'`, actor, `metadata={from}` |

## 2.3 `internalNote`

| | |
|---|---|
| **PRECONDITION** | `SUPPORT_HANDLE` · cuerpo no vacío |
| **RESULTING_STATE** | Sin cambio. Se añade una nota al hilo interno |
| **USER_VISIBLE_EFFECT** | **Ninguno, nunca.** No viaja al cliente en ninguna lectura (§3) |
| **NOTIFICATION_EFFECT** | Ninguna |
| **AUDIT_REQUIREMENT** | `action='note'`, actor, referencia de la nota. **Sin el cuerpo en `metadata`** |

## 2.4 `setDisposition`

| | |
|---|---|
| **PRECONDITION** | `SUPPORT_CLOSE` · valor ∈ disposiciones conocidas |
| **RESULTING_STATE** | Sin cambio de estado. `disposition` cambia |
| **USER_VISIBLE_EFFECT** | **Ninguno.** `spam` no se revela jamás (§4.4) |
| **NOTIFICATION_EFFECT** | Ninguna |
| **AUDIT_REQUIREMENT** | `action='disposition'`, actor, `metadata={from, to}` |

## 2.5 `staffReply`

| | |
|---|---|
| **PRECONDITION** | `SUPPORT_HANDLE` · cuerpo no vacío · ticket no `cerrado` |
| **RESULTING_STATE** | `expectsUserReply=true` → `esperando_usuario` · `false` → `en_revision`. **Ningún otro cambio de estado en esta acción** |
| **USER_VISIBLE_EFFECT** | El mensaje aparece en el hilo como `authorKind='support'`, con alias del equipo — **nunca con el nombre de la persona** |
| **NOTIFICATION_EFFECT** | **`support_ticket_reply`**, exactamente una. Lleva `messageId` para el ancla |
| **AUDIT_REQUIREMENT** | `action='reply'`, actor, referencia del mensaje, `metadata={statusFrom, statusTo}` |

## 2.6 `staffResolve`

| | |
|---|---|
| **PRECONDITION** | `SUPPORT_CLOSE` · ticket abierto |
| **RESULTING_STATE** | `resuelto` + `resolvedBy`/`resolvedAt` |
| **USER_VISIBLE_EFFECT** | El estado pasa a «Resuelto». El usuario puede responder y el caso vuelve a `en_revision` |
| **NOTIFICATION_EFFECT** | Con `note` → **`support_ticket_reply`** (la nota es un mensaje) · sin `note` → **`support_ticket_resolved`**. **Una sola** |
| **AUDIT_REQUIREMENT** | `action='resolve'`, actor, `metadata={statusFrom, hadNote}` |

## 2.7 `staffClose`

| | |
|---|---|
| **PRECONDITION** | `SUPPORT_CLOSE` · ticket no `cerrado` |
| **RESULTING_STATE** | `cerrado` (terminal en P0, OD-S4) |
| **USER_VISIBLE_EFFECT** | Estado «Cerrado». El compositor desaparece. **Sin motivo visible cuando la disposición es `spam`** |
| **NOTIFICATION_EFFECT** | Si la acción lleva mensaje → `support_ticket_reply` · si no → **`support_ticket_closed`**. `disposition` **nunca** aparece en la notificación |
| **AUDIT_REQUIREMENT** | `action='close'`, actor, `metadata={statusFrom, disposition}` |

## 2.8 Efectos de estado (no son acciones)

| Efecto | Se produce por | ¿Notifica? |
|---|---|---|
| → `en_revision` | `staffReply(expectsUserReply=false)` · respuesta del usuario desde `esperando_usuario` o `resuelto` | Sólo la acción que lo causa |
| → `esperando_usuario` | `staffReply(expectsUserReply=true)` **y sólo así** | `support_ticket_reply`, por la acción |
| → `resuelto` | `staffResolve` | Sí (§2.6) |
| → `cerrado` | `staffClose` · `closeTicket` del usuario | Sí (§2.7) / no (acción propia) |

**No existe «cambiar estado» como acción suelta.** Si el equipo necesita un cambio de estado sin mensaje, es una decisión nueva, no un hueco de esta spec.

## 2.9 Derivar a Report — no es una acción

§4 lo explica: derivar es **responder + cerrar con disposición**, nunca crear una denuncia automáticamente. No hay operación nueva.

---

# 3 · Notas internas

## 3.1 Qué son

Texto que el equipo se deja a sí mismo sobre un caso: contexto, comprobaciones hechas, sospecha de abuso, qué falta por verificar. **No es comunicación con el usuario.**

## 3.2 Quién las ve

Sólo quien tenga `SUPPORT_VIEW`. Ni el autor del ticket, ni un miembro del equipo sin esa capacidad, ni ninguna superficie de cliente.

## 3.3 Diferencia con `staffReply`

| | `internalNote` | `staffReply` |
|---|---|---|
| Destinatario | El equipo | El usuario |
| Estado | No lo cambia | Lo cambia a `en_revision` o `esperando_usuario` |
| Notifica | No | Sí, siempre |
| Viaja al cliente | **Nunca** | Sí |
| Se puede deshacer | No | No |

**Y una prohibición concreta:** no existe «convertir nota en respuesta» ni al revés. Un atajo así convierte un borrador privado en un mensaje enviado con un clic, y ahí es donde se filtran las notas que dicen «este usuario parece un troll».

## 3.4 Nunca viajan al cliente

No es una convención de UI: es una regla de proyección. Las lecturas del cliente (`support.getTicket`) filtran `visibility='external'` **en el servidor** y el campo `visibility` no viaja. Una nota no aparece en el hilo del usuario ni por error de render, porque el cliente nunca la recibe.

**Hallazgo del sustrato que refuerza esto:** en el esquema legacy, la política de inserción de `ticket_messages` fuerza `message_type='external'` para todo el mundo (`202608270018_tickets.sql:63`), de modo que **nadie puede escribir una nota interna por la vía normal**. La nota necesita una vía privilegiada propia. No es un inconveniente: es exactamente la separación que se quiere, y hay que construirla a propósito en lugar de heredarla por accidente.

## 3.5 Si una nota menciona datos sensibles

Tres reglas:

1. **Ninguna credencial en una nota.** Ni contraseñas, ni códigos, ni tokens — ni siquiera «para probarlo». Si hizo falta un dato así para diagnosticar, se escribe *que* se verificó, no *qué* se verificó.
2. **Una nota puede contener PII; un `metadata` de auditoría, no.** La auditoría registra la referencia de la nota, nunca su cuerpo (§6.3). Así una nota es un único lugar del que preocuparse, no dos.
3. **Las notas no se exportan.** Ni a CSV, ni a informes, ni a herramientas externas. Si algún día hace falta, es una decisión con su propia revisión de privacidad.

**Retención:** la misma que el ticket (OD-S2, 12 meses objetivo). Este documento **no crea una decisión de retención nueva** y no promete purga automática.

---

# 4 · Triage y seguridad

## 4.1 Denuncia ≠ ticket — sin cambios

Se mantiene tal cual: el acoso y la conducta van por `safety.report`; soporte no es un canal de denuncia y una denuncia no se convierte en ticket. Lo único nuevo aquí es **cómo actúa una persona del equipo cuando el caso llega mal encaminado**.

## 4.2 Derivar a Report

**No se crea una denuncia automáticamente.** Duplicar el caso sin el consentimiento de la víctima decide por ella, la expone a un proceso que no pidió y ensucia el registro de denuncias con material que nadie revisó como tal.

El procedimiento correcto:

1. `staffReply` explicando que ese asunto se gestiona por el flujo de denuncia, con el nombre exacto de dónde encontrarlo.
2. `staffClose` con disposición `redirected_report`.
3. **Nada del contenido del ticket se copia** a ningún sitio. Si el usuario decide denunciar, empezará él.

## 4.3 Cuándo hacer qué

| Situación | Responder | Resolver | Cerrar | Derivar | Disposición |
|---|---|---|---|---|---|
| Pregunta con respuesta | ✔ | ✔ | — | — | `answered` |
| Necesita un dato del usuario | ✔ (`expectsUserReply=true`) | — | — | — | `pending_info` |
| Problema arreglado | ✔ | ✔ | — | — | `resolved` |
| El usuario confirma que se arregló | — | ✔ | — | — | `resolved` |
| Asunto de conducta o acoso | ✔ (guía) | — | ✔ | **Sí** | `redirected_report` |
| Cuenta comprometida | ✔ (`expectsUserReply=true`) | — | — | — | `security` |
| Spam o prueba evidente | — | — | ✔ | — | `spam` |
| Duplicado de un caso abierto | ✔ (señalando el original) | — | ✔ | — | `duplicate` |
| Sin respuesta tras un intento | — | — | ✔ | — | `no_response` |

**`urgency` no selecciona la fila.** Es lo que declaró el usuario; la prioridad del equipo es `internalPriority`. Si ambas coincidieran siempre, una sobraría.

## 4.4 Disposiciones internas no se revelan

`spam`, `duplicate`, `no_response`, `redirected_report` no aparecen en la UI del usuario, ni en la notificación, ni en el hilo. El usuario ve `cerrado`. **Ni siquiera el copy de cierre cambia según la disposición**: si dijera «cerrado por duplicado», revelaría la existencia de otro caso, que puede ser de otra persona.

## 4.5 Sin SLA — recordatorio operativo

Ninguna pantalla del equipo muestra ni promete plazos. `awaitingStaff` ordena el trabajo; no es una promesa de respuesta. Vale igual para la consola: si la cola muestra «lleva 3 días esperando», es información interna, no un compromiso.

---

# 5 · Autoridad

## 5.1 Lo que hay hoy

`is_admin_user()` = `profiles.role in ('admin','moderator')` (`202608270004:21-33`). Binario, sin ámbitos, y **compartido con todo lo demás**: quien entra a la cola de soporte entra también a moderación, recompensas y eventos con la misma llave.

Eso es precisamente el problema que cierra AUTH-3: no crear un sistema paralelo, sino **nombrar capacidades** para que el sustrato de destino pueda expresarlas sin arrastrar el resto.

## 5.2 Capacidades P0 — aprobadas

| CAPACIDAD | Permite | No permite |
|---|---|---|
| `SUPPORT_VIEW` | Leer cola y detalle autorizado, incluidas las notas internas | Escribir nada |
| `SUPPORT_HANDLE` | `claim`/`assign` · `staffReply` · `internalNote` · la transición operativa entre `en_revision` y `esperando_usuario` | Resolver, cerrar, disponer |
| `SUPPORT_CLOSE` | `staffResolve` · `staffClose` · `setDisposition` | — |

## 5.3 Agrupación — ratificada

- **`SUPPORT_HANDLE` es la unión** de asignar, responder y anotar. Asignar no lo ve nadie y responder es reversible en la práctica; juntas describen «trabajar el caso» y separarlas no protege de nada real.
- **`SUPPORT_CLOSE` no queda obligatoriamente agrupada con `SUPPORT_HANDLE`.** Es terminal, dispara una notificación y decide la disposición. Un miembro puede trabajar casos sin poder cerrarlos; ésa es la configuración por defecto razonable.
- **`SUPPORT_VIEW` no se agrupa con escritura.** Es la capacidad que más gente debe tener y la que menos daño hace.

**Resultado: 3 capacidades** — `VIEW` · `HANDLE` · `CLOSE`.

**Nota de lectura sobre `SUPPORT_HANDLE`:** la capacidad nombra la transición `en_revision` ↔ `esperando_usuario`, y el mecanismo P0 sigue siendo `staffReply(expectsUserReply)`. El motivo es E-03: un cambio a «Esperando tu respuesta» sin mensaje deja al usuario mirando un estado que miente. Si el owner quiso decir que debe existir una **acción suelta** de cambio de estado, contradice E-03 y hay que decirlo explícitamente; no se ha supuesto.

## 5.4 Destino canónico — `staff_memberships`

Autoridad única de staff en V2 (AUTH-1). `scope='support'` vigente concede `SUPPORT_HANDLE` y `SUPPORT_VIEW`; `SUPPORT_CLOSE` se expresa como un ámbito o atributo adicional dentro de la misma membresía. **Cómo exactamente lo modela Agent 2 es diseño suyo, no una decisión de producto pendiente.**

Fail-closed: sin fila vigente, sin capacidades. Sin rol por defecto.

**El sustrato no existe todavía.** Esta sección describe el destino, no un estado del código.

## 5.5 Transición — `profiles.role` durante la coexistencia

`profiles.role` y `is_admin_user()` **pueden seguir existiendo mientras dure la migración**, pero no son la autoridad final de la consola de soporte V2 (AUTH-1 y AUTH-3).

Reglas de la transición:

1. **El mapeo es explícito y marcado como temporal.** No se hereda por omisión ni se deduce en tiempo de ejecución de forma implícita.
2. **No concede por sí solo `SUPPORT_*`.** Durante la coexistencia puede servir para derivar una membresía, pero la capacidad se resuelve desde la pertenencia, no desde el rol.
3. **Es reversible.** Retirar el mapeo no debe dejar a nadie con acceso residual.
4. **No arrastra moderación.** Que alguien tenga `admin` en legacy no lo convierte en autoridad de soporte, ni al revés (AUTH-3).

## 5.6 Quién concede — cerrado (AUTH-2)

- **Sólo una autoridad administrativa de máximo nivel**, controlada por el owner o por un admin autorizado.
- **Un miembro de soporte o un moderador no puede** conceder membresías, promover a otro usuario ni ampliarse a sí mismo.
- **Grant y revoke quedan auditados server-side** (§6).
- La consola de soporte **no** es un lugar donde se administran permisos.

## 5.7 Aislamiento — cerrado (AUTH-3)

`SUPPORT_*` no implica moderación, rewards, eventos ni ninguna otra facultad administrativa. Un mismo actor puede tener ambos, pero **por dos pertenencias distintas**, no por una llave compartida. Mientras `is_admin_user()` exista, su uso en la consola de soporte es transitorio y nunca la autoridad final.

## 5.8 Lo que esta sección no hace

No modifica backend, no crea tablas y no diseña `staff_memberships`: eso es de Agent 2. La pregunta «¿quién nombra staff?» ya no está abierta — AUTH-2 la cerró.

---

# 6 · Auditoría

## 6.1 Qué debe dejar rastro

| Acción | Se registra |
|---|---|
| `assign` / `claim` / `unassign` | Actor, destino, anterior y nuevo |
| `staffReply` | Actor, id del mensaje, estado anterior y nuevo |
| `internalNote` | Actor, id de la nota — **sin el cuerpo** |
| `setDisposition` | Actor, anterior y nuevo |
| `staffResolve` | Actor, estado anterior, si hubo nota |
| `staffClose` | Actor, estado anterior, disposición |

**El sustrato ya tiene la forma:** `ticket_logs(actor_id, action, metadata jsonb, created_at)` (`202608270018_tickets.sql:39-46`), con lectura restringida a administración (`:59-60`). No hay que inventar un modelo de auditoría; hay que llenarlo.

### 6.1b Cambios de pertenencia (AUTH-2)

| Acción | Se registra |
|---|---|
| `grant` de membresía | Actor que concede, destinatario, ámbito, motivo |
| `revoke` de membresía | Actor que revoca, destinatario, ámbito, motivo |
| Intento de concesión no autorizado | Actor, acción intentada, resultado `FORBIDDEN` |

El rastro de pertenencia **no vive en `ticket_logs`**: pertenece al sustrato de autoridad que diseñe Agent 2. Lo que esta spec exige es que exista, que sea server-side, que registre quién concede y que no pueda escribir en él un miembro de soporte.

## 6.2 Reglas

1. **Append-only.** No se actualiza ni se borra una fila de auditoría. Un rastro editable no es un rastro.
2. **Toda acción que cambia algo deja fila.** Si una acción no deja rastro, no debería existir.
3. **El actor se registra siempre** y no puede ser nulo.
4. **Se registra el estado anterior y el nuevo**, no sólo el nuevo. Sin el «antes» no se puede reconstruir qué pasó.

## 6.3 Lo que la auditoría no guarda

- **El cuerpo de una nota interna.** Ya vive en la nota; duplicarlo crea dos copias que divergen en la retención.
- **El cuerpo de una respuesta.** Basta la referencia al mensaje.
- **PII del usuario.** El id basta. Nada de email ni alias snapshot.
- **El contenido de una denuncia.** Ni por referencia transitiva.

## 6.4 No es un timeline del usuario

La auditoría **no se expone como historial en la UI del usuario**, ni resumida, ni en «actividad del caso». El usuario ve su hilo y el estado; el rastro interno es del equipo. Mezclarlos convertiría cada cambio de prioridad interna en información pública.

---

# 7 · Resumen

| | |
|---|---|
| Campos de cola | 15 visibles, 3 excluidos |
| Acciones | 7 (`assign`, `unassign`, `internalNote`, `setDisposition`, `staffReply`, `staffResolve`, `staffClose`) |
| Efectos de estado | 2, sin acción propia |
| Capacidades | 3 (`VIEW` · `HANDLE` · `CLOSE`) |
| Decisiones de autoridad | **3 cerradas** (`AUTH-1`, `AUTH-2`, `AUTH-3`) |
| Disposiciones | 8 |
| Eventos de notificación | 3, ya cerrados |

**La regla que hay que recordar:** el equipo puede cambiar mucho sin que el usuario lo vea —asignación, prioridad, disposición, notas— y sólo tres cosas cruzan la frontera: **un mensaje, un estado terminal y una notificación**.

---

# 8 · Veredicto

`V2_SUPPORT_STAFF_OPERATIONS_SPEC_READY`

Cola, 7 acciones con semántica cerrada, notas internas, criterios de derivación a Report, 3 capacidades y 4 reglas de auditoría. **Sin implementación, sin SQL, sin Supabase, sin deploy, sin contratos modificados y sin reabrir ninguna decisión anterior.**

**`STAFF_AUTHORITY_DECISIONS_CLOSED`** — `AUTH-1` (`staff_memberships` como autoridad canónica), `AUTH-2` (sólo la máxima autoridad concede, auditado) y `AUTH-3` (soporte aislado de moderación, rewards y eventos) quedan cerradas y registradas en §0 y §5.

Corrección de premisa conservada: `staff_memberships` **no existe físicamente todavía**. Su diseño e implementación son de Agent 2. Este documento fija el destino y no finge el sustrato.
