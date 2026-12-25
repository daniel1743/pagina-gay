# Onboarding Evidence Reconciliation

| Layer | Preserved result |
|---|---|
| Onboarding capability | `CERTIFIED` |
| Age and policy acceptance receipts | `QA_CERTIFIED` in Auth/rules QA |
| Frontend/backend completion path | `QA_PARTIAL / BLOCKED` |
| Norms recordable receipt | `NO` |

`v2-integration/preserved/v2-norms-recordable-owner-decision-r1-20261102/STATUS.json` is authoritative: `BLOCKED_OWNER_DECISION`, owner decision `NORMS_VERSION_APPROVAL`, no norms receipt table/RPC, `onboardingCanComplete = NO`.

The Auth package preserves age/policy versions and onboarding function receipts, but that evidence must not be promoted to “onboarding complete.” Capability availability, receipt recording, and complete onboarding are separate claims.

`v2-integration/preserved/p0-canonical-backend-sql-r1/V2_P0_ART05_ONBOARDING_R1.sql` (`aefa9bf3f25a9875b4259f8572a5ed2bdc7e61eb375ad002fda2829c0cb1a064`) remains a canonical P0 candidate and was not executed against Production.

The historical all-substrates design-only label is stale for bounded capability and age/policy QA, but the full onboarding flow is not certified because norms approval and a recordable norms receipt are absent.
