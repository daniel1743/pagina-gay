# PLAN_PRINCIPAL_ONLY — RUN 1 del plan de chat

```bash
node scripts/v2-chat-opin-migration-runner.mjs --plan \
  --chat <...>/principal_only_runbook_r2/final/runner-input.chat.principal500.json \
  --opin <...>/principal_only_runbook_r2/final/runner-input.opin.empty.json \
  --out  <...>/principal_only_runbook_r2/run1
```

Salida: `run1/migration-plan.json` (637 372 B)
SHA-256 `8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2`
Reporte: `run1/migration-report.md`
SHA-256 `4242cf5dcadb6e948ce22bd257cce3f60eb3ba1fe48a885b565d24318345eded`

---

## 1 · Conteos del plan

| Métrica | Valor |
|---|---:|
| `source_rows` | 500 |
| `rows_to_insert` | **500** |
| `rows_to_update` | 0 |
| `linkage_updates` | 0 |
| `duplicates` | **0** |
| `quarantined` | **0** |
| `deferred` | 0 |
| `unmapped_authors` | 500 |
| `invalid_rows` | 0 |
| `remote_execution` | `false` |
| `production_changed` | `false` |

---

## 2 · Operaciones

```text
chat:insert   500
```

| Comprobación | Resultado |
|---|---|
| Operaciones totales | 500 |
| `duplicate = true` | 0 |
| `errors` no vacíos | 0 |
| `pii_findings` no vacíos | 0 |
| `author_id` no nulo | 0 |
| `identity_status = LEGACY_UNOWNED` | 500 |
| `room_id = principal` | 500 |
| `target_table = messages` | 500 |
| `legacy_marker = true` | 500 |
| `created_at` nulo | 0 |
| Orden de `created_at` no decreciente | **sí** |
| Rango temporal | `2026-10-15T13:14:42.548Z` → `2026-11-02T18:01:19.220Z` |

Claves de idempotencia: **500 únicas / 500** (`chat:messages:<legacy_message_id>`).
IDs legacy: **500 únicos / 500**.

---

## 3 · Respuestas

| Comprobación | Resultado |
|---|---:|
| Operaciones con `legacy_reply_to_id` | 33 |
| `reply_resolution = resolved` | **33** |
| Padre presente en el mismo corpus | **33/33** |
| Respuestas sin resolver | 0 |
| Auto-respuestas | 0 |

El plan deja `legacy_reply_to_id` y `reply_resolution = resolved`, pero **no**
escribe la FK `reply_to_id` (UUID): esa traducción legacy → UUID es
responsabilidad del ejecutor remoto, como en R1 (gap G6).

---

## 4 · Forma de una operación (campos, sin contenido)

```text
dataset, legacy_id, idempotency_key,
author_id (null), legacy_author_uid, legacy_author_key,
identity_status, profile_available,
legacy_avatar_variant, legacy_avatar_blurred,
historical_author_snapshot, created_at, historical_display_name,
legacy_marker, pii_findings, errors,
target_table, room_id, content, message_type, client_id,
legacy_reply_to_id, reply_resolution,
legacy_media_reference, legacy_media_type, media_status,
duplicate, operation
```

No se imprime ningún valor de `content` ni `historical_display_name` en este
paquete.

---

## 5 · Determinismo

Repetir RUN 1 con los mismos dos archivos de entrada y un `--out` distinto
produjo **el mismo SHA-256** (`8a8a3845…`). El plan es reproducible byte a byte.

---

## 6 · Límites conocidos (sin cambios respecto de R1)

- El plan no contiene la FK resuelta `reply_to_id`.
- `author_id` siempre `null`.
- El plan no es un ejecutor: no escribe en QA.
- `import_batch`, `imported_at`, `legacy_source`, `is_historical` y
  `historical_author` deben escribirlos el ejecutor a partir de estos campos.

Estos límites están cubiertos por el verificador y el plan de rollback, no se
"arreglan" modificando el runner ni el adaptador en este gate.
