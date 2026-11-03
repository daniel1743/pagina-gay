# V2 · Notificaciones · Normalización P0 del sustrato

**Gate:** `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_R1`
**Modo:** `DESIGN_ONLY / SQL_PREP_ONLY`
**Fecha:** 2026-10-27 · **Destino:** QA `lbabocnkvdxjuddbaarn`
**Ejecución:** **ninguna.** No se ejecutó SQL, no se tocó QA, no se tocó Production, no se desplegó nada.

**Entregables:**
`V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_R1.md` ·
`V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` ·
`V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R1.sql`

**Estado de los artefactos (actualizado 2026-10-27):** R1 = `SUPERSEDED` · R2 = `SUPERSEDED` ·
R3/R4 = `DIAGNOSTIC_ONLY` · R5 = `SUPERSEDED` · **R6 = `READ_ONLY_VERIFIER` (vigente)**.
Registro completo en §17 y §18. Promotion state: `PRODUCTION_PROMOTION_PENDING`.

---

## 0. Veredicto

El sustrato se puede normalizar **sin crear una segunda tabla y sin dual-write**, porque los
nombres del contrato V2 y los nombres legacy designan **los mismos hechos**. La regla que
resuelve el paquete entero:

> Los nombres legacy siguen siendo el almacenamiento. Los nombres del contrato son
> **columnas generadas** (`GENERATED ALWAYS AS … STORED`): no escribibles, imposibles de
> divergir, retirables sin pérdida. Sólo son columnas reales las que aportan un hecho nuevo
> (`read_at`, `category`, `intent`) o la clave de idempotencia (`dedupe_key`).

Eso convierte «evolucionar» en algo **aditivo y reversible**, y elimina la causa del problema
que se midió el 2026-10-22: tres pares duplicados (`read`/`is_read`, `message`/`body`,
`type`/`notification_type`) que **podían divergir porque ambos lados eran escribibles**.

---

## 1. Estado real verificado (ejecución del owner, 2026-10-27)

| Hecho | Valor |
|---|---|
| `public.notifications` | existe · 0 filas · RLS ENABLED · realtime incluido |
| FK `user_id` | → `public.profiles(id)` ON DELETE CASCADE **resuelta** (era `public.users`) |
| Pares duplicados | `message`/`body`, `is_read`/`read`, `type`/`notification_type` |
| Columnas vivas | `id, user_id, actor_id, type, title, message, created_at, is_read, resource_type, resource_id` |
| Ausentes | `content`, `category`, `intent`, `event`, `read_at`, `entity_type`, `entity_id` |
| Grants reales | `authenticated`: SELECT ✓ · DELETE ✓ · INSERT ✗ · UPDATE ✗ |
| Policies | SELECT y UPDATE duplicadas + DELETE own |
| Productores | `send_private_request`, `respond_private_request`, `send_private_message` |

### 1.1 Cinco divergencias repo ↔ QA que cambian el diseño

1. **`create table if not exists` no creó nada.** `202608270002:186-197` define una tabla V2
   con `content`/`read_at`/`entity_type`; como la tabla V1 ya existía, la sentencia fue un
   no-op silencioso. El esquema del repo **no describe** el esquema desplegado.
2. **`202608270011` y `202608270034` no son aplicables.** La primera inserta en `content`
   (no existe); la segunda crea un trigger que escribe `read_at`/`entity_type`/`entity_id`
   (no existen). Si estuviera aplicado, **cualquier cambio de estado de `private_requests`
   fallaría en runtime**. El paquete lo retira.
3. **`private_requests` tiene dos ortografías.** El repo declara `requester_id`/`recipient_id`;
   la captura viva del 2026-10-22 describe `from_user_id`/`to_user_id`. **No se asume ninguna**:
   el script detecta el par en runtime y aborta si no reconoce ninguno.
4. **Los tres productores están rotos por `42702`** (referencia ambigua en
   `send_private_message` y `respond_private_request`), independientemente de las
   notificaciones. Ver §14.
5. **`profile_private_settings.push_notifications` no existe en el repo**, aunque
   `capabilities.json` lo cita como sustrato de `notificationPreferences`. Se trata como
   `UNVERIFIED`: el verificador lo reporta como `INFO`.

---

## 2. §1 — Estrategia de tabla

| Criterio | A. Evolucionar aditivo | B. Tabla V2 nueva | C. Vista + tabla nueva |
|---|---|---|---|
| QA vacía | trivial | trivial | trivial |
| Production con datos legacy | no destruye: sólo añade | deja los datos viejos huérfanos | deja los datos viejos huérfanos |
| Migración real posterior | una fase de `ALTER` + backfill | obliga a copiar y cortar | obliga a copiar y cortar |
| Coexistencia V1/V2 | V1 sigue leyendo las mismas filas | **dual-write** o V1 ciego | **dual-write** garantizado |
| Rollback | `drop` de lo añadido | `drop` de la tabla nueva | `drop` de dos objetos |
| Dual-write inseguro | **ninguno** (proyecciones) | sí durante la coexistencia | sí por diseño |

**Decisión: A.** B y C existen para separar dos modelos incompatibles; aquí los modelos son
el mismo hecho con dos ortografías. Separarlos crearía el dual-write que se quiere evitar y
obligaría a una migración de datos que todavía no hace falta.

**No se asume que QA vacío ⇒ Production vacío.** El script **aborta si `notifications` tiene
cualquier fila**; es una precondición declarada, no una suposición. Production exigirá su
propio gate con backfill y la tabla poblada.

---

## 3. §2 — Modelo canónico P0

| Nombre del contrato | Implementación física | Tipo | Nota |
|---|---|---|---|
| `id` | `id` | uuid | existente |
| `user_id` | `user_id` | uuid NOT NULL | FK → `profiles`; el paquete añade el `NOT NULL` |
| `actor_id` | `actor_id` | uuid NULL | se le añade FK → `profiles` ON DELETE SET NULL |
| `event` | **generado** de `type` | text | ver OD-1/OD-2 |
| `category` | `category` | text NULL | **nueva**; allowlist en el emisor |
| `title` | `title` | text | existente |
| `body` | **generado** de `message` | text | el contrato lo llama `body`, no `content` |
| `intent` | `intent` | jsonb NULL | **nueva**; estructura cerrada (§6) |
| `entity_type` | **generado** de `resource_type` | text | |
| `entity_id` | **generado** de `resource_id` | uuid | |
| `is_read` | `is_read` | boolean | derivado de `read_at` por trigger |
| `read_at` | `read_at` | timestamptz NULL | **canónico** del estado de lectura |
| `created_at` | `created_at` | timestamptz | existente |
| — | `dedupe_key` | text NOT NULL | **nueva**, interna; idempotencia |

### 3.1 Por qué `body` y no `content` — **conflicto con el §2 del encargo (OD-1)**

El encargo pide `content`. El contrato congelado `2.0.0-design.2` declara
`NotificationVM.body` (`models.ts:128-132`) y `AGENTS.md` prohíbe cambiar su semántica.
Añadir `content` crearía **una cuarta ortografía** del mismo hecho, que es exactamente la
enfermedad que este paquete cura. Por eso la columna del contrato se llama `body`. Si el
owner prefiere `content`, es un cambio de una línea en el `.sql`, pero entonces el adaptador
de Agent 1 tendría que mapear `body ← content` — fuera de este gate.

### 3.2 Qué se conserva y qué se declara deprecado

- **Se conservan, sin tocar:** `message`, `type`, `resource_type`, `resource_id`, `is_read`.
  Son el almacenamiento real; retirarlos hoy rompería `mapNotification`,
  `mapSupabaseNotification` y los tres productores.
- **Se declaran deprecadas, sin borrarlas:** `notification_type` y `read` (sin escritor ni
  lector vivo). No se retiran en P0: no molestan y su retirada no aporta nada todavía.
- **Se sustituye:** `body`. Era una columna muerta (`DEFAULT ''`, sin escritor ni lector);
  con 0 filas su sustitución por una proyección no pierde datos. El rollback la recrea igual.

---

## 4. §3 — Autoridad

**Recomendación: A para lectura, B para escritura.**

- **Lectura:** RLS directa. Es más simple, Realtime la respeta por sí sola y no hay lógica
  que ocultar. `select … where user_id = auth.uid()`.
- **Escritura:** sólo RPC `SECURITY DEFINER`. El cliente **no** tiene `INSERT`, `UPDATE` ni
  `DELETE` sobre la tabla; no hay policy de escritura. `markRead` y `markAllRead` son
  funciones y **filtran por `auth.uid()` dentro del cuerpo**, porque al ser `DEFINER` la RLS
  no los protege.

| Objetivo | Cómo se cumple |
|---|---|
| Cliente no produce | `authenticated` sin `INSERT` + guarda de escritor que aborta |
| UPDATE arbitrario | `authenticated` sin `UPDATE`; sólo escriben `read_at` dos funciones |
| DELETE directo | sin `DELETE` y sin policy; `canRemove: false` en P0 |
| Recipient ≠ actor | el emisor devuelve `null` si `actor_id = user_id` |
| Idempotencia | `unique (user_id, type, dedupe_key)` + `on conflict do nothing` |

**Guarda de escritor.** Un trigger `BEFORE INSERT` exige la marca de transacción que pone
`notification_emit()`. Cualquier otro camino — una función vieja, un `insert` manual, el
futuro `create_system_notification` — falla con `NOTIFICATION_WRITER_FORBIDDEN` en vez de
producir filas. Es fail-closed por construcción, no por convención.

---

## 5. §4 — Policies y grants

Estado final, y nada más:

| Rol | Tabla | Funciones |
|---|---|---|
| `anon` | nada | nada |
| `authenticated` | **sólo `SELECT`** | `mark_read`, `mark_all_read`, `unread_count`, `preferences_get/update` |
| `service_role` | `select, insert, update, delete` | — (el emisor no se le concede) |

- Se borran **todas** las policies de `public.notifications` salvo
  `notifications_owner_select` (una sola, `SELECT`, `using (user_id = auth.uid())`). Las
  duplicadas desaparecen por nombre desconocido: el script las enumera en `pg_policies` y las
  elimina, así no hace falta adivinar cómo se llaman.
- **No se activa `FORCE ROW LEVEL SECURITY`**: el owner de la tabla es quien ejecuta los
  `SECURITY DEFINER`; forzarla no aporta y complicaría los productores.
- `mark_read` y `mark_all_read` **sólo** tocan `read_at`; no pueden cambiar destinatario,
  actor, evento, categoría, contenido, intent ni entidad.

---

## 6. §5 — Productores P0

| Dominio | Estado | Decisión |
|---|---|---|
| `private_message` | existe · `42702` | **REPLACE** — trigger sobre `private_messages` |
| `private_request_received` | existe · inserte inline | **REPLACE** — trigger sobre `private_requests` |
| `private_request_accepted` | existe · inserte inline | **REPLACE** — trigger sobre `private_requests` (update de estado) |
| `private_request_rejected` | no emite hoy | **NO ADOPTAR en P0** (OD-4) |
| `opin_comment` | tablas en migración, no confirmadas en QA | **ADAPT** — trigger condicional |
| `opin_reaction` | ídem | **ADAPT** — trigger condicional |
| `opin_reply` | **sin `parent_id`** en `opin_comments` | **BLOCKED** |
| `opin_like` / `opin_saves` | sin evento en el contrato | **NO PRODUCTOR** (OD-3) |
| `essence_reply` / `like` / `repost` | **sin tablas de interacción** (`esencias` sólo tiene el post) | **BLOCKED_NO_SUBSTRATE** |

**Por qué triggers y no reescribir los RPC.** Los tres RPC están rotos por `42702`; reescribir
sus cuerpos completos para cambiar una sola sentencia arrastraría ese bug al diff. Un trigger
sobre la tabla de dominio produce el mismo efecto, funciona con cualquier camino de escritura
y no toca el cuerpo roto. El insert inline heredado queda **neutralizado por la guarda**: ya no
puede escribir, así que no puede duplicar cuando el `42702` se arregle.

**Esencias no se finge.** `esencias` sólo almacena el post (mensaje de 3–280 caracteres, 7 días);
no existen reply/like/repost. Crear triggers contra tablas inexistentes habría dado un PASS
falso. El verificador lo reporta como `BLOCKED`, que no es un fallo.

---

## 7. §6 — Intent cerrado

`intent jsonb`, escrito **sólo** por el emisor, con `kind` validado contra el contrato:

| `kind` | Campos | Usado por |
|---|---|---|
| `none` | — | sistema |
| `opin` | `postId`, `commentId` (nullable) | OPIN |
| `conversation` | `conversationId` | mensaje privado, solicitud aceptada |
| `request` | `requestId` | solicitud recibida |
| `reveal` | `requestId` | (sin productor en P0) |
| `essence` | `essenceId` | (sin productor en P0) |
| `album` | `albumId`, `profileId` | (sin productor en P0) |

Nunca hay URL, ruta ni texto libre: el cliente no puede aportar `intent` — no tiene INSERT, y
el único que lo construye es el productor server-side con `jsonb_build_object`.

**Compatibilidad:** coincide exactamente con `NotificationIntent` de `models.ts:121-127`. No
se propone ningún cambio de contrato.

---

## 8. §7 — Unread

- **Una sola fuente:** `read_at is null`. `is_read` se deriva y no puede divergir (trigger
  bidireccional determinista: si cambia `read_at`, manda `read_at`; si sólo cambia `is_read`,
  manda `is_read`).
- **Servidor:** `notifications_unread_count()` cuenta filas, no páginas cargadas.
- **Sin localStorage**, sin espejo en cliente, sin contar la página visible.
- **Realtime:** `supabase_realtime` ya incluye la tabla; al ser la lectura own-only, el
  suscriptor sólo recibe filas propias. La invalidación es por evento, no por sondeo.
- No se implementa caché ni store: eso es Agent 1.

---

## 9. §8 — `user_preferences`

**Sirve. No se crea otra tabla.**

```
user_preferences (user_id pk → profiles, locale, timezone, preferences jsonb, updated_at)
```
`preferences` es `jsonb` y la tabla está vacía: soporta el modelo sin migración. Forma usada:

```json
{ "notifications": { "categories": { "opin": { "inApp": false }, … } } }
```

- `revision` ← `updated_at` (formato `YYYYMMDDHH24MISSUS`), suficiente para concurrencia optimista.
- `globalInApp` se devuelve `true` siempre: el contrato dice que el centro in-app no se
  desactiva globalmente. `globalPush` se devuelve `false`.
- **`IN_APP` vive aquí. `PUSH` no.** La función rechaza `push`, `globalPush` y
  `globalInApp` con `PREFERENCE_KEY_NOT_SUPPORTED_IN_P0`. Push sigue fuera de P0 y su
  sustrato (`push_subscriptions`, outbox) no se diseña en este gate.
- **Por qué no una tabla `notification_preferences`:** sería la tercera tabla para el mismo
  concepto (existen `user_preferences` y `profile_private_settings`), y `capabilities.json`
  ya cita dos sustratos distintos para la misma capacidad. Añadir una tercera sin necesidad
  empeora lo que el gate anterior señaló.

---

## 10. §9 — Privacidad

| Riesgo | Regla |
|---|---|
| Texto íntimo en el cuerpo | `private_message` → «Tienes un nuevo mensaje privado.» **Nunca** el contenido |
| Solicitud de privado | «Alguien quiere conversar contigo en privado.» — tampoco el mensaje de la solicitud |
| Foto original privada | la notificación no contiene URLs ni rutas |
| Perfil no autorizado | `body` es estático; el `displayName` lo resuelve el cliente con su propia autorización |
| Datos del denunciante | ningún productor de moderación en P0 |
| Foro anónimo futuro | `opin_*` usa «Alguien…», nunca el autor |

Los tres productores actuales **sí filtran contenido** (`left(normalized_content, 500)` en
`send_private_message`, y el mensaje de la solicitud en `send_private_request`). Eso se
elimina al no volver a escribirse por esa vía.

---

## 11. §10 — SQL preparado

### 11.1 Cómo se ejecuta

1. Supabase → **QA** `lbabocnkvdxjuddbaarn` → SQL Editor.
2. Pegar **completo** `…_QA_R1.sql`. Es **una transacción** (`begin … commit`).
3. Leer los `NOTICE`: `P0_SUBSTRATE · guardas OK` y qué productores se adjuntaron.
4. Pegar `…_VERIFIER_R1.sql` (READ_ONLY) y revisar `99_OVERALL.failures = 0`.

### 11.2 Guardas del script (antes de cualquier DDL)

- `public.notifications` y `public.profiles` deben existir, o aborta.
- Si existe la columna `content` → **aborta**: es otro sustrato.
- Si faltan `user_id/actor_id/type/title/message/is_read/created_at` → aborta.
- **Si `notifications` tiene ≥1 fila → aborta.** No toca datos reales.
- Si `private_requests` existe sin un par de columnas de identidad reconocible → aborta.

### 11.3 Rollback exacto

Se ejecuta **en un run aparte**, nunca en el mismo. Deja la tabla como estaba (incluida `body`
como columna real con `DEFAULT ''`, el grant `select, update` y las policies de 040):

```sql
begin;
drop trigger if exists notifications_private_request_created on public.private_requests;
drop trigger if exists notifications_private_request_status  on public.private_requests;
drop trigger if exists notifications_private_message         on public.private_messages;
drop trigger if exists notifications_opin_comment            on public.opin_comments;
drop trigger if exists notifications_opin_reaction           on public.opin_reactions;
drop trigger if exists notifications_writer_guard            on public.notifications;
drop trigger if exists notifications_read_state              on public.notifications;

drop function if exists public.notifications_produce_private_request();
drop function if exists public.notifications_produce_private_request_status();
drop function if exists public.notifications_produce_private_message();
drop function if exists public.notifications_produce_opin_comment();
drop function if exists public.notifications_produce_opin_reaction();
drop function if exists public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text);
drop function if exists public.notifications_writer_guard();
drop function if exists public.notifications_sync_read_state();
drop function if exists public.notifications_mark_read(uuid);
drop function if exists public.notifications_mark_all_read();
drop function if exists public.notifications_unread_count();
drop function if exists public.notification_preferences_get();
drop function if exists public.notification_preferences_update(jsonb);

drop index if exists public.notifications_dedupe_uidx;
drop index if exists public.notifications_user_unread_p0_idx;

alter table public.notifications drop column if exists dedupe_key;
alter table public.notifications drop column if exists intent;
alter table public.notifications drop column if exists category;
alter table public.notifications drop column if exists read_at;
alter table public.notifications drop column if exists entity_id;
alter table public.notifications drop column if exists entity_type;
alter table public.notifications drop column if exists event;
alter table public.notifications drop column if exists body;
alter table public.notifications add  column  body text default '';
alter table public.notifications alter column user_id drop not null;
alter table public.notifications drop constraint if exists notifications_actor_id_fkey;

drop policy if exists notifications_owner_select on public.notifications;
create policy notifications_owner_select on public.notifications
  for select to authenticated using (user_id = auth.uid());
create policy notifications_owner_update on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, update on table public.notifications to authenticated;

-- Preferencias escritas durante la prueba (si las hubiera):
update public.user_preferences set preferences = preferences #- '{notifications}';
commit;
```

**Límite honesto:** el rollback no restaura filas de `notifications` creadas después del
cambio — con la precondición de 0 filas, sólo existirían filas de prueba.

---

## 12. §11 — Condiciones de PASS → verificación

| Condición | Comprobación |
|---|---|
| tabla/proyección V2 válida | `2_COLUMNS` (14 checks) |
| own-only read | `4_POLICIES` + `10_REALTIME` |
| no client insert | `5_GRANTS.authenticated INSERT` + `6_EMITTER.guarda` |
| no arbitrary update | `5_GRANTS.authenticated UPDATE` + `7_READ_API` |
| no direct delete | `5_GRANTS.authenticated DELETE` + sin policy |
| markRead / markAllRead | `7_READ_API` |
| unread correcto | `7_READ_API.unread_count` (la corrección funcional exige fixture) |
| producer server-authoritative | `6_EMITTER` + `8_PRODUCERS` |
| idempotencia | `6_EMITTER.idempotencia` |
| OPIN producer | `8_PRODUCERS` (o `BLOCKED` si la tabla no está en QA) |
| Esencias producer | `8_PRODUCERS` → `BLOCKED_NO_SUBSTRATE` |
| private producer seguro | `8_PRODUCERS.private_message sin contenido íntegro` |
| realtime own-only | `10_REALTIME` |
| intent cerrado | `6_EMITTER.intent cerrado` |
| preferencias separadas de push | `9_PREFERENCES` |

**`BLOCKED` no es `FAIL`.** El verificador distingue «no se pudo probar porque falta el
sustrato» de «está mal». Sólo `FAIL` cuenta en `99_OVERALL`.

### 12.1 Prueba funcional que este paquete NO hace

`markRead`, `markAllRead` y `unread` **no se prueban con datos**. Eso requiere filas de
fixture y una sesión autenticada: es un gate de ejecución posterior, no este.

---

## 13. Decisiones del owner que siguen abiertas

| ID | Decisión | Recomendación |
|---|---|---|
| **OD-1** | `body` (contrato congelado) vs `content` (encargo §2) | **`body`**; no añadir una cuarta ortografía |
| **OD-2** | ¿DELETE directo? | **No en P0**; `canRemove: false`; un `dismiss()` server-side después |
| **OD-3** | ¿`opin_likes` notifica? | **No**: el contrato no tiene evento `opin_like` |
| **OD-4** | ¿`private_request_rejected`? | **No en P0**: señal negativa y sin copy aprobado |
| **OD-5** | ¿`inApp=false` suprime la fila o sólo la pinta? | **Suprime en el emisor**: así `unread` no miente |
| **OD-6** | Mapa histórico de `type` para Production (`info`, `private_request`, …) | Definirlo antes del gate de Production, no ahora |
| **OD-7** | ¿Aceptable que el insert heredado falle con `NOTIFICATION_WRITER_FORBIDDEN`? | **Sí**: ya está roto por `42702`; fallar fuerte es mejor que duplicar |

Ninguna bloquea la ejecución en QA: el paquete funciona con los valores recomendados y
cambiarlas es una edición localizada.

---

## 14. Dependencias duras (no resueltas aquí)

1. **`42702` en `send_private_message` y `respond_private_request`.** Mientras exista, los
   flujos privados no completan y sus notificaciones no llegan a emitirse. Arreglarlo **no**
   es parte de este gate; sí es precondición de cualquier certificación de «notificaciones
   privadas funcionando».
2. **`Esencias` sin sustrato de interacción.** `essence_reply/like/repost` quedan sin
   productor hasta que existan las tablas.
3. **`opin_reply`** requiere `parent_id` en `opin_comments` — decisión de producto de OPIN,
   no de notificaciones.
4. **`create_system_notification` / `admin_broadcast_system_notification` e `is_admin_user`
   no existen**, y tal como están escritos en `202608270011` insertarían en `content`. No se
   crean en P0: dependen de la decisión de roles administrativos (D-MIG-01).
5. **`capabilities.json` no se toca.** Las cuatro operaciones siguen `available:false`; pasar
   a `CERTIFIED_AVAILABLE` exige runtime y evidencia, y eso es de Agent 1/engineering.

---

## 15. Lo que este gate NO hace

- No ejecuta SQL. No abre conexión a QA ni a Production.
- No toca Production, no despliega, no cambia el frontend ni los contratos.
- No crea tablas de push, ni outbox, ni VAPID.
- No diseña UI ni duplica la auditoría funcional de Agent 3.
- No convierte recomendaciones técnicas en decisiones del owner: OD-1…OD-7 quedan abiertas.

## 16. Veredicto

```
V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_READY
```

Detenido para autorización explícita del owner.

---

## 17. Registro de artefactos y estado de promoción (2026-10-27)

### 17.1 Clasificación

| artefacto | clase | estado |
|---|---|---|
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` | `PRODUCTION_CANDIDATE` — **fuente lógica**, no para copiar literalmente a Production | ya ejecutado en QA hasta `COMMIT` · `ba9ed1e0…` |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R1.sql` (contiene R1 y R2) | `SUPERSEDED` | R1 = FAIL · R2 = FAIL |
| `V2_NOTIFICATIONS_P0_VERIFIER_42P01_ROOT_CAUSE_R3.md` | `DIAGNOSTIC_ONLY` | análisis |
| `V2_NOTIFICATIONS_P0_VERIFIER_42P01_DIAGNOSTIC_R3.sql` | `DIAGNOSTIC_ONLY` | FAIL (`_diag_r3` no sobrevivió: el editor no comparte sesión entre sentencias) |
| `V2_NOTIFICATIONS_P0_VERIFIER_42P01_DIAGNOSTIC_R4.sql` | `DIAGNOSTIC_ONLY` | ejecutado en QA · `ANOMALIES=0` · `394f7907…` |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R5.sql` | `SUPERSEDED` | ejecutado en QA · **FAIL** (`42P01`) · `04a0282f…` |
| `V2_NOTIFICATIONS_P0_VERIFIER_R5_STATIC_ROOT_CAUSE_R1.md` | `DIAGNOSTIC_ONLY` | análisis estático · `c698ed47…` |
| **`V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql`** | **`READ_ONLY_VERIFIER`** — vigente | entregado, **no ejecutado** · `9ebc20b7…` |

### 17.2 Qué cerró el diagnóstico R4

R2 falló dos veces con `42P01: relation "public" does not exist`. R4 ejecutado por el owner en QA
midió 36 probetas: **`ANOMALIES=0`**. Ninguna construcción de R2 produce ese error en esa base,
incluida `V1_verifier_shape`, que replica la forma completa de R2 (mismos CTE, las 17 llamadas de
`has_*_privilege` con firma `(name, oid, text)`, `pg_policies`, `pg_publication_tables`,
`format_type`, `substring`, `filter`, `string_agg` y la subconsulta escalar). Los dos únicos errores
fueron `Z1` y `Z2`, los calibradores intencionales.

Conclusión: **el 42P01 no era del texto canónico**. Quedan C1 (el texto ejecutado no era el
entregado) y C2 (el editor asoció el error de otra sentencia). Eso no se responde con otra
corrección: se responde con evidencia de qué texto corrió. De ahí R5.

### 17.3 Qué añadió R5 y qué NO cambió — **registro histórico: R5 está `SUPERSEDED`**

> R5 falló en QA con `42P01` y **no debe ejecutarse**. El verificador vigente es R6 (§18). Lo que
> sigue es el registro de por qué se añadió una sección de integridad, no una instrucción.

`ARTIFACT_ID = V2_NOTIFICATIONS_P0_VERIFIER_R5_7F4A2C9E` · versión `5.0`

- **No cambia ninguna de las 72 comprobaciones de R2.** R5 es R2 + una sección `0_INTEGRITY`.
  Si R2 era correcto, R5 lo es por construcción. No hay correcciones «justificadas» que hacer:
  R2 nunca fue demostrado incorrecto.
- Añade la fila `0_INTEGRITY | artifact_id | V2_NOTIFICATIONS_P0_VERIFIER_R5_7F4A2C9E`. Un R1/R2
  pegado por error **no puede producir esa fila**.
- Añade `checks_emitted` / `checks_expected` / `complete`: exige que hayan corrido las 72. Un
  buffer truncado o una selección parcial no puede dar `complete = PASS`.
- Añade `spec_digest`: SHA-256 de `section|item|status` de las 72 comprobaciones. Es una huella
  del **resultado**, no del fichero, así que no es circular.
- El SHA-256 del fichero **no** va dentro del fichero (sería circular): va aquí y en el informe
  de entrega.

### 17.4 Cómo se ejecutaba R5 — **histórico; R5 está `SUPERSEDED`**

> **No ejecutar R5.** La ejecución vigente es la de R6 en §18.6.

Una sola sentencia, `READ_ONLY`. Se pega entero en el SQL Editor de QA `lbabocnkvdxjuddbaarn`.
Sin tablas temporales, sin estado entre sentencias, sin dependencia de objetos auxiliares.

Salida: **83 filas**. La primera:

```
0 | 0_INTEGRITY | artifact_id | V2_NOTIFICATIONS_P0_VERIFIER_R5_7F4A2C9E | INFO
0 | 0_INTEGRITY | complete    | YES                                   | PASS
```

Y al final, para certificar:

```
99 | 99_OVERALL | failures | 0 | PASS
```

Sólo `8_PRODUCERS` puede quedar `BLOCKED`. Validado en PostgreSQL 17.11 sobre base vacía
(83 filas, `failures = 48`) y sobre un fixture fiel al sustrato normalizado (**83 filas,
`failures = 0`, `PASS`**, con exactamente dos `BLOCKED` legítimos: `opin_reply` y
`essence_reply / like / repost`). Digest estable entre ejecuciones.

### 17.5 Promoción

```
PRODUCTION_PROMOTION_PENDING
```

**No** se declara `QA_CERTIFIED`. Eso exige que el owner ejecute **R6** (`…_VERIFIER_R6_NAMELESS_5C1D8A42`)
y obtenga las dos filas:

```
0  | 0_INTEGRITY | complete | YES | PASS
99 | 99_OVERALL  | failures | 0   | PASS
```

R5 no interviene: está `SUPERSEDED` y ya falló. El QA_SQL de normalización se tratará como fuente
lógica al preparar Production, nunca como texto a copiar.

---

## 18. R6 — verifier sin resolución de nombres (2026-10-27)

`ARTIFACT_ID = V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42` · versión `6.0` ·
699 líneas · 38.301 B · SHA-256 `9ebc20b7b3e96401b8a654dacc463cda30672965575edc0ba1867e6624b6521c`

### 18.1 Qué resuelve y qué no

R1, R2 y R5 fallaron las tres veces en QA con `42P01: relation "public" does not exist`.
El análisis estático (`…_R5_STATIC_ROOT_CAUSE_R1.md`) demostró que **ninguno de los tres textos
podía emitir ese mensaje**: R5 no contiene ni una expresión capaz de resolver un nombre de
relación. Ese análisis no encontró la causa; eliminó una clase entera de causas posibles.

R6 aplica la misma lógica al propio instrumento: **si el verificador no contiene ninguna
construcción capaz de resolver un nombre, no puede ser el origen de ese error.** Si vuelve a
aparecer, el texto ejecutado no era R6 — y entonces será un hecho observable, no una conjetura.

### 18.2 Qué se elimina

| eliminado | dónde estaba | sustituto |
|---|---|---|
| `has_table_privilege` | 9 llamadas en R5 (sección `5_GRANTS`) | `pg_class.relacl` + `aclexplode` |
| `has_function_privilege` | 8 llamadas en R5 (secciones 6, 7 y 9) | `pg_proc.proacl` + `aclexplode` |
| `sha256` · `encode` · `convert_to` · `spec_digest` | sección `0_INTEGRITY` de R5 | `ARTIFACT_ID` + `checks_emitted` |

No queda ningún `::regclass`, `::regproc`, `::regprocedure`, `::regnamespace`, `::regtype`,
`to_regclass`, `to_regprocedure`, `pg_relation_size`, `nextval`, `currval` ni `setval`.
Las únicas apariciones de esas cadenas en el fichero están en comentarios que documentan
justamente su ausencia.

### 18.3 Cómo se derivan los privilegios, sin `has_*`

**Tabla** (`pg_class.relacl`):

| situación | privilegio efectivo |
|---|---|
| `relacl IS NULL` | ACL por defecto de relación: **sólo el owner**. Ningún otro rol; `PUBLIC` nada |
| `relacl IS NOT NULL` | exactamente sus `aclitem`; `grantee = 0` es `PUBLIC` |
| objeto ausente | `NULL` (igual que devolvía `has_table_privilege` con un `oid` NULL) |
| rol con `rolsuper` | todo |

Ojo con un caso que sí cambia el veredicto: si se revoca del owner, **su entrada desaparece de
la ACL** y deja de tener el privilegio. No se añade un «owner siempre puede» cuando `relacl` no
es NULL.

**Función** (`pg_proc.proacl`) — el defecto es el opuesto:

| situación | privilegio efectivo |
|---|---|
| `proacl IS NULL` | defecto de función: owner **y `PUBLIC`** tienen `EXECUTE`. Es decir, **cualquier rol puede ejecutarla** |
| `proacl IS NOT NULL` | sus `aclitem`; `grantee = 0` es `PUBLIC` |

Si la normalización no revocara `EXECUTE … FROM PUBLIC`, `notification_emit` sería ejecutable
por `anon`. R6 lo detecta igual que lo detectaba R2, y está probado con un fixture donde
`proacl` queda NULL a propósito.

**Herencia**: cierre transitivo sobre `pg_auth_members` (CTE recursivo, `union` para cortar
ciclos), exigiendo en cada salto que el rol de partida herede (`rolinherit`; en PG 16+ manda
`inherit_option` del vínculo, leído como `to_jsonb(am)->>'inherit_option'`, que en versiones
anteriores da NULL y cae al atributo del rol — así el mismo texto vale en PG 15 y 17).

**Privilegios de columna** (`pg_attribute.attacl`): `has_table_privilege` no los mira al
preguntar por la tabla; R6 tampoco. La paridad se mantiene a propósito.

Coste asumido: el único caso en que R6 podría diferir de R2 es cuando el rol evaluado no existe
(`has_function_privilege` abortaría la sentencia entera en las comprobaciones 7 y 9, que no
llevan guarda; R6 devuelve `false` y la comprobación falla). Es estrictamente más robusto y sólo
alcanzable en una base sin los roles de Supabase.

### 18.4 Integridad, sin criptografía

```
0 | 0_INTEGRITY | artifact_id      | V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42 | INFO
0 | 0_INTEGRITY | checks_expected  | 72                                                | INFO
0 | 0_INTEGRITY | checks_emitted   | 72                                                | INFO
0 | 0_INTEGRITY | complete         | YES                                               | PASS
```

El SHA-256 del fichero no va dentro del fichero: va aquí y en el informe de entrega.

### 18.5 Auditoría estática del fichero entregado

| comprobación | resultado |
|---|---|
| sentencias de nivel superior | **1** |
| `;` de nivel superior | **1** (línea 699; los otros dos `;` del fichero están en comentarios, 42 y 46) |
| `has_table_privilege` / `has_function_privilege` | **0** en código (6 líneas los mencionan, todas `--`: 16, 17, 26, 49, 142, 177) |
| `::reg*` · `to_reg*` · `*_relation_size` · `nextval` | **0** en código (2 líneas de comentario: 18, 19) |
| `sha256` · `encode` · `convert_to` · `spec_digest` | **0** en código (2 líneas de comentario: 17, 18) |
| `information_schema` | **0** |
| `INSERT` / `UPDATE` / `DELETE` / `CREATE` / `DROP` / `ALTER` / `DO` / `BEGIN` | **0** sentencias |
| apariciones del token `public` | **22**, todas textuales (censo abajo) |
| bytes CR · BOM | **0** · ninguno (los 3 primeros bytes son `2d 2d 20`) |
| comprobaciones emitidas | **72** (3 + 17 + 2 + 5 + 7 + 13 + 6 + 12 + 5 + 2) |

**Censo `PUBLIC_TOKEN_OCCURRENCES` (22), recalculado sobre el fichero entregado:**

| clase | líneas | n |
|---|---|---|
| comentario | 30, 31, 38, 42, 59, 164, 202 | 7 |
| comparación textual de catálogo — `pg_namespace.nspname = 'public'` | 83 | 1 |
| comparación textual de catálogo — `pg_policies.schemaname = 'public'` | 308, 314, 319, 323, 648, 651 | 6 |
| comparación textual de catálogo — `pg_publication_tables.schemaname = 'public'` | 643 | 1 |
| cadena de presentación — `'schema public'` (nombre del ítem) | 221 | 1 |
| cadena de presentación — `'public, pg_temp'` (valor esperado) | 390 | 1 |
| patrón sobre `proconfig` — `like '%search_path=public, pg_temp%'` | 393, 507 | 2 |
| patrón sobre `prosrc` — regex / `like` sobre el cuerpo de la función | 422, 447, 587 | 3 |

**Ninguna en posición de nombre de objeto.** No hay un solo `public` que sea sujeto de resolución:
todas son comparaciones de igualdad contra una columna de catálogo que ya es texto, o cadenas que
sólo viajan a la salida. El token `public` que aparece dentro de `pg_publication_tables`
(línea 641) y de «publicación» (línea 639) no cuenta como ocurrencia: no es la palabra suelta.

### 18.6 Cómo se ejecuta y qué se espera

Una sola sentencia, `READ_ONLY`, `STATELESS`. Se pega entero en el SQL Editor de QA
`lbabocnkvdxjuddbaarn`. Sin tablas temporales, sin bloques `DO`, sin estado entre sentencias,
sin extensiones.

Salida: **79 filas** (4 de `0_INTEGRITY` + 72 comprobaciones + 3 resúmenes). Para certificar
hacen falta las dos:

```
0  | 0_INTEGRITY | complete | YES | PASS
99 | 99_OVERALL  | failures | 0   | PASS
```

Sólo `8_PRODUCERS` puede quedar `BLOCKED`.

### 18.7 Equivalencia R2 ↔ R6, medida

Antes de entregar se ejecutaron **R2 y R6 sobre las mismas siete bases** de un PostgreSQL 17.11
desechable (initdb en un directorio temporal, `wal_level=logical`, puerto 55450) y se comparó la
salida completa fila a fila, sin las 4 filas `0_INTEGRITY` que R2 no tiene:

| # | escenario | filas (R2 = R6) | resultado R6 | R2 vs R6 |
|---|---|---|---|---|
| 1 | sustrato normalizado correcto | 75 | `failures = 0` · **PASS** | idénticos |
| 2 | ACL sin tocar en absoluto: `relacl` NULL **y** `proacl` NULL | 75 | `failures = 3` · FAIL | idénticos |
| 3 | `relacl` explícita sólo owner | 75 | `failures = 1` · FAIL | idénticos |
| 4 | `proacl` NULL en `notification_emit` (defecto de función: `PUBLIC` con `EXECUTE`) | 75 | `failures = 2` · FAIL | idénticos |
| 5 | `grant execute … to public` en `emit` (aclitem con `grantee = 0`) | 75 | `failures = 2` · FAIL | idénticos |
| 6 | base vacía | 75 | `failures = 48` · FAIL | idénticos |
| 7 | herencia de rol (`grp` con `INSERT/UPDATE/DELETE`; `grant grp to authenticated`) | 75 | `failures = 3` · FAIL | idénticos |

En los siete escenarios la salida de R2 y la de R6 son **byte a byte iguales** en las 75 filas
comunes, y `0_INTEGRITY | complete` da `YES | PASS` en todas (siempre 72 comprobaciones emitidas).

**Lo que esto dice y lo que no.** Los escenarios **no** producen la misma salida entre sí: cada uno
tiene su propio número de fallos (3, 1, 2, 2…). Lo demostrado no es «2 ≡ 3» ni «4 ≡ 5», sino dos
cosas distintas, una por escenario y una por comprobación:

- **Por escenario:** dentro de cada base, R2 y R6 devuelven exactamente las mismas 75 filas. La
  reescritura de ACL no introduce ni retira un solo PASS/FAIL en ningún escenario.
- **Por comprobación:** la fila concreta que evalúa el privilegio da el veredicto correcto en cada
  variante de ACL. Eso es lo que se midió, fila a fila:

| comprobación | escenario | filas FAIL de ese escenario | valor |
|---|---|---|---|
| `5_GRANTS · authenticated SELECT` | 2 — `relacl` NULL (con `proacl` también NULL) | 3 en total: esta + las 2 de `emit` | `FAIL` |
| `5_GRANTS · authenticated SELECT` | 3 — `relacl` explícita que sólo nombra al owner | **1**, sólo esta | `FAIL` |
| `6_EMITTER · emit NO ejecutable por anon` / `por authenticated` | 4 — `proacl` NULL en `emit` | **2**, sólo estas dos | `FAIL` |
| `6_EMITTER · emit NO ejecutable por anon` / `por authenticated` | 5 — `grantee = 0` explícito en `emit` | **2**, sólo estas dos | `FAIL` |

Leído por comprobación y no por escenario:

- **`relacl IS NULL` y una ACL que sólo nombra al owner dan el mismo veredicto denegatorio** —
  `authenticated SELECT` = `FAIL` en ambos casos (el 2 y el 3). Ninguna de las dos ramas se
  resolvió a favor del acceso: las dos niegan, que es el defecto real de una tabla. Y el veredicto
  no se debe a que el sustrato estuviera roto por otra cosa: en el escenario 1, con la ACL
  correcta, la misma fila da `PASS`.
- **`proacl IS NULL` y un `aclitem` con `grantee = 0` dan el mismo veredicto concesivo** —
  `emit NO ejecutable por anon`/`authenticated` = `FAIL` en ambos casos (el 4 y el 5). Aquí el
  defecto es el opuesto: NULL **concede** `EXECUTE` a `PUBLIC`, y R6 lo detecta igual que R2.
- El escenario 2 suma los dos efectos porque esa base se dejó **sin tocar ninguna ACL**: `relacl`
  y `proacl` quedan NULL a la vez. Sus 3 fallos son 1 de la tabla y 2 de la función.
- **Escenario 7** — los tres fallos son `authenticated INSERT`, `UPDATE` y `DELETE`, los tres por
  pertenencia al rol `grp`, no por grant directo: el cierre transitivo de `pg_auth_members`
  reproduce la herencia que antes resolvía `has_table_privilege`.
- **Escenario 6** — base vacía: 48 fallos, `0` bloqueos fuera de `8_PRODUCERS`, y ninguno de esos
  fallos es una excepción: el verificador nunca aborta por un objeto ausente.

Dos ejecuciones consecutivas sobre el escenario 1 dan la misma salida byte a byte.

**Divergencia intencional, la única:** si el rol evaluado no existe en el catálogo, R2 abortaba la
sentencia en las comprobaciones que no llevan guarda (`has_function_privilege` con un rol
inexistente lanza error); R6 devuelve `false` y la comprobación falla. Es estrictamente más
robusto y sólo alcanzable en una base sin `anon`/`authenticated`.

**Nota de honestidad:** los siete escenarios son bases sintéticas en local. No se ejecutó nada
contra QA `lbabocnkvdxjuddbaarn` ni contra Production `uvggszuvxdrdbaaedqyr`, y el `QA_R1.sql` ya
aplicado no se volvió a ejecutar ni se revirtió.

### 18.8 Promoción

```
PRODUCTION_PROMOTION_PENDING
```

**No** se declara `QA_CERTIFIED`. Eso exige que el owner ejecute R6 y obtenga
`0_INTEGRITY | complete | YES | PASS` y `99_OVERALL | failures | 0 | PASS`.
