# CERTIFIED CAPABILITIES — V2.0

Gate: `V2_G0_CAPABILITIES_RECONCILIATION_PREFLIGHT_R1` · Mode `STRICT_READ_ONLY` · 2026-11-03
Source of truth: `v2-integration/approved/src/contracts/capabilities.json`
`capabilitiesRevision = r11-rooms-20261102.1` · `sha256 = aa97172fd2ca504a025edca5ad337e1a178fb53163fe1ed18504480d22a472a8`

```text
CERTIFIED_V2_0 = 26
```

Every row: `classification = CERTIFIED_AVAILABLE`, `available = true`, `evidence != null`, and the runtime gate in `src/v2/availability.ts` (`gatePorts`) admits the operation **only** if all three hold.

## 1 · The 26, by promotion gate

| # | operation | promoted by | evidence inside the manifest |
|---:|---|---|---|
| 1 | `app.getRules` | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | `QA_EVIDENCE.json` |
| 2 | `auth.getState` | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | `QA_EVIDENCE.json` |
| 3 | `auth.signIn` | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | `QA_EVIDENCE.json` |
| 4 | `auth.signUp` | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | `QA_EVIDENCE.json` |
| 5 | `auth.signOut` | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | `QA_EVIDENCE.json` |
| 6 | `onboarding.getState` | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | `QA_EVIDENCE.json` |
| 7 | `onboarding.acceptPolicyAge` | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | `QA_EVIDENCE.json` |
| 8 | `onboarding.complete` | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | `QA_EVIDENCE.json` |
| 9 | `profile.getOwn` | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` | `AI_PROFILE_PEOPLE_SAFETY_QA_EVIDENCE_POST_REPAIR.json` |
| 10 | `profile.get` | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` | same |
| 11 | `profile.updateOwn` | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` | same |
| 12 | `people.list` | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` | same |
| 13 | `safety.block` | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1` | `QA_EVIDENCE.json` |
| 14 | `safety.unblock` | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1` | `QA_EVIDENCE.json` |
| 15 | `safety.report` | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` | `…POST_REPAIR.json` |
| 16 | `rooms.list` | `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1` | `AI_PRINCIPAL_QA_EVIDENCE.json` |
| 17 | `rooms.listMessages` | `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1` | `AI_PRINCIPAL_QA_EVIDENCE.json` |
| 18 | `rooms.send` | `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1` | `AI_PRINCIPAL_QA_EVIDENCE.json` |
| 19 | `photo.getRules` | `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` | markdown evidence |
| 20 | `photo.beginUpload` | `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` | markdown evidence |
| 21 | `photo.upload` | `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` | markdown evidence |
| 22 | `photo.getOperation` | `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` | markdown evidence |
| 23 | `photo.activate` | `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` | markdown evidence |
| 24 | `photo.cancel` | `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` | markdown evidence |
| 25 | `photo.readBlurred` | `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_IMPLEMENTATION_QA_R1` | markdown evidence |
| 26 | `photo.readOriginal` | `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_IMPLEMENTATION_QA_R1` | markdown evidence |

## 2 · Promotion arithmetic (verified against the gates, not assumed)

```text
after V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1   capabilitiesAvailableTotal = 23
after V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1        Before = 23 → After = 26
                                                        capabilitiesRevision = r11-rooms-20261102.1
canonical manifest sha256 ......................... aa97172fd2ca…472a8 = manifestSha256After (principal gate)
```

Group decomposition of the 26 (no double counting):

```text
rules       2   (app.getRules, photo.getRules)
auth        4   (getState, signIn, signUp, signOut)
onboarding  3   (getState, acceptPolicyAge, complete)
profiles    3   (getOwn, get, updateOwn)
people      1   (list)
rooms       3   (list, listMessages, send)
safety      3   (block, unblock, report)
photo       7   (beginUpload, upload, getOperation, activate, cancel, readBlurred, readOriginal)
            --
            26
```

The photo **group** holds 12 features of which 7 are available — the other 5 are the deferred reveal set, never mixed into the 26.

## 3 · What “certified” means here — and what it does not

| Means | Does not mean |
|---|---|
| The RPC/adapter path was exercised against **QA** (`lbabocnkvdxjuddbaarn`) and the measured result is recorded | That the same RPC exists in Production — it does not (`supabase/migrations` contains none of them) |
| The runtime gate lets the call through **if** the manifest still says `CERTIFIED_AVAILABLE` | That the whole product flow is usable: `onboarding.complete` is certified, yet the flow cannot finish without norms (DEP-1 → GAP-06) |
| The UI surface is allowed to render the action as operable | That the capability is remote-certified: `remoteCertification = false` |
| Evidence is non-null and traceable to a named package under `preserved/` | That evidence was re-executed in this gate (read-only; nothing was run) |

## 4 · Verification performed in this gate (read-only)

```text
manifest parses, feature count = 102 ................................. YES
available count = 26 ................................................ YES
sha256 matches declared manifestSha256After .......................... YES (aa97172f…472a8)
every CERTIFIED source file present on disk .......................... YES
photo worker hashes match canonical apply ............................ YES
  src/server/photo/derivative/engine.ts
    aebab990c2e8aef133fb0ccf3a3ee14f4608c7d6b62b8ead5c3fa5f50a2f3438
  src/server/photo/derivative/processor.ts
    92cd4ef5d0d571e8cc01b666fab5b6adbaa11c921e640b0bdbd510a38a752394
  tools/photo-worker/worker.ts
    94b62c64b544c2879ded3a1d7b1133cdcbca5f29cebc1e273b3584a1e0874992
typecheck / tests / build executed ................................... NO (read-only gate)
```

`PHOTO_WORKER_TYPE_SAFETY = CANONICAL_CERTIFIED` is therefore not a claim borrowed from a report: the three files on disk are byte-identical to the hashes the apply gate recorded.

## 5 · Production posture for the 26

```text
CERTIFIED_IN_QA      = 26
CERTIFIED_IN_PROD    = 0      (no V2 substrate SQL applied; PRODUCTION_PENDING = 13 items per ledger)
BLOCKING_G0          = NO     (G0 seals a tree; it does not deploy)
BLOCKING_PUBLIC_SWITCH = YES  (DEP-2 email, DEP-3 profile trigger, DEP-4 SQL promotion)
```

