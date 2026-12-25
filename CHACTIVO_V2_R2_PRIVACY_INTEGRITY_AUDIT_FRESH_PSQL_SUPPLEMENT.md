# CHACTIVO V2 — R2 Privacidad e integridad compartida — Verificación independiente (captura psql)

**Owner:** Daniel. **Fecha:** 2026-10-22 (America/Santiago).
**Modo:** READ_ONLY_REVIEW. **Mutaciones remotas: 0. Fixtures: 0. Filas de negocio leídas: 0.**
**Proyecto:** `uvggszuvxdrdbaaedqyr`.
**Contrato:** `2.0.0-design.2`, preservado.

> **Nota de concurrencia.** En este workspace ya existe un cierre completo de la misma fase producido por otra sesión:
> `CHACTIVO_V2_R2_PRIVACY_INTEGRITY_AUDIT.md`, `R2_FINDINGS_MATRIX.json`, los cuatro `R2_*_PROPOSAL/ROLLBACK.sql` y tres matrices/planes.
> Este documento **no lo reemplaza ni lo sobrescribe**. Es una verificación independiente con una captura distinta (psql, 20:01Z) y un conjunto propio de borradores y planes. No se editó ningún archivo de la otra sesión.

---

## 1. Resultado

Se repitió la auditoría desde cero con una captura read-only independiente y se confirman los cinco ejes R2: inserción arbitraria de notificaciones, helper de membresía sin `left_at`, identidad de notificaciones sobre un espejo muerto, DML directo que salta el consentimiento, y perfil/presencia/bloqueo sin enforcement de servidor.

**Estados:** `R2_PRIVACY_INTEGRITY_REVIEW_COMPLETE`; `READY_FOR_R2_1_EXPLICIT_APPLY_AUTHORIZATION`.

No se emiten `R2_COMPLETE`, `PRIVATE_CHAT_READY`, `V2_BACKEND_CONTRACTS_READY`, `PUSH_READY` ni `PRODUCTION_READY`. No se aplicó ninguna migración, no se ejecutó ningún RPC de negocio, no se creó ningún fixture y no se tocó B01.

---

## 2. Procedencia y control de la captura

| Control | Valor |
|---|---|
| Canal | endpoint oficial de consulta read-only de Supabase, vía `psql` sobre session pooler |
| Proyecto | `uvggszuvxdrdbaaedqyr` (aserción del runner sobre la URL; nunca se imprimió la credencial) |
| `captured_at` | `2026-10-22T20:01:00.971511+00:00` |
| `transaction_read_only` | `on` (en todas las capturas) |
| Guard en archivo | `BEGIN READ ONLY` + `DO` que aborta si `transaction_read_only <> 'on'` |
| `current_user` / `session_user` | `postgres` / `postgres` |
| `server_version` | 17.6 |
| Datos | solo agregados (`14_counts`); ninguna fila de negocio |
| Mutaciones | 0 DDL, 0 DML, 0 GRANT, 0 REVOKE, 0 CREATE/DROP/ALTER POLICY, 0 reemplazo de funciones |
| B01 | dos UUID `ca446fb529e6221b8ab4aff3abecf1a7`, no modificado |

El runner `R2_EVIDENCE/run_readonly.sh` exige que el SQL abra con `BEGIN READ ONLY`, verifica el ref del proyecto y no imprime la URL. La sonda `EXPLAIN INSERT ... ON CONFLICT` fue **denegada por el clasificador** (“Blind Apply”); no se reintentó. Por eso la conclusión 42P10 se marca como **análisis estático**, no como ejecución.

### Evidencia y hashes

| Artefacto | SHA-256 |
|---|---|
| `R2_EVIDENCE/10_catalog.out.json` | `c8df99cd46576ef350e0382b8e483864968c5787dc7ea10e88f5293fe05132ee` |
| `R2_EVIDENCE/12_supplement.out.json` | `e68d903cda26f8bf542e55844cfe820f277ef6c2ae1dccb43157b554fbe119af` |
| `R2_EVIDENCE/14_counts.out.json` | `a971275053fcf5b8e042f50c397237b732dd640393028da33a65054619863712` |
| `R2_EVIDENCE/15_function_hashes.out.json` | `dd24b843fe89e20ab6c21eade8049ee25496f11a03dd26f9a3fa209b81316424` |
| `R2_EVIDENCE/16_storage_policies.out.json` | `7f0f9ebd6cbe51ecab282c6ca4c3e0d5553a49e1928a31f267222fa28580dd61` |
| `R2_EVIDENCE/17_function_probe.out.json` | ver manifest en el grafo |
| `R2_EVIDENCE/18_private_surface.out.json` | ver manifest en el grafo |
| `R2_CURRENT_SECURITY_GRAPH.json` | `049563f86c0690839922ff44f76251042cc1741d8effe91613a2c482b0440d4d` |

El manifiesto completo, con 17 archivos, está en `R2_CURRENT_SECURITY_GRAPH.json → capture.evidence_sha256`.

---

## 3. Estado de datos (agregados)

```json
{
  "auth_users": 4,
  "public_users": 0,
  "profiles": 4,
  "profiles_missing_from_public_users": 4,
  "notifications": 0,
  "conversations": 0,
  "conversation_members": 0,
  "conversation_members_departed": 0,
  "private_requests": 0,
  "private_messages": 0,
  "private_message_receipts": 0,
  "room_presence": 0,
  "blocks": 0,
  "user_preferences": 0,
  "messages": 0
}
```

La ausencia de filas no demuestra ausencia de riesgo: las policies, grants y cuerpos existen y son la evidencia primaria. Tampoco se usa el cero para declarar un gate cerrado.

---

## 4. R2_1 — Notificaciones: crítica confirmada

**Hecho.** `notifications` tiene 8 policies. La única INSERT es `Anyone can create notifications`, `PERMISSIVE`, `roles={public}`, `WITH CHECK (true)`. `anon` y `authenticated` tienen `INSERT` efectivo y ACL `arwdDxtm` (incluye `TRUNCATE`, `REFERENCES`, `TRIGGER`, `MAINTAIN`). `service_role` conserva INSERT.

**Cadena de explotación (por construcción, no ejecutada).** Como `public.users` (0 filas) permite INSERT a `public` con CHECK true, un cliente anon puede crear la fila legacy del destinatario y luego insertar la notificación. El FK exige existencia, no autorización.

**Productores legítimos.** Solo tres funciones `SECURITY DEFINER` escriben `notifications`: `send_private_request` (`a8e6d110…`), `respond_private_request` (`d03bfe3a…`), `send_private_message` (`afb8ad6e…`). No hay triggers sobre `notifications`. `public.create_system_notification` **no existe**, aunque `systemNotificationsService.js` la invoca.

**Modelo objetivo:** `client_insert:false`, `trusted_server_insert:true`, `recipient_read_own:true`, `recipient_mark_own_read:true`.

**Cambio mínimo:** `DROP POLICY "Anyone can create notifications"` y `REVOKE INSERT` de `anon` y `authenticated`. Nada más. El cliente no inserta notificaciones; lee y marca por `user_id`.

**Borrador independiente:** `R2_1_NOTIFICATION_LOCKDOWN_APPLY_DRAFT.sql` y su rollback, con latch incondicional `DRAFT_ONLY`, guard de ACL/policy/productores y postcondiciones. No es el packet canónico de la otra sesión; es una corroboración mínima.

---

## 5. R2_2 — Membresía: confirmada, con residuo de creador

- Helper de un UUID: `md5 = 1254cabcb5a718a598b7a5e843d90572`, sin `left_at`.
- Helper B01 de dos UUID: `md5 = ca446fb529e6221b8ab4aff3abecf1a7`, con `left_at`; **DO_NOT_CHANGE**.
- Consumidores del overload de un UUID (4): `conversations_member_read`, `conversation_members_member_read`, `private_messages_member_read`, `private_messages_own_update` (CHECK).
- Consumidores del overload B01: `conversation_members_member_select`, `conversations_member_select`, `conversation_members_self_insert`, `private_messages_member_insert`, `private_messages_member_select`, `private_messages_sender_update`, `private_message_receipts_member_select`.
- No hay escritor de salida: `authenticated` solo tiene SELECT en `conversation_members`; no hay RPC de leave; 0 filas con `left_at`. El defecto es **latente**.

**El arreglo del helper no basta.** `conversations_member_read` conserva `OR created_by = auth.uid()`; el creador sigue leyendo metadatos después de salir. `conversation_members_member_read` conserva `OR user_id = auth.uid()` (solo su propia fila). Se requiere un packet R2_2-B para esas expresiones antes de habilitar leave.

---

## 6. R2_3 — Identidad: FK sobre un espejo muerto

- `notifications.user_id REFERENCES public.users(id) ON DELETE CASCADE`.
- `public.users`: 0 filas, sin FK a `auth.users`, con INSERT/SELECT públicos.
- `auth.users`=4, `profiles`=4, `profiles_missing_from_public_users`=4.
- Ninguna función o trigger escribe `public.users`.
- Los tres productores usan IDs canónicos de participantes.
- `public.create_system_notification` ausente.
- Segundo consumidor del espejo: `messages.user_id REFERENCES public.users(id) ON DELETE SET NULL` (0 filas). Impide un DROP de `public.users` hasta migrarlo.

**Consecuencia:** con 0 filas en el espejo, todo INSERT de notificación falla el FK y aborta el RPC. Esto es funcional además de integridad.

**Destino:** `notifications.user_id REFERENCES public.profiles(id) ON DELETE CASCADE` (profiles ya referencia `auth.users`). No crear ni repoblar un espejo. Rollback solo en estado cero notificaciones; después es forward-only.

**Deriva de esquema:** los productores escriben `type`, `message`, `is_read`. `read`, `body`, `notification_type` no los escribe nadie; `read` tiene índice propio. El cliente lee `is_read`/`message` e ignora las columnas muertas. `notification_preferences` no existe.

Ver `R2_3_IDENTITY_RECONCILIATION_PLAN.md`.

---

## 7. R2_4 — DML directo y consentimiento

| Tabla | `authenticated` | Policy |
|---|---|---|
| `private_messages` | ALL | INSERT: sender + membresía; UPDATE/DELETE: propio |
| `private_requests` | ALL | INSERT: from_user; UPDATE: cualquier participante, cualquier columna |
| `conversations` | SELECT | policies de INSERT/UPDATE no alcanzables |
| `conversation_members` | SELECT | policies de INSERT/UPDATE no alcanzables |
| `receipts` | SELECT | solo el RPC escribe |

Defectos confirmados:

- `private_messages` INSERT no liga `author_id` ni valida media; UPDATE/DELETE no pasa por bloqueo ni estado.
- `private_requests` INSERT permite `status='accepted'` y `conversation_id` arbitrario; UPDATE permite reescribir autoría/estado.
- `get_or_create_direct_conversation` no exige solicitud aceptada, no lee `allow_private_requests` ni `profile_visible`, y fuerza `left_at=null` en conflicto.
- `respond_private_request` escribe `rejected` (fuera del CHECK, que admite `declined`); además crea la conversación antes de marcar `accepted`.
- `send_private_message` usa `ON CONFLICT` sin el predicado del índice parcial → 42P10 (estático).
- `send_private_request` normaliza a 500, el CHECK admite 300 (borde R4, no se corrige aquí).

**Orden correcto:** reparar A (declined, ON CONFLICT) → introducir B (consentimiento/preferencias) → revocar C (DML directo). Revocar antes de A/B deja el chat sin escritor. B depende de un cambio de flujo de cliente (R3) si la UI abre privados sin solicitud.

Ver `R2_4_DIRECT_DML_CONSENT_PLAN.md`.

---

## 8. R2_5 — Perfil, presencia y bloqueo

- `profiles_public_read` = `is_active = true`, roles `{anon,authenticated}`; ignora `profile_visible` y expone `last_seen_at` y todas las columnas.
- `profiles` 4/4 activos y visibles; 0 ocultos hoy.
- `protect_profile_system_fields` protege `role`, `verified`, `is_premium`; **no** `verified_state` ni `is_guest`.
- `room_presence_select_public` = `auth.uid() IS NOT NULL`, OR con la policy estricta → la anula.
- `room_presence_public_read` no puede leer `user_preferences` de otro usuario por RLS (`user_preferences_own_all`), y `COALESCE(..., true)` convierte la ausencia en visible: **quien oculta su estado sigue apareciendo**.
- `room_presence` publica 13 columnas, incluido `in_private_with`; no hay validación de partner.
- `blocks`: dos policies correctas, pero solo tres RPC las consumen; ninguna policy de perfil/presencia las usa.
- Storage: solo `user-media` (privado), sin políticas propias; no hay `chat-private`; `opin_media_visible_read` apunta a `card-media`, inexistente.
- El revelado de fotos es estado React (`revealedImageIds`) y el cliente anuncia envío pausado.

Ver `R2_5_PROFILE_PRESENCE_BLOCK_PLAN.md`.

---

## 9. Deuda sistémica

- Los privilegios por defecto de `postgres` en `public` conceden `arwdDxtm` a `anon`, `authenticated` y `service_role` para **toda tabla nueva**. Cada tabla nace fail-open; la seguridad depende de un revoke manual. La migración `202608270035` pretendía revocar `notifications` y el estado vivo conserva ALL: hay deriva entre repositorio y catálogo.
- `anon` conserva `TRUNCATE` en tablas con RLS; RLS no cubre TRUNCATE. PostgREST no expone TRUNCATE, pero el privilegio existe.
- Políticas duplicadas/muertas: 3 SELECT y 2 UPDATE para el mismo predicado en `notifications`; 2 INSERT idénticas en `conversations`; 2 índices únicos parciales idénticos en `private_requests`; policies de DML de `conversation_members` inalcanzables.

---

## 10. Diferencias y límites de esta verificación

1. **Canal distinto.** La otra sesión usó el endpoint HTTP read-only con `supabase_read_only_user` y capturó 23 funciones públicas / 64 policies. Esta captura usó `psql` con `postgres` en transacción read-only y un catálogo acotado a 10 tablas y 7 funciones nombradas, más barridos de superficie. Los hechos coinciden; los universos capturados no son idénticos.
2. **Sin filas de negocio.** No se leyó ni un email, mensaje o perfil. Todo es catálogo + agregados.
3. **Sin ejecución de RPC.** Las conclusiones sobre FK, `rejected`, 42P10 y consentimiento son estáticas, derivadas del cuerpo y las constraints. Se marcan como tales.
4. **Sin EXPLAIN.** El clasificador denegó la sonda `EXPLAIN INSERT`; no se insistió.
5. **Sin prueba de Realtime.** La publicación y las policies se capturaron; no se abrió un canal.
6. **Sin Storage de bytes.** Solo metadatos de buckets/policies.
7. **No hay una segunda captura post-19:54.** La otra sesión afirma que su hash volvió a coincidir a las 20:02; no se verificó ese recibo. Esta captura es un corte independiente a las 20:01.

---

## 11. Entregables

### Propios de esta verificación

| Archivo | Estado |
|---|---|
| `R2_CURRENT_SECURITY_GRAPH.json` | grafo estructural (297 aristas, 10 tablas, 7 funciones, actores, policies, grants, FKs, realtime, storage, overlay de riesgo) |
| `R2_FINDINGS_MATRIX_FRESH_PSQL.json` | 22 hallazgos independientes, con evidencia y packet |
| `R2_1_NOTIFICATION_LOCKDOWN_APPLY_DRAFT.sql` | `EXECUTE:false`, latch incondicional, guards y postcondiciones |
| `R2_1_NOTIFICATION_LOCKDOWN_ROLLBACK_DRAFT.sql` | idem; reabre la exposición por diseño |
| `R2_2_MEMBERSHIP_PRIVACY_APPLY_DRAFT.sql` | idem; solo `left_at`, B01 intacto |
| `R2_2_MEMBERSHIP_PRIVACY_ROLLBACK_DRAFT.sql` | idem; exige md5 post-apply |
| `R2_3_IDENTITY_RECONCILIATION_PLAN.md` | plan, sin DDL ejecutado |
| `R2_4_DIRECT_DML_CONSENT_PLAN.md` | plan por fases A/B/C |
| `R2_5_PROFILE_PRESENCE_BLOCK_PLAN.md` | plan por helpers y policies |
| `R2_QA_MATRIX.md` | 52 casos de diseño, `NOT_EXECUTED` |
| `CHACTIVO_V2_R2_PRIVACY_INTEGRITY_AUDIT_FRESH_PSQL_SUPPLEMENT.md` | este documento |

### Canónicos de la otra sesión (no modificados)

`CHACTIVO_V2_R2_PRIVACY_INTEGRITY_AUDIT.md`, `R2_FINDINGS_MATRIX.json`, `R2_NOTIFICATION_LOCKDOWN_PROPOSAL.sql`, `R2_NOTIFICATION_LOCKDOWN_ROLLBACK.sql`, `R2_MEMBERSHIP_PRIVACY_PROPOSAL.sql`, `R2_MEMBERSHIP_PRIVACY_ROLLBACK.sql`, `R2_IDENTITY_RECONCILIATION_PLAN.md`, `R2_PRIVATE_DML_AND_CONSENT_MATRIX.md`, `R2_PROFILE_PRESENCE_BLOCK_MATRIX.md`.

> Los cuatro `*_DRAFT.sql` propios existen para revisión independiente. **No deben concatenarse ni aplicarse junto con los `*_PROPOSAL.sql` canónicos**: cada packet tiene su propia baseline y su propio guard. Daniel debe elegir un packet por fix antes de autorizar.

---

## 12. Solicitud de autorización — R2_1

Se solicita autorización **explícita y separada** para R2_1, y solo para R2_1:

1. **Qué se cambiaría:** eliminar la policy `Anyone can create notifications` (`INSERT`, `{public}`, `WITH CHECK (true)`) y revocar `INSERT` en `public.notifications` de `anon` y `authenticated`.
2. **Por qué:** cualquier cliente puede fabricar notificaciones para cualquier destinatario; el FK no autoriza y el espejo `public.users` es falsificable.
3. **Qué NO se tocaría:** `service_role`, los tres productores `SECURITY DEFINER`, SELECT/UPDATE propios, columnas, FK, índices, Realtime, triggers, B01.
4. **Pruebas previas:** re-captura read-only del preestado y comparación exacta de ACL/policy/productores; ensayo del packet en QA `tjigzcyoogmvdkivypym`; pruebas N-01..N-10.
5. **Rollback:** `R2_1_NOTIFICATION_LOCKDOWN_ROLLBACK_DRAFT.sql` (reabre la exposición; autorización separada).
6. **Criterio de aborto:** cualquier drift de ACL, policy, productores, triggers o la aparición de `create_system_notification`.

No se solicita autorización para R2_2, R2_3, R2_4, R2_5, R3, R4, R5, R6, R7, push, Storage, Auth, Realtime ni deploy.

**Estados finales:** `R2_PRIVACY_INTEGRITY_REVIEW_COMPLETE`; `READY_FOR_R2_1_EXPLICIT_APPLY_AUTHORIZATION`. Ninguna migración aplicada. Ningún draft ejecutado.
