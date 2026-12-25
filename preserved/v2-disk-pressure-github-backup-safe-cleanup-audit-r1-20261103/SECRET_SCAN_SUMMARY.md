# SECRET SCAN SUMMARY

`SECRET_SCAN = FAIL_FOR_BLIND_BACKUP / PASS_FOR_EXCLUSION_RULES`

## High-confidence local risks found by metadata/content classification

The following local ignored files exist and must not enter a backup commit:

- `.env`
- `.env.local`
- `.env.qa-temp.local`
- `.env.qa.local.LEGACY_QA_DO_NOT_USE`
- `qa-gay-page-firebase-adminsdk.json`

The scan confirmed secret-bearing patterns in these files without printing values. They are ignored and untracked, but ignored does not mean safe to push.

## Candidate exclusions

- all `.env*` except the sanitized `.env.example`;
- Firebase Admin SDK JSON and private keys/certificates;
- service-role/API tokens, JWTs, PATs and credentials;
- `.npm-cache`, `node_modules`, browser profiles, Temp, `.visual-qa`, raw downloads and generated binaries;
- any file that fails the final secret scanner.

No secret values were printed or copied into this package.

