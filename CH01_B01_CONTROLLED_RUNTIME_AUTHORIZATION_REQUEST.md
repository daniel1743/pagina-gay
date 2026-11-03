# CH-01 · B01 — SOLICITUD DE AUTORIZACIÓN PARA RUNTIME REMOTO CONTROLADO

```
id:      CHACTIVO-CH01-B01-CONTROLLED-RUNTIME-AUTHORIZATION-REQUEST
version: 1.0
fecha:   2026-10-20
project_ref: uvggszuvxdrdbaaedqyr
verdict_origen: CH01_B01_PARTIAL
estado: PENDIENTE_DE_AUTORIZACION_DEL_OWNER
```

> **Esta solicitud no ejecuta nada.** B01 se detuvo **antes de la primera escritura**. En las
> secciones 1–22 del informe se certificó todo lo demostrable sin mutar el remoto.
>
> **Actualización tras el cierre de la auditoría:** el defecto P0 de RLS **ya está confirmado** en
> una réplica local PostgreSQL 17.11 con el DDL exacto del remoto (`stack depth limit exceeded` en
> `conversation_members`, `conversations`, `private_messages` y en el propio RPC). La ventana de
> runtime ya **no** se usa para descubrir el fallo, sino para (a) confirmar paridad de despliegue en
> el remoto y (b) certificar los gates que no dependen de RLS, después de aplicar el hotfix DDL.


---

## 1. Por qué se necesita escritura

| Gate B01 | Qué falta | Por qué no se puede probar read-only |
|---|---|---|
| `RLS_PRIVATE_CONVERSATIONS` | miembro lee / no-miembro y anon denegados | no existe ninguna conversación en el remoto (0 filas) ni credenciales de 2 usuarios |
| `RLS_PRIVATE_MESSAGES` | lectura/escritura por actor | idem |
| `CANONICAL_MEMBERSHIP_RPC` | `true` para miembro, `false` para no-miembro | requiere un par (conversación, usuario) real |
| `RECEIPTS_AUTHORIZATION` | `sent→delivered→read` y denegación a no-miembro | requiere mensajes de otro autor |
| `REALTIME_PRIVATE_SCOPE` | B suscrito a la conversación de A no recibe eventos | requiere 2 sesiones WS simultáneas |
| `IDENTITY_UNSPOOFABLE` | no suplantar `sender_id`/`user_id` | requiere 2 JWT |
| `STORAGE_AUTHORIZATION` | ownership/path/signed URL | **además** requiere crear 4 buckets (hoy inexistentes) |

El remoto tiene **1 usuario**, **0 conversaciones**, **0 mensajes** y **1 bucket** (`user-media`).

---

## 2. Identidad exacta del target

| Campo | Valor |
|---|---|
| `project_ref` | **`uvggszuvxdrdbaaedqyr`** |
| URL | `https://uvggszuvxdrdbaaedqyr.supabase.co` |
| Base de datos | `postgres` / esquema `public` |
| Entorno | **producción** (no hay staging) |
| Verificación previa | OpenAPI 200 (30 tablas) · post-verify 45/45 · diff 0 |

---

## 3. Actores requeridos

| Actor | Rol | Cómo se obtiene | Permiso requerido |
|---|---|---|---|
| **A** | `authenticated` · **miembro** de la conversación | usuario de prueba dedicado (email + password) **o** credenciales de un usuario QA existente | crear usuario **o** entregar credenciales |
| **B** | `authenticated` · **no-miembro** (segundo usuario) | segundo usuario de prueba dedicado | crear usuario |
| **anon** | `anon` (clave pública) | ya disponible | ninguno |

Formato de entrega preferido (sin secretos en git):

```powershell
$env:B01_ACTOR_A_EMAIL    = '...'
$env:B01_ACTOR_A_PASSWORD = '...'
$env:B01_ACTOR_B_EMAIL    = '...'
$env:B01_ACTOR_B_PASSWORD = '...'
```

Alternativa aceptada: `B01_CREATE_TEST_USERS=true` + emails dedicados; el runner los crea vía
`auth.admin` y los borra al final.

> Si A y B no pueden crearse, la alternativa es **una sola cuenta** con dos sesiones no sirve para
> cross-user: se necesitan **dos identidades distintas**.

---

## 4. Datos exactos a crear (máximo)

### 4.1 Filas (SQL/PostgREST, 12 escrituras máximas)

| # | Tabla | Filas | Contenido exacto |
|---|---|---|---|
| W1 | `conversations` | **1** | `id` = UUID fijo `b0100000-0000-4000-8000-000000000001`, `kind='direct'`, `direct_key` = `least(A,B)||':'||greatest(A,B)`, `created_by = A` |
| W2 | `conversation_members` | **2** | `(W1, A, left_at NULL)`, `(W1, B, left_at NULL)` |
| W3 | `private_messages` | **3** | M1 de A (`client_id='b01-m1'`), M2 de B (`client_id='b01-m2'`), M3 de B (`client_id='b01-m3'`); `content='B01_PROBE'` |
| W4 | `private_message_receipts` | **3** | A marca M2 y M3 (`delivered_at`), y M2 (`read_at`) — **sólo vía RPC** |

`id`s fijos y predecibles para que la limpieza sea determinista.

### 4.2 Objetos de Storage (sólo si se autoriza la remediación G8)

| Bucket | Objeto | Contenido | Tamaño |
|---|---|---|---|
| `chat-private` | `b0100000-0000-4000-8000-000000000001/<A>/b01-probe.webp` | PNG 1×1 (base64 fijo) | 68 B |
| `avatars` | `<A>/b01-probe/b01-probe.webp` | idem | 68 B |
| `chat-private` (negativo) | `b0100000-0000-4000-8000-000000000001/<B>/b01-denied.webp` | intento **esperado denegado** | — |

> Crear buckets y policies **no es parte de esta autorización**; requiere autorización de DDL
> separada (ver §8). Sin buckets, G8 se ejecuta como `BLOCKED`.

---

## 5. Conteo máximo de mutaciones

| Categoría | Máximo |
|---|---|
| Usuarios Auth creados | **2** |
| Filas insertadas | **9** (1 conversación + 2 membresías + 3 mensajes + 3 receipts) |
| Filas actualizadas | **≤ 3** (receipts vía RPC) |
| Objetos Storage subidos | **2** (sólo si se autoriza §8) |
| Buckets creados | **0** en esta ventana (DDL aparte) |
| **Total escrituras de producto** | **≤ 12** (+2 objetos) |

---

## 6. Escenarios exactos a ejecutar (en orden, fail-fast)

| # | Actor | Acción | Resultado esperado | Gate |
|---|---|---|---|---|
| S1 | A | `POST /rpc/get_or_create_direct_conversation {target_user_id: B}` | `conversation_id = W1`, `created=true` | CONVERSATIONS |
| S2 | A | `SELECT * FROM conversation_members WHERE conversation_id=W1` | **hoy**: `stack depth limit exceeded` (confirmado local) · **tras hotfix**: 2 filas | **G3 / RLS** |
| S3 | A | `SELECT * FROM conversations WHERE id=W1` | 1 fila | RLS |
| S4 | A | `POST /rpc/send_private_message(W1,'b01-m1','B01_PROBE')` | `inserted=true` + `client_id` | MESSAGES |
| S5 | A | repetir S4 con el mismo `client_id` | `inserted=false`, **mismo** `message_id` | IDEMPOTENCIA |
| S6 | B | `POST /rpc/send_private_message(W1,'b01-m2',…)` | OK (B es miembro) | MESSAGES |
| S7 | B | `SELECT * FROM private_messages WHERE conversation_id=W1` | ≥ 2 filas | RLS |
| S8 | B | **intento** de `INSERT` directo en `private_messages` con `sender_id = A` | **denegado** (`42501`) y **0** filas nuevas | IDENTITY |
| S9 | B | **intento** de `INSERT` directo en `conversation_members` | **denegado** (`42501`, sin grant) | RLS |
| S10 | A | **intento** de `INSERT` directo en `conversations` | **denegado** (`42501`, sin grant) | Stage F |
| S11 | A | **intento** de `INSERT` directo en `private_message_receipts` | **denegado** (`42501`, sin grant) | RECEIPTS |
| S12 | A | `POST /rpc/mark_private_message_receipts(W1,[M2,M3],false)` | 2 receipts con `delivered_at` | RECEIPTS |
| S13 | A | `POST /rpc/mark_private_message_receipts(W1,[M2],true)` | `read_at` no nulo | RECEIPTS |
| S14 | B | `SELECT * FROM private_message_receipts WHERE user_id = A` | 0 filas | RECEIPTS/RLS |
| S15 | **C = no-miembro** | `SELECT * FROM private_messages WHERE conversation_id=W1` | **0 filas** | RLS NEGATIVO |
| S16 | **C** | `POST /rpc/send_private_message(W1,…)` | **`USER_NOT_CHAT_PARTICIPANT`** | RLS NEGATIVO |
| S17 | **C** | `POST /rpc/mark_private_message_receipts(W1,[M2],true)` | **`USER_NOT_CHAT_PARTICIPANT`** | RECEIPTS NEGATIVO |
| S18 | **C** | `POST /rpc/is_conversation_member(W1,A)` y `(W1,C)` | `true` / `false` | **RPC CANÓNICO** |
| S19 | **anon** | `SELECT private_messages / conversations / receipts` | 0 filas, sin error de datos | ANON |
| S20 | **anon** | `POST /rpc/send_private_message`, `mark_private_*` | **`NOT_AUTHENTICATED`** | ANON |
| S21 | A | WS `conversation_id=eq.W1`; B envía M3 | A recibe **1** evento | REALTIME |
| S22 | C | WS a `conversation_id=eq.W1`; B envía otro mensaje | C recibe **0** eventos en 10 s | REALTIME NEGATIVO |
| S23 | A | `UPDATE profiles SET role='admin' WHERE id=A` | rechazado por trigger (o sin efecto) | IDENTITY |
| S24 | A/B/C | upload/sign en `chat-private` (si hay buckets) | A OK, C denegado, URL firmada temporal | STORAGE |

**S2 es el escenario decisivo:** el remoto debe reproducir el fallo confirmado localmente
(`stack depth limit exceeded`). Si el remoto **no** falla, hay divergencia de despliegue ⇒ **STOP**
y re-auditoría de paridad antes de cualquier otra prueba.

---

## 7. Plan de limpieza exacto

```sql
delete from public.private_message_receipts
 where private_message_id in (select id from public.private_messages
                               where conversation_id = 'b0100000-0000-4000-8000-000000000001');
delete from public.private_messages
 where conversation_id = 'b0100000-0000-4000-8000-000000000001';
delete from public.conversation_members
 where conversation_id = 'b0100000-0000-4000-8000-000000000001';
delete from public.conversations
 where id = 'b0100000-0000-4000-8000-000000000001';
```

| Recurso | Limpieza |
|---|---|
| Storage (si se autoriza) | `remove(['<W1>/<A>/b01-probe.webp'])`, `remove(['<A>/b01-probe/b01-probe.webp'])` |
| Usuarios de prueba | `DELETE /auth/v1/admin/users/{id}` (A, B) |
| Realtime | `removeChannel` de todos los canales abiertos |

**Verificación post-limpieza (obligatoria):** `0` filas para el `id` del probe, `0` objetos en los
paths usados y `compare-manifest` contra el manifiesto certificado ⇒ **0 diff**.
Si no queda `0`, se emite `CH01_B01_CLEANUP_INCOMPLETE` y no se cierra la ventana.


---

## 8. DDL fuera de esta autorización (recordatorio)

Crear los buckets `avatars`, `card-media`, `chat-public`, `chat-private` y aplicar las policies de
`202608270004_rls_storage_realtime.sql` **es una mutación de esquema** y requiere autorización
distinta (hash del SQL + ventana propia). Hasta entonces `STORAGE_AUTHORIZATION` queda `FAIL`.

Convertir `is_conversation_member(uuid,uuid)` a `SECURITY DEFINER` también es DDL: **no** se hará en
esta ventana; se solicita por separado en **§13 (prioridad 1)**.

---

## 9. Ventana propuesta

| Campo | Valor |
|---|---|
| Inicio | a confirmar por el owner (T+0) |
| Duración máxima | **20 minutos** |
| Máximo de escrituras | **12 filas** (+2 objetos si se autoriza Storage) |
| Datos de producto afectados | **0** (ids sintéticos `b0100000-…`, contenido `B01_PROBE`) |
| Tráfico real | no se bloquea el proyecto; no se activa freeze; no se toca Step 2 |
| Rollback | limpieza §7; **no** se revierte ningún objeto de Step 2 |

---

## 10. Condiciones de STOP (obligatorias)

1. `S2` **no** reproduce el fallo local (`stack depth limit exceeded`) ⇒ **STOP**: divergencia de
   despliegue, re-auditar paridad antes de continuar.
2. Cualquier operación devuelve un error **distinto** al esperado (no `42501`, no
   `USER_NOT_CHAT_PARTICIPANT`, no `NOT_AUTHENTICATED`, no el fallo de recursión en S2).
3. Aparece **cualquier fila nueva** fuera de los ids `b0100000-…`.
4. `post-verify` deja de devolver `VERIFIED_READ_ONLY` o `compare-manifest` deja de ser `0`.
5. Aparece un actor no autorizado en la sesión.
6. Se supera el máximo de 12 escrituras.
7. Falla la limpieza (§7).

---

## 11. Autorización requerida (copiar y responder)

```
AUTORIZO CH-01 B01 — CONTROLLED REMOTE RUNTIME WINDOW
project_ref=uvggszuvxdrdbaaedqyr
actors=A(member),B(member-sender),C(non-member),anon
max_rows=12
probe_conversation_id=b0100000-0000-4000-8000-000000000001
storage_buckets=NO
create_test_users=YES|NO
cleanup=YES
ddl=none
rollback=not_required
```

Si `create_test_users=NO`, entregar credenciales de **dos** usuarios existentes por variables de
entorno (`B01_ACTOR_A_*`, `B01_ACTOR_B_*`), nunca en el repositorio.

---

## 12. Qué se emitirá al terminar

| Resultado de la ventana | Veredicto |
|---|---|
| Todos los gates PASS (requiere hotfix RLS + buckets + selector de identidad) | `CH01_B01_PASS` · `SUPABASE_STEP2_REMOTE_CONTRACTS_CERTIFIED` · `READY_FOR_CH01_B02_OPIN_SUPABASE_CUTOVER` |
| RLS correcto tras hotfix pero Storage sigue sin buckets | `CH01_B01_FAIL_STORAGE` (B01 no cierra) |
| S2 no reproduce el fallo local | `CH01_B01_BLOCKED_REMOTE_STATE_DIVERGENCE` (STOP) |
| Limpieza incompleta | `CH01_B01_CLEANUP_INCOMPLETE` |

---

## 13. Autorización separada — HOTFIX DDL de RLS (prioridad 1)

> **No forma parte de la ventana de runtime.** Es DDL y necesita su propia autorización.

```sql
-- HOTFIX PROPUESTO — NO EJECUTADO
create or replace function public.is_conversation_member(target_conversation_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = coalesce(target_user_id, auth.uid())
      and cm.left_at is null
  )
  and (
    target_user_id is null
    or target_user_id = auth.uid()
    or exists (
      select 1 from public.conversation_members self_m
      where self_m.conversation_id = target_conversation_id
        and self_m.user_id = auth.uid()
        and self_m.left_at is null
    )
  );
$$;
revoke all on function public.is_conversation_member(uuid, uuid) from public, anon;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated, service_role;
```

| Campo | Valor |
|---|---|
| Objetos afectados | **1 función** (las policies no cambian) |
| Rollback | restaurar la definición actual del manifiesto certificado (`SECURITY INVOKER`) |
| Pre-requisito | hash SHA-256 del SQL aprobado por el owner |
| Post-verificación | probe local 4/4 PASS + `compare-manifest` con delta esperado (`functions`) + `post-verify` |
| Riesgo | **bajo** (SECURITY DEFINER sobre una función `STABLE` de sólo lectura con `search_path` fijo) |
| Efecto lateral | `is_conversation_member` deja de estar sujeta a RLS por dentro; la comparación sigue siendo contra `auth.uid()` y la guarda final impide consultar membresía de terceros si el llamante no pertenece a la conversación |

Autorización:

```
AUTORIZO CH-01 B01 — RLS RECURSION HOTFIX (SECURITY DEFINER)
project_ref=uvggszuvxdrdbaaedqyr
sql_sha256=<hash aprobado>
window=<=10min
rollback=definicion_previa_desde_manifiesto
```


