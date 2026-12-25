# CHACTIVO V2 — PHOTO / STORAGE / PRIVACY / ACTOR MATRIX PREP R1

```text
GATE = V2_PHOTO_PRIVACY_STORAGE_ACTOR_MATRIX_PREP_R1
MODE = READ-ONLY SECURITY / PRIVACY AUDIT
DATE = 2026-10-31
QA = lbabocnkvdxjuddbaarn
PRODUCTION = uvggszuvxdrdbaaedqyr
```

## Alcance y regla de evidencia

Este informe prepara la certificación end-to-end de foto, storage, blur y reveal. No ejecuta SQL, no sube ni borra objetos, no muta QA/Production/Storage/Firebase y no modifica frontend. Se mantiene `FROZEN_100`.

La evidencia se separa en cuatro niveles:

1. **Source exists:** contratos y código local presentes.
2. **QA structure exists:** tablas, RPC, buckets y policies descritos por la recertificación QA.
3. **QA behavior certified:** pruebas reales del runtime QA, distinguiendo el boundary server-side de la certificación completa del dominio.
4. **Production behavior certified:** sólo se acepta con pruebas autenticadas sobre Production; no existe actualmente.

La evidencia más fuerte disponible es `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_IMPLEMENTATION_QA_R1.md` (29-10-2026): 15/15 pruebas del handler real, 8/8 de composición y bundle scan sin `service_role` en `.output/public`. Esa evidencia certifica el runtime QA, no la activación de producto ni Production. `capabilities.json` actual mantiene `remoteCertification=false` y `photo.readBlurred`/`photo.readOriginal` con `available=false`, por lo que la UI sigue fail-closed.

## 1. Inventario del dominio

| Elemento | Source exists | QA structure exists | QA behavior | Production structure | Production behavior |
|---|---|---|---|---|---|
| `profile_photo_versions` | YES | YES (recertificación T01–T30) | PARTIAL/endpoint certified | NO V2 substrate; legacy `media_objects` | NO |
| `photo_reveal_requests` | YES | YES | PARTIAL; runtime grant/revoke paths covered | NO | NO |
| `photo_reveal_events` | YES | YES | YES for runtime audit event; lifecycle incomplete | NO | NO |
| `photo_authorize_original` | YES | YES | YES in runtime for owner/reveal/block/replacement | NO V2 RPC substrate | NO |
| `photo_*` rules/operations | YES | YES/partially measured | only read paths runtime-certified | absent as V2 production domain | NO |
| `profile-original` bucket | YES | YES | QA objects used by runtime fixture | NO | NO |
| `profile-blurred` bucket | YES | YES | QA blur bytes served by runtime | NO | NO |
| processing/derivative worker | YES (local processor) | CANDIDATE/fixture harness | NOT certified as deployed consumer | NO | NO |
| orphan scan | YES (local source) | NOT live-certified | NOT RUN by this gate | NO | NO |
| account deletion cleanup | DESIGN/source only | NOT certified | NOT RUN | NO | NO |

Current canonical capability count is 102 features, with 2 marked `CERTIFIED_AVAILABLE` in source but `remoteCertification=false`; this is not a Production enablement signal.

## 2. Buckets

No live bucket listing was performed by this gate. Counts below are the latest safely available evidence; real object names are intentionally omitted.

| ENVIRONMENT | BUCKET | PUBLIC/PRIVATE | PURPOSE | EXPECTED_CONTENT | POLICIES | CURRENT_OBJECT_COUNT_IF_SAFELY_MEASURABLE | READY |
|---|---|---|---|---|---|---|---|
| QA | `profile-original` | PRIVATE | original photo | owner/reveal-authorized bytes only | server-side service-role signing; no browser signed URL | latest runtime report: fixture objects existed; exact current count not remeasured here | PARTIAL |
| QA | `profile-blurred` | PRIVATE | separate blurred derivative | presentation bytes | server-side signing/proxy; bearer + eligibility | latest runtime report: real blur bytes served; exact current count not remeasured here | PARTIAL |
| QA | `chat-private` | PRIVATE | future private media | no launch dependency for this matrix | policy evidence not re-run | not measured | NO |
| QA | `chat-public` | PRIVATE | public-room media | no launch dependency for this matrix | policy evidence not re-run | not measured | NO |
| QA | `card-media` | PRIVATE | card/media surface | no launch dependency for this matrix | policy evidence not re-run | not measured | NO |
| Production | `user-media` | LEGACY/unknown publicness by V2 contract | V1 media | mixed legacy media | policies not fully measurable; V2 buckets absent | not safely measurable | NO |
| Production | `profile-original` | MISSING | V2 original | none | none | 0 by absence of bucket | NO |
| Production | `profile-blurred` | MISSING | V2 derivative | none | none | 0 by absence of bucket | NO |

Production currently has one legacy `user-media` bucket and lacks the separated V2 photo storage substrate. Therefore a Production privacy guarantee cannot be inferred from QA.

## 3. Photo pipeline map

| STEP | FRONTEND | BACKEND | STORAGE | AUTHORIZATION | FAILURE_STATE | CLEANUP | QA_PROOF | PRODUCTION_PROOF |
|---|---|---|---|---|---|---|---|---|
| User selects photo | `PhotoPresentation`/photo ports and upload contracts | `photo.beginUpload` contract | upload target not exposed directly | bearer + onboarding rules expected | contract error | no live cleanup proof | source only | NO |
| Upload | `photo.upload` port, currently fail-closed | operation contract exists | original target must remain server-controlled | owner/session | `BACKEND_NOT_READY`/upload failure | processor/orphan design | local/source only | NO |
| Original object | no direct URL in client | server reads row using service role | `profile-original` QA | owner/reveal path only | 404/403/503 | deletion design only | QA runtime bytes | NO |
| Processing | no client engine | local derivative processor exists; deployed consumer absent | original → blur | server/service role | retryable/failed states | orphan scan source | not deployed | NO |
| Blurred derivative | `photo.readBlurred` receives Blob and creates in-memory object URL | `/api/photo/blur` | `profile-blurred` QA | bearer + eligibility before signing | 401/403/404/503 | replacement path source | 15/15 runtime suite | NO |
| Ready | UI model requires `state=ready` | photo activation contract | both paths recorded in row | server checks state | unavailable until ready | stale versions source | T12 retired deny | NO |
| Presentation | `PhotoPresentation` uses Blob URL; no original path | endpoint proxies bytes | private buckets | no CSS blur as sole barrier | empty/error/loading states | URL revoked on unmount | bundle scan + unit tests | NO |
| Reveal | `PhotoControls` and reveal stream | `photo_authorize_original`, revoke/block checks | original remains private | server re-authorizes every request | 403 after revoke/block/replacement | event audit | T3–T9/T12 runtime | NO |

## 4. Actor matrix

| ACTOR | OBJECT | EXPECTED_ACCESS | QA_CURRENT_EVIDENCE | PRODUCTION_CURRENT_EVIDENCE | MISSING_PROOF | RISK |
|---|---|---|---|---|---|---|
| ANON | original private | DENY | runtime requires bearer; direct anon storage denial in QA recertification | V2 bucket missing; legacy bucket policy not proven | authenticated/anon direct-object probe on final target | P0 privacy if any 200 |
| ANON | blurred derivative | DENY for `/api/photo/*`; no public bucket access | endpoint returns auth failure; QA grants revoke anon | no V2 derivative bucket | final Production probe | unauthorized discovery |
| ANON | metadata | only non-sensitive public projection | no direct metadata exposure in runtime | legacy schema/policies differ | column-level anon projection proof | P1/P0 depending on PII |
| ANON | signed/reveal URL | DENY | no signed URL returned; bundle scan clean | no V2 endpoint | Production host proof | URL leakage |
| ANON | upload target | DENY | contract is authenticated; no live mutation in this gate | no V2 contract | RLS/storage test | storage abuse |
| OWNER | own original | ALLOW only via authenticated server endpoint when ready | T9 200, no reveal grant, audit event | no V2 auth/storage | Production self path | owner lockout or accidental public read |
| OWNER | own blurred | ALLOW presentation | QA runtime blur path; real bytes | no V2 derivative bucket | Production positive path | empty profile / fallback |
| OWNER | own metadata | ALLOW safe projection | row fields stay server-side; no bucket/path client exposure | unknown | schema projection proof | metadata leak |
| AUTHENTICATED_UNRELATED | original without reveal | DENY | T3 403 | no V2 substrate | Production negative probe | unauthorized original |
| AUTHENTICATED_UNRELATED | blurred and eligible | ALLOW presentation | T1 200; eligibility checked before signing | no V2 substrate | Production positive/negative pair | exposing wrong user/row |
| AUTHENTICATED_UNRELATED | reveal request | contractually possible, not enabled in current capabilities | request mutation path remains fail-closed; grant path tested with fixture | absent | request creation/consent test | accidental auto-grant |
| AUTHENTICATED_UNRELATED | overwrite/delete foreign object | DENY | no direct storage path; policy verifier structural | Production policies unknown | direct storage negative probes | destructive cross-user access |
| AUTHORIZED_REVEAL_VIEWER | original | ALLOW only while grant is valid and not blocked/revoked/replaced | T4 200; T5 revoke→403; T6 block→403; T8 replacement→403 | no V2 substrate | Production full matrix | stale authorization |
| AUTHORIZED_REVEAL_VIEWER | blurred | ALLOW if eligible | runtime blur path | no V2 substrate | Production probe | capability mismatch |
| BLOCKED_VIEWER | original | DENY | T6 403; unblock does not resurrect in T7 | no V2 substrate | Production block test | safety bypass |
| BLOCKED_VIEWER | blurred | DENY where safety policy requires | runtime block path covers original; blur policy still needs explicit actor test | unknown | explicit blur-after-block test | residual visibility |
| EXPIRED_REVEAL_VIEWER | original | DENY | no producer for `expired` state; not certified | absent | server-clock expiry test | indefinite reveal |
| EXPIRED_REVEAL_VIEWER | signed URL/cache | no new access; already fetched bytes cannot be retracted | endpoint `private,no-store`; stale in-memory bytes remain possible | no Production proof | cache/reuse test | stale exposure |
| SERVICE_ROLE | original/blur/storage | administrative only, never browser role | server-only route; bundle scan 0 public leaks | Production secret/host not configured for V2 | host secret and audit proof | catastrophic secret exposure |

### Required anonymous answers

```text
ANON_CAN_ACCESS_ORIGINAL = NO (QA runtime/policy evidence; Production V2 bucket absent)
ANON_CAN_ACCESS_BLURRED = NO via photo endpoint; no public bucket grant proven
ANON_CAN_ENUMERATE_BUCKET = NO by intended policy; live final-target recheck required
ANON_CAN_UPLOAD = NO by intended policy; live final-target recheck required
ANON_CAN_OVERWRITE = NO by intended policy; live final-target recheck required
ANON_CAN_DELETE = NO by intended policy; live final-target recheck required
```

### Required unrelated-user answers

```text
UNRELATED_CAN_ACCESS_ORIGINAL = NO in QA runtime (T3); Production UNKNOWN/NO V2 substrate
UNRELATED_CAN_ACCESS_BLURRED = YES only when bearer is eligible in QA runtime; Production unavailable
UNRELATED_CAN_REQUEST_REVEAL = NOT_CERTIFIED (capability remains unavailable)
UNRELATED_CAN_BYPASS_REVEAL = NO in QA runtime (T10 and authorize path)
UNRELATED_CAN_OVERWRITE = NO by intended policy; Production proof missing
UNRELATED_CAN_DELETE = NO by intended policy; Production proof missing
```

## 5. Reveal authority and invalidation

```text
REVEAL_AUTHORITY = server-side bearer identity + photo_authorize_original / owner-self rule
REVEAL_SERVER_ENFORCED = YES in QA runtime
REVEAL_EXPIRY_SERVER_ENFORCED = UNKNOWN (expired producer/state not certified)
BLOCK_REVOKES_ACCESS = YES in QA runtime (next request 403)
SIGNED_URL_TTL = 30 seconds, consumed server-side and never returned to browser
STALE_URL_RISK = PARTIAL: endpoint is private/no-store, but bytes already fetched into a client Blob cannot be retracted
```

The server checks the bearer, version handle, `ready` state and authorization on every original request. The client receives bytes/Blob URLs, not bucket/path/signed URL. `PhotoPresentation.tsx` revokes object URLs on cleanup. This is actual access control, not CSS blur.

## 6. Original vs blurred derivative

- QA uses different buckets (`profile-original` and `profile-blurred`) and different source paths.
- The canonical endpoint consumes the signed URL server-side; `signedURL`, bucket and object path are not returned.
- The canonical client renders a Blob URL; it does not apply CSS blur to an original object.
- Bundle scan in the latest QA runtime report found 0 `service_role`, `profile-original`, `profile-blurred` and `signedURL` patterns in `.output/public`.
- Production does not contain the V2 bucket pair, so the separation is **not deployable there**.
- Legacy/V1 `src/` remains a separate risk surface and is not accepted as evidence for V2 privacy.

```text
BLURRED_DERIVATIVE_SEPARATE = YES in QA source/runtime; NO in Production (substrate missing)
CSS_BLUR_ONLY_RISK = NO for canonical V2 path; UNKNOWN for legacy V1 path
```

## 7. Temporary avatar intersection

`V2_TEMPORARY_AVATAR_SELECTION_CONTRACT_R1.md` remains `BLOCKED / BACKEND CANDIDATE ONLY`. No implementation or activation is performed here. Required invariants for a later gate:

- `REAL_PHOTO` replaces the temporary representation only after backend-confirmed readiness.
- Temporary avatar never points at an original private photo object.
- Expiry cannot reveal or revive a private original.
- `LEGACY_UNOWNED` historical representation has no user-owned private asset.
- The private-chat rule remains `OWNER_DECISION_PENDING`.

## 8. Block relationships and deletion

QA runtime proves the following current behavior: a live reveal returns 200; revoke returns 403 on the next request; `safety_block` returns 403; unblock does not resurrect; replacement invalidates the old version and does not transfer its grant. This is a QA runtime proof, not Production proof.

Expiration is not closed: the source contains an expired state, but the latest runtime report says no producer emits it. Therefore `OWNER/SECURITY_DECISION_REQUIRED` remains for expiry semantics and clock authority.

The source contains an orphan scanner and a derivative processor, and a separate account-deletion design exists. No live QA/Production cleanup run was authorized or executed. `ORPHAN_CLEANUP_READY=SOURCE_ONLY_NOT_CERTIFIED`; `DELETE_PRIVACY_READY=DESIGN_ONLY`.

## 9. Frontend security review

| Check | Result |
|---|---|
| Original URL stored in React state | NO; bytes become in-memory Blob URL |
| Bucket/path exposed to browser | NO in canonical endpoint contract |
| Signed URL exposed | NO; consumed server-side |
| Service role in client bundle | NO in latest QA bundle scan |
| Original object blurred only with CSS | NO in canonical path |
| Sensitive URL logged | handler log contract excludes paths/tokens; operational logging still needs deploy review |
| Metadata minimization | partial; safe projection contract exists, Production column-level proof missing |
| Cache behavior | `private, no-store`; already fetched bytes cannot be revoked retroactively |

## 10. QA certification package (prepared, not executed here)

The following package is the minimum promotion gate. Tests must run against QA with real bearer sessions and disposable objects; `service_role` may configure fixtures but cannot substitute for actor assertions.

| ID | Test | Expected |
|---|---|---|
| PHOTO-01 | anonymous original | 401/403; no bytes |
| PHOTO-02 | unrelated authenticated original | 403; no bytes |
| PHOTO-03 | owner original | 200 only via server endpoint when ready |
| PHOTO-04 | eligible blur presentation | 200 bytes from separate derivative |
| PHOTO-05 | authorized reveal | 200 original, no signed URL leak |
| PHOTO-06 | unauthorized reveal | 403 |
| PHOTO-07 | expired/revoked reveal | 403; server clock, not client time |
| PHOTO-08 | blocked viewer | 403 for defined original/blur policy |
| PHOTO-09 | foreign overwrite | 401/403; object unchanged |
| PHOTO-10 | foreign delete | 401/403; object unchanged |
| PHOTO-11 | signed URL TTL/cache | TTL ≤ policy; URL never reaches browser; stale behavior documented |
| PHOTO-12 | CSS blur is not sole barrier | direct original request denied even when visual blur exists |
| PHOTO-13 | object enumeration | anon/unrelated cannot list or infer foreign paths |
| PHOTO-14 | replacement invalidation | old grant/version denied; new version does not inherit |
| PHOTO-15 | orphan/processing failure | failed upload/processing leaves no accessible original or orphan policy result |
| PHOTO-16 | deletion | original, blur, metadata, grants and URLs follow approved retention policy |
| PHOTO-17 | service-role boundary | public bundle/source has no service secret or object path |
| PHOTO-18 | regression | Chat/requests/notifications/profile counts unchanged |

Required evidence per test: QA project ref, actor IDs (redacted), request path/method/status, response byte count, relevant policy/RPC result, timestamp, artifact SHA and cleanup result. Never include real object paths or secrets in the report.

## 11. Production promotion requirements

Promotion is forbidden until all of the following exist:

1. Production V2 `profile-original` and `profile-blurred` buckets with private policies and no anonymous grants.
2. Production `profile_photo_versions`, reveal tables, functions, constraints, triggers and grants matching the approved contract.
3. Supabase Auth/session cutover so the endpoint receives a real V2 bearer.
4. Server host secret bound to the same Production project; service role absent from client bundle.
5. Authenticated actor matrix PHOTO-01..18 against Production or an explicitly equivalent promotion proof.
6. Processing consumer/blur recipe and orphan/deletion policy certified; not merely local source.
7. Capability manifest updated by its owner only after evidence; no fixture gate bypass.
8. Rollback and incident procedure for accidental exposure, stale URLs, blocked/revoked grants and object cleanup.

## 12. Classification

### P0_SECURITY

1. Production still uses the legacy `user-media` substrate and lacks the V2 separated buckets/RPC domain; access-control parity is not demonstrated.
2. Production V2 bearer/host-secret path is not deployed; the endpoint cannot be treated as a live privacy boundary.

### P0_PRIVACY

1. No Production proof that an original object is private, non-enumerable, non-overwritable and non-deletable by unrelated actors.

### P0.5

1. QA runtime boundary is certified, but full processing producer, expiry, orphan cleanup and deletion are not certified.
2. `capabilities.json` remains fail-closed (`remoteCertification=false`); activation requires an evidence-owned follow-up.

### P1

- retention/cache telemetry and stale-URL observability;
- legacy V1 privacy-surface census;
- operational alerting for failed/retryable processing;
- deeper metadata minimization and deletion audit.

### UNKNOWN / OWNER_DECISION

- exact expiry duration and revocation semantics for an `expired` reveal;
- whether blocking must hide an already downloaded blur;
- temporary-avatar/private initiation policy;
- Production RLS policy rows and publication data that cannot be measured without a SQL channel.

## 13. Required final output

```text
GATE = V2_PHOTO_PRIVACY_STORAGE_ACTOR_MATRIX_PREP_R1

QA_PHOTO_STRUCTURE = YES (23 tables / 53 RPC package; 5 QA buckets; reveal tables present)
QA_PHOTO_BEHAVIOR_CERTIFIED = PARTIAL (runtime boundary 15/15 + composition 8/8; full lifecycle/domain not closed)

PRODUCTION_PHOTO_STRUCTURE = NO/PARTIAL (legacy user-media only; V2 bucket/domain absent)
PRODUCTION_PHOTO_BEHAVIOR_CERTIFIED = NO

ORIGINAL_PRIVATE_ENFORCED_QA = YES for certified runtime path; direct full-domain package still partial
ORIGINAL_PRIVATE_ENFORCED_PRODUCTION = NO (V2 substrate and actor proof absent)

BLURRED_DERIVATIVE_SEPARATE = YES_QA / NO_PRODUCTION
CSS_BLUR_ONLY_RISK = NO canonical V2 / UNKNOWN legacy V1

REVEAL_SERVER_ENFORCED = YES_QA_RUNTIME
REVEAL_EXPIRY_ENFORCED = UNKNOWN
BLOCK_RELATIONSHIP_ENFORCED = YES_QA_RUNTIME

ANON_ORIGINAL_ACCESS = DENY_QA; PRODUCTION_NOT_PROVABLE
UNRELATED_ORIGINAL_ACCESS = DENY_QA_RUNTIME; PRODUCTION_NOT_PROVABLE
AUTHORIZED_REVEAL_ACCESS = ALLOW_QA_RUNTIME; PRODUCTION_NOT_AVAILABLE

STORAGE_RLS_READY_QA = PARTIAL (structural/grant evidence plus runtime; actor package not fully closed)
STORAGE_RLS_READY_PRODUCTION = NO

ORPHAN_CLEANUP_READY = SOURCE_ONLY_NOT_CERTIFIED
DELETE_PRIVACY_READY = DESIGN_ONLY

QA_ACTOR_MATRIX_DEFINED = YES
QA_TEST_PACKAGE_DEFINED = YES

REAL_P0_BLOCKERS =
1. Production lacks the V2 private original/blurred storage and photo/reveal substrate.
2. Production has no deployed/authenticated V2 endpoint proof or service-role host binding.
3. Production actor/RLS/storage behavior, processing, expiry and cleanup remain uncertified.

OWNER_DECISIONS_REQUIRED = expiry/revocation semantics; block-vs-blur behavior; temporary-avatar private policy; promotion scope

QA_CHANGED = NO
PRODUCTION_CHANGED = NO
STORAGE_CHANGED = NO
DEPLOY = NO

FINAL_VERDICT = V2_PHOTO_PRIVACY_STORAGE_ACTOR_MATRIX_PREP_R1_READY_FOR_QA_CERTIFICATION
```

STOP.
