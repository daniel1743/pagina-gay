# WORKTREE INVENTORY

Measured 2026-11-03 21:38 (America/Santiago). No worktree was created, moved,
pruned or removed by this gate.

## 1. Primary worktree

| Field | Value |
|---|---|
| Path | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| Branch | `backup/disk-pressure-2026-11-03` |
| HEAD | `31a1bc8024c0751ffaf60d4ab0ef49eda1a16112` |
| Tracked modifications | 0 |
| Untracked entries | 354 |
| Clean | NO (untracked only) |
| Proposed action | **NONE** |

State note: at gate entry this worktree was on `integrar-cambios` at `f2d9d7d1`.
It is now checked out on the backup branch that holds this gate's commit. That
switch was made to create and verify `31a1bc80`; nothing was reset, rebased or
force-pushed. `integrar-cambios` still exists locally at `ad960839` and still
tracks `origin/main`.

## 2. `chactivo-clean-build-4634076a`

| Field | Value |
|---|---|
| Path | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\chactivo-clean-build-4634076a` |
| Branch | `security/clean-build-4634076a` |
| HEAD | `4634076a` |
| Size | 217 MB |
| Dirty entries | 3 |
| Clean | NO |
| Proposed action | **PERMANENT KEEP** |

Dirty entries:

```text
 M package.json
 M public/version.json
?? scripts/verify-no-secrets.mjs
```

This worktree is protected by the gate's hard rule regardless of state: it is
never a deletion target, never a `worktree remove` target, and its dirty files
were not touched.

## 3. Remote refs (read-only `ls-remote`, `http.sslBackend=schannel`)

```text
refs/heads/integrar-cambios          = ad96083996d6d0500312202ce338e6a4c937eca8
refs/heads/main                      = c6cbad6523659427ed6164139a872bb839e84899
refs/heads/backup/disk-pressure-2026-11-03 = ABSENT
```

## 4. Branches relevant to this gate

| Local branch | Commit | Upstream | Remote |
|---|---|---|---|
| `backup/disk-pressure-2026-11-03` | `31a1bc80` | none | not pushed |
| `integrar-cambios` | `ad960839` | `origin/main` (ahead 5) | pushed as `origin/integrar-cambios` |
| `security/clean-build-4634076a` | `4634076a` | none | not pushed |
| `main` | `a7f1c9e0` | `origin/main` (ahead 2, behind 21) | — |

`integrar-cambios` tracking `origin/main` rather than `origin/integrar-cambios`
is recorded as an observation; it was not changed, because re-pointing an
upstream is out of scope for this gate.
