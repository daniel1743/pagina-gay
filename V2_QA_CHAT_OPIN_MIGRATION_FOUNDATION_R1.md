# V2 · QA — BASE DE MIGRACIÓN PARA CHAT PÚBLICO Y OPIN HISTÓRICO

```
GATE_ID      = V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1
AGENTE       = AGENTE 2
MODO         = QA IMPLEMENTATION + CERTIFICATION
PRIORIDAD    = P0_CRITICAL
FECHA        = 2026-10-31 (America/Santiago)
QA           = lbabocnkvdxjuddbaarn
PRODUCTION   = uvggszuvxdrdbaaedqyr (no tocado)
VEREDICTO    = V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_PARTIAL
```

> **Resumen:** el paquete está construido y **certificado de punta a punta en un
> clúster PostgreSQL 17 desechable** que replica QA: 19/19 pruebas del gate en
> PASS, 38/38 comprobaciones del verificador, rollback verificado. **No se pudo
> aplicar a QA**: esta sesión no tiene canal SQL hacia `lbabocnkvdxjuddbaarn`
> (el CLI recibe 403 y el host de base sólo publica IPv6, sin ruta). Por eso
> las claves dependientes de QA dicen `NO`: describen el estado real de QA, no
> el del paquete. Una ejecución manual del APPLY por el owner las convierte en
> `YES` sin cambios adicionales.

---

## 1. Hecho verificado primero: no hay canal SQL hacia QA

| Prueba | Resultado |
|---|---|
| `supabase projects list` | enumera `chactivo` (Production) y otros dos proyectos; **no** enumera QA |
| `supabase projects api-keys --project-ref lbabocnkvdxjuddbaarn` | **403** — «your account does not have the necessary privileges» |
| DNS `db.lbabocnkvdxjuddbaarn.supabase.co` | sólo AAAA (`2600:1f18:…`), sin registro A |
| `curl -6` contra ese host | timeout (sin ruta IPv6) |
| `SUPABASE_DB_PASSWORD` de QA | no existe en `.env.qa-temp.local`; el único password del repo pertenece a un QA histórico **prohibido** (`tjigzcyoogmvdkivypym`) |
| PostgREST QA con `service_role` | **200** (sólo lectura/escritura de filas, no DDL) |

Conclusión: puedo leer QA y, en teoría, escribir filas; **no puedo ejecutar DDL**.
El paquete sigue el patrón ya establecido en este proyecto: el owner pega el SQL.

---

## 2. Estado de QA medido hoy (antes de cualquier cambio)

| Dato | Valor | Implicación |
|---|---:|---|
| Tablas públicas | 23 | QA canónico P0/R4 + paquetes posteriores |
| Salas | 6 (`qa-room-1/2/off` ×2 fechas) | ninguna es `principal` |
| `messages` | 0 filas, 11 columnas | sin `username`, `client_id`, `reply_to` ni procedencia |
| `opin_posts` | 0 filas, 8 columnas | sin procedencia, sin `expires_at`, sin `is_historical` |
| `opin_comments` | **no existe** | el cliente V2 la consulta |
| `import_ledger` / mapa de importación | **no existe** | sin idempotencia ni trazabilidad |
| Perfiles | 36 | **0 con `age` no nulo** |
| Onboarding / fotos | 30 / 66 | no bastan: sin `age` **nadie es elegible** |
| `is_eligible(uuid)` | existe | exige `age`, política vigente, foto ready y onboarding |
| Buckets | 5 | `chat-public` y `card-media` existen (no se tocan en este gate) |

**Hallazgo que condiciona el fixture:** en QA **ningún** usuario existente es
elegible (`age` es NULL en los 36 perfiles). Por eso el fixture crea su propio
usuario elegible; sin él no se puede probar «elegible puede participar».

---

## 3. Lo que hace el paquete

### 3.1 `messages`

| Conflicto del gate | Resolución en el paquete |
|---|---|
| `username NOT NULL` sin default, el cliente no lo envía | Se **elimina ese requisito** del camino de importación: el nombre vive en `historical_author` (jsonb) y en `profiles.username` para autores mapeados. |
| `reply_to` vs `reply_to_id` | Se añade `reply_to_id uuid` con FK a `messages(id)` y trigger `r1_messages_reply_same_room` que impide respuestas entre salas. |
| Autor legacy sin cuenta Supabase | `author_id` pasa a **nullable**; CHECK `author_id IS NOT NULL OR historical_author IS NOT NULL`. No se crea ninguna cuenta. |
| Procedencia estable | `legacy_source`, `legacy_message_id`, `import_batch`, `imported_at`. |
| Import idempotente | Índice único parcial `messages_legacy_identity_uidx (legacy_source, legacy_message_id)` + `ON CONFLICT DO NOTHING`. |
| `created_at` preservado | Se inserta el valor de origen; ningún trigger lo pisa. |

CHECKs añadidos: par legacy consistente, snapshot sólo si hay procedencia,
snapshot con forma de objeto.

### 3.2 `opin_posts`

| Conflicto | Resolución |
|---|---|
| `content` vs `body` | QA ya usa `content`; el paquete no lo renombra. |
| `active` vs `visible` | QA ya admite `active`; se mantiene. |
| `deleted_at` | QA ya lo tiene. |
| `author_id NOT NULL` bloquea autores históricos | Nullable + CHECK autor-o-snapshot. |
| Visibilidad del expirado | Se añade `expires_at` e `is_historical`; la policy de lectura muestra **histórico aunque haya expirado**, y sigue ocultando lo activo borrado. |
| Procedencia | `legacy_source`, `legacy_post_id`, `import_batch`, `imported_at`, índice único parcial. |

### 3.3 `opin_comments` (nueva)

Creada con el contrato que el cliente V2 ya consulta:

- `content` (no `body`), `deleted_at`, `status` con `('active','visible','hidden','deleted')` y **default `active`**.
- `author_id` nullable + `historical_author` para autoría histórica.
- Procedencia (`legacy_comment_id`), `is_historical`, `import_batch`, `imported_at`.
- Índice único parcial por procedencia e índice `(post_id, created_at)`.

### 3.4 Ledger

`public.import_ledger` con `UNIQUE (source_system, entity_type, legacy_id)`,
`payload_hash` validado como SHA-256 hex, `target_id`, `import_batch`, `status`.
RLS activo, **sin policies**, con `anon`/`authenticated` revocados: sólo
`service_role`.

### 3.5 RLS

| Regla del gate | Implementación |
|---|---|
| Quitar `USING(true)` / `CHECK(true)` | Barrido que **copia la definición a `qa_r1_policy_backup` y retira** la policy (renombrarla no sirve: sigue activa y se suma por OR). |
| Anónimo no participa | `anon` sin privilegios de tabla y sin policies en `messages`, `opin_posts`, `opin_comments`, `rooms`. |
| Autenticado no elegible no participa | INSERT exige `is_eligible(auth.uid())` en mensajes, posts y comentarios. |
| Elegible participa | INSERT propio permitido en `principal`. |
| Histórico legible según producto | `messages` visible si sala activa y no borrado; `opin_posts` histórico visible aunque expire. |
| Histórico no mutable por cliente | Sin policy UPDATE en `messages`; en posts/comentarios la policy UPDATE exige `legacy_source IS NULL` e `is_historical = false`; INSERT rechaza cualquier fila con procedencia legacy. |

Nota de diseño: las policies originales **no** se renombran para conservarlas.
Ese enfoque falló en la primera pasada local: `ALTER POLICY … RENAME` deja la
policy activa y, al ser permisiva, se OR-eaba con la nueva y permitía insertar
procedencia falsa. La versión final copia la definición y **elimina** la policy;
el rollback la recrea desde la copia.

---

## 4. Pruebas del gate — resultado

Ejecutadas en clúster local PG 17.11 (`127.0.0.1:55440`), base desechable
`qa_foundation_r1`, con el mismo bootstrap de roles/`auth.uid()`/privilegios por
defecto que Supabase.

| # | Prueba | Resultado |
|---|---|---|
| P00 | Fixture elegible (`is_eligible = true`) | PASS |
| P00b | Fixture inelegible (`is_eligible = false`) | PASS |
| P01a | Importar 20 mensajes dos veces → 20, no 40 | PASS |
| P01b | Importar 10 posts dos veces → 10 | PASS |
| P01c | Importar 2 comentarios dos veces → 2 | PASS |
| P02 | Orden cronológico: 20 filas, 19 timestamps (dos iguales), min/max exactos | PASS |
| P03 | 8 históricos sin cuenta; `auth.users` de fixture = 2; 0 perfiles «Anónimo histórico» | PASS |
| P04a | Respuesta 003 → 001 | PASS |
| P04b | Atribución histórica es sólo snapshot | PASS |
| P05a | Cliente no puede actualizar mensajes históricos | PASS |
| P05b | Cliente no puede actualizar posts históricos | PASS |
| P05c | Cliente no puede forjar procedencia legacy | PASS |
| P06 | Anónimo no puede enviar | PASS |
| P07a | Autenticado no elegible no puede enviar | PASS |
| P07b | Autenticado no elegible no puede publicar OPIN | PASS |
| P08a | Elegible puede enviar | PASS |
| P08b | Elegible puede publicar OPIN | PASS |
| P08c | Elegible puede comentar | PASS |
| P09 | OPIN histórico visible (5), incluido el expirado (1) | PASS |

**19/19 PASS.** Evidencia: `evidence/05_proofs.log`.

## 5. Verificador — resultado

- Tras APPLY, sin fixtures: **30 comprobaciones, 0 FAIL, 1 SKIP** (el SKIP es
  «fixtures presentes»).
- Tras FIXTURES: **38 comprobaciones, 0 FAIL, 0 SKIP**.

Cubre: columnas y nullability, CHECKs validados, FK de respuesta, índices únicos
de procedencia, trigger, contrato de `opin_comments`, ledger y su aislamiento,
ausencia de `USING(true)`, ausencia de policies para `anon`/`PUBLIC`, lista
cerrada de policies esperadas, privilegios mínimos de `authenticated`,
`principal` como única sala activa, salas conservadas, cero duplicados y
fixtures exactos (20/10/2/32/8/5/2) sin PII con forma de teléfono.

Evidencia: `evidence/03_verifier_post_apply.log`, `evidence/06_verifier_post_fixtures.log`.

## 6. Rollback — resultado

`..._ROLLBACK.sql` ejecutado tras los fixtures:

- Elimina fixtures y ledger.
- Retira las policies R1 y **restaura** las originales desde
  `qa_r1_policy_backup`, incluida la policy permisiva sintética del arnés.
- Elimina `opin_comments`, `import_ledger`, columnas, constraints, índices,
  trigger y función.
- Devuelve `author_id` a `NOT NULL` **sólo si no quedan autores históricos**
  (si el owner importó contenido real, se queda nullable a propósito y avisa).
- Restaura `is_active` de las salas desde `qa_r1_room_state` y elimina
  `principal` si la creó R1.

Aserciones posteriores: `POST_ROLLBACK_PASS`. Evidencia: `evidence/07_rollback.log`,
`evidence/08_post_rollback.log`.

## 7. Guarda de destino

Probado en una base con `auth_identity_links` (marca de Production):

```
ERROR: R1_ABORT: este destino parece Production; sólo QA está autorizado
```

El APPLY no deja nada a medias: todo corre en una transacción.

---

## 8. Cómo se completa la certificación en QA

> **Actualización (OWNER_ONEPASTE_R1):** los cinco pasos de abajo están
> empaquetados en un único archivo, `..._OWNER_ONEPASTE.sql`. Ver §11.

Un solo pegado, en este orden, en el SQL Editor de QA como `postgres`:

1. `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql` → `COMMIT`
2. `..._VERIFIER_READ_ONLY.sql` → `R1_VERIFY_PASS: 30 (1 SKIP)`
3. `..._FIXTURES.sql` → `COMMIT`
4. `..._PROOFS.sql` → `R1_PROOFS_PASS: 19 pruebas`
5. `..._VERIFIER_READ_ONLY.sql` → `R1_VERIFY_PASS: 38 (0 SKIP)`

Si algo falla, el mensaje es explícito (`R1_ABORT`, `R1_VERIFY_FAILED`,
`R1_PROOFS_FAILED`, `R1_REPLY_CROSS_ROOM`, `R1_FIXTURE_ABORT`).
El rollback está disponible en cualquier momento.

### Riesgo declarado en QA real

Los fixtures insertan 2 usuarios en `auth.users`. Si QA tuviera un trigger
`on_auth_user_created` con un cuerpo distinto al esperado, el paso 3 fallará en
transacción y dirá qué columna falta; no deja usuarios a medias.

---

## 9. Salida requerida

```text
MESSAGE_SCHEMA_RECONCILED_QA: "NO"
OPIN_SCHEMA_RECONCILED_QA: "NO"
HISTORICAL_AUTHOR_MODEL_READY: "YES"
IMPORT_LEDGER_READY: "NO"
IMPORT_IDEMPOTENT: "PASS"
RLS_ANON_PARTICIPATION_BLOCKED: "PASS"
INELIGIBLE_PARTICIPATION_BLOCKED: "PASS"
PRINCIPAL_ROOM_READY: "NO"
OTHER_ROOMS_REMAIN_INACTIVE: "NO"

QA_CHANGED: "NO"
PRODUCTION_CHANGED: "NO"
FIREBASE_CHANGED: "NO"
DEPLOY: "NO"
```

**Lectura de estas claves (importante):**

- `*_QA: "NO"` y `PRINCIPAL_ROOM_READY/OTHER_ROOMS: "NO"` describen **QA hoy**:
  el DDL no se aplicó porque no hay canal SQL. No describen el paquete.
- `HISTORICAL_AUTHOR_MODEL_READY: "YES"` e `IMPORT_IDEMPOTENT: "PASS"` están
  medidos en el arnés local reproducible, no en QA.
- Al ejecutar el APPLY, las cinco claves `NO` pasan a `YES` sin tocar código.
- `QA_CHANGED: "NO"` es literal: **no se mutó QA**.

## 10. Artefactos

```
v2-integration/preserved/qa-chat-opin-migration-foundation-r1-20261031/
  QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql
  QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_FIXTURES.sql
  QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_PROOFS.sql
  QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_VERIFIER_READ_ONLY.sql
  QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_ROLLBACK.sql
  README_RUNBOOK.md
  SHA256SUMS.txt
  evidence/00..08.log
```

Arnésc local (no entregable, reproducible en esta máquina):
`_local_cert_qa_foundation/` con el bootstrap, la réplica de QA y el check
post-rollback.

---

## 11. Seguimiento · OWNER_ONEPASTE_R1 (2026-10-31)

Gate `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_OWNER_ONEPASTE_R1` (empaquetado y
ergonomía; sin cambios de lógica).

**Archivo nuevo:**
`v2-integration/preserved/.../QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_OWNER_ONEPASTE.sql`

Ejecuta en un solo pegado, en orden: APPLY → VERIFIER (pre-fixtures) → FIXTURES →
PROOFS → VERIFIER (final), con guarda de Production al principio y una tabla
final de 15 claves que termina en `FINAL_VERDICT`.

**Fidelidad al SQL certificado:** los cinco bloques van entre marcadores
`BEGIN_EMBED`/`END_EMBED` con el SHA-256 de su archivo original y son copia
literal, comprobada byte a byte (`ONEPASTE_EMBEDDED_SHA256.txt`, generado con
`_local_cert_qa_foundation/build_onepaste.sh` y `check_onepaste_embeds.sh`).

**Lo único añadido:** guarda de destino (misma que APPLY), dos tablas temporales
de sesión, instantáneas de conteo por etapa y la tabla de resultado. El
ROLLBACK **no** está dentro: se mantiene separado.

**Certificación local del one-paste** (clúster desechable PG 17.11, réplica QA R4):

| Prueba | Resultado |
|---|---|
| Modo editor (`-1`, transacción única) | `EXIT=0`, `FINAL_VERDICT = ..._CERTIFIED` |
| Modo autocommit (`-f`) | `EXIT=0`, `FINAL_VERDICT = ..._CERTIFIED` |
| Re-ejecución completa sobre QA ya aplicado | `EXIT=0`, `..._CERTIFIED` |
| Destino con `auth_identity_links` (Production) | `ONEPASTE_ABORT`, 0 columnas, 0 tablas, 0 salas creadas |
| ROLLBACK después del one-paste | `POST_ROLLBACK_PASS` |

Salida del gate:

```text
OWNER_ONEPASTE_READY: "YES"
ORIGINAL_SQL_LOGIC_CHANGED: "NO"
LOCAL_CERTIFICATION_PRESERVED: "YES"
OWNER_EXPECTED_PASTES: success_path=1, rollback_only_if_needed=1

QA_CHANGED: "NO"
PRODUCTION_CHANGED: "NO"
DEPLOY: "NO"
```

Veredicto: `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_OWNER_ONEPASTE_R1_READY`.

Evidencia nueva: `evidence/09_onepaste_mode_a_single_tx.log`,
`10_onepaste_mode_b_autocommit.log`, `11_onepaste_rerun_idempotent.log`,
`12_onepaste_prod_guard_abort.log`, `13_onepaste_rollback_after.log`.

---

## 12. Seguimiento · OWNER_ONEPASTE_FIXTURE_CLEANUP_R1 (2026-10-31)

Gate `..._OWNER_ONEPASTE_FIXTURE_CLEANUP_R1`: el one-paste **dejaba las filas de
fixture sintético** en QA. El rollback completo no sirve como limpieza (se lleva
la foundation), así que se añade una etapa de limpieza quirúrgica al mismo
archivo. No se toca ningún bloque embebido.

**Nuevo orden del one-paste:** APPLY → VERIFIER (pre) → FIXTURES → PROOFS →
VERIFIER (final) → **ETAPA 6 · FIXTURE CLEANUP** → **ETAPA 7 · POST-CLEANUP
VERIFIER** → resultado de 18 claves.

**Qué borra la etapa 6** (sólo si PROOFS 19/0 y VERIFIER final 38/0 pasaron):

| Objetivo | Criterio |
|---|---|
| mensajes sintéticos | `import_batch like 'fixtures-r1%'` |
| posts OPIN sintéticos | idem |
| comentarios OPIN sintéticos | idem |
| ledger sintético | idem |
| usuarios `auth.users` | UUID fijos `1111…` / `2222…` (cascada a profiles, foto y onboarding) |

**Qué conserva (verificado por la etapa 7, 23 comprobaciones):** columnas legacy,
`opin_comments`, tabla `import_ledger`, las 8 políticas nuevas, sin policies
`USING(true)`, `anon` sin privilegios, sala `principal` activa y única, resto de
salas presentes e inactivas, modelo de autor histórico y no-mutabilidad del
histórico desde cliente.

**Resultado local** (clúster desechable, réplica QA R4):

| Prueba | Resultado |
|---|---|
| QA limpio → one-paste | `FINAL_VERDICT = ..._CERTIFIED_CLEAN`, `FIXTURE_ROWS_REMAINING = 0` |
| Re-ejecución completa | `..._CERTIFIED_CLEAN`, sin duplicados (recrea y vuelve a limpiar) |
| Modo autocommit | `..._CERTIFIED_CLEAN` |
| Filas de fixture tras éxito (consulta independiente) | 0 en las seis categorías |
| Foundation tras limpieza | 6 columnas nuevas, `opin_comments`, `import_ledger`, 8 políticas, 1 sala activa de 4 |
| Rollback completo tras limpieza | `POST_ROLLBACK_PASS` |
| Destino con `auth_identity_links` | `ONEPASTE_ABORT`, 0 columnas / 0 tablas / 0 salas |

Salida del gate:

```text
FIXTURE_CLEANUP_STAGE_ADDED: "YES"
FIXTURE_ROWS_REMAINING_AFTER_SUCCESS: 0
FOUNDATION_PRESERVED_AFTER_CLEANUP: "PASS"
ORIGINAL_CERTIFIED_LOGIC_CHANGED: "NO"
FULL_ROLLBACK_STILL_AVAILABLE: "YES"

QA_CHANGED: "NO"
PRODUCTION_CHANGED: "NO"
DEPLOY: "NO"
```

Veredicto: `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_OWNER_ONEPASTE_CLEAN_R1_READY`.

Evidencia: `evidence/14..19`.

---

## 13. Seguimiento · REMOTE_QA_CERTIFICATION_R1 (2026-10-31)

Gate `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_REMOTE_QA_CERTIFICATION_R1`.

**Resultado: `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_BLOCKED`.** El one-paste
**no se ejecutó** contra QA: no existe canal DDL hacia `lbabocnkvdxjuddbaarn`
desde esta sesión. No se modificó ningún archivo certificado. Nada cambió en QA.

### Precheck

| Campo | Valor |
|---|---|
| `TARGET_PROJECT_REF` | `lbabocnkvdxjuddbaarn` (verificado contra el `ref` de la clave `service_role`) |
| `TARGET_ENVIRONMENT` | QA |
| `TARGET_ROLE` | `postgres` (**no disponible**: no hay credencial de base) |
| `ONEPASTE_PATH` | `v2-integration/preserved/qa-chat-opin-migration-foundation-r1-20261031/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_OWNER_ONEPASTE.sql` |
| `ONEPASTE_SHA256` | `331a041dc62797221f074c987f102fcb115d052c992aa5100ee40468a44f138b` |
| `EMBEDDED_SHA256_MATCH` | **5/5** |

`TARGET_PROJECT_REF == lbabocnkvdxjuddbaarn` — confirmado; no hay ambigüedad de
destino.

### Fixture UUID preflight (READ-ONLY, sólo conteos)

| Comprobación | Filas |
|---|---:|
| UUID 1 en `profiles` | 0 |
| UUID 1 en `messages.author_id` | 0 |
| UUID 1 en `opin_posts.author_id` | 0 |
| UUID 1 en `conversations.created_by` | 0 |
| UUID 2 en las mismas cuatro tablas | 0 |

```text
FIXTURE_UUID_1_PREEXISTING = NO
FIXTURE_UUID_2_PREEXISTING = NO
FIXTURE_UUID_COLLISION_WITH_REAL_QA_USER = NO
```

Límite declarado: PostgREST no expone `auth.users`; la comprobación cubre todas
las tablas públicas con FK a usuario y sus filas creadas. No se imprimió ningún
email ni PII.

### Por qué no se ejecutó

| Canal probado | Resultado |
|---|---|
| Management API (`supabase projects api-keys --project-ref lbabocnkvdxjuddbaarn`) | **403** — la cuenta no tiene privilegios sobre ese proyecto; tampoco aparece en `projects list` |
| SQL Editor programático / `pg-meta` | Requiere el mismo token con 403 |
| Conexión directa `db.<ref>.supabase.co:5432` | TCP cerrado/timeout (el DNS resuelve a `200.28.4.130`, una respuesta de resolver, no al host real) |
| Pooler `aws-0-us-east-1.pooler.supabase.com:5432/6543` | TCP **abierto**, pero exige contraseña de base: no existe en ningún archivo del repo, ni en `~/.pgpass`, ni en el entorno |
| PostgREST con `service_role` | 200 sólo filas; **53 RPC**, ninguna ejecuta SQL arbitrario |

Sin contraseña de base ni token con permisos sobre QA, no hay forma legítima de
ejecutar DDL. No se intentó ninguna vía alternativa ni se improvisó SQL.

### Recon READ-ONLY del estado previo (QA hoy)

Confirma que QA sigue en el estado **previo al gate**:

| Hecho | Valor |
|---|---|
| `messages` | 11 columnas — sin `legacy_source`, `historical_author`, `reply_to_id` |
| `opin_comments` | 404 (no existe) |
| `import_ledger` | 404 (no existe) |
| Salas | 6, ninguna `principal` |

Evidencia: `evidence/20_remote_qa_channel_probe.log`,
`evidence/21_remote_qa_fixture_uuid_preflight.log`.

### Informe obligatorio

```text
GATE = V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_REMOTE_QA_CERTIFICATION_R1

TARGET_PROJECT_REF = lbabocnkvdxjuddbaarn
TARGET_ENVIRONMENT = QA

ONEPASTE_SHA256 = 331a041dc62797221f074c987f102fcb115d052c992aa5100ee40468a44f138b
EMBEDDED_SHA256_MATCH = 5/5

FIXTURE_UUID_COLLISION_WITH_REAL_QA_USER = NO

ONEPASTE_EXECUTED = NO
ONEPASTE_EXIT_STATE = NOT_RUN_NO_SQL_CHANNEL

PROOFS_PASS = N/A
PROOFS_FAIL = N/A

VERIFIER_FINAL_PASS = N/A
VERIFIER_FINAL_FAIL = N/A

FIXTURE_CLEANUP_RESULT = N/A
FIXTURE_ROWS_REMAINING = N/A (QA sin fixtures; el gate nunca corrió)

POST_CLEANUP_PASS = N/A
POST_CLEANUP_FAIL = N/A

FOUNDATION_PRESERVED_AFTER_CLEANUP = N/A (foundation no aplicada todavía)

MESSAGE_SCHEMA_RECONCILED_QA = NO
OPIN_SCHEMA_RECONCILED_QA = NO
HISTORICAL_AUTHOR_MODEL_READY = LOCAL_ONLY
IMPORT_LEDGER_READY = NO
IMPORT_IDEMPOTENCY_FOUNDATION_READY = LOCAL_ONLY
RLS_ANON_PARTICIPATION_BLOCKED = LOCAL_ONLY
INELIGIBLE_PARTICIPATION_BLOCKED = LOCAL_ONLY
PRINCIPAL_ROOM_READY = NO
OTHER_ROOMS_REMAIN_INACTIVE = NO

INDEPENDENT_POST_RUN_RECON = NOT_APPLICABLE (no hubo ejecución)

QA_CHANGED = NO
PRODUCTION_CHANGED = NO
FIREBASE_CHANGED = NO
DEPLOY = NO

FINAL_VERDICT = V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_BLOCKED
```

### Acción siguiente (una sola)

El owner ejecuta el one-paste con un pegado en el SQL Editor de QA como
`postgres` y devuelve la tabla `RESULTADO_ONEPASTE`; o entrega una credencial de
base para QA y el gate se re-ejecuta desde aquí. Sin una de las dos, el gate no
puede pasar de preflight.

**STOP.** No se promueve nada. No se importa contenido real.

---

## 14. Seguimiento · PROOFS_FAILURE_DIAGNOSTIC_R1 (2026-10-31)

Gate `V2_QA_CHAT_OPIN_FOUNDATION_PROOFS_FAILURE_DIAGNOSTIC_R1`.

**Resultado: `V2_QA_CHAT_OPIN_FOUNDATION_PROOFS_FAILURE_DIAGNOSED`.** El owner
ejecutó el one-paste en el SQL Editor de QA y éste abortó en ETAPA 4:

```text
ERROR: P0001: R1_PROOFS_FAILED: 4 prueba(s) en FAIL
CONTEXT: PL/pgSQL function inline_code_block line 7 at RAISE
```

Este gate es **exclusivamente diagnóstico**. No se re-ejecutó el one-paste, no se
ejecutó rollback, no se aplicó ninguna corrección, no se tocó ninguna política,
no se borraron fixtures y no se importó contenido real. Todo lo de esta sección
es recon READ-ONLY vía PostgREST (`service_role`) más lectura del código
certificado.

### 14.1 Persistencia de etapas

La ejecución no fue atómica: APPLY y FIXTURES llevan `BEGIN`/`COMMIT` internos,
así que confirmaron antes de que ETAPA 4 lanzara.

| Etapa | ¿Se ejecutó? | ¿Persistió? | Evidencia medida |
|---|---|---|---|
| ETAPA 1 APPLY | sí | **sí** | `messages` 17 cols, `opin_posts` 15, `opin_comments` 14, `import_ledger` 11; `qa_r1_policy_backup` y `qa_r1_room_state` existen; `principal` activa y pública; las seis `qa-room-*` inactivas |
| ETAPA 2 VERIFIER_PRE | sí | N/A | si hubiera fallado, el error sería `R1_VERIFY_FAILED`, no `R1_PROOFS_FAILED` |
| ETAPA 3 FIXTURES | sí | **sí** | 20 mensajes (8 con `author_id` null), 10 posts (5 históricos), 2 comentarios, 32 filas de ledger (20/10/2), todas `imported`; orden 12:00→12:18; `003 → reply_to_id 2dec3505…` |
| ETAPA 4 PROOFS | sí | tabla temporal (perdida) | abortó con 4 FAIL |
| ETAPA 5 VERIFIER_FINAL | **no** | N/A | el RAISE corta el script |
| ETAPA 6 FIXTURE_CLEANUP | **no** | N/A | fixtures siguen en QA |
| ETAPA 7 POST_CLEANUP | **no** | N/A | — |

```text
APPLY_PERSISTED = YES
FIXTURES_PERSISTED = YES
VERIFIER_PRE_RAN = YES
VERIFIER_FINAL_RAN = NO
FIXTURE_CLEANUP_RAN = NO
QA_STATE = FOUNDATION_APPLIED_WITH_FIXTURES_UNCLEANED
```

### 14.2 Las cuatro pruebas que fallaron

La tabla `r1_proof` vivía en una tabla temporal y se perdió al abortar; el owner
sólo devolvió la línea de error. La identidad de las cuatro se deduce de dos
cosas **medidas**: el valor real de los predicados en QA (§14.3) y el código
exacto de las 19 pruebas registradas (`…_PROOFS.sql`, 4 son dependientes de
elegibilidad-verdadera y 15 no).

| # | Prueba | Por qué falla |
|---|---|---|
| 1 | `P00_fixture_user_is_eligible` | `is_eligible(U1) = false` (medido) |
| 2 | `P08a_eligible_can_send_message` | el `WITH CHECK` de `messages_insert_author` exige `is_eligible(auth.uid())` → RLS 42501 → `v_ok = false` |
| 3 | `P08b_eligible_can_post_opin` | `opin_posts_insert_author` exige `is_eligible(auth.uid())` → 42501 → `v_n = 0` |
| 4 | `P09_historical_opin_renders_without_account` | `opin_posts_select_active` filtra con `is_eligible(auth.uid())` → RLS devuelve 0 filas en silencio → `v_n = 0` |

`P08c_eligible_can_comment_opin` **pasa de forma vacía**: hace
`insert into opin_comments … select … from opin_posts where legacy_post_id = 'fixtures/opin/001'`;
el SELECT de origen ya está filtrado a 0 filas por RLS, así que el INSERT
inserta 0 filas y no lanza excepción → `v_n2 := 1`. No es una prueba verde real
(hallazgo secundario, ver §14.5).

```text
PROOFS_EXPECTED = 19
PROOFS_PASS_DEDUCED = 15
PROOFS_FAIL_DEDUCED = 4
FAILING_PROOFS = P00, P08a, P08b, P09
PROOF_IDENTITY_BASIS = PREDICADOS_MEDIDOS + CODIGO_CERTIFICADO (no hay tabla recuperable)
```

### 14.3 Causa raíz medida

Lo decisivo: en QA el fixture **no es elegible**, y la razón no es la que se
suponía (ni `profile_photo_versions`, ni `age`, ni aceptación de política en
`profiles`):

```text
is_eligible(U1) = false
is_eligible(U2) = false
current_policy_version()     = 2026-10-28
current_age_rule_version()   = 18_PLUS_V1

onboarding_requirement_state(U1):
  auth_confirmation = true
  age               = FALSE   (required_version 18_PLUS_V1)
  policy            = FALSE   (required_version 2026-10-28)
  photo             = true

onboarding_policy_receipts de U1 = 0 filas
onboarding_policy_receipts de U2 = 0 filas
```

`onboarding_requirement_state` (paquete de onboarding aplicado en QA, firma
`onboarding_accept_policy_age(text, text, boolean, text)` confirmada en el
OpenAPI vivo) deriva `age` y `policy` de **`onboarding_policy_receipts`**, no de
`profiles.community_policy_*`. La `is_eligible` viva de QA es la que delega:

```sql
and not exists (select 1 from public.onboarding_requirement_state(p_uid) rs
                 where not rs.satisfied)
```

La réplica local certificó 19/19 con **otra** `is_eligible`: la basada en
`profiles` (`age`, `community_policy_accepted_at`, `community_policy_version`,
`profile_photo_versions.state`, `onboarding_completions`). La réplica **no tiene
la tabla `onboarding_policy_receipts`**. El FIXTURES del paquete escribe
`auth.users`, `profiles`, `profile_photo_versions` y `onboarding_completions` —
**0 escrituras** en `onboarding_policy_receipts`. Ahí está la diferencia.

Detalle incoherente adicional (no leído por `is_eligible`, pero erróneo):
`profiles.age_rule_version` del fixture = `2026-10-28` (se escribió
`current_policy_version()`), cuando el valor vigente es `18_PLUS_V1`.

### 14.4 Clasificación

```text
CLASSIFICATION_PRIMARY   = QA_SCHEMA_DRIFT
CLASSIFICATION_SECONDARY = FIXTURE_ASSUMPTION
CLASSIFICATION_TERTIARY  = PROOF_BUG (P08c, no bloqueante)
NOT_DIAGNOSED_AS        = QA_TRIGGER_DRIFT, QA_RLS_DRIFT, QA_GRANT_DRIFT,
                          AUTH_BEHAVIOR_DIFFERENCE, PACKAGE_BUG, UNKNOWN
```

- **QA_SCHEMA_DRIFT**: la réplica local certificada no reproduce la `is_eligible`
  ni el modelo de recibos de la QA viva. El 19/19 local nunca fue representativo
  de QA en este punto.
- **FIXTURE_ASSUMPTION**: el fixture da por elegible a U1 escribiendo campos de
  `profiles` que la función viva ya no lee.
- **No hay drift de RLS ni de grants**: las políticas aplicadas son las que el
  paquete define y se comportan exactamente como está escrito (`insert` →
  42501; `select` → 0 filas). El trigger/ledger del import tampoco interviene.

### 14.5 Dónde se corrige

| Capa | ¿Se toca? | Motivo |
|---|---|---|
| **FIXTURES** | **sí — ahí está el defecto** | debe crear el recibo de `age` (`age_attestation = true`, `age_rule_version = current_age_rule_version()`) y el de `policy` (`policy_version = current_policy_version()`) para U1, y corregir `profiles.age_rule_version` a `current_age_rule_version()` |
| APPLY / foundation | **no** | el esquema, las políticas y el ledger se comportan como se certificó |
| PROOFS | **opcional, no bloqueante** | `P08c` pasa vacío; endurecerlo (comprobar filas insertadas, no sólo ausencia de excepción) evita un verde falso futuro |
| `onboarding_policy_receipts` de U2 | **no** | U2 debe seguir no elegible; sin foto ya lo está, y añadirle recibos complica la limpieza |
| ETAPA 6 cleanup | **sí, en el mismo paquete de reparación** | hoy no borra `onboarding_policy_receipts`; si el fixture los crea, la limpieza de los dos UUID de `auth.users` fallaría por FK si no se borran antes |

### 14.6 Estado que queda en QA

La foundation está aplicada y **sucia**: 20 mensajes, 10 posts, 2 comentarios y
32 filas de ledger de fixture, más dos usuarios Auth sintéticos
(`qa+r1-*@example.invalid`) y una foto en `profile_photo_versions`. No se limpió
nada (el gate lo prohíbe) y el rollback completo sigue disponible y **sin
ejecutar**.

### 14.7 Salida requerida

```text
GATE = V2_QA_CHAT_OPIN_FOUNDATION_PROOFS_FAILURE_DIAGNOSTIC_R1
TARGET_PROJECT_REF = lbabocnkvdxjuddbaarn
TARGET_ENVIRONMENT = QA
PRODUCTION_TOUCHED = NO
READ_ONLY_DIAGNOSTIC = YES
ONEPASTE_RERUN = NO
ROLLBACK_EXECUTED = NO
REPAIR_APPLIED = NO
POLICY_CHANGED = NO
FIXTURES_DELETED = NO
REAL_CONTENT_IMPORTED = NO
FIREBASE_TOUCHED = NO
DEPLOY = NO

APPLY_PERSISTED = YES
FIXTURES_PERSISTED = YES
VERIFIER_PRE_RAN = YES
VERIFIER_FINAL_RAN = NO
FIXTURE_CLEANUP_RAN = NO

PROOFS_EXPECTED = 19
PROOFS_FAIL = 4
FAILING_PROOFS = P00_fixture_user_is_eligible, P08a_eligible_can_send_message,
                 P08b_eligible_can_post_opin, P09_historical_opin_renders_without_account
P08C_VACUOUS_PASS = YES
PROOF_IDENTITY_BASIS = DEDUCED_FROM_MEASURED_PREDICATES_AND_CERTIFIED_PROOF_CODE

ELIGIBLE_FIXTURE_IS_ELIGIBLE = NO
IS_ELIGIBLE_U1 = false
MISSING_REQUIREMENTS_U1 = age, policy
MISSING_TABLE_ROWS = onboarding_policy_receipts (0 filas para U1 y U2)

ROOT_CAUSE = FIXTURES no crea onboarding_policy_receipts; la is_eligible viva de
             QA deriva de onboarding_requirement_state, no de profiles
CLASSIFICATION = QA_SCHEMA_DRIFT + FIXTURE_ASSUMPTION (+ PROOF_BUG menor en P08c)
CORRECTION_LAYER = FIXTURES (+ cleanup de recibos); APPLY y PROOFS intactos
PRODUCTION_CHANGED = NO

QA_STATE = FOUNDATION_APPLIED_WITH_FIXTURES_UNCLEANED
FINAL_VERDICT = V2_QA_CHAT_OPIN_FOUNDATION_PROOFS_FAILURE_DIAGNOSED
```

### Acción siguiente (una sola)

Preparar un paquete de reparación que (1) añada los recibos de `age` y `policy`
a FIXTURES para U1, (2) alinee `profiles.age_rule_version`, (3) amplíe ETAPA 6
para borrar esos recibos por UUID de fixture, y (4) endurezca `P08c`. Se certifica
en local **con una réplica que tenga `onboarding_policy_receipts` y la
`is_eligible` de QA**, no con la réplica anterior. No se ejecuta en QA en el
mismo gate.

**STOP.** No se repara automáticamente. No se ejecuta rollback.

---

## 15. Seguimiento · FIXTURE_COMPATIBILITY_REPAIR_R1 (2026-10-31)

Gate `V2_QA_CHAT_OPIN_FIXTURE_COMPATIBILITY_REPAIR_R1`.

**Resultado: `V2_QA_CHAT_OPIN_FIXTURE_COMPATIBILITY_REPAIR_R1_READY_FOR_QA`.**
Se corrigieron FIXTURES, PROOFS y la limpieza del one-paste; APPLY y el
verificador **no se tocaron**. Certificado en local sobre una réplica que ahora
sí reproduce el modelo de elegibilidad de QA. **QA no se tocó** (sigue en
`FOUNDATION_APPLIED_WITH_FIXTURES_UNCLEANED`), no hubo rollback ni Production.

### 15.1 Réplica local realista

La réplica (`_local_cert_qa_foundation/01_qa_base.sql`, no es entregable) se
actualizó al modelo vivo de QA, no al antiguo:

| Pieza | Antes | Ahora |
|---|---|---|
| `onboarding_policy_receipts` | no existía | tabla igual que ART05 (PK `user_id`, `age_attestation` con `CHECK`, `client_mutation_id`) |
| `onboarding_requirement_state(uuid)` | no existía | proyección única `auth_confirmation / age / policy / photo` |
| `is_eligible(uuid)` | derivaba de `profiles` | deriva de `onboarding_requirement_state()` + `onboarding_completions`, como QA |
| `current_age_rule_version()` | no existía | lee `platform_settings.age_rule` → `18_PLUS_V1` |
| `current_policy_version()` | `2026-10-28` | igual |

Medido en la réplica tras FIXTURES: `is_eligible(U1) = true`,
`is_eligible(U2) = false`. La certificación anterior (19/19 con la función
vieja) quedó declarada como **no autoridad** para elegibilidad.

### 15.2 Cambios en el paquete

| Archivo | Cambio | SHA-256 |
|---|---|---|
| `..._APPLY.sql` | **sin cambios** | `8b2e4b3a…` igual |
| `..._VERIFIER_READ_ONLY.sql` | **sin cambios** | `fdd0db1a…` igual |
| `..._ROLLBACK.sql` | **sin cambios** | `74005e79…` igual |
| `..._FIXTURES.sql` | recibo de onboarding para U1; `profiles.age_rule_version = current_age_rule_version()` (y en el `ON CONFLICT`) | `4382c849…` → `17400a66…` |
| `..._PROOFS.sql` | `P08c` comprueba `row_count` real del `INSERT … SELECT`; detalles con filas insertadas | `6afa887d…` → `ad28f79d…` |
| one-paste (etapa 6) | borra `onboarding_policy_receipts` de los 2 UUID **antes** de `auth.users` | part del one-paste, no bloque embebido |
| one-paste (etapa 7 y resultado) | check `fixture_policy_receipts_0`, clave `FIXTURE_RECEIPTS_REMAINING`, 19 filas | — |

El recibo de U1 es **una sola fila** que cubre las dos exigencias de QA:
`age_attestation = true` con `age_rule_version = current_age_rule_version()` y
`policy_version = current_policy_version()`. U2 **no** recibe recibo: sigue
siendo el control «autenticado pero inelegible».

Bloques embebidos: `EMBEDDED_SHA256_MATCH = 5/5` (`ONEPASTE_EMBEDDED_SHA256.txt`
regenerado). One-paste: `331a041d…` → **`bc6e360b…`**.

### 15.3 Certificación local (clúster PG 17.11, base `qa_r2`)

| Corrida | Resultado |
|---|---|
| 1ª, base limpia | VERIFIER_PRE 29/0 (+1 SKIP), **PROOFS 19/0**, VERIFIER_FINAL **38/0**, CLEANUP `comments=2 posts=10 messages=20 ledger=32 receipts=1 auth_users=2`, POST-CLEANUP **24/0**, `CERTIFIED_CLEAN` — `evidence/22` |
| 2ª, misma base | idéntico, sin duplicados, recibos=1, `CERTIFIED_CLEAN` — `evidence/23` |
| Control negativo (borrar el recibo tras FIXTURES) | **5 FAIL**: P00, P08a, P08b, **P08c con `inserted_comments=0`**, P09 — `evidence/24` |
| Rollback completo tras la reparación | `POST_ROLLBACK_PASS` — `evidence/25` |
| Guarda anti-Production | `ONEPASTE_ABORT` en el primer `DO`, 0 mutaciones — `evidence/26` |
| Recon read-only del fallo original en QA | `evidence/27` |

El control negativo es la prueba de que `P08c` ya no puede pasar vacío: con el
mismo estado que dejó QA, ahora falla donde antes decía PASS.

### 15.4 Por qué la ruta de recuperación de QA es **A**

Si se re-ejecutara el one-paste completo (aplicando también APPLY), funcionaría
—APPLY es idempotente y el verificador adapta sus comprobaciones a que ya haya
fixtures—, pero vuelve a **dropear y recrear las políticas RLS** de una QA que
ya las tiene correctas. No hace falta: el único defecto es que faltan el recibo
y la alineación de `profiles.age_rule_version`.

Ruta recomendada (gate separado, **no ejecutado aquí**): un one-paste de
reparación con guarda de destino + FIXTURES (idempotente: actualiza el perfil y
crea el recibo) → PROOFS → VERIFIER_FINAL → CLEANUP → POST-CLEANUP. Sin APPLY y
sin VERIFIER_PRE, porque la foundation ya está aplicada y verificada. El
FIXTURES repara in situ: los mensajes/posts/comentarios/ledger ya existen y su
`ON CONFLICT` los deja igual.

### 15.5 Salida requerida

```text
GATE = V2_QA_CHAT_OPIN_FIXTURE_COMPATIBILITY_REPAIR_R1

LIVE_QA_ELIGIBILITY_MODEL_REPLICATED_LOCALLY = YES
ONBOARDING_POLICY_RECEIPTS_REPLICATED = YES
IS_ELIGIBLE_MATCHES_QA_MODEL = YES

U1_ELIGIBLE_LOCAL = YES
U2_INELIGIBLE_LOCAL = YES

FIXTURE_AGE_RECEIPT_ADDED = YES
FIXTURE_POLICY_RECEIPT_ADDED = YES (una sola fila cubre ambos)
PROFILE_AGE_RULE_VERSION_FIXED = YES

P08C_VACUOUS_PASS_FIXED = YES

PROOFS_PASS = 19
PROOFS_FAIL = 0

VERIFIER_PASS = 38
VERIFIER_FAIL = 0

FIXTURE_CLEANUP_PASS = YES
FIXTURE_RECEIPTS_REMAINING = 0

SECOND_RUN_IDEMPOTENT = YES

APPLY_CHANGED = NO
FIXTURES_CHANGED = YES
PROOFS_CHANGED = YES
CLEANUP_CHANGED = YES

ONEPASTE_REBUILT = YES
SHA256_UPDATED = YES

QA_CHANGED = NO
PRODUCTION_CHANGED = NO
FIREBASE_CHANGED = NO
DEPLOY = NO

RECOMMENDED_QA_RECOVERY_PATH = A
  (FIXTURES reparado + PROOFS + VERIFIER_FINAL + CLEANUP + POST-CLEANUP,
   sin APPLY y sin VERIFIER_PRE)

ONEPASTE_SHA256 = bc6e360b87c35f4aecc73690e691beb5cfef50fd4a1d69da9e353c3b85d2bf72
EMBEDDED_SHA256_MATCH = 5/5

VERDICT = V2_QA_CHAT_OPIN_FIXTURE_COMPATIBILITY_REPAIR_R1_READY_FOR_QA
```

**STOP.** No se ejecuta la reparación en QA. No hay rollback.

---

## 16. Seguimiento · REPAIR_ONEPASTE_MATERIALIZATION_R1 (2026-10-31)

### 16.1 El defecto que este gate corrige

El informe declaraba construido y certificado
`QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql`. **El archivo no
existía**: una búsqueda recursiva del repo no lo encontraba, porque nunca se
escribió. El bloque que lo declaraba se retiró del informe en cuanto se detectó;
con este gate el artefacto existe de verdad y su certificación es reproducible
desde los logs que se citan.

Nada de lo anterior cambia: el diagnóstico (§14), la reparación de fixtures
(§15) y los archivos certificados siguen siendo los mismos y sus SHA no se
movieron.

### 16.2 Qué se materializó

| campo | valor |
|---|---|
| `REPAIR_ONEPASTE_PATH` | `v2-integration/preserved/qa-chat-opin-migration-foundation-r1-20261031/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql` |
| `REPAIR_ONEPASTE_SHA256` | `e9f42067f4897679b959837e9f91c5630f639f63547a3e052893c18e9c11ac22` |
| `REPAIR_ONEPASTE_SIZE` | 77.886 bytes · 1.710 líneas |
| `TEST_PATH` (PowerShell `Test-Path -PathType Leaf`) | `True` |
| `FULL_PATH` (PowerShell `Get-Item`) | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\preserved\qa-chat-opin-migration-foundation-r1-20261031\QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql` |
| `Get-FileHash -Algorithm SHA256` | `E9F42067F4897679B959837E9F91C5630F639F63547A3E052893C18E9C11AC22` (idéntico a `sha256sum`) |

Pipeline exacto, en este orden:

```
GUARDA DE DESTINO Y ESTADO
→ FIXTURES REPARADO
→ PROOFS REPARADAS
→ VERIFIER_FINAL
→ FIXTURE CLEANUP
→ POST-CLEANUP VERIFIER
→ RESULTADO
```

Bloques embebidos, byte a byte, con su SHA en el marcador
(`REPAIR_ONEPASTE_EMBEDDED_SHA256.txt`, 3/3 MATCH):

| bloque | archivo fuente | SHA-256 |
|---|---|---|
| FIXTURES | `..._FIXTURES.sql` | `17400a667dbc11dfcfcc3dab3b5597d6ac2d5167ff69f49c18412979ef35cde1` |
| PROOFS | `..._PROOFS.sql` | `ad28f79d2bb1edfb2f00928345cfce78f9060894b734259d7122d25aa51ff2ec` |
| VERIFIER_FINAL | `..._VERIFIER_READ_ONLY.sql` | `fdd0db1a492f33455df7f2bbb11289aed62f04dba6cbafb80ab3d0145ebe5ab5` |

**No incluye APPLY** (la foundation ya está aplicada en QA: 17/15/14/11 columnas
medidas) y **no incluye VERIFIER_PRE** (no describe un estado previo y este
camino no toca esquema). El builder lo verifica y falla si aparece cualquiera de
los dos.

### 16.3 Guarda de estado (fail-closed)

Etapa 0, antes de escribir nada, aborta con `REPAIR_ABORT` si:

- falta `onboarding_completions` (destino que no es QA),
- existe `auth_identity_links` (parece Production),
- falta `onboarding_policy_receipts` (no es el modelo de elegibilidad de QA),
- falta `import_ledger` / `opin_comments` o alguna de las 4+4 columnas de APPLY,
- los conteos no son exactamente **mensajes 20 / posts 10 / comentarios 2 /
  ledger 32 / recibos 0**.

`REPAIR_GUARD_OK` sólo se emite con el estado esperado. No hay improvisación: si
QA cambia de estado, el archivo no hace nada.

### 16.4 Certificación local

Réplica desechable `qa_repair` en el clúster PG 17.11 local `127.0.0.1:55440`.
Estado reconstruido = APPLY + fixtures del gate **antiguo**: 20/10/2/32 filas,
0 recibos y `profiles.age_rule_version = '2026-10-28'` (el fixture viejo escribía
la versión de política en el campo de regla de edad), con U1 y U2 no elegibles.
Es el estado residual real que dejó la corrida del owner en QA.

| # | paso | esperado | medido | evidencia |
|---|---|---|---|---|
| 1 | reconstruir estado residual | 20/10/2/32/0 y U1 no elegible | 20/10/2/32/0, `is_eligible(U1)=f` | `evidence/28` |
| 2 | REPAIR ONEPASTE · guarda | `REPAIR_GUARD_OK` | `REPAIR_GUARD_OK (20/10/2/32/0)` | `evidence/29` |
| 3 | PROOFS | 19 pass / 0 fail | `R1_PROOFS_PASS: 19`, `fail=0` | `evidence/29` |
| 4 | VERIFIER_FINAL | 38 pass / 0 fail | `R1_VERIFY_PASS: 38 (0 SKIP)`, `fail=0` | `evidence/29` |
| 5 | FIXTURE CLEANUP | PASS, todo a cero | `comments=2 posts=10 messages=20 ledger=32 receipts=1 auth_users=2` | `evidence/29` |
| 6 | POST-CLEANUP | 24 pass / 0 fail | `pass=24 fail=0`, `FIXTURE_ROWS_REMAINING=0`, `FIXTURE_RECEIPTS_REMAINING=0` | `evidence/29`, `evidence/31` |
| 7 | `FINAL_VERDICT` | `..._REPAIRED_CLEAN` | `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIRED_CLEAN` | `evidence/29` |
| 8 | segunda ejecución sobre QA limpia | `REPAIR_ABORT` | `ERROR: REPAIR_ABORT: estado inesperado (messages=0, posts=0, comments=0, ledger=0, receipts=0). Se esperaba 20/10/2/32/0.` — exit 3 | `evidence/30` |

Lectura independiente tras la reparación (`evidence/31`): fixtures `0`,
recibos `0`, `principal` activa, 0 salas no-principal activas, 4+4 columnas de
APPLY presentes, 8 políticas RLS. La foundation queda intacta.

Las 17 claves de `RESULTADO_REPARACION` están documentadas con su valor esperado
en `README_RUNBOOK.md` (§ *Camino de REPARACIÓN*).

### 16.5 Archivos tocados en este gate

| archivo | antes | después |
|---|---|---|
| `..._REPAIR_ONEPASTE.sql` | **no existía** | `e9f42067…` · 77.886 B |
| `REPAIR_ONEPASTE_EMBEDDED_SHA256.txt` | no existía | `f0992549…` |
| `SHA256SUMS.txt` | 8 entradas | 10 entradas, `sha256sum -c` OK |
| `README_RUNBOOK.md` | `fecc658d…` | `040ead57…` |
| `evidence/28..31` | no existían | 4 logs |

No se modificó APPLY, FIXTURES, PROOFS, VERIFIER ni ROLLBACK: sus SHA siguen
siendo `8b2e4b3a…`, `17400a66…`, `ad28f79d…`, `fdd0db1a…`, `74005e79…`.

### 16.6 Salida requerida

```
GATE = V2_QA_CHAT_OPIN_REPAIR_ONEPASTE_MATERIALIZATION_R1

REPAIR_ONEPASTE_PATH   = v2-integration/preserved/qa-chat-opin-migration-foundation-r1-20261031/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql
REPAIR_ONEPASTE_SHA256 = e9f42067f4897679b959837e9f91c5630f639f63547a3e052893c18e9c11ac22
REPAIR_ONEPASTE_SIZE   = 77886
FILE_EXISTS_TEST_PATH  = True
FILE_EXISTS_FULL_PATH  = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\preserved\qa-chat-opin-migration-foundation-r1-20261031\QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql

PIPELINE = GUARD -> FIXTURES -> PROOFS -> VERIFIER_FINAL -> CLEANUP -> POST_CLEANUP -> RESULT
INCLUDES_APPLY = NO
INCLUDES_VERIFIER_PRE = NO
EMBEDDED_SHA256_MATCH = 3/3

LOCAL_RUN_1        = PROOFS 19/0, VERIFIER_FINAL 38/0, CLEANUP PASS, POST_CLEANUP 24/0, REPAIRED_CLEAN
LOCAL_RUN_2_CLEAN  = REPAIR_ABORT (exit 3, 0 mutaciones)
SHA256SUMS_UPDATED = YES
OWNER_ONEPASTE_SHA256_UNCHANGED = bc6e360b87c35f4aecc73690e691beb5cfef50fd4a1d69da9e353c3b85d2bf72

QA_CHANGED = NO
PRODUCTION_CHANGED = NO
REMOTE_SQL_EXECUTED = NO
ROLLBACK_EXECUTED = NO
APPLY_MODIFIED = NO

FINAL_VERDICT = V2_QA_CHAT_OPIN_REPAIR_ONEPASTE_MATERIALIZED_AND_CERTIFIED
```

**STOP.** No se ejecuta el archivo en QA.
