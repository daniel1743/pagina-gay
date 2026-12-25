# Stale manifest dependency audit

## Copy 1 — root workspace copy

Path: `v2-integration/capabilities.json`

- Declares r7 and zero available.
- No runtime import, test import, or build reference was found in the searched `v2-integration` source/build/test surfaces.
- Promotion/reference documentation describes it as a workspace convenience copy with no authority.
- Classification: `SUPERSEDED_COPY`.
- It cannot explain current runtime reports of zero capabilities because runtime imports `approved/src/contracts/capabilities.json` through the canonical source path.

## Copy 2 — delivery pending copy

Path: `v2-integration/approved/delivery/PENDING_CAPABILITIES.json`

- Declares r7 and zero available.
- No runtime, test, or build import was found.
- `v2-integration/approved/README.md:43` points to it as the literal inventory of uncertified operations; promotion documentation also references it as a delivery artifact.
- Classification: `DANGEROUS_STALE_ARTIFACT`.
- It can explain a false human/release report of “0 capabilities available” if read as the current catalog, even though it does not affect runtime behavior.

## Authority chain

Runtime and current capability tests read `v2-integration/approved/src/contracts/capabilities.json`, including `approved/src/v2/availability.ts:20` and `approved/src/test/capability.test.ts`. Neither stale copy is an active dependency. Neither should be deleted in this audit; owner remediation is to mark, refresh, or supersede them under a controlled change.

