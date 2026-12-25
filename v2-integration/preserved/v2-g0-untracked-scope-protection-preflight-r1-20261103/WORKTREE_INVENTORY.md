# WORKTREE_INVENTORY — V2_G0_UNTRACKED_SCOPE_AND_PROTECTION_PREFLIGHT_R1

INVENTORY ONLY. No delete. No `git worktree prune`. No modification. No checkout. No fetch.

Snapshot: `2026-11-03T15:27:30Z`

## 1. Registered worktrees (`git worktree list --porcelain`)

### Worktree 1 — MAIN / ACTIVE

```text
path   : C:/Users/Lenovo/Desktop/proyectos desplegados importante/gay chat
HEAD   : f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc
branch : refs/heads/integrar-cambios   (integrar-cambios, ahead 3 of origin/main)
bare   : false
locked : no
prunable: no
```

This is the worktree audited by this packet. It owns `.git/` (the shared object store).

### Worktree 2 — CHACTIVO CLEAN BUILD

```text
path   : C:/Users/Lenovo/Desktop/proyectos desplegados importante/chactivo-clean-build-4634076a
HEAD   : 4634076a547962c3584cf1a09f1ac8c967cacffd
branch : refs/heads/security/clean-build-4634076a
bare   : false
locked : no
prunable: no
last commit: 4634076a  2026-09-27 23:40:53 -0300  "ignore firebase admin credential"
```

**Status of worktree 2 (read-only `git status --porcelain -uall`):**

```text
2 x " M" (tracked, modified)
1 x "??" (untracked)
```

Worktree 2 is small and almost clean. It is **the source of the security/clean-build line**
that the current branch was built from. It is referenced by name in the gate spec, so it is
recorded here and left untouched.

## 2. Existence on disk

| Path | Exists | Role |
|---|---|---|
| `gay chat/` | YES | primary worktree (`integrar-cambios`), holds `.git` |
| `chactivo-clean-build-4634076a/` | YES | secondary worktree (`security/clean-build-4634076a`) |

Both are siblings under `.../proyectos desplegados importante/`.

## 3. Worktree-adjacent state (informational)

```text
git worktree list  -> exactly 2 entries, both resolvable, neither locked, neither prunable
```

- No stale/prunable worktree entries detected.
- No `worktrees/` metadata orphan detected.
- Because `git worktree list` shows both paths as valid, **no prune is warranted** and
  none was performed.

## 4. Risk notes (no action taken)

1. **Two worktrees, one object store.** A `git add`/`commit` inside `gay chat` does not touch
   the files of `chactivo-clean-build-4634076a`, but both share refs and objects. Any future
   `git gc --prune` or `git reset --hard` decision must be evaluated against both.
2. **Branch protection of the shared line.** `security/clean-build-4634076a` is checked out in
   worktree 2, so it cannot be checked out in worktree 1 simultaneously. It must not be deleted
   while worktree 2 exists.
3. **Worktree 2 is NOT part of the untracked scope of this packet.** Its `1 x ??` file is outside
   `REPO_WIDE_UNTRACKED = 7309`, which was measured in worktree 1 only.

## 5. Explicit non-actions

```text
git worktree prune      : NOT RUN
git worktree remove     : NOT RUN
git worktree lock/unlock: NOT RUN
filesystem delete       : NOT RUN
branch delete           : NOT RUN
```
