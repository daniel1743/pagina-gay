# V2 · MATRIZ CANÓNICA DE EVENTOS Y COPY DE NOTIFICACIÓN (R1)

**Modo:** `PRODUCT / ACCEPTANCE / DESIGN_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · contrato `2.0.0-design.2`
**Parte de:** `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_READY`
**Hermano:** `V2_SUPPORT_NOTIFICATION_E2E_MATRIX_R1.md`

> Este documento fija **texto y reglas**. No implementa, no traduce a código, no modifica el contrato. Todo el copy está en español y es el texto de referencia: si el código dice otra cosa, el código está mal.

---

# 1 · Vocabulario canónico

## 1.1 Eventos — 19

| Grupo | Eventos |
|---|---|
| Soporte | `support_ticket_reply`, `support_ticket_resolved`, `support_ticket_closed` |
| Denuncia | `report_status_changed` |
| Privado | `private_message`, `private_request_received`, `private_request_accepted`, `private_request_rejected` |
| OPIN | `opin_comment`, `opin_reply`, `opin_reaction` |
| Esencias | `essence_reply`, `essence_like`, `essence_repost` |
| Foto | `photo_reveal_request`, `photo_reveal_granted`, `photo_reveal_rejected` |
| Álbum | `album_access_changed` |
| Sistema | `system_notification` |

**15 existentes en `NotificationEventName` (`models.ts:101-116`) + 4 nuevos.**

## 1.2 Categorías — 8

`messages` · `private_requests` · `opin` · `essences` · `photo_reveal` · `album` · `support` · `system`

## 1.3 Intents — 9

`none` · `opin` · `conversation` · `request` · `reveal` · `essence` · `album` · **`support`** · **`report`**

## 1.4 Columnas de la matriz

| Columna | Significado |
|---|---|
| **EVENT** | Nombre en el contrato |
| **CATEGORY** | Categoría de preferencia (8) |
| **TITLE** | Texto in-app del título |
| **BODY** | Texto in-app del cuerpo; `""` es válido y el renderizador no pinta línea vacía |
| **PUSH_COPY** | Texto **adicional** para push. Si difiere del TITLE, es porque el push es más restrictivo. Nunca alias |
| **INTENT_KIND** | Destino cerrado |
| **ENTITY** | Objeto al que apunta |
| **PRIVACY_RULE** | Qué **no** puede aparecer, específico del evento (además de las reglas globales de §2) |
| **DEDUPING EXPECTATION** | Clave y ventana esperadas del productor |
| **USER_VISIBLE?** | ¿Aparece en el centro? Los 19 sí; los NO están en §5 |

**`USER_VISIBLE?` vale `SÍ` en las 19 filas por definición:** un evento que no debe verse no es un evento. Las cinco piezas descartadas o no adoptadas están en §5, con el motivo.

---

# 2 · Reglas de copy (globales)

1. **Longitud.** Título ≤ 42 caracteres. Cuerpo ≤ 70, o `""`. Nada de párrafos.
2. **Sin plazo, sin promesa.** Ni «24 h», ni «en breve», ni «pronto», ni «te responderemos». Vale también para soporte.
3. **Sin emoji.** Ni en título ni en cuerpo. El icono es de la categoría, no del texto.
4. **Sin contenido.** El copy dice *qué ocurrió*, nunca *qué se dijo*. Ver §3 de las reglas de privacidad del documento de aceptación.
5. **Alias.** `{alias}` es el nombre visible de la persona. **Sólo in-app.** En push nunca.
6. **Referencia.** `{ref}` es la referencia corta del ticket (`#A7K2`). Opaca, sin datos personales; **permitida también en push**.
7. **Recuentos.** `{count}` se agrega: `1` → nombre del actor; `2–9` → cifra; `≥10` → «Muchas personas». Nunca una lista de nombres.
8. **Sin segunda persona agresiva ni culpa.** «Tu solicitud se cerró», no «cerraste tu solicitud sin responder».
9. **Sin jerga interna.** No «ticket», no «SLA», no «cola», no «prioridad» en el texto visible.
10. **Cuerpo vacío permitido.** Si el título lo dice todo, `body: ""`. El renderizador no debe pintar una línea vacía ni un espacio fantasma.
11. **Los textos se congelan aquí.** Cambiar un título es cambiar producto, no implementación.

---

# 3 · Matriz

## 3.1 Soporte

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `support_ticket_reply` | `support` | `Respuesta en tu solicitud {ref}` | `El equipo de soporte respondió.` | `Tienes una respuesta en tu solicitud {ref}.` | `support{ticketId, messageId}` | Ticket | **Nunca** el texto de la respuesta, ni el asunto, ni la categoría, ni la urgencia. Nunca el alias del agente | Clave `(recipient, ticketId, messageId)`. Si hay una respuesta no leída del mismo ticket en los últimos 15 min, se **actualiza** esa fila en vez de insertar otra | SÍ |
| `support_ticket_resolved` | `support` | `Solicitud {ref} resuelta` | `Si algo sigue sin funcionar, responde en la solicitud.` | `Tu solicitud {ref} se marcó como resuelta.` | `support{ticketId, null}` | Ticket | Nunca el asunto ni qué se hizo. No implica que el problema esté resuelto de verdad: por eso el cuerpo invita a responder | Clave `(recipient, ticketId, 'resolved')` una sola vez. **No se emite si la misma acción trae mensaje** (precedencia) | SÍ |
| `support_ticket_closed` | `support` | `Solicitud {ref} cerrada` | `Puedes abrir una nueva si lo necesitas.` | `Tu solicitud {ref} se cerró.` | `support{ticketId, null}` | Ticket | Nunca el motivo del cierre, ni si fue por inactividad, duplicado o spam | Clave `(recipient, ticketId, 'closed')` una sola vez. No se emite para cierres hechos por el propio usuario | SÍ |

## 3.2 Denuncia

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `report_status_changed` | `system` | `Tu denuncia se cerró` | `La revisión ha terminado.` | `Se cerró la revisión de tu denuncia.` | `report{reportId}` | Denuncia | **Nunca** la persona denunciada, ni el contenido denunciado, ni si hubo sanción, ni su tipo o duración. Nunca «gracias por ayudar»: no se pide nada | Clave `(recipient, reportId, status)`. Solo se notifica `closed`; `received` es acción propia y `reviewing` no aporta | SÍ (P1) |

## 3.3 Privado

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `private_message` | `messages` | `{alias} te escribió` | `""` | `Tienes un mensaje nuevo.` | `conversation{conversationId}` | Conversación | **Nunca** el texto del mensaje, ni un extracto, ni el nombre de la conversación. El push tampoco lleva el alias | Clave `(recipient, conversationId)`: **una fila por conversación mientras haya no leído**; tras leerla, un mensaje nuevo crea fila nueva | SÍ |
| `private_request_received` | `private_requests` | `{alias} quiere contactar contigo` | `""` | `Tienes una solicitud nueva.` | `request{requestId}` | Solicitud | **Nunca** el texto introductorio de la solicitud (el legado copiaba 500 caracteres). En push, tampoco el alias | Clave `(recipient, requestId)`, idempotente: una solicitud, una fila | SÍ |
| `private_request_accepted` | `private_requests` | `{alias} aceptó tu solicitud` | `""` | `Aceptaron tu solicitud.` | `conversation{conversationId}` | Conversación | En push, nunca el alias: revelar quién aceptó en una pantalla de bloqueo expone la relación | Clave `(recipient, requestId, 'accepted')` una sola vez | SÍ |
| `private_request_rejected` | `private_requests` | `{alias} no aceptó tu solicitud` | `""` | `Tu solicitud no fue aceptada.` | `request{requestId}` | Solicitud | **Nunca** el motivo (no existe). En push, nunca el alias | Clave `(recipient, requestId, 'rejected')` una sola vez | SÍ |

## 3.4 OPIN

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `opin_comment` | `opin` | `{alias} comentó tu publicación` | `""` | `Alguien comentó tu publicación.` | `opin{postId, null}` | Publicación | **Nunca** el texto del comentario. Alias es público en OPIN, así que puede ir in-app; en push, no | Clave `(recipient, commentId)`: un comentario, una fila. Sin agregación (cada comentario es distinto) | SÍ |
| `opin_reply` | `opin` | `{alias} respondió a tu comentario` | `""` | `Alguien respondió a tu comentario.` | `opin{postId, commentId}` | Comentario | **Nunca** el texto de la respuesta. `commentId` es el **comentario respondido**, para anclar | Clave `(recipient, replyCommentId)`. Si el autor del comentario padre es también el autor de la publicación, se emite **sólo** `opin_reply` (precedencia sobre `opin_comment`) | SÍ |
| `opin_reaction` | `opin` | `{actor o count} reaccionó/reaccionaron a tu publicación` | `""` | `Tu publicación tiene reacciones nuevas.` | `opin{postId, null}` | Publicación | Nunca quién reaccionó en push. En in-app, nombre con 1, cifra con 2–9, «Muchas personas» con ≥10 | **Agregada**, ventana 15 min, clave `(recipient, postId)`. Las reacciones del mismo actor sobre la misma publicación no se repiten | SÍ |

## 3.5 Esencias

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `essence_reply` | `essences` | `{alias} respondió a tu Esencia` | `""` | `Alguien respondió a tu Esencia.` | `essence{essenceId}` | Esencia | **Nunca** el texto de la respuesta | Clave `(recipient, replyId)` | SÍ |
| `essence_like` | `essences` | `{actor o count} marcó/marcaron tu Esencia con me gusta` | `""` | `Tu Esencia tiene me gusta nuevos.` | `essence{essenceId}` | Esencia | En push, nunca el alias | **Agregada**, ventana 15 min, clave `(recipient, essenceId)` | SÍ |
| `essence_repost` | `essences` | `{alias} reposteó tu Esencia` | `""` | `Repostearon tu Esencia.` | `essence{essenceId}` | Esencia | En push, nunca el alias | Clave `(recipient, essenceId, actorId)`; ventana 60 min por actor | SÍ |

## 3.6 Foto

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `photo_reveal_request` | `photo_reveal` | `{alias} quiere ver tu foto` | `""` | `Tienes una solicitud pendiente.` | `reveal{requestId}` | Solicitud de revelado | **Nunca** en push el alias ni que es una foto: es el evento más sensible. In-app el alias es de una persona con la que ya se habla | Clave `(recipient, requestId, 'pending')` una sola vez | SÍ |
| `photo_reveal_granted` | `photo_reveal` | `{alias} aceptó mostrarte su foto` | `""` | `Tienes una respuesta a tu solicitud.` | `reveal{requestId}` | Solicitud de revelado | En push, nunca el alias | Clave `(recipient, requestId, 'granted')` una sola vez | SÍ |
| `photo_reveal_rejected` | `photo_reveal` | `{alias} no aceptó tu solicitud` | `""` | `Tu solicitud no fue aceptada.` | `reveal{requestId}` | Solicitud de revelado | **Nunca** un motivo (no existe). En push, nunca el alias | Clave `(recipient, requestId, 'rejected')` una sola vez | SÍ |

## 3.7 Álbum y sistema

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `album_access_changed` | `album` | `Cambió el acceso a un álbum` | `""` | `Cambió el acceso a un álbum.` | `album{albumId, profileId}` | Álbum | **Nunca** el nombre del álbum (puede ser revelador) ni en in-app: el `NotificationVM` no lo transporta y el destino lo muestra | Clave `(recipient, albumId, actorId)`, ventana 5 min: editar permisos varias veces seguidas no genera varias filas | SÍ |
| `system_notification` | `system` | *(de plantilla)* | *(de plantilla)* | *(de plantilla)* | `none` o un intent cerrado | — | **Nunca una URL.** El legado navegaba `notification.link` libre (`SystemNotificationsPanel.jsx:390`); es un vector de phishing y no se reproduce. Texto de plantillas aprobadas, sin PII | Clave de plantilla del productor; el cliente no deduplica | SÍ |

---

# 4 · Fichas de los 7 eventos P0

P0 = sin estos siete, el producto no cumple su promesa mínima.

## E-01 · `support_ticket_reply`
- **Dispara:** soporte envía un mensaje externo en un ticket. También cuando esa misma acción pone el ticket en `esperando_usuario` o `resuelto`.
- **No dispara:** mensajes internos (`message_type = 'internal'`), notas, reasignaciones.
- **Destino:** `/soporte/{ticketId}`, anclado a `messageId`.
- **Prueba centinela:** una respuesta con el texto `CENTINELA_TICKET` no produce ninguna notificación que contenga ese texto.

## E-02 · `private_message`
- **Dispara:** se inserta un mensaje en una conversación y el destinatario no es el emisor.
- **Agrupación:** una fila por conversación mientras no se lea. La conversación ya tiene su propio `unreadCount`; la notificación es el aviso, no el contador del chat.
- **Destino:** `/chat/privados/{conversationId}`.
- **Prueba centinela:** mensaje con `CENTINELA_MENSAJE` no aparece en el centro.

## E-03 · `private_request_received`
- **Dispara:** `send_private_request` crea una solicitud nueva.
- **No dispara:** reintento idempotente de la misma solicitud.
- **Destino:** `/chat/solicitudes` con la solicitud enfocada.

## E-04 · `private_request_accepted`
- **Dispara:** `respond_private_request(accepted=true)`.
- **Destino:** conversación creada.

## E-05 · `opin_comment`
- **Dispara:** comentario de nivel raíz en una publicación ajena.
- **Regla de desambiguación** (resuelve el solapamiento que la auditoría marcó): `opin_comment` = alguien comentó **mi publicación**; `opin_reply` = alguien respondió **a mi comentario**. Nunca ambos para el mismo hecho.
- **Destino:** `/opin/{postId}`.

## E-06 · `opin_reply`
- **Dispara:** respuesta a un comentario, destinatario = autor del comentario padre.
- **Si el autor del comentario padre es también el autor de la publicación:** sólo `opin_reply`.
- **Destino:** `/opin/{postId}` anclado al comentario.

## E-07 · `essence_reply`
- **Dispara:** respuesta a una Esencia ajena.
- **Destino:** `/esencias/{essenceId}` — la ruta existe y renderiza la Esencia con sus respuestas (`src/routes/_app/esencias/$essenceId.tsx`), así que el deep-link tiene destino real. Lo único que falta es que alguien consuma el `intent`.

---

# 5 · Lo que deliberadamente no existe

## 5.1 Eventos descartados

| Nombre tentador | Por qué NO | Qué se hace en su lugar |
|---|---|---|
| `ticket_created` / `support_ticket_created` | Acción propia y con recibo en pantalla | Confirmación de pantalla (S5) |
| `ticket_updated` | Genérico: obligaría a un copy vago y solaparía con los otros tres | Los tres eventos específicos |
| `support_ticket_needs_info` | Siempre acompaña a un mensaje; sería la segunda notificación del mismo hecho | Se colapsa en `support_ticket_reply` |
| `support_ticket_reopened` | Reapertura fuera de P0 | Nada; se abre una solicitud nueva |
| `support_ticket_assigned` / `_priority_changed` | Interno, no visible | Nada |

## 5.2 Eventos no adoptados

| Evento del legado | Por qué no entra |
|---|---|
| `private_contact_request` (`202608270008:93`) | No hay superficie que abra un «contacto compartido»; una notificación sin destino es una trampa |
| `private_contact_accepted` (`202608270008:129`) | Ídem |

**Requisito compensatorio:** el cliente **ignora sin romper** un `event` que no conoce (§AC-N-11). Si el backend emite estos dos, el centro no falla, no muestra una fila huérfana y no incrementa el contador.

---

# 6 · Deltas de contrato solicitados (no aplicados)

| Pieza | Cambio | Consecuencia |
|---|---|---|
| `NotificationEventName` | +4: `support_ticket_reply`, `support_ticket_resolved`, `support_ticket_closed`, `report_status_changed` | 19 valores |
| `NotificationCategory` | +1: `support` | 8 valores; `NotificationPreferencesVM.categories` se amplía solo (es `Record<NotificationCategory, …>`) |
| `NotificationIntent` | +2: `{kind:'support', ticketId, messageId: ID\|null}`, `{kind:'report', reportId}` | 9 valores |
| `NotificationVM` | Sin cambios de forma | `body` ya existe y puede ser `""` |
| `NotificationPriority` | Ya existe como tipo; **no** se añade al VM | Si el centro necesita ordenar por prioridad, se decide con datos reales, no por adelantado |
| Capacidades | Grupo nuevo `support` (8 operaciones propuestas en `V2_SUPPORT_TICKETS_UX_SPEC_R1.md:422-433`), `available:false` | Sin certificación no hay UI |
| Compatibilidad | El cliente tolera eventos desconocidos | Forward-compatible sin desplegar de nuevo al añadir eventos |

**Nada de esto se aplica aquí.** El contrato es de ingeniería (`AGENTS.md`); este documento sólo lo pide.

---

# 7 · Cómo se prueba el copy

1. **Texto congelado.** Cada título y cuerpo de §3 es el esperado en un test de instantáneas. Cambiarlo pone el test en rojo a propósito.
2. **Centinelas.** Los productores de prueba insertan cadenas únicas (`CENTINELA_*`) en el contenido; ningún test de notificación puede encontrarlas en `title` ni en `body`.
3. **Prohibidos.** Un test recorre los 19 textos y falla si aparece `24 h`, `breve`, `pronto`, `inmediat`, `SLA`, `contraseña`, `código`, o cualquier URL (`http://`, `https://`, `/`).
4. **Push.** Un test comprueba que ningún `PUSH_COPY` contiene `{alias}`.
5. **Vacíos.** Un test comprueba que `body: ""` se renderiza sin línea fantasma.

---

# 8 · Veredicto

`V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_READY`

19 eventos con título, cuerpo, copy de push, intent, entidad, regla de privacidad y expectativa de deduplicación; 11 reglas globales de copy; 7 entradas descartadas o no adoptadas con motivo; 7 deltas de contrato solicitados y no aplicados. **Sin implementación, sin contratos modificados, sin SQL, sin deploy.**
