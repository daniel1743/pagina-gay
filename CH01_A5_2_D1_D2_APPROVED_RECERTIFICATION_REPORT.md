# CH-01 A5.2 — D1/D2 APROBADOS · RECERTIFICACIÓN TÉCNICA

```
id:      CHACTIVO_CH01_A5_2_D1_D2_APPROVED_RECERT_AND_OWNER_GATE_PREP
modo:    AUTHORIZED_LOCAL_FIX_AND_RECERTIFICATION
rama:    integrar-cambios · HEAD 4634076a
remoto:  0 mutaciones · commit 0 · push 0 · deploy 0
```

**Autorización del owner:** D1 `AUTHORIZED` · D2 `AUTHORIZED`.
Sin autorización para commit/push/deploy ni para aplicar Step 2 en remoto.

---

## 1. Integridad pre-run

| Requisito | Resultado |
|---|---|
| Rama `integrar-cambios` | ✅ |
| HEAD `4634076a` | ✅ |
| Manifiesto PRE exacto vigente | ✅ `id` / `uvggszuvxdrdbaaedqyr` / `pre_step2` / `v1` |
| Cobertura delta | ✅ **93/93** |
| Cambios en artefactos CH-01 limitados a D1+D2 | ✅ |
| Ediciones concurrentes en archivos CH-01 | **Ninguna** |
| Archivos `chat2` de CHAT2-INTEGRATION | Presentes (22:03–22:13) — **no tocados** |

> No se ejecutó `reset`, `clean`, `stash`, `checkout`, `revert` ni se sobrescribió trabajo ajeno.
> No se emite `CH01_A52_MOVING_BASELINE_CONFLICT`: la baseline CH-01 no se movió.

---

## 2. D1 — firma canónica sin DEFAULT (aprobado)

### 2.1 Diff exacto

**Antes**
```sql
create or replace function public.is_conversation_member(target_conversation_id uuid, target_user_id uuid default auth.uid())
```
**Después**
```sql
-- NOTA DE COMPATIBILIDAD (A5.2, evidencia del pre-estado exacto):
-- El remoto ya expone `public.is_conversation_member(uuid)` ... Por eso la
-- firma canónica NO lleva DEFAULT y todas las llamadas de esta migración
-- pasan el actor explícitamente.
create or replace function public.is_conversation_member(target_conversation_id uuid, target_user_id uuid)
```

**7 llamadas de policy convertidas a actor explícito** (`auth.uid()`):

| Policy | Llamada final |
|---|---|
| `conversations_member_select` | `is_conversation_member(id, auth.uid())` |
| `conversation_members_member_select` | `is_conversation_member(conversation_id, auth.uid())` |
| `private_messages_member_select` | `is_conversation_member(conversation_id, auth.uid()) and deleted_at is null` |
| `private_messages_member_insert` | `sender_id = auth.uid() and is_conversation_member(conversation_id, auth.uid())` |
| `private_messages_sender_update` (USING) | `sender_id = auth.uid() and is_conversation_member(conversation_id, auth.uid())` |
| `private_messages_sender_update` (WITH CHECK) | idem |
| `private_message_receipts_member_select` | `is_conversation_member(pm.conversation_id, auth.uid())` |

La sobrecarga **legacy de 1 argumento no se modifica** ni se elimina.

### 2.2 Certificación D1 (catálogo real del clon migrado)

| Check | Evidencia |
|---|---|
| Función canónica existe | `to_regprocedure('public.is_conversation_member(uuid,uuid)')` → `true` |
| Sin DEFAULT en el actor | `pg_get_function_arguments(...)` = `target_conversation_id uuid, target_user_id uuid` |
| Sobrecarga legacy intacta | `to_regprocedure('public.is_conversation_member(uuid)')` → `true` |
| Llamadas de 1 arg en la migración | **0** (12 llamadas de 2 args) |
| Dependencias del cliente | **0** archivos en `src/**` |
| Stage F ya no falla | migración `exit 0` |

### 2.3 Prueba de regresión de la ambigüedad

Con el artefacto anterior (DEFAULT presente) el rehearsal reproducía, de forma determinista:

```
ERROR:  function public.is_conversation_member(uuid) is not unique
SUGERENCIA:  Could not choose a best candidate function...
```

Con D1 aplicado: **no se reproduce**; 21/21 policies creadas y migración completa en una
transacción.

---

## 3. D2 — ACL preservada (aprobado)

### 3.1 Diff exacto

**Delta** (`scripts/ch01-a52-reconciliation-delta.mjs`)
```diff
-const tableGrant = (tableName) => ({ ... step2Action: 'revoked-if-present' });
+const tableGrant = (tableName, step2Action = 'revoked-if-present') => ({ ... step2Action });

-    tableGrant('messages'),
+    tableGrant('messages', 'preserved'),
     tableGrant('conversations'),
     tableGrant('conversation_members'),
     tableGrant('private_message_receipts'),
```

**Migración**
```diff
-revoke insert, update, delete on table public.private_messages from authenticated;
 revoke insert, update, delete on table public.conversations from authenticated;
 revoke insert, update, delete on table public.conversation_members from authenticated;
 revoke insert, update, delete on table public.private_message_receipts from authenticated;
```

### 3.2 Certificación D2

| Check | Evidencia |
|---|---|
| `messages` INSERT preservado | `has_table_privilege('authenticated','public.messages','INSERT')` → `true` |
| `messages` UPDATE preservado | `has_table_privilege(... 'UPDATE')` → `true` |
| Contrato de columnas del cliente | `deleted_at` y `client_id` presentes |
| `private_messages` ACL no mutada | ACL pre == ACL post (`anon`, `authenticated`, `service_role`) |
| Cambios de ACL capturados y rollback-exactos | `schema_diff` tableGrants: solo `receipts` (forward-fix); 0 inesperados |

---

## 4. Recertificación técnica completa

Comando único: `node scripts/ch01-a52-step2-run.mjs main` (≈50 s, PostgreSQL descartable).

| Gate | Esperado | Observado |
|---|---|---|
| Fidelidad pre-estado (93 objetos) | 0 diferencias | **0** ✅ |
| Migración | exit 0 | **exit 0** ✅ |
| Post-verify (9 base + 9 D1/D2) | 18/18 | **18/18** ✅ |
| Privilegios de perfil | 11/11 | **11/11** ✅ |
| Inyección de fallos | 7/7 | **7/7** ✅ |
| Rollback — generación | exit 0 | **exit 0** ✅ |
| Rollback — ejecución | exit 0 | **exit 0** ✅ |
| `schema_diff` forward-fix | 32 | **32** ✅ |
| `schema_diff` inesperados | 0 | **0** ✅ |
| Regresión contratada | 127/127 | **127/127** ✅ |

Fingerprints del catálogo delta:

```
pre  = 7DD8F387D868FA9B5E76F7F79D7AD54A3BECD553D2515C72789AB96F2B2361FD
post = C97E00C38FBE126582CDE5B6C9A2C5DEDEBE93DFBB6E2B38E5A859A25A660D75
```

`schema_diff` (32): 29 columnas + tabla `private_message_receipts` + su RLS + su ACL.
Todo lo demás (índices, constraints, funciones, policies, realtime, triggers y ACL de
`conversations`/`conversation_members`) vuelve **exactamente** al pre-estado.

### 4.1 Inyección de fallos (7/7)

`early_after_begin` · `mid_ddl_before_stage_b` · `after_backfill_before_d` ·
`after_constraints_before_e` · `after_rpcs_before_f` · `after_policies_before_g` · `before_commit`.
En los 7: fallo cerrado + catálogo idéntico al fingerprint pre (atomicidad).

---

## 5. Hardening residual (no bloqueante)

| Ítem | Estado | Regla |
|---|---|---|
| Cuerpo de `public.is_conversation_member(uuid)` | `NOT_CAPTURED` | Step 2 no lo modifica; el rollback no lo toca. No se amplía alcance. |
| ACL de `private_messages` | `NOT_CAPTURED` | No se revoca; prohibido mutar sin captura previa. |


Futuro: manifiesto v2 con captura de **cuerpo exacto de funciones** y **ACL completas** antes de
cualquier revocación de privilegios.

---

## 6. B3 — Backup / PITR

**Estado: `OWNER_GATE_PENDING` · no observable por canal read-only disponible.**

Evidencia recogida (sin mutar):

| Elemento | Hallazgo |
|---|---|
| `SUPABASE_ACCESS_TOKEN` (Management API) | **ausente** en el entorno |
| Credenciales disponibles | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| Lectura de backups/PITR con service role | **No** (no expone configuración de backups) |
| `VITE_SUPABASE_URL` en `.env` | `https://uvggszuvxdrdbaaedqyr.supabase.co` (objetivo) |
| `VITE_SUPABASE_URL` en `.env.qa.local` | `https://tjigzcyoogmvdkivypym.supabase.co` (otro proyecto) |
| `supabase/.temp/project-ref` | `tjigzcyoogmvdkivypym` ⚠️ **CLI enlazado a otro proyecto** |

> ⚠️ **Hazard pre-apply:** cualquier `supabase db push` apuntaría hoy al proyecto equivocado.
> Debe corregirse/confirmarse el project-ref antes de una aplicación autorizada. No se modifica ahora.

### Checklist exacto para el owner

1. **Dashboard → proyecto `uvggszuvxdrdbaaedqyr` → Database → Backups.**
2. Reportar:
   - ¿PITR habilitado? `sí/no`
   - Punto de recuperación más reciente (UTC, ISO-8601 exacto)
   - Ventana de retención (días/horas) y si cubre toda la ventana de rollback
   - Tipo de backup disponible (PITR / físico diario / lógico)
   - Fuente de evidencia (captura, ID de backup, salida CLI)
3. **Settings → Add-ons/Billing**: confirmar si PITR está contratado.
4. Alternativa CLI (solo con token del owner):
   `supabase backups list --project-ref uvggszuvxdrdbaaedqyr`.

**Evidencia mínima aceptable:** punto de recuperación **estrictamente anterior** al inicio de
Step 2 + retención que cubra toda la ventana de rollback + confirmación de drill de restore o
aceptación explícita del riesgo.

Prohibido en esta fase: habilitar add-ons, cambiar settings, restaurar o crear snapshots.

---

## 7. B4 — Write freeze (solo plan)

**Estado: `OWNER_GATE_PENDING` · ninguna opción activada.**

### Opción A — mantenimiento controlado (recomendada)

| Elemento | Detalle |
|---|---|
| Superficies de escritura | `messages` INSERT/UPDATE · RPCs `send_private_message`, `send_private_request`, `respond_private_request`, `mark_private_message_receipts`, `mark_private_conversation_read` · `profiles` INSERT/UPDATE · `notifications` UPDATE · `message_reactions` INSERT/DELETE · `room_presence`/`private_typing` UPSERT · `opin_*`, `forum_*`, `events`, `tickets`, `reports`, `blocks`, `baul_cards`, `user_preferences`, `room_states` |
| Mecanismo | build/deploy de mantenimiento o página de mantenimiento en el host. No existe flag de escritura en runtime: `VITE_ENABLE_SUPABASE` es build-time y `VITE_CHACTIVO_PUBLIC_CHAT_WRITE_SOURCE` **no se referencia** en `src/**` |
| Lecturas | disponibles (SELECT/realtime intactos; la migración es una transacción) |
| Ventana recomendada | 15 min (migración real ≈ segundos con tablas vacías + verificación) |
| Verificación de writers detenidos | `pg_stat_activity` sin transacciones PostgREST sobre tablas afectadas; logs sin INSERT/UPDATE; hash del build desplegado |
| Restauración | redeploy normal + smoke test de 1 escritura por superficie + tasa de errores 0 |

### Opción B — restricción temporal de privilegios

| Elemento | Detalle |
|---|---|
| Privilegios afectados | `REVOKE INSERT,UPDATE,DELETE` en tablas de escritura + `REVOKE EXECUTE` en RPCs mutantes |
| Riesgo cliente | errores 401/403 visibles; las RPC de lectura (`get_my_*`, `get_analytics_day`) **no** deben revocarse |
| Secuencia de restore | re-`GRANT` exacto desde snapshot ACL + re-`GRANT EXECUTE`; verificar con `has_table_privilege` |
| Cuándo se necesitaría | si no se garantiza el deploy de mantenimiento o un bundle cacheado sigue escribiendo |
| Bloqueo actual | exige **snapshot ACL completo** (hoy no capturado) ⇒ dependencia de manifiesto v2 |

**Recomendación:** Opción A. La Opción B no debe usarse hasta disponer de captura ACL exacta de
todas las tablas/RPC implicadas.


---

## 8. Boundary remoto y de repositorio

| Acción | Conteo |
|---|---|
| Mutaciones remotas (DDL/DML/RPC/RLS/policy/trigger/realtime) | **0** |
| Step 2 aplicado en remoto | **0** |
| Commits | **0** |
| Push | **0** |
| Deploy | **0** |
| Archivos de CHAT2-INTEGRATION modificados | **0** |

Lecturas realizadas: manifiesto local, catálogo del clon descartable, `.env*` (solo nombres de
variables y URLs), `supabase/.temp/project-ref`, código fuente. Ninguna escritura.

---

## 9. Veredicto

```
CH01_A52_D1_D2_APPROVED_AND_RECERTIFIED
STEP2_TECHNICAL_PREFLIGHT_PASS_OWNER_GATES_PENDING
```

D1 y D2 están consolidados y recertificados; **todos** los gates técnicos pasan
(18/18 · 11/11 · 7/7 · 32/0 · 127/127). Step 2 **no** está autorizado todavía: faltan **B3**
(backup/PITR verificable) y **B4** (write-freeze decidido y ejecutable).

**No se emite** `READY_FOR_EXPLICIT_STEP_2_APPLY_AUTHORIZATION`: B3 no es observable con los
canales read-only disponibles y B4 sigue en plan-only. Tras completar el checklist B3 y decidir
B4, se podrá emitir ese veredicto y solicitar la autorización explícita del owner.

### Ruta de desbloqueo

1. Owner completa el checklist B3 (valores exactos + evidencia) y elige B4 (A recomendada).
2. Re-ejecutar la recertificación (≈50 s): debe repetir `0 / 18-18 / 11-11 / 7-7 / 32-0 / 127-127`.
3. Emitir `READY_FOR_EXPLICIT_STEP_2_APPLY_AUTHORIZATION`.
4. **Nueva autorización explícita del owner** → aplicar Step 2 (nunca implícita).

---

## 10. Artefactos de esta fase

| Archivo | Contenido |
|---|---|
| `CH01_A5_2_D1_D2_APPROVED_RECERTIFICATION_REPORT.md` | Este informe |
| `CH01_A52_STEP2_PREFLIGHT_RESULTS.json` | Resultados + `certification.d1/d2` + fingerprints |
| `CH01_A52_POST_STEP2_MANIFEST.json` | Captura `post_step2` del clon migrado |
| `CH01_A52_ROLLBACK_PREVIEW.sql` | Rollback exacto (drops diferidos tras policies) |
| `CH01_A52_STEP2_DELTA_CLASSIFICATION.md` | 93/93 · 71/6/16/0 |

**Nota:** los artefactos permanecen **sin versionar** (untracked) y sin commit, conforme a la
prohibición expresa.



