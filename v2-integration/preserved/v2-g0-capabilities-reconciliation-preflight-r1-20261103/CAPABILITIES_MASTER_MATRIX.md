# CAPABILITIES MASTER MATRIX

## Gate: `V2_G0_CAPABILITIES_RECONCILIATION_PREFLIGHT_R1`

- **Mode**: `STRICT_READ_ONLY`
- **Date**: 2026-11-03
- **Repo**: `C:/Users/Lenovo/Desktop/proyectos desplegados importante/gay chat`
- **Branch**: `integrar-cambios` · **HEAD**: `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc`
- **QA project**: `lbabocnkvdxjuddbaarn` · **Production**: `uvggszuvxdrdbaaedqyr` (untouched)
- **Canonical manifest**: `v2-integration/approved/src/contracts/capabilities.json`
  - `capabilitiesRevision = r11-rooms-20261102.1`
  - `sha256 = aa97172fd2ca504a025edca5ad337e1a178fb53163fe1ed18504480d22a472a8`
  - matches `manifestSha256After` declared by `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1` → **manifest integrity verified**
  - `mtime = 2026-11-02T21:33:46Z`
  - `remoteCertification = false` · `scopeRevision = "unbound"`
- **Total features in canonical manifest**: `102`
- **Available (`CERTIFIED_AVAILABLE`, `available:true`)**: `26`

This document is a **reconciliation**, not a freeze. No file outside this packet was written.

---

## 0 · Column semantics

| Column | Meaning |
| --- | --- |
| `CAPABILITY_ID` | Exact `operation` string in `src/contracts/capabilities.json` (real name, never invented) |
| `FEATURE` | Product surface the operation serves |
| `SOURCE_LOCATION` | Real files in `v2-integration/approved/src/**` (verified to exist) |
| `BACKEND_DEPENDENCY` | RPC / table / bucket / host the operation needs at runtime |
| `ROUTE_DEPENDENCY` | Route file that renders the surface (`src/routes/**`) |
| `UI_SURFACE` | Component that invokes the operation |
| `V2_CLASSIFICATION` | `V2.0_REQUIRED` · `V2.0_SUPPORTING` · `V2.1_DEFERRED` · `EXCLUDED_NOT_NEEDED_V2` |
| `QA_CERTIFICATION` | Certifying gate + measured result, or `NOT_CERTIFIED` |
| `PRODUCTION_DEPENDENCY` | `NONE` · `QA_ONLY` · `PRODUCTION_PENDING` · `OWNER_DECISION` |
| `CURRENT_STATE` | Value in the canonical manifest + source reality |
| `G0_STATE` | Bucket assigned by this gate |

---

## 1 · V2.0 — Certified (26)

All 26 rows are `CERTIFIED_AVAILABLE` / `available:true` / non-null evidence in the canonical manifest, and every `SOURCE_LOCATION` was confirmed present on disk during this gate.

| CAPABILITY_ID | FEATURE | SOURCE_LOCATION | BACKEND_DEPENDENCY | ROUTE_DEPENDENCY | UI_SURFACE | V2_CLASSIFICATION | QA_CERTIFICATION | PRODUCTION_DEPENDENCY | CURRENT_STATE | G0_STATE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `app.getRules` | Product rules | `src/v2/onboarding-ports.ts` | RPC `app_get_rules()` rev `2026-10-28` | `_app.tsx` loader | `views.tsx` (`WithRules`) | V2.0_REQUIRED | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` 37/37 PASS | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `auth.getState` | Session read | `src/v2/auth/supabase-auth-session.ts`, `session-vault.ts`, `auth-ports.ts` | GoTrue `v2.197.0`; `onboarding_get_state`; `is_eligible` | `_app.tsx`, `entrar.tsx`, `crear-cuenta.tsx` | `AuthForms.tsx`, `EligibilityGate.tsx` | V2.0_REQUIRED | AUTH-03/04/05/08 PASS (live) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `auth.signIn` | Login | `src/v2/auth/supabase-auth-session.ts` | GoTrue `/auth/v1/token` | `src/routes/entrar.tsx` | `AuthForms.tsx` | V2.0_REQUIRED | AUTH-03 PASS (live) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `auth.signUp` | Signup | `src/v2/auth/supabase-auth-session.ts`, `src/v2/profile-bootstrap.ts` | GoTrue `/auth/v1/signup`; `POST /api/profile/bootstrap` | `src/routes/crear-cuenta.tsx` | `AuthForms.tsx` | V2.0_REQUIRED | AUTH-01 PARCIAL (QA `over_email_send_rate_limit`); `AUTH_SIGNUP` unit PASS | PRODUCTION_PENDING (DEP-2 email) | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `auth.signOut` | Logout | `src/v2/auth/session-vault.ts` | GoTrue `/auth/v1/logout` | `_app.tsx` | `AppShell.tsx` | V2.0_REQUIRED | AUTH-07 / `D.AUTH_LOGOUT` PASS (live) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `onboarding.getState` | Onboarding state | `src/v2/onboarding-ports.ts` | RPC `onboarding_get_state`, `is_eligible` | `incorporacion/index.tsx`, `incorporacion/foto.tsx` | `EligibilityGate.tsx` | V2.0_REQUIRED | `ONBOARDING_STATE` + actors A–E PASS (live) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `onboarding.acceptPolicyAge` | Age eligibility + policy receipt | `src/v2/onboarding-ports.ts` | RPC `onboarding_accept_policy_age`; table `onboarding_policy_receipts` | `incorporacion/index.tsx` | `EligibilityGate.tsx` | V2.0_REQUIRED (`age.eligibility`, `community_policy.receipt`) | `AGE_RECEIPT` + `POLICY_RECEIPT` PASS (live) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `onboarding.complete` | Onboarding close | `src/v2/onboarding-ports.ts` | RPC `onboarding_complete`; table `onboarding_completions` | `incorporacion/foto.tsx` | `EligibilityGate.tsx` | V2.0_REQUIRED | actor D → `stage=complete`, `is_eligible=true` PASS (live) | PRODUCTION_PENDING; surface gated by DEP-1 norms | CERTIFIED_AVAILABLE (see GAP-06) | CERTIFIED_V2_0 |
| `profile.getOwn` | Own profile | `src/v2/profile-people-safety-ports.ts` | `profiles` own-select RLS | `_app/perfil.tsx` | `ProfileHeader.tsx`, `ProfileEditor.tsx` | V2.0_REQUIRED | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` 97/97 PASS | PRODUCTION_PENDING (trigger candidate) | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |

| `profile.get` | Public profile | `src/v2/profile-people-safety-ports.ts` | `profiles` public projection RLS | `_app/u/$personId.tsx` | `ProfileHeader.tsx` | V2.0_REQUIRED | 97/97 PASS (`profileEmailCrossReadAfter = DENIED`) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `profile.updateOwn` | Profile edit | `src/v2/profile-people-safety-ports.ts`, `src/server/profile/update-handler.ts` | `profiles` own-update RLS | `_app/perfil.tsx`, `_app/ajustes/$section.tsx` | `ProfileEditor.tsx` | V2.0_REQUIRED | 97/97 PASS (`profileForeignUpdateDenied`) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `people.list` | People directory | `src/v2/profile-people-safety-ports.ts`, `src/server/people/handler.ts` | people listing RPC/RLS | `_app/personas.tsx`, `_app/ahora.tsx` | `views.tsx` cards + QuickView | V2.0_REQUIRED | 97/97 PASS (`PEOPLE_HIDDEN_FILTER`, `PEOPLE_BLOCK_FILTER_QA`) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `safety.block` | Block | `src/v2/profile-people-safety-ports.ts` | `blocks` insert RLS | `_app/u/$personId.tsx` | `SafetyActions.tsx` | V2.0_REQUIRED | CERTIFIED_AVAILABLE (pre-repair gate) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `safety.unblock` | Unblock | `src/v2/profile-people-safety-ports.ts` | `blocks` delete RLS | `_app/u/$personId.tsx` | `SafetyActions.tsx` | V2.0_REQUIRED | CERTIFIED_AVAILABLE | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `safety.report` | Report | `src/v2/profile-people-safety-ports.ts` | `safety_reports` insert + target validation | `_app/u/$personId.tsx` | `SafetyActions.tsx` | V2.0_REQUIRED | 97/97 PASS (`reportSelfDenied`, `reportRetryIdempotent`, `reportForgedReporterDenied`) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `rooms.list` | Room list | `src/v2/rooms-ports.ts` | room listing RPC (`is_eligible` authority) | `_app/chat/salas/index.tsx`, `_app/ahora.tsx` | `RoomsPane.tsx`, `ChatShell.tsx` | V2.0_REQUIRED | `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1` 63/63 PASS | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `rooms.listMessages` | **principal.history** | `src/v2/rooms-ports.ts` | `messages` select, room `principal` | `_app/chat/salas/$threadId.tsx` | `MessageList` (`ChatParts.tsx`) | V2.0_REQUIRED | 63/63 PASS + `V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1` = `PRINCIPAL500_QA_IMPORT_CERTIFIED` (500 rows, 33 replies, 0 dup) | PRODUCTION_PENDING (import is QA-only) | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `rooms.send` | Room send | `src/v2/rooms-ports.ts` | `messages` insert, idempotent `clientId` = `messages.id` | `_app/chat/salas/$threadId.tsx` | `Composer` (`ChatParts.tsx`) | V2.0_REQUIRED | 63/63 PASS (`ROOMS_SEND_RETRY_IDEMPOTENT`, `ROOMS_SEND_FORGED_ACTOR_DENIED` 403) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `photo.getRules` | Photo rules | `src/v2/photo-ports.ts` | RPC `photo_get_rules()` (maxBytes 10485760, min 320×320) | `incorporacion/foto.tsx` | `PhotoPipeline.tsx` | V2.0_REQUIRED | `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` = `QA_CERTIFIED` | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `photo.beginUpload` | Upload start | `src/v2/photo-ports.ts` | begin-upload RPC (operation row) | `incorporacion/foto.tsx` | `PhotoPipeline.tsx` | V2.0_REQUIRED | `QA_CERTIFIED` | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `photo.upload` | **photo.upload** | `src/v2/photo-ports.ts`, `src/server/photo/route.ts`, `src/server/photo/handler.ts` | Storage `photo-original` bucket, signed path | `incorporacion/foto.tsx` | `PhotoPipeline.tsx` | V2.0_REQUIRED | `QA_CERTIFIED` + E2E 26/26 | PRODUCTION_PENDING (worker host not assigned) | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `photo.getOperation` | **photo.ready** state | `src/v2/photo-ports.ts` (`pending_upload → processing → ready → failed → retired`) | get-operation RPC | `incorporacion/foto.tsx` | `PhotoPipeline.tsx` | V2.0_REQUIRED | `QA_CERTIFIED` | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `photo.activate` | Activate ready photo | `src/v2/photo-ports.ts` | activate RPC (version bump) | `incorporacion/foto.tsx` | `PhotoPipeline.tsx` | V2.0_REQUIRED | `QA_CERTIFIED` | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `photo.cancel` | Cancel upload | `src/v2/photo-ports.ts` | cancel RPC | `incorporacion/foto.tsx` | `PhotoPipeline.tsx` | V2.0_REQUIRED | `QA_CERTIFIED` | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `photo.readBlurred` | **photo.blurred_derivative** | `src/v2/photo-ports.ts`, `src/server/photo/derivative/{engine,processor,supabase-io}.ts` | `photo-blurred` bucket via `GET /api/photo/blur` (bearer) | `_app/perfil.tsx`, `_app/personas.tsx`, `_app/u/$personId.tsx` | `PhotoPresentation.tsx` | V2.0_REQUIRED | `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_IMPLEMENTATION_QA_R1` + `V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1` (85/85) | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |
| `photo.readOriginal` | **photo.private_original** | `src/v2/photo-ports.ts`, `src/server/photo/route.ts` | private original bucket, owner-only | `_app/perfil.tsx` (owner) | `PhotoPresentation.tsx` | V2.0_REQUIRED | `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_IMPLEMENTATION_QA_R1` — 200 `image/jpeg` to owner bearer | PRODUCTION_PENDING | CERTIFIED_AVAILABLE | CERTIFIED_V2_0 |

---

## 2 · V2.0 — Declared but NOT certified (15) → `PENDING_V2_0`

Inside the declared V2.0 audit surface (routes/pages exist under `approved/src/routes`), but the canonical manifest keeps them unavailable. All stay **fail-closed** at runtime through `src/v2/availability.ts` (`gatePorts`) → `BACKEND_NOT_READY`.

| CAPABILITY_ID | FEATURE | SOURCE_LOCATION | BACKEND_DEPENDENCY | ROUTE_DEPENDENCY | UI_SURFACE | V2_CLASSIFICATION | QA_CERTIFICATION | PRODUCTION_DEPENDENCY | CURRENT_STATE | G0_STATE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `app.getAvailability` | Availability | — (no port) | no certified endpoint | — | — | V2.0_REQUIRED | NOT_CERTIFIED | NONE | NOT_IMPLEMENTED_YET | PENDING_V2_0 |
| `auth.requestRecovery` | Password recovery | `src/v2/auth/auth-ports.ts` | GoTrue recovery + authorized callback | `src/routes/recuperar.tsx` | `AuthForms.tsx` | V2.0_SUPPORTING | NOT_CERTIFIED (`MANIFEST_PROMOTION.json.stillBlocked`) | OWNER_DECISION | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_V2_0 |
| `auth.completeRecovery` | Password reset | `src/v2/auth/auth-ports.ts` | GoTrue `PATCH /auth/v1/user` | `src/routes/restablecer.tsx` | `AuthForms.tsx` | V2.0_SUPPORTING | NOT_CERTIFIED (`stillBlocked`) | OWNER_DECISION | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_V2_0 |
| `safety.listBlocked` | Blocked list | `src/v2/profile-people-safety-ports.ts` | `blocks` list select | `_app/ajustes/$section.tsx:68` | settings list | V2.0_SUPPORTING | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_V2_0 |
| `safety.listOwnReports` | Own reports | `src/v2/profile-people-safety-ports.ts` | `safety_reports` own select | `_app/ajustes/$section.tsx` | settings list | V2.0_SUPPORTING | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_V2_0 |
| `ahora.getSummary` | **/ahora dashboard** | `src/routes/_app/ahora.tsx:140` | no certified summary RPC | `_app/ahora.tsx` | `PeopleSection` + `RoomsList` | V2.0_REQUIRED | NOT_CERTIFIED | NONE | NOT_IMPLEMENTED_YET | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `presence.join` | Live presence | `src/components/v2/PresenceControls.tsx`, `_app/ahora.tsx:138` | presence lease RPC/table | `_app/ahora.tsx`, `_app/chat/salas/$threadId.tsx` | `PresenceControls.tsx` | V2.0_REQUIRED | NOT_CERTIFIED | NONE | NOT_IMPLEMENTED_YET | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `presence.heartbeat` | Presence lease | `src/components/v2/PresenceControls.tsx` | presence lease RPC | `_app/ahora.tsx` | `PresenceControls.tsx` | V2.0_SUPPORTING | NOT_CERTIFIED | NONE | NOT_IMPLEMENTED_YET | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `presence.leave` | Presence exit | `src/components/v2/PresenceControls.tsx` | presence lease RPC | `_app/ahora.tsx` | `PresenceControls.tsx` | V2.0_SUPPORTING | NOT_CERTIFIED | NONE | NOT_IMPLEMENTED_YET | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `notifications.list` | Notifications inbox | `src/routes/_app/notificaciones.tsx:23` | notifications RPC/table | `_app/notificaciones.tsx` | `components/v2/notifications/*` | V2.0_SUPPORTING | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_V2_0 |
| `notifications.markRead` | Mark read | `src/components/v2/notifications/*` | notifications update RPC | — | bell + inbox | V2.0_SUPPORTING | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_V2_0 |
| `notifications.markAllRead` | Mark all read | `src/components/v2/notifications/*` | notifications update RPC | — | inbox | V2.0_SUPPORTING | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_V2_0 |
| `preferences.get` | Preferences read | `src/routes/_app/ajustes/$section.tsx:34` | `profile_private_settings` read | `_app/ajustes/$section.tsx` | settings switches | V2.0_SUPPORTING | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_V2_0 |
| `preferences.updatePrivacy` | Privacy prefs | `src/routes/_app/ajustes/$section.tsx` | `profile_private_settings` update | `_app/ajustes/$section.tsx` | settings switches | V2.0_SUPPORTING | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_V2_0 |
| `preferences.updateTheme` | Theme prefs | `src/routes/_app/ajustes/$section.tsx` | theme persistence | `_app/ajustes/$section.tsx` | settings switches | V2.0_SUPPORTING | NOT_CERTIFIED | NONE (local theme still works) | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_V2_0 |

---

## 3 · V2.1 / DEFERRED — `DEFERRED / MUST_NOT_BLOCK_G0_IF_ISOLATED` (46)

Nothing was deleted. Every entry stays declared in the manifest as unavailable. Deferred surfaces are either **isolated fail-closed** (route renders `HiddenSurface`) or **blocked** (documented per row).

| CAPABILITY_ID | FEATURE | SOURCE_LOCATION | BACKEND_DEPENDENCY | ROUTE_DEPENDENCY | UI_SURFACE | V2_CLASSIFICATION | QA_CERTIFICATION | PRODUCTION_DEPENDENCY | CURRENT_STATE | G0_STATE |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `privateChat.list` | Private inbox | `src/components/v2/ChatShell.tsx` (`InboxList`) | `privateChat` RPCs | `_app/chat/privados/index.tsx` → `HiddenSurface` | `ChatShell` (dead branch) | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX / `available:false` | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `privateChat.open` | Open thread | `src/components/v2/RequestActions.tsx:18` | privateChat RPC | `_app/chat/privados/$threadId.tsx` → `HiddenSurface` | `RequestActions.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `privateChat.getMessages` | Thread history | `src/components/v2/ChatShell.tsx:240` | privateChat RPC | same | `ChatParts.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `privateChat.send` | Private send | `src/components/v2/ChatShell.tsx` | privateChat RPC | same | `Composer` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `privateChat.markDelivered` | Delivery receipt | `src/components/v2/MessageReceipts.tsx` | privateChat RPC | same | `MessageReceipts.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `privateChat.markRead` | Read receipt | `src/components/v2/MessageReceipts.tsx` | privateChat RPC | same | `MessageReceipts.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `requests.list` | Requests inbox | `src/components/v2/RequestsPane.tsx` | `requests` RPC | `_app/chat/solicitudes.tsx` → `HiddenSurface` | `RequestsPane.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `requests.send` | Send request | `src/components/v2/RequestActions.tsx` | `requests` RPC | — | `RequestActions.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `requests.respond` | Accept / reject | `src/components/v2/RequestActions.tsx` | `requests` RPC | same | `RequestActions.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `requests.cancel` | Cancel request | `src/components/v2/RequestActions.tsx` | `requests` RPC | same | `RequestActions.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | PENDING_RECONCILIATION_FROM_ACTIVE_WRITER |
| `photo.requestReveal` | **Reveal request** | `src/components/v2/RevealRequests.tsx` | reveal RPCs | `_app/u/$personId.tsx` (guarded) | `RevealRequests.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `photo.listRevealRequests` | Reveal list | `RevealRequests.tsx:17`, `src/v2/streams.ts` (`reveal`) | reveal RPCs | same | `RevealRequests.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `photo.respondReveal` | Grant / deny | `src/components/v2/RevealRequests.tsx` | reveal RPCs | same | `RevealRequests.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `photo.cancelReveal` | Cancel ask | `src/components/v2/RevealRequests.tsx` | reveal RPCs | same | `RevealRequests.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `photo.revokeReveal` | Revoke grant | `src/components/v2/RevealRequests.tsx` | reveal RPCs | same | `RevealRequests.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |

| `opin.list` | **OPIN feed** | `src/components/v2/OpinActions.tsx`, `Essences.tsx` | `opin` RPCs | `_app/opin/index.tsx` → `HiddenSurface` | `PreservedPage.tsx:36` (`HIDDEN_SURFACES`) | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.get` | OPIN detail | `src/components/v2/views.tsx:70` | `opin` RPCs | `_app/opin/$opinId.tsx` → `HiddenSurface` | dead branch | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.create` | New OPIN | `src/components/v2/OpinActions.tsx` | `opin` RPCs | `_app/opin/new.tsx` (hidden) | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.update` | Edit OPIN | `src/components/v2/OpinActions.tsx` | `opin` RPCs | hidden | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.setState` | Discussion state | `src/components/v2/OpinActions.tsx` | `opin` RPCs | hidden | `OpinActions.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.remove` | Delete OPIN | `src/components/v2/OpinActions.tsx` | `opin` RPCs | hidden | `OpinActions.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.listComments` | Comments read | `src/contracts/ports.ts` | `opin` RPCs | hidden | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.addComment` | Add comment | `src/contracts/ports.ts` | `opin` RPCs | hidden | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.removeComment` | Remove comment | `src/contracts/ports.ts` | `opin` RPCs | hidden | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.setLike` | Like | `src/components/v2/OpinActions.tsx` | `opin` RPCs | hidden | `OpinActions.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.setReaction` | Reaction | `src/components/v2/OpinActions.tsx` | `opin` RPCs | hidden | `OpinActions.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.setFavorite` | Favorite | `src/components/v2/OpinActions.tsx` | `opin` RPCs | hidden | `OpinActions.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.listFavorites` | Favorites list | `src/contracts/ports.ts` | `opin` RPCs | hidden | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.shareIntent` | Share | `src/components/v2/OpinActions.tsx:42` | `opin` RPCs | hidden | `OpinActions.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.reply` | OPIN replies | `src/contracts/ports.ts` | replies RPC | hidden | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `opin.historical` | Historical mode | `src/v2/streams.ts`, `availability.ts` | historical read RPC | hidden | OPIN tabs | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `socialAlbum` | **Album reveal / Album Pass** | `src/components/v2/AlbumPanel.tsx` | album grants + pass balance | hidden | `AlbumPanel.tsx` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `notificationPreferences.read` | **Advanced notifications** | `src/components/v2/notifications/*` | `notification_preferences` (absent) | `_app/ajustes/$section.tsx` | settings | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `notificationPreferences.update` | **Advanced notifications** | `src/components/v2/notifications/*` | `notification_preferences` (absent) | `_app/ajustes/$section.tsx` | settings | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |

| `push.subscribe` | Web Push subscribe | — (no port) | `push_subscriptions` (absent), VAPID public key | — | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `push.unsubscribe` | Push revoke | — | `push_subscriptions` (absent) | — | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `push.subscriptionStatus` | Push status | — | `push_subscriptions` (absent) | — | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `push.delivery.serverOnly` | Push delivery | — | outbox + VAPID private key | — | — | V2.1_DEFERRED | NOT_CERTIFIED | OWNER_DECISION | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `realtime.auth` | Auth stream | `src/v2/streams.ts`, `src/v2/availability.ts` | Supabase Realtime | `_app.tsx` | `subscribe` gate | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `realtime.conversation` | Conversation stream | `src/v2/streams.ts` | Realtime | hidden | `subscribe` gate | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `realtime.room` | Room stream | `src/v2/streams.ts` | Realtime | `_app/chat/salas/$threadId.tsx` | `useStream` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `realtime.notifications` | Notification stream | `src/v2/streams.ts` | Realtime | — | bell | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `realtime.opin` | OPIN stream | `src/v2/streams.ts` | Realtime | hidden | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `realtime.presence` | Presence stream | `src/v2/streams.ts` | Realtime | `_app/ahora.tsx` | `PresenceControls` | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | AVAILABLE_AFTER_BOUNDED_FIX | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `realtime.requests` | Requests stream | `src/v2/streams.ts` | Realtime | hidden | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |
| `realtime.reveal` | Reveal stream | `src/v2/streams.ts` | Realtime | hidden | — | V2.1_DEFERRED | NOT_CERTIFIED | PRODUCTION_PENDING | NOT_IMPLEMENTED_YET | DEFERRED_MUST_NOT_BLOCK_G0_IF_ISOLATED |

### Non-manifest deferred surfaces (3) — no declared operation, must not block `G0`

| surface | classification | source | why it is not a capability |
| --- | --- | --- | --- |
| **Esencias** | V2.1_DEFERRED, isolated | `Essences.tsx`, `PreservedPage.tsx:36`, routes `_app/esencias/*` → `HiddenSurface` | presentation only; the manifest has no `essences.*` operation |
| **Premium** | V2.1_DEFERRED, not exposed | `AlbumPanel.tsx` (Album Pass), proposals | no manifest operation, no certified backend (assistant truth blocks premium claims) |
| **Temporary avatars (24 h)** | V2.1_DEFERRED, internal | `src/v2/temporary-avatar.ts`, `TemporaryAvatar.tsx` | `participationOf()` feeds `READ_ONLY` presentation; no certified write path |

---

## 4 · EXCLUDED — `NOT_NEEDED_V2` (15)

Declared `NOT_NEEDED_V2` in the canonical manifest. No route, no surface, no backend promise. `G0_STATE = EXCLUDED`.

```text
guest · firebaseRuntime · paidVerification · selfieDocument · forum · events
rewards · gaming · featuredAds · typing · deviceSessions · accountDeletion
personFavorites · personFollow · adminPrototype
```

---

## 5 · Arithmetic and reconciliation of the 102

```text
CERTIFIED_V2_0                = 26
PENDING_V2_0                  = 15
DEFERRED_V2_1 (manifest ops)  = 46
EXCLUDED_NOT_NEEDED_V2        = 15
                              ----
TOTAL                         = 102   ✓ exact match with manifest feature count

NON-MANIFEST DEFERRED SURFACES = 3
  Esencias · Premium · Temporary avatars  (no declared operation; presentation only)
```

### Named capability-truth conflicts found (no source changed)

| id | conflict | evidence |
| --- | --- | --- |
| **GAP-01** | Two stale manifest copies disagree with the canonical one | `v2-integration/capabilities.json` and `v2-integration/approved/delivery/PENDING_CAPABILITIES.json` are both `r7-design2-20261022.1` with **0 available**; canonical is `r11-rooms-20261102.1` with **26 available** |
| **GAP-02** | `remoteCertification = false` with no written decision | canonical manifest field; `G0_ENTRY_CHECKLIST.md` §1 row 7 (`CAPABILITY_MANIFEST_STABLE = NO`) |
| **GAP-03** | `scopeRevision = "unbound"` is a placeholder, not a scope | `availability.ts` only requires `scopeRevision.length > 0`; `"unbound"` passes the string test while meaning nothing |
| **GAP-04** | `productTruth.ts` cites pre-r9 manifest text for `product.onboarding` | `src/server/assistant/productTruth.ts:380,390` state `onboarding.* = NOT_IMPLEMENTED_YET` / `auth.signUp ... available=false`, while r11 has all four `CERTIFIED_AVAILABLE` |
| **GAP-05** | V2.1 entrypoints remain visible inside a **certified** screen | `ChatShell.tsx:83` renders `<ChatTabs>`; `ChatParts.tsx:42-45` TABS include `/chat/privados` and `/chat/solicitudes`; `ChatShell` is mounted by `_app/chat/salas/index.tsx:8` and `_app/chat/salas/$threadId.tsx:99` |
| **GAP-06** | `onboarding.complete` is `CERTIFIED_AVAILABLE` but the product flow cannot finish | `onboardingCanComplete = NO`, `normsRecordable = NO` in `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` and `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1`; `productTruth.ts:380` keeps `product.onboarding = NOT_IMPLEMENTED` |
| **GAP-07** | `/ahora` is declared ACTIVE but has no certified data source | `ROUTE_SURFACE_MATRIX.md` §1 (`Live Presence`); `_app/ahora.tsx:140` calls `ahora.getSummary` (`NOT_IMPLEMENTED_YET`), `:138` `presence.join` (`NOT_IMPLEMENTED_YET`) |
| **GAP-08** | `ROUTE_SURFACE_MATRIX.md` names routes that do not exist | matrix says `/registro`, `/ingresar`, `/incorporacion/bienvenida`, `/incorporacion/edad`, `/incorporacion/normas`, `/terminos`, `/privacidad`, `/chat/salas/$slug`; real files are `crear-cuenta.tsx`, `entrar.tsx`, `incorporacion/index.tsx`, `incorporacion/foto.tsx`, `legal/$slug.tsx`, `chat/salas/$threadId.tsx` |

---

## 6 · Backend reality check (`BACKEND_DEPENDENCY` justification)

The V2 substrate RPCs behind every certified row (`app_get_rules`, `photo_get_rules`, `onboarding_get_state`, `onboarding_accept_policy_age`, `onboarding_complete`, `is_eligible`) are **absent from `supabase/migrations`** — a full scan of that directory returns zero hits. They exist only as preserved design/candidate packages:

```text
v2-integration/preserved/p0-canonical-backend-sql-r1/V2_P0_ART01_APP_RULES_R1.sql
v2-integration/preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql
v2-integration/preserved/agent1-auth-profile-photo-20261025/migrations/drafts/003_onboarding_receipts_and_eligibility.sql
```

Consequences, recorded honestly:

- QA (`lbabocnkvdxjuddbaarn`) is the **only** environment where the certified substrate exists.
- `PRODUCTION_DEPENDENCY` is `PRODUCTION_PENDING` for every certified row.
- This does **not** block `G0` (freeze seals a tree; it does not deploy) but it does block the public switch (`DEP-4`).

---

## 7 · Execution status

```text
MODE                    = STRICT_READ_ONLY
SOURCE_CHANGED          = NO
GIT_CHANGED             = NO   (no add, no commit, no push, no .gitignore change)
QA_CHANGED              = NO
PRODUCTION_CHANGED      = NO
BUILD                   = NO
DEPLOY                  = NO
G0                      = NO
FREEZE_HASH             = NOT_PRODUCED
FILES_DELETED           = 0
FILES_MOVED             = 0
WRITES                  = this packet only
```

### Drift warning attached to this document

The canonical tree was **written while this classification was being produced**:

```text
last measured source write = 2026-11-03T16:07:26Z
snapshot of this packet     = 2026-11-03T16:13:36Z
gap                         = 6 min 10 s
```

Consequences that the reader must keep in mind:

- The `SOURCE_LOCATION` column is a **resume point**, not a frozen citation. A file edited after `16:07:26Z` may already differ.
- The `CURRENT_STATE` column is a **manifest reading**, and the manifest itself (`mtime 2026-11-02T21:33:46Z`) did not move during this gate — so the capability truth is stable even while the routes are not.
- `ChatTabs` / `ChatParts.tsx` / `ChatShell.tsx` were **not** among the files written after the baseline, so GAP-05 stands on the current bytes.
- The short final refresh exists precisely to re-measure these four statements. It was not performed here.







