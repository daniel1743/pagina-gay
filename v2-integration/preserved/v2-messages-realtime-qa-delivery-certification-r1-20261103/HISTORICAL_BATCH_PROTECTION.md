# HISTORICAL BATCH PROTECTION — Principal500

**Gate:** `V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1`
**Fuentes:** `SNAPSHOT_BEFORE.json` (16:18:57.674Z), `SNAPSHOT_AFTER.json` (16:28:46.850Z)

---

## 1. Invariantes del batch histórico

| Métrica | Antes | Después | Igual |
|---|---|---|---|
| Filas totales en `messages` | 500 | 500 | ✔ |
| Filas en sala `principal` | 500 | 500 | ✔ |
| Filas con `import_batch` | 500 | 500 | ✔ |
| `import_batch` | `principal500-qa-retry-r1-20261103-1210` | idéntico | ✔ |
| Replies (`reply_to_id` no nulo) | 33 | 33 | ✔ |
| Duplicados de `legacy_message_id` | 0 | 0 | ✔ |
| Filas marcadas como fixture realtime | 0 | 0 | ✔ |
| Conjunto de `id` (500) | — | — | **idéntico byte a byte** |

La comparación de los 500 identificadores antes/después devuelve
`identical: true`. No se modificó, marcó ni reescribió ninguna fila histórica.

## 2. Uso de campos legacy

Los dos mensajes sintéticos de la corrida certificada se insertaron con:

```text
legacy_source       = null
legacy_message_id   = null
import_batch        = null
```

No se reutilizó ningún valor del batch Principal500. Esos dos mensajes fueron
eliminados por id exacto; por tanto el batch vuelve a ser el único contenido de
`principal`.

## 3. Resto de tablas QA

| Tabla | Antes | Después | Igual |
|---|---|---|---|
| `profiles` | 36 | 36 | ✔ |
| `rooms` | 7 | 7 | ✔ |
| `profile_photo_versions` | 66 | 66 | ✔ |
| `notifications` | 23 | 23 | ✔ |
| `private_messages` | 11 | 11 | ✔ |
| `reports` | 2 | 2 | ✔ |
| `import_ledger` | 500 | 500 | ✔ |
| `opin_posts` | 0 | 0 | ✔ |
| `opin_comments` | 0 | 0 | ✔ |
| `onboarding_completions` | 30 | 30 | ✔ (ver nota) |
| `onboarding_policy_receipts` | 32 | 32 | ✔ |
| Salas (contenido completo) | 7 | 7 | **idéntico** |
| `current_policy_version` / `current_age_rule_version` | `2026-10-28` / `18_PLUS_V1` | idénticos | ✔ |

Nota: los snapshots registran `onboarding_completions` con HTTP 400 porque
consultaban `select=id` y la PK es `user_id`. El conteo 30 se obtuvo con
`select=user_id` en la captura del precheck y se verificó de nuevo tras el
cleanup.

## 4. Salas

`rooms` es idéntico antes/después. `principal` sigue siendo la única sala
`is_active=true`. Las seis salas legacy QA siguen inactivas; ninguna fue
activada, modificada ni usada.

## 5. Lectura

La lectura autenticada de `messages` con el JWT del listener sintético devolvió
HTTP 200 y 1 fila (el mensaje sintético), confirmando que la policy SELECT
sigue operativa y que el fallo es exclusivamente de entrega Realtime.

```text
PRINCIPAL500_ROWS_BEFORE   = 500
PRINCIPAL500_ROWS_AFTER    = 500
PRINCIPAL500_DUPLICATES    = 0
PRINCIPAL500_REPLIES       = 33
IMPORT_BATCH               = principal500-qa-retry-r1-20261103-1210
HISTORICAL_ROWS_MUTATED    = 0
```
