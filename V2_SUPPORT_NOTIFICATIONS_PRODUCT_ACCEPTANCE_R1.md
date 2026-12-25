# V2 · SOPORTE Y NOTIFICACIONES — PRODUCTO Y CRITERIOS DE ACEPTACIÓN (R1)

**Modo:** `PRODUCT / ACCEPTANCE / DESIGN_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`
**Base:** `v2-integration/approved` · contrato `2.0.0-design.2`
**Parte de:** `V2_SUPPORT_TICKETS_UX_SPEC_READY` (spec de UX) y `V2_NOTIFICATIONS_END_TO_END_AUDIT_READY` (auditoría del sistema de notificaciones).
**Entregables hermanos:** `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md` · `V2_SUPPORT_NOTIFICATION_E2E_MATRIX_R1.md`

> **No se implementa nada.** Sin frontend, sin backend, sin SQL, sin Supabase, sin deploy, sin tocar `src/contracts/**`, sin tocar a Agent 2 ni Agent 3. Este documento fija producto y criterios de aceptación para que Agent 1 y Agent 2 implementen sin ambigüedad.

---

# 0 · Resumen

| Decisión | Resultado |
|---|---|
| Eventos canónicos | **19** (15 existentes + 4 nuevos) |
| Categorías | **8** (7 existentes + `support`) |
| Intents | **9** (7 existentes + `support` + `report`) |
| Eventos de soporte | **3** (`support_ticket_reply`, `support_ticket_resolved`, `support_ticket_closed`) |
| Eventos de denuncia | **1** (`report_status_changed`) |
| Eventos descartados deliberadamente | **5** entradas (7 nombres) |
| Eventos no adoptados | **2** (`private_contact_request`, `private_contact_accepted`) |
| Eventos P0 | **7** |
| Cambios solicitados a la spec de UX | **3** (§1.2, §1.4, §1.9) |

**Regla que gobierna todo el documento: una acción del equipo de soporte produce como máximo una notificación.** No una por evento interno, no una por cambio de estado, no una por mensaje *y* estado.

---

# 1 · Soporte / tickets — producto cerrado

## 1.1 Qué es y qué no es

| | Denuncia (`safety.report`) | Soporte (`support.*`) |
|---|---|---|
| Pregunta | «¿Esto debe revisarse?» | «Necesito ayuda con esto» |
| Objeto | Persona, mensaje, OPIN, comentario, Esencia | Mi cuenta, mi acceso, la app, una política, una sanción |
| Conversación | No | Sí |
| Visibilidad | Autor y moderación | Autor y equipo de soporte |
| Resultado | Acción de moderación | Respuesta, arreglo o explicación |

**Regla dura:** un ticket **nunca** se crea automáticamente desde una denuncia, y una denuncia **nunca** se muestra como un mensaje dentro del hilo. Son colas distintas con visibilidades distintas. La derivación (§1.6) es una acción explícita de la persona.

## 1.2 Categorías

> **Cambio solicitado a la spec de UX.** `V2_SUPPORT_TICKETS_UX_SPEC_R1.md:439` propone ocho categorías planas (`cuenta | privacidad | seguridad | tecnico | moderacion | contenido | pagos | otro`). Se sustituye por **tres categorías y cinco subtemas**, porque (a) el encargo fija `account / app / other`, (b) ocho categorías planas duplican el triage de la misma spec, y (c) `seguridad` aparecía a la vez como categoría y como urgencia — dos campos para decir lo mismo.

```
SupportCategory  = 'cuenta' | 'app' | 'otro'
SupportTopic     = 'privacidad' | 'moderacion' | 'pagos' | 'mi_contenido' | 'otro_mas'   // sólo si category='otro'
```

| Categoría | Puerta del triage | Qué recoge | Qué **no** recoge |
|---|---|---|---|
| `cuenta` | B | Acceso, contraseña, verificación, cuenta comprometida | Conducta de otra persona |
| `app` | C | Fallos, errores, rendimiento, subida de fotos | Opinión sobre el producto |
| `otro` | D | Privacidad, moderación, pagos, contenido propio, cualquier otra cosa | Denuncias |

- **`mi_contenido`** es «por qué se retiró *mi* publicación», una consulta. **`contenido` ajeno que debe revisarse es una denuncia**, no un ticket. La UI lo dice en la puerta A y no ofrece la categoría si la persona describe contenido ajeno dentro de `mi_contenido` — no se detecta automáticamente, pero el copy guía.
- **Seguridad no es categoría.** Es urgencia (§1.3). Una cuenta comprometida es `cuenta` + urgencia `cuenta_comprometida`; mi seguridad personal es `cuenta` o `otro` + urgencia `seguridad`.
- `pagos` se mantiene como subtema **deshabilitado** hasta que exista checkout. No se crea un ticket de pago que nadie puede resolver.
- Las categorías las sirve `support.getRules`. **Cero categorías en el cliente.**

## 1.3 Urgencia

```
SupportUrgency = 'normal' | 'seguridad' | 'cuenta_comprometida'
```

- El usuario **declara un motivo**; no asciende su propia cola. Copy obligatorio bajo el selector: «Marcamos el motivo; el equipo decide la prioridad. No podemos prometer un tiempo de respuesta.»
- Tres opciones cerradas, radio. Nunca texto libre, nunca un botón «URGENTE».
- `cuenta_comprometida` muestra el aviso de protección antes del formulario (§1.5) y nunca pide contraseña ni códigos.

## 1.4 Estados y transiciones

> **Cambio solicitado a la spec de UX.** El estado `spam` del legado (`202608270018_tickets.sql:10`) **no existe como estado de usuario**. Es una disposición interna: si soporte marca un ticket como spam, el autor ve `cerrado` sin motivo. Mostrar «spam» a un usuario es una acusación sin defensa.

```
SupportStatus = 'recibido' | 'en_revision' | 'esperando_usuario' | 'resuelto' | 'cerrado'
```

| Desde | Hacia | Quién | Efecto en hilo | ¿Notifica? |
|---|---|---|---|---|
| — | `recibido` | Usuario crea | Hilo con el mensaje inicial | ❌ Sólo confirmación en pantalla |
| `recibido` | `en_revision` | Soporte abre | Aviso de sistema opcional | ❌ Ninguno |
| `recibido`/`en_revision` | `esperando_usuario` | Soporte pide información | Aviso de sistema + mensaje | ✅ Una sola: `support_ticket_reply` |
| `recibido`/`en_revision` | `resuelto` | Soporte resuelve | Aviso de sistema | ✅ `support_ticket_resolved` si **no** hay mensaje; si hay mensaje, la notificación es `support_ticket_reply` |
| cualquiera salvo `cerrado` | `cerrado` | Soporte cierra | Hilo en lectura | ✅ `support_ticket_closed` si **no** hay mensaje |
| `esperando_usuario` | `en_revision` | Usuario responde | Su mensaje | ❌ Acción propia |
| `resuelto` | `en_revision` | Usuario responde | Su mensaje | ❌ Acción propia |
| `resuelto` | `cerrado` | Usuario cierra | Hilo en lectura | ❌ Acción propia |
| `cerrado` | — | — | Terminal en P0 | — |

**Regla de precedencia (una acción, una notificación):**

1. Si la acción de soporte incluye un mensaje externo → `support_ticket_reply`, **cualquiera** que sea el estado que también cambie.
2. Si la acción es sólo un cambio de estado → el evento del estado (`support_ticket_resolved` / `support_ticket_closed`).
3. Si la acción no cambia lo que el usuario ve (reasignar agente, cambiar prioridad interna, añadir nota interna, cambiar etiqueta) → **ninguna notificación**.

Esto elimina por diseño el doble aviso «respondió» + «resuelto» por una sola acción, que es el patrón de spam más probable en soporte.

## 1.5 Creación

| Criterio | Definición |
|---|---|
| Entrada | `/soporte/nuevo` (desde el listado o desde el triage) |
| Campos obligatorios | Asunto (1–160) · Descripción · Urgencia |
| Campos condicionales | Subtema (sólo si `otro`) · Referencia opcional |
| Validación | Longitudes y límites desde `support.getRules`; botón deshabilitado hasta válido; sin reglas inventadas en cliente |
| Idempotencia | `clientMutationId` estable por payload; reintento no crea duplicado |
| Duplicado | Si el servidor ve un ticket casi idéntico reciente, responde con el existente y la UI muestra «Ya recibimos una solicitud muy parecida» con enlace. **No** se crea otro |
| Límites | Máximo de tickets abiertos y cooldown desde `support.getRules`; al alcanzarlo, mensaje explicativo con enlace al ticket abierto, no un error genérico |
| Éxito | Pantalla de recibo (§1.11, S5) con referencia corta y estado «Recibido» |
| Fallo | `FormAlert`; **el texto se conserva íntegro**; reintento con el mismo `clientMutationId` |
| Cambio de sesión | `SESSION_CHANGED` → el borrador se descarta; nunca se muestra a otra cuenta |
| Aviso de seguridad | Persistente arriba del formulario: «No compartas contraseñas ni códigos. El equipo nunca te los pedirá.» |
| **No notifica** | Crear un ticket es una acción propia; el recibo es de pantalla |

## 1.6 Actualización y respuesta

- El compositor está disponible en `recibido`, `en_revision` y `esperando_usuario`, y también en `resuelto` (responder lo reabre a `en_revision`).
- En `cerrado` no hay compositor: «Esta solicitud está cerrada» + «Abrir una nueva».
- La respuesta del usuario se renderiza como texto plano; no se interpreta HTML ni markdown.
- Respuesta del usuario **no** notifica a nadie en el alcance de este documento (no hay notificaciones de agente en P0).
- **Derivación desde denuncia (F8):** tras `Denuncia recibida · {id}` en `SafetyActions.tsx:16` aparece un enlace secundario «Necesito contar algo más o seguir mi caso» que abre `/soporte/nuevo?relacion=denuncia:{id}` con `category='otro'`, `topic='moderacion'` y la referencia prefijada. El ticket **no** copia ni muestra el contenido de la denuncia: guarda sólo el id opaco.

## 1.7 Cierre

- Cierra el usuario cuando quiera (`support.closeTicket`, `canClose`), con confirmación: «Si cierras, el equipo deja de revisarla.»
- Cierra soporte desde su consola; **no** hay acción de cierre en la UI del usuario para ese caso.
- `cerrado` es terminal en P0: hilo en lectura, sin compositor, con «Abrir una nueva solicitud».
- **No hay auto-cierre.** No existe política aprobada; la UI no lo insinúa ni cuenta atrás.

## 1.8 Reapertura

**Fuera de P0. No se especifica `support.reopenTicket`.**

Motivo: sin una ventana aprobada por el owner, reabrir convierte el estado `cerrado` en mentira y crea dos caminos para el mismo caso (reabrir vs. crear otro). Mientras no exista: crear una solicitud nueva es la vía, y la UI lo dice sin dramatizar.

Si se aprueba más adelante, la forma mínima es `cerrado → en_revision` dentro de una ventana (p. ej. 14 días) y **sin notificación**, porque es acción propia.

## 1.9 Ownership y autorización

> **Cambio solicitado a la spec de UX.** La spec define `author: 'user' | 'support' | 'system'` para mensajes. Se mantiene, pero se añade la regla de que **el autor del ticket es inmutable** y **la asignación interna nunca se expone**.

| Aspecto | Regla |
|---|---|
| Autor | El creador, inmutable. Ni transferencia ni cesión |
| Lectura | Sólo el autor y el equipo de soporte. Verificado **en servidor**, no ocultando botones |
| Escritura | Sólo el autor responde; sólo soporte cambia estado interno además de responder |
| Asignación | Interna (`assigned_to` del legado). **No** viaja al cliente |
| Notas internas | **No** viajan al cliente. El modelo de cliente no tiene el campo |
| Prioridad interna | **No** viaja al cliente. Sólo la urgencia que declaró el usuario |
| Identidad del equipo | Alias y rol («Equipo de soporte»). Nunca correo personal |
| Superficie | `/soporte/**` bajo `_app`, `privateHead` (noindex), ids opacos. Sin URL compartible |
| Invitados | Sin sesión no hay tickets: `AUTH_REQUIRED` |

## 1.10 Vista de lista

- `/soporte`: solicitudes propias, más recientes por **última actividad** (no por creación).
- Cada fila: referencia (`#A7K2`), asunto, estado con **texto** (el color nunca es la única señal), última actividad relativa.
- Paginación por cursor; «Ver más» al final. Sin scroll infinito.
- Orden estable ante empates de `lastActivityAt` (desempate por `id`), para que la paginación no repita ni salte filas.
- Indicador de actividad nueva por ticket (`unreadForUser`) cuando hay mensaje posterior a la última visita — distinto del contador global de notificaciones (§4.3).
- Sin buscador, sin filtros por estado, sin tabla, sin selección múltiple. El volumen no lo justifica.

## 1.11 Detalle

- Cabecera: referencia, asunto, estado, última actividad.
- Hilo: mensajes del usuario a la derecha (`bg-brand-soft`), del equipo a la izquierda (`bg-surface-muted`), avisos de sistema centrados sin burbuja.
- Sin avatares de personal, sin campos internos, sin notas.
- Compositor al final; sticky en móvil, al final del `Card` en escritorio.
- Acción secundaria en `⋯`: «Cerrar solicitud» sólo si `canClose`, con `ConfirmDialog`.
- Estados terminales según §1.7.
- Abrir el hilo marca como leídas las notificaciones de ese ticket y limpia `unreadForUser`.

## 1.12 Estados de pantalla

| Estado | Qué se muestra | Regla |
|---|---|---|
| **Empty** | «No tienes solicitudes» / «Cuando escribas al equipo de soporte, verás aquí el estado y las respuestas.» + «Nueva solicitud» | Sólo con backend certificado |
| **Loading** | Tres `SkeletonRow` | Sin salto de layout |
| **Error** | `failureView` con «Reintentar» si es reintentable | Mensaje del puerto, no inventado |
| **Offline** | `StatePanel kind="offline"`; el borrador no se pierde | Sólo en el formulario |
| **Pendiente de backend** | «Muy pronto disponible» / «Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.» | `BACKEND_NOT_READY`; sin botón de creación |
| **Prohibido / sin sesión** | `StatePanel kind="permission"` | Nunca un formulario vacío |

## 1.13 Copy

**Permitido:** declarar estado y hechos. «Recibido», «En revisión», «Esperando tu respuesta», «Resuelto», «Cerrado», «Última actividad: hace 2 h», «El equipo todavía no ha respondido».

**Prohibido, sin excepciones:**

- Cualquier plazo: «24 horas», «en breve», «respuesta inmediata», «te responderemos pronto», «normalmente tardamos…».
- Cualquier promesa de resultado: «lo solucionaremos», «vamos a eliminar esa cuenta».
- Pedir contraseña, códigos de verificación, documento de identidad o datos de pago.
- Confirmar una sanción a terceros o revelar la identidad de quien denunció.
- Lenguaje de marketing y confeti en el recibo.

**Sí se puede decir** lo que es cierto aunque no guste: «No podemos prometer un tiempo de respuesta.»

## 1.14 SLA

**No existe SLA.** No hay horario, equipo ni compromiso aprobados, así que no se escribe ni se insinúa ninguno. La UI muestra **estado** y **última actividad**; nunca una estimación, ni una barra de progreso, ni «posición en la cola».

---

# 2 · Taxonomía de notificaciones

## 2.1 Qué se convierte en evento y qué no

Un suceso se convierte en evento de notificación sólo si cumple **las tres**:

1. **Ocurre sin que el usuario esté mirando.** Si es consecuencia de su propia acción, no se notifica.
2. **Tiene un destino real** al que abrir (`intent` no vacío o `none` deliberado).
3. **Aporta algo que el usuario no sabría de otro modo.** Si la pantalla ya lo muestra de forma inmediata, la notificación es ruido.

Aplicado a soporte:

| Suceso | ¿Evento? | Por qué |
|---|---|---|
| Usuario crea ticket | ❌ `ticket_created` **no existe** | Acción propia + recibo en pantalla |
| Cualquier cambio interno | ❌ `ticket_updated` **no existe** | El usuario no ve un cambio que no le afecta; un evento genérico obliga a inventar copy vago |
| Soporte pide información | ❌ `needs_info` **no existe** | Siempre acompaña a un mensaje. Sería la segunda notificación del mismo hecho: se colapsa en `support_ticket_reply` |
| Soporte responde | ✅ `support_ticket_reply` | Ocurre sin el usuario; hay mensaje nuevo |
| Soporte resuelve sin mensaje | ✅ `support_ticket_resolved` | Cambio de estado con significado para el usuario |
| Soporte cierra sin mensaje | ✅ `support_ticket_closed` | Cambio terminal; sin aviso, el caso desaparece en silencio |
| Usuario responde o cierra | ❌ | Acción propia |
| Reapertura | ❌ fuera de P0 | §1.8 |

## 2.2 Categorías

```
NotificationCategory = 'messages' | 'private_requests' | 'opin' | 'essences'
                     | 'photo_reveal' | 'album' | 'support' | 'system'
```

- **`support` es nueva.** Necesaria para que el usuario pueda silenciar soporte sin silenciar el resto, y para que el centro agrupe.
- **`report_status_changed` va en `system`, no en `support`.** Una denuncia no es una solicitud de ayuda: mezclarlas en la misma categoría reabre la confusión que §1.1 cierra. El volumen es bajo y no justifica una novena categoría. Si el owner prefiere una categoría `safety` propia, es un cambio de una línea en el contrato y ninguna otra consecuencia.
- Las preferencias se expresan **por categoría y por canal** (`inApp` + `push` independientes), nunca por evento: son 19 eventos y crecerán.

## 2.3 Intents

```
NotificationIntent = { kind: 'none' }
  | { kind: 'opin'; postId: ID; commentId: ID | null }
  | { kind: 'conversation'; conversationId: ID }
  | { kind: 'request'; requestId: ID }
  | { kind: 'reveal'; requestId: ID }
  | { kind: 'essence'; essenceId: ID }
  | { kind: 'album'; albumId: ID; profileId: ID }
  | { kind: 'support'; ticketId: ID; messageId: ID | null }     // NUEVO
  | { kind: 'report'; reportId: ID }                            // NUEVO
```

- `support.messageId` permite anclar al mensaje nuevo cuando el destino existe.
- `report` no tiene superficie en V2 hoy (`safety.listOwnReports` sin certificar y sin ruta). Hasta que exista, la clasificación es `BLOCKED_FRONTEND` en la matriz E2E.
- **Nunca una URL, nunca un `link` de texto libre.** El legado navegaba `notification.link` directamente (`SystemNotificationsPanel.jsx:390`); eso es un vector de phishing desde una cuenta admin comprometida y no se reproduce.

## 2.4 Conjunto canónico

**19 eventos**: los 15 del contrato actual más 4 nuevos. El detalle completo —título, cuerpo, copy de push, privacidad y deduplicación— está en `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md`.

| Grupo | Eventos |
|---|---|
| Soporte (nuevo) | `support_ticket_reply`, `support_ticket_resolved`, `support_ticket_closed` |
| Denuncia (nuevo) | `report_status_changed` |
| Privado | `private_message`, `private_request_received`, `private_request_accepted`, `private_request_rejected` |
| OPIN | `opin_comment`, `opin_reply`, `opin_reaction` |
| Esencias | `essence_reply`, `essence_like`, `essence_repost` |
| Foto | `photo_reveal_request`, `photo_reveal_granted`, `photo_reveal_rejected` |
| Álbum | `album_access_changed` |
| Sistema | `system_notification` |

**No adoptados:** `private_contact_request` y `private_contact_accepted`, que el backend legacy emite (`202608270008:93,129`) y el contrato no conoce. No se añaden porque **no hay superficie a la que abrir** un contacto compartido. Requisito compensatorio: el cliente **ignora sin romper** cualquier `event` desconocido (§4.2, AC-N-11).

---

# 3 · Reglas de privacidad de copy

Seis reglas. Se aplican a la vez a in-app y a push; el push es siempre **igual o más restrictivo**.

1. **El contenido privado nunca viaja en la notificación.** Ni el texto de un mensaje privado, ni la descripción de un ticket, ni el motivo de una denuncia, ni el texto introductorio de una solicitud. La notificación dice *qué ocurrió*, nunca *qué se dijo*. El legado no cumplía esto: copiaba 500 caracteres del mensaje (`202608270040:563-568`) y 50 caracteres de la respuesta de soporte (`ticketService.js:758`).
2. **Soporte y denuncia no filtran información sensible.** Nunca el asunto del ticket (puede contener «me han hackeado»), nunca la categoría, nunca el nombre de un denunciado, nunca la identidad de un denunciante, nunca el resultado de una moderación, nunca datos de cuenta. Sólo referencia y estado.
3. **El actor nunca se notifica a sí mismo.** Se aplica en el productor: si `actor = recipient`, no se emite. No se emite y se oculta en la UI — eso seguiría incrementando no leídas.
4. **Un usuario bloqueado no genera señales visibles.** Si A bloqueó a B, ninguna acción de B produce notificación para A: ni comentario, ni reacción, ni solicitud, ni mensaje. Se suprime en el productor o, si el productor no puede saberlo, se filtra **en la proyección de lectura y en el conteo**, no en la pintura. Un contador que sube y baja al abrir la pantalla es peor que no tener contador.
5. **No hay deep-link libre.** Sólo `intent` cerrado. `system_notification` no transporta URLs: usa plantillas y, como máximo, uno de los intents cerrados.
6. **Nada en la pantalla de bloqueo que no se diría en voz alta.** El copy de push (§ matriz) evita alias, asuntos, nombres de álbum y cualquier dato del contenido. El alias se permite in-app porque hay sesión autenticada; en push, no.

---

# 4 · Criterios de aceptación

## 4.1 Soporte (AC-S)

| # | Criterio | Verificación |
|---|---|---|
| AC-S-01 | El triage tiene 4 puertas y **sólo A** lleva a denuncia | Prueba de UI: A no crea ticket |
| AC-S-02 | La categoría se deriva de la puerta B/C/D y sólo D pregunta subtema | Prueba de UI |
| AC-S-03 | Categorías, urgencias, longitudes y límites vienen de `support.getRules` | Grep: cero literales de categoría en `src/` |
| AC-S-04 | Crear es idempotente por `clientMutationId` | Doble clic → un ticket |
| AC-S-05 | Un fallo de envío conserva el texto íntegro | Prueba con puerto que falla |
| AC-S-06 | La lista ordena por última actividad con desempate estable | Dos tickets con el mismo `lastActivityAt` no se repiten entre páginas |
| AC-S-07 | Los cinco estados tienen texto, no sólo color | Inspección + a11y |
| AC-S-08 | `cerrado` no tiene compositor | Prueba de UI |
| AC-S-09 | Ninguna copia contiene plazo ni promesa de resultado | Revisión de copy: grep de «24», «breve», «pronto», «inmediat» |
| AC-S-10 | `spam` nunca aparece como estado de usuario | Prueba: ticket marcado internamente se muestra `cerrado` |
| AC-S-11 | El autor del ticket no cambia y las notas internas no viajan | Prueba de contrato/serialización |
| AC-S-12 | Sin backend: «Muy pronto disponible», sin datos de ejemplo y **sin** botón de creación | Inspección con capacidades a `false` |
| AC-S-13 | La derivación desde denuncia no copia el contenido de la denuncia | Ticket creado desde `relatedReportRef` no contiene texto de la denuncia |

## 4.2 Notificaciones (AC-N)

| # | Criterio | Verificación |
|---|---|---|
| AC-N-01 | Sólo los 19 eventos canónicos existen en `NotificationEventName` | Test de contrato |
| AC-N-02 | `ticket_created`, `ticket_updated`, `needs_info`, `reopened` **no** existen | Test de contrato (ausencia) |
| AC-N-03 | Toda notificación tiene `intent` de la unión cerrada | Test de tipo |
| AC-N-04 | Ningún cuerpo contiene texto de mensaje, descripción de ticket, asunto de ticket ni motivo de denuncia | Test de fixtures con contenido centinela |
| AC-N-05 | El productor no emite si `actor = recipient` | Test de backend (futuro) |
| AC-N-06 | Un actor bloqueado no produce fila ni incrementa no leídas | Test de proyección |
| AC-N-07 | Una acción de soporte produce como máximo una notificación | Test: responder+resolver = 1 |
| AC-N-08 | El copy de push no contiene alias ni datos del contenido | Test sobre la matriz de copy |
| AC-N-09 | `support_ticket_reply` abre `/soporte/{ticketId}` y ancla el mensaje | Test E2E |
| AC-N-10 | Abrir un ticket marca leídas sus notificaciones y limpia `unreadForUser` | Test E2E |
| AC-N-11 | Un `event` desconocido se ignora sin romper el centro | Test con fixture fuera de la unión |
| AC-N-12 | `markAllRead` marca todo lo visible y **no** visita hilos | Test E2E |

## 4.3 Contadores

Hay dos cosas distintas y no deben confundirse:

| Concepto | Qué es | Autoridad |
|---|---|---|
| `unreadNotifications` (global) | Notificaciones no leídas | Proyección de servidor, una sola fuente |
| `unreadForUser` (por ticket) | Hay mensaje posterior a mi última visita al hilo | Estado del ticket, otra fuente |

**Regla:** el badge de la campana usa `unreadNotifications`. El punto de la fila de ticket usa `unreadForUser`. Abrir el hilo limpia ambos **para ese ticket**; `markAllRead` limpia sólo el global. No se deriva el global de una página del centro — ése fue el defecto del legado y de la UI actual.

---

# 5 · Soporte → notificaciones: qué notifica y qué no

| Cambio | ¿Notifica? | Evento | Prioridad | Por qué |
|---|---|---|---|---|
| Ticket creado | ❌ | — | — | Acción propia; recibo en pantalla |
| Soporte abre el ticket | ❌ | — | — | Nada nuevo para el usuario |
| Soporte responde | ✅ | `support_ticket_reply` | alta | Es la señal central de soporte |
| Soporte pide información | ✅ (colapsado) | `support_ticket_reply` | alta | Es una respuesta más; no una segunda |
| Soporte resuelve con mensaje | ✅ (colapsado) | `support_ticket_reply` | alta | Una acción, una notificación |
| Soporte resuelve sin mensaje | ✅ | `support_ticket_resolved` | baja | El usuario debe saber que terminó |
| Soporte cierra sin mensaje | ✅ | `support_ticket_closed` | baja | Sin aviso, el caso desaparece en silencio |
| Usuario responde | ❌ | — | — | Acción propia |
| Usuario cierra | ❌ | — | — | Acción propia |
| Reasignar, prioridad, etiqueta, nota interna | ❌ | — | — | Interno; no se expone |
| Ticket marcado spam | ✅ como cierre | `support_ticket_closed` | baja | Ve «cerrado», sin motivo |
| Auto-cierre | ❌ | — | — | No existe política |

**Anti-spam resultante:** en un caso normal con tres respuestas de soporte, el usuario recibe **tres** notificaciones en total, no seis ni nueve. Sin la regla de precedencia serían hasta el doble.

**Lo que deliberadamente no se notifica aunque se pueda:** «tu ticket está en revisión» (no aporta nada accionable), «hemos cambiado la prioridad» (interno), «tu ticket lleva mucho abierto» (recordatorio que presiona y promete sin poder cumplir). Si el owner quiere recordatorios de inactividad, es una decisión nueva, no una consecuencia de este documento.

---

# 6 · Decisiones que siguen en manos del owner

| # | Decisión | Bloquea | Recomendación |
|---|---|---|---|
| OD-S1 | ¿Quién atiende el soporte y en qué horario? | Escribir cualquier copy temporal | No escribir plazos hasta tenerlo |
| OD-S2 | Retención de tickets y mensajes | Hablar de borrado en la UI | 12 meses y purga manual, hasta tener legal |
| OD-S3 | ¿Adjuntos en P0? | Fuera de P0 en este documento | Después |
| OD-S4 | ¿Reapertura? | `support.reopenTicket` | Después, con ventana definida |
| OD-S5 | ¿Categoría `safety` propia para denuncias? | Sólo el mapeo de `report_status_changed` | Dejarlo en `system` |
| OD-S6 | ¿`report_status_changed` entra en P0? | Su clasificación en la matriz | P1: el flujo de denuncia ya está en P0 |
| OD-S7 | ¿Push de soporte en P0? | Prioridad de `support_ticket_reply` fuera del centro | No: in-app basta para abrir el caso |
| OD-S8 | ¿Recordatorio de ticket inactivo? | Una notificación nueva | No en P0 |

---

# 7 · Veredicto

`V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_READY`

Producto y criterios de aceptación cerrados: 19 eventos canónicos, 8 categorías, 9 intents, 3 cambios solicitados a la spec de UX, 13 criterios de aceptación de soporte y 12 de notificaciones. **Nada implementado; sin frontend, sin backend, sin SQL, sin Supabase, sin deploy, sin contratos modificados, sin tocar a Agent 2 ni Agent 3.**
