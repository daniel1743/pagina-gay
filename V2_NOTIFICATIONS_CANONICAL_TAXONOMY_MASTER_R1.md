# V2 · TAXONOMÍA CANÓNICA DE NOTIFICACIONES — FUENTE MAESTRA (R1)

**Gate:** `V2_NOTIFICATIONS_CANONICAL_TAXONOMY_MASTER_RECONCILIATION_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / UX / COPY / CONTRATO DE NOTIFICACIONES / REGISTRO MAESTRO
**Modo:** `READ_ONLY PRODUCT RECONCILIATION / DOCUMENTATION ONLY`
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1` · contrato `2.0.0-design.2`
**Frontend canónico:** `v2-integration/approved` (no versionado en Git)

```
PRODUCT_CANONICAL_COUNT            = 21
NOTIFICATION_CATEGORIES            = 8
NOTIFICATION_INTENTS               = 10
CONTRACT_DECLARED_COUNT            = 15 / 21
COPY_MATRIX_COUNT                  = 21 / 21   (R1 tenía 19 / 21 → R2)
QA_CURRENT_IMPLEMENTED_COUNT       = 15 / 21
QA_AFTER_MODERATION_PACKAGE_COUNT  = 18 / 21
QA_EMITS_AFTER_PACKAGE_COUNT       = 17 / 21
PRODUCTION_IMPLEMENTED_COUNT       = UNKNOWN
HIDDEN_FEATURE_COUNT               = 6 / 21
OUTDATED_21_EVENT_REFERENCES       = 10 documentos
OWNER_DECISIONS_PENDING            = 0 (nuevas)
```

> **Este documento es la fuente única.** A partir de aquí, toda cifra sobre la taxonomía de notificaciones se cita contra este archivo. Los demás documentos no se borran: se clasifican (`§H`).

`NO SQL. NO backend mutation. NO Production. NO deploy. NO frontend code.` Nada de este gate cambia el contrato de ingeniería (`src/contracts/`), ni una fila, ni una capacidad.

## Cómo se citan los archivos aquí

Para que las citas no ocupen media línea, se usa `…NOMBRE.md:línea`. Las abreviaturas de este documento son:

| Abreviatura | Archivo |
|---|---|
| `models.ts` | `v2-integration/approved/src/contracts/models.ts` |
| `…ACCEPTANCE_R1.md` | `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_R1.md` |
| `…APPLIED_R1.md` | `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md` |
| `…BACKEND_PREFLIGHT_R1.md` | `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_PREFLIGHT_R1.md` |
| `…CLOSEOUT_R1.md` | `V2_NOTIFICATIONS_QA_CERTIFICATION_CLOSEOUT_R1.md` |
| `…PRODUCT_CONTRACT_R1.md` | `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1.md` |
| `…HANDOFF_R2.md` | `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R2.md` |
| `…QA_ONLY_SUBSTRATE_R2.sql` | `V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql` |
| `…QA_ONLY_RPC_R2.sql` | `V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_RPC_R2.sql` |
| `…LOCAL_TEST_R2.sql` | `V2_MODERATION_SUPERVISOR_STAFF_LOCAL_TEST_R2.sql` |
| `…VERIFIER_R2.sql` | `V2_MODERATION_SUPERVISOR_STAFF_VERIFIER_R2.sql` |
| `R2 §n` | `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R2.md` |

---

# §0 · Punto de partida: seis ejes que no se pueden sumar

Antes de este documento convivían cuatro cifras sobre «los eventos» y ninguna era falsa por sí sola. El error no era aritmético: era sumar ejes distintos.

| # | Eje | Valor | Qué mide | Fuente medida |
|---|---|---|---|---|
| 1 | **Contrato declarado** | **15** | Valores del tipo `NotificationEventName` | `approved/src/contracts/models.ts:101-116` |
| 2 | **Copy matrix R1** | **19** | Eventos con copy congelado | `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md:20` |
| 3 | **Producto canónico** | **21** | Conjunto definido y aprobado | `19` + `D-MOD-04=B` (`…OWNER_DECISIONS_APPLIED_R1.md:38`) |
| 4 | **QA hoy** | **15** | Eventos que el emisor de QA acepta | `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql:391-396` |
| 5 | **QA tras el paquete de moderación** | **18** | Idem, paquete diseñado y **no ejecutado** | `…QA_ONLY_SUBSTRATE_R2.sql:596-605` |
| 6 | **Production** | **UNKNOWN** | Idem, sin canal de lectura | `…QA_CERTIFICATION_CLOSEOUT_R1.md:104-108` |

**Regla que se deriva y que este documento aplica a partir de ahora:** ninguna cifra se escribe sin nombrar su eje. «Faltan 3» es una frase prohibida salvo que se diga *faltan 3 respecto de qué conjunto, en qué entorno*.

## §0.1 Las dos «21» no son la misma «21»

Este es el hallazgo central de la reconciliación, y es la razón por la que la cifra parecía moverse.

| «21» | Qué es | Qué contiene | Veredicto |
|---|---|---|---|
| **21 canónico** | `19` + `moderation_decision` + `moderation_appeal_result` | Eventos de producto vigentes | **Es el bueno.** Este documento |
| **21 identificados** | Inventario de auditoría del backend | Incluye `private_contact_request`, `private_contact_accepted`, `report_update`, salas y tickets legacy | `HISTORICAL_COUNT`. **No es el conjunto canónico** |

`V2_NOTIFICATIONS_EVENT_MATRIX_R1.md:50` dice «21 eventos identificados · 7 `BACKEND_ONLY` · 1 `CONTRACT_ONLY` · 13 `MISSING`», y `:202` aclara que tres de ellos (`private_contact_request`, `private_contact_accepted`, `report_update`) los emite el backend legacy y **el contrato no los conoce**. Coincidir en el número es una casualidad aritmética, no una coincidencia de conjunto. Quien lea ese documento como «la lista canónica» reintroduce dos eventos no adoptados y uno inexistente.

## §0.2 Corrección de mi propio resultado anterior

En el gate `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1` escribí **`NOTIFICATION_TAXONOMY_CONTRACT = 19/19 READY`**. Eso es correcto **para el eje 2** (la matriz de copy tenía 19 de 19) y **falso como afirmación sobre el producto**, porque el eje 3 ya estaba en 21 desde `D-MOD-04=B` el mismo día. La frase correcta era: *la matriz de copy cubre 19 de los 21 canónicos; faltan 2 filas de moderación*.

También allí traté el `18/21` de los documentos legales como una cifra a corregir. **No lo era.** `18/21` es el eje 5, un contador de implementación, y es exacto. La premisa equivocada del encargo de soporte era *nombrar* mal los tres que faltan, no el número.

```
CORRECCIÓN_DE_SALIDA_PROPIA = 1  (eje confundido: 2 por 3)
EJES_QUE_LA_CIFRA_18_21_NUNCA_CONFUNDIÓ = 0 documentos
```

---

# §A · Inventario completo

## §A.1 Identidad: quién recibe, quién actúa, qué se abre

| # | EVENT | CATEGORY | INTENT | DESTINATARIO | ACTOR | RECURSO |
|---|---|---|---|---|---|---|
| 1 | `private_message` | `messages` | `conversation{conversationId}` | Miembro de la conversación | Otro miembro | Conversación |
| 2 | `private_request_received` | `private_requests` | `request{requestId}` | Destinatario de la solicitud | Solicitante | Solicitud |
| 3 | `private_request_accepted` | `private_requests` | `conversation{conversationId}` | Solicitante | Destinatario original | Conversación creada |
| 4 | `private_request_rejected` | `private_requests` | `request{requestId}` | Solicitante | Destinatario original | Solicitud |
| 5 | `opin_comment` | `opin` | `opin{postId, null}` | Autor de la publicación | Comentarista | Publicación |
| 6 | `opin_reply` | `opin` | `opin{postId, commentId}` | Autor del comentario padre | Quien responde | Comentario |
| 7 | `opin_reaction` | `opin` | `opin{postId, null}` | Autor de la publicación | Quien reacciona | Publicación |
| 8 | `essence_reply` | `essences` | `essence{essenceId}` | Autor de la Esencia | Quien responde | Esencia |
| 9 | `essence_like` | `essences` | `essence{essenceId}` | Autor de la Esencia | Quien reacciona | Esencia |
| 10 | `essence_repost` | `essences` | `essence{essenceId}` | Autor de la Esencia | Quien repostea | Esencia |
| 11 | `photo_reveal_request` | `photo_reveal` | `reveal{requestId}` | Dueño de la foto | Quien la pide | Solicitud de revelado |
| 12 | `photo_reveal_granted` | `photo_reveal` | `reveal{requestId}` | Quien pidió | Dueño de la foto | Solicitud de revelado |
| 13 | `photo_reveal_rejected` | `photo_reveal` | `reveal{requestId}` | Quien pidió | Dueño de la foto | Solicitud de revelado |
| 14 | `album_access_changed` | `album` | `album{albumId, profileId}` | Dueño del álbum | Quien cambia permisos | Álbum |
| 15 | `system_notification` | `system` | `none` o intent cerrado | Audiencia de la plantilla | Sistema | Plantilla |
| 16 | `report_status_changed` | `system` | `report{reportId}` | Denunciante | Sistema (cierre de revisión) | Denuncia |
| 17 | `moderation_decision` | `system` | `moderation{caseReference}` | Autor afectado | Staff | Expediente |
| 18 | `moderation_appeal_result` | `system` | `moderation{caseReference}` | Apelante | Staff | Apelación |
| 19 | `support_ticket_reply` | `support` | `support{ticketId, messageId}` | Autor del ticket | Staff de soporte | Ticket |
| 20 | `support_ticket_resolved` | `support` | `support{ticketId, null}` | Autor del ticket | Staff de soporte | Ticket |
| 21 | `support_ticket_closed` | `support` | `support{ticketId, null}` | Autor del ticket | Staff de soporte | Ticket |

**Invariante de actor:** `actor = recipient` ⇒ no se emite, **en el productor** (no se emite y se oculta: eso seguiría sumando no leídas). Ninguna fila de arriba tiene al destinatario como actor.

**Nota sobre `category` nulo:** el `NotificationVM` declara `category: NotificationCategory | null` (`models.ts:130`). Las 8 categorías son la taxonomía, no una garantía por fila: un productor puede emitir sin categoría y el centro debe mostrarlo en un grupo neutro (`N-FE-05b`), no en una categoría adivinada.

## §A.2 Comportamiento: deduplicación, copy, implementación, clasificación

| # | EVENT | DEDUPE | COPY | IMPL. (QA) | FUENTE | CLASE |
|---|---|---|---|---|---|---|
| 1 | `private_message` | `(recipient, conversationId)`, una fila por conversación no leída | R2 §3.3 | `PRODUCER_CERTIFIED` | QA closeout `:62` | `CANONICAL_P0` |
| 2 | `private_request_received` | `(recipient, requestId)` | R2 §3.3 | `PRODUCER_BLOCKED` (sin `private_requests`) | QA closeout `:57` | `CANONICAL_P0` |
| 3 | `private_request_accepted` | `(recipient, requestId, 'accepted')` | R2 §3.3 | `PRODUCER_BLOCKED` | ídem | `CANONICAL_P0` |
| 4 | `private_request_rejected` | `(recipient, requestId, 'rejected')` | R2 §3.3 | `PRODUCER_BLOCKED` | ídem | `CANONICAL_P0` |
| 5 | `opin_comment` | `(recipient, commentId)` | R2 §3.4 | `PRODUCER_BLOCKED` (sin `opin_comments`) | QA closeout `:59` | `CANONICAL_HIDDEN_FEATURE` |
| 6 | `opin_reply` | `(recipient, replyCommentId)`; precedencia sobre `opin_comment` | R2 §3.4 | `PRODUCER_BLOCKED` | QA closeout `:60` | `CANONICAL_HIDDEN_FEATURE` |
| 7 | `opin_reaction` | agregada 15 min, `(recipient, postId)` | R2 §3.4 | `PRODUCER_BLOCKED` (sin `opin_reactions`) | QA closeout `:59` | `CANONICAL_HIDDEN_FEATURE` |
| 8 | `essence_reply` | `(recipient, replyId)` | R2 §3.5 | `PRODUCER_BLOCKED` | QA closeout `:61` | `CANONICAL_HIDDEN_FEATURE` |
| 9 | `essence_like` | agregada 15 min, `(recipient, essenceId)` | R2 §3.5 | `PRODUCER_BLOCKED` | ídem | `CANONICAL_HIDDEN_FEATURE` |
| 10 | `essence_repost` | `(recipient, essenceId, actorId)`, ventana 60 min | R2 §3.5 | `PRODUCER_BLOCKED` | ídem | `CANONICAL_HIDDEN_FEATURE` |
| 11 | `photo_reveal_request` | `(recipient, requestId, 'pending')` | R2 §3.6 | `EMITTER_ONLY` | matriz R1 §3.6 | `CANONICAL_P0` |
| 12 | `photo_reveal_granted` | `(recipient, requestId, 'granted')`; suprimida si el reveal se revoca antes de entregar | R2 §3.6 | `EMITTER_ONLY` | matriz R1 §3.6 · push privacy `:130` | `CANONICAL_P0` |
| 13 | `photo_reveal_rejected` | `(recipient, requestId, 'rejected')` | R2 §3.6 | `EMITTER_ONLY` | matriz R1 §3.6 | `CANONICAL_P0` |
| 14 | `album_access_changed` | `(recipient, albumId, actorId)`, ventana 5 min | R2 §3.7 | `EMITTER_ONLY` | matriz R1 §3.7 | `CANONICAL_P0` |
| 15 | `system_notification` | clave de plantilla del productor | R2 §3.7 (plantilla) | `EMITTER_ONLY` | matriz R1 §3.7 | `CANONICAL_P0` |
| 16 | `report_status_changed` | `(recipient, reportId, status)`; sólo `closed` | R2 §3.2 | `NOT_ACCEPTED` → `ACCEPTED` con el paquete · **sin productor** | matriz R1 §3.2 · preflight `:283` · RPC R2 `:757` (cierra sin emitir) | `CANONICAL_P0` |
| 17 | `moderation_decision` | `(recipient, action_id)`: una acción, una fila | R2 §3.9 | `NOT_ACCEPTED` → `ACCEPTED` con el paquete | `D-MOD-04=B` · RPC R2 `:485,579` | `CANONICAL_P0` |
| 18 | `moderation_appeal_result` | `(recipient, appeal_id)` | R2 §3.9 | `NOT_ACCEPTED` → `ACCEPTED` con el paquete | `D-MOD-04=B` · RPC R2 `:912` | `CANONICAL_P0` |
| 19 | `support_ticket_reply` | `(recipient, ticketId, messageId)`; colapsa `needs_info` | R2 §3.1 | `NOT_ACCEPTED` | matriz R1 §3.1 | `CANONICAL_P0` |
| 20 | `support_ticket_resolved` | `(recipient, ticketId, 'resolved')`; no se emite si la acción trae mensaje | R2 §3.1 | `NOT_ACCEPTED` | matriz R1 §3.1 | `CANONICAL_P0` |
| 21 | `support_ticket_closed` | `(recipient, ticketId, 'closed')`; nunca por cierre del propio usuario | R2 §3.1 | `NOT_ACCEPTED` | matriz R1 §3.1 | `CANONICAL_P0` |

**Códigos de implementación (no intercambiables):**

- `PRODUCER_CERTIFIED` — el productor se ejecutó y pasó en QA.
- `PRODUCER_BLOCKED` — el emisor acepta el nombre, el productor no es evaluable por falta de tabla fuente. **`BLOCKED` no es `PASS`.**
- `EMITTER_ONLY` — el emisor acepta el nombre; **no existe fila de productor** en `8_PRODUCERS`.
- `NOT_ACCEPTED` — el emisor rechaza el nombre hoy (no está en su vocabulario).

**Clases:**

- `CANONICAL_P0` — 15 eventos. Sin ellos el producto no cumple su promesa mínima.
- `CANONICAL_HIDDEN_FEATURE` — 6 eventos (OPIN ×3, Esencias ×3). Canónicos y **ocultos tras superficie** (`§F`).
- `EXCLUDED_BY_APPROVED_DECISION` — ver `§B.2`.
- `FUTURE` — 0 filas. Nada de esta taxonomía está «previsto para después»: o es canónico o está excluido por escrito.
- `SUPERSEDED` — 0 filas de evento. Lo superado son **documentos** (`§H`), no eventos.
- `UNKNOWN` — 0 filas. Production no es un evento desconocido: es un **entorno** desconocido (`§G`).

## §A.3 Lo que no es evento, y por qué (no se reintroduce)

| Nombre tentador | Estado | Motivo | Dónde |
|---|---|---|---|
| `support_ticket_created` | `EXCLUDED_BY_APPROVED_DECISION` | Acción propia + recibo en pantalla | matriz R1 `:177`; aceptación `AC-N-02` |
| `support_ticket_updated` | `EXCLUDED_BY_APPROVED_DECISION` | Genérico; solapa con los tres específicos | matriz R1 `:178` |
| `support_ticket_needs_info` | `EXCLUDED_BY_APPROVED_DECISION` | Siempre acompaña a un mensaje; se colapsa en `support_ticket_reply` | matriz R1 `:179` |
| `support_ticket_reopened` | `EXCLUDED_BY_APPROVED_DECISION` | Reapertura fuera de P0 | matriz R1 `:180` |
| `support_ticket_assigned` / `_priority_changed` | `EXCLUDED_BY_APPROVED_DECISION` | Interno, no visible al usuario | matriz R1 `:181` |
| `private_contact_request` | `SUPERSEDED` (no adoptado) | Sin superficie a la que abrir; el backend legacy lo emite y el contrato no lo conoce | matriz R1 `:186`; evento matrix `:202` |
| `private_contact_accepted` | `SUPERSEDED` (no adoptado) | Ídem | matriz R1 `:187` |
| `report_update` | `SUPERSEDED` (no adoptado) | El nombre canónico del hecho es `report_status_changed` | evento matrix `:202` |

**Requisito compensatorio vigente:** el cliente **ignora sin romper** un `event` que no conoce (`AC-N-11`). Si el backend legacy emite los tres superados, el centro no falla, no pinta una fila huérfana y **no incrementa el contador**.

---

# §B · Corrección de soporte

## §B.1 El conjunto, bien contado

Soporte aporta **3 eventos de 21**:

| Evento | Estado antes de este gate | Estado ahora |
|---|---|---|
| `support_ticket_reply` | canónico, no implementado | `CANONICAL_P0` |
| `support_ticket_resolved` | canónico, no implementado | `CANONICAL_P0` |
| `support_ticket_closed` | **ya canónico** en la matriz de 19 | `CANONICAL_P0` |

Y **2 nombres excluidos** (`support_ticket_created`, `support_ticket_updated`), que no se reintroducen «para alcanzar un número».

## §B.2 Por qué esto no reabre la decisión

`AC-N-02` exige **la ausencia** de `ticket_created`/`ticket_updated`/`needs_info`/`reopened`; es un criterio de aceptación, no una omisión. Añadirlos revertiría una decisión aprobada y rompería «una acción = una notificación» en el propio caso que la motivó (crear un ticket ya se confirma en pantalla).

## §B.3 La frase correcta

> La taxonomía canónica tiene **21 eventos**; soporte aporta **3** y excluye **2** por decisión escrita. `SUPPORT_SHARE = 3/21`, `SUPPORT_EXCLUDED = 2`.

---

# §C · Moderación

## §C.1 ¿Son canónicos? Sí, y por decisión aprobada

`D-MOD-04 = B`, `OWNER_APPROVED` (`…OWNER_DECISIONS_APPLIED_R1.md:38`): dos eventos nuevos, mínimo detalle, **carácter transaccional**. `D-MOD-04` **no se toca en este gate**; se aplica tal como está.

## §C.2 Ficha

| Aspecto | `moderation_decision` | `moderation_appeal_result` |
|---|---|---|
| **Destinatario** | Autor del contenido afectado, **o** titular de la cuenta sancionada | Apelante |
| **Actor** | Staff (`mod_audit` registra quién) | Staff revisor |
| **Recurso** | `moderation_case` | `moderation_appeal` |
| **Categoría** | `system` (`§C.3`) | `system` |
| **Intent** | `moderation{caseReference}` (`§C.3`) | `moderation{caseReference}` |
| **Dedupe** | `moderation_decision:{action_id}` | `moderation_appeal_result:{appeal_id}` |
| **Silenciable** | **No** — transaccional | **No** |
| **Push** | **No** (`§C.5`) | **No** |
| **Copy** | R2 §3.9 | R2 §3.9 |

## §C.3 Categoría e intent: la divergencia que hay que enmendar antes de ejecutar

El paquete de moderación, tal como está escrito, añade:

```
v_cats  = [...7..., 'report', 'moderation']       -- 9 categorías
v_kinds = [...7..., 'report', 'moderation']       -- 9 intents
```

`…QA_ONLY_SUBSTRATE_R2.sql:607-612`; las tres llamadas emiten `'moderation'` como categoría (`…QA_ONLY_RPC_R2.sql:486,580,913`).

Contra la fuente de producto, eso **no cuadra** y este documento lo resuelve por regla, no por decisión del owner:

| Pieza | Paquete | Maestro | Por qué |
|---|---|---|---|
| Categoría `report` | añade | **no** | La aceptación fija `report_status_changed` en `system` y su argumento («el volumen es bajo y no justifica una novena categoría») aplica igual (`…ACCEPTANCE_R1.md:240`) |
| Categoría `moderation` | añade | **no** | Una categoría de preferencia es, por construcción, un interruptor; un aviso transaccional bajo un interruptor es un **control muerto**. `system` ya agrupa avisos no silenciables |
| Intent `report` | añade | **sí**, adoptado | Ya canónico en la aceptación (`:246-247`); superficie ausente ⇒ `BLOCKED_FRONTEND` |
| Intent `moderation` | añade | **sí**, adoptado | El recurso existe (`moderation_case`); sin él, el aviso no tiene destino declarado |

```
NOTIFICATION_CATEGORIES_CANONICAL = 8   (7 + support)
NOTIFICATION_INTENTS_CANONICAL    = 10  (7 + support + report + moderation)
PACKAGE_CATEGORIES_ADOPTED        = 0 / 2
PACKAGE_INTENTS_ADOPTED           = 2 / 2
```

**Consecuencia medida.** El paquete **no se ha ejecutado** (`…BACKEND_PREFLIGHT_R1.md`): la enmienda cuesta tres líneas en el sustrato (`v_cats`) y tres literales de categoría en las llamadas; el verificador no comprueba categorías ni intents (`…VERIFIER_R2.sql`, sin aserciones de taxonomía). Si se ejecutara como está, QA aceptaría dos categorías que el producto no define y el centro tendría dos etiquetas sin contrato.

**Ninguna de estas dos categorías es `OD-S5`.** `OD-S5` (¿`report_status_changed` en `system` o en una categoría `safety`?) sigue **abierta y sin resolver aquí**. Mientras no se cierre, la categoría vigente es `system`, que es lo que la aceptación fija y lo que el paquete contradice.

## §C.4 Privacidad: lo que nunca aparece

Se mantiene íntegro `D-MOD-04=B` (`…APPLIED_R1.md:160-161`):

| Prohibido | In-app | Push |
|---|---|---|
| Identidad del denunciante | ✗ | ✗ |
| Texto denunciado | ✗ | ✗ |
| Notas internas / clasificación del modelo | ✗ | ✗ |
| Tipo y duración de la sanción a terceros | ✗ | ✗ |
| El expediente o su referencia a terceros | ✗ | ✗ |

El destinatario **sí** ve su propia situación («Tu cuenta está suspendida») porque es un hecho sobre su propia cuenta. La referencia del expediente viaja en el `intent` y vive en el recurso, no en el texto.

**Protección del denunciante:** `report_status_changed` sólo dice que **la revisión terminó**. No dice si hubo sanción, ni de qué tipo, ni a quién. Es la única notificación del conjunto cuyo destinatario no aprende nada del otro lado.

## §C.5 Push: prohibido hasta que exista plantilla segura

Un aviso de sanción en una pantalla de bloqueo lo lee cualquiera que esté cerca del teléfono. La regla de producto ya escrita («nada en la pantalla de bloqueo que no se diría en voz alta») y la jerarquía «el push es siempre igual o más restrictivo» obligan a decidir:

```
PUSH_ALLOWED(moderation_decision)      = NO
PUSH_ALLOWED(moderation_appeal_result) = NO
```

No es una omisión: es la decisión conservadora mientras no haya una plantilla de push aprobada que no revele estado de cuenta. El centro de notificaciones sigue siendo el registro; la persona lo ve al abrir la app. `MODERATION_PUSH_TEMPLATE = GAP` (no bloquea P0; bloquea prometer push de moderación).

## §C.6 Cuatro defectos medidos en el paquete

| ID | Defecto | Evidencia | Corrección |
|---|---|---|---|
| `C-1` | La sanción dice **«Consulta el detalle en Ayuda y soporte.»** — esa superficie hoy es `SupportUnavailable`, es inalcanzable para una cuenta restringida (`_app` exige elegibilidad) y soporte **no tiene autoridad** para explicar una moderación (`AUTH-3`) | `…QA_ONLY_RPC_R2.sql:586` | Cuerpo vacío; el título ya dice el hecho. Nada que prometer |
| `C-2` | No hay copy de push para ninguno de los dos eventos | ídem | `PUSH_ALLOWED = NO` (`§C.5`) |
| `C-3` | La rama `else` de la apelación afirma **«La apelación se ha desestimado»** ante un resultado desconocido: el copy inventa un hecho | `…QA_ONLY_RPC_R2.sql:920-921` | Fallback neutro: «Hemos revisado tu apelación.» |
| `C-4` | 2 categorías + 1 intent que el producto no define | `…QA_ONLY_SUBSTRATE_R2.sql:607-612` | Enmienda de `§C.3` |

`C-1` es el más caro: manda a una persona sancionada a un canal que no existe, que además no puede alcanzar, y que por contrato no puede contestarle.

## §C.7 Regla de precedencia (sin cambios)

Una acción genera **como máximo una** notificación. Decisiones previas intactas (`…PRODUCT_CONTRACT_R1.md:472-500`): `moderation_decision` y `moderation_appeal_result` son **transaccionales**, no agregables, no silenciables; las alertas de staff (`staff_alerts`) **no** son notificaciones de usuario y no entran en este conteo.

---

# §D · Foto y álbum: revocar, invalidar y caducar **no** inventan eventos

## §D.1 Lo que existe (4 eventos, no 7)

`photo_reveal_request`, `photo_reveal_granted`, `photo_reveal_rejected`, `album_access_changed`.

## §D.2 Los estados que **no** tienen evento, y por qué

| Suceso | ¿Evento? | Qué pasa en su lugar |
|---|---|---|
| Reveal **revocado** por quien concedió, antes de entregar el push | ❌ | Se **suprime** la entrega de `photo_reveal_granted` (`v2-integration/push-architecture/CHACTIVO_V2_PUSH_PRIVACY_MODEL.md:130`). No se emite un «revocado» |
| Reveal **revocado** después de entregar | ❌ | La notificación ya emitida **permanece** como registro del hecho; el destino deja de ser legible. **No** se emite un evento nuevo ni se borra la fila |
| Reveal **invalidado** (versión de foto cambiada, relación terminada) | ❌ | El `RevealRequestVM` pasa a `invalidated`; la notificación no cambia. Nada que contar |
| Reveal **caducado** | ❌ | Ídem |
| Cancelación por quien pidió | ❌ | Acción propia: no se notifica al otro lado |
| Cambio de permisos de un álbum (incluida la **revocación** de acceso) | ✅ | Es **un solo** `album_access_changed`: el hecho es «cambió el acceso», no «te lo quité». La dedupe de 5 min ya colapsa ediciones seguidas |

**Regla:** `REVOKE_OR_INVALIDATE_NEVER_CREATES_A_NOTIFICATION = TRUE`. Si alguien propone `photo_reveal_revoked`, la respuesta está aquí: el hecho ya está representado en el registro existente y en el estado del recurso.

## §D.3 Consecuencia para el destino (frontend)

Una notificación de reveal cuyo objeto ya no es legible **no** es un error: es un estado. El centro debe abrir un estado «Esta foto ya no está disponible» (±«Esta solicitud ya no está activa»), nunca un panel de error y nunca un dato obsoleto. Se entrega en el handoff de frontend (`N-FE-04`).

---

# §E · Privado y solicitudes: reconciliación con las preferencias

## §E.1 Qué hay hoy, medido

```ts
// approved/src/contracts/models.ts:134-145
export type NotificationCategoryPreference = { inApp: boolean; push: boolean };
export type NotificationPreferencesVM = {
  revision: string; globalInApp: boolean; globalPush: boolean;
  categories: Record<NotificationCategory, NotificationCategoryPreference>;
  emailChannel: 'not_implemented';
};
/** Only push and per-category switches are mutable here; the in-app center is not user-disabled. */
export type NotificationPreferencesPatch = {
  globalPush?: boolean;
  categories?: Partial<Record<NotificationCategory, Partial<NotificationCategoryPreference>>>;
};
```

Tres hechos que ordenan todo lo demás:

1. **`globalInApp` no es mutable** (no está en el patch). El centro in-app **no** se apaga entero.
2. **Las categorías son un `Record` exhaustivo**: añadir `support` **amplía el tipo solo**, sin migración de forma. No hay cambio de contrato de datos.
3. **No hay UI de preferencias en V2**: `NotificationPreferencesVM` sólo se referencia en `src/contracts/models.ts` y `src/contracts/ports.ts`. Ningún componente lo consume. Cualquier afirmación sobre «lo que el usuario ve en Ajustes» es hoy una afirmación sobre una pantalla que no existe.

## §E.2 Reconciliación por categoría (sin cambiar ninguna preferencia existente)

| Categoría | Eventos | Preferencia `inApp` | Preferencia `push` | Efecto de apagarla |
|---|---|---|---|---|
| `messages` | 1 | mutable | mutable | deja de pintarse / deja de enviarse |
| `private_requests` | 3 | mutable | mutable | ídem |
| `opin` | 3 | mutable | mutable | ídem — **categoría de feature oculta** (`§F`) |
| `essences` | 3 | mutable | mutable | ídem — feature oculta |
| `photo_reveal` | 3 | mutable | mutable | ídem |
| `album` | 1 | mutable | mutable | ídem |
| `support` | 3 | mutable | mutable | ídem |
| `system` | 4 | mutable | mutable | ídem, **salvo** los 2 transaccionales (`§E.4`) |

**No se cambia ninguna preferencia existente:** ni nombres, ni claves, ni semántica, ni valores por defecto. `private_requests` conserva su `inApp` y su `push` exactamente como están. Lo único que cambia es que el conjunto de claves del `Record` pasa de 7 a 8 cuando el contrato se actualice (delta de ingeniería, no de producto).

## §E.3 El defecto de Production que impide afirmar nada

`PR-6 PRODUCTION_USER_PREFERENCES_NAME_COLLISION` sigue **ABIERTO**: la tabla de Production **no es la canónica** — 8 columnas legacy, sin columna `preferences`, FK a `auth.users`, ACL `arwdDxtm`, policy `own_all` (`…QA_CERTIFICATION_CLOSEOUT_R1.md:96-99`). Las funciones `notification_preferences_get/update` referencian `up.preferences`, que en Production no existe (`PR-7`).

```
PREFERENCES_PRODUCTION_STATE = UNKNOWN
PREFERENCES_QA_STATE        = CANONICAL (tabla + 2 funciones certificadas)
```

Nada de esto se resuelve aquí: se registra para que ninguna cifra de «implementado» se apoye en Production.

## §E.4 El hueco que la categoría no resuelve: silenciar un transaccional

Si el `inApp` de `system` se apaga, **la proyección de lectura** dejaría de pintar los avisos de moderación y la persona perdería el registro de su sanción. La categoría elegida **no** resuelve esto: lo resuelve el productor y la proyección.

```
INVARIANTE N-1  Un evento transaccional (`moderation_decision`, `moderation_appeal_result`)
                se emite y se proyecta con independencia de toda preferencia de categoría.
INVARIANTE N-2  Apagar `system` silencia `system_notification` y `report_status_changed`;
                no silencia los dos transaccionales.
```

Sin `N-1` y `N-2`, cualquier categoría —`system` o una nueva— produce un control muerto o un aviso perdido. Es la razón por la que `§C.3` no crea una categoría `moderation`: no habría hecho nada por la silenciabilidad y habría añadido superficie de preferencia.

---

# §F · OPIN y Esencias: `HIDDEN_FEATURE_CANONICAL`

## §F.1 Estado

6 de 21 eventos pertenecen a dos features **ocultos** en V2:

| Feature | Eventos | Superficie |
|---|---|---|
| OPIN | `opin_comment`, `opin_reply`, `opin_reaction` | `/opin` desactivada en `/global` |
| Esencias | `essence_reply`, `essence_like`, `essence_repost` | `/esencias` presente, sin activar |

## §F.2 Las tres reglas

1. **Oculto no es eliminado.** Los 6 eventos siguen siendo canónicos; no pasan a `FUTURE` ni a `EXCLUDED`. Contarlos como «faltantes» sería falso; contarlos como «listos» también: son `CANONICAL_HIDDEN_FEATURE`.
2. **Productor apagado mientras la superficie esté oculta.** Una notificación de OPIN abriría `/opin`, que hoy está desactivada: sería un aviso que lleva a una puerta cerrada. Emitir sólo con superficie activa (`NO_EMITIR_SIN_SUPERFICIE = TRUE`).
3. **`PRODUCER_BLOCKED` por tabla ausente y ocultamiento son dos causas distintas.** QA no puede verificar esos productores porque faltan `opin_comments`, `opin_reactions` y las tres tablas de esencia (`…CLOSEOUT_R1.md:55-61`). Aunque se crearan, seguirían sin emitirse por la regla 2. No se confunden en ningún informe.

## §F.3 Consecuencia abierta (no bloqueante)

Con los 6 eventos sin productor, mostrar en Ajustes un interruptor de `opin` o `essences` sería un control muerto. Regla candidata, **no decidida aquí**:

```
OPEN_UX_RULE N-3  Una categoría se muestra en preferencias sólo si al menos un evento
                  de esa categoría es PRODUCER_CERTIFIED.
```

Hoy esa regla dejaría fuera `opin` y `essences`, y dejaría `support` fuera hasta que exista el canal. Es una recomendación de UX para cuando la pantalla exista; no cambia esta taxonomía.

---

# §G · Contadores separados (la regla que evita el próximo error)

## §G.1 Los nueve contadores vigentes

| Contador | Valor | Eje | Qué NO significa |
|---|---|---|---|
| `PRODUCT_CANONICAL_COUNT` | **21** | definido y aprobado | no significa implementado |
| `NOTIFICATION_CATEGORIES` | **8** | taxonomía | — |
| `NOTIFICATION_INTENTS` | **10** | taxonomía | 3 sin superficie navegable (`support`, `report`, `moderation`) |
| `CONTRACT_DECLARED_COUNT` | **15 / 21** | contrato de ingeniería | no es deuda de producto: es el orden de despliegue |
| `COPY_MATRIX_COUNT` | **21 / 21** (R2) | copy congelado | no significa emitido |
| `QA_CURRENT_IMPLEMENTED_COUNT` | **15 / 21** | emisor de QA | no significa productor existente |
| `QA_AFTER_MODERATION_PACKAGE_COUNT` | **18 / 21** | + `report_status_changed` + 2 de moderación | paquete **no ejecutado**; mide **vocabulario**, no emisión |
| `QA_EMITS_AFTER_PACKAGE_COUNT` | **17 / 21** | eventos con un productor que los emite | `report_status_changed` se acepta y **nadie lo emite** (`§G.4`) |
| `PRODUCTION_IMPLEMENTED_COUNT` | **UNKNOWN** | entorno Productivo | no es 0: es desconocido |
| `HIDDEN_FEATURE_COUNT` | **6 / 21** | canónicos tras superficie oculta | no son futuros ni excluidos |

## §G.2 La regla de redacción

> **Prohibido** escribir «faltan 3 eventos» sin nombrar (a) el conjunto de referencia y (b) el entorno.

Formas correctas:

- «QA acepta 15 de los 21 canónicos. Con el paquete de moderación aceptaría 18. Los 3 que quedan son los de soporte.»
- «El contrato declara 15 de los 21 canónicos: faltan 6 nombres, de los que 3 son de soporte, 1 de denuncia y 2 de moderación.»
- «Production no se puede contar: `PRODUCTION_IMPLEMENTED_COUNT = UNKNOWN`.»

Formas prohibidas: «faltan 3», «18/21 sigue incompleto», «la taxonomía está al 86 %».

## §G.3 Por qué Production es UNKNOWN y no 0

La única lectura de Production es un recon **agregado** del owner más una captura de catálogo `R2_2_PRODUCTION_POSTSTATE.json`, ambos del **2026-10-23** (`…CLOSEOUT_R1.md:104-108`), anteriores al paquete de moderación y al cierre de QA. Además `QA_CERTIFIED ≠ PROMOTED` (`L5`, ídem `:83`). Un agregado no permite decir qué eventos acepta el emisor de Production; decir «0» sería inventar.

---

## §G.4 El décimo octavo evento no lo emite nadie

El paquete de moderación **acepta** `report_status_changed` pero **no lo produce**. Medido:

| Comprobación | Resultado | Evidencia |
|---|---|---|
| El vocabulario del emisor lo incluye | **SÍ** | `…QA_ONLY_SUBSTRATE_R2.sql:602` |
| Alguna función lo emite | **NO** | el cierre de expediente cambia `reports.status` a `closed` y no llama al emisor (`…QA_ONLY_RPC_R2.sql:757`) |
| Algún otro archivo lo emite | **NO** | única llamada con ese evento en todo el repo: el test local `…LOCAL_TEST_R2.sql:409`, que sólo prueba el vocabulario |

Consecuencia: `18/21` es el techo de **vocabulario**; el techo de **emisión** es `17/21`, y el evento de denuncia nace `CONTRACT_ONLY` con productor pendiente. No es un defecto del paquete de moderación —la denuncia es otro dominio— pero sí lo es presentarlo como «18 de 21 listos» sin decirlo. El productor de `report_status_changed` es requisito de la superficie de denuncias y va en el handoff de backend (`BE-N-06`).

---

# §H · Documentos desactualizados (no se borra historial)

## §H.1 Clasificación

| Clase | Significado | Acción |
|---|---|---|
| `SUPERSEDED_BY_NOTIFICATION_MASTER_R1` | afirma una cifra o conjunto que este documento sustituye | se conserva; se anota; no se edita el fondo histórico |
| `HISTORICAL_COUNT` | cifra correcta en su momento, hoy pasada | se conserva como registro |
| `CONTRACT_COUNT` | describe el contrato `2.0.0-design.2`, no el producto | **vigente**: no es un error |
| `DIFFERENT_AXIS` | cuenta otra cosa con la misma cifra | se conserva; se advierte la trampa |

## §H.2 Las 10 referencias desactualizadas (`OUTDATED_21_EVENT_REFERENCES = 10`)

| # | Documento | Dice | Clase |
|---|---|---|---|
| 1 | `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md:20,224` | 19 eventos canónicos | `SUPERSEDED_BY_NOTIFICATION_MASTER_R1` → **R2** |
| 2 | `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_R1.md:241,263,317,385` | 19 eventos, 8 categorías, 9 intents | `HISTORICAL_COUNT` (2026-10-27, previo a `D-MOD-04=B`) |
| 3 | `V2_SUPPORT_NOTIFICATIONS_OWNER_DECISIONS_OD_S1_S8_R1.md:126` | conjunto de 19 eventos | `HISTORICAL_COUNT` |
| 4 | `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1.md:34,55` | «19 canónicos» | `SUPERSEDED_BY_NOTIFICATION_MASTER_R1` — **escrito el 2026-10-29, después de `D-MOD-04=B`: error mío, no histórico** |
| 5 | `V2_SUPPORT_TICKETS_OWNER_DECISION_PACKET_R1.md:25` | 19 eventos canónicos (cerrada) | `SUPERSEDED_BY_NOTIFICATION_MASTER_R1` |
| 6 | `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1.md:219` | «matriz canónica de 19 eventos» | `SUPERSEDED_BY_NOTIFICATION_MASTER_R1` (por su propio `D-MOD-04=B`) |
| 7 | `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISION_PACKET_R1.md:180` | «la taxonomía canónica tiene 19 eventos» | `HISTORICAL_COUNT` (antes de aplicar la decisión) |
| 8 | `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R1.md:595` | «ampliación de la taxonomía de 19 eventos» | `SUPERSEDED` por `…HANDOFF_R2.md:250` (21) |
| 9 | `V2_ADMIN_PANEL_V1_CAPABILITY_INVENTORY_R1.md:201` | «la taxonomía V2 es de 19 eventos» | `HISTORICAL_COUNT` (2026-10-28) |
| 10 | `V2_ADMIN_PANEL_V2_MODULE_PROPOSAL_R1.md:38` | «taxonomía de 19 eventos» | `HISTORICAL_COUNT` |

**Nota de honestidad sobre el nº 4:** los documentos 2, 3, 7, 9 y 10 son correctos para su fecha. El 4 no: se escribió el mismo día en que `D-MOD-04=B` fijó 21, y la cifra debió ser 21. Queda registrado como defecto propio, no como históricamente excusable.

## §H.3 Las dos «21» que no son el conjunto (`DIFFERENT_AXIS`)

| Documento | Qué dice | Trampa |
|---|---|---|
| `V2_NOTIFICATIONS_EVENT_MATRIX_R1.md:50,202` | 21 eventos identificados (backend + contrato) | incluye 3 no adoptados y 13 `MISSING`; **no** es la lista canónica |
| `V2_NOTIFICATIONS_GAP_MAP_R1.md:4` | remite a «(21 eventos)» | remite al inventario anterior |

## §H.4 Los documentos de contrato siguen vigentes (`CONTRACT_COUNT`)

`v2-integration/push-architecture/` describe el contrato `2.0.0-design.2`, que **sí** declara 15 eventos y 7 categorías: `CHACTIVO_V2_NOTIFICATION_CAPABILITY_MATRIX.md:121`, `…CONTRACT_REVISION_PROPOSAL.md:101,240`, `…BACKEND_DEPENDENCIES.md:116`, `…EVENT_MATRIX.md:363`. **4 archivos, 5 líneas: no están desactualizados; describen el eje 1.** No se tocan.

## §H.5 Los documentos que ya dicen 21 y no se tocan

`V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md:165`, `…HANDOFF_R2.md:29,250,544,632,652`, `V2_ESENCIAS_BACKEND_HANDOFF_REQUIREMENTS_R1.md:234`, `V2_OPIN_BACKEND_HANDOFF_REQUIREMENTS_R1.md:291`, `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1.md:147`. Son coherentes con este documento en el eje de eventos.

## §H.6 Los `18/21` no son un error y no se reclasifican

`V2_BACKEND_LEGAL_MODERATION_RECONCILIATION_PREFLIGHT_R1.md:39,462,530`, `V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R1.md:221`, `…R2.md:65`, `V2_LEGAL_BACKEND_IMPLEMENTATION_MAP_R1.md:81`, `V2_LEGAL_PACKAGE_CONSOLIDATED_R1.md:2379`, `…R2.md:2632`, `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_PREFLIGHT_R1.md:283,388`: **todos correctos** en el eje de implementación. Este documento no los corrige; los absorbe como `QA_AFTER_MODERATION_PACKAGE_COUNT`.

---

# §I · Matriz maestra de copy (semántica y estado)

El texto literal congelado vive en **`V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R2.md`**. Aquí, la semántica y el estado: es la vista que permite decidir sin abrir 21 fichas.

| EVENT | CAT | VISIBLE | TITLE_SEMANTIC | BODY_SEMANTIC | INTENT | DEDUPE | PRIVACY | STATUS |
|---|---|---|---|---|---|---|---|---|
| `private_message` | messages | SÍ | quién escribió | vacío | `conversation` | 1 por conversación | nunca el texto, ni alias en push | `COPY_READY` |
| `private_request_received` | private_requests | SÍ | quién quiere contactar | vacío | `request` | 1 por solicitud | nunca el texto introductorio | `COPY_READY` |
| `private_request_accepted` | private_requests | SÍ | aceptó tu solicitud | vacío | `conversation` | 1 por solicitud | alias sólo in-app | `COPY_READY` |
| `private_request_rejected` | private_requests | SÍ | no aceptó | vacío | `request` | 1 por solicitud | sin motivo (no existe) | `COPY_READY` |
| `opin_comment` | opin | SÍ | comentó tu publicación | vacío | `opin` | 1 por comentario | nunca el texto | `COPY_READY` · feature oculta |
| `opin_reply` | opin | SÍ | respondió a tu comentario | vacío | `opin` | 1 por respuesta | nunca el texto | `COPY_READY` · feature oculta |
| `opin_reaction` | opin | SÍ | reaccionó/reaccionaron | vacío | `opin` | agregada 15 min | recuento, no lista | `COPY_READY` · feature oculta |
| `essence_reply` | essences | SÍ | respondió a tu Esencia | vacío | `essence` | 1 por respuesta | nunca el texto | `COPY_READY` · feature oculta |
| `essence_like` | essences | SÍ | me gusta en tu Esencia | vacío | `essence` | agregada 15 min | alias sólo in-app | `COPY_READY` · feature oculta |
| `essence_repost` | essences | SÍ | reposteó tu Esencia | vacío | `essence` | 1 por actor / 60 min | alias sólo in-app | `COPY_READY` · feature oculta |
| `photo_reveal_request` | photo_reveal | SÍ | quiere ver tu foto | vacío | `reveal` | 1 por solicitud | push no dice alias ni «foto» | `COPY_READY` |
| `photo_reveal_granted` | photo_reveal | SÍ | aceptó mostrarte su foto | vacío | `reveal` | 1 por solicitud | alias sólo in-app | `COPY_READY` |
| `photo_reveal_rejected` | photo_reveal | SÍ | no aceptó tu solicitud | vacío | `reveal` | 1 por solicitud | sin motivo | `COPY_READY` |
| `album_access_changed` | album | SÍ | cambió el acceso a un álbum | vacío | `album` | 1 por álbum+actor / 5 min | nunca el nombre del álbum | `COPY_READY` |
| `system_notification` | system | SÍ | de plantilla | de plantilla | `none` / cerrado | clave de plantilla | nunca URL, sin PII | `COPY_READY` (plantillas) |
| `report_status_changed` | system | SÍ | tu denuncia se cerró | la revisión terminó | `report` | 1 por denuncia+estado | nunca denunciado ni sanción | `COPY_READY` · `OD-S5` abierta |
| `moderation_decision` | system | SÍ | decisión sobre tu contenido / estado de tu cuenta | vacío | `moderation` | 1 por acción | nunca reportero, texto ni notas | `COPY_READY` · push NO |
| `moderation_appeal_result` | system | SÍ | resultado de tu apelación | qué pasó con la decisión | `moderation` | 1 por apelación | idem | `COPY_READY` · push NO |
| `support_ticket_reply` | support | SÍ | respuesta en tu solicitud `{ref}` | el equipo respondió | `support` | 1 por mensaje, colapsa 15 min | nunca texto, asunto ni categoría | `COPY_READY` |
| `support_ticket_resolved` | support | SÍ | solicitud `{ref}` resuelta | invita a responder | `support` | 1 por ticket | nunca qué se hizo | `COPY_READY` |
| `support_ticket_closed` | support | SÍ | solicitud `{ref}` cerrada | abre una nueva | `support` | 1 por ticket | nunca el motivo | `COPY_READY` |

```
NOTIFICATION_COPY_MATRIX = COMPLETE   (21 / 21, 8 categorías, 10 intents)
NEW_COMMERCIAL_COPY      = 0          (ninguna pieza nueva de marketing; el único texto nuevo son 2 títulos de moderación reutilizados del paquete validado)
GAP                      = 1          (plantilla de push de moderación — declarada, no inventada)
```

---

# §J · Decisiones del owner

```
OWNER_DECISIONS_OPENED_BY_THIS_GATE = 0
OWNER_DECISIONS_RESOLVED_HERE       = 0
```

**Ninguna decisión nueva.** El criterio del gate —abrir sólo si dos comportamientos de producto **vigentes** son incompatibles y no hay decisión previa— no se cumple en ninguno de los dos puntos donde hubo discrepancia:

| Discrepancia | Por qué no es decisión del owner |
|---|---|
| Categoría de los eventos de moderación (`moderation` del paquete vs `system`) | El paquete **no está ejecutado**: no hay comportamiento vigente. Se resuelve por regla (`§C.3`), es reversible a coste cero y no crea ni quita una preferencia |
| Categoría de `report_status_changed` (`system` vs `safety`) | **Ya existe una decisión abierta**: `OD-S5`. Se cita, no se duplica (`§C.3`) |

## §J.1 Lo que este documento no reabre

| Decisión | Estado | Dónde se respeta |
|---|---|---|
| `D-MOD-04 = B` (2 eventos, transaccionales) | `OWNER_APPROVED`, intacta | `§C`, sin cambios |
| Exclusiones de soporte (`created`, `updated`, `needs_info`, `reopened`) | aprobadas | `§B`, `§A.3` |
| Preferencias existentes (7 categorías, `private_requests.inApp`) | vigentes | `§E.2`, sin un solo cambio |
| `private_contact_*` no adoptados | decidido | `§A.3` |
| OPIN/Esencias ocultos | vigente | `§F` |

## §J.2 Lo que sí queda abierto (heredado, no abierto aquí)

| ID | Asunto | Registro |
|---|---|---|
| `OD-S5` | ¿`report_status_changed` en `system` o en categoría `safety`? | aceptación `:240`, pendiente |
| `PR-6` | Colisión de nombres de `user_preferences` en Production | closeout QA `:96` |
| `PR-7` | `notification_preferences_get/update` rompen en Production | closeout QA `:97` |
| — | `MODERATION_PUSH_TEMPLATE = GAP` (`§C.5`) | este documento |

---

# §K · Handoffs y verificación

| Destino | Documento |
|---|---|
| Copy literal congelado (21 filas) | `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R2.md` |
| Documentos superados y su clasificación | `V2_NOTIFICATIONS_SUPERSEDED_REFERENCES_R1.md` |
| Invariantes y enmiendas exigidas al backend | `V2_NOTIFICATIONS_BACKEND_HANDOFF_R1.md` |
| Efecto sobre estado, copy y a11y del frontend | `V2_NOTIFICATIONS_FRONTEND_HANDOFF_R1.md` |

## §K.1 Verificación de este documento

| Comprobación | Resultado | Cómo se midió |
|---|---|---|
| Los 21 nombres existen en la matriz R2 | 21/21 | tabla `§A.2` ↔ R2 §3 |
| Los 21 son alcanzables en el conjunto canónico | 21/21 | 15 `models.ts` + 4 aceptación + 2 `D-MOD-04=B` |
| Ningún evento excluido aparece en el conjunto | 0 | `§A.3` |
| Categorías usadas ⊆ canónicas | 8 usadas / 8 definidas | `§A.1` |
| Intents usados ⊆ canónicos | 10 usadas / 10 definidas | `§A.1` |
| Actor ≠ destinatario en las 21 | 21/21 | `§A.1` |
| Cada evento con dedupe declarada | 21/21 | `§A.2` |
| Cada evento con regla de privacidad | 21/21 | R2 §3 |
| Cifras citadas sin eje | 0 | `§G` |
| Decisiones del owner nuevas | 0 | `§J` |
| `D-MOD-04` modificado | NO | `§C.1` |
| Preferencias existentes modificadas | NO | `§E.2` |
| Documentos borrados | NO | `§H` |

## §K.2 Verificadores que **no** pueden certificar esto

`V2_NOTIFICATIONS_P0_VERIFIER_R6` certificó 72 comprobaciones sobre el conjunto de 15; no conoce los 6 nombres restantes ni la enmienda de categorías. `…VERIFIER_R2.sql` (moderación) no comprueba taxonomía. **Ninguno de los dos dice nada sobre 21/21**: `QA_CERTIFIED` cubre lo que cubre (`§G.3`).

---

# §L · Bloque de salida

```
PRODUCT_CANONICAL_COUNT              = 21
CANONICAL_EVENTS                     = [private_message, private_request_received,
                                        private_request_accepted, private_request_rejected,
                                        opin_comment, opin_reply, opin_reaction,
                                        essence_reply, essence_like, essence_repost,
                                        photo_reveal_request, photo_reveal_granted,
                                        photo_reveal_rejected, album_access_changed,
                                        system_notification, report_status_changed,
                                        moderation_decision, moderation_appeal_result,
                                        support_ticket_reply, support_ticket_resolved,
                                        support_ticket_closed]
EXCLUDED_BY_APPROVED_DECISION        = [support_ticket_created, support_ticket_updated,
                                        support_ticket_needs_info, support_ticket_reopened,
                                        support_ticket_assigned, support_ticket_priority_changed]
NOT_ADOPTED_SUPERSEDED               = [private_contact_request, private_contact_accepted,
                                        report_update]
NOTIFICATION_CATEGORIES              = 8
NOTIFICATION_INTENTS                 = 10
QA_CURRENT_IMPLEMENTED_COUNT         = 15/21
QA_AFTER_MODERATION_PACKAGE_COUNT    = 18/21
QA_EMITS_AFTER_PACKAGE_COUNT         = 17/21
PRODUCTION_IMPLEMENTED_COUNT         = UNKNOWN
HIDDEN_FEATURE_COUNT                 = 6/21
OUTDATED_21_EVENT_REFERENCES         = 10
NOTIFICATION_COPY_MATRIX             = COMPLETE
NOTIFICATION_PRIVACY_CONTRACT        = PASS
OWNER_DECISIONS_PENDING              = 0
```

**Veredicto:** `V2_NOTIFICATIONS_CANONICAL_MASTER_READY`

21 eventos canónicos en una sola fuente, con categoría, intent, destinatario, actor, recurso, dedupe, copy, privacidad, estado de implementación y clasificación; 8 categorías y 10 intents reconciliados contra el contrato, la aceptación y el paquete de moderación; seis ejes de recuento separados; diez referencias desactualizadas clasificadas sin borrar historial; dos correcciones propias declaradas; cero decisiones del owner abiertas. **Sin SQL, sin mutación de backend, sin Production, sin deploy, sin código de frontend, sin contratos modificados.**

**STOP. NO SQL. NO Production. NO deploy.**
