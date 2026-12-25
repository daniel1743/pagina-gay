# CH-01 A5.2 — B4 FINAL HARDENING (G1 · G2 · G3)

```
modo:            PREPARE_ONLY · sin mutaciones remotas
step2_applied:   false
freeze_activo:   false
pre_state_diff:  0 (re-verificado 2026-10-20T14:08Z)
deploy/commit:   0 / 0
```

**Veredicto:** `READY_FOR_CONTIGUOUS_WINDOW_A_AUTHORIZATION`
*(condicionado a aceptar el modo full-freeze descrito en §3: durante la ventana las lecturas API también quedan bloqueadas)*.

---

## 1. B4-G1 — Hueco de escritura por signup: CERRADO

### 1.1 Camino exacto responsable

```
auth.users INSERT
  → trigger on_auth_user_created_profile (AFTER INSERT FOR EACH ROW, enabled=O)
  → public.handle_new_user_profile()   [SECURITY DEFINER, search_path=public]
  → INSERT INTO public.profiles (...) ON CONFLICT (id) DO NOTHING
```

`supabase_auth_admin` **no** tiene `INSERT/UPDATE` sobre `public.profiles`
(`has_table_privilege` = false): la única razón por la que el trigger escribe es el SECDEF.

### 1.2 Mecanismo temporal elegido (mínimo y reversible)

Un **guard BEFORE INSERT** en `public.profiles`, creado dentro del freeze y eliminado en el restore:

```sql
create or replace function public.a52_freeze_block_profile_insert()
returns trigger language plpgsql as $a52$
begin raise exception 'A52_FREEZE_SIGNUP_BLOCKED'; end $a52$;

create trigger a52_freeze_block_profile_insert
before insert on public.profiles
for each row execute function public.a52_freeze_block_profile_insert();
```

- Actúa **antes** de la escritura y con independencia del rol/SECDEF (los triggers no se saltan por ACL).
- No deshabilita el trigger de Auth ni altera `auth.users`: no hay cambio permanente de comportamiento.
- No se toca la función de Auth, por lo que no hace falta capturar/restaurar su cuerpo.

### 1.3 Por qué no corrompe la consistencia

- Al lanzar excepción, **aborta la transacción completa del signup**: GoTrue no crea `auth.users`.
  Resultado probado: `auth.users = 0` y `profiles = 0` (**sin huérfanos**).
- `ON CONFLICT (id) DO NOTHING` no aplica: en un signup nuevo no hay conflicto.
- Perfiles existentes no se tocan (el guard es sólo INSERT; los UPDATE de API ya están bloqueados por ACL).
- Tras el restore el trigger desaparece y el signup vuelve a crear perfil con normalidad.

### 1.4 Evidencia local (PostgreSQL descartable, 10/10 PASS)

| Check | Resultado |
|---|---|
| Freeze activo | `writes_denied`, `profile_writes_denied`, `profile_guard`, `schema_usage_denied`, `rpc_denied` = true |
| Signup durante freeze | `ERROR: A52_FREEZE_SIGNUP_BLOCKED` |
| Huérfanos | `0/0` (auth.users/profiles) |
| Escritura API | `permission denied` |
| Lectura API | `permission denied for schema public` (full-freeze) |
| RPC SECDEF nueva | `permission denied for schema public` |
| Restore | `aclIdentical=true`, trigger/función ausentes, `schema_usage=true`, `writesRestored=true` |
| Signup tras restore | OK (`1/1`) |
| Lectura + RPC tras restore | OK |

**Fallo/recuperación:** si el restore falla, el guard sigue activo y los signups fallan de forma
ruidosa (nunca se crean huérfanos). El estado se detecta por marker y se repara con `--restore`.

---

## 2. B4-G2 — Restore garantizado

Runner: `scripts/ch01-a52-prod-window.mjs`.

| Garantía | Implementación |
|---|---|
| Restore siempre | `finally` lógico tras try/catch + manejadores `SIGINT`/`SIGTERM` |
| Freeze huérfano | marker `a52_freeze_active.marker`; al arrancar, si existe → **restaura y aborta** |
| Deadline duro | `--max-freeze-min` (default **8 min**), comprobado antes/después de cada fase |
| Snapshot fresco | `--snapshot` al inicio de la ventana (ACL de tablas + funciones + schema) |
| Éxito condicionado | sólo si `aclIdentical=true` **y** `guardGone` **y** `writesRestored` |
| Freeze activo tras éxito | imposible: marker eliminado y verificado; si queda → `STOP` |
| Fallo del restore | `a52_STOP_*.json` + comandos exactos + marker conservado + exit 9 |
| Fallo del apply | restore en finally y `WINDOW_FAILED_*` con comando de rollback |

### Evidencia local (12/12 PASS)

| Escenario | Resultado |
|---|---|
| Migración que falla | `WINDOW_FAILED_BEFORE_APPLY`, `freezeRestored=true`, ACL idéntica, marker eliminado, signup OK |
| Migración trivial OK | `WINDOW_OK`, restore verificado, marker eliminado |
| Marker stale al arrancar | restore automático, exit 0, marker eliminado |

**Orden de la ventana:** snapshot → freeze → verify → apply → post-verify → **restore** → smoke.
Si el proceso muere, el marker fuerza el restore en la siguiente ejecución.


---

## 3. B4-G3 — Inventario de caminos mutantes

### 3.1 Hallazgo que obligó a cambiar el diseño

`pg_default_acl` en `public` (roles `postgres` y `supabase_admin`):

```
TABLES    → anon/authenticated/service_role = arwdDxtm
FUNCTIONS → anon/authenticated/service_role = X (EXECUTE)
```

Consecuencia: la tabla `private_message_receipts` y las **8 funciones nuevas** de Step 2 **nacen
abiertas** a los roles API; además la migración concede `EXECUTE` explícito a `authenticated`.
Un freeze que sólo revoque las tablas existentes **deja escrituras SECDEF disponibles tras el
commit** (p. ej. `send_private_message`). Ese diseño **falla G3** y fue descartado.

### 3.2 Catálogo final

| Categoría | Contenido |
|---|---|
| **ALLOWED_READ_PATHS (API)** | **ninguno** durante full-freeze (USAGE de `public` revocado a PUBLIC/anon/authenticated/service_role). Antes del freeze: SELECT en 29 tablas + `is_conversation_member(uuid)` |
| **BLOCKED_WRITE_PATHS** | (1) DML directo: 29 tablas × 3 roles × {I,U,D,TRUNCATE} = **348** privilegios; (2) SECDEF `record_opin_view`, `record_opin_profile_click` (EXECUTE de PUBLIC+3 roles); (3) `auth.users INSERT → on_auth_user_created_profile → profiles` (guard temporal); (4) objetos nuevos de Step 2 (tabla receipts + 8 funciones) por USAGE de esquema; (5) `PUBLIC EXECUTE` de las funciones mutantes |
| **OWNER_ONLY_PATHS** | sesión `postgres` (migración/DDL/DML/verificación) · `supabase_auth_admin` (auth; sin grants en profiles) · `dashboard_user` (auth) · defaults de `postgres`/`supabase_admin` |
| **EXCEPCIONES** | **ninguna** no-owner durante full-freeze. Verificado: `set role authenticated; select public.send_private_message()` → `permission denied for schema public` |

Prueba de que el cierre es total: el rol `authenticated` no puede ni **resolver** objetos de
`public` sin `USAGE`; aplica a tablas, funciones viejas y funciones creadas durante la ventana.

> **Trade-off explícito:** el full-freeze bloquea también las **lecturas API** durante la ventana
> (< 3 min estimados). El modo “read-preserving” no cumple G3 y no debe usarse.

---

## 4. Gates de aceptación

| Gate | Estado |
|---|---|
| `ZERO_NON_OWNER_PUBLIC_WRITES_DURING_FREEZE_DESIGN_PROVEN` | **PASS** (full-freeze; prueba local de denegación en tabla, SECDEF nueva y auth→profiles) |
| `SIGNUP_PROFILE_WRITE_HOLE_CLOSED` | **PASS** (guard + `0/0` huérfanos + signup OK tras restore) |
| `ACL_RESTORE_FAILSAFE_PROVEN` | **PASS** (finally + marker + deadline + 12/12 escenarios) |
| `PRE_STATE_STILL_ZERO_DIFF` | **PASS** (0/10 secciones, 2026-10-20T14:08Z) |
| `READY_FOR_CONTIGUOUS_WINDOW_A_AUTHORIZATION` | **PASS** — condicionado a aceptar full-freeze |

---

## 5. Artefactos

| Archivo | Rol |
|---|---|
| `scripts/ch01-a52-prod-freeze.mjs` | snapshot / freeze / verify / restore (tablas + funciones + schema + guard de signup) |
| `a52_freeze.sql` | 8 sentencias (DML, USAGE, 2 RPCs, guard) |
| `a52_restore.sql` | 123 `GRANT` exactos + drops del guard |
| `a52_freeze_snapshot.json` | 29 tablas · 912 grants · 8 funciones · 40 grants · ACL de schema |
| `scripts/ch01-a52-prod-window.mjs` | orquestador con finally/marker/deadline/STOP |
| `scripts/ch01-a52-prod-apply.mjs` | apply con gate de freeze obligatorio |
| `CH01_A52_B4_FREEZE_LOCAL_TEST.json` | 10/10 |
| `CH01_A52_WINDOW_LOCAL_TEST.json` | 12/12 |

Hashes de la ventana: migración `6A9B…48B6` · rollback `123C…B02B` (sin cambios).

---

## 6. Boundary

| Acción | Conteo |
|---|---|
| Mutaciones remotas | **0** |
| Freeze activado en producción | **0** |
| Apply / rollback | **0 / 0** |
| Deploy / commit / push | **0 / 0 / 0** |

---

## 7. Veredicto

```
READY_FOR_CONTIGUOUS_WINDOW_A_AUTHORIZATION
```

La ventana contigua queda autorizable **solo** con el modo full-freeze (lecturas API no
disponibles durante < 3 min). Si el owner exige lecturas disponibles, el gate G3 vuelve a
**FAIL** y el veredicto debe ser `B4_FINAL_HARDENING_BLOCKED` hasta disponer de mantenimiento
de aplicación desplegado.

No se ha activado nada. Step 2 sigue sin aplicarse.

