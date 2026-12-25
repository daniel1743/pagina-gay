# Production dependencies · fail-closed

**Gate:** `V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1`
**Target:** `uvggszuvxdrdbaaedqyr`

No dependency, no import. The executor validates the dependency file **before**
any remote call and before any write. A missing, mismatched, uncertified, or
expired dependency aborts the run.

---

## 1. Required technical certificates (MORADO-owned)

| Dependency | Required status | Owner | Meaning |
|---|---|---|---|
| `PRODUCTION_SCHEMA_CERTIFIED` | `CERTIFIED` | MORADO | Production schema matches the certified contract. |
| `PRODUCTION_RLS_GRANTS_CERTIFIED` | `CERTIFIED` | MORADO | RLS and grants are certified for the import path. |
| `PRINCIPAL_PRODUCTION_OPERATIONAL_CERTIFIED` | `CERTIFIED` | MORADO | The `principal` room is operationally ready in Production. |
| `MESSAGES_SCHEMA_COMPATIBLE` | `COMPATIBLE` | MORADO | `public.messages` has the required columns and no obsolete boolean historicity column. |
| `PRODUCTION_CATALOG_CAPTURED` | `CAPTURED` | MORADO | The Production catalog snapshot is captured. |

The file shape is in `DEPENDENCY_CERTIFICATE_TEMPLATE.json`. Each entry must
carry `name`, `status`, `project_ref:uvggszuvxdrdbaaedqyr`, a parseable
`certified_at`, a 64-hex `evidence_sha256`, and optionally `expires_at`.
The top-level object must carry `project_ref:uvggszuvxdrdbaaedqyr`.

## 2. Owner authorization (separate artifact)

`OWNER_EXPLICIT_IMPORT_AUTHORIZATION` is **not** mixed into the technical
certificate file. It is a separate authorization file plus the explicit CLI flag
`--i-authorize-production-import`.

Required fields:

- `authorization_type: "OWNER_EXPLICIT_IMPORT_AUTHORIZATION"`
- `status: "AUTHORIZED"`
- `project_ref: "uvggszuvxdrdbaaedqyr"`
- `batch_id` equal to `--batch-id` (the real batch is generated only in the
  future authorized window; no real batch is fixed in this package)
- `scope: "PRINCIPAL500_CHAT_MESSAGES_ONLY"`
- `authorized_by` non-empty
- `authorized_at` parseable
- optional `expires_at` in the future
- `run_kinds_allowed` containing the run kind being requested
- `credential_material: "NONE"`

The authorization file is an **operational local guard, not a credential**.
Any field whose name matches `token|secret|password|jwt|bearer|api_key` is
rejected (`PRODUCTION_AUTHORIZATION_SECRET_FIELD_REJECTED`). Any
`credential_material` other than `NONE` is rejected. No real secret is stored in
this package or in any template.

## 3. Abort codes

| Situation | Code |
|---|---|
| Dependency file absent | `PRODUCTION_DEPENDENCIES_MISSING` |
| File is for another project | `PRODUCTION_DEPENDENCIES_TARGET_MISMATCH` |
| Duplicate dependency entry | `PRODUCTION_DEPENDENCY_DUPLICATE` |
| Required dependency absent | `PRODUCTION_DEPENDENCY_MISSING` |
| Entry is for another project | `PRODUCTION_DEPENDENCY_TARGET_MISMATCH` |
| Wrong status | `PRODUCTION_DEPENDENCY_NOT_CERTIFIED` |
| Missing/invalid `certified_at` | `PRODUCTION_DEPENDENCY_INVALID_DATE` |
| Missing/invalid `evidence_sha256` | `PRODUCTION_DEPENDENCY_EVIDENCE_MISSING` |
| Expired | `PRODUCTION_DEPENDENCY_EXPIRED` |
| Authorization absent | `PRODUCTION_AUTHORIZATION_MISSING` |
| Authorization contains a secret-like field | `PRODUCTION_AUTHORIZATION_SECRET_FIELD_REJECTED` |
| Wrong type/status/project/scope | `PRODUCTION_AUTHORIZATION_*` |
| Batch mismatch | `PRODUCTION_AUTHORIZATION_BATCH_MISMATCH` |
| Run kind not allowed | `PRODUCTION_AUTHORIZATION_RUN_KIND_NOT_ALLOWED` |
| Credential material present | `PRODUCTION_AUTHORIZATION_MUST_NOT_CONTAIN_SECRET` |
| Expired | `PRODUCTION_AUTHORIZATION_EXPIRED` |

## 4. Current state

All six conditions are **open**. The templates in this package are deliberately
uncertified and unauthorized:

- `DEPENDENCY_CERTIFICATE_TEMPLATE.json` → `TEMPLATE_NOT_CERTIFIED`
- `OWNER_IMPORT_AUTHORIZATION_TEMPLATE.json` → `TEMPLATE_NOT_AUTHORIZED`
- `AUTHOR_MAP_TEMPLATE.json` → `authoritative:false`, `production_certified:false`

Therefore the executor cannot run against Production today. This is intentional.

**Blocked by:** `PRODUCTION_SCHEMA_CERTIFICATION`, `PRODUCTION_CATALOG_CAPTURE`,
`PRODUCTION_AUTHORIZATION`.
