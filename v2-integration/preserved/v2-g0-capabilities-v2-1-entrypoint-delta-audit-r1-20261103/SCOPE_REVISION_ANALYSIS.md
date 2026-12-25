# scopeRevision analysis

## Required semantic fields

| Field | Reconciled value |
|---|---|
| `WHAT_SCOPE_REVISION_IS_SUPPOSED_TO_BIND` | A capability-contract scope/version identity for the manifest snapshot, if the owner intends it to prevent a capability catalog from being consumed under another scope. No active contract defines the binding more narrowly. |
| `CURRENT_VALUE` | `unbound` |
| `SOURCE_OF_VALUE` | `v2-integration/approved/src/contracts/capabilities.json:4` |
| `CONSUMERS` | No runtime/test/build consumer of the manifest field found. Runtime `scopeRevision` is an independent session/cache invalidation token from `v2-integration/approved/src/v2/runtime.tsx:99-129`, initialized to `scope-0` and bumped on session identity changes. |
| `VALIDATION_LOGIC` | Manifest parsing preserves the string; `availability.ts:41-52` only validates that the request context scope is non-empty. No logic compares the manifest field to the runtime token, capabilities revision, or manifest SHA. |

## Classification

`METADATA_DEBT`.

The value is semantically under-specified, but no current runtime defect or false capability grant was reproduced. If the owner decides that a real binding is required, it should derive from the canonical artifact `v2-integration/approved/src/contracts/capabilities.json`, using its declared `capabilitiesRevision` and/or accepted SHA `aa97172fd2ca504a025edca5ad337e1a178fb53163fe1ed18504480d22a472a8`. The auditor does not invent a replacement value.

