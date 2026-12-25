# VERIFIER_RESULT — 38 PASS / 0 FAIL

## Resultado entregado por el Owner

```text
VERIFIER_PASS_COUNT = 38
VERIFIER_FAIL_COUNT = 0
```

Coincide con el contrato del artefacto: `VERIFIER_FAIL_COUNT = 0` y
`VERIFIER_PASS_COUNT >= 38` son condiciones necesarias de
`FINAL_VERDICT = ..._REPAIRED_CLEAN`.

## Catálogo contractual de las 38 comprobaciones

Procedente del artefacto certificado y de la certificación local
(`evidence/29_repair_onepaste_run_certified.log`). La salida entregada por el
Owner aporta los conteos; no incluye el detalle por comprobación.

| # | Comprobación |
|---|---|
| 1 | messages_provenance_columns |
| 2 | messages_author_id_nullable |
| 3 | messages_author_or_snapshot_ck_validated |
| 4 | messages_legacy_pair_ck_validated |
| 5 | messages_reply_fk |
| 6 | messages_legacy_identity_unique |
| 7 | messages_reply_same_room_trigger |
| 8 | messages_insert_policy_blocks_legacy_and_requires_eligibility |
| 9 | opin_posts_provenance_columns |
| 10 | opin_posts_author_id_nullable |
| 11 | opin_posts_legacy_identity_unique |
| 12 | opin_posts_update_policy_excludes_legacy |
| 13 | opin_comments_exists |
| 14 | opin_comments_client_contract |
| 15 | opin_comments_status_accepts_active_and_visible |
| 16 | import_ledger_exists_with_unique_identity |
| 17 | import_ledger_rls_enabled |
| 18 | import_ledger_no_client_access |
| 19 | no_using_true_policies |
| 20 | anon_has_no_table_privileges |
| 21 | authenticated_has_minimum_privileges |
| 22 | messages_client_immutable |
| 23 | no_unexpected_policies |
| 24 | no_policies_for_anon_or_public |
| 25 | principal_is_the_only_active_room |
| 26 | other_rooms_preserved |
| 27 | messages_no_duplicate_provenance |
| 28 | opin_no_duplicate_provenance |
| 29 | comments_no_duplicate_provenance |
| 30 | fixtures_messages_20 |
| 31 | fixtures_opin_10 |
| 32 | fixtures_comments_2 |
| 33 | fixtures_ledger_32 |
| 34 | fixtures_historical_messages_8 |
| 35 | fixtures_historical_opin_5 |
| 36 | fixtures_auth_users_2 |
| 37 | no_fake_profile_for_historical_author |
| 38 | fixtures_no_phone_like_content |

## Conclusión

```text
VERIFIER_FINAL = 38 PASS / 0 FAIL
EVIDENCIA = Owner-delivered count + contrato del artefacto
```
