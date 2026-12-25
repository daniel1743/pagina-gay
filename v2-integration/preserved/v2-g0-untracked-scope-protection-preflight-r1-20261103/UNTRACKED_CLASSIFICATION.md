# UNTRACKED_CLASSIFICATION — classification of `REPO_WIDE_UNTRACKED = 7309`

Snapshot: `2026-11-03T15:27:30Z` · HEAD `f2d9d7d` · branch `integrar-cambios`
Method: read-only path classification over `git ls-files --others --exclude-standard`.
**No file contents were read for the purpose of classification. No secret value appears in this document.**

## 1. Category totals (sums exactly to 7309)

| Category | Count | % of 7309 | Meaning |
|---|---:|---:|---|
| `PRODUCT_CANONICAL` | **490** | 6.7 % | source/tests/config/assets that the product needs |
| `PRESERVED` | **0** | 0 % | `preserved/**` is fully ignored, so it cannot appear here |
| `EVIDENCE` | **1 644** | 22.5 % | gate evidence, reports, manifests, visual proofs, design bundles |
| `NODE_MODULES` | **0** | 0 % | all 93 054 dependency files are ignored |
| `BUILD_OUTPUT` | **0** | 0 % | `dist/`, `.output/` etc. are ignored |
| `CACHE` | **3 396** | 46.5 % | local PostgreSQL cluster `_local_cert_qa_foundation/pgdata` |
| `TEMP` | **33** | 0.5 % | ad-hoc `_*.cjs` / `_*.json` / `_*.sql` scratch probes at repo root |
| `CONFIG` | **12** | 0.2 % | v2-integration manifests / tsconfig / seo routing |
| `SECRETS_OR_SENSITIVE` | **0** | 0 % | every `.env*`, credential json and `*.local` is ignored |
| `OTHER_PROJECT` | **1 734** | 23.7 % | two vendored third-party reference trees |
| `OTHER` | **0** | 0 % | no residue |
| **TOTAL** | **7 309** | 100 % | ✓ |

### Why `CACHE`, `OTHER_PROJECT` and `EVIDENCE` dominate

`3 396 + 1 734 + 1 644 = 6 774` of the `7 309` files (**92.7 %**) are **not product work at all**:

- `3 396` = a live local Postgres data directory (`pgdata/base` 3 317, `pgdata/global` 65, rest 14).
- `1 734` = two vendored reference trees that exist only for comparison.
- `1 644` = evidence/proof/report artifacts produced by earlier gates.

`PRODUCT_CANONICAL` is `490` files. Of those only **403** live inside the approved V2 surface.
The story that "7 308 files are pending in V2" is therefore misleading by a factor of ~18x.

## 2. `PRODUCT_CANONICAL` = 490 — where it lives

| Scope | Count | Notes |
|---|---:|---|
| `v2-integration/approved/**` | **403** | the approved V2 canonical frontend (includeable today) |
| `tests/**` | **36** | V1 repo tests (chat2 contracts, ch01-a52, e2e harness) |
| `scripts/**` | **19** | V1 build/freeze/apply/verify scripts |
| `src/**` | **17** | V1 `chat2` adapter kernel (adapters/bridges/contracts/controllers/integration/viewmodels + brand components) |
| `supabase/**` | **6** | 4 migrations (opin media/status, ch01 legacy reconciliation) + 2 preflight SQL |
| `docs/**` | **2** | CH01_A5_2 rollback plan + CHACTIVO backend configuration contract |
| repo root | **2** | `safe-adapter.mjs`, `safe-adapter.test.mjs` (profile/presence field allow-list adapter) |
| **TOTAL** | **490** | |

### `v2-integration/approved/**` = 403, by sub-tree

| Sub-tree | Count |
|---|---:|
| `approved/src/components` | 117 |
| `approved/src/test` | 80 |
| `approved/src/routes` | 50 |
| `approved/src/v2` | 22 |
| `approved/src/server` | 22 |
| `approved/src/review` | 20 |
| `approved/src/proposals` | 7 |
| `approved/src/contracts` | 5 |
| `approved/src/shared` | 5 |
| `approved/src/lib` | 4 |
| `approved/src/qa` | 4 |
| `approved/docs/proposals` | 4 |
| `approved/src/hooks` | 2 |
| `approved/public/fonts` | 2 |
| `approved/delivery/licenses` | 2 |
| `approved/src/forensics` | 1 |
| `approved/src/routeTree.gen.ts` | 1 |
| `approved/src/server.ts` | 1 |
| `approved/src/start.ts` | 1 |
| `approved/src/styles.css` | 1 |
| `approved/scripts/*.ts` / `*.mjs` | 6 |
| `approved/public/*` (root files) | 8 |
| `approved/delivery/*` (root files, non-evidence) | 14 |
| approved root config/md (`package.json`, `bun.lock`, `vite.config.ts`, `tsconfig.json`, `vitest.config.ts`, `eslint.config.js`, `components.json`, `bunfig.toml`, `.prettierrc`, `.prettierignore`, `.gitignore`, `.gitkeep`, `AGENTS.md`, `README.md`, `roadmap.md`) | 15 |
| `approved/V2_*.md` | 8 |
| **TOTAL** | **403** |

## 3. `PRESERVED` = 0 in the untracked scope, 5 041 on disk

`v2-integration/.gitignore` line `preserved/` excludes the entire zone, so none of the
`5 041` preserved files is "untracked work". They are **local-only evidence** and out of scope,
but they are **not backed up by git** — see `PROTECTION_SCOPE.md` §6.

## 4. `EVIDENCE` = 1 644

| Directory | Count |
|---|---:|
| repo root files (`*.md`, `*.json`, `*.sql`, `*.txt`, `*.py`, `*.sha256`, `*.err`) | 907 |
| `V2_MAGIC_PATTERNS_PHASE1_EVIDENCE_R1` | 133 |
| `V2_MAGIC_PHASE2_PROFILE_SETTINGS_OWNER_VISUAL_PROOF_R1_EVIDENCE` | 91 |
| `V2_MAGIC_PHASE2_REQUESTS_ROOMS_PRIVADOS_OWNER_VISUAL_PROOF_R1_EVIDENCE` | 78 |
| `V2_AHORA_R2_EVIDENCE` | 54 |
| `v2-integration/push-architecture` (design bundle + R7_0C/R7_0D evidence + `proposed/`) | 49 |
| `V2_MAGIC_OWNER_HIGH_IMPACT_VISUAL_COMPARISON_MAP_R1_EVIDENCE` | 47 |
| `V2_MAGIC_PHASE1_TARGETED_FRONTEND_REMEDIATION_R1_EVIDENCE` | 36 |
| `R2_EVIDENCE` | 32 |
| `_local_cert_qa_foundation/*` (non-`pgdata`: SQL one-paste parts, shell probes, OpenAPI dumps) | 29 |
| `V2_MAGIC_PHASE2_C2_STATE_SURFACES_OWNER_VISUAL_PROOF_R1_EVIDENCE` | 25 |
| `.visual-qa` | 23 |
| `V2_CHAT_STICKERS_AND_INTERACTIONS_FINAL_RUNTIME_CERT_R3_EVIDENCE` | 21 |
| `V2_MAGIC_PHASE2_PROFILE_OWNER_VISUAL_PROOF_R1_EVIDENCE` | 16 |
| `V2_MAGIC_CIAN_CONSOLIDATED_VISUAL_PROOF_R1_EVIDENCE` | 15 |
| `R2_PUBLIC_USERS_EVIDENCE` | 14 |
| `V2_MAGIC_CIAN_AHORA_R2_OWNER_VISUAL_CERTIFICATION_R1_EVIDENCE` | 13 |
| `V2_MAGIC_CIAN_OWNER_VISUAL_REVIEW_BATCH_AHORA_FAQ_SSR_R1_EVIDENCE` | 10 |
| `R2_3_F1_EVIDENCE` | 10 |
| `V2_CANDIDATE_SET_R1` | 8 |
| `V1_CONTAINMENT_VERIFIER` | 6 |
| `V2_MAGIC_CIAN_AHORA_FULL_DEMO_OWNER_COMPARISON_R1_EVIDENCE` | 6 |
| `V2_PRECOMMIT_VERIFIER` | 3 |
| `_auditoria_opin_firebase_supabase` | 3 |
| `_bak` | 4 |
| `V1_AI_PROVIDER_REVOCATION_VERIFICATION_AND_INCIDENT_CLOSURE_PACKET_R1_EVIDENCE` | 4 |
| `V2_VERCEL_BUILD_MIGRATION_R1_READONLY_PREFLIGHT_EVIDENCE` | 2 |
| `documentacion_md` (the only 2 files of that folder **not** swallowed by the broad md rules) | 2 |
| `V2_LOCAL_RUNTIME_ENVIRONMENT_BLOCKER_DIAGNOSIS_R1_EVIDENCE` | 1 |
| `V2_MAGIC_PHASE2_REQUESTS_TARGETED_REMEDIATION_SPEC_R1_EVIDENCE` | 1 |
| `V2_MAGIC_PHASE2_REQUESTS_ACCEPTED_STATE_EVIDENCE_RECON_R1_EVIDENCE` | 1 |
| **TOTAL** | **1 644** |

## 5. `CACHE` = 3 396 — `_local_cert_qa_foundation/pgdata`

| Sub-path | Count |
|---|---:|
| `pgdata/base` | 3 317 |
| `pgdata/global` | 65 |
| `pgdata/pg_multixact` | 2 |
| `pgdata/pg_wal` | 2 |
| `pgdata/{PG_VERSION,pg_hba.conf,pg_ident.conf,pg_logical,pg_subtrans,pg_xact,`<br>`postgresql.conf,postgresql.auto.conf}` | 8 |
| `pgdata/{postmaster.pid,postmaster.opts}` | 2 |
| **TOTAL** | **3 396** |

This is a **live local QA database cluster**. It is:
- not product source;
- not reproducible by `git`;
- **not ignored** — a bare `git add .` would try to commit 3 396 binary data files (multi-hundred MB
  and, in `base/`, raw row data from the QA database). Treat as **hard exclude** for any checkpoint.

## 6. `TEMP` = 33 — repo-root scratch probes

```text
_a.js  _b.js  _ch01_a2_probe.cjs  _chk.cjs  _enc.cjs  _eol.cjs  _eolset.cjs  _find.cjs
_g2.cjs  _grep.cjs  _hash.cjs  _patch.cjs  _read.cjs  _w.cjs
_z.txt
_win.err  _win2.err  _win3.err  _win4.err  _win5.err  _windowA.err  _recert2.err
_openapi_qa.json  _openapi_service.json  _qa_openapi_20261031.json
_post_close.json  _post_close2.json  _post_now.json  _post_now2.json
_post_close.sql  _post_close2.sql  _post_now.sql  _post_now2.sql
```

`_win*.err` / `_recert2.err` are stderr captures. `_openapi_*.json` and `_post_*.json` are
API-response dumps produced by probes. **Do not protect. Do not commit. Candidate for later purge.**

## 7. `CONFIG` = 12

```text
v2-integration/.env.example                       (template, no secret)
v2-integration/.gitignore
v2-integration/README.md
v2-integration/package.json
v2-integration/package-lock.json
v2-integration/tsconfig.json
v2-integration/capabilities.json
v2-integration/environment-manifest.json
v2-integration/AI_PRINCIPAL_QA_EVIDENCE.json
v2-integration/AI_PROFILE_PEOPLE_SAFETY_QA_EVIDENCE.json
v2-integration/AI_PROFILE_PEOPLE_SAFETY_QA_EVIDENCE_POST_REPAIR.json
v2-integration/seo/route-transition.json
```

The three `AI_*_QA_EVIDENCE.json` files are evidence by name but sit at the `v2-integration` root,
so they are grouped here. None is product source.

## 8. `OTHER_PROJECT` = 1 734 — vendored reference trees

| Directory | Count | Nature |
|---|---:|---|
| `v2-integration/.magic-reference-codex-r1` | 1 386 | vendored Magic-Patterns reference app (own `.gitignore`, own `node_modules` 17 263 files ignored) |
| `v2-integration/.chat-before-codex-r1` | 348 | frozen "chat before codex" reference copy (own `node_modules` 37 833 files ignored) |
| **TOTAL** | **1 734** | |

These are **not** part of the Chactivo product and **not** part of `approved/`. They are the single
largest avoidable block in a naive `git add .`. They are **candidates for exclusion**, not protection.

## 9. `SECRETS_OR_SENSITIVE` = 0 in this scope — because everything sensitive is already ignored

Verified ignored (paths only, **values never read or printed**):

```text
.env
.env.local
.env.qa-temp.local
.env.qa.local.LEGACY_QA_DO_NOT_USE     (root rule `.env*LEGACY_QA_DO_NOT_USE`)
functions/.env
qa-gay-page-firebase-adminsdk.json     (root rule, explicit)
```

`SECRETS_OR_SENSITIVE = 0` means **no sensitive file is currently staged-able**. It does **not**
mean the repo is clean: `_local_cert_qa_foundation/pgdata` (row data) and the API dumps in `TEMP`
must never be committed.

