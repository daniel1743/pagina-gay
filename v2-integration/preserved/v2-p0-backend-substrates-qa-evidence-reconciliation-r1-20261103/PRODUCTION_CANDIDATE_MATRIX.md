# Production Candidate Matrix

| Candidate / dependency | Purpose | Current evidence state | Applied / certified? |
|---|---|---|---|
| `PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` | Auth insert → Profile trigger | Candidate preserved; trigger QA evidence missing | No |
| `V2_P0_ART01_APP_RULES_R1.sql` | Auth rules/eligibility | Canonical candidate; bounded QA exists | No Production application |
| `V2_P0_ART05_ONBOARDING_R1.sql` | Onboarding substrate | Canonical candidate; norms dependency open | No |
| `V2_P0_ART06_PROFILE_PRIVACY_R1.sql` | Profile privacy | Canonical candidate; Profile QA frozen | No Production application |
| Catalog M01 | Rooms / Principal substrate | Hash `3e00741ae620eacf3800e63174f5b6768a64c7d68290eaecd1f3c53e4f174de5` | Ready, not executed |
| Catalog M02 | Messages compatibility | Hash `98716528524a3f32e898fa920eb88de10b07793bc05d82ec04ea2b9db019215c` | Ready, not executed |
| Catalog M03 | `profiles.email` compatibility | Hash `80f0bea178327e68dc8a1de8b484fdda7e13f934032aa4e745313eba9bac010f` | Ready, not executed |
| Catalog M04 | `access_restricted` compatibility | Hash `12e60d6b219156a23cb7480e41941a9075cccb0872b77f95d282752f0815c307` | Ready, not executed |
| Production RLS/grants candidate | RLS/grants substrate | Candidate package status `READY_NOT_EXECUTED` | No |
| Production Realtime candidate | `public.messages` publication | Candidate package status `READY_NOT_EXECUTED`; QA membership later repaired | No |

Candidate readiness, local validation, or QA certification does not equal Production execution. Production catalog capture and authorization remain prerequisites.
