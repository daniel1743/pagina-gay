# V2_P0_EXISTING_QA_DIFFERENTIAL_PREFLIGHT_R1

**Gate:** `V2_P0_EXISTING_QA_DIFFERENTIAL_PREFLIGHT_R1`
**Modo:** `READ_ONLY_LIVE_QA_RECON / DIFFERENTIAL_DESIGN / NO_DDL / NO_DML`
**Fecha de medición:** 2026-10-28
**Veredicto:** `V2_P0_EXISTING_QA_DIFFERENTIAL_READY_FOR_REVIEW`

> Objetivo del gate: *determinar exactamente qué partes del backend P0 ya existen en el QA
> canónico y qué partes faltan*, y entregar el diferencial SQL para auditoría **sin ejecutarlo**.
> No se ha reconstruido el QA, no se ha aplicado `P0_MINIMAL_SCHEMA_R4`, no se ha ejecutado
> ningún ART, no se ha reseteado nada, no se ha borrado ninguna tabla y no se ha tocado Production.

---

## 0. Campos mandados

| Campo | Valor |
|---|---|
| `QA_PROJECT_REF` | `lbabocnkvdxjuddbaarn` |
| `QA_CONNECTION_STATUS` | `OK` — PostgREST 200, Storage 200, Auth 200; la clave `service_role` declara `ref=lbabocnkvdxjuddbaarn` |
| `QA_SQL_EXECUTION_CHANNEL` | **`UNAVAILABLE`** |
| `QA_PUBLIC_TABLE_COUNT` | **13** (relaciones expuestas por PostgREST) |
| `TABLE_EDITOR_VS_POSTGREST_DELTA_CAUSE` | **`UNRESOLVED`** (4 causas descartadas, 3 hipótesis vivas, se cierra con el verifier) |
| `P0_OBJECTS_EXPECTED` | 20 tablas · 34 funciones · 18 policies · 2 triggers · 23 índices (los 2 índices de Notifications quedan fuera de alcance) |
| `P0_OBJECTS_PRESENT_COMPATIBLE` | **9 tablas** |
| `P0_OBJECTS_PRESENT_DIFFERENT` | **3 tablas** (5 columnas faltantes) |
| `P0_OBJECTS_ABSENT` | **8 tablas** |
| `P0_OBJECTS_UNKNOWN` | **4 funciones de trigger** (invisibles por API; las resuelve el verifier) + **4 relaciones sin identificar** si el conteo del Table Editor (17) fuera correcto |
| `ART01_DIFFERENTIAL_READY` … `ART08_DIFFERENTIAL_READY` | `YES` en los ocho |
| `QA_ART07_42702_RISK` | `NOT_APPLICABLE_IN_QA` — la función no existe en el QA, así que se crea con el pragma; el riesgo sigue abierto **sólo en Production** |
| `QA_PRIVATE_CHAT_COMPATIBILITY` | `COMPATIBLE_CON_ART08` (2 columnas + 1 tabla que aporta el propio ART08) |
| `NOTIFICATIONS_DOMAIN_MUTATIONS` | **`0`** |
| `PRODUCTION_CHANGED` | **`NO`** |
| `QA_CHANGED` | **`NO`** |
| Ref inválido usado en gates anteriores | `lbabocnkvdxjuddbaarn` queda clasificado `MALFORMED_PROJECT_REF / DO_NOT_USE` (21 caracteres; toda ref tiene 20) |

---

## 1. FASE 0 — Guardarraíl antes de conectar

```
$ node scripts/verify-chactivo-environments.mjs --target QA
OK QA_TARGET_OK ref=lbabocnkvdxjuddbaarn origen=.env.qa-temp.local:VITE_SUPABASE_URL
   canonical=lbabocnkvdxjuddbaarn
```

El guard aborta con `ABORT_WRONG_QA_PROJECT` / `ABORT_PRODUCTION_TARGET_FOR_QA` /
`ABORT_MALFORMED_PROJECT_REF` / `ABORT_LEGACY_QA_PROJECT`. Pasó con el destino declarado.
La ref de 21 caracteres **no se volvió a usar** en ninguna llamada de este gate.

Identidad de la clave, sin imprimirla: el payload del JWT de `SUPABASE_SERVICE_ROLE_KEY`
en `.env.qa-temp.local` lleva `ref = lbabocnkvdxjuddbaarn` y `role = service_role`.
La URL del mismo archivo es `https://lbabocnkvdxjuddbaarn.supabase.co`.

---

## 2. FASE 1 — Estado real del QA canónico

### 2.1 Medición en vivo (2026-10-28)

| Medición | Resultado | Canal |
|---|---|---|
| Tablas expuestas | **13** | `GET /rest/v1/` → `swagger 2.0`, 13 `definitions` |
| Rutas | 23 = 1 raíz + 13 relaciones + **9 RPC** | idem |
| Versión PostgREST / PostgreSQL | `14.18` | `info.version` |
| `QA_AUTH_STATUS` | **`OK`** — GoTrue `v2.197.0`, `GET /auth/v1/health` → 200 | Auth API |
| Buckets | **5** | `GET /storage/v1/bucket` → 200 |

Buckets, nombres exactos: `profile-original`, `profile-blurred`, `card-media`,
`chat-public`, `chat-private`.

Tablas (13): `baul_cards`, `conversation_members`, `conversations`, `messages`,
`notifications`, `onboarding_completions`, `opin_posts`, `platform_settings`,
`private_messages`, `profile_photo_versions`, `profiles`, `rooms`, `user_preferences`.

RPC expuestos (9): `current_policy_version`, `is_conversation_member`, `is_eligible`,
`notification_emit`, `notification_preferences_get`, `notification_preferences_update`,
`notifications_mark_all_read`, `notifications_mark_read`, `notifications_unread_count`.

### 2.2 Lo que esto demuestra

El conjunto de 13 tablas es exactamente **las 11 de R4 + `notifications` + `user_preferences`**.
R4 define 11 tablas y ninguna de las 8 que crean los ART. Es decir: **el QA canónico nació de R4
(y del sustrato de notificaciones), y R4 no debe volver a aplicarse** — abortaría con
`P0_ABORT: public.profiles ya existe`.

### 2.3 `TABLE_EDITOR_VS_POSTGREST_DELTA_CAUSE`

El owner describió «aproximadamente 17 tablas visibles en Table Editor». PostgREST expone 13.

Causas **descartadas** con evidencia:

| Candidata | Por qué se descarta |
|---|---|
| Funciones/RPC contadas como tablas | Las 9 rutas `/rpc/*` son rutas distintas y no entran en `definitions` |
| Duplicados o alias dentro de openapi | Los 13 nombres son 13 relaciones distintas, sin repetición |
| Relaciones de otro esquema | PostgREST sirve `public` con la clave usada; lo de otros esquemas no cuenta aquí |
| Objetos internos de PostgREST | No generan `definitions` |

Lo que la API **no permite** decidir, y por eso no se afirma: en esta versión de PostgREST
el OpenAPI llega **sin descripciones ni marca de `relkind`**, así que una tabla y una vista
publicada se ven igual. La distinción tabla/vista/PK-sin-PK **sólo** la resuelve el catálogo.

Hipótesis **vivas**, no verificables sin SQL:

1. **Relaciones sin clave primaria.** PostgREST omite de su OpenAPI las tablas sin PK (las considera
   no direccionables); el Table Editor, que lista por `pg_class`, sí las muestra. Encajaría con
   un delta de 4 relaciones heredadas de V1.
2. **Vistas o matviews** en `public` que el editor cuenta como «tablas» y PostgREST publica de otra
   forma.
3. **El conteo del owner era aproximado** («aproximadamente 17»), o el panel mostraba otro proyecto.

`TABLE_EDITOR_VS_POSTGREST_DELTA_CAUSE = UNRESOLVED`, y **no se especula más**: el verificador
entregado (§11.3) incluye un censo por `relkind` sobre `pg_class` de `public` que responde la
pregunta de forma definitiva la primera vez que se ejecute. Ninguna decisión de este gate depende
de ese dato: el diferencial se construye sobre los 20 objetos que los artefactos declaran, no sobre
un conteo.

### 2.4 `QA_SQL_EXECUTION_CHANNEL = UNAVAILABLE`

No hay canal SQL al QA canónico, y no se ha improvisado ninguno:

| Vía | Estado |
|---|---|
| `SUPABASE_DB_PASSWORD` del QA canónico | **No existe.** El único `SUPABASE_DB_PASSWORD` del repo está en `.env.qa.local.LEGACY_QA_DO_NOT_USE`, que apunta al QA retirado `tjigzcyoogmvdkivypym` (borrado, 404) |
| CLI `supabase` | El proyecto pertenece a **otra cuenta**: `403`. Además `supabase/.temp/project-ref` apunta a **`uvggszuvxdrdbaaedqyr` (Production)** — cualquier `db push` desde este repo iría a Production. **Aviso de seguridad, no se ha ejecutado nada** |
| Management API | Sin token de la cuenta propietaria |
| PostgREST | Sólo DML/RPC; no hay DDL |
| `psql` local v17 | Cliente disponible, **sin credenciales del QA remoto**. Sólo se ha usado el PostgreSQL local, y en este gate ni eso |

Consecuencia, tal como pedía el gate: los dos SQL se entregan **para que los ejecute el owner**
(pegándolos en el SQL Editor del proyecto QA), y ninguno se ha ejecutado en ningún entorno.

---

## 3. FASE 2 — Matriz objeto por objeto

Fuente: `QA_POSTGREST_OPENAPI_RAW.json` (evidencia cruda de la API) contra
`EXPECTED_OBJECTS.json` + `EXPECTED_TYPES.json` (extraídos de R4 y ART01–ART08).
Comparación **de columnas, tipos, NOT NULL** — no sólo de nombres.

### 3.1 Tablas

| Tabla | Estado | Detalle |
|---|---|---|
| `baul_cards` | `PRESENT_COMPATIBLE` | idéntica en columnas y tipos |
| `conversation_members` | `PRESENT_COMPATIBLE` | idem |
| `messages` | `PRESENT_COMPATIBLE` | idem |
| `notifications` | `PRESENT_COMPATIBLE` | 18 columnas; tipos verificados 18/18 contra la API |
| `onboarding_completions` | `PRESENT_COMPATIBLE` | idem |
| `opin_posts` | `PRESENT_COMPATIBLE` | idem |
| `platform_settings` | `PRESENT_COMPATIBLE` | idem |
| `profile_photo_versions` | `PRESENT_COMPATIBLE` | idem |
| `rooms` | `PRESENT_COMPATIBLE` | idem |
| `conversations` | `PRESENT_DIFFERENT` | falta `direct_key` (lo añade ART07) |
| `private_messages` | `PRESENT_DIFFERENT` | faltan `client_id`, `reply_to_message_id` (los añade ART08) |
| `profiles` | `PRESENT_DIFFERENT` | faltan `bio`, `city` (los añade ART06) |
| `product_rules` | `ABSENT` | ART01 |
| `blocks` | `ABSENT` | ART02 |
| `reports` | `ABSENT` | ART02 |
| `presence_leases` | `ABSENT` | ART04 |
| `onboarding_policy_receipts` | `ABSENT` | ART05 |
| `profile_privacy` | `ABSENT` | ART06 |
| `private_requests` | `ABSENT` | ART07 |
| `private_message_receipts` | `ABSENT` | ART08 |

`user_preferences` existe en el QA y no pertenece al inventario P0.

**Las 5 columnas que faltan las añaden los propios artefactos**, todas con
`add column if not exists`: ninguna requiere un ALTER escrito a mano.

### 3.2 Funciones

Inventario esperado: **34 funciones del dominio P0** (32 visibles al parser + 2 que ART07/ART08
crean mediante `execute $ddl$`, que un parser estático no ve) y 13 funciones más del dominio
Notifications, tratadas aparte (§7).

| Grupo | N |
|---|---|
| Ya presentes como RPC en el QA | **3** — `current_policy_version`, `is_conversation_member`, `is_eligible` |
| A crear o redefinir por el paquete | **33** (31 definidas por los ART + 2 dinámicas) |
| De las cuales se **redefinen** existentes | 2 — `current_policy_version` e `is_eligible` (`create or replace`) |
| De las cuales nacen nuevas | 31 |
| Fuera del paquete | 1 — `is_conversation_member`, sólo de R4, ya presente |
| Funciones de trigger (invisibles por API) | 4 — `core_protect_onboarding_fields`, `requests_invalidate_on_block`, `notifications_sync_read_state`, `notifications_writer_guard` |

Nota metodológica, para no vender evidencia de más: cuando una función no aparece como RPC se
clasifica `ABSENT_FROM_RPC`. Con `service_role` debería aparecer si tuviera `EXECUTE`, pero una
función puede no publicarse por otras razones. Por eso el verifier comprueba **la firma exacta con
`to_regprocedure`**, que es la prueba real.

### 3.3 Policies, triggers e índices

- **Policies:** 18 únicas del dominio P0 — las 14 de R4 ya existen; los ART aportan 4 nuevas
  (`blocks_select_own`, `reports_select_own`, `profile_privacy_own_read`,
  `private_requests_participant_read`) y recrean `onboarding_completions_own_read`.
  Tratamiento: `KEEP` de las 14 + `ADD_POLICY` de las 4.
- **Triggers:** 2 del paquete — `profiles_protect_onboarding_fields` (ART05) y
  `requests_invalidate_on_block_trg` (ART07, sobre `blocks`). Ninguno existe hoy en el QA.
- **Índices:** 23 en el alcance del P0 — 10 ya existen por R4 y 13 los crean los ART
  (`product_rules_one_active`, `blocks_blocked_idx`, `reports_*`×2, `presence_leases_*`×2,
  `private_requests_*`×4, `conversations_direct_key_uidx`, `private_messages_*`×2). Los otros 2
  índices del inventario son de `notifications` y quedan fuera de alcance.

### 3.4 Privilegios

Los artefactos revocan `public, anon` en todas las funciones y tablas nuevas, y conceden
`authenticated` en las RPC de producto. Dos excepciones detectadas y corregidas en el paquete
(§11.2): las dos funciones creadas por SQL dinámico nacían **sin ACL explícito**, es decir con
`EXECUTE` para `PUBLIC` (y por tanto para `anon`).

Ninguna tabla recibe `GRANT` a `anon`.

---

## 4. FASE 3 — Diferencial por dominio

| Dominio | Sustrato existente | Objetos que faltan | Objetos incompatibles | Diferencial seguro |
|---|---|---|---|---|
| **ART01 APP_RULES** | — | `product_rules`, `app_get_rules()`, 1 fila semilla | ninguno | `SAFE` |
| **ART02 SAFETY** | `profiles` (para FKs) | `blocks`, `reports`, `safety_blocked_between`, `safety_block`, `safety_unblock`, `safety_report`, `safety_report_status` | ninguno: `reports` **no existe**, así que no hay CHECK legacy que aborte | `SAFE` |
| **ART03 PHOTO_RULES** | `platform_settings` ya existe y es compatible | `photo_get_rules()`, semilla `photo_rules` | ninguno | `SAFE` |
| **ART04 PRESENCE** | `profiles`, `rooms` | `presence_leases`, `presence_join/heartbeat/leave` | ninguno | `SAFE` (no enciende «Disponibles ahora», §9) |
| **ART05 ONBOARDING** | `profiles`, `onboarding_completions`, `profile_photo_versions` | `onboarding_policy_receipts`, `current_age_rule_version`, `onboarding_requirement_state`, `is_eligible` (reemplazo), `onboarding_get_state/accept_policy_age/complete`, trigger | ninguno: las 4 columnas de `profiles` que usa ya existen y además van con `add column if not exists` | `SAFE` |
| **ART06 PROFILE_PRIVACY** | `profiles`, `blocks` (creada por ART02) | `profile_privacy`, `person_card()`, `safety_list_blocked()`, `profiles.bio`+`city` | ninguno | `SAFE` (depende de ART02 y ART05, ambas en el paquete) |
| **ART07 REQUESTS** | `conversations`, `profiles`, `blocks`, `profile_privacy` | `private_requests`, `requests_vm/list/send/respond/cancel`, `get_or_create_direct_conversation()`, trigger de invalidación, `conversations.direct_key` + índice único parcial | ninguno: `conversations` está vacía de `direct_key`, así que el guard de duplicados no puede abortar | `SAFE` |
| **ART08 PRIVATE_CHAT** | `private_messages`, `conversations`, `profiles` | `private_message_receipts`, `mark_private_message_receipts()`, `private_message_vm`, `private_chat_get_messages/send/mark_delivered/mark_read`, `private_messages.client_id`+`reply_to_message_id` | ninguno relevante: el `insert` de `private_chat_send` respeta el `content NOT NULL CHECK(1..2000)` y el CHECK de consistencia de media de R4 | `SAFE` |

Los ocho son **`EXISTING_SUBSTRATE` + `MISSING_OBJECTS`**, con **`INCOMPATIBLE_OBJECTS` vacío**.
Consecuencia: el diferencial es **ART01→ART08 literales, en el orden canónico, sin R4**, más un
preflight de compatibilidad que aborta si esa premisa deja de ser cierta.

---

## 5. FASE 4 — `QA_ART07_42702_RISK`

La función `get_or_create_direct_conversation(uuid)` se crea con `execute $ddl$ ... $ddl$` **sólo si
no existe** (`to_regprocedure(...) is null`). Su cuerpo lleva `#variable_conflict use_column`, que
resuelve la ambigüedad entre el parámetro de salida `conversation_id` y la columna homónima: sin él,
Postgres aborta con `42702` al aceptar una solicitud.

Estado medido en el QA:

- No aparece como RPC → no existe en el QA.
- Por tanto **nace con el pragma**: el defecto no puede manifestarse en el QA.
- `QA_ART07_42702_RISK = NOT_APPLICABLE_IN_QA`.
- **Sigue abierto en Production**, donde la función ya existe y el guard `is null` haría que el
  pragma no llegara nunca. Ese es el único vector real del defecto, y no se toca en este gate.

El paquete añade además una postcondición que aborta si la función quedara sin el pragma, y el
verifier lo comprueba leyendo `pg_proc.prosrc`.

---

## 6. FASE 5 — `QA_PRIVATE_CHAT_COMPATIBILITY`

| Comprobación | Estado |
|---|---|
| `private_messages.client_id` | **AUSENTE** en el QA; lo añade ART08 (`text`, `if not exists`) |
| `private_messages.reply_to_message_id` | **AUSENTE**; lo añade ART08 (`uuid` + FK a sí misma `on delete set null`) |
| `private_message_receipts` | **AUSENTE** (tabla entera); la crea ART08 |
| `private_messages.reply_to` (jsonb vivo de Production) | **No existe en el QA.** El backfill de ART08 está comentado y no se ejecuta: ninguna función lo lee, sólo aparece en comentarios |
| Índice de idempotencia `(conversation_id, sender_id, client_id)` | Se crea en ART08; al ser parcial (`where client_id is not null`) y estar `client_id` recién añadido, no puede chocar con filas previas |
| `content NOT NULL` + `CHECK(char_length 1..2000)` | Respetado: el `insert` de `private_chat_send` siempre envía `content` validado |
| CHECK de consistencia de media | Respetado: el insert no envía `message_type` (default `text`) ni columnas `media_*` |

`QA_PRIVATE_CHAT_COMPATIBILITY = COMPATIBLE_CON_ART08`.

---

## 7. FASE 6 — Notifications: no se toca

- `NOTIFICATIONS_DOMAIN_MUTATIONS = 0`.
- El paquete **no incluye** `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` ni ninguna parte
  suya: no crea funciones `notifications_*`, no crea el trigger productor sobre `private_requests`,
  no concede ni revoca nada sobre `notifications`.
- El sustrato ya está: la tabla `notifications` existe con **18 columnas**, y sus tipos coinciden
  18/18 con la API. 6 de sus 13 funciones ya son RPC. No hace falta reconciliar nada para este
  diferencial.
- **Consecuencia declarada, y es importante:** sin el productor de notificaciones, una solicitud
  privada creada por `requests_send` emite **0 avisos**, nunca 2. `EXACTLY_ONE_NOTIFICATION` **no se
  puede certificar con este paquete**. El productor sobre `private_requests` pertenece a un gate
  propio de Notifications y necesita autorización separada. El paquete lo deja explícito y el
  verifier falla si alguien lo introduce por la puerta de atrás.

---

## 8. FASE 7 — `EXISTS` no es `CERTIFIED`

Todo lo de este informe es **`EXISTS`**: el objeto está o no está, con su tipo, su firma y su ACL,
medido por API o por diseño de los artefactos. Nada está `CERTIFIED`.

`CERTIFIED` exigiría, como mínimo: ejecutar el paquete, correr el verifier, y después una prueba
funcional con sesiones reales (RLS con JWT de `authenticated`, `is_eligible` devolviendo lo que debe,
una solicitud completa, un mensaje privado, y el conteo de notificaciones). Nada de eso se ha hecho.

---

## 9. FASE 8 — Presencia: se prepara, no se enciende

ART04 crea el sustrato (`presence_leases` + `presence_join/heartbeat/leave`), que es lo que le falta
al panel «Disponibles ahora». Pero el panel **no se activa en este gate**: su contrato son siete
filas de `/ahora` y depende de `app.getRules` + `presence.*` + sesión elegible. Queda `PRESENCE`
como `READY_NOT_ACTIVATED`.

---

## 10. FASE 9 — Plan por objeto (no ejecutado)

| Acción | Objetos |
|---|---|
| `KEEP` | 9 tablas compatibles; 14 policies de R4; 10 índices de R4; 3 RPC ya presentes |
| `ALTER` | `conversations` (+`direct_key`), `private_messages` (+`client_id`, +`reply_to_message_id`), `profiles` (+`bio`, +`city`) |
| `CREATE` | 8 tablas: `product_rules`, `blocks`, `reports`, `presence_leases`, `onboarding_policy_receipts`, `profile_privacy`, `private_requests`, `private_message_receipts` |
| `REDEFINE_FUNCTION` | `current_policy_version`, `is_eligible` (reemplazadas por ART05) |
| `CREATE FUNCTION` | 31 funciones nuevas (incluidas las 2 dinámicas) |
| `ADD_INDEX` | 13 índices nuevos (incluidos los 2 únicos parciales) |
| `ADD_POLICY` | 4 policies nuevas |
| `ADD_TRIGGER` | `profiles_protect_onboarding_fields`, `requests_invalidate_on_block_trg` |
| `NO_OP` | R4 completo; `notifications`; `user_preferences`; `is_conversation_member` |

---

## 11. FASE 10 — Artefactos entregados (NO EJECUTADOS)

### 11.1 `V2_P0_EXISTING_QA_DIFFERENTIAL_EXECUTION_PACKET_R1.sql`

- 2.949 líneas · 125.689 bytes · **SHA-256 `064697d74aa11bce746dce8b4af178c9efdd1dd72c1a40ba33cfb4487776afa8`**
- Copia en `v2-integration/preserved/p0-qa-differential-r1/deliverables/`.

Estructura:

| Bloque | Contenido |
|---|---|
| PASO 0 | **Preflight nuevo.** Interlock humano (`set p0.confirm_target = 'lbabocnkvdxjuddbaarn'`, obligatorio); entorno (existen `profiles`, `notifications`, `onboarding_completions`, `platform_settings`, `profile_photo_versions`); guarda no-Production (el bucket `profile-original` existe en QA y no en Production); compatibilidad de 27 columnas asumidas sobre tablas preexistentes |
| PASO 1–8 | **ART01…ART08 copiados byte a byte**, en el orden de `00_APPLY_ORDER.md`, con su SHA-256 declarado |
| PASO 8b | **SQL nuevo:** `REVOKE/GRANT` de las dos funciones creadas por SQL dinámico (ver §11.2) |
| PASO 9 | **Postcondiciones nuevas:** 8 tablas, 6 funciones clave, 5 columnas, ausencia de productor de notificaciones sobre `private_requests`, y presencia del pragma `#variable_conflict` |

Los ocho bloques embebidos se han verificado **idénticos** a los canónicos comparando byte a byte
(`TODOS IDENTICOS: True`), y sus hashes son:

| Artefacto | SHA-256 |
|---|---|
| ART01 | `94024d34783da510734661bc9d0ed418716132893318839bd50d7ee67a1700bd` |
| ART02 | `a638ff5e8c89ca614bdaa97892a7f88b50b0695e7805fd6224b962ff8dade319` |
| ART03 | `1c01b85d9e0c11d11fc8fd96b91e7dc686fb0c3160a696d370ef15dedadfd1ca` |
| ART04 | `d33f8b33dc1dd5786819b425a9cf079a0cd72063f2cc12bc6d6119052fad3c00` |
| ART05 | `aefa9bf3f25a9875b4259f8572a5ed2bdc7e61eb375ad002fda2829c0cb1a064` |
| ART06 | `87965e42879f3ceff3a3a0608b8e14461c7d2655408f1fb0bcfe18c3e7eee72b` |
| ART07 | `293d6165625279e2a12c0f071ded0f3e78313531be2084aaf069032c1b6a9bdb` |
| ART08 | `0c6a6709be28b399f6c7bbbd07bdc7ddd17b3104e6ab921037854195cc072364` |

Garantías del paquete, comprobadas por búsqueda sobre el texto final:

- `DROP TABLE`: **0**. `TRUNCATE`: **0**. `DROP SCHEMA`/`DROP COLUMN`: **0**.
- 7 `DROP` idempotentes de los artefactos (5 `drop policy if exists` + 2 `drop trigger if exists`)
  que sólo recrean objetos del propio paquete.
- 3 `DELETE`, todos dentro de funciones y sobre la fila del propio actor
  (`safety_unblock` ART02:215; `presence_leave` ART04:88 y 145).
- Escrituras en `public.notifications`: **0**.

### 11.2 Hallazgo nuevo del gate: ACL abierta en las dos funciones dinámicas

`get_or_create_direct_conversation(uuid)` (ART07) y `mark_private_message_receipts(uuid, uuid[], boolean)`
(ART08) se crean dentro de `execute $ddl$ … $ddl$` y **no llevan `REVOKE`/`GRANT`**: quedan con el
ACL por defecto de Postgres, que da `EXECUTE` a `PUBLIC` y por tanto a `anon`. En Production ambas
existen ya con su ACL propia; en un QA nacido aquí nacerían sin cerrar. El **PASO 8b** las deja como
el resto de RPC del paquete (`authenticated` + `service_role`) y la postcondición aborta si `anon`
conserva `EXECUTE`. Es el único SQL del paquete que toca privilegios, y sólo de funciones que el
propio paquete acaba de crear.

### 11.3 `V2_P0_EXISTING_QA_DIFFERENTIAL_VERIFIER_R1.sql`

- 486 líneas · 25.258 bytes · **SHA-256 `016f200a27fc6907f907cbf33623d6fef6c2b026ac3c42072c6fafea8d94e599`**
- **READ ONLY**: sólo `SELECT`. Comprobado por búsqueda: 0 `INSERT/UPDATE/DELETE/CREATE/ALTER/DROP/TRUNCATE/GRANT/DO`.
- Tres resultados:
  1. **CENSO** por `relkind` sobre `pg_class` de `public` — **cierra el 13 vs 17**.
  2. **INVENTARIO** de todas las relaciones de `public` con RLS, nº de policies, nº de triggers y filas estimadas.
  3. **CHECKS**, una fila por objeto con `esperado` / `obtenido` / `veredicto`, más una fila `ZZ_TOTAL`:
     - **T** 8 tablas nuevas existen **con RLS activada**
     - **R** 3 tablas preexistentes alteradas siguen existiendo
     - **A** `anon` sin `SELECT/INSERT/UPDATE/DELETE` en las 8 tablas nuevas
     - **C** **110 columnas** con tipo (`format_type`) y `NOT NULL` comparados
     - **F** 34 funciones P0: firma exacta (`to_regprocedure`), `SECURITY DEFINER/INVOKER`, `search_path`, `EXECUTE` de `anon` y de `authenticated`
     - **FN** 13 funciones del dominio Notifications, sólo información
     - **P** 18 policies · **I** 23 índices · **G** 2 triggers
     - **N/X/Y** invariantes del dominio congelado · **Z** el pragma `#variable_conflict`

---

## 12. Riesgos y límites declarados

1. **`C-06` no se certifica aquí.** El productor de notificaciones de `private_requests` queda fuera
   por mandato del gate. Con este paquete solo, una solicitud emite 0 avisos.
2. **El delta 13 vs 17 sigue sin causa.** Se cierra con el CENSO del verifier, no antes.
3. **Los dos SQL están sin ejecutar en cualquier entorno.** El preflight y las postcondiciones son
   SQL nuevo: los artefactos ART01–ART08 ya se ejecutaron con éxito en el arnés local en un gate
   anterior (110/110), pero los bloques nuevos no. Se han revisado a mano; no se han ejecutado porque
   el gate lo prohíbe expresamente.
4. **El parser tiene imprecisiones conocidas** y así se declaran: no ve funciones creadas dentro de
   `execute` (2), y en su primera versión perdía la segunda columna de los `ALTER` encadenados por
   comas (se corrigió con `EXPECTED_TYPES.json`). Por eso el verifier no se apoya en el parser: lleva
   las listas explícitas y compara con `to_regprocedure` y `format_type`.
5. **El CLI de Supabase de este repo está enlazado a Production.** No se ha usado para nada de este
   gate, pero conviene saberlo antes de ejecutar cualquier `db push`.
6. **Sin canal SQL, la ejecución es manual.** El owner pega el paquete y luego el verifier en el SQL
   Editor del proyecto QA; aquí no hay credenciales ni se piden claves nuevas.

---

## 13. Siguiente paso (no ejecutado)

1. El owner audita este diferencial y los dos SQL.
2. Si lo autoriza: pegar el **PACKET** en el SQL Editor de `lbabocnkvdxjuddbaarn`. El propio paquete
   aborta si el destino declarado no es ese, si el entorno no es el del QA o si la estructura no es
   compatible.
3. Pegar el **VERIFIER** y comprobar `ZZ_TOTAL`, `FAIL = 0`.
4. Sólo entonces: certificación funcional (RLS con sesión real, una solicitud completa, un mensaje
   privado) y el gate separado del productor de notificaciones.

**Después de esto: me detengo. No se ha ejecutado SQL.**
