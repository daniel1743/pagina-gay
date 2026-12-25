# AUTHORITATIVE_INPUTS — entradas autoritativas del runbook

Todos los hashes fueron recalculados en este gate. Ninguna ruta de este
documento se modificó.

---

## 1 · Adaptador (único permitido)

| Campo | Valor |
|---|---|
| Versión | `CANONICAL_TO_RUNNER_ADAPTER_R1` |
| Ruta | `v2-integration/preserved/v2-principal500-opin-canonical-adapter-certification-r1-20261102/CANONICAL_TO_RUNNER_ADAPTER.mjs` |
| Copia inmutable | `CANONICAL_TO_RUNNER_ADAPTER_CANDIDATE_R1.mjs` (mismo SHA) |
| Bytes | 13 484 |
| SHA-256 | `f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d` |
| Tests | `ADAPTER_TESTS.mjs`, 26/26 PASS, SHA `204859f6…` |
| Red / SQL / mutación | **NO** |

Prohibidos en este runbook (no borrar, no usar):

| Artefacto | SHA | Uso |
|---|---|---|
| `chactivo_legacy_exports_R1/canonical_to_runner_adapter.mjs` | `b7bf00d5441e6be78e9164c05c3024795c10e7f0514cc0b8d33facd4b45dd828` | **NO USAR** |
| `EXTERNAL_ADAPTER_SNAPSHOT.mjs` | `d39d3c8a473c3534553491bfc7841eb9edb71b4658e431f65547f3aa1d3500b2` | **NO USAR** |
| `EXTERNAL_ADAPTER_TESTS_SNAPSHOT*.mjs` | `3e141a0b…` / `eaa340ba…` | **NO USAR** |

---

## 2 · Exports canónicos congelados (sin re-extracción)

| Dataset | Ruta (fuera de Git) | Bytes | SHA-256 | Filas |
|---|---|---:|---|---:|
| Principal500 | `chactivo_legacy_exports_R1/principal500_export.json` | 321 721 | `4e00e755b61e81ddef07037e719553f7586cff4edc9674e3d0478c6c52771853` | 500 |
| OPIN histórico sanitizado | `chactivo_legacy_exports_R1/opin_historical_export_sanitized.json` | 462 535 | `2c3de2a80fcf74582852b1e5a8620c224440d72d9d51466131c72cf50270019a` | 256 posts / 427 comments |

El export OPIN se usa **sólo** como entrada mecánica del adaptador (el CLI
verifica su SHA); su salida **no se importa** en este gate.

---

## 3 · Salidas transformadas usadas por el runbook

Directorio de trabajo (fuera de Git):
`chactivo_legacy_exports_R1/principal_only_runbook_r2/`

| Archivo | Bytes | SHA-256 | Uso |
|---|---:|---|---|
| `final/runner-input.chat.principal500.json` | 302 256 | `1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368` | **entrada chat autoritativa** |
| `final/runner-input.opin.empty.json` | 3 | `37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570` | **entrada OPIN vacía** (`[]\n`) |
| `final/runner-input.opin.sanitized.json` | 375 839 | `0ceb234bbc80ad28b0ca338c2fb676f834740ac51f053b2e2b709ee898ccbfc0` | **NO USAR** (importaría OPIN) |
| `final/adapter-transform-report.json` | 1 801 | `69958bcd1f4e3e9eb8183bd5a9c81313b3cdae30d6c1724980328b29072d625e` | reporte de transformación |

El chat transformado es **byte-idéntico** al output certificado de R1
(`adapter_certification_r1/final/runner-input.chat.principal500.json`).

Contenido exacto del OPIN vacío: los 3 bytes `5B 5D 0A` (`[]` + salto de
línea). Cualquier otro contenido cambia el SHA y debe rechazarse.

---

## 4 · Runner

| Campo | Valor |
|---|---|
| Versión | `V2_CHAT_OPIN_LEGACY_CONTENT_MIGRATION_RUNNER_R2` |
| Ruta | `scripts/v2-chat-opin-migration-runner.mjs` |
| Bytes | 30 280 |
| SHA-256 | `c9fc8a3ec102fb0461a2f122c12e695ed7eac18ad5c350f158e856a212729ac2` |
| Modificado | **NO** |
| Red / SDK / SQL | **NO** |

---

## 5 · Planes generados (offline)

| Run | Archivo | Bytes | SHA-256 | Insert | Update | Quarantine | Duplicates |
|---|---|---:|---|---:|---:|---:|---:|
| RUN 1 | `run1/migration-plan.json` | 637 372 | `8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2` | **500** | 0 | **0** | **0** |
| RUN 2 | `run2/migration-plan.json` | 637 374 | `b08feb8282819780eff0ab43c98477b0a2c490a340606b92e4a099e215d621c3` | **0** | 500 | **0** | **0** |

Reportes:

| Run | SHA-256 |
|---|---|
| `run1/migration-report.md` | `4242cf5dcadb6e948ce22bd257cce3f60eb3ba1fe48a885b565d24318345eded` |
| `run2/migration-report.md` | `c40d850e9b36c1e0b8d40199c224057a1c6db5ee7427c47aa8edc4fe4a2a9ea5` |

Determinismo comprobado: repetir RUN 1 y RUN 2 en directorios distintos produce
los **mismos SHA-256**.

Validación / dry-run:

| Archivo | SHA-256 |
|---|---|
| `validate.json` | `abeddb4cf96bc3a7f1443a66ee2bbbe919a936b67e075664635a590790625bf4` |
| `dry-run.json` | `35cc092388e859d5290e27fa34bfcbbc73c4db1c6a518df626e31522fd2a8245` |

---

## 6 · Regla de verificación previa a cualquier ejecución

Antes de importar, el operador debe:

1. `sha256sum` del adaptador == `f536bf9c…`.
2. `sha256sum` del chat transformado == `1ef47991…`.
3. `sha256sum` del OPIN vacío == `37517e5f…` y contenido exacto `[]\n`.
4. `sha256sum` del runner == `c9fc8a3e…`.
5. Repetir `--validate` y confirmar `500 / 500 / 0 / 0`, 33 respuestas,
   0 PII, `room principal`.
6. Abortar si cualquiera de los hashes no coincide.
