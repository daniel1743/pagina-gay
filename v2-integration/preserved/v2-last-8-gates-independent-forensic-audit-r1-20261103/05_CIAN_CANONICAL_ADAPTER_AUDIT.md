# Gate 5 — CIAN canonical adapter

## Dictamen

`DECLARED_VERDICT = PARTIAL / NAMED_CONTRACT_GAPS`

`ACTUAL_VERDICT = PARTIAL_EVIDENCE`

## Autoridad determinada

El adapter autoritativo del paquete es `CANONICAL_TO_RUNNER_ADAPTER.mjs`, SHA-256:

```text
f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d
```

`CANONICAL_TO_RUNNER_ADAPTER_CANDIDATE_R1.mjs` tiene el mismo hash. La suite `ADAPTER_TESTS.mjs` confirmó `26/26 PASS`, sin red, SQL ni lectura de exports canónicos. Los artefactos `d39d3c8a...` y `b7bf00d5...` son snapshots/external original rechazados; no son la autoridad final.

## Evidencia reproducida

- Adapter imports sólo `node:fs`, `node:path`, `node:crypto`.
- Preserva legacy ids, timestamps, replies, media/tombstone y provenance.
- No emite `contact_value`, no fabrica usuarios/UUIDs y mantiene `author_id=null` cuando no hay mapa.
- Outputs deterministas e idempotencia: RUN1 insert, RUN2 update, cero nuevos inserts/duplicados.
- Corpus: Principal 500; OPIN 256 posts + 427 comments; total 1183.

## Gaps que siguen siendo reales

1. El enum del runner rechaza `pausado`; un post queda en cuarentena aunque la migración destino lo admite.
2. `status` ausente en 107 posts cae a `buscando` y `type` ausente en 244 cae a `crush`; son defaults, no datos fuente.
3. El plan runner no emite todos los campos (`expires_at`, state/flags, media metadata, tombstone/avatar); el ejecutor debe resolverlos por `legacy_*_id`.
4. Las 1183 filas no tienen author map autoritativo; el ejecutor debe preservar `historical_author`, `legacy_source` e `is_historical`.
5. `reply_to_id` (33) y padres de comments (427) necesitan resolución legacy->UUID en el ejecutor.
6. La carrera concurrente sobre nombres de adapter/tests fue detectada y snapshoteada; la contención fue controlada dentro del paquete, pero demuestra que no había freeze de writer.

## Veredicto

El adapter está técnicamente reproducible y la autoridad f536… está bien fijada. No es una certificación de migración completa: foundation QA, ejecutor remoto y decisiones de contrato siguen pendientes. `1182/1` es el resultado autoritativo del corpus completo del adapter, no un resultado de importación QA.

## Recomendación

Owner: CIAN para el adapter/runner; MORADO para schema/QA. No ejecutar hasta resolver G1-G3, QA foundation y binding de FKs; conservar la copia candidata como autoridad inmutable.
