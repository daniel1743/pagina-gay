# Master ledger current-state delta

## Historical gap reconciliation

| OBJECT / GAP | HISTORICAL_STATE | CURRENT_STATE | OWNING_AGENT | SOURCE_GATE | PRODUCTION_RELEVANCE | BLOCKS_PRODUCTION | BLOCKS_G0 | NEXT_REQUIRED_ACTION |
|---|---|---|---|---|---|---|---|---|
| Production catalog capture | `REGISTERED_NOT_RESOLVED` | `STILL_OPEN` | Owner / MORADO | Production catalog prep | No current catalog proof for additive migration order | Yes | Yes | Authorized read-only catalog capture |
| Photo worker host | `REGISTERED_NOT_RESOLVED` | `STILL_OPEN / HOST_NOT_ASSIGNED` | SCOTTX / Owner | Photo host operations prep | Worker cannot be installed or smoke-tested | Yes | No | Assign Linux host and authorize window |
| Production authorization | `REGISTERED_NOT_RESOLVED` | `OWNER_DECISION_PENDING` | Owner | Master bundle | No candidate may be applied without written authorization | Yes | No | Written step/window authorization with rollback acceptance |
| Norms owner decision | `REGISTERED_NOT_RESOLVED` | `OWNER_DECISION_PENDING / STILL_OPEN` | Owner / Legal | Norms recordable gate | Onboarding cannot complete; public switch remains blocked | Product-dependent | No | Approve/publish norms version and choose receipt design |
| Email confirmation config | `REGISTERED_NOT_RESOLVED` | `OWNER_DECISION_PENDING / STILL_OPEN` | Owner / Auth | Auth QA closure | Public signup remains environment-limited | Yes for public signup | No | Configure provider, template, redirect, confirmation policy |
| Production RLS/grants candidate missing | `REGISTERED_NOT_RESOLVED` | `RESOLVED_BY_LATER_GATE`; candidate `READY_NOT_EXECUTED` | MORADO | RLS/grants candidate prep | Candidate exists, Production still unchanged | Yes | No | Catalog capture, authorization, then execute/verifier |
| Realtime publication candidate missing | `REGISTERED_NOT_RESOLVED` | `RESOLVED_BY_LATER_GATE`; QA `STILL_OPEN / ACTIVE_REPAIR` | MORADO | RLS/realtime candidate prep + realtime QA delivery | Candidate exists; QA publication not certified | Yes | No | Complete QA-only publication repair and recertify |
| P0 substrates design-only | `REGISTERED_NOT_RESOLVED` | `STILL_OPEN` | MORADO / Owner | P0 canonical backend artifacts | Auth/onboarding/profile substrates are not Production-certified | Yes | No | Certify in QA or obtain explicit promotion authorization |
| Auth/Profile trigger QA evidence | `REGISTERED_NOT_RESOLVED` | `REAL / STILL_OPEN` | MORADO / QA | Auth trigger reconciliation | P03G remains blocked | Yes | No | Run exact trigger-specific QA; preserve before/after evidence |
| Photo block invalidation | `REGISTERED_NOT_RESOLVED` | `RESOLVED_BY_LATER_GATE / CERTIFIED` | SCOTTX | Photo block grant QA | No longer a blocker by itself | No | No | None; preserve certification |
| Worker type safety local-only | `REGISTERED_NOT_RESOLVED` | `RESOLVED_BY_LATER_GATE` | SCOTTX | Canonical worker type-safety gate | Candidate patch still not Production-applied | Window-dependent | No | Include reviewed patch in authorized release |
| R2 verifier contract drift | `OPEN_OWNED_BY_CIAN` | `RESOLVED_BY_LATER_GATE` | CIAN | Principal500 retry after schema reconciliation | QA import verifier is reconciled | No | No | None for this gap; do not add `is_historical` |
| Historical master ledger stale | `REGISTERED_NOT_RESOLVED` | `RESOLVED_BY_DELTA` | Release coordination | This reconciliation | Historical artifact remains immutable | No | No | Use this delta as current-state supplement |

## Current artifact status

`Candidate ready` means prepared and reviewed locally. It does not mean Production certified or promoted. `QA certified` means the QA behavior passed; it does not mean Production changed.

