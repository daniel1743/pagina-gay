# V2 · MATRIZ CANÓNICA DE EVENTOS Y COPY DE NOTIFICACIÓN (R2)

**Gate:** `V2_NOTIFICATIONS_CANONICAL_TAXONOMY_MASTER_RECONCILIATION_R1`
**Modo:** `PRODUCT / ACCEPTANCE / DESIGN_ONLY`
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1` · contrato `2.0.0-design.2`
**Sustituye a:** `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md` (19 eventos) — que **no se edita ni se borra**
**Fuente de taxonomía:** `V2_NOTIFICATIONS_CANONICAL_TAXONOMY_MASTER_R1.md`

> Este documento fija **texto y reglas**. No implementa, no modifica el contrato. Todo el copy está en español y es el texto de referencia: **si el código dice otra cosa, el código está mal.**

```
EVENTOS     = 21   (R1 tenía 19)
CATEGORÍAS  = 8
INTENTS     = 10
FILAS NUEVAS RESPECTO DE R1 = 2  (moderation_decision, moderation_appeal_result)
```

---

# §0 · Qué cambia respecto de R1

| # | Cambio | Motivo |
|---|---|---|
| 1 | **+2 filas**: `moderation_decision`, `moderation_appeal_result` | `D-MOD-04 = B` fijó 21 eventos y R1 se escribió antes |
| 2 | **+1 intent**: `moderation{caseReference}` | El paquete ya lo emite y el recurso existe; sin él el aviso no tiene destino declarado |
| 3 | **Corrección `C-1`**: el aviso de sanción **no** dice «Consulta el detalle en Ayuda y soporte» | Esa superficie no está activada, es inalcanzable para una cuenta restringida y soporte no puede explicar una moderación (`AUTH-3`) |
| 4 | **Corrección `C-3`**: el fallback de la apelación deja de afirmar «se ha desestimado» | Un resultado desconocido no autoriza a inventar el hecho |
| 5 | **Decisión `P-1`**: `PUSH_COPY = —` (suprimido) en los dos eventos de moderación | Un aviso de sanción en pantalla de bloqueo lo lee cualquiera |
| 6 | Categoría de los dos eventos: **`system`**, no `moderation` | Una categoría de preferencia es un interruptor; un aviso transaccional bajo un interruptor es un control muerto |

**Todo el copy de R1 se conserva literalmente.** Ninguna fila existente se reescribe.

---

# §1 · Vocabulario canónico

## §1.1 Eventos — 21

| Grupo | Eventos |
|---|---|
| Soporte (3) | `support_ticket_reply`, `support_ticket_resolved`, `support_ticket_closed` |
| Denuncia (1) | `report_status_changed` |
| Moderación (2) | `moderation_decision`, `moderation_appeal_result` |
| Privado (4) | `private_message`, `private_request_received`, `private_request_accepted`, `private_request_rejected` |
| OPIN (3) | `opin_comment`, `opin_reply`, `opin_reaction` |
| Esencias (3) | `essence_reply`, `essence_like`, `essence_repost` |
| Foto (3) | `photo_reveal_request`, `photo_reveal_granted`, `photo_reveal_rejected` |
| Álbum (1) | `album_access_changed` |
| Sistema (1) | `system_notification` |

**15 declarados en `NotificationEventName` (`models.ts:101-116`) + 6 nuevos** (4 de soporte/denuncia + 2 de moderación).

## §1.2 Categorías — 8

`messages` · `private_requests` · `opin` · `essences` · `photo_reveal` · `album` · `support` · `system`

**Sin cambios respecto de R1.** Los dos eventos de moderación van a `system`: no se crea una novena categoría.

## §1.3 Intents — 10

`none` · `opin` · `conversation` · `request` · `reveal` · `essence` · `album` · **`support`** · **`report`** · **`moderation`**

```ts
{ kind: 'support'; ticketId: ID; messageId: ID | null }        // NUEVO en R1
{ kind: 'report'; reportId: ID }                                // NUEVO en R1
{ kind: 'moderation'; caseReference: string }                   // NUEVO en R2
```

`moderation.caseReference` no es PII: es la referencia opaca del expediente, legible sólo por su titular. No se pinta en el texto; viaja en el `intent` y vive en el recurso.

## §1.4 Estados de destino

| Intent | Superficie | Estado |
|---|---|---|
| `support` | `/soporte/{ticketId}` (existe, sirve `SupportUnavailable`) | `BLOCKED_BACKEND` |
| `report` | ninguna en V2 | `BLOCKED_FRONTEND` |
| `moderation` | ninguna en V2 (no hay superficie de apelación) | `BLOCKED_FRONTEND` |

Un intent sin superficie **no** se convierte en `none`: `none` significa «no hay destino que declarar», y aquí sí lo hay; lo que falta es la pantalla. La diferencia importa cuando la pantalla exista.

## §1.5 Columnas de la matriz

| Columna | Significado |
|---|---|
| **EVENT** | Nombre en el contrato |
| **CATEGORY** | Categoría de preferencia (8) |
| **TITLE** | Texto in-app del título |
| **BODY** | Texto in-app del cuerpo; `""` es válido y el renderizador no pinta línea vacía |
| **PUSH_COPY** | Texto **adicional** para push; `—` significa **suprimido** (no se envía) |
| **INTENT_KIND** | Destino cerrado |
| **ENTITY** | Objeto al que apunta |
| **PRIVACY_RULE** | Qué **no** puede aparecer, específico del evento |
| **DEDUPING EXPECTATION** | Clave y ventana esperadas del productor |
| **USER_VISIBLE?** | ¿Aparece en el centro? |

**`USER_VISIBLE?` vale `SÍ` en las 21 filas por definición:** un evento que no debe verse no es un evento.

---

# §2 · Reglas de copy (globales, sin cambios salvo §2.12)

1. **Longitud.** Título ≤ 42 caracteres. Cuerpo ≤ 70, o `""`. Nada de párrafos.
2. **Sin plazo, sin promesa.** Ni «24 h», ni «en breve», ni «pronto», ni «te responderemos».
3. **Sin emoji.** El icono es de la categoría, no del texto.
4. **Sin contenido.** El copy dice *qué ocurrió*, nunca *qué se dijo*.
5. **Alias.** `{alias}` es el nombre visible. **Sólo in-app.** En push nunca.
6. **Referencia.** `{ref}` es la referencia corta del ticket. Opaca; permitida también en push.
7. **Recuentos.** `{count}`: `1` → nombre; `2–9` → cifra; `≥10` → «Muchas personas».
8. **Sin segunda persona agresiva ni culpa.** «Tu solicitud se cerró», no «cerraste sin responder».
9. **Sin jerga interna.** No «ticket», no «SLA», no «cola», no «prioridad».
10. **Cuerpo vacío permitido.** El renderizador no pinta línea vacía ni espacio fantasma.
11. **Los textos se congelan aquí.** Cambiar un título es cambiar producto, no implementación.
12. **`NUEVA · Sin promesa de destino que no exista`.** El copy **no** puede mandar a una superficie que no esté activada. Es la regla que produce `C-1` y la que impedirá reintroducirla.

---

# §3 · Matriz

## §3.1 Soporte

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `support_ticket_reply` | `support` | `Respuesta en tu solicitud {ref}` | `El equipo de soporte respondió.` | `Tienes una respuesta en tu solicitud {ref}.` | `support{ticketId, messageId}` | Ticket | **Nunca** el texto de la respuesta, ni el asunto, ni la categoría, ni la urgencia. Nunca el alias del agente | Clave `(recipient, ticketId, messageId)`. Si hay una respuesta no leída del mismo ticket en los últimos 15 min, se **actualiza** esa fila | SÍ |
| `support_ticket_resolved` | `support` | `Solicitud {ref} resuelta` | `Si algo sigue sin funcionar, responde en la solicitud.` | `Tu solicitud {ref} se marcó como resuelta.` | `support{ticketId, null}` | Ticket | Nunca el asunto ni qué se hizo. No implica que el problema esté resuelto de verdad: por eso el cuerpo invita a responder | Clave `(recipient, ticketId, 'resolved')` una sola vez. **No se emite si la misma acción trae mensaje** | SÍ |
| `support_ticket_closed` | `support` | `Solicitud {ref} cerrada` | `Puedes abrir una nueva si lo necesitas.` | `Tu solicitud {ref} se cerró.` | `support{ticketId, null}` | Ticket | Nunca el motivo del cierre, ni si fue por inactividad, duplicado o spam | Clave `(recipient, ticketId, 'closed')` una sola vez. No se emite para cierres del propio usuario | SÍ |

## §3.2 Denuncia

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `report_status_changed` | `system` | `Tu denuncia se cerró` | `La revisión ha terminado.` | `Se cerró la revisión de tu denuncia.` | `report{reportId}` | Denuncia | **Nunca** la persona denunciada, ni el contenido denunciado, ni si hubo sanción, ni su tipo o duración. Nunca «gracias por ayudar»: no se pide nada | Clave `(recipient, reportId, status)`. Sólo se notifica `closed` | SÍ (P1) |

**Nota `OD-S5`:** la categoría `system` es la vigente; si el owner elige una categoría propia, cambia **una** celda de esta tabla y una línea del contrato. Nada más.

## §3.3 Privado

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `private_message` | `messages` | `{alias} te escribió` | `""` | `Tienes un mensaje nuevo.` | `conversation{conversationId}` | Conversación | **Nunca** el texto del mensaje, ni un extracto, ni el nombre de la conversación. El push tampoco lleva el alias | Clave `(recipient, conversationId)`: **una fila por conversación mientras haya no leído** | SÍ |
| `private_request_received` | `private_requests` | `{alias} quiere contactar contigo` | `""` | `Tienes una solicitud nueva.` | `request{requestId}` | Solicitud | **Nunca** el texto introductorio (el legado copiaba 500 caracteres). En push, tampoco el alias | Clave `(recipient, requestId)`, idempotente | SÍ |
| `private_request_accepted` | `private_requests` | `{alias} aceptó tu solicitud` | `""` | `Aceptaron tu solicitud.` | `conversation{conversationId}` | Conversación | En push, nunca el alias: revelar quién aceptó en una pantalla de bloqueo expone la relación | Clave `(recipient, requestId, 'accepted')` una sola vez | SÍ |
| `private_request_rejected` | `private_requests` | `{alias} no aceptó tu solicitud` | `""` | `Tu solicitud no fue aceptada.` | `request{requestId}` | Solicitud | **Nunca** el motivo (no existe). En push, nunca el alias | Clave `(recipient, requestId, 'rejected')` una sola vez | SÍ |

## §3.4 OPIN · §3.5 Esencias · §3.6 Foto · §3.7 Álbum y sistema

Sin cambios respecto de R1 (`V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md §3.4-3.7`). Se reproducen aquí para que este documento sea autosuficiente.

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION |
|---|---|---|---|---|---|---|---|---|
| `opin_comment` | `opin` | `{alias} comentó tu publicación` | `""` | `Alguien comentó tu publicación.` | `opin{postId, null}` | Publicación | **Nunca** el texto del comentario. Alias público en OPIN, puede ir in-app; en push, no | `(recipient, commentId)`: un comentario, una fila |
| `opin_reply` | `opin` | `{alias} respondió a tu comentario` | `""` | `Alguien respondió a tu comentario.` | `opin{postId, commentId}` | Comentario | **Nunca** el texto. `commentId` es el comentario respondido | `(recipient, replyCommentId)`; si el autor del padre es también el autor de la publicación, sólo `opin_reply` |
| `opin_reaction` | `opin` | `{actor o count} reaccionó/reaccionaron a tu publicación` | `""` | `Tu publicación tiene reacciones nuevas.` | `opin{postId, null}` | Publicación | Nunca quién reaccionó en push | **Agregada**, 15 min, `(recipient, postId)` |
| `essence_reply` | `essences` | `{alias} respondió a tu Esencia` | `""` | `Alguien respondió a tu Esencia.` | `essence{essenceId}` | Esencia | **Nunca** el texto de la respuesta | `(recipient, replyId)` |
| `essence_like` | `essences` | `{actor o count} marcó/marcaron tu Esencia con me gusta` | `""` | `Tu Esencia tiene me gusta nuevos.` | `essence{essenceId}` | Esencia | En push, nunca el alias | **Agregada**, 15 min, `(recipient, essenceId)` |
| `essence_repost` | `essences` | `{alias} reposteó tu Esencia` | `""` | `Repostearon tu Esencia.` | `essence{essenceId}` | Esencia | En push, nunca el alias | `(recipient, essenceId, actorId)`; 60 min por actor |
| `photo_reveal_request` | `photo_reveal` | `{alias} quiere ver tu foto` | `""` | `Tienes una solicitud pendiente.` | `reveal{requestId}` | Solicitud de revelado | **Nunca** en push el alias ni que es una foto: es el evento más sensible | `(recipient, requestId, 'pending')` una sola vez |
| `photo_reveal_granted` | `photo_reveal` | `{alias} aceptó mostrarte su foto` | `""` | `Tienes una respuesta a tu solicitud.` | `reveal{requestId}` | Solicitud de revelado | En push, nunca el alias | `(recipient, requestId, 'granted')` una sola vez |
| `photo_reveal_rejected` | `photo_reveal` | `{alias} no aceptó tu solicitud` | `""` | `Tu solicitud no fue aceptada.` | `reveal{requestId}` | Solicitud de revelado | **Nunca** un motivo (no existe). En push, nunca el alias | `(recipient, requestId, 'rejected')` una sola vez |
| `album_access_changed` | `album` | `Cambió el acceso a un álbum` | `""` | `Cambió el acceso a un álbum.` | `album{albumId, profileId}` | Álbum | **Nunca** el nombre del álbum, ni in-app | `(recipient, albumId, actorId)`, 5 min |
| `system_notification` | `system` | *(de plantilla)* | *(de plantilla)* | *(de plantilla)* | `none` o intent cerrado | — | **Nunca una URL.** Texto de plantillas aprobadas, sin PII | Clave de plantilla del productor |

**`USER_VISIBLE? = SÍ` en las 11 filas.**

## §3.9 Moderación (nuevo en R2)

| EVENT | CATEGORY | TITLE | BODY | PUSH_COPY | INTENT_KIND | ENTITY | PRIVACY_RULE | DEDUPING EXPECTATION | USER_VISIBLE? |
|---|---|---|---|---|---|---|---|---|---|
| `moderation_decision` | `system` | `Decisión sobre tu contenido` · `Tu cuenta tiene una restricción` · `Tu cuenta está suspendida` · `Tu cuenta ha sido baneada` | Ver §3.9.1 | **`—` (suprimido)** | `moderation{caseReference}` | Expediente | **Nunca** el denunciante, el texto denunciado, las notas internas, la clasificación del modelo ni la sanción de un tercero. No se manda a ninguna superficie: **no hay ninguna activada** | Clave `(recipient, action_id)`: **una acción, una fila**. Decisión de contenido y sanción son **dos acciones distintas**: 2 filas, no 1 ni 3 | SÍ |
| `moderation_appeal_result` | `system` | `Resultado de tu apelación` | Ver §3.9.2 | **`—` (suprimido)** | `moderation{caseReference}` | Apelación | **Nunca** la identidad de quien revisó, ni el razonamiento interno, ni el detalle de la sanción. Sólo qué pasó con la decisión | Clave `(recipient, appeal_id)` una sola vez | SÍ |

### §3.9.1 Cuerpos de `moderation_decision`

| Acción | BODY |
|---|---|
| `allow` | `Tu contenido se ha revisado y se mantiene publicado.` |
| `block_publication` | `Tu contenido no se ha publicado.` |
| `hide` | `Tu contenido se ha ocultado.` |
| `remove` | `Tu contenido se ha retirado.` |
| `close_discussion` | `Se ha cerrado la conversación de tu contenido.` |
| `warn` | `Has recibido un aviso por este contenido.` |
| Sanción `restrict` / `suspend` / `ban` | `""` |
| Cualquier otra | `Se ha revisado tu contenido.` |

**El cuerpo de la sanción es vacío a propósito.** El título dice el hecho; no hay nada más que el producto pueda afirmar hoy con verdad: no hay pantalla de apelación, no hay centro de cuenta que explique la restricción, y soporte no tiene autoridad para explicarla (`AUTH-3`). Un cuerpo vacío es honesto; «Consulta el detalle en Ayuda y soporte» era falso en tres sentidos a la vez (`C-1`).

### §3.9.2 Cuerpos de `moderation_appeal_result`

| Resultado | BODY |
|---|---|
| `upheld` | `La decisión se mantiene.` |
| `reversed` | `La decisión se ha revertido.` |
| `modified` | `La decisión se ha modificado.` |
| Cualquier otro | `Hemos revisado tu apelación.` |

**El fallback no afirma nada sobre el resultado** (`C-3`). El anterior decía «La apelación se ha desestimado» ante un valor desconocido: un copy que inventa un hecho porque no supo leer el suyo.

### §3.9.3 Por qué `PUSH_COPY = —`

Un aviso de sanción en una pantalla de bloqueo lo lee cualquiera que esté cerca del teléfono, y «Tu cuenta está suspendida» no es algo que se diría en voz alta en una mesa. La regla global ya lo exige; aquí se aplica suprimiendo el push, no maquillando el texto. Coste declarado: la persona se enterará al abrir la app. Se acepta.

```
PUSH_ALLOWED(moderation_decision)      = NO
PUSH_ALLOWED(moderation_appeal_result) = NO
MODERATION_PUSH_TEMPLATE               = GAP   (declarado; no inventado)
```

---

# §4 · Fichas de los 7 eventos P0

Sin cambios respecto de R1 §4 (`support_ticket_reply` E-01, `private_message` E-02, `private_request_received` E-03, `private_request_accepted` E-04, `opin_comment` E-05, `opin_reply` E-06, `essence_reply` E-07). Se mantiene la prueba centinela de cada uno.

## §4.8 `moderation_decision` (ficha nueva)
- **Dispara:** el staff decide sobre contenido ajeno denunciado (`allow`, `block_publication`, `hide`, `remove`, `close_discussion`, `warn`), o aplica una sanción a una cuenta.
- **No dispara:** cambios internos de estado del expediente, asignaciones, escalados, notas, lectura de contexto, alertas de staff.
- **Destinatario:** autor del contenido afectado, o titular de la cuenta sancionada. **Nunca** el denunciante.
- **Prueba centinela:** un expediente cuyo contenido denunciado contenga `CENTINELA_DENUNCIA` no produce ninguna notificación que contenga esa cadena, ni el alias del denunciante.
- **Prueba de actor:** si el staff decide sobre su propio contenido, no se emite nada.

## §4.9 `moderation_appeal_result` (ficha nueva)
- **Dispara:** se resuelve una apelación (`upheld`, `reversed`, `modified`).
- **No dispara:** apertura de la apelación (acción propia), ni la reversión administrativa sin apelación.
- **Destinatario:** el apelante.
- **Prueba centinela:** el texto de la apelación no aparece en `title` ni en `body`.

---

# §5 · Lo que deliberadamente no existe

## §5.1 Eventos descartados

| Nombre tentador | Por qué NO | Qué se hace en su lugar |
|---|---|---|
| `ticket_created` / `support_ticket_created` | Acción propia y con recibo en pantalla | Confirmación de pantalla (S5) |
| `ticket_updated` | Genérico: obligaría a un copy vago | Los tres eventos específicos |
| `support_ticket_needs_info` | Siempre acompaña a un mensaje | Se colapsa en `support_ticket_reply` |
| `support_ticket_reopened` | Reapertura fuera de P0 | Se abre una solicitud nueva |
| `support_ticket_assigned` / `_priority_changed` | Interno, no visible | Nada |
| **`moderation_case_opened`** (nuevo en R2) | Notificar al denunciado que **alguien lo denunció** es exactamente lo que `D-MOD-04=B` prohíbe | `report_status_changed` (al denunciante) y `moderation_decision` (al afectado, sólo con la decisión) |
| **`moderation_appeal_received`** (nuevo en R2) | Acción propia del apelante | Recibo en pantalla |

## §5.2 Eventos no adoptados

| Evento del legado | Por qué no entra |
|---|---|
| `private_contact_request` | No hay superficie que abra un «contacto compartido» |
| `private_contact_accepted` | Ídem |
| `report_update` | El nombre canónico del hecho es `report_status_changed` |

**Requisito compensatorio:** el cliente **ignora sin romper** un `event` que no conoce (`AC-N-11`).

## §5.3 Estados que no generan evento

`photo_reveal` revocado / invalidado / caducado, y la cancelación por quien pidió: **no** producen notificación. Un reveal revocado antes de entregar **suprime** el `photo_reveal_granted`; uno revocado después de entregar conserva la fila como registro y el destino pasa a «ya no está disponible». `album_access_changed` cubre también la revocación de acceso a un álbum: el hecho es «cambió el acceso», no «te lo quité». Detalle en la fuente maestra `§D`.

---

# §6 · Deltas de contrato solicitados (no aplicados)

| Pieza | Cambio | Consecuencia |
|---|---|---|
| `NotificationEventName` | **+6**: 3 de soporte, `report_status_changed`, `moderation_decision`, `moderation_appeal_result` | 21 valores |
| `NotificationCategory` | **+1**: `support` | 8 valores; `NotificationPreferencesVM.categories` se amplía solo |
| `NotificationIntent` | **+3**: `support`, `report`, `moderation` | 10 valores |
| `NotificationVM` | Sin cambios de forma | `body` ya existe y puede ser `""` |
| `NotificationPriority` | Ya existe como tipo; **no** se añade al VM | Se decide con datos reales |
| Capacidades | Grupo `support` (`available:false`) | Sin certificación no hay UI |
| Compatibilidad | El cliente tolera eventos desconocidos | Forward-compatible |

**Nada de esto se aplica aquí.** El contrato es de ingeniería; este documento sólo lo pide.

## §6.1 Nota de enmienda al paquete de moderación

El paquete **no ejecutado** `V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql:607-612` declara 9 categorías (`+report`, `+moderation`) y 9 intents (`+report`, `+moderation`). Este documento adopta **0 de esas 2 categorías** y **2 de esos 2 intents**: los dos eventos emiten categoría `system`. Consecuencia: tres literales de categoría y una tupla de `v_cats` deben corregirse **antes** de ejecutar el paquete, o el emisor rechazará `'moderation'` en cuanto `v_cats` se alinee con el producto. Ver la fuente maestra `§C.3`.

---

# §7 · Cómo se prueba el copy

1. **Texto congelado.** Cada título y cuerpo de §3 es el esperado en un test de instantáneas.
2. **Centinelas.** Los productores de prueba insertan `CENTINELA_*`; ningún test de notificación puede encontrarlas en `title` ni en `body`.
3. **Prohibidos.** Un test recorre los 21 textos y falla si aparece `24 h`, `breve`, `pronto`, `inmediat`, `SLA`, `contraseña`, `código`, `Ayuda y soporte`, o cualquier URL (`http://`, `https://`, `/`).
4. **Push.** Un test comprueba que ningún `PUSH_COPY` contiene `{alias}`, y que los dos de moderación están suprimidos.
5. **Vacíos.** Un test comprueba que `body: ""` se renderiza sin línea fantasma.
6. **`NUEVA · Sin destinos falsos`.** Un test comprueba que ningún `BODY` nombra una superficie que no esté activada en `capabilities.json`.

---

# §8 · Veredicto

`V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_READY_R2`

21 eventos con título, cuerpo, copy de push, intent, entidad, regla de privacidad y expectativa de deduplicación; 8 categorías; 10 intents; 12 reglas globales de copy; 10 entradas descartadas o no adoptadas con motivo; 4 correcciones respecto de R1 (`C-1`, `C-3`, `P-1`, categoría); 7 deltas de contrato solicitados y no aplicados. **Sin implementación, sin contratos modificados, sin SQL, sin deploy.**

**STOP. NO SQL. NO Production. NO deploy.**
