# IDEMPOTENCY_EVIDENCE — RUN 1 / RUN 2 completamente offline

Todo se ejecutó en local, con los exports congelados y el runner R2. No hubo
red, ni QA, ni Production. Los planes quedaron **fuera de Git**, en
`chactivo_legacy_exports_R1/adapter_certification_r1/`.

---

## 1 · Comandos ejecutados

```bash
# transformación (sin red)
node CANONICAL_TO_RUNNER_ADAPTER.mjs \
  --chat  <...>/principal500_export.json \
  --opin  <...>/opin_historical_export_sanitized.json \
  --out-dir <...>/adapter_certification_r1/final

# RUN 1
node scripts/v2-chat-opin-migration-runner.mjs --plan \
  --chat  <...>/final/runner-input.chat.principal500.json \
  --opin  <...>/final/runner-input.opin.sanitized.json \
  --out   <...>/adapter_certification_r1/run1

# RUN 2 contra el existing-state del RUN 1
node scripts/v2-chat-opin-migration-runner.mjs --plan \
  --chat  <...>/final/runner-input.chat.principal500.json \
  --opin  <...>/final/runner-input.opin.sanitized.json \
  --existing-state <...>/adapter_certification_r1/run1/migration-plan.json \
  --out   <...>/adapter_certification_r1/run2
```

Entradas transformadas (idénticas para RUN 1 y RUN 2):

```text
runner-input.chat.principal500.json   302256 B  sha256 1ef47991b786e91f…
runner-input.opin.sanitized.json      375839 B  sha256 0ceb234bbc80ad28…
```

---

## 2 · RUN 1 — desde cero

| Métrica | Valor |
|---|---:|
| Filas fuente | 1183 |
| INSERT | **1182** |
| UPDATE | 0 |
| UPDATE_LINKAGE | 0 |
| QUARANTINE | **1** |
| DUPLICATE | **0** |
| DEFERRED | 0 |
| Filas inválidas | 1 |
| PII findings | 0 |

Desglose por dataset/operación:

```text
chat:insert          500
opin_post:insert     255
opin_post:quarantine   1
opin_comment:insert  427
```

Claves de idempotencia: **1183 únicas / 1183**. Cero colisiones.

Plan: `run1/migration-plan.json` (1 441 929 B)
SHA-256 `c29018b515e94fd7decd10d5ac98c725aa39275ff6f17537377fd6a8af069a4e`
Report: `run1/migration-report.md` SHA-256 `46d63f443844b194132d33079a5e565b24d160975fe8872c879d7b52151429f2`

---

## 3 · RUN 2 — contra el estado existente del RUN 1

`--existing-state run1/migration-plan.json` (1183 operaciones previas).

| Métrica | Valor |
|---|---:|
| Filas fuente | 1183 |
| **NEW_INSERT** | **0** |
| UPDATE | 1182 |
| UPDATE_LINKAGE | 0 |
| **DUPLICATES_CREATED** | **0** |
| QUARANTINE | 1 (estable) |
| DEFERRED | 0 |

Desglose:

```text
chat:update          500
opin_post:update     255
opin_post:quarantine   1
opin_comment:update  427
```

Claves de idempotencia: **1183 únicas / 1183**. Cero colisiones.

Plan: `run2/migration-plan.json` (1 441 932 B)
SHA-256 `b06ea1c679b9368d87b370d5d3dd02e895af28a7b3de674c4b98d5d5f1744041`

Repetición del RUN 2 con los mismos insumos → mismo SHA-256 (determinismo del
runner sobre `existing-state`).

---

## 4 · Prueba de no duplicación por dataset

| Dataset | IDs legacy únicos | Claves únicas | Duplicados RUN 1 | Duplicados RUN 2 |
|---|---:|---:|---:|---:|
| `chat` (`chat:messages:<id>`) | 500/500 | 500 | 0 | 0 |
| `opin_post` (`opin:posts:<id>`) | 256/256 | 256 | 0 | 0 |
| `opin_comment` (`opin:comments:<id>`) | 427/427 | 427 | 0 | 0 |

Comprobaciones adicionales:

- Ningún `legacy_comment_id` coincide con su `legacy_parent_post_id` (**0**).
- Los 427 comentarios siguen siendo 427 IDs propios (no colapsan al ID del
  post, que era el fallo de precedencia del runner).
- Los 500 mensajes conservan `room_id = principal` y `legacy_message_id`
  original.
- Las 33 respuestas usables resuelven dentro del corpus; 0 no resueltas.

---

## 5 · Evidencia sintética (independiente del corpus real)

`ADAPTER_TESTS.mjs`, prueba **F02**:

```text
fixture: 3 mensajes + 4 posts + 2 comentarios = 9 filas
RUN 1 -> insert 7 / quarantine 2 / duplicates 0
RUN 2 -> insert 0 / update 7 / duplicates 0 / quarantine 2
```

Prueba **E01**: dos ejecuciones del adaptador producen archivos
byte-idénticos (chat y OPIN).

---

## 6 · Fila en cuarentena (estable entre RUN 1 y RUN 2)

```text
DATASET                  = opin_post
LEGACY_ID (sha256[:16])  = f66b8720e796b243
IDEMPOTENCY_KEY (hash)   = 9cba87dc353abafa
REASON                   = UNSUPPORTED_STATUS ("pausado")
RUNNER_ERROR             = INVALID_STATUS
APARECE EN RUN 1 y RUN 2 = SÍ (misma clave, no se duplica)
CONTENIDO IMPRESO        = NO
```

---

## 7 · Lectura del resultado

- La importación es **idempotente**: una segunda pasada no crea ninguna fila
  nueva ni duplicados; sólo actualiza las 1182 filas importables.
- La cuarentena es **estable**: la misma fila, por la misma clave, con el mismo
  motivo.
- El adaptador es **determinista**: mismos insumos → mismos bytes.
- No se ejecutó `--execute` contra QA ni Production; no existe mutación remota.

```text
RUN1_INSERT              = 1182
RUN1_UPDATE              = 0
RUN1_QUARANTINE          = 1
RUN1_DUPLICATES          = 0
RUN2_NEW_INSERT          = 0
RUN2_UPDATE              = 1182
RUN2_DUPLICATES_CREATED  = 0
```
