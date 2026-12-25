# SELECTIVE BACKUP PRESTATE

Captured before staging. No reset, rebase, cleanup or deletion was performed.

```text
HEAD_BEFORE = f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc
REMOTE_HEAD_BEFORE = f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc (origin/integrar-cambios)
BRANCH = integrar-cambios
FILES_CANDIDATE = 1647
CANDIDATE_BYTES = 27325021 (approximately 27.3 MB)
SELECTIVE_SECRET_SCAN = PASS
STAGED_SET_REVIEW = PASS
NO_SECRET_FILES = PASS
NO_BUILD_CACHE = PASS
```

The scan observed only synthetic JWT-shaped fixtures in four test/verifier files; they are test literals, not credentials. No `.env`, Firebase Admin SDK, private key, service-role value, PAT, dependency tree, build output or cache is in the candidate set.

