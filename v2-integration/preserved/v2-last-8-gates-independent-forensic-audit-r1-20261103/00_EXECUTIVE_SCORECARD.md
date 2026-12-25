# Executive scorecard

| GATE | AGENT | DECLARED_VERDICT | CODEX_VERDICT | CONFIDENCE_SCORE | CRITICAL_FINDINGS | LAUNCH_BLOCKER | SAFE_TO_FREEZE |
|---|---|---|---|---:|---|---|---|
| 1 Public copy/legal | Anti Gravity | `PUBLIC_COPY_LEGAL_RECON_READY` | `PARTIAL_EVIDENCE` | 74 | 15 claims encontrados; siguen en source porque el diff es candidato; KB y copy privado siguen siendo superficies de riesgo | Sí, copy público no reconciliado | No |
| 2 Control cleanup | Anti Gravity | `MVP_NONFUNCTIONAL_CONTROLS_CLEANED` | `REGRESSION_FOUND` | 38 | `Agregar foto`, `Solicitar chat`/`Chat no disponible` y superficies privadas siguen visibles; no hay baseline Git | Sí, fricción y promesa V2.1 | No |
| 3 Entrypoint isolation | Anti Gravity | `CERTIFIED / FROZEN_100` | `REGRESSION_FOUND` | 34 | route tree y `/ahora` exponen `privateChat`/`requests`; direct/deep links existen | Sí, aislamiento MVP no demostrado | No |
| 4 Principal500 runbook | CIAN | `PRINCIPAL500_QA_IMPORT_RUNBOOK_READY` | `VERIFIED_WITH_MINOR_FINDINGS` | 85 | reproducción local fuerte; QA remoto pendiente; el bug de objeto OPIN vacío produce fila fantasma | Sí, QA foundation/executor pendientes | No |
| 5 Canonical adapter | CIAN | `PARTIAL / NAMED_CONTRACT_GAPS` | `PARTIAL_EVIDENCE` | 86 | adapter autoritativo f536… confirmado; 6 gaps nominales y writer concurrente | Sí, no ejecutar import | No |
| 6 Production migration prep | MORADO | `PARTIAL / CATALOG_CAPTURE_REQUIRED` | `PARTIAL_EVIDENCE` | 76 | SQL fail-closed y rollback cuidadoso; catálogo/RLS/grants no capturados; M02 depende de autoridad del caller | Sí, Production no preparada | No |
| 7 Production preflight | MORADO | `PARTIAL / NAMED_PRODUCTION_DEPENDENCIES` | `PARTIAL_EVIDENCE` | 67 | datos PostgREST coherentes, pero authenticated/RLS/grants/constraints son `UNVERIFIED_REMOTE_CLAIM` | Sí | No |
| 8 G0 freeze precheck | CLEANIE | `G0_FREEZE_ENTRY_PACKAGE_READY` | `CONTRADICTED` | 79 | hash reproducible, pero 0 tracked, 0 backup, writers unknown, tests no medidos, capabilities inestable; bun sí existe en este shell | Sí | No |

## Conteo de veredictos

```text
VERIFIED = 0
VERIFIED_WITH_MINOR_FINDINGS = 1
PARTIAL_EVIDENCE = 4
UNVERIFIED = 0
CONTRADICTED = 1
REGRESSION_FOUND = 2
INVALID_GATE = 0
```

`SAFE_TO_FREEZE = NO` para los ocho gates en el estado observado.

## Flags de integridad de esta auditoría

```text
SOURCE_CHANGED = NO
QA_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
PUSH = NO
COMMIT = NO
```
