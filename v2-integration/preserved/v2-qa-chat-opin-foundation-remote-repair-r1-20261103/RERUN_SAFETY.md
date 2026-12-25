# RERUN_SAFETY

## Decisión

**No se ejecutó una segunda vez en remoto.** La instrucción del gate prohíbe
provocar una segunda mutación solo para probar idempotencia.

## Semántica del artefacto (análisis del contrato)

La etapa 0 (`GUARDA DE DESTINO Y PRECONDICIÓN DE ESTADO`) se ejecuta **antes**
de cualquier escritura:

- Verifica que exista `public.onboarding_completions`.
- Aborta si existe `public.auth_identity_links` (marca de Production).
- Verifica que exista `public.onboarding_policy_receipts`.
- Verifica las columnas de foundation en `messages` (4) y `opin_posts` (4).
- Cuenta el estado residual y exige **exactamente** `20 / 10 / 2 / 32 / 0`.

Si el estado no coincide:

```text
REPAIR_ABORT: estado inesperado (messages=%, posts=%, comments=%, ledger=%, receipts=%).
Se esperaba 20/10/2/32/0.
```

Tras una reparación exitosa, el estado queda en `0 / 0 / 0 / 0 / 0`. Por tanto,
un segundo pegado del mismo artefacto **aborta en la guarda antes de escribir
ninguna fila**.

## Evidencia local disponible

| Evidencia | Contenido |
|---|---|
| `evidence/30_repair_onepaste_second_run_abort.log` | Segunda ejecución sobre QA limpia → `REPAIR_ABORT: estado inesperado (messages=0, posts=0, comments=0, ledger=0, receipts=0)`, exit 3, 0 mutaciones |
| `evidence/23_onepaste_repair_clean_rerun.log` | Re-ejecución completa del one-paste anterior sobre estado limpio → `CERTIFIED_CLEAN`, sin duplicados |
| `evidence/31_repair_post_run_state.log` | Estado independiente posterior: fixtures 0, foundation intacta |

## Clasificación

```text
SECOND_RUN = SAFE_ABORT_OR_NOOP
CLASIFICACIÓN = SAFE_ABORT (fail-closed en la etapa 0)
NEW_UNEXPECTED_MUTATIONS = 0
BASE = diseño del artefacto + certificación local (evidence/30)
RERUN_REMOTO_EJECUTADO = NO
```

## Riesgo residual

Ninguno identificado. La única ruta que muta datos está después de la guarda;
si la guarda no se satisface, el bloque `DO` lanza excepción y no se ejecuta
ninguna etapa posterior.
