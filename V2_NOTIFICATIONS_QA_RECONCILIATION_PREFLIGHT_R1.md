# V2 · Notificaciones · Preflight READ_ONLY de reconciliación

**Artefacto:** `V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1.sql`
**SHA-256:** `beb605f7561c10b3e4bdea00c44c4743c885a9d493652cde08e0e8ddeb757bf1`
**Líneas:** 518 · **Bytes:** 25.923
**`ARTIFACT_ID`:** `V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1_9C4E1D62`

**Modo:** `READ_ONLY / SINGLE_STATEMENT / NO DATA ROWS / NO MUTATION`
**Estado:** preparado y validado en local. **No ejecutado** en QA ni en Production.
**Gate de origen:** `V2_NOTIFICATIONS_QA_RECONCILIATION_AFTER_PROD_ACCIDENT_R1`
**Fecha:** 2026-10-28

> El ejecutable de 1046 líneas (`c71cf466…`) **no se ha tocado**. Este preflight
> sólo mide; no cambia el paquete de reconciliación.

---

## 0. Qué contiene el archivo

Dos sentencias `select`, cada una autocontenida, separadas por un banner:

| bloque | secciones | destino | responde |
|---|---|---|---|
| **QUERY A** | 1 … 11 | QA `lbabocnkvdxjuddbaarn` | ¿existe el sustrato que falta, y con qué forma? |
| **QUERY B** | 90 … 99 | Production `uvggszuvxdrdbaaedqyr` | ¿qué funciones de notificaciones existen realmente, comparadas con las 13 canónicas? |

Se pega **un bloque cada vez**. Cada bloque es una sola sentencia, y el editor de
Supabase ejecuta cada sentencia en su propia conexión del pooler: no hay estado
compartido, así que no hay nada que se pueda perder entre bloques.

---

## 1. Cero mutaciones — auditado, no prometido

| comprobación | resultado |
|---|---|
| sentencias que escriben (`INSERT/UPDATE/DELETE/CREATE/ALTER/DROP/TRUNCATE/GRANT/REVOKE/COPY/VACUUM/ANALYZE`) | **0** |
| sentencias de nivel superior | **2** (una por bloque) |
| `;` adicionales | **3**, todos dentro de literales de texto (`'…; sin ambas…'`, etc.) |
| resolución de nombres por cadena (`'x'::regclass`, `to_regclass`, `::regnamespace`) | **0** |
| `has_table_privilege` / `has_function_privilege` | **0** |
| `information_schema` | **0** |
| lectura de filas de tabla (`select … from public.<tabla>`) | **0** |
| `count(*)` sobre tablas | **0** |

Todo sale del catálogo: `pg_class`, `pg_attribute`, `pg_namespace`, `pg_constraint`,
`pg_policies`, `pg_proc`, `pg_roles`. Todo se resuelve por OID, nunca por nombre en
texto: es la lección de los tres `42P01` de R1/R2/R5 y la propiedad que hizo válido a R6.

**El único dato con forma de fila** es `pg_class.reltuples` —una **estadística** del
planificador, no una lectura—, y el preflight lo marca así. Puede valer `-1` si la
tabla nunca se ha analizado.

Los privilegios se leen con `aclexplode()` sobre `relacl`, no con `has_table_privilege`,
porque esa función **lanza error si la tabla no existe**, que es justo el caso que aquí
se quiere reportar como dato.

---

## 2. QUERY A — las preguntas exactas (QA)

Cada fila es `ord | section | item | value`. Inventario completo:

### 1_CONTEXT
`database` · `current_user` · `server_version` · `notifications_present` ·
`notifications_shape` · `warn_read_column` · `warn_notification_type_column` ·
`notifications_row_estimate_pg_class`

`notifications_shape` vale `ABSENT` / `NORMALIZED` /
`PRODUCTION_SHAPE · normalizada + read + notification_type` / `LEGACY_OR_OTHER`.
Los dos `warn_*` existen para que un pegado en el proyecto equivocado **se vea en la
primera pantalla**: si el encargo dice QA y aparecen las columnas `read` o
`notification_type`, esa sesión no es QA.

### 2_PRESENCE — las seis tablas que deciden todo
`conversations` · `conversation_members` · `user_preferences` · `profiles` ·
`opin_posts` · `private_messages` → `PRESENT · relkind=r` / `ABSENT`.
(`conversations` está porque `conversation_members` no puede existir sin ella.)

### 3_CONVERSATION_MEMBERS — columnas
`conversation_id` · `user_id` · `left_at` (las tres que usa el productor), cada una
`PRESENT · <tipo> [· NOT NULL]` / `MISSING` / `TABLE_ABSENT`.
`actual_columns` enumera todas las columnas reales. `notes` recuerda el uso exacto:
`cm.user_id`, `cm.conversation_id`, `cm.left_at is null`.

### 4_CONVERSATION_MEMBERS_KEYS
`pk_or_unique` · `fks` (definiciones completas vía `pg_get_constraintdef`) · `rls` ·
`table_acl`.

### 5_USER_PREFERENCES — columnas
`user_id` · `preferences` · `updated_at` (+ `actual_columns`, `notes`).
`notes` deja escrito el criterio: sin `preferences` **y** `updated_at`, §6 del
ejecutable **no** crea las funciones y R6 da 4 FAIL en `9_PREFERENCES`. No se crea una
función que fallaría en runtime para maquillar un verificador.

### 6_USER_PREFERENCES_KEYS
`pk_or_unique` · `fks` · `rls` · `policy · <nombre>` (una fila por policy: `cmd`,
`roles`, `using`) · `policy_count` · `owner_grants_omitted` ·
`grant · <rol>` (una fila por privilegio, del `aclexplode`) · `table_acl_raw`.

Los grants del **owner** se omiten a propósito (siempre los tiene todos); `table_acl_raw`
muestra la ACL cruda para que nada quede oculto.

### 7_PRIVATE_MESSAGES · 8_OPIN_POSTS · 9_PROFILES
`private_messages`: `id`, `conversation_id`, `sender_id` + `actual_columns`.
`opin_posts`: `id`, `author_id` + `actual_columns`.
`profiles`: `id`, `column_count`.

### 10_FK_CONVENTION — la convención de FK, medida
`fk_count_to_profiles` + **una fila por cada FK de `public.*` que apunta a
`profiles(id)`**, con `ON DELETE` real (`a/r/c/n/d` → `NO ACTION/RESTRICT/CASCADE/
SET NULL/SET DEFAULT`), si está `VALIDATED`, y su definición completa.

Esto no es una opinión sobre qué semántica elegir: es el modelo vigente en ese proyecto,
leído del catálogo. Sirve para contrastar con el canónico (§4).

### 11_VERDICT — lo que sí se predice y lo que no
`private_message_producer` (`READY` / `BLOCKED · falta <objeto>`) ·
`preferences_functions` (`READY` / `BLOCKED_NO_SUBSTRATE · falta <columna>`) ·
`predicted_8_PRODUCERS_private_message` (`PASS`/`FAIL`) ·
`predicted_9_PREFERENCES` (`PASS · 5 de 5` / `FAIL · 4 de 5`) ·
`predicted_total_failures` (`0` / `1` / `4` / `5`) ·
`prediction_scope` · `expected_blocked_sources` · `next_step`.

`prediction_scope` está ahí para no vender de más: **sólo** se predicen
`private_message` y preferencias. Las otras 70 comprobaciones de R6 no se predicen, se
ejecutan.

---

## 3. QUERY B — la pregunta exacta (Production)

Columnas: `canonical_function | production_present | signature | definition_id | status`.

Compara contra estas **13** funciones canónicas, con su firma exacta:

| función | argumentos |
|---|---|
| `notification_emit` | `uuid,uuid,text,text,text,text,jsonb,text,uuid,text` |
| `notifications_sync_read_state` | — |
| `notifications_writer_guard` | — |
| `notifications_produce_private_message` | — |
| `notifications_produce_opin_comment` | — |
| `notifications_produce_opin_reaction` | — |
| `notifications_produce_private_request` | — |
| `notifications_produce_private_request_status` | — |
| `notifications_mark_read` | `uuid` |
| `notifications_mark_all_read` | — |
| `notifications_unread_count` | — |
| `notification_preferences_get` | — |
| `notification_preferences_update` | `jsonb` |

`status` ∈
`ABSENT_IN_PRODUCTION` ·
`PRESENT · SIGNATURE_MATCH` ·
`PRESENT · SIGNATURE_DIFFERS` ·
`PRESENT · NOT_IN_CANONICAL` (fila `99`) ·
`PRESENT · OVERLOAD_IN_PRODUCTION` (fila `98`, si un nombre tiene más de una firma).

`signature` muestra la firma **real** cuando existe (incluye `SECURITY DEFINER/INVOKER`)
y la esperada cuando falta. `definition_id = md5(prosrc)` **identifica la definición**, no
el objeto: sirve para comparar dos entornos sin volcar cuerpos. **No se interpreta aquí**
—no existe todavía un md5 canónico con el que contrastarlo—, se entrega al owner.

`status` juzga **presencia y firma**. No juzga igualdad de cuerpo, y no lo finge.

---

## 4. FK — dictamen

El ejecutable eligió `ON DELETE CASCADE` (`user_id`) y `ON DELETE SET NULL` (`actor_id`)
cuando el canónico no los fijaba *en el paquete de normalización*. **El canónico sí los
fija en otro sitio**, y la auditoría lo encuentra:

| FK | semántica | clasificación | fuente |
|---|---|---|---|
| `notifications.user_id → profiles(id)` | `ON DELETE CASCADE` | **`CANONICAL_CONFIRMED`** | `SQL_SUPABASE_CONSOLIDADO_ORDENADO_2026.sql:376-386` define la tabla `public.notifications` con `user_id uuid not null references public.profiles(id) on delete cascade` (línea 378). Además la guarda §0b del paquete canónico **exige** que `notifications.user_id` tenga FK a `public.profiles` — y ese paquete llegó a `COMMIT`. |
| `notifications.actor_id → profiles(id)` | `ON DELETE SET NULL` | **`CANONICAL_CONFIRMED`** | Doble: el esquema consolidado la define igual (línea 379, `actor_id uuid references public.profiles(id) on delete set null`) y el propio paquete de normalización la crea en §1d (`V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql:205-210`, `notifications_actor_id_fkey … on delete set null`). |

**La convención del esquema es explícita y sin excepciones**, medida sobre el
consolidado: **66** FK hacia `profiles(id)` con `ON DELETE CASCADE`, **14** con
`ON DELETE SET NULL`, **0** sin `ON DELETE`. El reparto no es casual:

- columnas de **propiedad** → `CASCADE`: `user_id`, `author_id`, `sender_id`, `owner_id`,
  `blocker_id`, `reporter_id`, `moderator_id`, `follower_id`, …
- columnas de **referencia / actor** → `SET NULL`: `actor_id`, `created_by`,
  `last_message_sender_id`, `reported_user_id`, `target_user_id`, `resolved_by`,
  `revoked_by`, `assigned_to`, `in_private_with`, `supabase_user_id`.

`notifications.user_id` es propiedad; `notifications.actor_id` es actor. La elección del
bootstrap cae exactamente en la convención, no la inventa.

**Conclusión: `D-QA-2` no requiere decisión del owner.** Ambas quedan
`CANONICAL_CONFIRMED`. No se modifica el ejecutable (instrucción del gate) y **no hace
falta**: el bootstrap ya declara esas dos semánticas.

Una diferencia menor, registrada para que no sorprenda: el canónico añade la FK de
`actor_id` como `NOT VALID` y la valida después; el bootstrap la declara `VALID` desde el
principio. El estado final es el mismo; la tabla está vacía por guarda.

**Lo que este dictamen no cubre:** la sección 10 mide la convención **instalada en QA**.
Si QA no tiene tablas con FK a `profiles` más allá de `profiles` misma, esa sección saldrá
corta y el dictamen se sostiene sólo sobre el canónico. No es un problema: la autoridad la
tiene el canónico, y la medición es corroboración.

---

## 5. Validación local (medida, no afirmada)

PostgreSQL 17.11 desechable, cuatro bases, cluster destruido al terminar. Nada de esto
tocó QA ni Production.

| base | forma | QUERY A / B | resultado |
|---|---|---|---|
| `pf_empty` | sin nada | A | 52 filas, sin error. Veredicto: `BLOCKED`, `predicted_total_failures = 5` |
| `pf_qa` | **perfil del recon de QA**: `profiles`, `opin_posts`, `private_messages`; sin `conversation_members` ni `user_preferences` | A | 53 filas. `private_message_producer = BLOCKED · falta conversation_members` · `preferences_functions = BLOCKED_NO_SUBSTRATE` · `predicted = 5` |
| `pf_qa2` | lo anterior + `conversations`, `conversation_members` (canónica), `user_preferences` (canónica, RLS, policy `user_preferences_own_all`, grants) | A | 68 filas. Ambos `READY`, `predicted_total_failures = 0`. Grants: `authenticated` con `SELECT/INSERT/UPDATE/DELETE`; owner omitido; 1 policy |
| `pf_prod` | forma de Production: `notifications` normalizada + `read` + `notification_type`, 3 funciones de notificaciones, una sobrecarga y una firma distinta | A | `notifications_shape = PRODUCTION_SHAPE`, con los dos avisos `warn_*` activos |
| `pf_prod` | ídem | B | 14 filas: 2 `SIGNATURE_MATCH`, 1 `SIGNATURE_DIFFERS` (`notifications_unread_count(text)`, que el canónico declara sin argumentos), 10 `ABSENT_IN_PRODUCTION`, 1 `NOT_IN_CANONICAL`, 1 `OVERLOAD_IN_PRODUCTION` |

Lo que esto demuestra y lo que no:

- **Demuestra** que las dos sentencias se parsean y ejecutan en PG 17.11, que no fallan
  con tablas ausentes, que distinguen `MISSING` de `TABLE_ABSENT`, que leen ACL y
  policies reales, que ordenan con decimales coherentes, y que QUERY B distingue las
  cuatro situaciones de `status` (una quinta, la sobrecarga, se forzó a propósito).
- **No demuestra** nada sobre el catálogo real de QA ni de Production. Los valores de
  `conversation_members`/`user_preferences` en QA siguen siendo **desconocidos**: por eso
  existe este artefacto.

---

## 6. Qué falta y qué no resuelve

**Pendiente de ejecución del owner:**

1. **QUERY A en QA** → decide `D-QA-1` (`conversation_members`, `user_preferences`) y
   dice si R6 podrá dar `failures = 0` o si hay que asumir 1 o 5 fallos honestos.
2. **QUERY B en Production** → enumera las funciones. Hoy el recon agregado dice **11**
   frente a **13** canónicas; esta consulta dice **cuáles** faltan o cuáles son extra.
   Sin ella, el manifest no puede cerrar `PR-2`.

**No resuelve, y no debe fingir que resuelve:**

- las **20 columnas** de Production más allá de confirmar que `read` y
  `notification_type` existen: el desglose completo no es el objetivo de este preflight;
- el estado de **filas** en Production (`NO DATA ROWS` es deliberado);
- si la segunda policy (`user_preferences.user_preferences_own_all`) pertenece a una
  tabla, no a `notifications` — el recon del owner ya la identificó así, y este preflight
  **no la reabre**;
- el md5 canónico de cada función, que sólo existirá cuando se genere desde el canónico;
- la ejecución de la reconciliación: **`V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql`
  sigue sin autorización**, y no se toca hasta que vuelvan estos resultados.

---

## 7. Cómo se leerá el resultado

| si QUERY A dice… | entonces |
|---|---|
| `2.2 conversation_members = ABSENT` y `2.3 user_preferences = ABSENT` | `predicted_total_failures = 5`; reconciliar QA **no** la certifica. Decisión del owner: traer esas dos tablas con su propio paquete, o aceptar certificación parcial |
| `11.0 = READY` y `11.1 = READY` | `predicted_total_failures = 0`; el ejecutable + R6 deberían cerrar `99_OVERALL · failures · 0 · PASS` |
| `1.4 = PRODUCTION_SHAPE` | el bloque se pegó en Production: **no continuar**, es sólo lectura, no ha pasado nada, pero el destino es el equivocado |

| si QUERY B dice… | entonces |
|---|---|
| 13 × `SIGNATURE_MATCH` | las 13 están; el «11» del recon era un artefacto del filtro. `PR-2` se cierra como `RECON_UNDERCOUNT` |
| 2 × `ABSENT_IN_PRODUCTION` | faltan objetos canónicos en Production: `PR-2 = CANONICAL_OBJECTS_MISSING` y el manifest lo registra como deuda, no como promoción |
| alguna `SIGNATURE_DIFFERS` u `OVERLOAD` | hay deriva de definición; se resuelve con el paquete canónico, nunca a mano |

---

## 8. Registro de artefactos

| artefacto | clase | estado |
|---|---|---|
| `V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1.sql` | `READ_ONLY_PREFLIGHT` | preparado · `beb605f7…` · 518 líneas |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` | `QA_EXECUTABLE` | **sin cambios** · `c71cf466…` · 1046 líneas · no autorizado |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` | `READ_ONLY_VERIFIER` | vigente · `9ebc20b7…` · no ejecutado |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_AFTER_PROD_ACCIDENT_R1.md` | informe | actualizado con las identificaciones del recon |

Ninguna ejecución contra QA ni Production. Ninguna mutación. Ningún rollback.
