# CANONICAL_PRODUCT_RISK — files that exist on disk, are untracked, and are ALSO ignored

Snapshot: `2026-11-03T15:27:30Z` · HEAD `f2d9d7d`
Method: existence on disk + `git ls-files` (tracked?) + `git check-ignore -v` (which rule?).
No file contents were read. No secret value is printed.

This is the only section of the packet that answers the critical question:

> which `CANONICAL_PRODUCT_FILE` exists on disk, is not tracked, and is additionally
> swallowed by the current ignore rules? — i.e. real, silent loss risk.

---

## RISK-1 (SEVERITY: HIGH) — `v2-integration/approved/tools/photo-worker/**`

**Status: exists on disk, NOT tracked, NOT includeable, silently ignored.**

```text
v2-integration/approved/tools/photo-worker/worker.ts                8 567 bytes
v2-integration/approved/tools/photo-worker/e2e.ts                  27 890 bytes
v2-integration/approved/tools/photo-worker/secret-scan.ts           5 831 bytes
v2-integration/approved/tools/photo-worker/package.json               368 bytes
v2-integration/approved/tools/photo-worker/bun.lock                 8 534 bytes
v2-integration/approved/tools/photo-worker/PRODUCTION_CANDIDATE.md  6 135 bytes
```

Ignore provenance (identical for all six):

```text
v2-integration/.gitignore:7:approved/*    .../tools/photo-worker/worker.ts
v2-integration/.gitignore:7:approved/*    .../tools/photo-worker/e2e.ts
v2-integration/.gitignore:7:approved/*    .../tools/photo-worker/secret-scan.ts
v2-integration/.gitignore:7:approved/*    .../tools/photo-worker/package.json
v2-integration/.gitignore:7:approved/*    .../tools/photo-worker/bun.lock
v2-integration/.gitignore:7:approved/*    .../tools/photo-worker/PRODUCTION_CANDIDATE.md
```

`approved/tools/photo-worker/node_modules` = 125 further files (correctly ignored, must stay out).

### Root cause

`v2-integration/.gitignore` re-includes exactly these subtrees after the blanket `approved/*`:

```text
!approved/src/  !approved/public/  !approved/scripts/  !approved/docs/  !approved/delivery/
!approved/package.json  !approved/bun.lock  !approved/bunfig.toml  !approved/components.json
!approved/eslint.config.js  !approved/tsconfig.json  !approved/vite.config.ts
!approved/vitest.config.ts  !approved/.prettierrc  !approved/.prettierignore
!approved/.gitignore  !approved/AGENTS.md  !approved/README.md  !approved/roadmap.md
!approved/V2_*.md
```

`!approved/tools/` is **absent**. Therefore `APPROVED_TOOLS_INCLUDEABLE = 0` while
`approved/tools/` contains genuine production product.

### Why this is real risk, not cosmetic

1. The six files are the **photo-worker production candidate** — the runtime that processes and
   publishes user photos. They are not scratch files.
2. Prior gates already treat this directory as canonical:
   - `preserved/v2-photo-worker-production-runtime-package-r1-20261102` holds the deployment package;
   - `preserved/v2-photo-worker-type-safety-canonical-apply-r1-20261103` records the canonical
     type-safety patch **applied to these exact files**;
   - `preserved/v2-photo-worker-production-host-readiness-r1-20261102` holds the host runbook.
   The preserved packages reference the files; the files themselves are **not in git**.
3. Being ignored, they are also invisible to `git status` and to every preflight based only on
   untracked counts. `APPROVED_GIT_INCLUDEABLE = 403` passes happily while 6 production files are
   silently excluded.
4. `git clean -xfd` or a fresh clone destroys them permanently, because git never stored them.

### Correct future include set (recorded, NOT applied in this gate)

```text
v2-integration/approved/tools/photo-worker/worker.ts
v2-integration/approved/tools/photo-worker/e2e.ts
v2-integration/approved/tools/photo-worker/secret-scan.ts
v2-integration/approved/tools/photo-worker/package.json
v2-integration/approved/tools/photo-worker/bun.lock
v2-integration/approved/tools/photo-worker/PRODUCTION_CANDIDATE.md
```

- Product files that should enter **after** the `.gitignore` candidate: **6**
- Node_modules files that must **not** enter: **125**
  (`approved/tools/photo-worker/node_modules/{.bin,@img,detect-libc,semver,sharp}`)

Minimal candidate change (recorded only, **not applied**):

```diff
 # --- V2 canónico: frontend versionado ---
 !approved/scripts/
+!approved/tools/
+approved/tools/*/node_modules/
 !approved/docs/
```

---

## RISK-2 (product: NONE — cleanliness: HIGH) — `src/**/*.backup`

**Status: exists on disk, NOT tracked, ignored by root rule `*.backup`.**

```text
src/pages/LobbyPage.jsx.backup                      canonical src/pages/LobbyPage.jsx IS tracked        -> redundant
src/services/presenceService.js.backup              canonical src/services/presenceService.js IS tracked -> redundant
src/services/botCoordinator.js.backup               canonical file DELETED from git in a5f70786         -> ONLY copy on disk
src/services/multiProviderAIConversation.js.backup  canonical file DELETED from git in a5f70786         -> ONLY copy on disk
```

Evidence: `git ls-files` returns nothing for `src/services/botCoordinator.js` and
`src/services/multiProviderAIConversation.js`; both paths exist only as `.backup`.
`git log --all` shows the last commits touching them as
`a5f70786 security: remove simulated activity and exposed credentials` and earlier
`9025377a eliminado la ia intrusiva que actuaba como humano en la sala`.

Interpretation: those two `.js` files are the **simulated-activity / exposed-credentials** code that a
security gate deliberately removed from the product. Their `.backup` twins are **not** canonical
product. They are **sensitive legacy residue whose only remaining copy is on disk, outside git**.

Conclusion:

- **NOT** `CANONICAL_PRODUCT_FILE` -> do **not** protect, do **not** re-include.
- **ARE** a containment liability -> purge only in a dedicated destructive gate with explicit owner
  approval, and never pull them in by adding a `*.backup` negation.
- In this specific case the `*.backup` rule is **doing the right thing**.

---

## RISK-3 (product: NONE — evidence: MEDIUM) — `documentacion_md/**` vs `*RESUMEN*.md` / `*MIGRACION*.md`

**Status: exists on disk, NOT tracked, ignored. Exactly 17 victims, verified with `git ls-files --others --ignored`.**

```text
documentacion_md/03-implementaciones-cambios/RESUMEN_FINAL_CAMBIOS.md
documentacion_md/03-implementaciones-cambios/RESUMEN_IMPLEMENTACION.md
documentacion_md/03-implementaciones-cambios/RESUMEN-EJECUTIVO-ESTABILIZACION.md
documentacion_md/03-implementaciones-cambios/RESUMEN-MODO-CLARO.md
documentacion_md/03-implementaciones-cambios/RESUMEN-OPTIMIZACIONES-COMPLETO.md
documentacion_md/03-implementaciones-cambios/resumen-optimizaciones-velocidad.md
documentacion_md/04-auth-usuarios/RESUMEN-FINAL-SESION-09-ENE-2026.md
documentacion_md/04-auth-usuarios/RESUMEN-SESION-09-ENE-2026.md
documentacion_md/05-chat-opin-baul/OPIN_COMPLETO_RESUMEN.md
documentacion_md/07-firebase-supabase-db/RESUMEN-SUPABASE-SETUP.md
documentacion_md/07-firebase-supabase-db/ESTADO_REAL_MIGRACION_SUPABASE_2026-03-29.md
documentacion_md/07-firebase-supabase-db/MIGRACION-OPENAI-2025-12-22.md
documentacion_md/07-firebase-supabase-db/PLAN_PROPUESTO_SIN_ACTIVAR_MIGRACION_SUPABASE_2026-03-10.md
documentacion_md/08-bots-ia/RESUMEN_DESACTIVACION_BOTS.md
documentacion_md/08-bots-ia/RESUMEN-EJECUTIVO-BOTS.md
documentacion_md/07-firebase-supabase-db/backups-seguridad-2026-04-09/firestore.rules.pre-s0-s1.backup
documentacion_md/07-firebase-supabase-db/backups-seguridad-2026-04-09/storage.rules.pre-s0-s1.backup
```

(15 markdown + 2 rules snapshots = 17. The 2 snapshots are `*.backup`, i.e. RISK-4 overlap.)

### Scope verdict — and two mechanics worth recording

`documentacion_md/` holds **378 files**. Of those:

```text
359  TRACKED                -> ignore rules cannot touch them
  2  untracked, includeable -> TARJETA-OPIN-PROTOTIPO/{AVANCE.md,PENDIENTES.md}
 17  untracked, IGNORED     -> the list above
---
378
```

The folder is therefore **NOT** "fully untracked": only 19 of its 378 files live outside git.

1. **Case-insensitivity is active.** `core.ignorecase = true` on this machine, so
   `resumen-optimizaciones-velocidad.md` **is** swallowed by `*RESUMEN*.md`
   (`git check-ignore --no-index -v` reports `.gitignore:67:*RESUMEN*.md`). Do not rely on
   lowercase naming to escape these rules on this host.
2. **Ignore rules never apply to tracked files.**
   `documentacion_md/07-firebase-supabase-db/INVESTIGACION_MIGRACION_FIREBASE_SUPABASE_HALLAZGOS.md`
   matches `*MIGRACION*.md` but is **tracked**, so it stays versioned and is **not** a victim.
   That is why `*MIGRACION*.md` has **3** real victims, not 4.

These are historical implementation/migration notes: **not** product source, **not** runtime input.
Loss risk is real but **non-blocking for G0**. The `*MIGRACION*.md` / `*RESUMEN*.md` rules exist
precisely because those docs contained Supabase credentials; keeping them out of git is the
**intended** security posture.

---

## RISK-4 (product: NONE — evidence: LOW) — rules snapshots eaten by `*.bak` / `*.backup`

```text
firestore.rules.bak                                                    57 717 bytes  (tracked firestore.rules = 67 289 bytes)
firestore.rules.backup                                                    126 bytes  (placeholder-sized)
documentacion_md/07-firebase-supabase-db/backups-seguridad-2026-04-09/firestore.rules.pre-s0-s1.backup
documentacion_md/07-firebase-supabase-db/backups-seguridad-2026-04-09/storage.rules.pre-s0-s1.backup
```

`firestore.rules`, `storage.rules` and `firestore.indexes.json` are **tracked**, so the live ruleset is
safe. `.bak` (57 717 B) is **not** byte-identical to tracked `firestore.rules` (67 289 B): it is an
older ruleset revision, not a copy of HEAD. It is an evidence/rollback artifact, **not** the canonical
rules. No protection required; worth copying offline before any purge.

---

## RISK-5 (product: NONE — security: already handled) — env / credential files

```text
.env                                     ignored by `.env`
.env.local                               ignored by `.env.local` and `*.local`
.env.qa-temp.local                       ignored by `.env.*.local` and `*.local`
.env.qa.local.LEGACY_QA_DO_NOT_USE       ignored by `.env*LEGACY_QA_DO_NOT_USE` (working-tree .gitignore addition)
functions/.env                           ignored by `.env`
qa-gay-page-firebase-adminsdk.json       ignored by explicit rule
```

All correct. Values were **never read or printed** by this audit.

---

## NEGATIVE RESULTS — explicitly verified

These are canonical product files that are **untracked but NOT ignored**, i.e. **not** at silent risk
they would be captured by a plain `git add`. Listed to close the question:

| Location | Count | Status |
|---|---:|---|
| `approved/{src,public,scripts,docs,delivery}` + approved root config + `V2_*.md` | 403 | untracked, includeable, not ignored |
| `v2-integration/src/{models,ports,runtime}.ts` | 3 | untracked, includeable, not ignored |
| `v2-integration/tests/{ports.typecheck.ts,runtime.test.mjs}` | 2 | untracked, includeable, not ignored |
| `src/**` (V1 `chat2` adapter kernel + brand components) | 17 | untracked, includeable, not ignored |
| `scripts/**` | 19 | untracked, includeable, not ignored |
| `tests/**` | 36 | untracked, includeable, not ignored |
| `supabase/migrations/*.sql` + `supabase/preflight/*.sql` | 6 | untracked, includeable, not ignored |
| `docs/*.md` | 2 | untracked, includeable, not ignored |
| `safe-adapter.mjs`, `safe-adapter.test.mjs` (repo root) | 2 | untracked, includeable, not ignored |
| **TOTAL** | **490** | = `PRODUCT_CANONICAL` |

**No canonical product file was found hidden inside `dist/`, `.output/`, `.firebase/`, `.vercel/`,
`node_modules/`, `preserved/`, `reference/` or `incoming/`.**

## FINAL ANSWER TO THE CRITICAL QUESTION

```text
ACCIDENTALLY_IGNORED_PRODUCT_FILES = 6
  v2-integration/approved/tools/photo-worker/worker.ts
  v2-integration/approved/tools/photo-worker/e2e.ts
  v2-integration/approved/tools/photo-worker/secret-scan.ts
  v2-integration/approved/tools/photo-worker/package.json
  v2-integration/approved/tools/photo-worker/bun.lock
  v2-integration/approved/tools/photo-worker/PRODUCTION_CANDIDATE.md
  single root cause: missing `!approved/tools/` re-include in v2-integration/.gitignore

ACCIDENTALLY_IGNORED_NON_PRODUCT_VICTIMS = 23
  4  src/**/*.backup            (2 sensitive deleted-bot residue, 2 redundant copies)
  17 documentacion_md/**        (15 historical migration notes + 2 rules snapshots;
                                 folder is 359/378 TRACKED, so only 19 files are outside git)
  2  firestore rules snapshots at repo root (.bak + .backup; canonical rules are tracked)
```

```text
GATE = V2_G0_UNTRACKED_SCOPE_AND_PROTECTION_PREFLIGHT_R1
PRODUCT_LOSS_RISK = 6 files, ONE named root cause
VERDICT = NAMED_PROTECTION_SCOPE_GAP (closed by a single gitignore candidate, not applied here)
```



