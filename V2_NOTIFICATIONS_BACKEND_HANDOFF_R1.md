# V2 · HANDOFF DE BACKEND — TAXONOMÍA CANÓNICA DE NOTIFICACIONES (R1)

**Gate:** `V2_NOTIFICATIONS_CANONICAL_TAXONOMY_MASTER_RECONCILIATION_R1`
**Destinatario:** AGENTE 2 — backend / Postgres / QA / Production
**Modo:** `DOCUMENTATION ONLY`
**Fuente de producto:** `V2_NOTIFICATIONS_CANONICAL_TAXONOMY_MASTER_R1.md`
**Copy congelado:** `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R2.md`
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1`

```
SQL_EJECUTADO        = NO
BACKEND_MUTADO       = NO
PRODUCTION_TOCADA    = NO
DEPLOY               = NO
PAQUETE_DE_MODERACION_EJECUTADO = NO
```

> Este documento **pide**, no hace. No contiene SQL ejecutable, no aplica migraciones y no toca ningún entorno. Cada exigencia es verificable por sí sola y cita su evidencia.

---

# §0 · Estado medido, sin adornos

| Objeto | Estado | Evidencia |
|---|---|---|
| Emisor de QA (vocabulario) | **15 eventos**, 7 categorías, 7 intents | `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql:391-400` |
| Paquete de moderación | **diseñado, validado 70/70, NO ejecutado** | `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_PREFLIGHT_R1.md` |
| Paquete, si se ejecutara tal cual | **18 eventos**, **9 categorías**, **9 intents** | `…QA_ONLY_SUBSTRATE_R2.sql:596-612` |
| Producto canónico | **21 eventos**, **8 categorías**, **10 intents** | fuente maestra `§A` |
| Productores de QA | 12 filas, **7 `BLOCKED`** por tablas fuente ausentes | `…QA_CERTIFICATION_CLOSEOUT_R1.md:49-61` |
| `report_status_changed` | aceptado por el paquete, **sin ningún productor** | fuente maestra `§G.4` |
| Productores de `photo_reveal_*` / `album_access_changed` / `system_notification` | **no existen** (sin fila en `8_PRODUCERS`) | fuente maestra `§A.2` |
| Production | **UNKNOWN**; recon agregado 2026-10-23; `PR-6` y `PR-7` abiertos | `…CLOSEOUT_R1.md:96-108` |

**Lo que hay que retener antes de leer el resto:** el paquete de moderación **no** deja QA en 21/21, ni siquiera en 18/21 producidos. Deja 18 de vocabulario y 17 de emisión, con dos desviaciones de taxonomía y un productor ausente.

---

# §1 · Invariantes (no negociables)

| ID | Invariante | Por qué |
|---|---|---|
| `N-1` | Un evento **transaccional** (`moderation_decision`, `moderation_appeal_result`) se emite y se proyecta **con independencia de toda preferencia de categoría** | Si `system.inApp` se apaga, la persona perdería el registro de su sanción. Una notificación perdida no se recupera |
| `N-2` | Apagar `system` silencia `system_notification` y `report_status_changed`; **no** silencia los dos transaccionales | El interruptor tiene que hacer lo que promete, y sólo eso |
| `N-3` | `actor = recipient` ⇒ **no se emite**, en el productor | Emitir y ocultar sigue sumando no leídas |
| `N-4` | Un evento de **feature oculta** (`opin_*`, `essence_*`) **no se emite** mientras su superficie esté desactivada | Abriría una puerta cerrada |
| `N-5` | Si A bloqueó a B, ninguna acción de B produce notificación para A: se suprime en el productor o se filtra **en la proyección y en el conteo** | Un contador que sube y baja al abrir la pantalla es peor que no tener contador |
| `N-6` | Ningún productor inserta en `notifications` directamente | Ya certificado en QA: `productores no insertan directo` |
| `N-7` | `REVOKE_OR_INVALIDATE_NEVER_CREATES_A_NOTIFICATION` | fuente maestra `§D.2` |
| `N-8` | El cliente tolera eventos e intents desconocidos; el productor **no** debe emitir nombres fuera de los 21 | `AC-N-11` protege la lectura, no autoriza a inventar |

---

# §2 · Enmiendas obligatorias **antes** de ejecutar el paquete de moderación

El paquete está validado y **no ejecutado**. Estas cuatro correcciones tienen coste cero hoy y coste real después.

## `E-01` · Categorías: de 9 a 8

`v_cats` declara `+report` y `+moderation` (`…QA_ONLY_SUBSTRATE_R2.sql:607-610`). El producto define **8** categorías y **no** adopta ninguna de las dos.

| Qué | Ahora | Debe ser |
|---|---|---|
| Tupla de categorías | 9 valores | **7 valores** (el paquete no necesita `support`, que es de otro gate) |
| Categoría emitida por `moderation_decision` (2 llamadas) | `'moderation'` | **`'system'`** |
| Categoría emitida por `moderation_appeal_result` | `'moderation'` | **`'system'`** |

**Por qué `system` y no `moderation`.** Una categoría de preferencia es, por construcción, un interruptor (`NotificationPreferencesVM.categories` es un `Record` exhaustivo). Un aviso transaccional bajo un interruptor produce **un control muerto**: el usuario lo apaga y el aviso llega igual (`N-1`). `system` ya agrupa avisos no silenciables y no añade superficie de preferencia. La silenciabilidad se resuelve en `N-1`, no eligiendo categoría.

**Riesgo si no se enmienda:** `p_category = 'moderation'` seguiría pasando la validación, y QA certificaría una taxonomía con dos categorías que el producto no define, sin etiqueta en el frontend (`N-FE-05`).

## `E-02` · Intents: adoptados, sin cambio

`v_kinds` con `+report` y `+moderation` **coincide** con el producto (10 intents). No se toca.

## `E-03` · Copy del aviso de sanción

`…QA_ONLY_RPC_R2.sql:586` emite el cuerpo **«Consulta el detalle en Ayuda y soporte.»** Es falso en tres sentidos: esa superficie sirve `SupportUnavailable`, es inalcanzable para una cuenta con `access_restricted` (`_app` exige elegibilidad) y soporte no tiene autoridad para explicar una moderación (`AUTH-3`).

| Qué | Ahora | Debe ser |
|---|---|---|
| Cuerpo de la sanción (`restrict`/`suspend`/`ban`) | `'Consulta el detalle en Ayuda y soporte.'` | **`''`** (vacío) |

El título ya dice el hecho. R2 §3.9.1 congela las tres variantes.

## `E-04` · Fallback de la apelación

`…QA_ONLY_RPC_R2.sql:918-921` usa `else 'La apelación se ha desestimado.'` ante un `p_outcome` no reconocido: el copy **afirma un hecho que no leyó**.

| Qué | Ahora | Debe ser |
|---|---|---|
| `else` del cuerpo | `'La apelación se ha desestimado.'` | **`'Hemos revisado tu apelación.'`** |

## `E-05` · Test local alineado

`…LOCAL_TEST_R2.sql:409` prueba el vocabulario emitiendo con categoría `'report'`. Tras `E-01` esa llamada debe usar `'system'`, o el test pasará por la razón equivocada (o fallará por la correcta, que es mejor, pero hay que actualizarlo a la vez).

## `E-06` · Rollback coherente

`…ROLLBACK_R2.sql` restaura `notification_emit` desde un snapshot previo. Con `E-01` aplicado, el snapshot sigue siendo válido (captura el estado anterior a 18 eventos). **No cambia nada**, pero el registro de ejecución debe anotar que la versión restaurada es la de **15 eventos / 7 categorías**, no la de 18/9.

```
ENMIENDAS_OBLIGATORIAS_ANTES_DE_EJECUTAR = 4 (E-01, E-03, E-04, E-05)
ENMIENDAS_DE_REGISTRO                    = 1 (E-06)
ENMIENDAS_QUE_NO_SE_HACEN                = 1 (E-02: ya coincide)
```

---

# §3 · Deltas de contrato solicitados (competencia de ingeniería, no aplicados)

El contrato es `approved/src/contracts/models.ts`. Este gate **no lo toca**.

| Pieza | Cambio | Valores resultantes |
|---|---|---|
| `NotificationEventName` | **+6** | 21 |
| `NotificationCategory` | **+1** (`support`) | 8 |
| `NotificationIntent` | **+3** (`support`, `report`, `moderation`) | 10 |
| `NotificationVM` | sin cambios de forma | — |
| `NotificationPreferencesVM.categories` | se amplía solo (es `Record`) | 8 claves |

**Orden recomendado:** aplicar el delta de tipos **antes** de encender cualquier productor, y aplicar los 6 nombres a la vez, no por oleadas: el tipo es el contrato de formato, no una promesa de disponibilidad.

**Consecuencia en pruebas de frontend (aviso, no acción):** `approved/src/test/design2-contract.test.ts:110-119` fija 15 eventos y 7 categorías exactas. Al aplicar el delta, esa prueba se actualiza en el mismo commit o se pone en rojo. Ver `N-FE-02`.

---

# §4 · El productor que falta: `report_status_changed`

| Hecho | Medido |
|---|---|
| El paquete añade el nombre al vocabulario | `…QA_ONLY_SUBSTRATE_R2.sql:602` |
| El cierre de expediente **no** emite | `…QA_ONLY_RPC_R2.sql:757` cambia `reports.status = 'closed'` y no llama al emisor |
| No hay ningún otro productor en el repo | única llamada con ese evento: el test local `…LOCAL_TEST_R2.sql:409` |

**`BE-N-06` — requisito.** El cierre de una denuncia debe emitir **una** `report_status_changed` al denunciante, con:

| Aspecto | Regla |
|---|---|
| Destinatario | `reports.reporter_id` |
| Momento | **sólo** al pasar a `closed`; `received` es acción propia y `reviewing` no aporta |
| Dedupe | `(recipient, reportId, 'closed')` |
| Copy | R2 §3.2, congelado |
| Privacidad | nunca el denunciado, ni el contenido, ni si hubo sanción |
| Identidad del reportero | nunca sale del expediente; ninguna RPC la devuelve (`…RPC_R2.sql:9`) |

Sin este productor, el evento número 18 es un nombre en una tupla. `18/21` seguiría siendo cierto como vocabulario y falso como producto.

---

# §5 · Soporte: 3 productores, fuera de este paquete

`support_ticket_reply`, `support_ticket_resolved`, `support_ticket_closed` **no** entran en el paquete de moderación ni en este handoff: tienen su propio contrato y su propio handoff (`V2_SUPPORT_TICKETS_BACKEND_HANDOFF_R1.md`, `SUP-BE-*`).

Lo único que este documento fija:

| Regla | Detalle |
|---|---|
| Nombres | los tres de arriba, y **ninguno más**. `created`, `updated`, `needs_info`, `reopened` están excluidos por decisión |
| Categoría | `support` (la octava) |
| Intent | `support{ticketId, messageId\|null}` |
| Precedencia | una acción = **una** notificación: si la acción trae mensaje, no se emite además `_resolved` |
| Actor propio | el cierre o la respuesta del **propio usuario** no se notifica |

Añadir el nombre al vocabulario **antes** de que exista el productor es aceptable (es lo que hace el paquete con `report_status_changed`), siempre que se diga. Lo que no es aceptable es contarlo como implementado.

---

# §6 · Foto y álbum: no crear eventos

| Suceso | Acción exigida |
|---|---|
| Reveal revocado **antes** de entregar la notificación | **Suprimir** la entrega de `photo_reveal_granted` (regla ya escrita: `v2-integration/push-architecture/CHACTIVO_V2_PUSH_PRIVACY_MODEL.md:130`) |
| Reveal revocado **después** de entregar | La fila **permanece**; no se borra, no se sustituye, no se emite un evento nuevo |
| Reveal invalidado / caducado | Nada. El estado del recurso lo dice |
| Cambio de permisos de álbum, incluida revocación | **Un** `album_access_changed`, con dedupe de 5 min. No «te lo quité» |
| `photo_reveal_rejected` | No se convierte en «revocado». Son hechos distintos y sólo el segundo no tiene evento |

**`BE-N-08`.** Si aparece una propuesta de `photo_reveal_revoked` o `_expired`, la respuesta está en la fuente maestra `§D.2`: el hecho ya está representado y un evento nuevo obliga a inventar copy para un no-hecho.

---

# §7 · Preferencias

## §7.1 Lo que no se toca

| Objeto | Regla |
|---|---|
| Las 7 categorías existentes | **Sin cambio** de nombres, claves, semántica ni valores por defecto |
| `private_requests.inApp` / `.push` | **Sin cambio** |
| `globalInApp` | Sigue **no mutable** (no está en `NotificationPreferencesPatch`) |
| `emailChannel` | Sigue `'not_implemented'` |

## §7.2 Lo que cambia solo

`NotificationPreferencesVM.categories` es `Record<NotificationCategory, NotificationCategoryPreference>`: al añadir `support` al tipo, la octava clave aparece sin migración de forma. **No hay cambio de contrato de datos**, sólo de tipo.

## §7.3 La proyección de lectura

`N-1`/`N-2` exigen que la **proyección** (no sólo el productor) separe los transaccionales del filtro por categoría. Hoy no hay proyección de lectura por categoría en QA que lo contradiga, pero tampoco una que lo garantice: al implementarla, los dos eventos de moderación se pintan siempre.

## §7.4 Production sigue rota en las preferencias

| ID | Estado | Consecuencia |
|---|---|---|
| `PR-6` | **ABIERTO** | la tabla de Production no es la canónica: 8 columnas legacy, **sin columna `preferences`**, FK a `auth.users`, ACL `arwdDxtm`, policy `own_all` |
| `PR-7` | **ABIERTO** | `notification_preferences_get` / `_update` referencian `up.preferences`, que no existe en Production |

Ninguno de los dos se resuelve con ningún certificado de QA: **QA y Production no comparten estado** (`QA_CERTIFIED ≠ PROMOTED`).

---

# §8 · Verificadores: qué no cubre ninguno

| Verificador | Cubre | No cubre |
|---|---|---|
| `V2_NOTIFICATIONS_P0_VERIFIER_R6` (72 checks) | 15 nombres, productores existentes, preferencias, lectura | los **6** nombres nuevos; la enmienda de categorías; `report_status_changed` como productor |
| `…VERIFIER_R2.sql` (moderación) | sustrato, permisos, RLS, alertas | **taxonomía**: ninguna aserción sobre categorías o intents de notificación |

**`BE-N-11` — verificador de taxonomía.** Hace falta uno que compruebe, sobre el emisor:

| # | Comprobación | Esperado |
|---|---|---|
| 1 | Los **21** nombres se aceptan | 21/21 |
| 2 | Los **6** excluidos se rechazan con `NOTIFICATION_EVENT_NOT_ALLOWED` | 6/6 |
| 3 | Categorías aceptadas = **8** exactas | 8/8 |
| 4 | `intent.kind` aceptados = **10** exactos | 10/10 |
| 5 | Una categoría fuera del conjunto se rechaza | 1/1 |
| 6 | Un `intent.kind` fuera del conjunto se rechaza | 1/1 |
| 7 | `actor = recipient` no produce fila ni contador | +0 filas |
| 8 | Un evento transaccional se emite con su categoría apagada (`N-1`) | 1 fila |
| 9 | Un evento normal **no** se emite con su categoría apagada (`N-2`) | 0 filas |

Sin las comprobaciones 8 y 9, `N-1` y `N-2` son intenciones. Son las dos que un verificador genérico nunca escribe.

---

# §9 · Production: qué haría falta para afirmar algo

| Paso | Estado |
|---|---|
| Lectura objeto-a-objeto de Production | **No existe** (sólo agregado 2026-10-23) |
| Resolver `PR-6` (colisión de tabla de preferencias) | **Abierto** |
| Resolver `PR-7` (funciones que referencian una columna inexistente) | **Abierto** |
| Aplicar el delta de contrato | **No** |
| Promover los 6 nombres y los productores | **No** |

```
PRODUCTION_IMPLEMENTED_COUNT = UNKNOWN
PRODUCTION_CHANGED           = NO
```

**`BE-N-13`.** Cualquier informe posterior que diga «implementado en Production» debe citar una lectura objeto-a-objeto con fecha. Un agregado no lo sostiene.

---

# §10 · Criterios de aceptación del backend

| ID | Caso | Esperado | Falla si |
|---|---|---|---|
| `BE-N-01` | Vocabulario del emisor tras la enmienda | 18 nombres, 7 categorías, 9 intents (paquete de moderación) | aparecen `report` o `moderation` como categoría |
| `BE-N-02` | `support_ticket_created` | `NOTIFICATION_EVENT_NOT_ALLOWED` | se acepta |
| `BE-N-03` | Aviso de sanción | título por tipo, **cuerpo vacío**, categoría `system` | el cuerpo nombra una superficie |
| `BE-N-04` | Resultado de apelación con valor desconocido | «Hemos revisado tu apelación.» | afirma un resultado |
| `BE-N-05` | Dos acciones sobre el mismo expediente | 2 filas, claves distintas | 1 fila colapsada o 3 filas |
| `BE-N-06` | Cierre de denuncia | 1 `report_status_changed` al denunciante | 0 (hoy) o 2 |
| `BE-N-07` | `notifications` con `event` fuera de los 21 (legacy) | el cliente no falla, no pinta fila, no cuenta | el centro rompe o el contador sube |
| `BE-N-08` | Reveal revocado antes de entregar | 0 entregas de `photo_reveal_granted` | 1 |
| `BE-N-09` | Reveal revocado después de entregar | la fila sigue; 0 eventos nuevos | se borra la fila o se emite `_revoked` |
| `BE-N-10` | Álbum con 3 cambios en 5 min | 1 fila | 3 |
| `BE-N-11` | Verificador de taxonomía | 9/9 comprobaciones | falta la 8 o la 9 |
| `BE-N-12` | `actor = recipient` | 0 filas, 0 contador | 1 fila oculta |
| `BE-N-13` | Informe de Production | cita lectura objeto-a-objeto con fecha | cita el agregado de 2026-10-23 |
| `BE-N-14` | Preferencias de las 7 categorías existentes | idénticas antes y después | cambia una clave o un valor por defecto |
| `BE-N-15` | Evento de feature oculta | 0 emisiones con superficie desactivada | 1 emisión que lleva a una ruta desactivada |
| `BE-N-16` | Bloqueo entre dos personas | 0 notificaciones, 0 contadores | sube el contador y baja al abrir |

`BE-N-01`, `BE-N-03`, `BE-N-06` y `BE-N-11` son los que un impulso de «dejarlo listo» rompería primero.

---

# §11 · Lo que este handoff no hace

No contiene SQL ejecutable. No crea ni modifica migraciones. No aplica el paquete de moderación. No toca el contrato. No toca Production ni QA. No abre decisiones del owner. No cambia ninguna preferencia. No añade eventos.

**STOP. NO SQL. NO Production. NO deploy.**
