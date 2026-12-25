# Gate 4 — CIAN Principal500 QA import runbook

## Dictamen

`DECLARED_VERDICT = PRINCIPAL500_QA_IMPORT_RUNBOOK_READY`

`ACTUAL_VERDICT = VERIFIED_WITH_MINOR_FINDINGS`

## Reproducción offline

Ejecutado con `scripts/v2-chat-opin-migration-runner.mjs --validate` y los inputs finales preservados:

| Campo | Resultado independiente |
|---|---:|
| Principal source rows | 500 |
| Principal importable | 500 |
| Principal quarantined | 0 |
| Principal duplicates | 0 |
| Principal replies | 33 |
| unresolved replies | 0 |
| Principal-only | true |
| OPIN posts/comments | 0/0 con input raíz `[]` |
| fabricated accounts/UUIDs | 0 por contrato y runner |
| remote execution | false |

Con el OPIN histórico completo, la misma reproducción devuelve `1183` filas, `1182` importables y `1` cuarentena; eso confirma que el runbook Principal-only separa correctamente Principal500 de OPIN.

## Fila fantasma OPIN

El runner `collectRows` devuelve `[value]` cuando recibe un objeto sin arrays reconocibles. Por eso `{"posts":[],"comments":[]}` se interpreta como una fila contenedora y produce una OPIN inválida/quarantined. El input final `[]` evita la condición y reproduce `OPIN=0`.

Esto es un bug de contrato de input, no una pérdida de datos. Debe quedar como guard explícito del runbook y como prueba de regresión del runner.

## Integridad y seguridad

- No hubo QA/Production writes, SQL, red, Firebase ni deploy.
- El guard de destino rechaza Production `uvggszuvxdrdbaaedqyr` y permite sólo QA `lbabocnkvdxjuddbaarn`.
- El plan exige `legacy_source`, `is_historical`, ledger e idempotencia.
- El rollback es plan, no ejecución; conserva OPIN sin tocarlo.

## Findings

1. `REMOTE_QA_FOUNDATION = LOCAL_REPAIRED_CLEAN / REMOTE_QA_REPAIR_PENDING`: el runbook no autoriza importación todavía.
2. No existe ejecutor remoto `scripts/v2-qa-import-executor.mjs`; el comando está especificado, no probado contra QA.
3. `author_map` no es requerido, pero todas las filas quedan legacy-unowned y el ejecutor debe conservar snapshot histórico sin inventar identidad.

## Recomendación

Owner: CIAN para el runbook y MORADO para la foundation. Mantener el scope Principal-only y no convertir el corpus OPIN en blocker del MVP; cerrar primero la reparación remota y una prueba controlada del ejecutor.
