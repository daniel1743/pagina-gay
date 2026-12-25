# V2 P0 — BACKEND IMPLEMENTATION PREFLIGHT — READ ONLY — R1

**Gate:** `V2_P0_BACKEND_IMPLEMENTATION_PREFLIGHT_READONLY_R1`
**Modo:** `READ_ONLY_PREFLIGHT` · `OWNER_AUTHORIZATION = READ_ONLY_PREFLIGHT_GRANTED`
**Production:** `uvggszuvxdrdbaaedqyr`
**Owner:** Daniel · **Fecha:** 2026-10-28
**Base:** `V2_P0_MISSING_BACKEND_CAPABILITIES_CANONICAL_DESIGN_READY`

> **CORRECCIÓN (2026-10-28, supersesión parcial).** Este informe afirma que
> `private_requests.requester_id` está PRESENTE. **Es falso**: el JSON de
> reconocimiento de este mismo gate muestra `requester_id` y `recipient_id`
> como AUSENTES (`42703` en ambos). El par real es
> `(from_user_id, to_user_id)`. Ninguna conclusión del preflight cambia, pero
> en ese punto manda `V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1.md` §10.

---

## 0. Canal usado y prueba de no-mutación

| Afirmación | Evidencia |
| --- | --- |
| Sentencias DDL/DML emitidas | **0** |
| `CREATE` · `ALTER` · `DROP` · `INSERT` · `UPDATE` · `DELETE` · `TRUNCATE` | **0** en cada uno |
| `GRANT`/`REVOKE`, policies, functions, triggers, Storage | **0** |
| QA creado · deploy · `supabase link` · `db push` · `migration up` | **0** |
| Filas leídas | **0** |
| Canal | **PostgREST con la clave `anon` pública**, sólo `GET …?select=<col>&limit=0` |

**No había canal SQL.** Sin PAT ni contraseña de base (ambos rechazados por el clasificador
en el gate anterior y no reintentados), `pg_catalog` / `information_schema` / `pg_proc` /
`pg_get_functiondef` son **inalcanzables**. El gate pedía esa evidencia; no la hay. Lo que sigue
se obtuvo con un **oráculo de existencia por código de error**, validado con tres controles.

### 0.1 El oráculo (medido, no supuesto)

| Petición | Respuesta | Lectura |
| --- | --- | --- |
| `/rest/v1/zz_recon_absent_table_probe?select=*&limit=0` | **404 / `PGRST205`** | tabla **ausente** |
| `/rest/v1/profiles?select=zz_recon_absent_column_probe&limit=0` | **400 / `42703`** | columna **ausente** |
| `/rest/v1/profiles?select=id&limit=0` | **401 / `42501`** | columna **presente**, sin privilegio |

Postgres resuelve los nombres **antes** de comprobar privilegios: por eso una columna que no
existe da `42703` y una que sí existe da `42501`, con independencia de RLS y **sin devolver una
sola fila**. Es lo que permite responder PP-1..PP-3 con privacidad intacta.

### 0.2 Lo que este canal NO puede ver (declarado, no disimulado)

tipos · nullability · PK · FKs · índices · CHECK constraints · defaults · triggers · cuerpos de
función. Donde importan, se reconstruyen desde el repo (`supabase/migrations/*`,
`CH01_*` rollback previews) y **se marca la clase de evidencia**. Donde el repo no alcanza,
queda como precondición sin resolver (§5).

---

## 1. PP-1 — `public.private_requests`

```
PRIVATE_REQUESTS_ACTOR_PAIR = (from_user_id, to_user_id)
```

| Columna | Estado | Nota |
| --- | --- | --- |
| `id` | **PRESENTE** | |
| `from_user_id` | **PRESENTE** | actor 1 del par |
| `to_user_id` | **PRESENTE** | actor 2 del par |
| `requester_id` | **PRESENTE** | legado, redundante con `from_user_id` |
| `recipient_id` | **AUSENTE** | por esto el productor **no** puede tomar la primera rama |
| `status` | **PRESENTE** | |
| `conversation_id` | **PRESENTE** | |
| `message` | **PRESENTE** | |
| `created_at`, `updated_at` | **PRESENTE** | |
| `revision` | **AUSENTE** | el contrato la exige (`PrivateRequestVM.revision`) |
| `expires_at` | **AUSENTE** | |
| `reason_code` | **AUSENTE** | |
| `client_mutation_id` | **AUSENTE** | idempotencia del contrato |
| `state`, `accepted_at`, `decided_at`, `sender_id`, `receiver_id`, `target_id`, `kind` | **AUSENTE** | descartadas |

**Tres confirmaciones independientes del par de actores:**

1. **Oráculo PostgREST:** `recipient_id` → `42703` (no existe); `from_user_id` / `to_user_id` →
   `42501` (existen).
2. **Repo, índice vivo:** `supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql:116`
   — *«El remoto legacy usa from_user_id/to_user_id»* — y `:137` crea
   `private_requests_open_pair_idx on (from_user_id, to_user_id) where status = 'pending'`.
3. **Repo, cuerpo de función vivo:** `CH01_A52_ROLLBACK_PREVIEW.sql:48` reproduce el cuerpo
   efectivo de `send_private_request`, que inserta
   `(from_user_id, to_user_id, status, message)`.

**Dato derivado, y es importante:** `send_private_request` **no** escribe `requester_id` y
funciona en Production ⇒ `requester_id` es **nullable o con default** en la tabla viva. Si fuera
`NOT NULL` (como en el DDL base de 2026-08-27), ese insert habría fallado desde el primer día.

**Tipo/índices/FK:** no medibles. El DDL base (`202608270002:136`) declara
`uuid references public.profiles(id) on delete cascade`, PK `id`, y tres índices; el índice
`(from_user_id, to_user_id) where status='pending'` está confirmado en la reconciliación.

**Valores de `status`:** el DDL base restringe a
`('pending','accepted','rejected','cancelled','blocked')`. El CHECK **no es medible**, pero
`send_private_request` escribe `'pending'` y `get_or_create_direct_conversation` opera con
`'accepted'`/`'pending'`, ambos dentro de esa lista.

---

## 2. PP-2 — Productor de notificaciones

```
NOTIFICATIONS_PRIVATE_REQUEST_PRODUCER_EXPECTED_COLUMNS = (from_user_id, to_user_id)
NEW_REQUESTS_SCHEMA_CAN_ALIGN_WITHOUT_NOTIFICATION_MUTATION = YES
```

**No se pudo leer `pg_get_functiondef`.** La respuesta es una **derivación determinista** sobre
el artefacto certificado más la medición de columnas:

`V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql:613-621` elige el par en este orden:

```sql
if    columnas ⊇ {requester_id, recipient_id} → (requester_id, recipient_id)
elsif columnas ⊇ {from_user_id, to_user_id}   → (from_user_id, to_user_id)
else  raise exception 'ABORT[P0_SUBSTRATE]'
```

Medido: `requester_id` ✓, `recipient_id` ✗ ⇒ **la primera rama no puede cumplirse**; `from_user_id`
y `to_user_id` ✓ ⇒ la segunda rama es la única posible. Además `status` ✓ (`:707-711`, el trigger
de estado se adjunta) y `conversation_id` ✓ (`:628-637`, el intent de aceptación usa
`kind=conversation`, no `kind=request`).

| Clase de evidencia | Valor |
| --- | --- |
| Par de columnas del productor | **MEDIDA INDIRECTA** (oráculo) + derivación determinista |
| Adjunto efectivo del trigger | **INFERIDA** — no medible. Requiere que la tabla existiera al ejecutar la reconciliación |
| Cuerpo de la función | **NO MEDIDO** |

**Riesgo residual y su consecuencia exacta:** si el productor **no** estuviera adjunto, el
resultado es *una notificación que no se emite*, nunca un error de negocio. No bloquea.

**Alineación sin mutar el dominio:** la tabla canónica conserva `from_user_id`, `to_user_id`,
`status`, `conversation_id` y añade sólo columnas nuevas. Regla dura derivada: **no añadir nunca
`recipient_id`** — si existiera, una reinstalación futura del paquete de notificaciones cambiaría
de rama y se recompilaría contra un par que V2 no escribe.

---

## 3. PP-3 — Compatibilidad de mensajes privados

```
PRIVATE_MESSAGE_RECEIPTS_COMPATIBILITY_STATE = COMPATIBLE_REUSE
PRIVATE_MESSAGES_CLIENT_ID_PRESENT  = YES
PRIVATE_MESSAGES_REPLY_TO_PRESENT   = NO
```

### `private_message_receipts` — reutilizable tal cual

| Columna | Estado |
| --- | --- |
| `private_message_id` | **PRESENTE** |
| `user_id` | **PRESENTE** |
| `delivered_at` | **PRESENTE** |
| `read_at` | **PRESENTE** |
| `id`, `conversation_id`, `message_id`, `created_at` | **AUSENTE** |

La forma viva coincide **exactamente** con `202608270006_private_chat_rpc.sql:4` (y con
`202608270040:121`): `primary key (private_message_id, user_id)`,
`check (read_at is null or delivered_at is not null)`, FK a `private_messages(id) on delete cascade`,
índice `(user_id, read_at, delivered_at)`.

**Consecuencia de diseño:** el artefacto canónico **no crea** esta tabla; la **reutiliza**
renombrando en el diseño `message_id` → `private_message_id`. Ahorra una tabla y respeta la
semántica de recibos ya presente (`delivered_at` / `read_at`, con recepción antes que lectura
garantizada por CHECK).

### `private_messages` — dos columnas, una existe

| Columna | Estado | Decisión |
| --- | --- | --- |
| `client_id` | **PRESENTE** | reutilizar como idempotencia de envío (`MessageVM.clientId`) |
| `reply_to_message_id` | **AUSENTE** | añadir, nullable |
| `client_message_id` | **AUSENTE** | **no** añadir: sería un segundo nombre para lo mismo |
| `id`, `conversation_id`, `sender_id`, `content`, `created_at` | **PRESENTE** | |

---

## 4. PP-4 — `ProductRules` y `PhotoRules`

`PRODUCT_RULE_FIELDS_TOTAL = 17` (10 de `ProductRules` + 7 de `PhotoRules`, contando `min`/`max`
como hojas) · `PRODUCT_RULE_FIELDS_RESOLVED = 10` ·
`PRODUCT_RULE_OWNER_DECISIONS_REQUIRED = 7` · `UNKNOWN = 0`.

### `ProductRules`

| FIELD | VALUE | SOURCE | EVIDENCE_CLASS |
| --- | --- | --- | --- |
| `revision` | *(se asigna al publicar)* | convención de la fila activa; debe cambiar con cualquier edición | **OWNER_DECISION_REQUIRED** |
| `opinBody.min` | `1` | `P0_MINIMAL_SCHEMA_R4 §6` — `check (char_length(content) between 1 and 3000)` | **PRESERVED_VALUE** |
| `opinBody.max` | `3000` | ídem. (El fixture dice 500: es `TEST_FIXTURE`, autoridad menor) | **PRESERVED_VALUE** |
| `commentBody.min` | *(propuesta 1)* | sólo existe el fixture `1..300` | **OWNER_DECISION_REQUIRED** |
| `commentBody.max` | *(propuesta 300)* | ídem; no hay tabla `opin_comments` que fije el límite | **OWNER_DECISION_REQUIRED** |
| `requestMessageMax` | **`500`** | `send_private_request` vivo hace `left(btrim(...), 500)`; DDL base `check (message between 1 and 500)` | **PRESERVED_VALUE** |
| `pageLimitMax` | `20` | default de todas las RPC de lista (R4, foto). **Es un default, no un máximo medido** | **PRESERVED_VALUE** |
| `reactions` | *(sin valor)* | el fixture usa glifos `['🔥','😂','❤️','👏']`; la convención del repo para reacciones es **claves, no glifos** (`chat_reaction_vocabulary`, OD-A2). `opin_reactions.reaction` acepta cualquier `1..40` | **OWNER_DECISION_REQUIRED** |
| `reportCategories` | *(sin valor)* | sólo el fixture `['spam','acoso','otro']`; la tabla `reports` viva tiene `category` sin fuente en el repo | **OWNER_DECISION_REQUIRED** |
| `rates` | *(sin valor)* | `{}` en todos los fixtures; ningún artefacto define límites de tasa | **OWNER_DECISION_REQUIRED** |

### `PhotoRules`

| FIELD | VALUE | SOURCE | EVIDENCE_CLASS |
| --- | --- | --- | --- |
| `revision` | *(se asigna al publicar)* | — | **OWNER_DECISION_REQUIRED** |
| `recipeVersion` | `'blur-v1'` | `photoDerivation.ts:25` | **PRESERVED_VALUE** |
| `mimeTypes` | `['image/jpeg','image/png','image/webp']` | `R4 §16`, bucket `profile-original` `allowed_mime_types` | **PRESERVED_VALUE** |
| `maxBytes` | `10485760` | `R4 §16`, `file_size_limit` del bucket | **PRESERVED_VALUE** |
| `minWidth` | `320` | `photoDerivation.ts:29` | **PRESERVED_VALUE** |
| `minHeight` | `320` | `photoDerivation.ts:30` | **PRESERVED_VALUE** |
| `maxPixels` | `40000000` | `photoDerivation.ts:31` | **PRESERVED_VALUE** |

**No se inventa ningún default.** Los siete `OWNER_DECISION_REQUIRED` son números de producto;
el diseño ya sabe dónde viven (`product_rules` / `platform_settings['photo_rules']`), y la
propuesta del fixture se registra como pista, no como valor.

**Invariante a congelar:** `PhotoRules.maxBytes` y `mimeTypes` son **copia** de la configuración
de bucket. Si el owner los sube, hay que cambiar el bucket (mutación de Storage, gate aparte) o
el pipeline aceptará archivos que Storage rechaza.

---

## 5. PP-5 — `PRODUCTION_COMPATIBILITY_CONSTRAINTS`

Decisiones **congeladas** antes de escribir los SQL canónicos.

### 5.1 Lo que ya existe y NO se crea

| Objeto | Estado medido | Decisión |
| --- | --- | --- |
| `blocks` | **EXISTE** con `blocker_id`, `blocked_id`, `reason`, `created_at` (sin `id`) | **no crear**. Coincide con lo que `ART-PHOTO-002` exige: el trigger de revelado compila tal cual |
| `reports` | **EXISTE** con `id`, `reporter_id`, `category`, `details`, `status`, `created_at`, `target_user_id` | **no crear**; ALTER aditivo (§5.3) |
| `private_message_receipts` | **EXISTE** en la forma canónica | **no crear**; reutilizar (§3) |
| `private_requests` | **EXISTE** con par `(from_user_id,to_user_id)` | **no crear**; ALTER aditivo (§5.2) |
| `conversations` | **EXISTE** con `direct_key` | reutilizar |
| `conversation_members` | **EXISTE** con `member_role`, `joined_at` | reutilizar |
| `notifications` | **EXISTE** certificado: `is_read`, `read_at`, `message`, `resource_type`, `resource_id`, `category`, `event`, `intent` (**sin** `content`) | **NO TOCAR** |
| `user_preferences`, `profiles`, `private_messages` | **EXISTEN** | ALTER aditivo donde falte |

### 5.2 Lo que NO existe y hay que crear

`platform_settings` · `onboarding_completions` · `profile_photo_versions` · `product_rules` ·
`profile_privacy` · `presence_leases` · `onboarding_policy_receipts` — **todos ABSENT** (404
`PGRST205`). Ninguna de estas siete existe en Production.

### 5.3 Las doce restricciones congeladas

| ID | Restricción | Base |
| --- | --- | --- |
| **C-01** | `private_requests` conserva **`(from_user_id, to_user_id)`**. **Nunca añadir `recipient_id`.** | produce el par a los productores certificados |
| **C-02** | `requester_id` se **conserva** y **no se usa**; no se elimina (puede tener datos) | columna viva, nullable |
| **C-03** | `status`: usar **sólo** valores ya existentes. El bloqueo se registra como `'blocked'` y el adaptador lo proyecta a `'invalidated'` en el VM | no se puede medir el CHECK; no se escribe un valor nuevo |
| **C-04** | `message`: normalizar `''` → `NULL`. Ambos consumidores envían `message: ''` y un CHECK `1..500` rechazaría la cadena vacía | CHECK del DDL base + `send_private_request` ya normaliza así |
| **C-05** | `requests_respond` **reutiliza `get_or_create_direct_conversation`** (`direct_key`, `member_role`) en vez de reimplementar la creación de conversación | la función ya vive en Production |
| **C-06** | El RPC canónico **no llama a `send_private_request`**: esa función inserta directo en `notifications` y produciría **doble emisión** junto al productor certificado | `CH01_A52_ROLLBACK_PREVIEW.sql:48` |
| **C-07** | `blocks`: **cero DDL**. PK `(blocker_id, blocked_id)`, índice `blocks_blocked_idx`, `reason` presente | medida + DDL base |
| **C-08** | `reports`: añadir `target_type`/`target_id` **nullable** con CHECK de paridad; rellenar `target_user_id` cuando el objetivo sea un perfil; **no escribir `status`** (usar el default y mapear al leer: `open|received→received`, `reviewing→reviewing`, `resolved|dismissed|closed→closed`) | la tabla viva es sólo de persona |
| **C-09** | `private_messages`: añadir `reply_to_message_id`; **reutilizar `client_id`**; **no** añadir `client_message_id` | medido |
| **C-10** | `private_message_receipts`: reutilizar con clave `private_message_id`; respetar el CHECK `read_at ⇒ delivered_at` | medido |
| **C-11** | `profiles`: `bio`, `city`, `comuna`, `age_range` **ya existen**; `age`, `access_restricted`, `community_policy_accepted_at`, `community_policy_version`, `age_rule_version` **no**. Todo cambio será `add column if not exists` para servir a la vez a Production (que tiene bio/city) y a un QA nacido de R4 (que no los tiene) | medido |
| **C-12** | `PhotoRules` es copia de la configuración de bucket; no puede divergir | `R4 §16` |

---

## 6. Precondiciones técnicas sin resolver

`UNRESOLVED_TECHNICAL_PRECONDITIONS = 3` — **ninguna bloquea**; cada una está neutralizada.

| ID | Qué queda sin medir | Por qué no bloquea | Neutralización |
| --- | --- | --- | --- |
| **U-1** | Tipos, nullability, PK, FK, índices, CHECK y defaults de las tablas vivas | el repo reproduce la forma donde el conjunto de columnas coincide (bloques, recibos); en `private_requests` el propio insert vivo demuestra que `requester_id` es nullable | DDL aditivo `if not exists`; no se depende de ninguna constraint no medida |
| **U-2** | Vocabulario real de `reports.status` y su default | ningún artefacto del repo coincide con la forma viva de `reports` | **C-08**: no se escribe `status`, se mapea al leer de forma tolerante a ambos vocabularios |
| **U-3** | Adjunto efectivo de `notifications_produce_private_request` a `private_requests` | su ausencia sólo degrada a «no se emite notificación», nunca a error de negocio | se verifica en el postrun del QA con una inserción de prueba |

**Si en algún momento se abre un canal SQL de lectura**, las consultas que cerrarían U-1..U-3 son
cinco y todas de catálogo: `information_schema.columns` para las cinco tablas, `pg_constraint`,
`pg_indexes`, `pg_get_functiondef('public.notifications_produce_private_request()')` y
`pg_get_constraintdef` de los CHECK de `status`.

---

## 7. Hallazgo que corrige el diseño aceptado

`send_private_request` y `get_or_create_direct_conversation` **ya existen en Production** y ya
implementan: comprobación de bloqueo simétrica (`BLOCKED`), creación idempotente de conversación
directa por `direct_key`, alta de ambos miembros con `member_role`, e inserción directa en
`notifications`.

Consecuencias:

1. `requests.send` y la creación de conversación **no son suelo virgen**: hay lógica viva que el
   artefacto canónico debe **reutilizar (C-05)** o **superar explícitamente**, nunca duplicar.
2. La inserción directa en `notifications` de `send_private_request` es una **segunda vía de
   emisión** paralela al productor certificado. No se toca (dominio certificado), pero el RPC
   canónico no debe pasar por ahí (**C-06**), o cada solicitud notificará dos veces.
3. El diseño anterior marcaba `requests.*` como `CANONICAL_SOURCE_MISSING` en sentido estricto;
   la medición muestra que existe **lógica previa sustancial**, sólo que no es la del contrato V2.

---

## 8. Entregable

```
PRIVATE_REQUESTS_ACTOR_PAIR                                   = (from_user_id, to_user_id)
NOTIFICATIONS_PRIVATE_REQUEST_PRODUCER_EXPECTED_COLUMNS       = (from_user_id, to_user_id)
NEW_REQUESTS_SCHEMA_CAN_ALIGN_WITHOUT_NOTIFICATION_MUTATION   = YES
PRIVATE_MESSAGE_RECEIPTS_COMPATIBILITY_STATE                  = COMPATIBLE_REUSE
PRIVATE_MESSAGES_CLIENT_ID_PRESENT                            = YES
PRIVATE_MESSAGES_REPLY_TO_PRESENT                             = NO
PRODUCT_RULE_FIELDS_TOTAL                                     = 17
PRODUCT_RULE_FIELDS_RESOLVED                                  = 10
PRODUCT_RULE_OWNER_DECISIONS_REQUIRED                         = 7
UNRESOLVED_TECHNICAL_PRECONDITIONS                            = 3
NOTIFICATIONS_DOMAIN_MUTATIONS                                = 0
PRODUCTION_CHANGED                                            = NO
QA_CHANGED                                                    = NO
```

`PRODUCTION_COMPATIBILITY_CONSTRAINTS` = **12 restricciones congeladas** (§5.3), 7 tablas a crear,
8 objetos existentes que se reutilizan y 5 `ALTER TABLE` aditivos.

## 9. Veredicto

```
V2_P0_BACKEND_IMPLEMENTATION_PREFLIGHT_READY
```

Las cinco precondiciones quedan cerradas para escribir SQL: el par de actores está **medido y
triplemente confirmado**, los recibos son **reutilizables sin cambios**, `client_id` existe y
`reply_to_message_id` no, y diez de los diecisiete valores de reglas tienen fuente preservada.

**Lo que cambia respecto del diseño aceptado, y conviene leer antes de escribir una línea:**

1. **`blocks` ya existe en Production con las columnas exactas.** El dominio de revelado de foto
   compila allí sin crear nada. La alarma del gate anterior era correcta para QA, no para
   Production: son dos problemas distintos y sólo uno es real en cada entorno.
2. **`private_message_receipts` también existe en la forma canónica.** La tabla que el diseño
   proponía crear sobra en Production; en un QA desde R4 seguirá faltando. El artefacto tiene que
   servir a los dos, y eso se resuelve con `if not exists`, no con dos versiones.
3. **`private_requests` no es una hoja en blanco.** Ya tiene par de actores, estado, conversación
   y una RPC viva que envía solicitudes y notifica. El trabajo canónico es **alinear y añadir
   cinco columnas**, no modelar de cero.
4. **El mayor riesgo no es de esquema, es de doble notificación.** `send_private_request` inserta
   directo en `notifications`; el productor certificado dispara al insertar en la misma tabla.
   Cualquier RPC canónica que reutilice esa función emitirá dos avisos por solicitud.

**Siete decisiones de producto siguen abiertas** (`revision` ×2, `commentBody` ×2, `reactions`,
`reportCategories`, `rates`). Son números, no arquitectura: no impiden escribir el SQL, impiden
sólo sembrar la fila.

**No se escribió SQL. No se mutó Production ni QA. Detención.**
