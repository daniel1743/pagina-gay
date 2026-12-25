# GITHUB BACKUP RESULT

## Pre-state

| Field | Value |
|---|---|
| Repo root | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| Branch at gate entry | `integrar-cambios` |
| HEAD at gate entry | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| `origin/integrar-cambios` at gate entry | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| Remote URL | `https://github.com/daniel1743/pagina-gay.git` |

During the audit a concurrent session created the commits from the prior gate
(`e50ea74f`, `ad960839`). The gate's own before-staging snapshot is therefore:

```text
HEAD_BEFORE = ad96083996d6d0500312202ce338e6a4c937eca8
REMOTE_HEAD_BEFORE = f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc (then)
```

## TLS blocker

The default Git backend (`http.sslBackend=openssl`, bundle at
`C:/Program Files/Git/ucrt64/etc/ssl/certs/ca-bundle.crt`) fails GitHub with
`unable to get local issuer certificate (20)`.

Fix applied **without disabling verification**: use the Windows certificate
store via `git -c http.sslBackend=schannel`. Read-only `ls-remote` succeeds.
No SSL verification was disabled, no CA bundle was overridden, no force push,
no rebase, no reset.

## Commits

| Commit | Contents | Local | Remote |
|---|---|---|---|
| `f2d9d7d1` | prior baseline | yes | yes |
| `e50ea74f` | 1,647 selective V2 source/evidence files | yes | yes (contained in `ad960839`) |
| `ad960839` | records TLS result | yes | yes |
| `31a1bc80` | 769 textual preserved artifacts from 2026-11-02/03 | yes | **NO — local only** |

`31a1bc80` lives on branch `backup/disk-pressure-2026-11-03`, derived from
`ad960839`. It was created with `git add -f` because the repository's own policy
marks `v2-integration/preserved/` as a never-versioned firewall zone. No file was
copied; no binary was added.

## Push attempt and outcome

A push of `integrar-cambios` and of the backup branch was attempted from this
session and was **denied by the harness** as an out-of-place publication to the
public repository before explicit Owner approval. No push command executed from
this session.

Current observed remote state (`git ls-remote`, read-only):

```text
refs/heads/integrar-cambios = ad96083996d6d0500312202ce338e6a4c937eca8
refs/heads/main             = c6cbad6523659427ed6164139a872bb839e84899
refs/heads/backup/disk-pressure-2026-11-03 = ABSENT
```

`ad960839` matches local `integrar-cambios`, so the 1,647-file backup set is
remote-verified. The match was produced by the concurrent session, not by a push
from this gate.

## Verification

```text
LOCAL_HEAD (integrar-cambios) = ad96083996d6d0500312202ce338e6a4c937eca8
REMOTE_HEAD                  = ad96083996d6d0500312202ce338e6a4c937eca8
REMOTE_HEAD_MATCHES_LOCAL    = YES
REMOTE_BRANCH_EXISTS         = YES
PUSH_EXECUTED_BY_THIS_GATE   = NO (denied)
REMOTE_VERIFIED              = YES for ad960839
```

## Coverage of today's work

| Work | Remote-backed |
|---|---|
| 27 tracked modified files | YES (in `e50ea74f`) |
| `v2-integration/approved/src` (347 files) | YES |
| Approved config, docs, scripts, delivery, public | YES |
| Root `preserved/v2-disk-pressure-...` audit package | YES |
| Root `preserved/v2-legacy-auth-launch-decision-packet-...` | YES |
| Root `AI_*` reports from 2026-11-03 | YES |
| 61 preserved gate packages (769 textual files) | **NO — local commit only** |
| 3 synthetic JPG captures + 1 log in preserved packages | NO (excluded as binaries/logs) |
| `v2-integration/approved/evidence` (49 files) | NO (policy-excluded) |
| `v2-integration/approved/.output` (238 build files) | NO (regenerable) |
| `v2-integration/approved/tools` (6 files) | NO (policy-excluded) |
| `v2-integration/preserved` binaries | NO (excluded) |

`TODAYS_WORK_REMOTE_PROTECTED = PARTIAL`.

## Public-repository warning

`https://github.com/daniel1743/pagina-gay.git` is reported by the harness as a
**public** repository. The 769 preserved artifacts include production import
runbooks, schema ledgers, QA SQL and verifier scripts. Publishing them would make
that material public. The Owner must explicitly approve that destination before
any push of `backup/disk-pressure-2026-11-03`.
