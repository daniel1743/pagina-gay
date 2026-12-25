# CH-01 · B01 — RLS HOTFIX · ESTADO DE EJECUCIÓN (AUTORIZACIÓN RECIBIDA)

```
id:      CHACTIVO-CH01-B01-RLS-HOTFIX-EXECUTION
version: 1.0
fecha:   2026-10-20
target:  uvggszuvxdrdbaaedqyr
```

## VEREDICTO

```
CH01_B01_RLS_HOTFIX_APPLY_BLOCKED_NO_DDL_CHANNEL
AUTHORIZATION_RECORDED_AND_VALID
PACKET_READY_FOR_OWNER_EXECUTION
```

**No se ejecutó ninguna mutación remota.** La autorización es válida y los hashes coinciden, pero este
entorno **no dispone de un canal privilegiado de SQL** para aplicar DDL en
`uvggszuvxdrdbaaedqyr`. La ventana se detuvo **antes del primer statement**, como exige la regla de B01.

---

## 1. Autorización registrada

| Campo | Valor recibido | Estado |
|---|---|---|
| `project_ref` | `uvggszuvxdrdbaaedqyr` | ✔ coincide |
| `hotfix_sha256` | `75E4F669…96E65` | ✔ **MATCH_AUTHORIZED** |
| `rollback_sha256` | `A8C76FD0…A4FD7` | ✔ **MATCH_AUTHORIZED** |
| `window` | ≤ 10 min | registrado |
| `single_transaction` | `true` | implementado (STEP 1) |
| `expected_delta` | 1 función | registrado |
| `remote_rows` / `storage_objects` / `policy_changes` / `table_changes` | 0 | registrado |
| `post_verify` / `compare_expected_delta` | required | implementado |
| `rollback_on_unexpected_delta` / `rollback_on_post_verify_failure` | true | implementado |
| Acciones NO autorizadas (RLS extra, buckets, AUTH, usuarios, runtime, migraciones, `db push`, deploy, commit, push) | — | **ninguna ejecutada** |

---

## 2. Pre-check de ventana (read-only, ejecutado)

| Comprobación | Resultado |
|---|---|
| `project_ref` | `uvggszuvxdrdbaaedqyr` ✔ |
| Hash del hotfix | **MATCH_AUTHORIZED** |
| Hash del rollback | **MATCH_AUTHORIZED** |
| `scripts/ch01-a52-post-verify.mjs` | **exit 0** · `VERIFIED_READ_ONLY` · **45/45** · `failed: []` |
| Post-state vs manifiesto certificado | **0 diff** (10 secciones) |
| Hotfix ya aplicado | **no** (`anon` ⇒ `200 false`; con hotfix sería `401/42501`) |
| Datos de chat | 0 conversaciones · 0 mensajes |
| Mutaciones remotas de esta fase | **0** |

---

## 3. Bloqueo: no hay canal DDL autorizado disponible

| Canal | Estado | Por qué no sirve |
|---|---|---|
| PostgREST (`/rest/v1`) | disponible | sólo DML/RPC de tablas; **no ejecuta DDL**; `service_role` tampoco |
| Management API (`/v1/projects/{ref}/database/query`) | **sin credencial** | requiere **PAT** (`sbp_…`); no está en `.env`, `.env.local` ni variables de entorno |
| `psql` directo | **sin credencial** | `db.<ref>.supabase.co` sólo publica AAAA y **no hay contraseña** de base para este proyecto (la de `.env.qa.local` es de `tjigzcyoogmvdkivypym`) |
| Supabase CLI 2.62.10 | autenticado (token en Windows Credential Manager) | no expone SQL arbitrario; `db push` es **migraciones** y está **explícitamente no autorizado**; extraer el PAT del Credential Manager exigiría una autorización de seguridad aparte |
| SQL Editor (navegador) | **disponible para el owner** | es el canal con el que se capturaron los manifiestos A5.2 |

**Decisión:** no se intentó ningún workaround (no se probaron contraseñas, no se extrajeron
credenciales, no se usó `db push`, no se creó ninguna migración). La ventana queda **preparada y sin
consumir**.

---

## 4. Packet listo y validado localmente

`CH01_B01_RLS_HOTFIX_EXECUTION_PACKET.sql` contiene:

| Bloque | Contenido |
|---|---|
| STEP 0 | captura `pre_state` (función + ACL + 5 policies + grants de tabla) |
| STEP 1 | `BEGIN` → guarda de pre-estado → hotfix exacto → `revoke`/`grant` → post-verificación con `RAISE EXCEPTION` → `COMMIT` |
| STEP 2 | captura `post_state` (mismo shape que STEP 0) |
| STEP 3 | rollback (comentado), equivalente byte a byte al artefacto congelado |

**Validación local del packet completo (PostgreSQL 17.11, baseline idéntico al remoto):**

```
packetExit   = 0
before       = false|search_path=public
after        = true|search_path=public, pg_temp | anon=false | auth=true | service_role=true
rollbackExit = 0
restored     = false|search_path=public | anon=true
verdict      = PACKET_VALIDATED_PASS
```

Las guardas abortan la transacción completa si el pre-estado no es el certificado o si la
post-verificación no coincide ⇒ **no puede quedar un estado intermedio**.

---

## 5. Cómo desbloquear (tres opciones, en orden de preferencia)

### Opción A — el owner ejecuta el packet en el SQL Editor (recomendada, ~2 minutos)

1. Abrir el SQL Editor de `uvggszuvxdrdbaaedqyr`.
2. Ejecutar **STEP 0** y copiar el JSON `pre_state`.
3. Ejecutar **STEP 1** completo. Si no hay excepciones, el cambio quedó commiteado.
4. Ejecutar **STEP 2** y copiar el JSON `post_state`.
5. Devolver ambos JSON.

Con eso certifico: delta exacto (1 función / 0 en el resto), `post-verify` y ausencia de cambios en
policies, grants de tabla, datos y Storage. Si el delta no es el esperado, aplico el rollback.

### Opción B — PAT temporal

Entregar un `SUPABASE_ACCESS_TOKEN` (`sbp_…`) con permiso sobre el proyecto. Ejecuto STEP 0/1/2 por
Management API dentro de la ventana de 10 minutos, con la misma secuencia y los mismos STOP.

### Opción C — conexión Postgres

Entregar host/puerto/usuario/contraseña (pooler IPv4 preferido). Misma secuencia y mismo control.

---

## 6. Protocolo de ventana que se aplicará (sin cambios)

1. Verificar `project_ref` y ambos SHA-256 (ya verificado).
2. Captura pre-estado read-only.
3. Aplicar el hotfix **en una transacción** con guardas.
4. Verificar definición / `SECURITY DEFINER` / `search_path` / grants.
5. `post-verify` (script A5.2).
6. Captura post-estado y comparación contra `CH01_B01_RLS_HOTFIX_EXPECTED_DELTA.json`.
7. **Rollback** si: delta inesperado, fallo de post-verify o divergencia semántica.

STOP adicionales: cualquier cambio en `policies`, `rls`, `tableGrants`, `triggers`, `tables`,
`columns`, `indexes`, `constraints`, `realtime`; cualquier fila nueva; cualquier error distinto al
esperado.

---

## 7. Estado del sistema

| Elemento | Estado |
|---|---|
| Remoto `uvggszuvxdrdbaaedqyr` | **sin cambios** (0 mutaciones) |
| Step 2 / A5.2 | intactos (post-verify 45/45, diff 0) |
| Artefactos congelados | intactos (hashes autorizados) |
| `CH01_B01_RLS_RECURSION_HOTFIX.sql` | listo, `75E4F669…96E65` |
| `CH01_B01_RLS_RECURSION_HOTFIX_ROLLBACK.sql` | listo, `A8C76FD0…A4FD7` |
| `CH01_B01_RLS_HOTFIX_EXECUTION_PACKET.sql` | validado (`PACKET_VALIDATED_PASS`) |
| Deploy / commit / push | **0 / 0 / 0** |

**La autorización sigue vigente** para cuando exista canal; no se consumió ni se modificó.

