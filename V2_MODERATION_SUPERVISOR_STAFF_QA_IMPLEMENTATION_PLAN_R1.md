# V2 · MODERACIÓN / SUPERVISOR / STAFF — PLAN DE IMPLEMENTACIÓN QA (R1)

**Gate:** `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_PREFLIGHT_R1`
**Rol:** AGENTE 2 MORADO — SUPABASE / BACKEND / SQL / SECURITY / QA
**Estado:** plan preparado, **no ejecutado**
**Fecha:** 2026-10-29

```
EJECUTADO_EN_QA = NO
EJECUTADO_EN_PRODUCTION = NO
PRODUCTION_CHANGED = NO
```

---

## 1 · Alcance

Llevar a QA `lbabocnkvdxjuddbaarn` el sustrato de moderación, staff, supervisor,
apelaciones, archivo y legal hold que el handoff R2 define, **sin tocar** Production,
sin activar OPIN ni Esencias, sin importar histórico y sin mutar el corpus Firebase.

Fuera de alcance explícito: clasificador automático (`D-MOD-05=A` es frontera
pre-publicación en P0), break-glass (`D3`), soporte (`support_ticket_*`), y el
reemplazo de `safety.report` (`D4`), que se planifica aquí pero se ejecuta en gate
propio.

---

## 2 · Orden de aplicación

Cinco pasos. Los pasos 1–3 son SQL pegado a mano por el owner; el paso 4 es la
verificación; el paso 5 es opcional y reversible.

| Paso | Artefacto | Qué hace | Transaccional | Aborta si |
|---|---|---|---|---|
| `M0` | — | Confirmar destino: `select current_database()` en el editor de QA debe devolver el proyecto `lbabocnkvdxjuddbaarn` | — | el host no es QA |
| `M1` | `…_QA_ONLY_SUBSTRATE_R1.sql` | 10 tablas, 7 funciones, 2 triggers, 2 columnas aditivas en `reports`, reemplazo de `notification_emit`, RLS + revokes | Sí (`begin … commit`) | falta `profiles`/`reports`/`notifications`/`notification_emit` con la firma canónica, o `staff_memberships` ya existe |
| `M2` | `…_QA_ONLY_RPC_R1.sql` | 24 funciones + concesión de `execute` a `authenticated` | Sí | no existe `staff_memberships` |
| `M3` | — | Bootstrap del `owner`: **una** fila en `staff_memberships` insertada a mano (no hay RPC que conceda `owner`, por `D-MOD-01=B`) | Sí | ya hay un `owner` activo |
| `M4` | `…_VERIFIER_R1.sql` | 21 comprobaciones de sólo lectura | No (SELECT) | cualquier `FAIL` |
| `M5` | `…_ROLLBACK_R1.sql` | Deshace todo y restaura `notification_emit` desde el snapshot | Sí | falta el snapshot |

`M1` y `M2` deben ser **dos transacciones separadas**: si `M1` commitea y `M2` falla,
el estado intermedio es inofensivo (tablas sin RPC accesible: nadie puede escribir)
y se resuelve re-ejecutando `M2`.

Antes de `M1` conviene una foto: `pg_dump -s` del esquema `public` de QA, o al menos
`select count(*) from reports/notifications/profiles` para comparar después.

---

## 3 · Dependencias entre tablas

```
profiles ─────────────┬──> staff_memberships ──┬──> moderation_actions (actor_staff_id)
                      │                        ├──> account_sanctions (imposed_by)
                      │                        ├──> moderation_appeals (reviewer_staff_id)
                      │                        ├──> staff_alerts (recipient_staff_id)
                      │                        └──> moderation_context_access (actor_staff_id)
                      │
reports ──(case_id, aditivo)──> moderation_cases ──┬──> moderation_actions
                                                   ├──> account_sanctions
                                                   ├──> moderation_appeals
                                                   ├──> staff_alerts
                                                   ├──> moderation_context_access
                                                   └──> (reports.case_id)
moderation_actions ──> archive_overlays (reason_action_id)
moderation_actions ──> moderation_appeals (action_id)
moderation_actions ──> moderation_actions (reversed_by_action_id, auto-referencia)
moderation_audit      — sin FKs: append-only, sobrevive al borrado de sus objetos
```

Orden de creación obligatorio: `staff_memberships` → `moderation_cases` →
`moderation_actions` → `account_sanctions` / `moderation_appeals` → `moderation_audit`
/ `staff_alerts` / `archive_overlays` / `moderation_context_access` → columnas de
`reports`. El script ya lo respeta; el rollback lo invierte y por eso existe.

`moderation_audit` no referencia nada **a propósito**: si un caso se borrara por
retención, el rastro debe sobrevivir.

---

## 4 · Catálogo de RPC

Rango mínimo: `support`=1, `moderator`=2, `supervisor`=3, `admin`=4, `owner`=5.

| Función | Rango | Escrituras | Notificación | Errores propios |
|---|---|---|---|---|
| `staff_me()` | cualquiera | — | — | `FORBIDDEN` sin identidad |
| `staff_list_memberships(int)` | 2 | — | — | `FORBIDDEN` si rango insuficiente para el ámbito |
| `staff_grant_membership(uuid,text,text,text[])` | 4 | `staff_memberships`, `moderation_audit` | — | `STAFF_SELF_GRANT_FORBIDDEN`, `STAFF_GRANT_ABOVE_AUTHORITY`, `STAFF_OWNER_NOT_TRANSFERABLE`, `ROLE_UNKNOWN`, `REASON_REQUIRED` |
| `staff_revoke_membership(uuid,text)` | 4 | idem | — | `STAFF_OWNER_NOT_REVOCABLE`, `STAFF_SELF_REVOKE_FORBIDDEN`, `STAFF_REVOKE_ABOVE_AUTHORITY` |
| `moderation_assert_no_conflict(uuid)` | — (interno) | — | — | `CONFLICT_OF_INTEREST` |
| `moderation_open_case_from_report(uuid)` | 2 | `moderation_cases`, `reports`, `moderation_audit` | — | `REPORT_NOT_FOUND`, `REPORT_ALREADY_LINKED` |
| `moderation_list_queue(int)` | 2 | — | — | — |
| `moderation_get_case(uuid)` | 2 | — | — | `CASE_NOT_FOUND` |
| `moderation_triage(uuid,text,boolean)` | 2 | caso, auditoría, alerta | — | `CASE_STATE_INVALID`, `PRIORITY_INVALID`, `CONFLICT_OF_INTEREST` |
| `moderation_open_context(uuid,text)` | 2 | contexto, auditoría | — | `CASE_NOT_FOUND` |
| `moderation_expand_context(uuid,text,text)` | **5** | contexto, auditoría | — | `GROUND_INVALID`, `FORBIDDEN` |
| `moderation_decide(uuid,text,text,text)` | 2 | acciones, caso, overlay (si `archival_hide`), auditoría | `moderation_decision` | `ACTION_NOT_PERMITTED_HERE`, `CASE_NOT_TRIAGED`, `CASE_STATE_INVALID`, `CONFLICT_OF_INTEREST` |
| `moderation_apply_sanction(uuid,uuid,text,text,int,text)` | 2 (`restrict` ≤7d) / 3 (`suspend`, `ban`) | sanciones, acciones, caso, auditoría | `moderation_decision` | `SANCTION_LIMIT_EXCEEDED`, `SANCTION_TYPE_INVALID`, `SANCTION_DAYS_REQUIRED` |
| `moderation_revoke_action(uuid,text,text)` | 3 | acciones (reversión), sanciones, overlay, auditoría | — | `ACTION_NOT_FOUND`, `ACTION_STATE_INVALID`, `ACTION_NOT_REVERSIBLE` |
| `moderation_escalate(uuid,text,text)` | 2 | caso, auditoría, alerta | — | `ESCALATION_LEVEL_INVALID` |
| `moderation_set_legal_hold(uuid,text,text)` | **5** | caso, auditoría, alerta | — | `LEGAL_HOLD_STATE_INVALID`, `LEGAL_HOLD_RELEASE_REQUIRED` |
| `moderation_set_overlay(text,uuid,text,text)` | 2 ocultar/cerrar · 3 restaurar | overlay, auditoría | — | `FORBIDDEN` al restaurar sin rango |
| `moderation_close_case(uuid,text,text)` | 3 | caso, `reports`, contexto, auditoría | — | `CLOSURE_REASON_INVALID`, `LEGAL_HOLD_ACTIVE`, `CASE_ALREADY_CLOSED` |
| `moderation_create_appeal(uuid,text)` | 0 (parte legítima) | apelaciones, caso, auditoría, alerta | — | `APPEAL_NOT_A_PARTY`, `APPEAL_OUT_OF_WINDOW`, `APPEAL_ALREADY_EXISTS`, `APPEAL_NOT_ALLOWED` |
| `moderation_list_appeals(int)` | 3 | — | — | — |
| `moderation_decide_appeal(uuid,text,text)` | 3 | apelación, acciones, sanciones, overlay, caso, auditoría | `moderation_appeal_result` | `APPEAL_REVIEWER_NOT_SENIOR`, `APPEAL_REVIEWER_CONFLICT`, `APPEAL_ALREADY_DECIDED`, `OUTCOME_INVALID` |
| `staff_alerts_list(int)` | 2 | — | — | — |
| `staff_alerts_ack(uuid)` | 2 | `staff_alerts` | — | `ALERT_NOT_FOUND`, `FORBIDDEN` (alerta ajena) |
| `moderation_list_audit(int)` | 2 (moderator: sólo lo propio) | — | — | — |

Nota de escalón de revisor (`D-MOD-03=B`, `MSS-I53`): `moderation_decide_appeal` exige
rango **estrictamente mayor** que el rol que aplicó la acción, y que el revisor no sea
el mismo miembro. Por eso `supervisor` no puede revisarse a sí mismo y el `admin` no
puede revisar a otro `admin`: sólo `owner` puede.

---

## 5 · RLS y permisos

| Capa | Configuración | Prueba |
|---|---|---|
| RLS en las 9 tablas | `enable row level security` | verificador #3 |
| Políticas | **cero** — denegación por defecto | verificador #4 |
| `anon` | sin `select`, sin `execute` | verificador #5, #9 |
| `authenticated` | sin `select` directo en tablas; `execute` en los 24 RPC | verificador #6, #10 |
| Secuencias | `moderation_audit_id_seq` revocada a ambos | — |
| Funciones | `security definer`, `search_path = public, pg_temp`, `revoke from public, anon` | verificador #7, #8 |

Consecuencia operativa: PostgREST **no** expondrá estas tablas. El cliente sólo puede
llamar `/rest/v1/rpc/<nombre>`. No hay `GET /rest/v1/moderation_cases`.

---

## 6 · Triggers

| Trigger | Tabla | Evento | Efecto |
|---|---|---|---|
| `moderation_audit_no_update` | `moderation_audit` | `before update or delete`, por fila | lanza `AUDIT_APPEND_ONLY` |
| `moderation_actions_guard` | `moderation_actions` | `before update or delete`, por fila | `DELETE` → `ACTION_APPEND_ONLY`; `UPDATE` fuera de `state`/`reversed_by_action_id` → `ACTION_IMMUTABLE_FIELD` |

`moderation_actions` **sí** admite `UPDATE` de `state` y `reversed_by_action_id`: es la
única vía de reversión, y queda siempre acompañada de una acción `restore` nueva.

---

## 7 · Índices

| Índice | Tabla | Para qué |
|---|---|---|
| `staff_memberships_one_active_owner` (único parcial) | `staff_memberships` | un único `owner` activo (`MSS-I15`) |
| `staff_memberships_one_active_per_role` (único parcial) | `staff_memberships` | no duplicar la misma membresía activa |
| `moderation_cases_queue_idx` | `moderation_cases` | cola por `state`, `priority`, `created_at` |
| `moderation_actions_case_idx` | `moderation_actions` | historial por caso |
| `account_sanctions_profile_idx` | `account_sanctions` | sanciones activas por perfil |
| `moderation_appeals_one_per_action_appellant` (único parcial) | `moderation_appeals` | una apelación por acción y sujeto (`MSS-I34`) |
| `moderation_appeals_state_idx` | `moderation_appeals` | bandeja de apelaciones |
| `moderation_audit_at_idx`, `moderation_audit_object_idx` | `moderation_audit` | lectura y trazabilidad |
| `moderation_context_case_idx` | `moderation_context_access` | contexto por caso |
| `reports_case_id_idx` | `reports` | vínculo denuncia → caso |

---

## 8 · Notificaciones

Reemplazo único de `notification_emit` que añade:

| Evento | Destinatario | Disparador en el paquete | Contenido | Clave de deduplicación |
|---|---|---|---|---|
| `moderation_decision` | autor del contenido o cuenta sancionada | `moderation_decide`, `moderation_apply_sanction` | tipo de acción, referencia de caso, `ends_at` si hay plazo | `moderation_decision:<action_id>` |
| `moderation_appeal_result` | apelante | `moderation_decide_appeal` | sólo `outcome` | `moderation_appeal_result:<appeal_id>` |
| `report_status_changed` | denunciante | **no emitido por este paquete** (ver §11, `D4`) | — | — |

Categorías nuevas: `report`, `moderation`. `intent.kind` nuevos: `report`, `moderation`.

Sin identidad del reportero, sin texto denunciado, sin notas internas. Verificado:
`J1` (dos `moderation_decision` por caso A), `J2` (una `moderation_appeal_result`),
`J3` (evento fuera de vocabulario rechazado), `J4` (cero rastro del reportero).

---

## 9 · Rollback

`V2_MODERATION_SUPERVISOR_STAFF_ROLLBACK_R1.sql`, en una transacción:

1. Aborta si no hay sustrato o si falta el snapshot de `notification_emit`.
2. Suelta los 2 triggers.
3. Suelta las 30 funciones del paquete (patrón `staff\_%`, `moderation\_%`, `mod_audit`).
4. **Restaura `notification_emit`** ejecutando el texto congelado en
   `moderation_rollback_snapshot`.
5. Suelta las 9 tablas en orden de dependencias, quitando `reports.case_id` y
   `reports.closed_at` antes de `moderation_cases`.
6. Suelta el snapshot.
7. Imprime cuatro comprobaciones de reversión.

Probado extremo a extremo: 0 tablas, 0 funciones, `notification_emit` restaurado,
`reports` sin `case_id`.

**Límite honesto:** el rollback no puede devolver datos de `reports.status` que el
paquete haya cambiado (`reviewing`/`closed`). Si se ejecutó el fixture o pruebas con
datos reales, esas 2 filas de QA hay que revisarlas a mano.

---

## 10 · Verificador

`V2_MODERATION_SUPERVISOR_STAFF_VERIFIER_R1.sql` — un `SELECT`, 21 filas, columnas
`n | check_name | expected | observed | status`. Se pega **después** de `M1`+`M2`;
vuelve a servir en Production el día del pase. Estados: `PASS`, `FAIL`, `INFO`.

Se ejecuta también **antes** de `M1` para dejar acta: en QA actual deberían salir
`FAIL` en #2–#9 y #11–#16, `PASS` en #17 y `INFO` en #1/#10/#18–#20.

---

## 11 · Plan de pruebas QA

Identidades necesarias (crear con autorización explícita del owner):
`qa_owner`, `qa_admin`, `qa_supervisor`, `qa_moderator`, `qa_support`, `qa_author`,
`qa_reporter`, `qa_other`. **Ninguna puede crearse sin esa autorización.**

| Bloque | Criterios del handoff | Requisito | Estado local |
|---|---|---|---|
| Autoridad | `MSS-QA-01`, `03`–`09` | 5 identidades de staff | `A1`–`A10`, `H1`–`H5` ✅ |
| `profiles.role` | `MSS-QA-02` | — | **no aplicable**: la columna no existe (verificador #17) |
| Break-glass | `MSS-QA-10` | — | fuera de alcance (`D3`) |
| Máquina de estados | `MSS-QA-11`, `13` | caso | `B4`–`B8` ✅ (error `CASE_STATE_INVALID`, no `CONFLICT`) |
| Duplicado | `MSS-QA-12` | 2 denuncias mismo target | desviación `D5` |
| Contexto | `MSS-QA-14`–`18` | caso, 2 staff | `G1`–`G4`, `M1b`, `M2`, `M3` ✅ |
| Acciones de contenido | `MSS-QA-19`–`23` | caso | `B7`, `C1` ✅ (visibilidad de feed queda para el gate de feed) |
| Separación contenido/cuenta | `MSS-QA-22`, `23` | caso | `C1` ✅ |
| Sanciones y escalón | `MSS-QA-24`–`30` | 5 rangos | `C1`–`C4`, `D8` ✅ |
| Apelaciones | `MSS-QA-31`–`40` | autor + revisor | `D1`–`D9` ✅ |
| Archivo | `MSS-QA-41`–`46` | target histórico | `F1`–`F3` ✅ |
| Legal hold | `MSS-QA-47`–`49` | owner | `E1`–`E7` ✅ |
| Notificaciones | `MSS-QA-50`–`54` | notificaciones | `J1`–`J4` ✅ |
| Auditoría | `MSS-QA-55`–`57` | — | `I1`–`I4`, `H4` ✅ |
| Automatización pre-publicación | bloque `D-MOD-05` | clasificador | fuera de este gate |

Los `✅` son el fixture local (§12), no una ejecución remota. En QA hay que repetirlos
con identidad real: el fixture usa `set_config('request.jwt.claim.sub', …)`, que en
QA no está disponible desde PostgREST — allí se ejecuta con sesiones reales.

---

## 12 · Evidencia local

```
PostgreSQL 17.11 · localhost:55432 · base qa_stub · stub con el sustrato medido de QA
M1 sustrato   → COMMIT
M2 RPC        → COMMIT
M4 verificador→ 21/21 PASS
fixture       → 70/70 PASS (69 criterios + cierre de caso)
M5 rollback   → 0 tablas, 0 funciones, notification_emit restaurado, reports revertido
re-aplicar    → ABORT_PRECHECK
rollback vacío→ ABORT_PRECHECK
```

---

## 13 · Clasificación de artefactos

| Artefacto | Clase |
|---|---|
| `…_QA_ONLY_SUBSTRATE_R1.sql` | `QA_ONLY` |
| `…_QA_ONLY_RPC_R1.sql` | `QA_ONLY` |
| `…_LOCAL_TEST_R1.sql` | `TEST_FIXTURE` |
| `…_VERIFIER_R1.sql` | `READ_ONLY_VERIFIER` |
| `…_ROLLBACK_R1.sql` | `QA_ONLY` |
| `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_PREFLIGHT_R1.md` | informe |
| `…_QA_IMPLEMENTATION_PLAN_R1.md` | plan |
| Paquete de Production | **ninguno todavía** |

`SUPERSEDED`: ninguno. No se ha reescrito ningún artefacto anterior.

---

## 14 · Acciones del owner

| # | Acción | Bloquea |
|---|---|---|
| 1 | Pegar `M1` en el editor SQL de QA | todo |
| 2 | Pegar `M2` | todo |
| 3 | Autorizar la creación de las 8 identidades de prueba, o indicar cuáles existen | pruebas con sesión real |
| 4 | Insertar la fila de bootstrap del `owner` (`M3`) | todo lo demás (sin owner no se concede nada) |
| 5 | Pegar el verificador y devolver la salida | certificación del entorno |
| 6 | Decidir `D5` (clave de deduplicación de denuncias) | cierre de `MSS-I18` |
| 7 | Decidir `D6` (retención operativa: `pg_cron` o script manual) | cierre de `MSS-I54` |
| 8 | Abrir el gate de `safety.report` (`D4`) | paso a Production |

---

## 15 · Riesgos

| Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|
| `notification_emit` reemplazado rompe chat o solicitudes | baja | alto | snapshot + rollback probado; la firma y el cuerpo son idénticos salvo tres eventos |
| Bootstrap del `owner` con el perfil equivocado | media | alto | único `owner` por índice; se revoca con `UPDATE state='revoked'` sólo desde servicio |
| Pruebas con datos reales de QA (2 denuncias) | media | medio | el fixture corre en transacción con `ROLLBACK`; en QA usar denuncias nuevas |
| Retención sin purga acumula datos | alta a 24 meses | bajo ahora | `D6` antes de Production |
| Denuncia real sin caso por `D4` | alta | alto en Production | gate de `safety.report` antes de abrir moderación al público |
| `admin` viendo más de lo que debe | baja | alto | filtro por rango + verificador + `H2` |

---

## 16 · Veredicto

```
V2_MODERATION_SUPERVISOR_STAFF_QA_READY_FOR_IMPLEMENTATION
```

**STOP.**
`PRODUCTION_CHANGED = NO` · `SQL_REMOTO_EJECUTADO = NO` · `DEPLOY = NO` ·
`OPIN = HIDDEN` · `ESENCIAS = HIDDEN` · `CORPUS_FIREBASE = INTACTO`
