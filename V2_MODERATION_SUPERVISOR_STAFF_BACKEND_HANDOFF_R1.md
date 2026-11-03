# V2 · HANDOFF DE BACKEND — MODERACIÓN, SUPERVISOR Y STAFF

**Gate:** `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1`
**Modo:** `BACKEND_REQUIREMENTS / DESIGN_ONLY`
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1`
**Base:** `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1.md`
**Contratos previos:** `V2_OPIN_BACKEND_HANDOFF_REQUIREMENTS_R1.md` · `V2_ESENCIAS_BACKEND_HANDOFF_REQUIREMENTS_R1.md`
**Autoridad:** `AUTH-1/2/3` · `ST-01…ST-12` · `US-*`, `RM-*`, `TK-*`, `AD-*`, `OM-*`, `X-*`

> **No es SQL, no es DDL, no es RLS, no es implementación.** Define lo que el backend debe cumplir. **Sin mutación de backend, sin Production, sin deploy, sin activar OPIN/Esencias.**
>
> `staff_memberships` no existe. Este handoff no la crea; fija sus invariantes de producto.

---

# 0 · Resumen

| | |
|---|---|
| Roles | 5 (`owner`, `admin`, `supervisor`, `moderator`, `support`) |
| Entidades lógicas | 10 |
| Invariantes | 48 (`MSS-I01`…`MSS-I48`) |
| Operaciones requeridas | 25 (6 staff, 15 moderación, 2 archivo, 2 alertas) |
| Criterios QA | 50 (`MSS-QA-01`…`MSS-QA-50`) |
| Decisiones owner que condicionan ramas | 7 (`D-MOD-01`…`D-MOD-07`) |
| Implementable hoy | 0 — falta `staff_memberships` |

---

# 1 · Modelo lógico requerido

## 1.1 `StaffMembership`

| Campo | Tipo conceptual | Regla |
|---|---|---|
| `id` | ID | Inmutable |
| `subjectProfileId` | ID | Identidad Auth inmutable; no email, no alias |
| `role` | enum | `owner`, `admin`, `supervisor`, `moderator`, `support` |
| `scope` | enum/array | Dominio (`moderation`, `support`, `authority`); soporte no se mezcla |
| `state` | enum | `active`, `revoked` |
| `grantedBy` | ID | Staff con autoridad; nunca el mismo sujeto |
| `grantedAt` | timestamp | Server-side |
| `revokedBy` | ID/null | Staff con autoridad |
| `revokedAt` | timestamp/null | Server-side |
| `reasonCode` | enum | Motivo de concesión/revocación |
| `version` | integer | Para invalidación inmediata |

**No existe `capabilities` editable por el cliente.** Las capacidades se derivan del rol en servidor.

## 1.2 `ModerationReport`

| Campo | Regla |
|---|---|
| `id`, `receiptId` | Recibo para el denunciante; no revela caso interno |
| `targetType` | `opin_post`, `opin_comment`, `historical_post`, `historical_comment`, `essence`, `essence_reply`, `profile`, `public_message`, `private_message` |
| `targetId` | Objeto exacto |
| `reporterProfileId` | **Nunca** se expone al autor ni en notificaciones; acceso restringido |
| `category` | Categoría de política; no texto libre |
| `details` | Texto del denunciante; se conserva con mínimo privilegio |
| `state` | `received`, `reviewing`, `closed` |
| `caseId` | Caso abierto o vinculado |
| `createdAt`, `closedAt` | Server-side |

## 1.3 `ModerationCase`

| Campo | Regla |
|---|---|
| `id`, `reference` | Referencia visible al afectado; sin id interno de denuncia |
| `reportIds` | Uno o varios; duplicados vinculados |
| `targetType`, `targetId` | Objeto principal |
| `targetAuthorProfileId` | Null si es histórico/legacy |
| `targetIsHistorical` | Booleano; cambia las acciones permitidas |
| `state` | `received`, `triaged`, `in_review`, `actioned`, `appealed`, `closed` |
| `priority` | `P0_CRITICAL`…`P3_LOW` |
| `assigneeStaffId` | Null hasta triage/toma |
| `escalationLevel` | `none`, `supervisor`, `owner` |
| `conflictFlags` | Reportero/denunciado/autor/participante; obliga recusación |
| `legalHold` | `none`, `held`, `released` |
| `createdAt`, `closedAt` | Server-side |

## 1.4 `ModerationAction`

| Campo | Regla |
|---|---|
| `id`, `caseId` | Toda acción pertenece a un caso |
| `actorStaffId`, `actorRole` | Rol congelado al momento de la acción |
| `targetType`, `targetId` | Objeto exacto |
| `action` | `allow`, `block_publication`, `redirect`, `hide`, `remove`, `close_discussion`, `restrict`, `suspend`, `ban`, `restore`, `escalate`, `warn`, `legal_hold`, `archival_hide`, `no_action` |
| `reasonCode`, `reasonText` | Código obligatorio; texto interno opcional, sin PII |
| `beforeState`, `afterState` | Estado del objeto antes/después |
| `reversible`, `appealable` | Booleanos |
| `state` | `applied`, `reversed`, `expired` |
| `createdAt` | Server-side |

**`ModerationAction` es append-only.** Corregir no edita: agrega `restore`/`reversal`.

## 1.5 `AccountSanction`

| Campo | Regla |
|---|---|
| `id`, `profileId`, `caseId` | Sanción separada del contenido |
| `type` | `restrict`, `suspend`, `ban` |
| `reasonCode`, `reasonText` | Motivo obligatorio |
| `startsAt`, `endsAt` | `ban` puede tener `endsAt=null` |
| `state` | `active`, `revoked`, `expired` |
| `imposedBy`, `revokedBy` | Staff con autoridad |
| `createdAt` | Server-side |

## 1.6 `Appeal`

| Campo | Regla |
|---|---|
| `id`, `caseId`, `actionId` | Apelación de una acción concreta |
| `appellantProfileId` | Titular legítimo; nunca reportero ni tercero |
| `grounds` | Texto acotado |
| `state` | `received`, `in_review`, `decided` |
| `outcome` | `upheld`, `reversed`, `modified`, `rejected` |
| `reviewerStaffId` | Distinto de quien decidió |
| `decidedAt`, `reasonCode` | Server-side |
| `createdAt` | Server-side |

## 1.7 `AuditEvent`

| Campo | Regla |
|---|---|
| `id`, `at` | Append-only |
| `actorStaffId`, `actorRole` | Nunca nulo |
| `action` | Operación exacta |
| `objectType`, `objectId` | Caso, acción, membresía, overlay |
| `before`, `after` | Estado previo y posterior; sin cuerpos |
| `reasonCode` | Obligatorio en acciones sensibles |
| `requestId` | Trazabilidad |
| `modelVersion` | Sólo si intervino clasificador; sin texto |

## 1.8 `StaffAlert`

| Campo | Regla |
|---|---|
| `id`, `caseId` | Referencia |
| `recipientStaffId` o `recipientRole` | Destinatario interno |
| `kind` | `assigned`, `escalated`, `appeal_received`, `legal_hold` |
| `state` | `open`, `ack` |
| `createdAt`, `ackAt` | Server-side |

**No es una notificación de usuario.** No aparece en la bandeja del afectado, no se envía por push y no contiene PII.

## 1.9 `ArchiveOverlay`

| Campo | Regla |
|---|---|
| `targetType`, `targetId` | Post/comentario histórico |
| `visibility` | `archived_visible`, `archival_hidden` |
| `discussion` | `open`, `closed` |
| `reasonActionId` | Acción que lo justifica |
| `updatedAt` | Server-side |

**No modifica el archivo, ni el hash, ni el manifiesto.**

## 1.10 `ModerationContextAccess`

| Campo | Regla |
|---|---|
| `id`, `caseId`, `actorStaffId` | Quién abre |
| `kind` | `open`, `expand`, `reopen` |
| `reasonCode` | Obligatorio |
| `ground` | Null o `appeal`, `active_investigation`, `security_review` |
| `openedAt`, `expiresAt` | Caduca al cerrar el caso |

---

# 2 · Invariantes verificables

| ID | Invariante |
|---|---|
| `MSS-I01` | La autoridad es `StaffMembership`; `profiles.role` no concede nada en el estado final. |
| `MSS-I02` | Sin membresía `active`, toda operación de staff devuelve `FORBIDDEN`; no hay rol por defecto. |
| `MSS-I03` | Toda capacidad se resuelve en servidor desde el rol; el cliente no calcula permisos. |
| `MSS-I04` | `subjectProfileId` usa identidad Auth inmutable; nunca email, alias ni `profiles.role`. |
| `MSS-I05` | Nadie concede, amplía ni revoca su propia membresía. |
| `MSS-I06` | Sólo la autoridad permitida concede/revoca; la regla exacta depende de `D-MOD-01`. |
| `MSS-I07` | Grant, revoke e intento denegado dejan `AuditEvent`. |
| `MSS-I08` | La revocación surte efecto en la petición siguiente; no hay sesión con permisos previos. |
| `MSS-I09` | Una persona puede tener varias membresías; revocar una no revoca las demás. |
| `MSS-I10` | `support` no concede ninguna capacidad de moderación, sanción, auditoría global ni contenido. |
| `MSS-I11` | `moderator` no concede `restore`, apelaciones, overlays históricos, suspensión ni ban. |
| `MSS-I12` | `supervisor` no concede gestión de staff, soporte, break-glass, legal hold ni original histórico. |
| `MSS-I13` | `admin` no concede break-glass, legal hold ni (salvo `D-MOD-01`) membresías. |
| `MSS-I14` | `owner` no puede concederse a sí mismo ni editar identidad, exportar, leer chats privados o publicar como anónimo. |
| `MSS-I15` | El número de `owner` activos y la delegación de concesión quedan sujetos a `D-MOD-01`; hasta entonces rige la regla vigente: sólo la máxima autoridad concede. |
| `MSS-I16` | No existe acción de moderación sin caso, target, actor y motivo. |
| `MSS-I17` | Las transiciones de caso sólo son las definidas; un salto devuelve `CONFLICT`. |
| `MSS-I18` | Una denuncia duplicada se vincula; no crea caso nuevo. |
| `MSS-I19` | `actioned` no es terminal: espera apelación o cierre por ventana. |
| `MSS-I20` | `closed` es terminal; reabrir exige caso nuevo con hechos nuevos. |
| `MSS-I21` | Contenido y cuenta son ejes separados: `hide/remove` no sanciona cuenta; `restrict/suspend/ban` no oculta contenido automáticamente. |
| `MSS-I22` | `hide` conserva el contenido; `remove` es soft delete; ninguno de los dos muta el archivo histórico. |
| `MSS-I23` | El histórico sólo admite `archival_hide`, `close_discussion` y `no_action`; `remove` está prohibido. |
| `MSS-I24` | Moderar histórico no altera el documento, su hash ni el manifiesto. |
| `MSS-I25` | Un comentario/reply nuevo sobre histórico es contenido V2 y se modera como V2. |
| `MSS-I26` | Un autor legacy no recibe sanción de cuenta, notificación ni apelación. |
| `MSS-I27` | Nadie modera un caso del que es reportero, denunciado, autor o participante; se recusa o escala. |
| `MSS-I28` | El contexto sólo se abre desde una denuncia concreta y con `MODERATION_CONTEXT`. |
| `MSS-I29` | El contexto es mínimo; ampliar exige acción y motivo propios. |
| `MSS-I30` | Al pasar el caso a `closed`, el acceso al contexto caduca; el rastro se conserva. |
| `MSS-I31` | Reabrir contexto exige `MODERATION_CONTEXT_REOPEN` y uno de: apelación, investigación activa, revisión de seguridad. |
| `MSS-I32` | Ninguna operación de moderación lista, busca o abre chats privados no denunciados. |
| `MSS-I33` | Una apelación pertenece a un titular legítimo y a una acción apelable; el reportero no apela. |
| `MSS-I34` | Como máximo una apelación por acción y sujeto; la ventana depende de `D-MOD-03`. |
| `MSS-I35` | El revisor de apelación es distinto de quien decidió y no tiene conflicto. |
| `MSS-I36` | `restore`/`reversed` conserva la acción original, la auditoría y la notificación; no borra historia. |
| `MSS-I37` | La IA no aplica sanciones de cuenta; en P0 no aplica ninguna sanción de cuenta. |
| `MSS-I38` | La acción automática sólo ocurre pre-publicación: `allow`, `review`, `block`. |
| `MSS-I39` | Sin clasificador o con incertidumbre, el contenido nuevo va a `review`; no se publica en silencio. |
| `MSS-I40` | El clasificador no infiere categorías sensibles ni envía contenido a proveedores externos. |
| `MSS-I41` | Toda acción sensible deja `AuditEvent` con actor, objeto, antes/después y motivo; sin cuerpos ni PII. |
| `MSS-I42` | La auditoría es append-only; no hay ruta de actualización ni borrado. |
| `MSS-I43` | La identidad del reportero nunca se expone al autor ni en notificaciones; su acceso es restringido y auditado. |
| `MSS-I44` | Una acción produce como máximo una notificación de usuario; las alertas de staff son internas. |
| `MSS-I45` | No hay shadow ban: `hide`, `remove`, `restrict`, `suspend`, `ban` se comunican a quien tenga cuenta. |
| `MSS-I46` | `legal_hold` impide borrado/expiración; sólo `owner` lo libera. |
| `MSS-I47` | El acceso al original histórico exige capacidad específica y deja rastro; la regla exacta depende de `D-MOD-07`. |
| `MSS-I48` | No hay operaciones en lote, exportación identificable, cambio de identidad ni publicación anónima desde moderación. |

---

# 3 · Estados

## 3.1 Membresía

```
pending? --grant--> active --revoke--> revoked
```

No hay `pending` en P0: o hay membresía activa o no hay capacidad. `revoked` es terminal para esa fila; volver a conceder crea fila nueva.

## 3.2 Denuncia

```
received --> reviewing --> closed
```

`received` lo fija el denunciante; `reviewing` lo fija el triage; `closed` lo fija la decisión/cierre. La notificación de estado sólo se emite en `closed`.

## 3.3 Caso

```
received --> triaged --> in_review --> actioned --> appealed --> closed
                                      \--> closed (sin apelación / no apelable)
```

- `actioned`: acción aplicada; ventana de apelación abierta.
- `appealed`: apelación admitida; enforcement se mantiene salvo suspensión explícita.
- `closed`: terminal; `closureReason ∈ no_action | appeal_window_expired | appeal_decided | duplicate | out_of_scope`.

## 3.4 Acción

```
applied --> reversed
applied --> expired
```

`expired` sólo para acciones temporales; `reversed` para restauración/apelación.

## 3.5 Sanción de cuenta

```
active --> revoked
active --> expired
```

## 3.6 Apelación

```
received --> in_review --> decided
```

`decided` exige `outcome` y `reviewerStaffId`.

## 3.7 Overlay histórico

```
archived_visible <--> archival_hidden
discussion: open <--> closed
```

## 3.8 Legal hold

```
none --> held --> released
```

`released` sólo por `owner`, con motivo y auditoría.

---

# 4 · Operaciones requeridas

## 4.1 Staff y autoridad

| Operación | Tipo | Actor | Entrada | Regla |
|---|---|---|---|---|
| `staff.me` | query | Cualquier miembro | — | Devuelve membresías y capacidades efectivas; nunca `profiles.role` |
| `staff.listMemberships` | query | `owner`; `admin` si `D-MOD-01` | filtros, cursor | Sólo lectura; auditada |
| `staff.grantMembership` | mutation | `owner`; `admin` según `D-MOD-01` | sujeto, rol, ámbito, motivo | No auto-concesión; auditada |
| `staff.revokeMembership` | mutation | `owner`; `admin` según `D-MOD-01` | membresía, motivo | Efecto siguiente petición; auditada |
| `staff.listAudit` | query | `owner`, `admin`, `supervisor` acotado | filtros, cursor | Sin cuerpos ni PII |
| `staff.breakGlass` | mutation | `owner` | motivo, evidencia | Excepcional, auditado, revocable (`ST-10`…`ST-12`); diseño técnico fuera de alcance |

## 4.2 Moderación

| Operación | Tipo | Actor | Entrada | Regla |
|---|---|---|---|---|
| `safety.report` | mutation existente | Usuario elegible | target, categoría, detalle | Crea recibo y caso/vincula duplicado |
| `safety.listOwnReports` | query existente | Denunciante | — | Sólo sus denuncias; sin datos internos |
| `moderation.listQueue` | query | `moderator`+ | filtros, prioridad, cursor | Sin contenido no necesario; sin identidad de reportero |
| `moderation.getCase` | query | `moderator`+ | `caseId` | Caso + historial mínimo; contexto aparte |
| `moderation.triage` | mutation | `moderator`+ | `caseId`, categoría, prioridad, asignación | `received → triaged`; auditada |
| `moderation.openContext` | query | `moderator`+ | `caseId`, motivo | Sólo report-scoped; auditada; caduca al cerrar |
| `moderation.expandContext` | query | `moderator`+ | `caseId`, motivo | Acción explícita; registro separado |
| `moderation.decide` | mutation | según acción | `caseId`, acción de contenido, motivo | Aplica `hide/remove/close/archival_hide/no_action`; auditada. `restore` va por `moderation.revokeAction` |
| `moderation.applyAccountSanction` | mutation | `supervisor`+ (temporal según rol) | `caseId`, tipo, duración, motivo | Eje separado del contenido; auditada |
| `moderation.revokeAction` | mutation | `supervisor`+ | `actionId`, motivo | Restaura estado anterior; no borra acción |
| `moderation.escalate` | mutation | `moderator`+ | `caseId`, nivel, motivo | No cambia estado; crea alerta |
| `moderation.listAppeals` | query | `supervisor`+ | filtros | Sólo apelaciones asignables |
| `moderation.decideAppeal` | mutation | revisor independiente | `appealId`, outcome, motivo | No el decisor original |
| `moderation.setLegalHold` | mutation | `owner` | `caseId`, `held/released`, motivo | Bloquea borrado/expiración |
| `moderation.getAudit` | query | según rol | filtros | Lectura acotada; sin cuerpos |

## 4.3 Archivo

| Operación | Tipo | Actor | Entrada | Regla |
|---|---|---|---|---|
| `archive.setOverlay` | mutation | `moderator`+ para ocultar/cerrar; `supervisor`+ para restaurar | target histórico, visibilidad/discusión, motivo | No muta archivo/hash/manifiesto |
| `archive.getOriginal` | query | `owner` (pendiente `D-MOD-07`) | target, motivo | Auditada; PII restringida; sin exportación |

## 4.4 Alertas de staff

| Operación | Tipo | Actor | Entrada | Regla |
|---|---|---|---|---|
| `staffAlerts.list` | query | Destinatario | — | Sólo propias o por rol |
| `staffAlerts.ack` | mutation | Destinatario | `alertId` | Idempotente; no cambia el caso |

---

# 5 · Permisos conceptuales

`✔` = permitido; `—` = prohibido; `P` = pendiente de decisión; `own` = sólo propio.

| Operación | owner | admin | supervisor | moderator | support |
|---|---|---|---|---|---|
| `staff.me` | ✔ | ✔ | ✔ | ✔ | ✔ |
| `staff.listMemberships` | ✔ | P | — | — | — |
| `staff.grantMembership` | ✔ | P | — | — | — |
| `staff.revokeMembership` | ✔ | P | — | — | — |
| `staff.listAudit` | ✔ | ✔ | acotado | own | — |
| `moderation.listQueue` | ✔ | ✔ | ✔ | ✔ | — |
| `moderation.getCase` | ✔ | ✔ | ✔ | ✔ | — |
| `moderation.triage` | ✔ | ✔ | ✔ | ✔ | — |
| `moderation.openContext` | ✔ | ✔ | ✔ | ✔ | — |
| `moderation.expandContext` | ✔ | ✔ | ✔ | ✔ | — |
| `moderation.decide` (hide/remove/close) | ✔ | ✔ | ✔ | ✔ | — |
| `moderation.decide` (archival_hide/close histórico) | ✔ | ✔ | ✔ | ✔ | — |
| `moderation.applyAccountSanction` (≤7d) | ✔ | ✔ | ✔ | ✔ | — |
| `moderation.applyAccountSanction` (8–30d) | ✔ | ✔ | ✔ | — | — |
| `moderation.applyAccountSanction` (ban) | ✔ | P | P | — | — |
| `moderation.revokeAction` | ✔ | ✔ | ✔ | — | — |
| `moderation.escalate` | ✔ | ✔ | ✔ | ✔ | — |
| `moderation.listAppeals` | ✔ | ✔ | ✔ | — | — |
| `moderation.decideAppeal` | ✔ | ✔ | ✔¹ | — | — |
| `moderation.setLegalHold` | ✔ | — | — | — | — |
| `moderation.getAudit` | ✔ | ✔ | ✔ | own | — |
| `archive.setOverlay` | ✔ | ✔ | ✔ | ✔² | — |
| `archive.getOriginal` | P | P | P | — | — |
| `staffAlerts.list/ack` | ✔ | ✔ | ✔ | ✔ | — |
| `SUPPORT_*` | sólo con membresía | sólo con membresía | — | — | ✔ |

¹ Sólo si no decidió el caso original y no tiene conflicto.
² Sólo ocultar/cerrar; restaurar un overlay es `supervisor`+.

---

# 6 · Auditoría

## 6.1 Qué debe registrar

| Acción | Registro mínimo |
|---|---|
| Grant/revoke de membresía | Actor, sujeto, rol, ámbito, motivo, antes/después |
| Intento denegado de grant/revoke | Actor, acción intentada, `FORBIDDEN` |
| Break-glass | Actor, motivo, evidencia, resultado |
| Triage/asignación | Actor, caso, antes/después |
| Apertura/ampliación/reapertura de contexto | Actor, caso, motivo, supuesto |
| Acción de contenido | Actor, caso, target, acción, motivo, antes/después |
| Sanción de cuenta | Actor, caso, sujeto, tipo, duración, motivo |
| Restauración/revocación | Actor, acción original, motivo, antes/después |
| Apelación | Apelante, caso, acción, motivo, revisor, outcome |
| Overlay histórico | Actor, target, antes/después, motivo |
| Acceso a original histórico | Actor, target, motivo |
| Legal hold | Actor, caso, `held/released`, motivo |
| Lectura de auditoría | Actor, filtros, resultado (si expone datos sensibles) |

## 6.2 Reglas

1. **Append-only.** No se actualiza ni borra.
2. **Actor nunca nulo.**
3. **Antes y después**, no sólo el estado nuevo.
4. **Sin cuerpos:** ni texto de notas, ni de denuncias, ni de mensajes.
5. **Sin PII:** ids, no email, no alias, no teléfono.
6. **Toda lectura sensible deja rastro**, no sólo las escrituras.
7. **La auditoría no se expone al usuario** ni como “historial de actividad”.
8. **Retención pendiente** (`D-MOD-06`); `legal_hold` prevalece.

---

# 7 · Privacidad

| Requisito | Regla |
|---|---|
| Identidad del reportero | No se expone en la cola ni en notificaciones; cualquier acceso excepcional exige motivo, capacidad específica y auditoría, y queda fuera de las operaciones P0 de este handoff |
| Contexto | Report-scoped; mínimo; ampliación con motivo; caduca al cerrar; reapertura regulada |
| Chats privados | Fuera de moderación general; sólo contexto report-scoped |
| Histórico | Original restringido; PII redactada; no reidentificación; acceso auditado |
| Menores/ilegal/doxxing | Evidencia preservada; acceso mínimo; sin difusión externa automática; sin notificación a terceros |
| Staff | Alias interno; nunca nombre real, email ni teléfono |
| Notificaciones | Sin reportero, sin texto denunciado, sin notas internas |
| Logs/realtime | Sin contenido, sin PII, sin identidad de reportero |
| Exportación | Prohibida en P0 |
| Inferencia | Sin categorías sensibles (orientación, salud, religión, identidad) |
| Retención | Pendiente `D-MOD-06`; legal hold prevalece |

---

# 8 · Apelaciones

## 8.1 Reglas de backend

1. `Appeal` referencia una `ModerationAction` apelable.
2. Sólo el titular de la cuenta o el autor V2 puede crear la apelación.
3. Máximo una apelación por acción y sujeto; la ventana depende de `D-MOD-03`.
4. El revisor debe ser distinto del decisor y no tener `conflictFlags`.
5. `outcome=reversed` dispara `restore` de la acción original; `modified` aplica una acción menor; `upheld/rejected` mantiene.
6. La acción original no se borra; se marca `reversed`.
7. La restauración conserva la auditoría y la notificación original.
8. No hay SLA; la cola ordena por antigüedad y criticidad.
9. Una acción no apelable no crea `Appeal`; devuelve `INVALID_INPUT` o `FORBIDDEN` según corresponda.
10. Un autor legacy no puede apelar: no hay sesión ni titular.

## 8.2 Matriz de apelabilidad

| Acción | Apelable | Revisor |
|---|---|---|
| `hide`, `remove`, `close_discussion` | Sí | `supervisor`+ distinto |
| `restrict`, `suspend`, `ban` | Sí | `supervisor`/`admin`/`owner` distinto |
| `block_publication`, `redirect` | Sí | `moderator`+ distinto |
| `archival_hide` | No | Revisión interna de oficio |
| `allow`, `no_action`, `warn`, `legal_hold` | No | — |
| `duplicate`, `out_of_scope` | No | — |

---

# 9 · Supervisor

## 9.1 Separación obligatoria

| Capa | Componente | Efecto | Autoridad |
|---|---|---|---|
| 1 | Clasificador | Etiqueta/severidad/confianza | Ninguna |
| 2 | Recomendador | Sugerencia | Ninguna |
| 3 | Humano | Decisión | Rol con capacidad |
| 4 | Automático permitido | `allow`/`review`/`block` pre-publicación | Regla auditada |
| 5 | Siempre humano | Todo lo demás | Humano |

## 9.2 Reglas de automatización

- **Pre-publicación solamente.** No hay ocultación/eliminación automática de contenido publicado.
- **Ninguna sanción de cuenta automática.**
- **Fail-closed:** sin clasificador o con incertidumbre, `review`.
- **Sin proveedor externo:** no se envía contenido a terceros.
- **Sin inferencia sensible.**
- **Auditoría:** versión del modelo, categoría, confianza y motivo; nunca texto.
- **La IA no puede sancionar permanentemente una cuenta por sí sola.** En P0 no sanciona ninguna.

## 9.3 Acciones que siempre requieren humano

`hide`, `remove`, `close_discussion`, `archival_hide`, `restrict`, `suspend`, `ban`, `restore`, `legal_hold`, `decideAppeal`, `archive.getOriginal`.

---

# 10 · Notificaciones

## 10.1 Usuarios

| Evento | Destinatario | Disparador | Contenido | Exclusión |
|---|---|---|---|---|
| `report_status_changed` | Denunciante | Denuncia `closed` | “La revisión terminó” | Sin sanción, sin autor, sin identidad |
| `moderation_decision` **PENDIENTE `D-MOD-04`** | Autor/cuenta afectada | Acción aplicada | Tipo, categoría, duración, apelación | Sin reportero, sin texto denunciado, sin notas |
| `moderation_appeal_result` **PENDIENTE `D-MOD-04`** | Apelante | Apelación decidida | Outcome, restauración | Sin detalles internos |

## 10.2 Staff

| Evento interno | Destinatario | Cuándo |
|---|---|---|
| `StaffAlert: assigned` | Moderador asignado | Triage/asignación |
| `StaffAlert: escalated` | Supervisor/owner | Escalado |
| `StaffAlert: appeal_received` | Revisor | Apelación admitida |
| `StaffAlert: legal_hold` | Owner | Legal hold aplicado |

## 10.3 Reglas

1. Una acción = una notificación de usuario como máximo.
2. Las alertas de staff no son notificaciones de usuario.
3. `report_status_changed` no revela la acción ni la identidad del autor.
4. `moderation_decision` no revela al reportero ni el contenido denunciado.
5. Las notificaciones de sanción/apelación son transaccionales; no se silencian por preferencia (pendiente `D-MOD-04`).
6. Autor legacy: sin notificación.
7. Doxxing: no se notifica a terceros sin decisión de `owner`/legal.

**Si `D-MOD-04 = A` (sin notificación), el backend no crea eventos nuevos y el afectado consulta el estado del caso. Si `D-MOD-04 = B`, se añaden exactamente dos eventos y la taxonomía pasa de 19 a 21.**

---

# 11 · Criterios QA

| ID | Criterio | Resultado esperado |
|---|---|---|
| `MSS-QA-01` | Sin membresía | Toda operación de staff devuelve `FORBIDDEN` |
| `MSS-QA-02` | `profiles.role='admin'` sin membresía | `FORBIDDEN` en todas las áreas |
| `MSS-QA-03` | `support` intenta moderar | `FORBIDDEN`; no ve cola ni casos |
| `MSS-QA-04` | `moderator` intenta soporte | `FORBIDDEN` |
| `MSS-QA-05` | Auto-concesión | `FORBIDDEN`; se audita el intento |
| `MSS-QA-06` | Concesión por rol no autorizado | `FORBIDDEN`; se audita |
| `MSS-QA-07` | Revocación | La siguiente petición devuelve `FORBIDDEN` |
| `MSS-QA-08` | Dos membresías | Revocar una no afecta a la otra |
| `MSS-QA-09` | Directorio de staff | Sólo la autoridad permitida lo ve |
| `MSS-QA-10` | Break-glass | Sólo `owner`; auditado; revocable |
| `MSS-QA-11` | Transición de caso inválida | `CONFLICT` |
| `MSS-QA-12` | Denuncia duplicada | Se vincula; no se crea caso nuevo |
| `MSS-QA-13` | Triage sin categoría/severidad | `INVALID_INPUT` |
| `MSS-QA-14` | Contexto sin denuncia | `FORBIDDEN` |
| `MSS-QA-15` | Ampliación sin motivo | `INVALID_INPUT`; sin registro |
| `MSS-QA-16` | Contexto al cerrar | Acceso caduca; rastro permanece |
| `MSS-QA-17` | Reapertura sin capability/supuesto | `FORBIDDEN` |
| `MSS-QA-18` | Conflicto de interés | Recusación o `FORBIDDEN` |
| `MSS-QA-19` | `hide` | Contenido no visible; conservado; reversible |
| `MSS-QA-20` | `remove` | Soft delete; no visible; restaurable por supervisor |
| `MSS-QA-21` | `close_discussion` | No admite comentarios; contenido visible |
| `MSS-QA-22` | `hide/remove` no sanciona cuenta | Sanción separada; sin efecto de cuenta automático |
| `MSS-QA-23` | Sanción de cuenta no oculta contenido | Contenido permanece salvo acción aparte |
| `MSS-QA-24` | `moderator` intenta `suspend`/`ban` | `FORBIDDEN` |
| `MSS-QA-25` | `ban` sin autoridad | `FORBIDDEN`; según `D-MOD-02` |
| `MSS-QA-26` | Shadow ban | No existe; toda acción se comunica |
| `MSS-QA-27` | Histórico `remove` | `FORBIDDEN` |
| `MSS-QA-28` | `archival_hide` | Hash/manifiesto sin cambio; reversible |
| `MSS-QA-29` | Comentario nuevo sobre histórico | Se modera como V2 |
| `MSS-QA-30` | Autor legacy | Sin sanción, sin notificación, sin apelación |
| `MSS-QA-31` | Denuncia sobre histórico | Cierra con `archival_hidden` o `no_action` |
| `MSS-QA-32` | Apelación de reportero/tercero | `FORBIDDEN` |
| `MSS-QA-33` | Segunda apelación | `CONFLICT` |
| `MSS-QA-34` | Revisor distinto | El decisor original no puede revisar |
| `MSS-QA-35` | `reversed` | Restaura estado anterior; auditoría intacta |
| `MSS-QA-36` | Acción sin motivo | `INVALID_INPUT` |
| `MSS-QA-37` | Reintento idempotente | Un efecto, un registro |
| `MSS-QA-38` | Operación en lote | No existe; `INVALID_INPUT`/`FORBIDDEN` |
| `MSS-QA-39` | Chat privado | Ninguna operación lo lista/abre sin denuncia y capability |
| `MSS-QA-40` | Exportación/identidad/anónimo | No existe ruta; `FORBIDDEN` |
| `MSS-QA-41` | Auditoría | Append-only; sin cuerpos ni PII |
| `MSS-QA-42` | Clasificador caído | Contenido nuevo va a `review`; no se publica |
| `MSS-QA-43` | IA intenta sanción de cuenta | `FORBIDDEN` por diseño; no hay ruta |
| `MSS-QA-44` | Acción automática post-publicación | No existe; sólo recomendación |
| `MSS-QA-45` | Legal hold | Bloquea borrado/expiración; sólo `owner` libera |
| `MSS-QA-46` | Original histórico | Acceso auditado; sólo capacidad autorizada |
| `MSS-QA-47` | Notificación de sanción | Sin identidad del reportero; una por acción |
| `MSS-QA-48` | Alerta de staff | No aparece en bandeja del usuario |
| `MSS-QA-49` | Realtime | Sin PII ni contenido oculto |
| `MSS-QA-50` | Retención | No se purga antes de la política (`D-MOD-06`) |

> El gate pide 40; se entregan **50** para cubrir las ramas de apelación, archivo y automatización sin dejar huecos.

---

# 12 · OUT_OF_SCOPE

1. SQL, DDL, RLS, políticas, triggers y migraciones.
2. Implementación de frontend, endpoints, jobs o realtime.
3. Producción, deploy, activación de OPIN/Esencias.
4. Diseño técnico de `staff_memberships` (Agent 2).
5. Break-glass técnico (`ST-10`…`ST-12` cerrados en política).
6. Retención legal definitiva y borrado de cuenta.
7. Reporte a autoridades o comunicación externa.
8. Moderación de chats privados fuera de contexto report-scoped.
9. ML, entrenamiento, inferencia sensible o proveedor externo.
10. Edición de identidad, exportación identificable, publicación anónima.
11. Reapertura de tickets de soporte y rework de soporte.
12. Mutación de Firebase o del archivo histórico.
13. Ampliación de la taxonomía de 19 eventos sin `D-MOD-04`.

---

# 13 · Dependencias que bloquean la implementación

| Dependencia | Estado | Qué bloquea |
|---|---|---|
| `staff_memberships` | **No existe** | Todo el staff, la autoridad y la cola |
| Enmienda de `capabilities.json` | Registrada, no ejecutada | El panel responde `BACKEND_NOT_READY` |
| Tablas/RPC de moderación | No certificadas | Cola, acciones, apelaciones |
| `report_status_changed` | Existe en matriz de 19 | Denunciante; no autor |
| `moderation_decision` / `moderation_appeal_result` | **Pendientes `D-MOD-04`** | Notificación de sanciones y apelaciones |
| Archivo histórico importado | No certificado | Moderación de histórico |
| Legal hold / retención | Política pendiente | Borrado/purga |
| Original histórico | Acceso pendiente `D-MOD-07` | Revisión de PII |
| `D-MOD-01`…`D-MOD-07` | **PENDING** | Ramas de autoridad, sanción, apelación, notificación, automatización, retención y PII |

**Nada de este handoff se ha ejecutado.** Sin SQL, sin backend, sin Production, sin deploy, sin Firebase, sin activar OPIN/Esencias.
