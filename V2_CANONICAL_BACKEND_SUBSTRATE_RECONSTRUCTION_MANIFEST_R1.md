# V2 CANONICAL BACKEND SUBSTRATE — RECONSTRUCTION MANIFEST — R1

**Gate:** `V2_CANONICAL_BACKEND_SUBSTRATE_RECONSTRUCTION_MANIFEST_R1`
**Modo:** `FORENSIC_RECONSTRUCTION / DESIGN_ONLY / NO_REMOTE_MUTATION`
**Owner:** Daniel
**Fecha:** 2026-10-28
**Base aceptada:** `V2_LIVE_BACKEND_AND_PHOTO_PRIVACY_RECON_BLOCKER_FOUND` · `PREREQUISITE_00_STATUS = NOT_CLOSED` · `V2_LIVE_BACKEND_AVAILABLE = NO`

---

## 0. Método y prueba de no-mutación

| Afirmación | Evidencia |
| --- | --- |
| Proyecto Supabase creado | **0** |
| SQL remoto | **0** |
| Contacto con Production / QA | **0** en este gate (sin DNS, sin API, sin CLI) |
| `supabase link` / `db push` / `migration up` | **0 / 0 / 0** |
| Deploy | **0** |
| Archivos modificados | **0** (sólo lectura del repo) |

Todo el trabajo es lectura de archivos locales + SHA-256. Los únicos datos remotos citados
provienen del gate anterior y están marcados como tales.

Universo inventariado: **238 archivos `.sql`** fuera de `node_modules`, más las fuentes no-SQL
del sustrato (adapters, contratos, fixtures). Clasificación automática por nombre/ruta:

| Clase | N |
| --- | --- |
| `MIGRATION_OR_APPLY` | 106 |
| `READ_ONLY_VERIFIER` | 50 |
| `rollback` | 45 |
| `CANDIDATE/DESIGN` | 32 |
| `TEST_FIXTURE` | 5 |

---

## 1. PARTE A — Inventario canónico de artefactos

Sólo se listan los artefactos que **definen sustrato**. Los 50 verificadores, 45 rollbacks y
5 fixtures se agregan al final como clases.

| ARTIFACT_ID | PATH | SHA256 (16) | DOMAIN | CLASSIFICATION | SUPERSEDES | SUPERSEDED_BY | QA_CERTIFIED | PRODUCTION_STATUS | DEPENDENCIES | REQ_P0 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `ART-BASE-R4` | `preserved/agent2-stage2-qa-minimal-p0-sql-R4-20261027/P0_MINIMAL_SCHEMA_R4_DESIGN_ONLY.sql` | `53bbbc117f9ef2bd` | base estructural | `PRODUCTION_CANDIDATE` | R3 | — | **SÍ** (55/55 + R3 patch 37/37) | **NO aplicado** | Auth (`auth.users`) | **SÍ** |
| `ART-VER-R4` | `…/P0_VERIFIER_R4_READ_ONLY.sql` | `8e916a1b926a4cab` | verificación | `READ_ONLY_VERIFIER` | verifier R3 | — | SÍ | n/a | ART-BASE-R4 | **SÍ** (gate) |
| `ART-BASE-R3` | `preserved/agent2-stage2-qa-minimal-p0-sql-20261027/P0_MINIMAL_SCHEMA_DESIGN_ONLY.sql` | `589b7ba5a16b592a` | base estructural | `SUPERSEDED` | R2 | ART-BASE-R4 | SÍ (37/37) | NO aplicado | Auth | NO |
| `ART-PHOTO-001` | `preserved/agent1-auth-profile-photo-20261025/migrations/drafts/001_photo_versions_and_storage.sql` | `27fe5c82b6d9d219` | foto: control plane | `PRODUCTION_CANDIDATE` | — | — | **NO** | NO aplicado | `profiles`, `auth.users` | **SÍ** |
| `ART-PHOTO-002` | `…/drafts/002_reveal_domain.sql` | `25eb8a3ac2570db1` | foto: revelado | `PRODUCTION_CANDIDATE` | — | — | **NO** | NO aplicado | `profile_photo_versions`, **`public.blocks`** | **SÍ** |
| `ART-ONB-003` | `…/drafts/003_onboarding_receipts_and_eligibility.sql` | `a1e1b825a4a4fd1a` | onboarding / elegibilidad | `PRODUCTION_CANDIDATE` | — | en conflicto con `ART-ONB-RPC2` | **Parcial** (2 tablas y 2 funciones llegaron vía R4) | NO aplicado | `profiles`, `profile_photo_versions` | **SÍ** |
| `ART-PHOTO-SERVER` | `…/src/v2/adapters/supabase/server/photoDerivation.ts` | `37c3ecadb789ed7f` | foto: derivado | `PRODUCTION_CANDIDATE` | — | — | **NO** | NO aplicado | Nitro + sharp | **SÍ** |
| `ART-NOTIF-QA` | `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` | `c71cf466562a3037` | notificaciones | `PRODUCTION_CANDIDATE` | `ART-NOTIF-NORM` (para QA) | — | **SÍ** (QA) | NO aplicado a Production | `profiles`, `user_preferences`, `blocks` (guardado) | **SÍ** |
| `ART-NOTIF-PREFS` | `V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql` | `9a0d851117520ff4` | preferencias | `PRODUCTION_CANDIDATE` | — | — | **SÍ** (QA) | NO aplicado | `profiles` | **SÍ** |
| `ART-NOTIF-NORM` | `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` | `ba9ed1e0355560b1` | notificaciones (canónico original) | `SUPERSEDED` | — | `ART-NOTIF-QA` | SÍ (en QA tras accidente) | **Ejecutado en Production por error**; base de `PRODUCTION_NOTIFICATIONS_P0_LAUNCH_SUBSET_CERTIFIED` | `profiles` | NO re-ejecutar |
| `ART-CHAT-P0` | `V2_CHAT_P0_CAPABILITY_QA_SQL_R1.sql` | `3d0fe9f526024aff` | chat: reacciones/media | `PRODUCTION_CANDIDATE` | — | — | **NO** | NO aplicado | `messages`, `media_objects` (**no existe en R4**) | NO (fuera del subset) |
| `ART-ONB-RPC2` | `preserved/agent2-contractual-blockers-20261027/P0_ONBOARDING_RPC_R2_CANDIDATE_DESIGN_ONLY.sql` | `5a559e85fe868f2d` | onboarding / edad | `PRODUCTION_CANDIDATE` | `ART-ONB-RPC1` | **en conflicto con `ART-ONB-003`** | NO | NO aplicado | `profiles`, `platform_settings` | **SÍ** (decisión owner) |
| `ART-ONB-RPC1` | `preserved/agent2-backend-blockers-20261027/P0_ONBOARDING_SERVER_AUTHORITY_R1_CANDIDATE_DESIGN_ONLY.sql` | `041fe67330f44adf` | onboarding | `SUPERSEDED` | — | `ART-ONB-RPC2` | NO | NO aplicado | `profiles` | NO |
| `ART-S2F` | `preserved/agent2-stage2-s2f-storage-design-20261027/20261027_V2_STAGE2_S2F_STORAGE_DESIGN_ONLY.sql` | `a316d80012e9013f` | storage | `SUPERSEDED` | — | `ART-BASE-R4` (§16–17 ya lo incluye) | NO | NO aplicado | — | NO |
| `ART-HARDEN-R5` | `preserved/agent2-stage1-ready-for-owner-auth-r5-20261026/agent2/sql/20261026_V2_ANON_HARDENING_STAGE1_R5.sql` | `d9a1da5808ab687f` | hardening anon | `PRODUCTION_CANDIDATE` | R2/R3/R4 | — | **SÍ** | **APLICADO y verificado** | — | NO re-ejecutar |
| `ART-PROD-NOTIF-R1.1` | `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1_1.sql` | `e74f3f4ae7ae2de3` | notificaciones Production | `PRODUCTION_CANDIDATE` | R1 | — | **SÍ** | **APLICADO — `PRODUCTION_NOTIFICATIONS_P0_LAUNCH_SUBSET_CERTIFIED`** | — | **NO TOCAR** |
| `ART-MIGRATIONS` | `supabase/migrations/*.sql` (39 archivos) | `1ee11a4ab56655f0` (concat) | esquema legacy/V1 | `PRODUCTION_CANDIDATE` | — | — | NO | **NUNCA aplicado como tal**: 30 tablas del repo no existen en Production y 4 tablas de Production no vienen del repo | — | NO |
| `ART-VERIFIERS` | 50 archivos `*VERIF* / *PREFLIGHT* / *RECON* / *AUDIT*` | — | verificación | `READ_ONLY_VERIFIER` | — | — | varios | n/a | — | sólo gates |
| `ART-ROLLBACKS` | 45 archivos `*ROLLBACK*` | — | reversión | `QA_ONLY` | — | — | — | n/a | su artefacto | NO |
| `ART-FIXTURES` | 5 archivos `*fixture*` | — | datos de prueba | `TEST_FIXTURE` | — | — | — | n/a | su esquema | NO |

**Claves del inventario**

- `ART-MIGRATIONS` **no es la fuente de nada vivo**, ni de Production ni de QA. Es intención de diseño. Esto ya lo demostró el gate anterior (30 tablas huérfanas en un sentido, 4 en el otro).
- `ART-BASE-R4` es el **único artefacto que reproduce exactamente** 11 de las 13 tablas y los 5 buckets medidos en QA (ver §2).
- `ART-NOTIF-NORM` se ejecutó **por error en Production** (lo declara su propia cabecera en `ART-NOTIF-QA`). Por eso existe la variante `ART-NOTIF-QA` para QA.
- `ART-PHOTO-002` tiene una dependencia dura de `public.blocks`, tabla que **no está en R4** → bloqueo real (§5).

---

## 2. PARTE B — Inventario objetivo de objetos V2

### 2.1 TABLES — 15

| OBJECT_NAME | SOURCE_ARTIFACT | P0_REQUIRED | KNOWN_QA_CERTIFICATION | KNOWN_PRODUCTION_STATE | CAN_RECONSTRUCT |
| --- | --- | --- | --- | --- | --- |
| `profiles` | ART-BASE-R4 | SÍ | Certificada (13 columnas, coincide 1:1 con live T1) | Existe, **esquema distinto** (`age_range`, sin `age`) | **YES** |
| `rooms` | ART-BASE-R4 | SÍ | Certificada | Existe (más columnas) | **YES** |
| `conversations` | ART-BASE-R4 | SÍ | Certificada | Existe | **YES** |
| `conversation_members` | ART-BASE-R4 | SÍ | Certificada | Existe | **YES** |
| `messages` | ART-BASE-R4 | SÍ | Certificada | Existe | **YES** |
| `private_messages` | ART-BASE-R4 | SÍ | Certificada | Existe | **YES** |
| `opin_posts` | ART-BASE-R4 | NO (HIDE_UNTIL_READY) | Certificada | Existe | **YES** |
| `baul_cards` | ART-BASE-R4 | NO (HIDE_UNTIL_READY) | Certificada | Existe | **YES** |
| `profile_photo_versions` | ART-BASE-R4 | SÍ | Certificada | **AUSENTE** | **YES** |
| `platform_settings` | ART-BASE-R4 | SÍ | Certificada | **AUSENTE** | **YES** |
| `onboarding_completions` | ART-BASE-R4 | SÍ | Certificada | **AUSENTE** | **YES** |
| `notifications` | ART-NOTIF-QA | SÍ | Certificada | **Existe y certificada** (`P0_LAUNCH_SUBSET`) | **YES** |
| `user_preferences` | ART-NOTIF-PREFS | SÍ | Certificada | **AUSENTE** | **YES** |
| `photo_reveal_requests` | ART-PHOTO-002 | SÍ | **NO** (nunca aplicada) | AUSENTE | **YES** |
| `photo_reveal_events` | ART-PHOTO-002 | SÍ | **NO** | AUSENTE | **YES** |

Fuera del objetivo mínimo por no tener fuente ejecutable: `blocks`, `reports`,
`private_requests`, `private_message_receipts`, `age_attestations` (este último sí tiene fuente,
pero choca con `ART-ONB-R4`; §9).

### 2.2 FUNCTIONS — 36

| Grupo | N | Objetos | SOURCE | CAN_RECONSTRUCT |
| --- | --- | --- | --- | --- |
| Base R4 | 3 | `current_policy_version`, `is_eligible`, `is_conversation_member` | ART-BASE-R4 | YES |
| Foto control plane | 6 | `photo_begin_upload`, `photo_mark_processing`, `photo_activate`, `photo_fail`, `photo_cancel`, `photo_get_operation` | ART-PHOTO-001 | YES |
| Revelado | 9 | `photo_request_reveal`, `photo_respond_reveal`, `photo_cancel_reveal`, `photo_revoke_reveal`, `photo_authorize_original`, `photo_list_reveal_requests`, `photo_reveal_audit`, `photo_invalidate_on_version_retire`, `photo_invalidate_on_block` | ART-PHOTO-002 | YES **(bloqueado por `blocks`)** |
| Onboarding | 5 | `onboarding_accept_policy`, `onboarding_finalize`, `onboarding_snapshot`, `profile_card`, `photo_blurred_path` | ART-ONB-003 | YES (sujeto a decisión) |
| Notificaciones | 13 | `notification_emit`, `notification_preferences_get/_update`, `notifications_mark_read/_mark_all_read/_unread_count`, `notifications_sync_read_state`, `notifications_writer_guard`, `notifications_produce_private_message`, `…_opin_comment`, `…_opin_reaction`, `…_private_request`, `…_private_request_status` | ART-NOTIF-QA | YES |

De las 13 de notificaciones, **9 son superficie de cliente** y 4 son internas/trigger
(`sync_read_state`, `writer_guard`, `produce_*`). En QA T1 se expusieron exactamente **6 de
notificaciones + 3 de R4 = 9**, y las 7 restantes quedaron ocultas a PostgREST por falta de
`EXECUTE` para roles de cliente — coherente con el artefacto, que las marca internas.
`LIVE_MEASURED` (las 9 expuestas) + `INFERRED` (las 7 internas).

### 2.3 TRIGGERS — 10

Revelado (3): `photo_reveal_audit_trg`, `photo_invalidate_on_retire_trg`,
`photo_invalidate_on_block_trg` — ART-PHOTO-002.
Notificaciones (7): `notifications_read_state`, `notifications_writer_guard`,
`notifications_private_message`, `notifications_opin_comment`, `notifications_opin_reaction`,
`notifications_private_request_created`, `notifications_private_request_status` — ART-NOTIF-QA.

### 2.4 POLICIES — 28 (26 R4 + 1 foto + 1 notificaciones)

`ART-BASE-R4`: 14 de tabla (`onboarding_completions_own_read`, `profiles_select_self_or_visible`,
`profiles_update_self`, `rooms_select_active`, `conversations_select_member`,
`conversation_members_select_member`, `messages_select_public`, `messages_insert_author`,
`private_messages_select_member`, `private_messages_insert_sender`, `opin_posts_select_active`,
`opin_posts_insert_author`, `baul_cards_select_visible`, `baul_cards_write_own`) + 12 de Storage
(`profile_original_owner_insert`, `card_media_owner_insert/_read/_delete`,
`opin_media_visible_read`, `card_media_visible_read`, `chat_public_owner_insert/_participant_read/_owner_delete`,
`chat_private_member_read`, `chat_private_owner_insert`, `chat_private_owner_delete`).

`ART-PHOTO-001` aporta **`profile_original_owner_delete`** (R4 no la tiene) y **redefine**
`profile_original_owner_insert` → colisión resuelta por `drop policy if exists`, pero **exige
orden**: foto después de base.
`ART-NOTIF-QA` aporta `notifications_owner_select`.

### 2.5 INDEXES — 19

R4 10 · foto 2 · revelado 5 · notificaciones 2. Todos con fuente reproducible.

### 2.6 BUCKETS — 5

| Bucket | public | file_size_limit | MIME | SOURCE | LIVE QA T1 |
| --- | --- | --- | --- | --- | --- |
| `profile-original` | false | 10 485 760 | jpeg/png/webp | ART-BASE-R4 §16 | **coincide exacto** |
| `profile-blurred` | false | 4 194 304 | webp/jpeg | ART-BASE-R4 §16 | **coincide exacto** |
| `card-media` | false | 5 242 880 | jpeg/png/webp | ART-BASE-R4 §16 | **coincide exacto** |
| `chat-public` | false | 143 360 | jpeg/png/webp | ART-BASE-R4 §16 | **coincide exacto** |
| `chat-private` | false | 143 360 | jpeg/png/webp | ART-BASE-R4 §16 | **coincide exacto** |

La coincidencia byte a byte de los cinco límites con lo medido en QA T1 es la prueba más fuerte
de que **ART-BASE-R4 fue el artefacto efectivamente aplicado**.

### 2.7 STORAGE_POLICIES — 12 en R4 (+1 delete en foto) · REALTIME — `notifications` · GRANTS — §14 de R4 (`revoke all` a `public, anon, authenticated` y luego concesión explícita) · CONFIG — `platform_settings('community_policy') = {version:'2026-01'}`

---

## 3. PARTE C — Dominios P0

| Dominio | SUBSTRATE_COMPLETE | SOURCE_COMPLETE | QA_CERTIFIED_BEFORE_DELETION | REQUIRES_RECONSTRUCTION | PRODUCTION_PRESENT | PROMOTION_REQUIRED |
| --- | --- | --- | --- | --- | --- | --- |
| **B1 AUTH / SESSION** | PARCIAL — Supabase Auth existe; **no hay `handle_new_user`** ni bootstrap de `profiles` | NO (falta el alta) | PARCIAL | **SÍ** | SÍ (Auth + `profiles`) | SÍ (bootstrap) |
| **B2 PHOTO** | **NO** — buckets y tabla sí; **0 funciones aplicadas** | **SÍ** (001+002+003 + TS) | **NO** (sólo buckets/tabla) | **SÍ** | **NO** | **SÍ** |
| **B3 ONBOARDING** | PARCIAL — tablas sí; RPC de onboarding **no aplicadas** | **AMBIGUO** (dos candidatos) | PARCIAL | **SÍ** | **NO** | **SÍ** |
| **B4 PROFILE / PRIVACY** | SÍ en lectura; `updateOwn` sólo `display_name` | SÍ | SÍ | NO (ajustes) | SÍ (esquema distinto) | SÍ (diferencial) |
| **B5 AHORA / RULES** | **NO** — `app.getRules` sin endpoint ni datos | **NO** | NO | **SÍ** | **NO** | **SÍ** |
| **B6 ROOMS** | SÍ | SÍ | SÍ | NO | SÍ | SÍ (diferencial) |
| **B7 PRIVATE CHAT** | PARCIAL — tablas sí, `privateChat.open` y recibos **no** | NO | PARCIAL | **SÍ** | PARCIAL (`private_message_receipts` existe) | SÍ |
| **B8 REQUESTS / PERSONAS** | **NO** | **NO** — sólo documento de diseño | NO | **SÍ** | SÍ (`private_requests`) | SÍ |
| **B9 BLOCK / REPORT** | **NO** | **NO** en V2 (sólo legacy `202608270002`) | NO | **SÍ** | SÍ (`blocks`, `reports`, `moderation_actions`) | SÍ |
| **NOTIFICATIONS** | SÍ | SÍ | **SÍ** | SÍ (en QA nuevo) | **SÍ y certificado — NO TOCAR** | NO (ya está) |

---

## 4. PARTE D — Arquitectura de foto, pieza por pieza

| Pieza | Fuente reproducible | Estado | Nota |
| --- | --- | --- | --- |
| Bucket `profile-original` (privado, 10 MiB) | ART-BASE-R4 §16 | `PRODUCTION_CANDIDATE` | Idéntico a lo medido en QA |
| Bucket `profile-blurred` (privado, 4 MiB) | ART-BASE-R4 §16 | `PRODUCTION_CANDIDATE` | Idem |
| `profile_photo_versions` (versión, estado, paths, bytes) | ART-BASE-R4 | `PRODUCTION_CANDIDATE` | Sin grant de cliente |
| Índice parcial "una sola versión `ready`" | ART-BASE-R4 (`profile_photo_one_ready`) | `PRODUCTION_CANDIDATE` | Garantía estructural |
| `begin / upload / process / activate / cancel / getOperation` | ART-PHOTO-001 (6 funciones) | `PRODUCTION_CANDIDATE` **no aplicado nunca** | — |
| Derivado borroso (sharp, servidor) | `photoDerivation.ts` | `PRODUCTION_CANDIDATE` | Fuera de SQL |
| Path del derivado | ART-ONB-003 (`photo_blurred_path`) | `PRODUCTION_CANDIDATE` | — |
| Signed URL (60 s) | diseño en `ports.ts` (`transport: signed-url`, `boundary: server`) | **REPO_ONLY** | No hay artefacto que emita URLs: no existe RPC de firma |
| Autorización de revelado | ART-PHOTO-002 (`photo_authorize_original` + 2 tablas + 3 triggers) | `PRODUCTION_CANDIDATE` **no aplicado** | **Depende de `public.blocks`** |
| Invalidación por reemplazo / bloqueo | ART-PHOTO-002 | `PRODUCTION_CANDIDATE` | Idem |
| `photo.getRules` | **nada** — sólo `PhotoRules` en `models.ts` y un fixture | `CANONICAL_SOURCE_MISSING` | — |

**Veredicto D:** la arquitectura **es reconstruible** (SQL + código de servidor preservados),
pero **nunca estuvo viva**: en QA sólo existieron buckets y tabla. Y **no se puede afirmar que
sea segura porque existió en QA**, porque lo que existió en QA fue la mitad pasiva del diseño.
La mitad activa (`photo_authorize_original`, la firma, el revelado) **nunca se ejecutó**.

---

## 5. PARTE E — `app.getRules`

```
APP_GETRULES_RECONSTRUCTABLE = NO
```

| Aspecto | Hallazgo | Clasificación |
| --- | --- | --- |
| Contrato | `ports.ts:16` — `Op<void, M.ProductRules>` | `REPO_ONLY` |
| Tipo | `models.ts:179-183` — `revision`, `opinBody{min,max}`, `commentBody{min,max}`, `requestMessageMax`, `pageLimitMax`, `reactions[]`, `reportCategories[]`, `rates{}` | `REPO_ONLY` |
| Consumo | `views.tsx:32-39` — `WithRules` **bloquea el render** hasta que `app.getRules` resuelve | `REPO_ONLY` |
| Sustrato declarado | `platform_settings` (gap map §82) | `REPO_ONLY` |
| Lo que `platform_settings` **realmente** contiene | sólo `community_policy = {version:'2026-01'}` (ART-BASE-R4:252-254) | `LIVE_MEASURED` (QA T1) |
| Endpoint / RPC | **no existe en ningún live** ni en ningún artefacto | `CANONICAL_SOURCE_MISSING` |
| Única implementación ejecutable | `src/qa/fixtures.ts:161` y `src/review/fixtures.ts:147` — constantes de dev | `TEST_FIXTURE` |

**El artefacto exacto que lo reconstruiría no existe.** `platform_settings` guarda **1 de los 9
campos** de `ProductRules`. Publicar reglas exige un artefacto nuevo (tabla/JSON versionado +
proyección de servidor) que hoy no está escrito.

**Discrepancia registrada:** el gap map (`P0_BACKEND_FRONTEND_GAP_MAP_R1.md:82`) clasifica
`app.getRules` como `OUT_OF_SCOPE_P0`. El código dice lo contrario: `WithRules` envuelve
`ChatShell` (rooms, inbox, requests) y `RevealRequests`, y **no renderiza hijos sin reglas**. Si
el gate lo considera estructural, el gap map está mal y hay que corregirlo antes de reconstruir.

---

## 6. PARTE F — Pérdida por el borrado del QA

```
QA_DELETION_DATA_LOSS = NONE
```

Mapeo uno a uno entre lo medido en QA (T1) y su fuente preservada:

| Medido en QA T1 | Fuente | Veredicto |
| --- | --- | --- |
| 11 tablas (columnas y constraints) | ART-BASE-R4 | Reproducible 1:1 |
| `notifications` | ART-NOTIF-QA | Reproducible |
| `user_preferences` | ART-NOTIF-PREFS | Reproducible |
| 5 buckets + límites + MIME | ART-BASE-R4 §16 | Reproducible byte a byte |
| 9 funciones expuestas | R4 (3) + NOTIF-QA (6) | Reproducible |
| 7 funciones internas de notificación | ART-NOTIF-QA | Reproducible (no verificadas live) |

**Lo que no se puede afirmar:** que el owner no aplicara además un parche ad-hoc no preservado.
Los dos parches conocidos (R3 G04 y el `revoke update`/`grant update(display_name)`) están
documentados en el paquete R4. Fuera de eso, el estado es indistinguible del que producen los
tres artefactos.

Residual `UNKNOWN`, no pérdida: grants exactos de las 7 funciones internas, estado de
`storage.objects` RLS y presencia de objetos reales en los buckets (QA se midió vacío en todo
sentido; nunca se listaron objetos).

```
LIVE_OBJECTS_WITHOUT_SOURCE = 0
```

---

## 7. PARTE G — Plan de reconstrucción (sin ejecutar)

Orden **por dependencias reales**, que difiere del propuesto en el gate (ver §7.1).

### Paso 0 — Decisiones del owner (bloquean pasos 4 y 5)

| Decisión | Opciones | Bloquea |
| --- | --- | --- |
| Diseño canónico de onboarding | **A)** `ART-ONB-003` (`onboarding_accept_policy`…) o **B)** `ART-ONB-RPC2` (`p0_onboarding_*` + `age_attestations`) | Paso 5 |
| Modelo de edad | atestación (`ageAttestation`) vs `age` numérico | Paso 5 |
| `app.getRules` | fuente de las 9 reglas + endpoint | Paso 3 |
| Alcance `safety.*` y `requests.*` | dentro o fuera del P0 | Pasos 8 y 9 |

### Paso 1 — Base estructural

| Campo | Contenido |
| --- | --- |
| `INPUT_ARTIFACT` | `ART-BASE-R4` |
| `EXPECTED_OBJECTS` | 11 tablas, 3 funciones, 5 buckets, 26 policies, 10 índices, 1 fila `platform_settings`, §14 grants |
| `READ_ONLY_PRECHECK` | `auth.users` vacío; `storage.buckets` vacío (el propio artefacto aborta si no); `public` sin tablas |
| `APPLY_ARTIFACT` | ejecución owner, una transacción `begin…commit` |
| `POSTRUN_VERIFIER` | `ART-VER-R4` (55 checks) |
| `PASS_CRITERIA` | 55/55 PASS, 0 FAIL, sin WARN distintos de SEC-A01..A03 |

### Paso 2 — Auth / bootstrap de perfil

| Campo | Contenido |
| --- | --- |
| `INPUT_ARTIFACT` | **ninguno** — `handle_new_user` no existe en ningún artefacto |
| `EXPECTED_OBJECTS` | trigger `on_auth_user_created` + `handle_new_user()` |
| `READ_ONLY_PRECHECK` | confirmar ausencia de trigger en `auth.users` |
| `APPLY_ARTIFACT` | **a escribir** (bloqueado) |
| `POSTRUN_VERIFIER` | alta de usuario de prueba → 1 fila en `profiles` |
| `PASS_CRITERIA` | alta crea perfil; sin alta, `is_eligible` no tiene sujeto |

### Paso 3 — Rules (`app.getRules`)

| Campo | Contenido |
| --- | --- |
| `INPUT_ARTIFACT` | **ninguno** (`CANONICAL_SOURCE_MISSING`) |
| `EXPECTED_OBJECTS` | tabla/JSON versionado de reglas + proyección de servidor |
| `PASS_CRITERIA` | `ProductRules` completo servible; si no, `WithRules` deja P0 sin render |

### Paso 4 — Foto: control plane

| Campo | Contenido |
| --- | --- |
| `INPUT_ARTIFACT` | `ART-PHOTO-001` + `ART-PHOTO-SERVER` |
| `EXPECTED_OBJECTS` | 6 funciones, `profile_original_owner_delete`, 2 índices |
| `READ_ONLY_PRECHECK` | `profile_photo_versions` existe; `profile-original`/`profile-blurred` privados |
| `APPLY_ARTIFACT` | 001 + despliegue del derivador server-side |
| `POSTRUN_VERIFIER` | `photo_begin_upload` → `photo_activate` con versión `ready`; una sola `ready` por perfil |
| `PASS_CRITERIA` | transición completa sin `UPDATE` de cliente; cero acceso a original por `anon` |

### Paso 5 — Foto: revelado *(requiere Paso 6 antes, ver §7.1)*

| Campo | Contenido |
| --- | --- |
| `INPUT_ARTIFACT` | `ART-PHOTO-002` |
| `EXPECTED_OBJECTS` | 2 tablas, 9 funciones, 3 triggers, 5 índices |
| `READ_ONLY_PRECHECK` | **`public.blocks` debe existir**; si no, el trigger no se puede crear |
| `POSTRUN_VERIFIER` | grant/revoke/invalidate por reemplazo y por bloqueo; `anon` no obtiene URL |
| `PASS_CRITERIA` | original accesible sólo tras grant, sólo por firma de servidor, caducidad 60 s |

### Paso 6 — Block / report *(adelantado: es dependencia del Paso 5)*

| Campo | Contenido |
| --- | --- |
| `INPUT_ARTIFACT` | **ninguno V2** — sólo legacy `supabase/migrations/202608270002_chat_private_moderation.sql:202,213` |
| `EXPECTED_OBJECTS` | `blocks`, `reports`, policies, RPC `safety.block/unblock/listBlocked/report/listOwnReports` |
| `PASS_CRITERIA` | bloqueo bidireccional efectivo y filtrado en `people.list` |

### Paso 7 — Onboarding / elegibilidad
`INPUT`: el ganador de la decisión del Paso 0. `EXPECTED`: RPC de aceptación y cierre + `is_eligible` dependiente de foto `ready`. `PASS`: nadie elegible sin política aceptada y foto activa.

### Paso 8 — Requests / personas
`INPUT`: **ninguno** (`P0_PRIVATE_REQUESTS_SUBSTRATE_DESIGN_R1.md` es documento, sin SQL).
`EXPECTED`: tablas de solicitud/consentimiento + RPC. `PASS`: `requests.*` completo.

### Paso 9 — Private chat
Tablas ya en Paso 1; faltan `privateChat.open` (RPC de conversación + membresía) y tablas de recibos.

### Paso 10 — Notificaciones
`INPUT`: `ART-NOTIF-QA` + `ART-NOTIF-PREFS`. `PASS`: 0 filas al aplicar, 6 RPC de cliente, productores no fallan si falta su tabla de dominio (guards `to_regclass`).

### Paso 11 — Realtime / verificación final
`ALTER PUBLICATION supabase_realtime ADD TABLE notifications`; matriz RLS funcional (`ART-VERIFIERS`) y auditoría residual.

### 7.1 Diferencias con el orden propuesto en el gate

1. **Block/report sube al Paso 6** (el gate lo ponía en 10): `photo_invalidate_on_block_trg` es `AFTER INSERT ON public.blocks` (`002:136-139`). Sin `blocks`, el Paso de revelado **no compila**.
2. **Rules no es el Paso 3 ejecutable**: es un artefacto que hay que escribir; si se deja para el final, `WithRules` bloquea toda la UI P0.
3. **Notifications baja al Paso 10**: en QA nuevo no hay nada que reconciliar, es instalación limpia; y en Production ya está certificado y **no se toca**.

---

## 8. PARTE H — Estrategia para Production (sin paquetes)

No se clona QA a Production. Production tiene V1, datos reales y dos dominios ya certificados.

```
LIVE_PRODUCTION_RECON
   → DIFF (por objeto: tabla, columna, función, policy, bucket, grant)
   → PRODUCTION_DIFFERENTIAL_CANDIDATES
   → OWNER_AUTHORIZATION
   → APPLY
   → POSTRUN
```

Restricciones fijas:

- **`notifications` está fuera del diferencial.** `PRODUCTION_NOTIFICATIONS_P0_LAUNCH_SUBSET_CERTIFIED` (72/72) se conserva; ningún artefacto nuevo puede hacer `DROP`, `CREATE OR REPLACE` ni `ALTER` sobre ese dominio.
- **`ART-HARDEN-R5` ya está aplicado** en Production; no se re-ejecuta.
- **`profiles` es el objeto de mayor riesgo**: Production tiene 24 columnas con `age_range`/`role`; V2 espera 13 con `age`/`access_restricted`. Un `CREATE TABLE` es imposible; será un diferencial de columnas con decisión de owner sobre `age_range` vs `age`.
- **Cada `ALREADY_PRESENT` se verifica, no se asume.**

---

## 9. Discrepancias que la reconstrucción debe resolver antes de empezar

| ID | Discrepancia | Impacto |
| --- | --- | --- |
| **X-1** | Gap map marca `app.getRules` como `OUT_OF_SCOPE_P0`; `WithRules` lo hace estructural | **Bloqueante de diseño** |
| **X-2** | Dos diseños de onboarding incompatibles (`onboarding_accept_policy` vs `p0_onboarding_*`) con `is_eligible` distinto en cada uno | **Bloqueante de decisión** |
| **X-3** | `ART-PHOTO-001` redefine `profile_original_owner_insert` que R4 ya crea | Orden de aplicación obligatorio |
| **X-4** | `ART-PHOTO-002` depende de `public.blocks`, ausente de R4 | Orden invertido |
| **X-5** | `user_preferences` está vivo en QA pero **no** en R4 → requiere `ART-NOTIF-PREFS` en todo QA nuevo | Fácil de olvidar |
| **X-6** | 7 funciones de notificación no son visibles por PostgREST; un verificador que cuente "funciones expuestas" las declarará ausentes | Falso negativo |
| **X-7** | `ART-NOTIF-NORM` se ejecutó en Production por error; su gemelo para QA es `ART-NOTIF-QA` | Confusión de artefactos |

---

## 10. Entregable

```
TOTAL_BACKEND_ARTIFACTS            = 238 (SQL) + 4 fuentes no-SQL del sustrato
P0_REQUIRED_ARTIFACTS              = 8 de aplicación + 3 verificadores
SUPERSEDED_ARTIFACTS               = 11
CANONICAL_SOURCE_MISSING_COUNT     = 8 capacidades P0 sin fuente  (0 objetos medidos live sin fuente)
TOTAL_REQUIRED_TABLES              = 15
TOTAL_REQUIRED_FUNCTIONS           = 36
TOTAL_REQUIRED_BUCKETS             = 5
QA_DELETION_DATA_LOSS              = NONE
APP_GETRULES_RECONSTRUCTABLE       = NO  (sólo fixture; sin endpoint ni datos)
PHOTO_PIPELINE_RECONSTRUCTABLE     = YES (SQL + servidor preservados; nunca ejecutado)
P0_BACKEND_FULLY_RECONSTRUCTABLE   = NO
PRODUCTION_CHANGED                 = NO
QA_CHANGED                         = NO
```

Las 8 capacidades sin fuente: `app.getRules`, `photo.getRules`, `requests.*` (5 operaciones),
`safety.*` (5 operaciones), `privateChat.open`, `privateChat.markRead/Delivered` (recibos),
`onboarding.getState` (proyección de servidor), `presence.*`.

## 11. Veredicto

```
V2_CANONICAL_BACKEND_SUBSTRATE_HAS_MISSING_SOURCE
```

**Lo reconstruible está íntegro y localizado.** Nada de lo que vivió en QA se perdió con el
borrado: los 5 buckets coinciden byte a byte con `ART-BASE-R4`, y las 13 tablas + 9 funciones
expuestas se explican exactamente con tres artefactos preservados. Eso es una buena noticia y
acota el problema.

**Lo que falta no es lo que se perdió, es lo que nunca se escribió.** Un QA nuevo puede levantar
hoy 15 tablas / 36 funciones / 5 buckets desde el repo, pero **seguiría sin poder renderizar una
sola ruta P0** porque `app.getRules` no tiene fuente, y **sin poder revelar una foto** porque el
revelado depende de una tabla de bloqueos que ningún artefacto V2 define.

Antes de crear QA: decidir X-1, X-2 y el alcance de `safety.*`/`requests.*`. Sin esas tres
decisiones, el QA nuevo nace con el mismo techo que el borrado.

**No se crea QA. No se escribe SQL. Detención.**
