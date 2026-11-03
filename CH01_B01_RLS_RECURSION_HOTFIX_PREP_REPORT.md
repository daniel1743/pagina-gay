# CH-01 · B01 — RLS RECURSION HOTFIX · PREPARACIÓN Y CERTIFICACIÓN LOCAL

```
id:      CHACTIVO-CH01-B01-RLS-RECURSION-HOTFIX-PREP
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   B01-RLS-HOTFIX-PREP (PREPARE_CERTIFY_ONLY)
fecha:   2026-10-20
target:  uvggszuvxdrdbaaedqyr
mode:    preparación + certificación local · CERO mutaciones remotas
```

## VEREDICTO

```
CH01_B01_RLS_HOTFIX_PREP_PASS
READY_FOR_OWNER_RLS_HOTFIX_AUTHORIZATION
```

```
hotfix   SHA-256: 75E4F669936D020185976909721D60B1629BB547A66ECD18322083CB88696E65
rollback SHA-256: A8C76FD0644C9BC01FF5D88348A13E74BB49C41D55C87DE38B5B90D75EFA4FD7
```

Artefactos **congelados**: cualquier cambio de bytes invalida estos hashes y exige nueva autorización.

---

## 1. Boundary respetado

| Acción | Conteo |
|---|---|
| Mutaciones remotas (DDL, grants, policies, buckets, datos) | **0** |
| `CREATE OR REPLACE FUNCTION` remoto | **0** |
| Usuarios / conversaciones / mensajes creados en remoto | **0 / 0 / 0** |
| Migraciones / `db push` | **0 / 0** |
| Deploy / commit / push | **0 / 0 / 0** |
| Reapply Step 2 / rollback A5.2 | **0 / 0** |
| Artefactos A5.2 modificados | **0** |
| Clústeres locales | descartables, destruidos al terminar |

Sólo se ejecutó: inspección remota read-only, PostgreSQL 17 local desechable, generación y hash de artefactos.

---

## 2. Objeto afectado (1)

```
public.is_conversation_member(target_conversation_id uuid, target_user_id uuid)
```

### 2.1 Definición actual exacta (post-Step 2 certificada · SECURITY INVOKER)

```sql
create or replace function public.is_conversation_member(
  target_conversation_id uuid,
  target_user_id uuid
)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = coalesce(target_user_id, auth.uid())
      and cm.left_at is null
  );
$$;
```

Fuente: `CH01_A52_POST_STEP2_MANIFEST.json` (`securityMode = invoker`, `search_path = public`,
owner `postgres`, `bodySha256 = 04115580A13C829BF36CCC0E538C76E5617367011DB4ADC8E2F5F534984C44B6`).

### 2.2 Definición propuesta exacta (artefacto congelado)

```sql
create or replace function public.is_conversation_member(
  target_conversation_id uuid,
  target_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = coalesce(target_user_id, auth.uid())
      and cm.left_at is null
  )
  and (
    target_user_id is null
    or target_user_id = auth.uid()
    or exists (
      select 1
      from public.conversation_members self_m
      where self_m.conversation_id = target_conversation_id
        and self_m.user_id = auth.uid()
        and self_m.left_at is null
    )
  );
$$;

revoke all on function public.is_conversation_member(uuid, uuid) from public, anon;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated, service_role;
```

`bodySha256 = CFF13AB3741A8282F35A18527141F672A4A417E83DBD95339AFC365BE538F6FE`
(normalizado: whitespace colapsado, LF).

**Semántica requerida cumplida:** `true` sólo si la membresía existe **y** (`target_user_id is null`
∨ `target_user_id = auth.uid()` ∨ el llamante es miembro activo de la misma conversación).

---

## 3. Grants exactos

| Momento | EXECUTE |
|---|---|
| **Antes** (certificado) | `PUBLIC`, `anon`, `authenticated`, `postgres` (owner), `service_role` |
| **Después del hotfix** | `authenticated`, `postgres` (owner), `service_role` |
| **Después del rollback** | `PUBLIC`, `anon`, `authenticated`, `postgres` (owner), `service_role` |

`anon` y `PUBLIC` quedan sin EXECUTE tras el hotfix (probado en runtime local: `permission denied
for function is_conversation_member`). `service_role` conserva EXECUTE y el owner no cambia.

---

## 4. Certificación local (PostgreSQL 17.11, clúster descartable)

**Motor:** `PostgreSQL 17.11` · `initdb --locale=C` · `lc_messages=C` (errores en inglés) ·
`listen_addresses=127.0.0.1` · puerto efímero · destruido al finalizar.

**Réplica fiel del contrato remoto:** `auth.uid()` de Supabase (claim `sub`), roles
`anon`/`authenticated`/`service_role`, tablas `conversations`, `conversation_members`,
`private_messages`, `private_message_receipts` con RLS, las **5 policies exactas**
(`conversations_member_select`, `conversation_members_member_select`,
`private_messages_member_select`, `private_messages_member_insert`,
`private_message_receipts_member_select`), grants de tabla del remoto y actores:
A (miembro/owner), B (miembro), C (no-miembro), `anon`.

### 4.1 Control previo al hotfix — recursión reproducida

| Probe | Actor | Operación | Resultado |
|---|---|---|---|
| PRE-1 | A | `SELECT count(*) FROM conversation_members WHERE conversation_id = W1` | **`ERROR: stack depth limit exceeded`** |
| PRE-2 | A | `SELECT count(*) FROM private_messages WHERE conversation_id = W1` | **`ERROR: stack depth limit exceeded`** |
| CONTROL | `postgres` | mismas consultas (bypass RLS) | 2 filas / 2 filas |

`preHotfixRecursionReproduced = true` · mensaje exacto capturado.

### 4.2 Probes obligatorios después del hotfix — **4/4 PASS**

| Probe | Actor | Operación | Esperado | Obtenido |
|---|---|---|---|---|
| P1 | A (miembro) | `SELECT conversation_members` de W1 | filas autorizadas, sin recursión | **2 filas**, sin error |
| P1b | A (miembro) | `SELECT private_messages` de W1 | filas autorizadas | **2 filas**, sin error |
| P2 | A | `is_conversation_member(W1, A)` | `true` | **`t`** |
| P3 | C (no-miembro) | `is_conversation_member(W1, C)` | `false` | **`f`** |
| P4 | C | `SELECT private_messages` de W1 | 0 filas, denegación limpia | **0 filas**, sin error |

`recursionErrorsAfterHotfix = 0` en los 8 probes ejecutados (P1, P1b, P2, P3, P4, anti-oráculo,
peer, conversaciones de C).

### 4.3 Probes de seguridad adicionales

| Probe | Actor | Operación | Esperado | Obtenido |
|---|---|---|---|---|
| Anti-oráculo | C | `is_conversation_member(W1, A)` | `false` (no descubre membresía de A) | **`f`** |
| Peer legítimo | A | `is_conversation_member(W1, B)` | `true` (A es miembro) | **`t`** |
| Anon execute | `anon` | `is_conversation_member(W1, A)` | denegado | **`ERROR: permission denied for function`** |
| PUBLIC grantee | — | ACL de la función | sin `PUBLIC` | **sin `PUBLIC`** |
| service_role | `service_role` | `has_function_privilege(...,'EXECUTE')` | `true` | **`true`** |
| RLS externa (anon) | `anon` | `SELECT conversations` | 0 filas | **0** |
| RLS externa (C) | C | `SELECT conversations` | 0 filas | **0** |
| Receipts ajenos | C | `SELECT receipts WHERE user_id = A` | 0 filas | **0** |
| INSERT permitido | A | `INSERT private_messages (sender_id = A)` | permitido | **éxito** |
| INSERT denegado | C | `INSERT private_messages (sender_id = C)` | denegado | **`new row violates row-level security policy`** |

`anti_oracle = PASS` · `anon_execute_revoked = PASS` · RLS externa intacta.

### 4.4 Compatibilidad de policies

| Comprobación | Resultado |
|---|---|
| Policies antes / después del hotfix | **idénticas** (JSON de `pg_policies` comparado) |
| Número de policies | **5/5** sin cambios |
| Reescritura de policies necesaria | **ninguna** (`policy_changes = 0`) |
| RLS de la tabla externa | sigue activa para la consulta del usuario |
| Anon más permisivo | **no** (sin policies para anon; además sin EXECUTE del helper) |
| Suplantación de `auth.uid()` | **no** (GUC de sesión; el helper compara contra el claim) |


---

## 5. Certificación del rollback

| Comprobación | Resultado |
|---|---|
| Ejecuta limpiamente (`ON_ERROR_STOP=1`) | **PASS** |
| Restaura `SECURITY INVOKER` | **PASS** (`prosecdef = false`) |
| Restaura `search_path` original | **PASS** (`{search_path=public}`) |
| Restaura el cuerpo certificado | **PASS** (`body_md5` idéntico; `bodySha256` normalizado = `04115580…C44B6`) |
| Restaura los grants exactos | **PASS** (`PUBLIC, anon, authenticated, postgres, service_role`) |
| Restaura el comportamiento previo | **PASS** (la recursión reaparece tras el rollback) |
| Ningún otro objeto cambia | **PASS** (fingerprint completo `functions + policies + table_acl + rls` == baseline) |
| Delta tras rollback | **0** |

`ROLLBACK = EXACT` · `ROLLBACK SHA-256 = A8C76FD0644C9BC01FF5D88348A13E74BB49C41D55C87DE38B5B90D75EFA4FD7`

> El rollback re-concede EXECUTE a `PUBLIC` y `anon` **a propósito**: es la restauración exacta del
> estado certificado previo, no una recomendación de seguridad.

---

## 6. Preflight remoto (read-only)

| Comprobación | Resultado |
|---|---|
| `project_ref` | `uvggszuvxdrdbaaedqyr` ✔ |
| PostgREST OpenAPI (service) | **200** · 30 tablas · 9 RPC |
| `scripts/ch01-a52-post-verify.mjs` | **exit 0** · `VERIFIED_READ_ONLY` · **45/45** · `failed: []` |
| Post-state vs manifiesto certificado | **0 diff** (10 secciones) |
| Función canónica presente | **sí** (`is_conversation_member`) |
| Hotfix ya aplicado | **no** — `anon` invoca la función y recibe `200 false`; con el hotfix recibiría `401/42501` |
| EXECUTE de anon/PUBLIC presente (pre-hotfix) | **sí** (consistente con el estado certificado y con el rollback) |
| `service_role` EXECUTE | **sí** (`200`) |
| Sobrecarga legacy `(p_conversation_id)` | **presente** (`200`) — fuera de alcance, no se toca |
| Objetos Step 2 | presentes (`private_message_receipts`, `private_messages`, `conversation_members`) |
| Marker A5.2 | ausente (cierre 17:11Z; sin evidencia de recreación) |
| Drift de función | **no detectado** (0 diff en `functions`) |
| Datos de chat | 0 conversaciones · 0 mensajes (sin cambios) |

```
CH01_B01_RLS_HOTFIX_PREP_REMOTE_PREFLIGHT = PASS
```

---

## 7. Delta de manifiesto esperado

Archivo: `CH01_B01_RLS_HOTFIX_EXPECTED_DELTA.json`

| Sección | Cambios esperados |
|---|---|
| `functions` | **1** (`public.is_conversation_member(uuid, uuid)`: `prosecdef`, `proconfig`, `prosrc`, `proacl`) |
| `tables`, `columns`, `constraints`, `indexes` | 0 |
| `policies` | **0** |
| `rls` | 0 |
| `realtime` | 0 |
| `tableGrants` | **0** |
| `triggers` | 0 |
| **Total** | **1 objeto · 0 diferencias inesperadas** |

Verificación post-aplicación: captura `post_hotfix` + `compare-manifest` ⇒ exactamente 1 diff en
`functions` y 0 en el resto. Cualquier otro diff ⇒ STOP.

---

## 8. Plan de ventana futura (NO ejecutada)

| Campo | Valor |
|---|---|
| `execute_now` | **false** |
| Duración máxima | **10 minutos** |
| Identidad de ejecución | `postgres` / rol privilegiado autorizado |
| Mutaciones esperadas | 1 definición de función · 2 cambios de grant · 0 tablas · 0 policies · 0 filas · 0 objetos |
| Secuencia | verificar target → verificar SHA-256 hotfix + rollback → pre-state read-only → aplicar en **una transacción** → verificar definición/modo/grants → `post-verify` → capturar post-state → comparar delta esperado → STOP ante delta inesperado |
| Rollback si | falla la transacción · definición ≠ artefacto · cambio inesperado · regresión de post-verify · divergencia local/remota |
| Autorización requerida | hashes exactos de §VEREDICTO |


---

## 9. Gates de aceptación

| Gate | Requerido | Estado |
|---|---|---|
| `EXACT_SQL_ARTIFACT` | PASS | **PASS** (`CH01_B01_RLS_RECURSION_HOTFIX.sql`, 1.113 B, UTF-8/LF, sin BOM) |
| `HOTFIX_SHA256` | PRESENT | **PRESENT** `75E4F669…96E65` |
| `EXACT_ROLLBACK` | PASS | **PASS** (fingerprint completo restaurado) |
| `ROLLBACK_SHA256` | PRESENT | **PRESENT** `A8C76FD0…A4FD7` |
| `PRE_HOTFIX_RECURSION_REPRODUCED` | true | **PASS** (`stack depth limit exceeded`) |
| `POST_HOTFIX_LOCAL_PROBES` | 4/4 PASS | **PASS** (4/4 + P1b) |
| `ANTI_ORACLE` | PASS | **PASS** (C no descubre membresía de A) |
| `ANON_EXECUTE_REVOKED` | PASS | **PASS** (`permission denied`) |
| `EXISTING_POLICIES_COMPATIBLE` | PASS | **PASS** (5/5 sin cambios) |
| `POLICY_CHANGES` | 0 | **0** |
| `UNEXPECTED_MANIFEST_DELTA` | 0 | **0** (1 función esperada) |
| `REMOTE_MUTATIONS` | 0 | **0** |
| `A52_MODIFICATIONS` | 0 | **0** |

**26/26 comprobaciones booleanas PASS** + métrica `recursionErrorsAfterHotfix = 0`
(`%TEMP%\b01_hotfix_local_certification.json`) y **preflight remoto PASS**.

---

## 10. Riesgos y observaciones declaradas

| # | Observación | Impacto |
|---|---|---|
| 1 | `SECURITY DEFINER` hace que el helper no esté sujeto a RLS por dentro; la guarda anti-oráculo es lo que impide consultar pares arbitrarios | mitigado y probado (anti-oráculo PASS) |
| 2 | El cuerpo del helper ahora es ligeramente más costoso (una segunda comprobación `exists`) | despreciable (`STABLE`, índice `conversation_members_user_idx`) |
| 3 | `anon` pierde EXECUTE; si algún consumidor anónimo legítimo usara el helper, dejaría de funcionar | verificado: el cliente sólo lo usa autenticado; el RPC de creación y las policies son `authenticated` |
| 4 | El rollback devuelve `PUBLIC`/`anon` a EXECUTE (estado previo exacto) | intencional para reversibilidad; el anon grant es deuda de mínimo privilegio separada |
| 5 | La sobrecarga legacy `(p_conversation_id)` sigue existiendo y **no** se toca | fuera de alcance; su semántica sigue sin auditar (B01 G2) |
| 6 | Este hotfix **no** arregla Storage, AUTH, `private_typing`, contact-share ni el contrato de `profiles` | permanecen FAIL/OPEN (§11) |
| 7 | La paridad remota del defecto no se midió con JWT real | el runtime controlado (posterior) la confirma; el fallo ya está probado localmente con el DDL exacto |

---

## 11. Estado B01 que permanece abierto (no se mezcla)

| Área | Estado | Acción ahora |
|---|---|---|
| `STORAGE_AUTHORIZATION` | **FAIL** — faltan `avatars`, `card-media`, `chat-public`, `chat-private` | ninguna |
| `AUTH_CANONICAL` | **FAIL** — `VITE_AUTH_PROVIDER` ausente ⇒ Firebase | ninguna |
| Contratos ausentes | **OPEN** — `private_typing`, 5 RPC de contact-share | ninguna |
| Mínimo privilegio | **OPEN** — DML de `anon` en tablas privadas, SELECT de `anon` en `users`/`user_migration_map` | ninguna |
| `profiles` | **OPEN** — `age`/`email` del cliente vs `age_range` del remoto | ninguna |
| Runtime controlado A/B/C/anon | **NO EJECUTADO** | después del hotfix autorizado y aplicado |
| B03 (solicitud aceptada) | **ABIERTO** | independiente |

---

## 12. Artefactos

| Archivo | Bytes | SHA-256 |
|---|---|---|
| `CH01_B01_RLS_RECURSION_HOTFIX.sql` | 1.113 | `75E4F669936D020185976909721D60B1629BB547A66ECD18322083CB88696E65` |
| `CH01_B01_RLS_RECURSION_HOTFIX_ROLLBACK.sql` | 901 | `A8C76FD0644C9BC01FF5D88348A13E74BB49C41D55C87DE38B5B90D75EFA4FD7` |
| `CH01_B01_RLS_HOTFIX_EXPECTED_DELTA.json` | — | evidencia de delta |
| `CH01_B01_RLS_RECURSION_HOTFIX_PREP_REPORT.md` | — | este informe |

Normalización aplicada antes del hash: **UTF-8 · LF · sin BOM · sin timestamps · sin sustituciones
de entorno · newline final**.

---

## 13. Autorización requerida para aplicar (futuro, no ejecutada)

```
AUTORIZO CH-01 B01 — RLS RECURSION HOTFIX (SECURITY DEFINER)
project_ref=uvggszuvxdrdbaaedqyr
hotfix_sha256=75E4F669936D020185976909721D60B1629BB547A66ECD18322083CB88696E65
rollback_sha256=A8C76FD0644C9BC01FF5D88348A13E74BB49C41D55C87DE38B5B90D75EFA4FD7
window=<=10min
expected_delta=1_function_only
remote_rows=0
storage_objects=0
```


---

## Anexo A — Evidencia local cruda (resumen verificable)

```json
{
  "verdict": "LOCAL_CERTIFICATION_PASS",
  "engine": "17.11",
  "checks": {
    "P1_A_members": true,
    "P1b_A_messages": true,
    "P2_A_self": true,
    "P3_C_self": true,
    "P4_C_messages": true,
    "antiOracle": true,
    "memberPeer": true,
    "anonExecuteDenied": true,
    "anonOuterRlsZero": true,
    "C_nonMemberZero": true,
    "C_receiptsZero": true,
    "A_insertAllowed": true,
    "C_insertDenied": true,
    "policySetUnchanged": true,
    "anonPrivilegeRevoked": true,
    "authPrivilegeGranted": true,
    "servicePrivilegeGranted": true,
    "noPublicGrantee": true,
    "secdefEnabled": true,
    "searchPathCorrect": true,
    "postHotfix4of4": true,
    "recursionErrorsAfterHotfix": 0,
    "rollbackRestoresFingerprint": true,
    "rollbackRestoresFunction": true,
    "rollbackRestoresGrants": true,
    "rollbackRestoresRecursion": true,
    "rollbackNoOtherObjectChanged": true
  },
  "preHotfixRecursion": { "A": true, "message": "ERROR:  stack depth limit exceeded" },
  "grantsBefore": ["PUBLIC", "anon", "authenticated", "postgres", "service_role"],
  "grantsAfterHotfix": ["authenticated", "postgres", "service_role"],
  "grantsAfterRollback": ["PUBLIC", "anon", "authenticated", "postgres", "service_role"],
  "policies": 5
}
```

El JSON completo se generó en `%TEMP%\b01_hotfix_local_certification.json` durante la fase; los
valores anteriores son su resumen íntegro de `checks`, grants y conteo de policies.

