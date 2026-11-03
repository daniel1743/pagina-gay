# V2 · MODERACIÓN / SUPERVISOR / STAFF — PREFLIGHT DE BACKEND (R1)

**Gate:** `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_PREFLIGHT_R1`
**Rol:** AGENTE 2 MORADO — SUPABASE / BACKEND / SQL / SECURITY / QA
**Fecha de medición:** 2026-10-29
**Repo:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**QA canónico:** `lbabocnkvdxjuddbaarn` · **Production:** `uvggszuvxdrdbaaedqyr`
**Documento de entrada:** `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R2.md`

```
PRODUCTION_CHANGED = NO
SQL_REMOTO_EJECUTADO = NO
DEPLOY = NO
OPIN = HIDDEN (sin cambios)
ESENCIAS = HIDDEN (sin cambios)
CORPUS_FIREBASE = INTACTO
HISTORICO_IMPORTADO = NO
```

---

## 0 · Veredicto

**`V2_MODERATION_SUPERVISOR_STAFF_QA_READY_FOR_IMPLEMENTATION`**

Ninguna de las 10 entidades lógicas del handoff R2 existe en QA. El sustrato actual
no ofrece ni una sola pieza reutilizable de moderación, y la taxonomía de
notificaciones **no** está lista para 21 eventos:

```
NOTIFICATION_TAXONOMY_21_READY = NO
```

La distancia, sin embargo, es **medible y acotada**: 18 tablas nuevas de las que 9
son de dominio, 1 es de rollback, 3 eventos de notificación y 24 RPC. El paquete SQL
completo se ha construido y validado contra un PostgreSQL 17.11 desechable: **70/70
pruebas en verde** en ambos sentidos, incluido el rollback con restauración literal
de `notification_emit`. No se ha ejecutado nada remoto.

Quedan **9 desviaciones declaradas** (§7) y **un hueco de producción** que no bloquea
QA pero sí el paso a Production: `safety.report` debe crear o vincular el caso de
forma transaccional, y eso es un cambio sobre un RPC vivo que consume el cliente V2.

---

## 1 · Método

No se ha usado la memoria ni el repo como evidencia de lo que hay en QA. Todo lo que
sigue está medido hoy contra el destino real:

| Instrumento | Qué mide |
|---|---|
| PostgREST `GET /rest/v1/` con `service_role` | Inventario de tablas y RPC (OpenAPI, 200) |
| PostgREST con `anon` | Superficie real de un visitante sin sesión |
| Sondas `?select=*&limit=0` por tabla | Existencia (404 `PGRST205` = no existe) |
| `notifications?select=event` + `product_rules` + `platform_settings` | Vocabularios cerrados vigentes |
| PostgreSQL 17.11 local, puerto 55432 (`qa_stub`) | Validación del SQL antes de entregarlo |
| Stub de QA (`stub.sql`, fuera del repo) | Reproduce perfiles, denuncias, notificaciones, guard de escritura y `notification_emit` 15/7/7 |

No hay canal SQL hacia QA desde esta máquina (sólo IPv6, sin registro A): la
comprobación remota de RLS, ACL por defecto y definición de constraints queda
**UNVERIFIED** y se entrega como verificador de sólo lectura para que el owner lo
pegue (§8).

---

## 2 · Inventario medido del QA canónico

### 2.1 Superficie

| Métrica | Valor |
|---|---|
| Tablas en `public` | **23** |
| Rutas PostgREST | **77** (23 tablas + 53 RPC + raíz) |
| RPC de moderación / staff / archivo / alertas | **0** |

Tablas presentes: `baul_cards`, `blocks`, `conversation_members`, `conversations`,
`messages`, `notifications`, `onboarding_completions`, `onboarding_policy_receipts`,
`opin_posts`, `photo_reveal_events`, `photo_reveal_requests`, `platform_settings`,
`presence_leases`, `private_message_receipts`, `private_messages`, `private_requests`,
`product_rules`, `profile_photo_versions`, `profile_privacy`, `profiles`, `reports`,
`rooms`, `user_preferences`.

### 2.2 Sondas de ausencia (medidas, no asumidas)

| Objeto buscado | anon | service_role | Lectura |
|---|---|---|---|
| `staff_memberships` | `404 PGRST205` | `404 PGRST205` | no existe |
| `moderation_cases` | `404 PGRST205` | `404 PGRST205` | no existe |
| `moderation_actions` | `404 PGRST205` | `404 PGRST205` | no existe |
| `moderation_appeals` | `404 PGRST205` | `404 PGRST205` | no existe |
| `moderation_audit` | `404 PGRST205` | `404 PGRST205` | no existe |
| `staff_alerts` | `404 PGRST205` | `404 PGRST205` | no existe |
| RPC `staff.*` / `moderation.*` / `archive.*` / `staffAlerts.*` | — | — | **ninguna** en las 53 rutas |

### 2.3 Las tres tablas que sí existen y hay que respetar

**`profiles`** — 15 columnas: `id, username, email, display_name, age, is_guest,
profile_visible, community_policy_accepted_at, community_policy_version,
access_restricted, age_rule_version, created_at, updated_at, bio, city`.
**No tiene `role`.** 36 filas, 0 con `access_restricted = true`.

**`reports`** — 9 columnas: `id, reporter_id, target_type, target_id,
target_user_id, category, details, status, client_mutation_id, created_at`.
2 filas, ambas `status = 'received'`. No hay `case_id`, `closed_at` ni
`target_author_profile_id`.

**`notifications`** — `event` es `text generated always as (type) stored`; toda
escritura pasa por `notification_emit()` y el trigger `notifications_writer_guard`
exige `chactivo.notification_emit = 'on'`. 23 filas, sólo tres eventos en uso:
`private_message`, `private_request_received`, `private_request_accepted`.

### 2.4 Vocabularios vigentes

`product_rules.revision = 2026-10-28`, `is_active = true`,
`report_categories = [harassment, hate, spam, sexual_content, impersonation, underage, other]`,
`opin_body_max = 3000`.

`platform_settings`: `photo_rules`, `community_policy`, `age_rule`.

### 2.5 Superficie de un visitante sin sesión

`anon` recibe **`401 42501`** en las **23** tablas y `401` en la raíz OpenAPI: cero
grants de tabla a `anon`. `service_role` recibe `206`. El JWT de `service_role` no
lleva `sub`, así que `auth.uid()` es **NULL** bajo ese rol — cualquier RPC que
derive la autoridad de `auth.uid()` no se puede probar con la clave de servicio.

---

## 3 · Diferencial contra el handoff R2

Clasificación usada: **`PRESENT_AND_COMPATIBLE`** · **`PRESENT_BUT_DRIFTED`** ·
**`MISSING`** · **`CONFLICTS_WITH_EXISTING_SCHEMA`**.

### 3.1 Las 10 entidades lógicas

| # | Entidad | Estado medido | Clasificación |
|---|---|---|---|
| 1 | `StaffMembership` | no existe | `MISSING` |
| 2 | `ModerationReport` (véase §3.6) | existe `reports`, con menos columnas y otro vocabulario de estado | `PRESENT_BUT_DRIFTED` |
| 3 | `ModerationCase` | no existe | `MISSING` |
| 4 | `ModerationAction` | no existe | `MISSING` |
| 5 | `AccountSanction` | no existe | `MISSING` |
| 6 | `Appeal` | no existe | `MISSING` |
| 7 | `AuditEvent` | no existe | `MISSING` |
| 8 | `StaffAlert` | no existe | `MISSING` |
| 9 | `ArchiveOverlay` | no existe | `MISSING` |
| 10 | `ModerationContextAccess` | no existe | `MISSING` |

Ninguna entidad cae en `CONFLICTS_WITH_EXISTING_SCHEMA`: el nombre `reports` es el
único solapamiento y se resuelve por **extensión aditiva**, no por reemplazo.

### 3.2 Los 56 invariantes

| Bloque | Invariantes | Estado |
|---|---|---|
| Autoridad y delegación | `I01`–`I10` | `MISSING` salvo `I01` (verificado: no hay `profiles.role`) y `I05`/`I06`/`I15`/`I49`/`I50` (implementados en el paquete) |
| Escalón de sanción | `I11`–`I13`, `I51` | implementados en el paquete |
| Prohibición del owner | `I14` | implementado (no auto-concesión, no segundo owner) |
| Integridad de acción | `I16`–`I20` | mayormente implementados; `I18` (duplicado) es desviación `D5` |
| Contenido ≠ cuenta | `I21`–`I22` | implementados (ejes separados, `remove` como soft delete) |
| Archivo histórico | `I23`–`I26` | `I23`–`I25` implementados; `I26` no es medible en QA (desviación `D7`) |
| Conflicto de interés | `I27` | implementado (`moderation_assert_no_conflict`) |
| Contexto | `I28`–`I32` | implementados; `I31` sólo en `reopen` |
| Apelaciones | `I33`–`I36`, `I52`, `I53` | implementados |
| Automatización | `I37`–`I40`, `I56` | `MISSING` por diseño: no hay clasificador en P0 |
| Auditoría | `I41`–`I42` | implementados (append-only por trigger) |
| Notificación y transparencia | `I43`–`I45` | implementados y medidos (`J1`–`J4`) |
| Legal hold | `I46`–`I47` | implementados (sólo `owner`) |
| Prohibiciones globales | `I48` | implementado (no hay operaciones en lote ni exportación) |
| Retención | `I54` | **parcial**: modelo listo, sin purga programada (desviación `D6`) |
| Taxonomía | `I55` | **no cumplido en QA**: 15/21 eventos |

### 3.3 Las 25 operaciones

| Operación | Estado | Dónde |
|---|---|---|
| `staff.me` | implementada | `staff_me()` |
| `staff.listMemberships` | implementada, con escalón | `staff_list_memberships()` |
| `staff.grantMembership` | implementada, con escalón | `staff_grant_membership()` |
| `staff.revokeMembership` | implementada, con escalón | `staff_revoke_membership()` |
| `staff.listAudit` | **consolidada** con `moderation.getAudit` | `moderation_list_audit()` (`D1`) |
| `staff.breakGlass` | no implementada | fuera de alcance declarado en R2 (`D3`) |
| `safety.report` | **no modificada** | puente manual `moderation_open_case_from_report()` (`D4`) |
| `safety.listOwnReports` | ya existe en QA | sin cambios |
| `moderation.listQueue` | implementada | `moderation_list_queue()` |
| `moderation.getCase` | implementada | `moderation_get_case()` |
| `moderation.triage` | implementada | `moderation_triage()` |
| `moderation.openContext` | implementada, redactada bajo owner | `moderation_open_context()` |
| `moderation.expandContext` | implementada, **sólo owner** | `moderation_expand_context()` (`D2`) |
| `moderation.decide` | implementada (9 acciones de contenido) | `moderation_decide()` |
| `moderation.applyAccountSanction` | implementada con escalón de días | `moderation_apply_sanction()` |
| `moderation.revokeAction` | implementada (supervisor+) | `moderation_revoke_action()` |
| `moderation.escalate` | implementada | `moderation_escalate()` |
| `moderation.listAppeals` | implementada (supervisor+) | `moderation_list_appeals()` |
| `moderation.decideAppeal` | implementada con escalón de revisor | `moderation_decide_appeal()` |
| `moderation.setLegalHold` | implementada (sólo owner) | `moderation_set_legal_hold()` |
| `moderation.getAudit` | consolidada | `moderation_list_audit()` (`D1`) |
| `archive.setOverlay` | implementada, ocultar vs restaurar | `moderation_set_overlay()` |
| `archive.getOriginal` | implementada (sólo owner, auditada) | `moderation_expand_context()` |
| `staffAlerts.list` | implementada | `staff_alerts_list()` |
| `staffAlerts.ack` | implementada, idempotente | `staff_alerts_ack()` |

### 3.4 Los 57 criterios QA

Cubiertos por el fixture local **70/70** en los bloques ejecutables hoy (§6). Los
criterios que dependen de piezas inexistentes en QA quedan marcados en el plan:
`MSS-QA-02` (no hay `profiles.role` que probar), `MSS-QA-10` (break-glass), `MSS-QA-12`
(duplicado), `MSS-QA-23` en su parte de visibilidad de feed (no hay feed en QA) y los
de automatización pre-publicación (`MSS-QA-*` del bloque `D-MOD-05`), que necesitan el
clasificador, no moderación.

---

## 4 · Auditoría de seguridad y autoridad

### 4.1 Lo medido

| Riesgo | Medición | Veredicto |
|---|---|---|
| `profiles.role` como escalada | la columna **no existe** en QA | el vector no existe; verificado también como criterio en el verificador (#17) |
| Campo de rol legacy | ninguno en `profiles` ni en `platform_settings` | sin ruta de escalada previa |
| Tablas de staff previas | ninguna | no hay autoridad heredada que migrar |
| `anon` leyendo datos | `401 42501` en las 23 tablas | denegado por grants |
| `service_role` y `auth.uid()` | `sub = NONE` → `auth.uid()` NULL | ningún RPC puede confundir identidad de servicio con identidad de persona |
| Precedente de original auditado | `photo_authorize_original()` existe y está en uso | hay patrón de acceso auditado a un original; se reutiliza el criterio |
| Grants, ACL por defecto, RLS, constraints | **no medibles sin canal SQL** | `UNVERIFIED` → verificador §8 |

### 4.2 Lo que el paquete impone y por qué

La decisión de diseño es **denegar todo por defecto y no abrir ninguna política**:

- RLS activada en las 9 tablas, **con cero políticas**. Sin política, ningún rol
  salvo el dueño de la tabla o `service_role bypassrls` lee nada.
- `revoke all` a `anon` y `authenticated` sobre las 9 tablas y sobre la secuencia de
  auditoría.
- Toda operación pasa por RPC `security definer` con `search_path = public, pg_temp`
  fijado, `execute` concedido **sólo** a `authenticated`, y revocado de `public` y de
  `anon`.
- La autoridad se resuelve del token: `auth.uid()` → `staff_memberships` activa →
  rango. El cliente no calcula permisos (`MSS-I03`). No hay ningún parámetro
  `p_actor`: no se puede suplantar a nadie por llamada.

Esto es más estricto que «una política por rol», y deliberado: con RLS por rol
cualquier columna futura hereda la política mal escrita; con denegación total y RPC,
la superficie de lectura es exactamente la que deciden las 24 funciones.

### 4.3 Riesgos específicos, uno por uno

| Riesgo | Defensa implementada | Prueba |
|---|---|---|
| Auto-concesión | chequeo explícito + `check (granted_by is distinct from subject_profile_id)` | `A8` |
| `admin` → `owner`/`admin` | `STAFF_GRANT_ABOVE_AUTHORITY` (nadie concede su escalón) + `STAFF_OWNER_NOT_TRANSFERABLE` | `A6`, `A7` |
| Segundo `owner` | índice único parcial sobre `role='owner' and state='active'` | `A10` |
| `admin` viendo `owner`/`admin` | filtro por rango máximo en `staff_list_memberships` | `H2` |
| Fuga de identidad del reportero | el caso **no guarda** `reporter_id`; `reports.reporter_id` no aparece en ninguna respuesta; la comprobación de conflicto bloquea sin devolver identidad | `J4`, `K1`, `K2` |
| Original histórico en manos de `admin` | `moderation_expand_context` exige rango 5 | `G3` |
| Contexto sin motivo | `reason_code` obligatorio + `check (kind <> 'reopen' or ground is not null)` | `M1b`, `G4` |
| Borrado de auditoría | trigger `before update or delete` que lanza `AUDIT_APPEND_ONLY` | `I1`, `I2` |
| Reescritura de acciones | trigger que bloquea `DELETE` y cualquier cambio salvo `state`/`reversed_by_action_id` | `I3`, `I4` |
| `support` tocando moderación | rango mínimo 2 en todas las operaciones de cola | `B1`, `H4b` |
| Notificación masiva o duplicada | `dedupe_key` por acción y por apelación | `J1`, `J2` |

---

## 5 · Notificaciones

```
NOTIFICATION_TAXONOMY_21_READY = NO
```

| Concepto | Canónico (`D-MOD-04=B`) | QA hoy | Delta |
|---|---|---|---|
| Eventos | 21 | **15** | +6 |
| De los cuales, en este gate | 2 (`moderation_decision`, `moderation_appeal_result`) | 0 | +2 |
| De los cuales, ya canónicos y ausentes en QA | 1 (`report_status_changed`) | 0 | +1 |
| De los cuales, de soporte (otro gate) | 3 (`support_ticket_*`) | 0 | +3 |
| Categorías | 9 | 7 | +2 (`report`, `moderation`) |
| `intent.kind` | 9 | 7 | +2 (`report`, `moderation`) |

El diferencial de este gate es **estrecho y cerrado**: reemplazo de
`notification_emit` con tres eventos y dos categorías/añadidos y nada más. Tras
aplicarlo, QA queda en **18/21**; los tres eventos de soporte pertenecen al gate de
soporte y no se tocan aquí.

Riesgo real del reemplazo: `notification_emit` es una función viva que usan los
flujos de chat y solicitudes. Por eso el sustrato **congela su definición** en
`moderation_rollback_snapshot` antes de reemplazarla y el rollback la restaura
ejecutando ese texto literal — no se reconstruye de memoria. Probado: tras el
rollback, `notification_emit` vuelve a rechazar los eventos de moderación y acepta
los 15 previos.

---

## 6 · Archivo, históricos y legal hold

Lo que `ARCHIVAL_HIDE` necesita y lo que el paquete hace:

| Necesidad | Implementación | Nota |
|---|---|---|
| Ocultar/cerrar un target histórico sin tocarlo | fila en `archive_overlays` con clave `(target_type, target_id)` y `visibility`/`discussion` | no copia contenido, no escribe en el corpus |
| Restaurar | mismo RPC, exigiendo `supervisor`+ | `F2`, `F3` |
| Acceso restringido al original | `moderation_expand_context` con `ground` obligatorio, caducidad 24 h y `AuditEvent` | sólo `owner` |
| Rastro | `moderation_context_access` + `moderation_audit` | `I1`, `I2` |
| `legal_hold` | columna en el caso; bloquea el cierre; sólo `owner` lo libera; alerta al `owner` al aplicarlo | `E3`–`E7` |
| No tocar Firebase | **cero** referencias al corpus en todo el paquete | — |
| No importar histórico | **cero** escrituras de contenido; sólo metadatos de overlay | — |

`archive_overlays` no guarda `author_id`, `body` ni hash: es un mapa de visibilidad.
La integridad del archivo (`MSS-I24`) se mantiene por construcción, no por disciplina.

---

## 7 · Desviaciones declaradas

Ninguna es un cambio de contrato silencioso: todas están en el SQL con su motivo.

| ID | Desviación | Motivo | Consecuencia |
|---|---|---|---|
| `D1` | `staff.listAudit` y `moderation.getAudit` se sirven con una sola función, `moderation_list_audit`, con escalón (owner/admin todo; supervisor igual alcance; moderator sólo lo propio) | una sola tabla append-only; dos consultas idénticas duplicarían superficie | el cliente llama un endpoint, no dos |
| `D2` | `moderation.expandContext` es **sólo owner** (R2 decía `moderator`+) | es la única ruta que devuelve la referencia del original → `MSS-I47` prevalece | `moderator`+ usa `openContext`, que devuelve `redacted: true` |
| `D3` | `staff.breakGlass` no se implementa | R2 ya lo declara fuera de alcance técnico | sin break-glass en P0 |
| `D4` | No se modifica `safety.report`; el caso se abre con `moderation_open_case_from_report` | `safety_report` es un RPC vivo del cliente V2; cambiarlo exige su propio gate | **hueco de producción**: sin esto, una denuncia real no crea caso |
| `D5` | Denuncia duplicada: devuelve `REPORT_ALREADY_LINKED` en vez de vincular (`MSS-I18`) | la deduplicación exige definir la clave (target + categoría + ventana) con producto | segunda denuncia del mismo target queda sin caso |
| `D6` | Retención 24/12 modelada, sin purga programada (`MSS-I54`) | requiere `pg_cron` o script de operación; no se activa nada desde este gate | el dato no se borra solo |
| `D7` | `MSS-I26` (autor legacy sin notificación) no es verificable en QA | QA no tiene autores históricos | se verificará al conectar el archivo |
| `D8` | La máquina de estados se impone con guardas por transición, no con tabla de transiciones (`MSS-I17`) | menos superficie; cada RPC valida su precondición | transiciones ilegales devuelven `CASE_STATE_INVALID`, no `CONFLICT` genérico |
| `D9` | `staff_memberships.scopes` se almacena pero no se aplica | no hay capacidades por ámbito aprobadas | todo se resuelve por rango |

---

## 8 · Lo que no se puede medir desde aquí y cómo lo cierra el owner

Sin canal SQL hacia QA no se pueden leer políticas RLS, ACL por defecto ni
definiciones de constraint. Se entrega
`V2_MODERATION_SUPERVISOR_STAFF_VERIFIER_R1.sql`: **un único `SELECT`** sobre
catálogo, 21 comprobaciones, sin DDL y sin escrituras. Validado en local: 21/21 PASS
tras aplicar el sustrato. Sirve igual en Production porque no supone que nada exista.

---

## 9 · Artefactos entregados

| Archivo | Clasificación | Estado |
|---|---|---|
| `V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R1.sql` | `QA_ONLY` | `PREPARED_NOT_EXECUTED` · 10 tablas, 7 funciones, 2 triggers, 1 reemplazo de `notification_emit` |
| `V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_RPC_R1.sql` | `QA_ONLY` | `PREPARED_NOT_EXECUTED` · 24 funciones |
| `V2_MODERATION_SUPERVISOR_STAFF_VERIFIER_R1.sql` | `READ_ONLY_VERIFIER` | listo para QA y Production |
| `V2_MODERATION_SUPERVISOR_STAFF_ROLLBACK_R1.sql` | `QA_ONLY` | `PREPARED_NOT_EXECUTED` · reversión + restauración literal |
| `V2_MODERATION_SUPERVISOR_STAFF_LOCAL_TEST_R1.sql` | `TEST_FIXTURE` | 70 pruebas, transacción con `ROLLBACK` |
| `V2_MODERATION_SUPERVISOR_STAFF_QA_IMPLEMENTATION_PLAN_R1.md` | plan | orden, dependencias, riesgos |

`PRODUCTION_CANDIDATE`: ninguna pieza de este gate. Todo el paquete asume que
`staff_memberships` nace en QA; Production exige además `D4` resuelto, la decisión
de retención operativa (`D6`) y el gate de soporte para llegar a 21/21.

---

## 10 · Evidencia de validación local

Clúster desechable PostgreSQL 17.11 en `localhost:55432`, base `qa_stub`, stub que
reproduce el sustrato medido de QA (roles `anon`/`authenticated`/`service_role`,
`auth.uid()`, `profiles`, `reports`, `notifications` con `event` generado,
`notifications_writer_guard`, `notification_emit` 15/7/7).

```
sustrato      → COMMIT (10 tablas, 7 funciones, 2 triggers)
RPC           → COMMIT (24 funciones)
verificador   → 21 / 21 PASS
fixture       → 70 / 70 PASS
rollback      → 0 tablas, 0 funciones, notification_emit restaurado, reports revertido
re-aplicar     → ABORT_PRECHECK: staff_memberships ya existe
rollback vacío → ABORT_PRECHECK: no hay sustrato que revertir
```

---

## 11 · Veredicto

```
V2_MODERATION_SUPERVISOR_STAFF_QA_READY_FOR_IMPLEMENTATION
```

Condiciones que arrastra, ninguna de ellas mutación hecha:

1. El owner debe pegar el SQL en QA (no hay canal SQL desde esta máquina).
2. `D4` (`safety.report` → caso) es obligatorio antes de Production, no antes de QA.
3. `NOTIFICATION_TAXONOMY_21_READY = NO`: 18/21 tras este gate; los 3 de soporte son otro gate.
4. La identidad de prueba de QA necesita autorización explícita del owner si hay que crear usuarios.

**STOP.**
`PRODUCTION_CHANGED = NO` · `DEPLOY = NO` · `OPIN = HIDDEN` · `ESENCIAS = HIDDEN`
