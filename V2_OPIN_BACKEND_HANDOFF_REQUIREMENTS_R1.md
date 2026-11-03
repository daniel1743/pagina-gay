# V2 — Handoff de requisitos backend: OPIN histórico y OPIN live

**Gate:** `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1`
**Estado:** requisitos de diseño y preflight. **No** es una implementación, una migración ni una autorización de escritura.
**Decisiones aplicadas:** `D-OPIN-LEG-01=C`, `02=C`, `03=A`, `04=A+B`, `05=B (30 días, renovable)`, `PII-01=C`, `CUTOFF-01=B`.
**Base:** `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1.md`.
**Modo:** solo lectura. Sin SQL, sin Production, sin deploy, sin mutación de Firebase, sin activar OPIN.

---

## 0. Alcance y reglas duras

Este handoff cubre dos cosas distintas que comparten superficie:

1. **OPIN histórico:** archivo de contenido auténtico de V1, con autoría de archivo, PII redactada, actividad nueva de usuarios V2 y sin mutación de Firebase.
2. **OPIN live:** tablón de intenciones de usuarios V2, con ciclo de vida de 30 días, cierre/archivo, renovación y moderación.

Reglas duras:

- Firebase es **solo lectura**. Ninguna operación de V2 escribe en Firebase.
- Ningún payload público expone UID de Firebase, ID de documento de origen ni fingerprint de autor.
- Ningún avatar gris. La representación histórica es ilustración de archivo; la foto es una excepción autorizada.
- Ningún post sembrado es visible.
- Ningún huérfano se muestra sin relación demostrable.
- Ningún contador histórico se muestra sin verificación.
- Ninguna notificación se dirige a un autor histórico.
- Nada de esto se activa en este gate.

---

## 1. Modelo requerido (lógico, no DDL)

### 1.1 Procedencia y manifiesto

| Entidad | Campos mínimos | Reglas |
|---|---|---|
| `ArchiveManifest` | `manifestId`, `cutoffAt`, `exportedAt`, `source`, `postsCount`, `commentsCount`, `documentCount`, `manifestSha256`, `exporterVersion`, `redactionVersion`, `admissionPolicyVersion`, `status` | `cutoffAt = 2026-10-17T00:00:00Z`. Inmutable. `status ∈ exported → verified → imported → certified / blocked`. |
| `ArchiveDocument` | `manifestId`, `collection`, `sourceDocumentFingerprint`, `contentSha256`, `ordinal`, `included`, `exclusionReason` | El fingerprint es server-only. El hash se calcula sobre JSON canónico. |
| `ArchiveExclusion` | `manifestId`, `sourceDocumentFingerprint`, `kind` (`seeded`, `orphan`, `policy`, `duplicate`, `pii_blocked`), `reason`, `reviewedBy`, `reviewedAt` | Toda exclusión tiene motivo y queda contabilizada. No se borra el documento fuente. |

**Invariante de corte:** el import usa exclusivamente `ArchiveManifest` con `status = verified`. Si los conteos del export no coinciden con el manifiesto, el import se bloquea y se re-censa. El baseline observado es 264 posts / 462 comentarios, pero **manda el manifiesto**, no el número recordado.

### 1.2 Autoría histórica

| Entidad | Campos mínimos | Reglas |
|---|---|---|
| `LegacyAuthor` | `legacyAuthorId`, `displayNameSnapshot`, `presentationClass`, `legacyAvatarVariant`, `variantSet`, `photoSource`, `authorizationRef`, `sourceAuthorFingerprint` (server-only), `createdAt` | `legacyAuthorId` = UUIDv4 aleatorio, único. `sourceAuthorFingerprint` = HMAC-SHA-256(UID, secreto de servidor), solo para deduplicar; no reversible y nunca público. Prohibido `uuid_v5(uid)` o cualquier derivación del UID al ID. |
| `LegacyAuthor` (presentación) | `presentationClass ∈ anonymous_archive / named_archive`; `photoSource ∈ legacy_illustration / authorized_archival_photo`; `legacyAvatarVariant ∈ arch-01…arch-16`; `variantSet = arch-v1` | La variante se calcula una vez y se persiste. El cliente no la recalcula. Si `photoSource = authorized_archival_photo`, `authorizationRef` es obligatorio y la foto se rehostea; nunca hotlink. |

**Invariantes de autoría:**

- Mismo `sourceAuthorFingerprint` → mismo `legacyAuthorId` en todos los posts y comentarios.
- Mismo `legacyAuthorId` → misma variante y mismo `variantSet` en todas las superficies.
- `displayNameSnapshot` se conserva; si es «Anónimo» o vacío, se muestra «Anónimo». No se inventa.
- El autor histórico tiene `authorProfileId = null`, `canOpenAuthorProfile = false`, `canRequestPrivateChat = false`, `canStartPrivateChat = false`.

### 1.3 Posts históricos

| Campo | Regla |
|---|---|
| `historicalPostId` | ID opaco propio. No es el ID de Firebase. |
| `legacyAuthorId` | FK a `LegacyAuthor`. |
| `contentOriginal` | Solo almacenamiento restringido; nunca en payload público ni logs. |
| `contentDisplay` | Texto con PII redactada. Es lo único que se sirve. |
| `redactionFlags` | Lista de tipos retirados (`phone`, `social`, `url`, `other`). Sin el valor original. |
| `createdAt` | Fecha original del post. |
| `admissionClass` | `A`, `B`, `C`, `D`; solo `A` y `B` visibles. `C` no visible; `D` decide moderación. |
| `admissionReason` | Motivo legible internamente. |
| `isSeeded` | Si es `true`, no visible; ledger `seeded`. |
| `displayState` | `historical_archive` o `hidden_in_v2`. Nunca `expired`. |
| `discussionState` | `open` o `closed`. Independiente de `isHistorical`. |
| `historicalCommentCount` | Solo si se importaron y verificaron los comentarios visibles. Si no, `null`. |
| `historicalCommentCountVerified` | Booleano. Si es `false`, el contador no se muestra. |
| `manifestId`, `contentSha256` | Trazabilidad al manifiesto. |

**Invariantes de post histórico:**

- `isHistorical = true` y `displayState = historical_archive` salvo `hidden_in_v2`.
- `expiresAt = null`; nunca caduca.
- `canComment` puede ser `true`; no se apaga por ser histórico.
- `canEdit = false`, `canRemove = false`; el texto es inmutable.
- `canReport = true`; el contenido se puede reportar.
- `canLike`, `canReact`, `canFavorite` pueden ser `true` según reglas y estado.
- Un post `hidden_in_v2` no se sirve por `get` ni por `list`; devuelve no disponible sin filtrar contenido.

### 1.4 Comentarios históricos y cuarentena

| Campo | Regla |
|---|---|
| `historicalCommentId` | ID opaco propio. |
| `historicalPostId` | FK nullable. `null` solo en cuarentena. |
| `legacyAuthorId` | FK a `LegacyAuthor`. |
| `contentOriginal` / `contentDisplay` | Igual que en posts: original restringido, display redactado. |
| `createdAt` | Fecha original. |
| `admissionClass` | `A/B/C/D`. |
| `displayState` | `archived_read_only` o `hidden_in_v2`. |
| `quarantineReason` | Obligatorio si `historicalPostId = null`: `missing_post`, `ambiguous_relation`, `policy`. |
| `relationEvidence` | Obligatorio si se recuperó: tipo de evidencia y referencia. Sin PII. |

**Invariante de huérfanos:** todo comentario sin post tiene `historicalPostId = null` y `quarantineReason`; **nunca** se sirve en el feed ni en un detalle. Solo se adjunta si `relationEvidence` demuestra la relación. El ledger debe permitir contar 18 casos de origen y explicar cuántos se recuperaron y cuántos quedaron en cuarentena.

### 1.5 Actividad nueva y modelo live

| Entidad | Campos mínimos | Reglas |
|---|---|---|
| `OpinPost` (live) | `id`, `authorProfileId`, `content`, `createdAt`, `editedAt`, `discussionState`, `lifecycleState`, `expiresAt`, `closedAt`, `archivedAt`, `renewCount`, `lastActivityAt`, counters | `authorProfileId` obligatorio. Sin anónimos ni invitados. `expiresAt = createdAt + 30 días` (configurable por reglas). |
| `OpinComment` (live) | `id`, `postId`, `authorProfileId`, `content`, `createdAt`, `parentCommentId`, `targetKind` (`live` / `historical`), `origin`, `state` | `parentCommentId` debe pertenecer al mismo post. `targetKind = historical` permite comentar un post histórico sin convertirlo en live. |
| `OpinLike` | `postId`, `actorProfileId`, `createdAt` | Único por actor/post. Idempotente. |
| `OpinReaction` | `postId`, `actorProfileId`, `reaction`, `createdAt` | Una reacción por actor/post; el conjunto sale de reglas. |
| `OpinFavorite` | `postId`, `actorProfileId`, `createdAt` | Privado; no notifica al autor. |
| `Report` | `id`, `targetType`, `targetId`, `reporterProfileId`, `category`, `details`, `state`, `receiptId` | `targetType ∈ profile/opin/comment/message`; para este handoff, `opin` y `comment`. |
| `ModerationCase` | `id`, `targetType`, `targetId`, `reason`, `state`, `assignee`, `createdAt`, `decidedAt` | Estados: `received → triaged → in_review → actioned → appealed → closed`; `upheld`/`reversed` son `Appeal.outcome`. |
| `ModerationAction` | `id`, `caseId`, `actorStaffId`, `action`, `reason`, `createdAt`, `reversible` | `action ∈ hide/close_discussion/remove/warn/suspend/escalate`. |
| `AuditEvent` | `id`, `actorId`, `actorRole`, `action`, `targetType`, `targetId`, `before`, `after`, `reason`, `createdAt` | Inmutable. Sin PII innecesaria. |
| `Notification` | `id`, `recipientProfileId`, `eventType`, `targetType`, `targetId`, `actorProfileId`, `dedupeKey`, `createdAt`, `readAt` | Ver §7. |

**Invariantes de actividad nueva:**

- Toda actividad nueva de un post histórico se guarda en Supabase con `targetKind = historical`; no se escribe en Firebase.
- El actor es siempre un usuario V2 autenticado; nunca un autor histórico.
- Un comentario nuevo en un post histórico no notifica a nadie del lado histórico.
- Un reply a un comentario histórico no notifica al histórico; un reply a un comentario nuevo notifica al autor V2 del padre.
- Los contadores actuales e históricos se guardan y se sirven por separado.

---

## 2. Invariantes verificables

| ID | Invariante | Verificación |
|---|---|---|
| `OPI-I01` | El import usa solo un manifiesto `verified` con `cutoffAt = 2026-10-17T00:00:00Z`. | El job rechaza cualquier otro manifiesto; test negativo. |
| `OPI-I02` | El SHA-256 del manifiesto y los hashes por documento verifican antes de importar. | Corromper un byte y comprobar bloqueo. |
| `OPI-I03` | No existe ninguna ruta de escritura a Firebase desde V2. | Revisión de dependencias + test de red que falle si hay escritura. |
| `OPI-I04` | Ningún payload público contiene UID, ID de documento fuente ni `sourceAuthorFingerprint`. | Inspección de respuestas y búsqueda de patrones. |
| `OPI-I05` | `legacyAuthorId` es UUIDv4 aleatorio, no derivado del UID. | Muestreo + revisión del generador. |
| `OPI-I06` | Mismo autor de origen → mismo `legacyAuthorId`; mismo ID → misma variante y `variantSet`. | Fixture con post y comentario del mismo autor. |
| `OPI-I07` | Un autor histórico siempre tiene `authorProfileId=null` y las tres capacidades en `false`. | Validador de contrato + payload. |
| `OPI-I08` | La representación por defecto es `legacy_illustration`; no hay silueta gris, iniciales ni `UserXIcon`. | Snapshot visual + búsqueda de componentes. |
| `OPI-I09` | Una foto histórica solo se sirve si `photoSource=authorized_archival_photo`, hay `authorizationRef` y está rehosteada. | Caso positivo y negativo; no hotlink. |
| `OPI-I10` | Los 8 posts sembrados no aparecen en ningún listado ni detalle públicos. | Conteo y búsqueda por IDs. |
| `OPI-I11` | Todo comentario huérfano está adjunto con evidencia o en cuarentena; ninguno visible sin post. | Conteo 18 de origen; cero visibles sin padre. |
| `OPI-I12` | El contenido display no contiene teléfonos ni datos de contacto; el original no es accesible desde cliente. | Escaneo de 25 posts + 3 comentarios; prueba de acceso. |
| `OPI-I13` | No hay PII en logs, analytics, errores ni payloads de realtime. | Revisión de logs y trazas. |
| `OPI-I14` | Un post histórico admisible acepta comentario, reply, like, reacción, favorito y reporte. | Matriz funcional. |
| `OPI-I15` | No existe follow, perfil ni chat para un autor histórico. | Búsqueda de rutas/acciones; intento directo. |
| `OPI-I16` | `canComment` no es `false` solo por `isHistorical`; solo por cierre o moderación. | Fixtures corregidos + test. |
| `OPI-I17` | `historicalCommentCount` se muestra solo si `historicalCommentCountVerified=true`; nunca se suma sin etiqueta. | Casos verificado/no verificado. |
| `OPI-I18` | Un post histórico nunca tiene `expiresAt` ni pasa a `expired`. | Job de ciclo de vida lo ignora. |
| `OPI-I19` | Un post live se cierra/archiva a los 30 días; sigue visible como cerrado; no se borra automáticamente. | Reloj simulado + job. |
| `OPI-I20` | `opin.renew` solo lo ejecuta el autor, sobre un post cerrado/archivado, y resetea el reloj a 30 días. | Permisos + reloj. |
| `OPI-I21` | El texto histórico es inmutable: `update` y `remove` lo rechazan. | Intentos directos. |
| `OPI-I22` | Un post `hidden_in_v2` no se sirve ni filtra contenido. | `get`/`list` devuelven no disponible. |
| `OPI-I23` | Un reply solo acepta un padre del mismo post; no hay ciclos. | Casos cruzados y ciclos. |
| `OPI-I24` | Reacciones solo del conjunto de reglas; una por actor/post; idempotente. | Repetición y valor inválido. |
| `OPI-I25` | Like y favorito son idempotentes; el favorito no notifica al autor. | Repetición + bandeja. |
| `OPI-I26` | Reporte devuelve recibo y entra a cola; no hay reporte duplicado en la ventana de reglas. | Repetición. |
| `OPI-I27` | Toda acción de moderación deja `ModerationAction` + `AuditEvent`; ocultar/cerrar no borra el archivo histórico ni muta Firebase. | Prueba de acción + revisión de Firebase. |
| `OPI-I28` | El supervisor puede revertir una acción; el moderador no puede cambiar su propio rol. | Matriz de roles. |
| `OPI-I29` | Una acción = una notificación; no hay auto-notificación; like/favorito no notifican; los históricos nunca son destinatarios. | Bandeja + dedupe. |
| `OPI-I30` | `realtime.opin` no filtra PII, respeta audiencia y permite backfill tras reconexión. | Suscripción + reconexión. |

---

## 3. Operaciones requeridas

Las 15 primeras ya existen en `ports.ts`; las marcadas `NEW` son requisitos de este handoff.

| Operación | Tipo | Autorización | Entrada / salida | Notas |
|---|---|---|---|---|
| `opin.list` | query | Usuario V2 elegible | `mode: all/live/historical`, filtros, cursor → página de `OpinPostVM` | `mode=historical` exige `opin.historical`. No incluye sembrados ni huérfanos. |
| `opin.get` | query | Usuario V2 elegible | `postId` opaco → `OpinPostVM` | Histórico por ID opaco; `hidden` devuelve no disponible. |
| `opin.create` | mutation | Usuario V2 elegible, 18+, no bloqueado | `content` → `OpinPostVM` | Solo live. Rechaza intención anónima/invitado. |
| `opin.update` | mutation | Autor del post live | `postId`, `content` → `OpinPostVM` | Rechaza histórico. Deja `editedAt`. |
| `opin.setState` | mutation | Autor live o moderador | `postId`, `discussionState` → `OpinPostVM` | Histórico: solo moderación vía `opin.moderate`. |
| `opin.renew` **NEW** | mutation | Autor del post live | `postId` → `OpinPostVM` | Solo `closed`/`archived`; resetea `expiresAt` a +30 días. |
| `opin.remove` | mutation | Autor del post live | `postId` → confirmación | Soft delete. Rechaza histórico. |
| `opin.listComments` | query | Usuario V2 elegible | `postId`, `origin`, cursor → página | `origin ∈ all/historical/live`. |
| `opin.addComment` | mutation | Usuario V2 elegible | `postId`, `content` → comentario | Acepta post live o histórico admisible. |
| `opin.reply` | mutation | Usuario V2 elegible | `postId`, `parentCommentId`, `content` → comentario | Padre del mismo post; padre histórico permitido; sin notificación al histórico. |
| `opin.removeComment` | mutation | Autor del comentario o moderador | `commentId` → confirmación | Soft delete. No borra histórico. |
| `opin.setLike` | mutation | Usuario V2 elegible | `postId`, `desired` → post | Histórico permitido. |
| `opin.setReaction` | mutation | Usuario V2 elegible | `postId`, `reaction`, `desired` → post | Reacción del conjunto de reglas. |
| `opin.setFavorite` | mutation | Usuario V2 elegible | `postId`, `desired` → post | Histórico permitido. No notifica. |
| `opin.listFavorites` | query | Propio usuario | cursor → página | Solo favoritos propios. |
| `opin.shareIntent` | query | Usuario V2 elegible | `postId` → `{postId, internalRoute}` | No publica por sí sola. |
| `opin.moderate` **NEW** | mutation | Staff con rol moderador/supervisor | `targetType`, `targetId`, `action`, `reason` → caso/acción | Acciones: `hide`, `close_discussion`, `remove`, `warn`, `suspend`, `escalate`. Histórico: solo flags V2. |
| `opin.listMine` **NEW (P1)** | query | Propio usuario | cursor → página | Necesaria solo si se habilita «Mis OPIN»; puede diferirse. |
| `moderation.listQueue` **NEW** | query | Staff | filtros, cursor → casos | Cola compartida OPIN/Esencias. |
| `moderation.getCase` **NEW** | query | Staff | `caseId` → caso + historial | Sin datos privados de chat. |
| `moderation.decide` **NEW** | mutation | Staff | `caseId`, `decision`, `reason` → caso | Debe registrar `AuditEvent`. |
| `moderation.appeal` **NEW** | mutation | Autor afectado | `caseId`, `reason` → caso | Apelación humana. |
| `archive.getManifest` **NEW** | query interna | Servicio/ops, no usuario | `manifestId` → manifiesto + hashes | No público. |
| `realtime.opin` | suscripción | Usuario V2 elegible | canal por feed/post | Fallback a polling si no se certifica. |

**Prohibido:** `opin.createHistorical`, `opin.import` público, `opin.claimLegacyAuthor`, `opin.followLegacyAuthor`, cualquier operación que escriba en Firebase.

---

## 4. Permisos

| Actor | Leer OPIN | Crear | Editar/borrar | Comentar/reaccionar | Moderar | Archivo |
|---|---|---|---|---|---|---|
| Visitante / no autenticado | No | No | No | No | No | No |
| Usuario V2 elegible (18+, onboarding, no bloqueado) | Sí | Sí | Solo lo propio live | Sí | No | Solo lectura |
| Autor live | Sí | Sí | Sí, sobre lo propio | Sí | No | Solo lectura |
| Autor histórico | — | — | — | — | — | Sin sesión; no existe como actor |
| Moderador | Sí | No | Ocultar/cerrar/eliminar soft; no restaura | No como usuario | Sí (`restrict` ≤7 días; sin `suspend`/`ban`) | Flags V2 (ocultar/cerrar) |
| Supervisor | Sí | No | Revisar/revertir | No como usuario | Sí + auditoría (`suspend` ≤30 días y `ban`) | Flags V2 |
| Servicio de archivo | Manifiesto | No | No | No | No | Import/certificación |

Reglas adicionales:

- Un usuario bloqueado o suspendido no puede crear, comentar, reaccionar ni reportar; sí puede leer si la política lo permite.
- Nadie puede actuar «como» un autor histórico.
- El autor de un comentario puede borrarlo; el moderador puede ocultarlo, pero no borrar el histórico.
- El supervisor no puede leer chats privados ni suplantar cuentas.

---

## 5. Privacidad

| Requisito | Regla |
|---|---|
| UID de Firebase | Nunca público. Solo fingerprint HMAC server-only para deduplicar. |
| `legacyAuthorId` | UUID aleatorio; no derivado del UID; no expuesto como identificador de cuenta. |
| PII telefónica | Redacción en importación; `contentDisplay` sin el dato; original en almacenamiento restringido y auditado. Marcador visible. |
| Fotos | Por defecto ilustración. Excepción solo con `authorizationRef`, consentimiento documentado, rehosting y etiqueta. Sin hotlinks. |
| Logs y errores | Sin contenido, sin PII, sin UIDs. |
| Analytics | Sin texto de OPIN; solo eventos agregados y no sensibles. |
| Retención histórica | Permanente como patrimonio; original restringido; display público según admisibilidad. |
| Retención live | 30 días activo, luego cerrado/archivado visible; sin borrado automático. |
| Borrado de cuenta | Fuera de alcance de este handoff; no prometer hasta decisión legal. |
| Índices y búsqueda | Solo `contentDisplay`; nunca `contentOriginal` ni fingerprints. |
| Acceso interno | Mínimo privilegio; lectura de originales auditada. |

---

## 6. Moderación

### 6.1 Pre-publicación (live y actividad nueva)

- Contacto, teléfono, redes, URLs de contacto.
- Spam, suplantación, amenaza, doxxing, contenido ilegal, menores.
- Contexto, no solo palabras: una palabra sexual legítima no bloquea por sí sola.
- Resultado: `allow`, `review`, `block`. Si `review`, no se publica hasta decisión humana.

### 6.2 Reportes

- Categorías desde reglas; el reporte devuelve recibo.
- Cola con prioridad, contexto, historial del actor y estado.
- Duplicados en la ventana de reglas se agrupan; no se crean casos duplicados.
- El reportante recibe acuse; el desenlace se comunica cuando la política lo permite.

### 6.3 Acciones y auditoría

| Acción | Efecto | Reversible | Nota |
|---|---|---|---|
| `hide` | Contenido no visible; no borrado | Sí | Histórico: solo flag V2. |
| `close_discussion` | No se aceptan comentarios; se conserva el contenido | Sí | Autor o moderador. |
| `remove` | Soft delete; no visible | Sí, por supervisor | No aplica a histórico. |
| `warn` | Aviso al autor | No | Requiere cuenta activa. |
| `suspend` | Suspensión de cuenta | Sí, por supervisor | Depende de `staff_memberships` y cuenta. |
| `escalate` | Pasa a supervisor | — | Registro obligatorio. |

- Toda acción deja `ModerationAction` + `AuditEvent` con actor, rol, motivo y fecha.
- Sin shadow bans: el estado de moderación se comunica cuando la política lo permite.
- El histórico no se muta en Firebase: `hide`/`close` son flags de V2.
- El supervisor puede revertir; el moderador no puede cambiar su propio rol.
- La moderación no accede a chats privados.

---

## 7. Notificaciones

| Evento | Disparador | Destinatario | Exclusión | Agregación |
|---|---|---|---|---|
| `opin_comment` | Comentario nuevo en post live | Autor del post | No auto-notificación; post histórico no tiene autor → sin destinatario | Una por post/ventana, con contador |
| `opin_reply` | Reply a un comentario | Autor V2 del comentario padre | Padre histórico → sin destinatario; auto-respuesta → sin notificación | Una por hilo/ventana |
| `opin_reaction` | Reacción añadida | Autor del post live | No auto-notificación; histórico sin autor → sin destinatario; quitar reacción no notifica | Una por post/ventana |
| Like | — | — | Sin notificación | — |
| Favorito | — | — | Sin notificación | — |
| `moderation_decision` | Acción de moderación aplicada | Autor / cuenta afectada V2 | Sin identidad del reportero, sin texto denunciado, sin notas internas; transaccional | Una por acción |
| `moderation_appeal_result` | Apelación decidida | Apelante | Sin detalles internos | Una por apelación |

Reglas:

- Una acción = una notificación. `dedupeKey` por evento + actor + target + acción.
- Preferencias por categoría; apagar no borra el evento.
- `realtime.notifications` si está certificado; si no, polling.
- Nunca se notifica a un autor histórico: no tiene cuenta ni bandeja.
- `moderation_decision` y `moderation_appeal_result` son canónicos desde `D-MOD-04=B`; la taxonomía global pasa a 21 eventos y ninguno revela al reportero.
- El texto de la notificación no incluye PII ni el contenido completo.

---

## 8. Realtime

| Requisito | Regla |
|---|---|
| Canal | `realtime.opin` por feed y por post; `realtime.notifications` para la bandeja. |
| Eventos | `post_created`, `post_updated`, `post_state_changed`, `comment_created`, `comment_removed`, `counts_changed`. |
| Payload | IDs y campos mínimos; sin UID, sin fingerprint, sin PII, sin `contentOriginal`. |
| Audiencia | Solo usuarios elegibles con acceso al target; un post `hidden` no se emite. |
| Duplicados | El cliente deduplica por `eventId`; una acción no genera dos notificaciones. |
| Reconexión | Backfill por cursor/`lastEventId`; no se pierden eventos. |
| Fallback | Si `realtime.opin` no se certifica, la UI usa polling; el producto no depende de realtime para funcionar. |
| Presencia | Prohibida en OPIN; no se emite ni se infiere estado «en línea». |

---

## 9. Estados

### 9.1 Post live

```
active --30 días--> archived --renew--> active
  |                    |
  | autor/mod          | autor
  v                    v
closed --renew--> active
  |
  | autor
  v
removed (soft delete)

cualquier estado --moderación--> hidden
hidden --supervisor--> estado anterior
```

- `active`: recibe actividad; `expiresAt` vigente.
- `closed`: no recibe comentarios nuevos; sigue visible; renovable.
- `archived`: cierre por antigüedad a los 30 días; visible como cerrado; renovable; **no se borra**.
- `removed`: soft delete del autor; no visible; reversible por supervisor si hay disputa.
- `hidden`: moderación; no visible; reversible.
- `renew`: solo autor; resetea `expiresAt` a +30 días; conserva historial.

### 9.2 Post histórico

```
historical_archive --moderación--> hidden_in_v2
hidden_in_v2 --supervisor--> historical_archive
discussionState: open <--> closed (moderación)
expiresAt: null siempre
```

- No hay `removed` ni `expired`.
- `hidden_in_v2` no se sirve.
- El texto y los comentarios históricos son inmutables.

### 9.3 Comentario

- Live: `visible → hidden / removed`.
- Histórico: `archived_read_only → hidden_in_v2`; no se edita.
- Huérfano: `quarantine → attached` solo con evidencia; nunca visible en cuarentena.

### 9.4 Caso de moderación

`received → triaged → in_review → actioned → appealed → closed`; `upheld`/`reversed` son `Appeal.outcome`, no estados del caso (ver `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R2.md` §3.3).

---

## 10. Criterios QA

| ID | Criterio | Resultado esperado |
|---|---|---|
| `OPI-QA-01` | Manifiesto con corte `2026-10-17T00:00:00Z` y SHA-256 verificable. | Hash válido; import aceptado. |
| `OPI-QA-02` | Manifiesto alterado o conteos inconsistentes. | Import bloqueado; sin escritura. |
| `OPI-QA-03` | Importación con Firebase inaccesible después del export. | Import funciona desde el manifiesto. |
| `OPI-QA-04` | Intento de escritura en Firebase desde V2. | Ninguna ruta; test falla. |
| `OPI-QA-05` | Payload de post/comentario histórico. | Sin UID, sin ID de origen, sin fingerprint. |
| `OPI-QA-06` | Mismo autor en post y comentario. | Mismo `legacyAuthorId`, misma variante. |
| `OPI-QA-07` | Autor histórico en la UI. | Sin perfil, sin follow, sin chat, tres capacidades en `false`. |
| `OPI-QA-08` | Avatar histórico por defecto. | Ilustración; sin gris, iniciales ni `UserXIcon`. |
| `OPI-QA-09` | Excepción de foto sin `authorizationRef`. | Rechazada. |
| `OPI-QA-10` | Excepción de foto autorizada. | Rehosteada, etiquetada, sin hotlink. |
| `OPI-QA-11` | Posts con `isSeeded=true`. | 0 visibles; ledger 8. |
| `OPI-QA-12` | Los 18 huérfanos. | Cada uno adjunto con evidencia o en cuarentena; 0 visibles sin post. |
| `OPI-QA-13` | 25 posts + 3 comentarios con teléfono. | 0 teléfonos visibles; original inaccesible; logs limpios. |
| `OPI-QA-14` | Post histórico admisible. | Comentario, reply, like, reacción, favorito y reporte funcionan. |
| `OPI-QA-15` | Follow/perfil/chat de autor histórico. | No existe; intento directo falla. |
| `OPI-QA-16` | `canComment` de post histórico abierto. | `true`; solo `false` por cierre o moderación. |
| `OPI-QA-17` | Contador histórico no verificado. | No se muestra; no se estima. |
| `OPI-QA-18` | Post histórico y job de caducidad. | Nunca expira. |
| `OPI-QA-19` | Post live a los 30 días. | `archived`, visible, sin borrado. |
| `OPI-QA-20` | `opin.renew` por no autor o sobre post activo. | Rechazado. |
| `OPI-QA-21` | `opin.update`/`opin.remove` sobre histórico. | Rechazado. |
| `OPI-QA-22` | Reply a comentario histórico. | Se permite; no notifica al histórico. |
| `OPI-QA-23` | Reply a comentario nuevo. | Notifica al autor V2 del padre. |
| `OPI-QA-24` | Like/favorito. | Idempotentes; sin notificación. |
| `OPI-QA-25` | Reacción fuera del conjunto. | Rechazada. |
| `OPI-QA-26` | Reporte duplicado en ventana. | Un caso/recibo; no duplica. |
| `OPI-QA-27` | Moderación de post histórico. | Flag V2; Firebase intacto; auditoría creada. |
| `OPI-QA-28` | Supervisor revierte; moderador intenta cambiar su rol. | Revertir sí; auto-rol no. |
| `OPI-QA-29` | Bandeja tras comentario/reply/reacción. | Una acción = una notificación; sin auto; sin destinatario histórico. |
| `OPI-QA-30` | Realtime con reconexión. | Backfill sin duplicados ni PII. |
| `OPI-QA-31` | Usuario no autenticado, bloqueado o suspendido. | Sin crear/comentar/reaccionar/reportar. |
| `OPI-QA-32` | Post `hidden_in_v2`. | No se sirve; no filtra contenido. |

---

## 11. OUT_OF_SCOPE

- Publicar como anónimo o invitado.
- Recuperar, reclamar o fusionar cuentas históricas.
- Escribir, corregir o borrar en Firebase.
- Importar likes, reacciones o vistas históricas como métricas de V2.
- Media en OPIN.
- Categorías/tipos de OPIN (`type`).
- Follow de autores históricos.
- Perfil agregado de autor histórico.
- Borrado masivo del corpus.
- Edición de contenido histórico.
- Notificaciones a autores históricos.
- Push/email; solo notificaciones in-app.
- Panel admin visual; este handoff define operaciones, no UI.
- Borrado de cuenta y retención legal.
- Presencia en OPIN.
- Monetización, anuncios o Mercado Pago.

---

## 12. Dependencias que bloquean la implementación

1. `staff_memberships` (`NOT_IMPLEMENTED`) y política de roles — política cerrada por `D-MOD-01…07`; falta el sustrato.
2. `opin.historical` implementado y certificado.
3. `app.getRules` con `opinTtlDays`, reacciones y categorías de reporte.
4. `safety.report` con recibo, cola y desenlace.
5. Notificaciones OPIN certificadas.
6. Censo A/B/C/D y manifiesto verificado.
7. Corrección de fixtures/contrato: histórico con `canComment` permitido y `authorProfileId=null` obligatorio.
8. Decisión legal sobre retención y borrado de cuenta.

**Fin del documento.**
