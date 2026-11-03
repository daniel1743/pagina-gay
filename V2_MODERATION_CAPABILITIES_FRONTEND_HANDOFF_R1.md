# V2 · Moderación / Supervisor / Staff — contrato de capacidades para el frontend

**Archivo:** `V2_MODERATION_CAPABILITIES_FRONTEND_HANDOFF_R1.md`
**Clase:** `HANDOFF` (no ejecutable)
**Destinatario:** CIAN / frontend V2 (`v2-integration/approved`)
**Origen:** paquete QA `..._R2` (sustrato + RPC), validado en PostgreSQL 17.11 desechable
**Estado:** `BLOCKED_BY_CONTRACT`

> Este documento **no modifica el frontend**. Describe lo que existirá en el
> backend y lo que el contrato debe declarar antes de que una sola pantalla
> pueda llamarlo.

---

## §0 · Por qué está bloqueado

En `capabilities.json` **no existe ninguna operación `moderation.*`, `staff.*`
ni `archive.*`**. Las 26 RPC del paquete son backend puro: hoy ningún cliente
puede alcanzarlas sin violar el contrato. Este handoff existe para que la FASE
de contrato se pueda hacer de una vez, sin volver a deducir el backend.

Tres precondiciones para que una pantalla pueda usarse:

| # | Precondición | Estado hoy |
|---|---|---|
| P1 | Operación declarada en `capabilities.json` | **NO** (0 de 26) |
| P2 | Puente de sesión que ponga el bearer | **NO** — ver `V2_AUTH_SESSION_FRONTEND_HANDOFF_R1.md` |
| P3 | Paquete aplicado y certificado en QA | **NO** — preparado, no ejecutado (este gate no ejecuta remoto) |

Ninguna de las tres es de este gate.

---

## §1 · Invariantes que el frontend no puede romper

1. **No hay lectura directa de tablas.** Las 16 tablas del paquete tienen RLS
   con cero políticas: `select` desde el cliente devuelve 0 filas, no un error.
   Toda lectura es una RPC.
2. **El rol nunca lo dice el cliente.** No hay parámetro de rol en ninguna
   firma: `staff_membership_of(min_rank)` lo deriva de `auth.uid()`.
3. **La elegibilidad no se calcula en el cliente.** Se lee `is_eligible()`.
   Una sanción sin efecto visible en la UI es una sanción que el usuario
   seguirá viendo como activa.
4. **La identidad del denunciante no se muestra nunca.** `moderation_get_case`
   y `moderation_list_queue` no la devuelven; no se puede "arreglar" pidiendo
   más datos: no están en el contrato.
5. **Una acción = una notificación.** `notification_emit` deduplica por
   `dedupe_key`; reintentar una RPC no debe generar un segundo aviso.

---

## §2 · Operaciones propuestas (26)

Leyenda de rol mínimo: `S`=support(1) · `M`=moderator(2) · `V`=supervisor(3) ·
`A`=admin(4) · `O`=owner(5). El backend aplica el mínimo; la columna indica
desde qué rol la operación **tiene sentido**.

### 2.1 · Cola y expediente

| Operación | Rol | Entidad | RPC | Notas |
|---|---|---|---|---|
| `moderation.queue.list` | M | `moderation_case` | `moderation_list_queue(p_limit)` | sólo casos abiertos |
| `moderation.case.get` | M | `moderation_case` | `moderation_get_case(p_case_id)` | sin identidad del denunciante |
| `moderation.case.triage` | M | `moderation_case` | `moderation_triage(case, priority, assign_self)` | `CASE_NOT_TRIAGED` antes de decidir |
| `moderation.case.open` | M | `moderation_case` | `moderation_open_case(target_type, target_id, source, reason_code)` | sin denuncia previa (AMD-10) |
| `moderation.case.openFromReport` | M | `moderation_case` | `moderation_open_case_from_report(report_id)` | traduce vocabulario (AMD-01) |
| `moderation.case.escalate` | M | `moderation_case` | `moderation_escalate(case, level, reason_code)` | |
| `moderation.case.close` | V | `moderation_case` | `moderation_close_case(case, closure_reason, reason_code)` | falla con `LEGAL_HOLD_ACTIVE` |

### 2.2 · Decisión y sanción

| Operación | Rol | Entidad | RPC | Notas |
|---|---|---|---|---|
| `moderation.case.decide` | M | `moderation_action` | `moderation_decide(case, action, reason_code, reason_text)` | 9 acciones permitidas |
| `moderation.sanction.apply` | M (restrict) / V (suspend, ban) | `account_sanction` | `moderation_apply_sanction(case, profile, type, reason_code, days, reason_text)` | devuelve `access_restricted` |
| `moderation.action.revoke` | V | `moderation_action` | `moderation_revoke_action(action_id, reason_code, reason_text)` | revoca **esa** sanción (AMD-02b) |
| `moderation.overlay.set` | M (ocultar) / V (restaurar) | `archive_overlay` | `moderation_set_overlay(target_type, target_id, visibility, discussion)` | oculta, nunca borra |

### 2.3 · Contexto y datos sensibles

| Operación | Rol | Entidad | RPC | Notas |
|---|---|---|---|---|
| `moderation.context.open` | M | `moderation_context_access` | `moderation_open_context(case, reason_code)` | queda registrado quién leyó qué |
| `moderation.context.expand` | O | `moderation_context_access` | `moderation_expand_context(case, reason_code, ground)` | sólo owner (D-MOD-07=A) |

### 2.4 · Apelaciones

| Operación | Rol | Entidad | RPC | Notas |
|---|---|---|---|---|
| `moderation.appeal.create` | afectado | `moderation_appeal` | `moderation_create_appeal(action_id, grounds)` | 14 días; no la crea el staff |
| `moderation.appeal.list` | V | `moderation_appeal` | `moderation_list_appeals(p_limit)` | |
| `moderation.appeal.decide` | V+ | `moderation_appeal` | `moderation_decide_appeal(appeal_id, outcome, reason_text)` | revisor superior y distinto |

### 2.5 · Staff

| Operación | Rol | Entidad | RPC | Notas |
|---|---|---|---|---|
| `staff.me` | S | `staff_membership` | `staff_me()` | lo único que el cliente puede consultar de sí mismo |
| `staff.list` | V | `staff_membership` | `staff_list_memberships(p_limit)` | |
| `staff.grant` | A | `staff_membership` | `staff_grant_membership(profile, role, reason_code, scopes)` | nunca por encima del propio escalón |
| `staff.revoke` | A | `staff_membership` | `staff_revoke_membership(membership_id, reason_code)` | owner no revocable |

### 2.6 · Alertas, auditoría y menores

| Operación | Rol | Entidad | RPC | Notas |
|---|---|---|---|---|
| `staff.alert.list` | M | `staff_alert` | `staff_alerts_list(p_limit)` | |
| `staff.alert.ack` | M | `staff_alert` | `staff_alerts_ack(alert_id)` | |
| `moderation.audit.list` | V | `moderation_audit` | `moderation_list_audit(p_limit)` | inmutable, sólo lectura |
| `moderation.minor.open` | M | `minor_review` | `moderation_open_minor_review(profile, source, case, reason_code)` | abre cautelar + revisión |
| `moderation.minor.dismiss` | V | `minor_review` | `moderation_dismiss_minor(review_id, outcome_code)` | dos personas |
| `moderation.minor.confirm` | **A** | `minor_review` | `moderation_confirm_minor(review_id, reason_code)` | **`D-LEG-05 = B`**: confirma `owner` o `admin`; **nunca** quien abrió la revisión; efecto = cierre + borrado de datos personales, sin ventana |

`moderation.minor.confirm` está **declarada** desde la aplicación de `D-LEG-05 = B`
(2026-10-29) y su superficie se marca **`BLOCKED_BACKEND`**: no existe la RPC, y
no se escribe hasta que existan `R-09` (borrado físico) y `AMD-13` (dos claves
ajenas que hoy impiden el efecto). Registro: `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md`.

La UI **no** es la guarda de la separación de funciones: puede ocultar el botón a
quien abrió la revisión, pero el servidor tiene que negarlo igual
(`MINOR_REVIEW_TWO_PEOPLE_REQUIRED`).

---

## §3 · Códigos de fallo y qué debe mostrar la UI

Todos los fallos llegan como `raise exception '<CÓDIGO>: detalle'`. El cliente
debe mapear **por prefijo**, no por texto completo.

| Código | Significado para el usuario | Acción de UI |
|---|---|---|
| `FORBIDDEN` | no tienes ese nivel | ocultar la acción, no reintentar |
| `CASE_NOT_FOUND` / `REPORT_NOT_FOUND` / `PROFILE_NOT_FOUND` | el objeto ya no está | refrescar cola |
| `CASE_STATE_INVALID` / `CASE_ALREADY_CLOSED` | alguien lo movió antes | recargar expediente |
| `CASE_NOT_TRIAGED` | falta triar | ofrecer "triar" |
| `REPORT_ALREADY_LINKED` | ya hay expediente | navegar a él |
| `REPORT_TARGET_TYPE_UNMAPPED` / `TARGET_TYPE_INVALID` | dato inconsistente | error, no reintento automático |
| `SANCTION_LIMIT_EXCEEDED` / `SANCTION_DAYS_REQUIRED` | fuera de tu escalón | mostrar el límite del rol |
| `ACTION_NOT_REVERSIBLE` / `ACTION_STATE_INVALID` | ya revertida | recargar |
| `CONFLICT_OF_INTEREST` | el caso es tuyo | asignar a otro |
| `LEGAL_HOLD_ACTIVE` / `LEGAL_HOLD_RELEASE_REQUIRED` | retención legal | bloquear cierre |
| `MINOR_REVIEW_TWO_PEOPLE_REQUIRED` | falta otra persona | pedir revisión |
| `MINOR_REVIEW_ALREADY_OPEN` | ya hay una revisión | abrir la existente |
| `APPEAL_OUT_OF_WINDOW` / `APPEAL_ALREADY_EXISTS` / `APPEAL_NOT_A_PARTY` | apelación no procede | informar, sin formulario |
| `STAFF_GRANT_ABOVE_AUTHORITY` / `STAFF_SELF_GRANT_FORBIDDEN` | no puedes conceder eso | deshabilitar la opción |
| `NOTIFICATION_EVENT_NOT_ALLOWED` | error del backend | no mostrar; abrir incidencia |

Regla de producto: **ningún código de estos debe llegar como toast crudo**.
Cada uno tiene un texto de producto asignado en la fase de copy.

---

## §4 · Prerrequisitos de disponibilidad (por operación)

Antes de declarar una operación en `capabilities.json`, debe cumplirse:

1. **QA**: paquete `R2` aplicado en `lbabocnkvdxjuddbaarn` y
   `V2_MODERATION_SUPERVISOR_STAFF_VERIFIER_R2.sql` con **31/31 MATCH**.
2. **Sesión**: puente con bearer que permita a `auth.uid()` resolver. Sin él,
   toda RPC responde `42501 FORBIDDEN: sin identidad`.
3. **Contrato**: entrada con `entity`, `requiredRole`, `rpc`, `failureCodes` y
   `availability`. La columna "Rol" de §2 es la fuente para `requiredRole`.
4. **Notificaciones**: `notification_emit` deja fuera los 3 `support_ticket_*`;
   ninguna pantalla de moderación debe suscribirse a ellos.

---

## §5 · Lo que este handoff explícitamente no hace

- No edita `capabilities.json`.
- No crea componentes ni rutas.
- No decide el copy de los estados de error (§3 da la estructura, no el texto).
- No expone datos de menores: `minor_review` no tiene fecha de nacimiento,
  documento ni cuerpo del contenido, y el contrato no debe pedirlos.
