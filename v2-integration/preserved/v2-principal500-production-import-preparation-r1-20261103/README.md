# V2 · PRINCIPAL500 → Production · Import Preparation Package R1

**Gate:** `V2_PRINCIPAL500_PRODUCTION_IMPORT_PREPARATION_R1`
**Owner:** CIAN / AGENTE 1
**Mode:** `LOCAL / OFFLINE / PRODUCTION_PREPARATION_ONLY`
**Production target:** `uvggszuvxdrdbaaedqyr`
**Status:** package prepared; **Production was not contacted**.

This package contains the Production-specific successor to the frozen QA executor.
The QA executor and the QA evidence package are historical and were **not modified**.
Nothing in this package executes against Production by itself: every remote path is
guarded by an explicit flag, a target confirmation, a target/environment guard, the
six dependency certificates, the Owner authorization file, and the explicit
`--i-authorize-production-import` flag.

---

## 1. What this package is

| File | Role |
|---|---|
| `PRODUCTION_CONTRACT.mjs` | Shared constants, hashes, guards, certificate/authorization validation. Side-effect free. |
| `PRODUCTION_VERIFIER_CHECKS.mjs` | Pure post-import verification (31 checks + final verdict). No I/O. |
| `PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs` | Production executor candidate: plan validation, batch build, collision/idempotency classification, write-boundary transport, RUN1/RUN2 apply, verification, CLI. |
| `PRINCIPAL500_PRODUCTION_PRECHECK_READONLY.mjs` | Read-only Production precheck candidate. Local-only by default; remote GET/HEAD only with `--allow-production-read`. |
| `PRINCIPAL500_PRODUCTION_VERIFIER_READONLY.mjs` | Read-only Production verifier candidate. GET/HEAD only; no write method exists. |
| `PRODUCTION_EXECUTOR_TESTS.mjs` | Local offline attack harness. Mock transport; 64 tests; zero network. |
| `DEPENDENCY_CERTIFICATE_TEMPLATE.json` | Template only. **Not** a certificate; all statuses `TEMPLATE_NOT_CERTIFIED`. |
| `OWNER_IMPORT_AUTHORIZATION_TEMPLATE.json` | Template only. **Not** an authorization; `TEMPLATE_NOT_AUTHORIZED`. |
| `AUTHOR_MAP_TEMPLATE.json` | Template only. **Not** authoritative; rejected by the executor. |

Supporting contracts and evidence:

- `PRODUCTION_DEPENDENCIES.md`
- `PRODUCTION_TARGET_GUARD.md`
- `PRODUCTION_BATCH_CONTRACT.md`
- `COLLISION_AND_IDEMPOTENCY_CONTRACT.md`
- `WRITE_BOUNDARY.md`
- `FAILURE_AND_ROLLBACK_MATRIX.md`
- `PRECHECK_AND_VERIFIER_CONTRACT.md`
- `LOCAL_OFFLINE_TESTS.md`
- `LOCAL_TEST_OUTPUT.json` (64/64 PASS)
- `LOCAL_DRY_RUN_OUTPUT.json` (real corpus, no network)
- `CORPUS_HASH_VERIFICATION.json`
- `STATUS.json`
- `SHA256SUMS.txt`

---

## 2. Frozen corpus (not regenerated)

The package uses the exact frozen corpus. No Firebase re-extraction, no message
regeneration, no timestamp/content/reply-graph change.

| Input | SHA-256 |
|---|---|
| Canonical adapter | `f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d` |
| Chat input (`runner-input.chat.principal500.json`) | `1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368` |
| OPIN empty input (`runner-input.opin.empty.json`) | `37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570` |
| RUN1 plan (`run1/migration-plan.json`) | `8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2` |

Shape: `SOURCE_ROWS 500`, `IMPORTABLE 500`, `QUARANTINE 0`, `REPLIES 33`,
`OPIN_ROWS 0`, room `principal` only.

The executor recomputes these hashes before any write. A mismatch aborts with
`INPUT_HASH_MISMATCH` before any network call.

---

## 3. Author policy

- `author_id` is populated **only** from an authoritative, Production-certified
  identity map supplied with `--author-map`.
- The map must carry `authoritative:true`, `production_certified:true`,
  `target_ref:uvggszuvxdrdbaaedqyr`, `scope:PRINCIPAL500_CHAT_MESSAGES_ONLY`,
  a 64-hex `evidence_sha256`, and `credential_material:"NONE"`.
- No map ⇒ every `author_id` is `null` and `historical_author` carries the legacy
  snapshot.
- No matching by email, name, photo, or any other heuristic.
- No Production users/profiles are created or modified; no fabricated UUIDs.
- The verifier accepts non-null author IDs only when they appear in the certified
  map. Anything else fails `AUTHOR_IDS_AUTHORIZED` / `FABRICATED_UUIDS`.

---

## 4. Future execution sequence (not executed in this gate)

1. **MORADO** certifies Production schema, RLS/grants, principal operability,
   messages compatibility, and captures the Production catalog.
2. The dependency certificate file is completed with the five technical
   certificates and the Owner authorization; no credential material is included.
3. The Owner explicitly authorizes the historical import for a concrete batch id.
4. CIAN runs the read-only precheck against Production with
   `--allow-production-read` and saves the state; it must return `PASS` and
   `FIRST_AUTHORIZED_RUN` (or `AUTHORIZED_IDEMPOTENCY_RERUN` only for a legitimate
   prior batch).
5. CIAN captures a fresh `pre` snapshot through the executor's read-only transport.
6. CIAN runs `--run-kind RUN1 --execute --i-authorize-production-import`.
7. CIAN runs the read-only verifier. Only a `PASS` permits `RUN2`.
8. `RUN2 --execute` performs 500 updates and 0 inserts. There is **no third run**.

A failed precheck, a failed RUN1, or a failed verifier stops the sequence. See
`FAILURE_AND_ROLLBACK_MATRIX.md`.

---

## 5. Run commands

Dry-run (local, no network):

```bash
node PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs \
  --target-ref uvggszuvxdrdbaaedqyr \
  --confirm-target uvggszuvxdrdbaaedqyr \
  --batch-id principal500-prod-r1-YYYYMMDD-HHMM \
  --confirm-batch principal500-prod-r1-YYYYMMDD-HHMM \
  --run-kind RUN1 \
  --adapter <adapter.mjs> \
  --chat <runner-input.chat.principal500.json> \
  --opin <runner-input.opin.empty.json> \
  --plan <run1/migration-plan.json> \
  --dependencies <certificates.json> \
  --authorization <owner-authorization.json> \
  --i-authorize-production-import \
  --dry-run
```

Execute (future authorized window only):

```bash
# same arguments, plus:
  --execute \
  --receipt <new-receipt.json>
```

`--confirm-batch` must equal `--batch-id`. The batch id is generated from UTC at
authorized execution time; this package does not fix a real batch or timestamp.

---

## 6. Current status

| Item | Value |
|---|---|
| Production contacted | **NO** |
| QA contacted | **NO** |
| QA package changed | **NO** |
| SQL executed | **NO** |
| Deploy / push | **NO** |
| Network calls in tests | **0** |
| Local tests | **64/64 PASS** |
| Corpus hashes | **MATCH** |
| Blocker | `PRODUCTION_SCHEMA_CERTIFICATION`, `PRODUCTION_CATALOG_CAPTURE`, `PRODUCTION_AUTHORIZATION` |

**Verdict:** `PRINCIPAL500_PRODUCTION_IMPORT_PACKAGE_READY`, with no Production
contact and no execution. The package is ready for the future authorized window
once the named blockers close.
