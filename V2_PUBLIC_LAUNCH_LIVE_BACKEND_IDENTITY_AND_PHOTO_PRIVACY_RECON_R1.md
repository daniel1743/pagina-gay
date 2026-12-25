# V2 PUBLIC LAUNCH — LIVE BACKEND IDENTITY & PHOTO PRIVACY RECON — R1

**Gate:** `V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1`
**Modo:** `LIVE_BACKEND_READ_ONLY_RECON / NO_MUTATION`
**Owner:** Daniel
**Fecha (UTC):** 2026-10-28T18:52–18:57Z
**Proyectos objetivo:** QA `lbabocnkvdxjuddbaaarn` · Production `uvggszuvxdrdbaaedqyr`

---

## 0. Estado del gate anterior (registrado, no re-verificado aquí)

```
V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_R1_1 = EXECUTED_AND_VERIFIED
POSTRUN = PASS
R6_CHECKS = 72/72
R6_COMPLETE = YES
R6_FAILURES = 0
PRODUCTION_NOTIFICATIONS_P0_LAUNCH_SUBSET_CERTIFIED
```

BLOCKED conocidos: `essence_reply / like / repost` y `opin_reply`. OPIN y Esencias están
`HIDE_UNTIL_READY`, por lo que no bloquean el launch subset P0.
**No se declara `PRODUCTION_FULLY_CERTIFIED`. No se ejecuta rollback.** Este gate no revisa
ni reabre nada de lo anterior.

---

## 1. Prueba de no-mutación

| Afirmación | Evidencia |
| --- | --- |
| Métodos emitidos al backend | **Sólo `GET`**. Cero `POST`, `PUT`, `PATCH`, `DELETE`, cero RPC de negocio |
| DDL / DML | **0 / 0** |
| Escrituras en Storage | **0** (sin upload, sin copy, sin move, sin delete) |
| Objetos de Storage leídos | **0**. Sólo se probaron rutas inexistentes `nonexistent-recon-probe.jpg` |
| Filas de negocio leídas en Production | **0** — un intento de conteo agregado fue **bloqueado por el clasificador** (`Production Reads`) y **no se reintentó** |
| Migraciones / `db push` / `link` | Ninguno |
| Autenticación creada | Ninguna |
| Roles / policies / grants tocados | Ninguno |

Canales usados, en este orden de confianza:

1. **Storage Admin API** (`/storage/v1/bucket`) con `service_role` → configuración de buckets.
2. **PostgREST OpenAPI** (`/rest/v1/`) con `service_role` → inventario de tablas, columnas y firmas de RPC. Es **metadatos del esquema expuesto**, no filas.
3. **Claves `anon`** (las que viajan al navegador) → superficie realmente alcanzable por un visitante.
4. Repositorio local (`supabase/migrations`, `v2-integration/approved`) → sólo para clasificar `REPO_ONLY`.

Artefactos crudos (fuera del repo, en `%TEMP%\chactivo_recon\`):

| Archivo | SHA-256 |
| --- | --- |
| `evidence_raw.json` | `c85df358f2429fa11c4428eebda9691de1e66e592e60797c00bd5cb01f939770` |
| `anon_probes.json` | `7f6907fa8a9aebeaeb27ddf58f1734f67c49be8ce22f84cd8ecef062ad1f44ca` |
| `recon.mjs` | `82915a83e20cc68e724574959d8170047ac6b520eafc9d655e3af904e5f00f41` |
| `anon_probe.mjs` | `5d73a322c19eadc6ba439570a02f297f548cd83d32c83fd6dc0ab4b2163c716e` |

---

## 2. PARTE A — Identidad del backend V2

### 2.1 Tres `project_ref` en juego, no dos

| Etiqueta | Ref | Origen | Estado medido |
| --- | --- | --- | --- |
| **Production** | `uvggszuvxdrdbaaedqyr` | `.env`, `.env.local`, `supabase/.temp/project-ref` (CLI **linkeado aquí**) | `LIVE_MEASURED` — resuelve, responde |
| **QA del gate** | `lbabocnkvdxjuddbaaarn` | `.env.qa-temp.local` | `LIVE_MEASURED` a las **18:52–18:55Z**, **NXDOMAIN a las 18:56Z** |
| **QA legacy** | `tjigzcyoogmvdkivypym` | `.env.qa.local` | **NXDOMAIN durante todo el gate** — `NOT_PRESENT` |

Dos hechos que el enunciado del gate no contemplaba:

- **`tjigzcyoogmvdkivypym` ya no existe.** DNS autoritativo (Cloudflare, `Status 3`): *Non-existent domain*. Ese proyecto es el que tiene la **contraseña de base** en `.env.qa.local`; la única credencial SQL de QA apunta a un proyecto muerto.
- **`lbabocnkvdxjuddbaaarn` dejó de existir durante este gate.** Ver §2.2.

### 2.2 QA `lbabocnkvdxjuddbaaarn`: medido y luego ausente

| T | Hora UTC | Hecho |
| --- | --- | --- |
| T1 | 18:52:29 | `GET /storage/v1/bucket` → **200**, 5 buckets. `GET /rest/v1/` → **200**, 13 tablas / 9 funciones. Captura completa guardada |
| T2 | 18:55:01 | Sonda `anon` → **200** en buckets y objetos. El proyecto **seguía sirviendo** |
| T3 | 18:56:43 | `nslookup 1.1.1.1` y DoH Google → **NXDOMAIN** (`Status 3`), zona autoritativa `supabase.co` |

Clasificación: **`LIVE_MEASURED` en T1–T2, `NOT_PRESENT` en T3.** La captura de §3 y §5 es un
**snapshot válido de T1**, no un estado vigente. El proyecto QA que hospedaba el sustrato V2
de fotos ya no resuelve.

> Este informe no puede afirmar *por qué* desapareció (borrado, pausa con purga de DNS, otro
> actor). Sólo puede afirmar cuándo dejó de responder y que la zona dice NXDOMAIN.

### 2.3 ¿Qué sirve realmente a V2?

| Evidencia | Valor | Clasificación |
| --- | --- | --- |
| `v2-integration/approved/src/contracts/runtime.ts:107` | `EXPECTED_SUPABASE_URL = 'https://uvggszuvxdrdbaaedqyr.supabase.co'` | `REPO_ONLY` (código canónico) |
| `runtime.ts:110-118` | `validatePublicEnvironment` **rechaza** cualquier ref distinto de `uvggszuvxdrdbaaedqyr`, incluso QA | `REPO_ONLY` |
| `v2-integration/approved/src/v2/runtime.tsx:18` | `productionPorts = gatePorts(createUnavailablePorts())` → toda operación devuelve `BACKEND_NOT_READY` | `REPO_ONLY` |
| `capabilities.json` | `catalogGate = CLOSED_AF2_OWNER_CAPTURE_…`, `remoteCertification = false`, **0 / 102** `available=true` | `REPO_ONLY`, coherente con AF2 |
| Production, live | 31 tablas, 1 bucket, 0 tablas V2 | `LIVE_MEASURED` |
| QA, live (T1) | 13 tablas, 5 buckets **V2** | `LIVE_MEASURED` |

**Respuesta a PREREQUISITE-00:** el frontend canónico V2 está **cableado por identidad a
Production**, pero **no consume sustrato vivo de Production ni de QA**: usa *ports*
indisponibles y un manifiesto contractual sin certificación remota. El único sustrato físico
V2 (versiones de foto, onboarding, `platform_settings`) existió **sólo en QA
`lbabocnkvdxjuddbaaarn`**, que el propio frontend **rechaza por URL** y que **ya no existe**.

```
PREREQUISITE_00_STATUS = NOT_CLOSED
```

No se cierra porque no hay una única identidad de backend que sirva V2 con sustrato real:
hay una identidad contractual (Production) sin sustrato, y un sustrato (QA) sin identidad y
hoy sin proyecto.

---

## 3. PARTE A — ¿Repo == live DB?

Tablas creadas por `supabase/migrations`: **58**.

| Comparación | Resultado | Clasificación |
| --- | --- | --- |
| Repo → **Production** (31 tablas) | **30 tablas del repo no existen** en Production (todo Baúl, Esencias, foro, tickets, eventos, rewards, verificación, daily limits, analytics, contact safety, `blocks`, `audit_events`, `moderation`… ) | `DIFFERS_FROM_REPO` |
| Production → repo | **4 tablas sin origen en el repo**: `advisor_sessions`, `auth_identity_links`, `tarot_cards`, `users` | `DIFFERS_FROM_REPO` (legacy-only) |
| Repo → **QA** (13 tablas) | **48 tablas del repo ausentes** en QA | `DIFFERS_FROM_REPO` |
| QA → repo | **3 tablas sin origen en `supabase/migrations`**: `onboarding_completions`, `platform_settings`, `profile_photo_versions` | `REPO_ONLY` en drafts preservados (`agent1-auth-profile-photo-20261025/migrations/drafts/`) |

Hallazgo estructural: **el sustrato P0 de fotos/onboarding de V2 no vive en
`supabase/migrations`**. Las 3 tablas que lo definen existen en QA (T1) pero no en el repo de
migraciones; sólo en paquetes `preserved/…/drafts`. Un clon del repo **no reconstruye** el
sustrato V2.

```
REPO_TO_QA_SCHEMA_MATCH        = PARTIAL (13 de 58 tablas; 3 tablas fuera del repo)
REPO_TO_PRODUCTION_SCHEMA_MATCH = PARTIAL (31 tablas; 30 del repo ausentes; 4 legacy sin repo)
```

---

## 4. PARTE B — Storage de fotos

### 4.1 Inventario de buckets (Storage Admin API, `service_role`)

**Production `uvggszuvxdrdbaaedqyr`** — `GET /storage/v1/bucket` → **200**:

| Bucket | public | file_size_limit | allowed_mime_types |
| --- | --- | --- | --- |
| `user-media` | **false** | `null` | `null` |

**QA `lbabocnkvdxjuddbaaarn`** — T1, **200**:

| Bucket | public | file_size_limit | allowed_mime_types |
| --- | --- | --- | --- |
| `profile-original` | **false** | 10 485 760 (10 MiB) | jpeg, png, webp |
| `profile-blurred` | **false** | 4 194 304 (4 MiB) | webp, jpeg |
| `card-media` | **false** | 5 242 880 (5 MiB) | jpeg, png, webp |
| `chat-public` | **false** | 143 360 (140 KiB) | jpeg, png, webp |
| `chat-private` | **false** | 143 360 (140 KiB) | jpeg, png, webp |

### 4.2 La prueba crítica: `avatars.public = true`

El repo lo declara en `supabase/migrations/202608270004_rls_storage_realtime.sql:438`:

```sql
('avatars', 'avatars', true, 143360, array['image/jpeg','image/png','image/webp'])
```

| Backend | Bucket `avatars` | Veredicto |
| --- | --- | --- |
| Production | `GET /storage/v1/object/public/avatars/…` → **404 `NoSuchBucket`** | **NOT_PRESENT** |
| QA (T1) | idem → **404 `NoSuchBucket`** | **NOT_PRESENT** |

```
REPO_EVIDENCE_NOT_LIVE
PHOTO_PRIVACY_P0_BLOCKER_CONFIRMED = NO
```

El bucket público `avatars` **no existe en ningún backend vivo**. No hay bucket público en
ninguno de los dos proyectos: la sonda `GET /storage/v1/object/public/<bucket>/<ruta>` devuelve
`NoSuchBucket` para **todos** los buckets, incluidos los que sí existen — comportamiento
correcto de Supabase ante bucket privado.

**Corolario que sí es un problema, distinto del hipotetizado:** Production **no tiene ningún
sustrato de foto de perfil V2**. No existen `profile-original`, `profile-blurred`, ni
`profile_photo_versions`. V2 tampoco tiene `avatars`. En Production las fotos sólo pueden
vivir en `user-media` (privado, sin límite de tamaño y sin restricción MIME) o en
`media_objects` (modelo V1).

### 4.3 Respuestas por bucket/foto

| Pregunta | Production | QA (T1) | Base |
| --- | --- | --- | --- |
| `WHO_CAN_LIST` | `anon` → **200 `[]`** (no filtra nombres). `service_role` → lista completa. `authenticated` → **UNKNOWN** (sin sesión) | idéntico | `LIVE_MEASURED` / `UNKNOWN` |
| `WHO_CAN_READ_OBJECT` | `anon` → **fail-closed** (ver §4.4). Política por rol: **UNKNOWN** sin SQL | `anon` → **fail-closed**; según R4 (owner, DESIGN_ONLY): `profile-original` **sólo INSERT**, sin SELECT; `profile-blurred` **sin SELECT ni INSERT** | `LIVE_MEASURED` + `REPO_ONLY` |
| `WHO_CAN_GET_URL` | Sin RPC que emita URLs (25 funciones, ninguna de firma) | Sin RPC de firma (9 funciones) | `LIVE_MEASURED` |
| `URL_TYPE` | **NONE** para foto de perfil (no hay bucket) | **SIGNED** por diseño servidor (`ports.ts`: `photo.readBlurred`/`readOriginal` = `boundary: server`, `transport: signed-url`) | `LIVE_MEASURED` / `REPO_ONLY` |
| `ORIGINAL_PRIVATE` | **UNKNOWN / N/A** (no existe original V2) | **YES** (bucket privado + sin SELECT de cliente) | `LIVE_MEASURED` |
| `BLURRED_DERIVATIVE_PRESENT` | **NO** | **YES** (bucket `profile-blurred`) | `LIVE_MEASURED` |
| `REVEAL_ENFORCED_SERVER_SIDE` | **NO** | **NO** | `LIVE_MEASURED` (ver §4.5) |

### 4.4 Anomalía medida en Production

```
GET /storage/v1/object/user-media/nonexistent-recon-probe.jpg   (anon)
→ 400 {"statusCode":"403","error":"Unauthorized",
        "message":"permission denied for table opin_posts","code":"AccessDenied"}
```

Una policy de `storage.objects` en **Production** referencia `public.opin_posts`, y `anon` no
tiene grant sobre esa tabla, así que la evaluación falla y **deniega** (fail-closed, correcto
en resultado pero frágil en diseño: el acceso a Storage depende de una tabla de producto que
está `HIDE_UNTIL_READY`). `LIVE_MEASURED`.

### 4.5 `REVEAL_ENFORCED_SERVER_SIDE = NO`

El dominio de revelado **no existe físicamente en ningún backend vivo**. En QA (T1) hay
`profile_photo_versions` y los buckets, pero **no** hay tabla ni RPC de revelado: las 9
funciones son `current_policy_version`, `is_eligible`, `is_conversation_member` y seis de
notificaciones. La operación `photo.requestReveal` del contrato (`ports.ts:85`) **no tiene
destino**. El gap map preservado lo confirma: las 13 operaciones `photo.*` son `MISSING`.

La privacidad del original se sostiene **por ausencia de SELECT**, no por una regla de
revelado aplicada en servidor. Es una propiedad real y valiosa — pero no es lo que el campo
pregunta.

---

## 5. PARTE C — Borrado

| Comprobación | Resultado | Clasificación |
| --- | --- | --- |
| RPC/función de borrado de cuenta en Production | **No existe** (25 funciones inventariadas) | `LIVE_MEASURED` (ausencia) |
| RPC/función de borrado de cuenta en QA (T1) | **No existe** (9 funciones) | `LIVE_MEASURED` (ausencia) |
| Edge Function de borrado | **No existe** — `supabase/functions/` contiene sólo `ai-moderate` | `REPO_ONLY` |
| UI de borrado en V1 | **No existe** (sin coincidencias en `src/`) | `REPO_ONLY` |
| Cascada `profiles` al borrar `auth.users` | `id uuid primary key references auth.users(id) on delete cascade` (`202608270001:8`) | `REPO_ONLY` — **no verificable en live sin SQL** |
| Borrado de objetos Storage al borrar cuenta | **No hay trigger ni función** que toque `storage.objects` para borrar. Supabase **no** borra objetos al eliminar el usuario de Auth | `REPO_ONLY` + semántica de plataforma |
| `profile_photo_versions` con borrado | Sin trigger de purga | `REPO_ONLY` |

```
ACCOUNT_DELETE_OPERATION_PRESENT          = NO
PHOTO_STORAGE_DELETE_ON_ACCOUNT_DELETE    = NO (mecanismo ausente; borrar la fila deja huérfanos en Storage)
```

Consecuencia: hoy, borrar una cuenta (por panel o por Admin API) dejaría la fila de `profiles`
en cascada y **los originales y derivados intactos en el bucket**. Los originales estarían
inaccesibles al cliente (sin SELECT) pero **conservados indefinidamente**. Encaja con las dos
puertas de un solo sentido ya registradas en el brief legal (retención y recibos).

---

## 6. PARTE D — Edad

| Campo | Production | QA (T1) | Repo (`202608270001`) |
| --- | --- | --- | --- |
| `profiles.age` | **AUSENTE** | `int32`, **nullable** (`age` no está en `required`) | **AUSENTE** |
| `profiles.age_range` | `text`, nullable | **AUSENTE** | **AUSENTE** |
| `profiles.show_age` | **AUSENTE** | **AUSENTE** | `boolean not null default false` |
| `profile_private_settings.birth_year` | `integer` | tabla inexistente | tabla inexistente |
| `age_gate_accepted` / `_at` | `boolean` / `timestamptz` | **AUSENTE** | **AUSENTE** |
| `age_rule_version` | **AUSENTE** | `text` | **AUSENTE** |
| `community_policy_accepted_at` | **AUSENTE** (sólo `community_policy_accepted` boolean) | `timestamptz` | **AUSENTE** |
| Check `18..120` | **UNKNOWN** (no visible por OpenAPI) | **UNKNOWN** | no definido en la migración leída |

Consumo en runtime:

- **V2** (`ports.ts:24`): `onboarding.acceptPolicyAge` recibe `ageRuleVersion` + `ageAttestation: boolean`. **Atestación, no edad numérica.** `models.ts` no tiene campo `age`/`birthYear`.
- **V1** (`src/services/r25SafeReadService.js:38`): proyecta `age_range` desde Production.

```
LIVE_AGE_MODEL = DIFFERS_FROM_REPO
  Production = ATTESTATION_ONLY  (+ birth_year y age_range como datos adyacentes)
  QA (T1)    = NUMERIC_AGE       (nullable, sin consumidor en el contrato V2)
  Repo       = modelo con show_age que no existe en ningún backend vivo
```

No se modifica nada. `show_age` está `REPO_ONLY` y ausente en ambos live.

---

## 7. PARTE E — Moderación

| Comprobación | Production | QA (T1) | Clasificación |
| --- | --- | --- | --- |
| `moderation_actions` | **SÍ** (`moderator_id`, `target_*`, `action_type`, `reason`, `metadata`) | **AUSENTE** | `LIVE_MEASURED` |
| `reports` | **SÍ** | **AUSENTE** | `LIVE_MEASURED` |
| `profiles.role` | `text` default `'user'` | **AUSENTE** | `LIVE_MEASURED` |
| `profiles.profile_role` | `text` | **AUSENTE** | `LIVE_MEASURED` |
| `profiles.is_moderator` | **AUSENTE** | **AUSENTE** | `LIVE_MEASURED` |
| Check `role in ('user','moderator','admin')` | **UNKNOWN** (constraint no visible) | n/a | `UNKNOWN` |
| RPC de moderación (`get_my_moderation_state`, `record_moderation_violation`, `record_moderation_event`, `admin_create_moderation_action`, `admin_revoke_moderation_action`) | **NINGUNA en live** | **NINGUNA** | `LIVE_MEASURED` (ausencia) |
| `user_rewards` / recompensa `moderator_1_month` | **AUSENTE** | **AUSENTE** | `LIVE_MEASURED` |
| Quién puede ejecutar moderación | **UNKNOWN** — no hay RPC que medir | **UNKNOWN** | `UNKNOWN` |
| Funciones con conjuntos de roles distintos | **UNKNOWN** — requiere SQL | **UNKNOWN** | `UNKNOWN` |

**`is_moderator` obtenible por recompensa: NO en live, SÍ en el repo.**
`202608270016_rewards.sql:77` concede `is_moderator = true` y `role = 'moderator'` al canjear
`moderator_1_month`; `:111` lo revoca al expirar. La migración **no está aplicada** en
Production (no existe `is_moderator`, no existe `user_rewards`) ni en QA. Es un riesgo de
diseño no materializado.

```
LIVE_MODERATION_MODEL_PRESENT = PARTIAL
```

Production tiene **modelo de datos** de moderación (`moderation_actions`, `reports`, `role`)
pero **ninguna capacidad de enforcement** (0 RPC de moderación live). QA no tiene nada:
las 11 tablas del paquete R4 no incluyen moderación.

---

## 8. Bloque del entregable

```
PREREQUISITE_00_STATUS                        = NOT_CLOSED
QA_BACKEND_IDENTITY                           = lbabocnkvdxjuddbaaarn — LIVE_MEASURED 18:52–18:55Z, NXDOMAIN 18:56Z
                                                (+ tjigzcyoogmvdkivypym = NOT_PRESENT, NXDOMAIN permanente)
PRODUCTION_BACKEND_IDENTITY                   = uvggszuvxdrdbaaedqyr — LIVE_MEASURED (31 tablas, 1 bucket, 25 RPC)
REPO_TO_QA_SCHEMA_MATCH                       = PARTIAL
REPO_TO_PRODUCTION_SCHEMA_MATCH               = PARTIAL
PHOTO_BUCKETS_FOUND                           = Production: user-media (private)
                                                QA: profile-original, profile-blurred, card-media,
                                                    chat-public, chat-private (todas private)
                                                avatars: NOT_PRESENT en ambos
ORIGINAL_PRIVATE                              = YES en QA (T1) · UNKNOWN/N/A en Production
REVEAL_ENFORCED_SERVER_SIDE                   = NO
ACCOUNT_DELETE_OPERATION_PRESENT              = NO
PHOTO_STORAGE_DELETE_ON_ACCOUNT_DELETE        = NO
LIVE_AGE_MODEL                                = DIFFERS_FROM_REPO (Production ATTESTATION_ONLY · QA NUMERIC_AGE)
LIVE_MODERATION_MODEL_PRESENT                 = PARTIAL
PHOTO_PRIVACY_P0_BLOCKER_CONFIRMED            = NO
PRODUCTION_CHANGED                            = NO
QA_CHANGED                                    = NO
```

---

## 9. Veredicto

```
V2_LIVE_BACKEND_AND_PHOTO_PRIVACY_RECON_BLOCKER_FOUND
```

El bloqueador **no** es el bucket `avatars` público: esa evidencia es del repo y **no está
viva** en ningún proyecto. Los bloqueadores medidos son otros cuatro:

| # | Bloqueador | Clase | Severidad |
| --- | --- | --- | --- |
| **B-1** | **El proyecto QA `lbabocnkvdxjuddbaaarn` ya no existe** (NXDOMAIN a las 18:56Z). Todo el sustrato P0 V2 medido en T1 (5 buckets, `profile_photo_versions`, `onboarding_completions`, `platform_settings`) quedó sin backend | `LIVE_MEASURED` | **P0** |
| **B-2** | **El segundo proyecto QA (`tjigzcyoogmvdkivypym`) también está muerto**, y es el único con contraseña de base en `.env.qa.local`. No queda canal SQL de QA | `LIVE_MEASURED` | **P0** |
| **B-3** | **V2 está cableado a Production**, que **no tiene sustrato V2**: 0/102 capacidades disponibles, `createUnavailablePorts()`, y **ningún** bucket/tabla de foto de perfil. Production no puede servir el flujo de foto hoy | `LIVE_MEASURED` + `REPO_ONLY` | **P0** |
| **B-4** | **El sustrato V2 no está en `supabase/migrations`.** `profile_photo_versions`, `onboarding_completions` y `platform_settings` sólo existen en `preserved/…/drafts`. Un clon del repo no lo reconstruye | `DIFFERS_FROM_REPO` | **P1** |

Riesgos secundarios, ya conocidos y no nuevos de este gate: `REVEAL_ENFORCED_SERVER_SIDE = NO`
(no hay dominio de revelado en ningún live), borrado de cuenta inexistente con huérfanos
garantizados en Storage, y una policy de Storage en Production que depende de
`public.opin_posts`.

---

## 10. Lo que este gate **no** afirma

- No afirma que Production sea seguro en filas: **no se leyó ni una fila**.
- No afirma que QA esté roto "para siempre": sólo que a las 18:56Z no resolvía; su estado
  administrativo (borrado vs. pausa) no es observable desde aquí.
- No convierte evidencia de R4 (owner, `DESIGN_ONLY` en este gate) en `LIVE_MEASURED`.
- No emite `PRODUCTION_FULLY_CERTIFIED` ni reabre el gate de notificaciones.

**Fin del gate. No se corrige ningún hallazgo. Detención.**
