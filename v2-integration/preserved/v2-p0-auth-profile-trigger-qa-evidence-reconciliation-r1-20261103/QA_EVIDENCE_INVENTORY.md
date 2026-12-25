# QA evidence inventory

## Preserved artifacts

- Evidence: `v2-integration/preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/QA_EVIDENCE.json`
  - SHA-256: `caf8aa506b8e048e2c71f8a70f378e5964ecbc59b1b13d4d8f0e666c59bd4d3b`
  - Gate: `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1`
  - QA ref: `lbabocnkvdxjuddbaarn`
  - 37/37 recorded checks pass.
- Report: `.../REPORT.md`
  - SHA-256: `374704becaca823244035f593ad7e35474de71ac730e325018204dc751109f24`
  - Explicitly says: `Perfil automático al alta = AUSENTE en QA` and `sin trigger on_auth_user_created_profile`.
- Profile gate evidence: `v2-mvp-profile-people-safety-qa-final-repair-r1-20261102/QA_EVIDENCE_POST_REPAIR.json`
  - SHA-256 from its preserved manifest: `8340e1ee42c7cdec35e5caaa3dd11d9da9d4c8d9f2e04cd8612e71335bd10d64`.
  - Proves Profile CRUD/RLS/People/Safety, not trigger execution.

## Criterion-by-criterion result

| Required proof | Status | What the evidence proves |
|---|---|---|
| Synthetic Auth user created | `PARTIAL` | Auth users B–E were created, but public `signUp` was rate-limited and the runner used Admin API fallback for those actors; one profile gate observed a confirmed signup. |
| Corresponding `public.profiles` row | `FOUND_BOOTSTRAP_ONLY` | `B.PROFILE_CREATED=true`, count `1`, but the row was created through `/api/profile/bootstrap`; trigger was absent. |
| IDs match `auth.uid` | `INDIRECTLY_FOUND` | Bootstrap derives the ID from the validated bearer and inserts `id=uid`; no trigger execution proves `new.id` in QA. |
| No duplicate profile | `FOUND_BOOTSTRAP_ONLY` | Unit `PROFILE_BOOTSTRAP` proves a repeated bootstrap leaves one row; no trigger-on-insert duplicate test exists. |
| Unrelated profiles unchanged | `MISSING` | No preserved trigger-specific before/after count or sentinel-row assertion was found. |
| Deletion/cleanup | `FOUND_BOOTSTRAP_ONLY` | QA records `profilesAfterDelete=0` for created users; it does not identify trigger-created rows. |
| Trigger exists/enabled in QA | `MISSING / NEGATIVE` | The Auth gate report explicitly records the trigger as absent in QA. |

## Conclusion

The evidence is substantial for Auth + bootstrap + Profile behavior, but incomplete for the database trigger contract. It is not valid to relabel it as trigger-certified.

