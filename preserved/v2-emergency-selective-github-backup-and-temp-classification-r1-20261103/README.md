# V2_EMERGENCY_SELECTIVE_GITHUB_BACKUP_AND_TEMP_CLASSIFICATION_R1

Date: 2026-11-03 (America/Santiago)
Mode: BACKUP_FIRST_100 / EMERGENCY DISK PRESSURE / NO DELETE

## Scope

1. Protect valid work (source, today's gate artifacts).
2. Verify GitHub state.
3. Classify `C:\Users\Lenovo\AppData\Local\Temp` route by route.
4. Produce an exact delete manifest.
5. Execute **no** deletion.

## Hard protection

- `chactivo-clean-build-4634076a` = PERMANENT KEEP (not deleted, not proposed for removal).
- No worktree removed.
- No `git clean`, no `reset --hard`, no `worktree remove`, no `gc --aggressive`.
- No production contact, no deploy, no QA mutation.

## Key measurements

| Metric | Value |
|---|---:|
| C: free at gate start | 13.39 GB |
| C: free at gate end measurement | 12.19 GB |
| Temp total (logical) | 17,075.8 MB (16.68 GiB) |
| Temp top-level entries | 2,067 |
| Tracked modified at start | 27 |
| Untracked entries at start | 1,020 (7,323 expanded) |
| Ignored relevant entries | 164 |

The originating report quoted 4.66 GB free. The live measurement at the start of this gate was 13.39 GB, so that figure was stale. The 1.2 GB decrease during the gate is consistent with concurrent agent/browser activity, which is why active-process risk is recorded for every delete candidate.

## Result files

- `STATUS.json` — machine-readable gate result
- `SECRET_SCAN_SUMMARY.md` — selective scan, no values printed
- `GITHUB_BACKUP_RESULT.md` — commits, remote refs, verification
- `TEMP_CLASSIFICATION.md` — route-by-route classification
- `TEMP_TOP50.md` — top 50 Temp consumers with class and flags
- `SAFE_DELETE_MANIFEST.md` — exact candidates, none executed
- `safe-delete-inventory.tsv` — 774 certified entries, one row each
- `CACHE_019_RECONCILIATION.md` — reconciliation of the earlier 0.19 GB cache figure
- `WORKTREE_INVENTORY.md` — both worktrees
- `ADDENDUM_LOVABLE_MAGIC_STATE_RECOVERY.md` — Lovable base, Magic port, Owner-tested state
- `lovable-base-hash-manifest.tsv` — 429 source hashes for the base and Magic reference
- `STAGE2_PROCESS_ATTRIBUTION.md` — chrome/ghost/orphan attribution and Stage 2A plan
- `stage2-chrome-processes.tsv` — 28 chrome processes with owner classification
- `stage2-attribution.tsv` — 774 certified paths with owning process and delete window

## Bottom line

| Question | Answer |
|---|---|
| Secret scan | PASS |
| Backup commit | `31a1bc80` (769 textual files) — local only |
| Push | NOT executed (public-repo approval required) |
| Remote verified | YES, `ad960839` on `integrar-cambios` |
| Today's work remote-protected | PARTIAL |
| Temp certified recoverable | 12.09 GB / 774 entries |
| Delete manifest | ready, **nothing deleted** |
