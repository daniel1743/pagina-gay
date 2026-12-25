# Remote certification analysis

## Evidence

- Field: `v2-integration/approved/src/contracts/capabilities.json:6` → `"remoteCertification": false`.
- The same field exists in the two r7 stale copies, but no application source, test, build script, or runtime code reads it.
- The prior G0 reconciliation records the field in `canonical_manifest.remoteCertification` and names it among the unresolved items preventing `READY_FOR_FINAL_REFRESH`.
- Bounded QA closures certify individual capabilities, but the manifest does not claim that the full 102-capability catalog is remotely certified.

## Semantic conclusion

This is metadata, not a hidden runtime switch. `false` is consistent with the evidence: bounded QA certification exists, while full remote catalog certification has not been established. It is not stale merely because some individual capabilities are certified.

The remaining question is governance: whether G0 requires an explicit owner decision that remote certification is intentionally false for this snapshot, or whether a later remote evidence packet must change it. That decision must not be invented by the auditor.

## Required output

`REMOTE_CERTIFICATION = OWNER_DECISION_REQUIRED`

It is a named G0-B3 item, but not a newly discovered product defect and not a reason to reopen the certified Principal500, photo worker, or Bun states.

