# ROOT_GITIGNORE_COLLISION_AUDIT — real victims only

Snapshot: `2026-11-03T15:27:30Z`
Audited, **read-only**. **No rule was modified. No rule was added. No file was moved.**

## 1. Ignore-rule sources discovered (4 layers, one of them OUTSIDE the repo)

| # | Source | Scope | Notes |
|---|---|---|---|
| 1 | `C:\Users\Lenovo\.config\git\ignore` (global) | machine-wide | contains `**/.claude/settings.local.json` — **out-of-repo rule**, invisible in the repo |
| 2 | `<repo>/.gitignore` | repo root | the file under audit; currently **modified** in the working tree |
| 3 | `v2-integration/.gitignore` | V2 integration zone | the `approved/*` blanket rule lives here (line 7) |
| 4 | `v2-integration/approved/.gitignore` | approved sub-tree | its own `dist`, `.output`, `*.log`, `*.local` rules |
| 5 | `v2-integration/.magic-reference-codex-r1/.gitignore` | vendored tree | self-contained |
| 6 | `nuevo estilo magic patterns/.gitignore` | vendored tree | self-contained |
| 7 | `_auditoria_opin_firebase_supabase/.gitignore` + `.../ch01_dryrun/.gitignore` | audit tree | `dump_*.json` |
| 8 | `<repo>/.git/info/exclude` | repo-local extra ignores | **empty apart from comments** — no hidden rules |

`.git/info/exclude` was verified to contain no active pattern, so it is **not** a source of surprises.

## 2. Root `.gitignore` state — it is DIRTY

`git diff -- .gitignore` shows `1 file changed, 5 insertions(+)`:

```diff
@@ -29,6 +29,11 @@ dist-ssr/
 .env.production
 .env.*.local

+# Entornos QA retirados. Se renombran para que Vite no los cargue por modo;
+# conservan secretos, así que deben seguir fuera de git aunque pierdan el
+# sufijo `.local` que los ignoraba.
+.env*LEGACY_QA_DO_NOT_USE
+
 # Vite
 .vite/
 *.local
```

Effect: the working tree is **stricter** than HEAD, and that extra strictness is what keeps
`.env.qa.local.LEGACY_QA_DO_NOT_USE` out of git. Committing the checkpoint with the current
working-tree `.gitignore` is therefore **correct and required**; reverting it to HEAD would make a
secret-bearing file staged-able. `M .gitignore` is part of `FILES_REQUIRING_PROTECTION`.

## 3. The broad rules under suspicion and what they ACTUALLY hide

### 3.1 `*RESUMEN*.md`

Real victims: **12**, all inside `documentacion_md/` (see `CANONICAL_PRODUCT_RISK.md` RISK-3).
Product files hit: **0**. No `.md` outside `documentacion_md/` on disk matches this pattern.

### 3.2 `*MIGRACION*.md`

Real victims: **3**, all inside `documentacion_md/07-firebase-supabase-db/`
(`ESTADO_REAL_MIGRACION_...`, `MIGRACION-OPENAI-2025-12-22.md`,
`PLAN_PROPUESTO_SIN_ACTIVAR_MIGRACION_...`). Product files hit: **0**.

One **non-victim** worth naming: `INVESTIGACION_MIGRACION_FIREBASE_SUPABASE_HALLAZGOS.md` matches
this pattern but is **tracked**, and gitignore never applies to tracked files — it stays versioned.
Verified with `git ls-files`, and `git check-ignore --no-index -v` confirms the pattern would match.


### 3.3 `CONFIGURAR-*.md`

Real victims: **0**. No file on disk matches. Rule is currently inert (kept as a guard).

### 3.4 `VERIFICAR-*.md`

Real victims: **0**. No file on disk matches. Rule is currently inert (kept as a guard).

Note: the `CONFIGURAR-*` / `VERIFICAR-*` entries in the root `.gitignore` are written as
`CONFIGURAR-*.md` and `VERIFICAR-*.md`, i.e. `CONFIGURAR-` is attached to `*.md`, so they only ever
hide markdown — they cannot hide a script named `VERIFICAR-foo.sh`. **Zero collateral risk today.**

### 3.5 `*.local`

Real victims: **2** — `.env.local`, `.env.qa-temp.local`.
Both are **secrets**; ignoring them is correct. Product files hit: **0**.
The rule is anchored as `*.local` (no directory), but no non-env `*.local` file exists on disk.

### 3.6 `*.bak`

Real victims: **1** — `firestore.rules.bak`. Canonical `firestore.rules` is tracked → no product loss.

### 3.7 `*.tmp` / `*.temp`

Real victims: **0** each. Inert.

### 3.8 `*.backup`

Real victims: **7**:

```text
firestore.rules.backup                                                                       126 B
src/pages/LobbyPage.jsx.backup                                                               redundant (canonical tracked)
src/services/presenceService.js.backup                                                       redundant (canonical tracked)
src/services/botCoordinator.js.backup                                                        only copy; deleted in a5f70786 for SECURITY
src/services/multiProviderAIConversation.js.backup                                           only copy; deleted in a5f70786 for SECURITY
documentacion_md/07-firebase-supabase-db/backups-seguridad-2026-04-09/firestore.rules.pre-s0-s1.backup
documentacion_md/07-firebase-supabase-db/backups-seguridad-2026-04-09/storage.rules.pre-s0-s1.backup
```

Product files whose canonical counterpart would be lost: **0**.

### 3.9 `v2-integration/.gitignore` — `approved/*` (line 7)

**The only rule in the whole audit that hides live canonical product.**

```text
rule : approved/*
file : v2-integration/.gitignore:7
hides: v2-integration/approved/tools/photo-worker/{worker.ts,e2e.ts,secret-scan.ts,package.json,bun.lock,PRODUCTION_CANDIDATE.md}
why  : `!approved/tools/` re-include is missing while `!approved/{src,public,scripts,docs,delivery}/` exist
```

### 3.10 `v2-integration/.gitignore` — `preserved/`, `reference/`, `incoming/*`

Correctly hides `preserved/` (5 041 files), `reference/` (2 files: `magic-approved.zip`,
`prototype-manifest.json`) and `incoming/` (1 file). By design; no product inside.

### 3.11 root `*.log`

Real victims: **many by design** (build/dev/QA logs) plus 2 inside approved
(`.dev-server-5173.log`, `.dev-server-5173.log.err`). Product files hit: **0**.

### 3.12 root `nul` / `src/nul` and `public/nul`

Real victims: **2** (`nul` at repo root, `public/nul`). These are **Windows device-name artifacts**
created accidentally by redirects. Ignoring them is correct; `src/nul` is a defensive extra entry.
Product files hit: **0**.

### 3.13 global `C:\Users\Lenovo\.config\git\ignore`

Real victim: **1** — `.claude/settings.local.json`.
It is an editor-local settings file, **not** product. Correct to ignore, but note that this exclusion is
**machine-bound**: a different machine without that global ignore would surface the file as untracked.
Recorded for reproducibility, not as a defect.

## 4. Collision summary table

| Rule | Real victims | Product victims | Action |
|---|---:|---:|---|
| `*RESUMEN*.md` | 12 | 0 | keep |
| `*MIGRACION*.md` | 3 | 0 | keep (1 further match is tracked and unaffected) |
| `CONFIGURAR-*.md` | 0 | 0 | keep (inert) |
| `VERIFICAR-*.md` | 0 | 0 | keep (inert) |
| `*.local` | 2 | 0 | keep (secrets) |
| `*.bak` | 1 | 0 | keep |
| `*.tmp` | 0 | 0 | keep (inert) |
| `*.temp` | 0 | 0 | keep (inert) |
| `*.backup` | 7 | 0 | keep — **but never add a `!*.backup` negation** |
| `v2-integration: approved/*` | 6 | **6** | **GAP — needs `!approved/tools/` in a future candidate** |
| `v2-integration: preserved/` | 5 041 | 0 | keep |
| `v2-integration: reference/` | 2 | 0 | keep |
| `v2-integration: incoming/*` | 1 | 0 | keep |
| `approved/.gitignore: dist`, `.output`, `*.log` | 248 + 2 | 0 | keep |
| `*.log` | ~40 | 0 | keep |
| `nul`, `src/nul`, `public/nul` | 2 | 0 | keep |
| `.env*LEGACY_QA_DO_NOT_USE` (working tree) | 1 | 0 | keep — **must be committed** |
| global `**/.claude/settings.local.json` | 1 | 0 | out-of-repo, keep |
| **product victims (the only ones that matter for G0)** | | **6** | |

Per-rule victim counts above **overlap** (the 2 `documentacion_md/**/*.backup` files appear both under
`*.backup` and inside the `documentacion_md` block), so they must not be summed.

Authoritative universe figure, non-overlapping, measured directly:

```text
git ls-files --others --ignored --exclude-standard  =  99 186 entries
  minus node_modules (4 trees)                      =  93 054
                                                    ---------
  UNTRACKED_IGNORED_NON_NODE_MODULES                =   6 132   <- real ignored universe
```

## 4b. Two mechanics that change the audit result

1. **`core.ignorecase = true`** on this host. Patterns are matched case-insensitively, so
   `resumen-optimizaciones-velocidad.md` **is** caught by `*RESUMEN*.md`
   (verified: `git check-ignore --no-index -v` -> `.gitignore:67:*RESUMEN*.md`).
   Any audit assuming case-sensitive matching would under-count by 1 here.
2. **Tracked files are immune.** `INVESTIGACION_MIGRACION_FIREBASE_SUPABASE_HALLAZGOS.md` matches
   `*MIGRACION*.md` but is tracked, so it remains versioned. Audits that only apply the pattern to the
   filesystem (instead of asking git) would over-count by 1 here.


## 5. Explicit statement

```text
GITIGNORE_MODIFIED_BY_THIS_GATE = NO
RULES_ADDED    = 0
RULES_REMOVED  = 0
RULES_EDITED   = 0
CANDIDATE_APPLIED = NO
```
The `!approved/tools/` candidate is **documented only** in `CANONICAL_PRODUCT_RISK.md`.

