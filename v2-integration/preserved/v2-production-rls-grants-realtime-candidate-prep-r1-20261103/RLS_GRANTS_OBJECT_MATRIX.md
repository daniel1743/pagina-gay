# RLS / GRANTS OBJECT MATRIX

```text
GATE = V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
MODE = LOCAL / READ_ONLY DISCOVERY + CANDIDATE_SQL_ONLY
TARGET = Production uvggszuvxdrdbaaedqyr (NO CONTACTADO)
QA = lbabocnkvdxjuddbaarn (NO CONTACTADO EN ESTE GATE)
```

## 0. Fuentes y hashes

| Clave | Ruta | SHA256 |
|---|---|---|
| S1 | `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql` | `8cdb65f73640a00dc4ca0275676b83324c7b3300dd9aa0d59c74ef6059ff8fbe` |
| S2 | `preserved/qa-chat-opin-migration-foundation-r1-20261031/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql` | `8b2e4b3a2fef55472bd96b42b6e6283bd77d7ba53e4d38a4445957d87d4524b7` |
| S3 | `preserved/agent2-stage2-qa-minimal-p0-sql-R4-20261027/P0_MINIMAL_SCHEMA_R4_DESIGN_ONLY.sql` | `53bbbc117f9ef2bddccc9aeb8a13568fa0b4aba8d41619f6c629b1adf778e96b` |
| S4 | `../supabase/migrations/202608270004_rls_storage_realtime.sql` | `5e46b6861d165b66aaedf021024594edfebd7869459a08de59542d258ac33be8` |
| S5 | `../supabase/migrations/202608270035_explicit_table_grants.sql` | `9f6ce06e8654c4e44955f7eae617b9fab938dc676070dd3fdef991c35734a23c` |
| S6 | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART01_APP_RULES_R1.sql` | `94024d34783da510734661bc9d0ed418716132893318839bd50d7ee67a1700bd` |
| S7 | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART02_SAFETY_R1.sql` | `a638ff5e8c89ca614bdaa97892a7f88b50b0695e7805fd6224b962ff8dade319` |
| S8 | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART04_PRESENCE_R1.sql` | `d33f8b33dc1dd5786819b425a9cf079a0cd72063f2cc12bc6d6119052fad3c00` |
| S9 | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql` | `aefa9bf3f25a9875b4259f8572a5ed2bdc7e61eb375ad002fda2829c0cb1a064` |
| S10 | `preserved/p0-canonical-backend-sql-r1/V2_P0_ART06_PROFILE_PRIVACY_R1.sql` | `87965e42879f3ceff3a3a0608b8e14461c7d2655408f1fb0bcfe18c3e7eee72b` |
| S11 | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_CANONICAL_CANDIDATE.sql` | `6542b7aae12ffdc835fdd0479cae0a10848a65179497d57dbfa01c82701b3972` |
| S12 | `preserved/v2-photo-p1-canonical-production-package-r1-20261103/PHOTO_P1_STORAGE_CONFIG.md` | `321f949029ce6c10938c21f3f7c0997dc5e80b2dedc1c78605bcfa8ff03fdcec` |
| S13 | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M01_ROOMS_IS_PUBLIC_CANDIDATE.sql` | `3e00741ae620eacf3800e63174f5b6768a64c7d68290eaecd1f3c53e4f174de5` |
| S14 | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M02_MESSAGES_COMPAT_CANDIDATE.sql` | `98716528524a3f32e898fa920eb88de10b07793bc05d82ec04ea2b9db019215c` |
| S15 | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M03_PROFILES_EMAIL_CANDIDATE.sql` | `80f0bea178327e68dc8a1de8b484fdda7e13f934032aa4e745313eba9bac010f` |
| S16 | `preserved/v2-production-catalog-canonical-migration-prep-r1-20261103/M04_PROFILES_ACCESS_RESTRICTED_CANDIDATE.sql` | `12e60d6b219156a23cb7480e41941a9075cccb0872b77f95d282752f0815c307` |
| S17 | `../supabase/migrations/202608270001_identity_profiles.sql` | `9540ebafe5f6fe38825086bd59384aacf290608c53639ae7faa015136ec63ecc` |
| S18 | `../supabase/migrations/202608270002_chat_private_moderation.sql` | `59529c7e2c402c2cdf4bf31d840f66e71adfaa55ba534a78bf564a261f113397` |
| S19 | `../supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql` | `6a9b64390588bcbe6c67ecebad1fe2b7860ec5081f087232cc02ca984fae48b6` |

## 1. Identidad, onboarding y ajustes

| OBJECT | OBJECT_TYPE | CURRENT_CANONICAL_SOURCE | QA_CERTIFICATION_SOURCE | RLS_ENABLED_EXPECTED | POLICIES_EXPECTED | ANON_GRANTS | AUTHENTICATED_GRANTS | SERVICE_ROLE_GRANTS | POSTGRES_GRANTS | RPC_EXECUTE_GRANTS | PRODUCTION_CANDIDATE_ACTION | VERIFIER | ROLLBACK_BOUNDARY | CONFIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `auth.users` | Supabase managed table | Supabase Auth; no repo DDL | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` signUp/401 behavior | Supabase-managed | Supabase-managed | none | own session only via Auth API | admin API | owner | Auth HTTP endpoints | `NO_ACTION` | behavior external | Supabase-managed | HIGH |
| `profiles` | table | S17 + S4 + S13 + S15 + S16; grants S1 | S1 final repair: `PROFILE_RLS_READ_OWN_ALLOWED=PASS`, `PROFILE_RLS_READ_PUBLIC_ALLOWED=PASS`, `PROFILE_AUTHENTICATED_PRIVATE_READ_DENIED=PASS`; policy name from S3 + QA differential | true | `profiles_select_self_or_visible` (`id=auth.uid() OR profile_visible=true`, SELECT, authenticated); `profiles_update_self` (`id=auth.uid()`, UPDATE, authenticated) | none (table and any-column SELECT revoked) | `SELECT(id,username,display_name,bio,city,profile_visible,created_at,updated_at)`; `UPDATE(display_name,bio,city)` | `SELECT,INSERT,UPDATE,DELETE` (S1) | owner all | `person_card(uuid)`, `is_eligible(uuid)`, `safety_list_blocked(integer,text)` | **CREATE POLICIES ONLY**. Do not touch grants: S1 owns them. | `PRODUCTION_RLS_GRANTS_VERIFIER_READONLY.sql` §Profiles | `MANUAL_REVIEW_REQUIRED`: dropping policies leaves RLS enabled and denies all | HIGH behavior / MEDIUM policy-name traceability |
| `profile_privacy` | table | S10 | P0 design-only; safety behavior covered by S1 final repair through `person_card` | true | `profile_privacy_own_read` (SELECT, authenticated, `user_id=auth.uid()`) | none | none direct | all | owner | `person_card(uuid)`, `safety_list_blocked(integer,text)` | `REFERENCE_ONLY` (no DDL in P04) | §Privacy | Artifact S10 rollback | MEDIUM |
| `onboarding_completions` | table | S9 | P0 design-only; onboarding behavior exercised in QA profile gate | true | `onboarding_completions_own_read` (SELECT, authenticated, `user_id=auth.uid()`) | none | `SELECT` | all | owner | `onboarding_get_state()`, `onboarding_accept_policy_age(...)`, `onboarding_complete(...)` | `REFERENCE_ONLY` | §Onboarding | Artifact S9 rollback | MEDIUM |
| `onboarding_policy_receipts` | table | S9 | P0 design-only | true | none | none | none | all | owner | onboarding RPC set (server writes) | `REFERENCE_ONLY` | §Onboarding | Artifact S9 rollback | MEDIUM |
| `product_rules` | table | S6 | P0 design-only | true | none | none | none direct | all | owner | `app_get_rules()` | `REFERENCE_ONLY` | §Rules | Artifact S6 rollback | MEDIUM |
| `platform_settings` | table | S11 (creates table and seeds `photo_rules`); S9 seeds `community_policy` / `age_rule` | Photo P1 structural verifier 29/29 (local) | true | none | none | none direct | all | owner | `photo_rules()`, `photo_get_rules()` | `REFERENCE_ONLY` | §Settings | Artifact S11 rollback | HIGH structural |

## 2. Principal M01–M04 y safety

| OBJECT | OBJECT_TYPE | CURRENT_CANONICAL_SOURCE | QA_CERTIFICATION_SOURCE | RLS_ENABLED_EXPECTED | POLICIES_EXPECTED | ANON_GRANTS | AUTHENTICATED_GRANTS | SERVICE_ROLE_GRANTS | POSTGRES_GRANTS | RPC_EXECUTE_GRANTS | PRODUCTION_CANDIDATE_ACTION | VERIFIER | ROLLBACK_BOUNDARY | CONFIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `rooms` | table | S4 + S5 + S13 | S3 + QA differential; `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1` measured one active public `principal` room | true | `rooms_select_active` (SELECT, authenticated, `is_active=true AND is_public=true`); no client write policy | none | `SELECT` | all / bypass | owner | none | **CREATE POLICY + FAIL-CLOSED GRANTS**. Uses canonical S4 predicate restored after M01; QA adapter already filtered `is_public`. | §Rooms | `MANUAL_REVIEW_REQUIRED`; grants `NO_AUTOMATIC_ROLLBACK` | HIGH behavior / MEDIUM predicate adaptation |
| `messages` | table | S18 columns + S14 legacy columns + S2 certified policies | `V2_QA_CHAT_OPIN_FOUNDATION_REMOTE_REPAIR_R1` 38/38; Principal 500 reconciliation; operational closure | true | `messages_select_public` (SELECT, authenticated, `deleted_at IS NULL` + room `is_active AND is_public`); `messages_insert_author` (INSERT, authenticated, `author_id=auth.uid()`, legacy provenance NULL, `is_eligible(auth.uid())`, image bucket `chat-public`, room active/public) | none | `SELECT, INSERT` | all / bypass | owner | none direct | **CREATE POLICIES + FAIL-CLOSED GRANTS**. No UPDATE/DELETE for client. `legacy_message_id` guard applied only if column exists (M02 does not create it). | §Messages | `MANUAL_REVIEW_REQUIRED`; grants `NO_AUTOMATIC_ROLLBACK` | HIGH policy / MEDIUM legacy guard adaptation |
| `blocks` | table | S7 | S1 final repair: `BLOCK_CREATE`, `BLOCK_EFFECTIVE_*`, `FORGED_BLOCK_DENIED`, `UNBLOCK` all PASS; exact RLS is design-only S7 | true | `blocks_select_own` (SELECT, authenticated, `blocker_id=auth.uid()`); no direct write policy | none | `SELECT` | all / bypass | owner | `safety_block(uuid,text)`, `safety_unblock(uuid,text)`, `safety_blocked_between(uuid,uuid)`, `safety_list_blocked(integer,text)` | `REFERENCE_ONLY`; no DDL in P04 | §Blocks | Artifact S7 rollback | MEDIUM |
| `reports` | table | S7 + `PRODUCTION_CANDIDATE_SAFETY_REPORT_TARGET.sql` | S1 final repair: report target/self/forged/reporter/target-mutation all PASS | true | `reports_select_own` (SELECT, authenticated, `reporter_id=auth.uid()`); no direct write policy | none | `SELECT` | all / bypass | owner | `safety_report(text,uuid,text,text,text)`; `safety_report_status(text)` service_role only | `REFERENCE_ONLY`; no DDL in P04 | §Reports | Artifacts S7 + safety target rollback | MEDIUM |
| `presence_leases` | table | S8 | P0 design-only; presence is polling on the client, not certified realtime | true | none | none | none | all | owner | presence RPC set (S8) | `REFERENCE_ONLY`; no realtime publication | §Presence | Artifact S8 rollback | MEDIUM |
| `message_reactions` | table | S4 + S5 | **NONE** — no QA package certifies its RLS/grants | expected true, catalog unverified | legacy `message_reactions_select_public`, `message_reactions_owner` | legacy: none guaranteed | legacy: `SELECT,INSERT,UPDATE,DELETE` | all / bypass | owner | none | `DEFER / NO DDL`; excluded from realtime candidate | INFO only | Not changed; no rollback required | LOW |
| `room_presence` | table | S4 + S5 | No QA realtime certification; client uses 30 s polling | expected true, catalog unverified | legacy room-presence policies | legacy: not certified | legacy: not certified | all / bypass | owner | presence RPC surface reads safe projection | `DEFER / NO DDL` | INFO only | Not changed | LOW |
| `notifications` | table | Migration 011 + S5 | No MVP Principal realtime certification | expected true, catalog unverified | legacy notification policies | legacy: not certified | legacy: not certified | all / bypass | owner | notification service | `DEFER / NO DDL` | INFO only | Not changed | LOW |
| `conversations`, `private_messages`, `private_message_receipts`, `private_typing` | table set | S18 + migration 006 + S5 | Private chat is outside the MVP Principal and the master bundle (ART07/ART08 excluded) | not in scope | legacy private-chat policies | legacy: not certified | legacy: not certified | all / bypass | owner | private-chat RPC | `OUT_OF_SCOPE / NO DDL` | none | Not changed | N/A |

## 3. Photo P1 DB y Storage (SCOTTX-owned surface)

La frase de frontera se aplica literalmente: **SCOTTX sigue siendo owner de Photo Storage, worker host/runtime, `profile-original`, `profile-blurred` y el comportamiento específico de Storage. MORADO no modifica ni reinventa sus policies.** P04 sólo comprueba que existen; no las duplica.

| OBJECT | OBJECT_TYPE | CURRENT_CANONICAL_SOURCE | QA_CERTIFICATION_SOURCE | RLS_ENABLED_EXPECTED | POLICIES_EXPECTED | ANON_GRANTS | AUTHENTICATED_GRANTS | SERVICE_ROLE_GRANTS | POSTGRES_GRANTS | RPC_EXECUTE_GRANTS | PRODUCTION_CANDIDATE_ACTION | VERIFIER | ROLLBACK_BOUNDARY | CONFIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `profile_photo_versions` | table | S11 | Photo P1 local verifier 29/29; PHOTO-02 | true | none | none | none | all | owner | `photo_begin_upload`, `photo_activate`, `photo_cancel`, `photo_get_operation`, `photo_rules`; service-only `photo_set_derivative`, `photo_fail` | `REFERENCE_ONLY` | §Photo | S11 `PHOTO_P1_ROLLBACK.sql` | HIGH structural |
| `photo_reveal_requests` | table | S11 | Photo P1 local verifier 29/29 | true | none | none | none | all | owner | photo reveal RPC set | `REFERENCE_ONLY` | §Photo | S11 rollback | HIGH structural |
| `photo_reveal_events` | table | S11 | Photo P1 local verifier 29/29 | true | none | none | none | all + `USAGE,SELECT` on `photo_reveal_events_id_seq` | owner | audit only, no client execute | `REFERENCE_ONLY` | §Photo | S11 rollback | HIGH structural |
| `storage.objects` policy `profile_original_owner_insert` | Storage policy | S11 + S12 | Photo P1 local verifier SB1–SB7 | Storage-managed | `profile_original_owner_insert` (INSERT, authenticated, `bucket_id='profile-original' AND foldername[1]=auth.uid()`) | none | INSERT only via policy; no SELECT/UPDATE/DELETE | worker via service role | Storage owner | n/a | `REFERENCE_ONLY / NO STORAGE DDL` | existence check only | **NO_AUTOMATIC_ROLLBACK / SCOTTX-owned**; use S11 rollback only with Scottx authorization | HIGH |

## 4. Funciones y RPC

| OBJECT | OBJECT_TYPE | CURRENT_CANONICAL_SOURCE | QA_CERTIFICATION_SOURCE | RLS_ENABLED_EXPECTED | POLICIES_EXPECTED | ANON_GRANTS | AUTHENTICATED_GRANTS | SERVICE_ROLE_GRANTS | POSTGRES_GRANTS | RPC_EXECUTE_GRANTS | PRODUCTION_CANDIDATE_ACTION | VERIFIER | ROLLBACK_BOUNDARY | CONFIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `is_eligible(uuid)` | function SECURITY DEFINER | S9 | P0 design-only; used by QA-certified messages INSERT | n/a | n/a | no EXECUTE | EXECUTE | EXECUTE | owner | `is_eligible(uuid)` | `REFERENCE_ONLY` | §Functions | S9 rollback | MEDIUM |
| `person_card(uuid)`, `safety_list_blocked(integer,text)` | functions SECURITY DEFINER | S10 | Used by QA-certified profile/people reads | n/a | n/a | no EXECUTE | EXECUTE | EXECUTE | owner | both | `REFERENCE_ONLY` | §Functions | S10 rollback | MEDIUM |
| `safety_block(uuid,text)`, `safety_unblock(uuid,text)`, `safety_blocked_between(uuid,uuid)`, `safety_report(text,uuid,text,text,text)` | functions SECURITY DEFINER | S7 | S1 final repair behavioral PASS | n/a | n/a | no EXECUTE | EXECUTE | EXECUTE | owner | listed | `REFERENCE_ONLY` | §Functions | S7 rollback | MEDIUM |
| `safety_report_status(text)` | function SECURITY DEFINER | S7 | S1 final repair (reporter cannot mutate status) | n/a | n/a | no EXECUTE | **no EXECUTE** | EXECUTE | owner | service only | `REFERENCE_ONLY` | §Functions | S7 rollback | MEDIUM |
| `onboarding_get_state()`, `onboarding_accept_policy_age(text,text,boolean,text)`, `onboarding_complete(uuid,text)`, `current_policy_version()`, `current_age_rule_version()`, `onboarding_requirement_state(uuid)` | functions SECURITY DEFINER | S9 | P0 design-only | n/a | n/a | no EXECUTE | EXECUTE | EXECUTE | owner | listed | `REFERENCE_ONLY` | §Functions | S9 rollback | MEDIUM |
| `app_get_rules()` | function SECURITY DEFINER | S6 | P0 design-only | n/a | n/a | no EXECUTE | EXECUTE | EXECUTE | owner | `app_get_rules()` | `REFERENCE_ONLY` | §Functions | S6 rollback | MEDIUM |
| `photo_begin_upload(integer,text)`, `photo_activate(uuid,uuid,text)`, `photo_cancel(uuid,text)`, `photo_get_operation(uuid)`, `photo_rules()`, `photo_get_rules()` | functions SECURITY DEFINER | S11 | Photo P1 local verifier 29/29 | n/a | n/a | no EXECUTE | EXECUTE | EXECUTE | owner | listed | `REFERENCE_ONLY` | §Functions | S11 rollback | HIGH structural |
| `photo_set_derivative(uuid,text,integer)`, `photo_fail(uuid,text)` | functions SECURITY DEFINER | S11 | Photo P1 local verifier 29/29 | n/a | n/a | no EXECUTE | **no EXECUTE** | EXECUTE | owner | service only | `REFERENCE_ONLY` | §Functions | S11 rollback | HIGH structural |

## 5. Decisión de reconciliación de policies

1. **`profiles` nombre.** La evidencia R4 / QA differential usa
   `profiles_select_self_or_visible`. Un verifier antiguo
   (`v2-mvp-profile-people-safety-qa-r1-20261102/READ_ONLY_VERIFIER.sql`) nombra
   `profiles_select_visible`, pero ese verifier figura como
   `NOT_EXECUTED_NO_SQL_CHANNEL_BEHAVIOR_EQUIVALENT_PASS` y el repair final
   comprueba sólo “existe policy SELECT/UPDATE”. El candidato usa el nombre R4
   y **aborta** si encuentra `profiles_select_visible`, para no dejar dos
   policies permisivas OR-eadas. La discrepancia queda como gap de trazabilidad.
2. **`rooms` predicado.** S3/QA usa `is_active=true` porque `is_public` no
   existía entonces. S4 canónico usa `is_active=true AND is_public=true`.
   Después de M01 (S13), el candidato restaura S4: el adaptador ya filtraba
   `is_public`, y la superficie directa queda más cerrada. No se inventa un
   predicado nuevo.
3. **`messages.legacy_message_id`.** La policy QA de S2 lo referencia; M02 (S14)
   no crea esa columna en Production. El candidato incluye el guard sólo si la
   columna existe. Sin la columna no hay superficie de procedencia que cerrar;
   con la columna se conserva exactamente el guard QA.
4. **Policies extra.** El candidato ABORTA si encuentra policies SELECT/INSERT/
   UPDATE adicionales en `profiles`, `rooms` o `messages`. Una policy permisiva
   extra se OR-ea con la nueva y anula el cierre. La limpieza, si hiciera falta,
   exige catálogo P00 y autorización separada.

## 6. Resumen

```text
OBJETOS_EN_MATRIZ = 29 entradas (tablas, set de tablas, policy Storage y funciones)
POLICIES_NUEVAS_EN_P04 = 5
  profiles_select_self_or_visible
  profiles_update_self
  rooms_select_active
  messages_select_public
  messages_insert_author
OBJETOS_REFERENCIADOS_SIN_DDL = blocks, reports, onboarding_*, profile_privacy,
  product_rules, platform_settings, Photo P1 tables, Storage policy, P0 RPC
OBJETOS_DEFERIDOS = message_reactions, room_presence, notifications, private chat
OBJETOS_FUERA_DE_ALCANCE = V2.1 y superficies no MVP
```
