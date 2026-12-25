# PROOFS_RESULT — 19 PASS / 0 FAIL

## Resultado entregado por el Owner

```text
PROOFS_PASS_COUNT = 19
PROOFS_FAIL_COUNT = 0
```

Coincide con el contrato del artefacto: `PROOFS_FAIL_COUNT = 0` y
`PROOFS_PASS_COUNT >= 19` son condiciones necesarias de
`FINAL_VERDICT = ..._REPAIRED_CLEAN`. La etapa de limpieza solo se ejecuta si
PROOFS y VERIFIER_FINAL pasan.

## Catálogo contractual de las 19 pruebas

Procedente del artefacto certificado y de la certificación local
(`evidence/29_repair_onepaste_run_certified.log`). La salida entregada por el
Owner aporta los conteos; no incluye el detalle por prueba.

| # | Prueba | Esperado |
|---|---|---|
| 1 | P00_fixture_user_is_eligible | PASS |
| 2 | P00b_fixture_user_ineligible | PASS |
| 3 | P01a_message_import_twice_no_duplicates | PASS |
| 4 | P01b_opin_import_twice_no_duplicates | PASS |
| 5 | P01c_comment_import_twice_no_duplicates | PASS |
| 6 | P02_chronological_order_preserved | PASS |
| 7 | P03_historical_author_creates_no_auth_user | PASS |
| 8 | P04a_reply_points_to_original | PASS |
| 9 | P04b_historical_attribution_is_snapshot_only | PASS |
| 10 | P05a_client_cannot_update_historical_messages | PASS |
| 11 | P05b_client_cannot_update_historical_posts | PASS |
| 12 | P05c_client_cannot_forge_legacy_provenance | PASS |
| 13 | P06_anonymous_cannot_send_message | PASS |
| 14 | P07a_ineligible_cannot_send_message | PASS |
| 15 | P07b_ineligible_cannot_post_opin | PASS |
| 16 | P08a_eligible_can_send_message | PASS |
| 17 | P08b_eligible_can_post_opin | PASS |
| 18 | P08c_eligible_can_comment_opin | PASS |
| 19 | P09_historical_opin_renders_without_account | PASS |

## Conclusión

```text
PROOFS = 19 PASS / 0 FAIL
EVIDENCIA = Owner-delivered count + contrato del artefacto
```
