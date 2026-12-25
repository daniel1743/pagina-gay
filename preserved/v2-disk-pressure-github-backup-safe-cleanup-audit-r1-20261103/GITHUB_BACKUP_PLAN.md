# GITHUB BACKUP PLAN

## State

`GITHUB_BACKUP_READY = PARTIAL`.

The committed HEAD is already remote-backed by `origin/integrar-cambios`. The dirty/untracked work is not safely ready for a blind push because of secrets, binaries, duplicate copies and 7,323 untracked files.

## Proposed backup branch

Use `integrar-cambios` only if the Owner confirms it is the intended integration branch; otherwise create a dedicated backup branch such as `backup/disk-pressure-2026-11-03`. This gate does not create or push either branch.

## FILES_TO_COMMIT

- canonical source changes after review: tracked `src/`, `package.json`, approved V2 source and tests;
- validated V2 source under `v2-integration/approved`;
- small canonical reports and preserved packages, including this audit;
- only evidence with a known owner, provenance and no secret/binary risk.

## FILES_TO_EXCLUDE

- `.env*` secrets, Firebase Admin SDK, credentials and tokens;
- Temp/agent directories, browser profiles, `node_modules`, npm caches and worktree copies;
- `dist`/build output unless the release contract explicitly requires it;
- raw screenshots/video/binary evidence until Git LFS/size policy and provenance are approved;
- unclassified untracked files and source copies.

## LARGE_FILE_RISKS

The repository contains many PNG/raw browser evidence files and generated directories. Do not push them as a bulk set. Use a size/type inventory and a per-package allowlist first.

## VERIFICATION_STEPS

1. Stop active agents and previews that may write to the tree.
2. Snapshot `git status`, worktree list and disk free space.
3. Apply exclusions and run a secret scan that returns PASS.
4. Review source/evidence allowlist with the Owner.
5. Commit only the allowlist on the backup branch.
6. Push only after explicit approval.
7. Verify remote commit, tree and checksums.
8. Only then evaluate redundant worktrees/caches for deletion.

`PUSH != LOCAL_SPACE_FREED`. A remote backup protects data; it does not release disk space.

