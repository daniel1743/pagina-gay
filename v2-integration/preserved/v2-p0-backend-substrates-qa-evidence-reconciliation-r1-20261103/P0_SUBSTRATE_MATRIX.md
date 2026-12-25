# P0 Substrate Matrix

| Substrate | Canonical / candidate source | Preserved evidence | Latest bounded QA state | Production state |
|---|---|---|---|---|
| Auth | `v2-integration/preserved/p0-canonical-backend-sql-r1/V2_P0_ART01_APP_RULES_R1.sql` (`94024d34783da510734661bc9d0ed418716132893318839bd50d7ee67a1700bd`) | `v2-integration/preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/` | Runtime/code closed; eligibility present; email pending; trigger absent | Profile-trigger candidate exists and is not applied |
| Profile | `v2-integration/preserved/p0-canonical-backend-sql-r1/V2_P0_ART06_PROFILE_PRIVACY_R1.sql` (`87965e42879f3ceff3a3a0608b8e14461c7d2655408f1fb0bcfe18c3e7eee72b`) | `v2-integration/preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/` | CRUD/People/Safety `CERTIFIED / FROZEN_100`; bootstrap observed; DB trigger not certified | Privilege/safety and trigger candidates not applied |
| Onboarding | `v2-integration/preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql` (`aefa9bf3f25a9875b4259f8572a5ed2bdc7e61eb375ad002fda2829c0cb1a064`) | Auth package plus norms owner-decision package | Capability and age/policy receipts present; flow blocked by norms | Candidate exists and is not applied |
| Rooms | M01 candidate (`3e00741ae620eacf3800e63174f5b6768a64c7d68290eaecd1f3c53e4f174de5`) | `v2-integration/preserved/v2-mvp-principal-operational-qa-closure-r1-20261102/` | Principal/rooms/list/send/listMessages `CERTIFIED` (63/63) | Candidate and preflight exist; application pending |
| Messages | M02 candidate (`98716528524a3f32e898fa920eb88de10b07793bc05d82ec04ea2b9db019215c`) plus RLS/Realtime package | Principal500 and Realtime preserved packages | Schema/import certified; app consumption partial; publication repaired; filtered delivery pending | Candidates ready, not executed |
| Eligibility | Covered by `V2_P0_ART01_APP_RULES_R1.sql` | Auth rules/eligibility package | Bounded actor evidence present | Production authorization/catalog pending |

`QA certified` means only the named bounded QA contract. It is not Production certification.
