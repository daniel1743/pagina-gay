# Gate 8 — CLEANIE G0 freeze readiness precheck

## Dictamen

`DECLARED_VERDICT = G0_FREEZE_ENTRY_PACKAGE_READY`

`ACTUAL_VERDICT = CONTRADICTED`

## Integridad reproducida

Con el algoritmo declarado se recalculó:

```text
TOTAL_FILES = 873 (excluidas dependencias/artefactos según reglas)
PRODUCT = 359
EVIDENCE = 335
DELIVERY = 144
CONFIG = 24
TOOLING = 6
DOCS = 4
OTHER = 1
TREE_HASH = 2f05a3beae536cdf4d0fbdc14bdcaadfbb684da70e3d7a8d57560e513ff95cb0
```

El hash y las categorías coinciden. El inventario total `1130 = 873 + 246 .output + 1 .wrangler + 9 logs + 1 dev-server log` también es coherente.

Git confirma independientemente:

```text
TRACKED_FILES = 0
git status --porcelain -uall -- v2-integration/approved = 402 líneas
```

## Por qué READY está contradicho

El propio `STATUS.json` marca:

- writers CIAN/MORADO/SCOTTX/Anti Gravity: `UNKNOWN`;
- `ACTIVE_PRODUCT_WRITERS = UNKNOWN`;
- capabilities `remoteCertification=false`, `stable=false`, `scopeRevision=unbound`;
- tests y build no ejecutados;
- backup externo confirmado: `NO`;
- Principal y Photo todavía parciales.

Eso hace que el paquete sea un buen precheck de entrada, no una entrada lista para freeze.

## Correcciones del coordinador

- La supuesta contradicción entre “Principal operational CERTIFIED” y “Principal500/OPIN PARTIAL” es falsa: son gates distintos. Principal operativo QA puede estar certificado mientras la migración histórica/OPIN siga parcial.
- `approved/evidence/e2e-runner-r1/e2e-runner.mjs` existe. La existencia no prueba un E2E transversal completo; el estado correcto es `PARTIAL`, no “ausente”.
- El blocker “bun absent from PATH” no se reproduce en el shell de esta auditoría: `bun` está disponible (`1.3.3`). Es `FALSE_BLOCKER / SHELL_PATH_CONFIGURATION` para este entorno, aunque la dependencia de toolchain sigue siendo un riesgo si otro runner no hereda PATH.

## Recomendación

Owner: CLEANIE. Mantener el script de hash, pero cambiar el veredicto a pre-freeze evidence package; exigir cierre de writers, copia protegida, capabilities estable, suite ejecutada y decisión explícita sobre Principal parcial antes del freeze.
