# DRY_RUN_PRINCIPAL_ONLY — simulación sin escritura

```bash
node scripts/v2-chat-opin-migration-runner.mjs --dry-run \
  --chat <...>/principal_only_runbook_r2/final/runner-input.chat.principal500.json \
  --opin <...>/principal_only_runbook_r2/final/runner-input.opin.empty.json
```

Salida guardada (fuera de Git): `principal_only_runbook_r2/dry-run.json`
SHA-256 `35cc092388e859d5290e27fa34bfcbbc73c4db1c6a518df626e31522fd2a8245`.

---

## 1 · Resultado

| Métrica | Valor |
|---|---:|
| `source_rows` | 500 |
| `rows_to_insert` | 500 |
| `rows_to_update` | 0 |
| `linkage_updates` | 0 |
| `duplicates` | 0 |
| `quarantined` | 0 |
| `deferred` | 0 |
| `unmapped_authors` | 500 |
| `invalid_rows` | 0 |
| `pii.passed` | `true` (0 findings) |
| `chat.principal_only` | `true` |
| `chat.replies` / `unresolved_replies` | 33 / 0 |
| `chat.media_references` | 0 |
| `opin.posts` / `opin.comments` | 0 / 0 |

El bloque `chat` y el bloque `opin` son idénticos a los del `--validate`:

```text
chat:  500 source / 500 importable / 201 legacy-unowned / 33 replies / 0 unresolved
opin:  0 posts / 0 comments / 0 quarantine / 0 PII
```

---

## 2 · Qué garantiza

- El runner puede construir las 500 operaciones de chat sin errores de
  normalización.
- Las 33 respuestas tienen padre dentro del corpus (0 no resueltas).
- Ninguna fila usa `room_id` distinto de `principal`.
- Ningún autor se mapea a una cuenta (0 registrados, 500 legacy-unowned).
- El sanitizador PII pasa con 0 hallazgos.
- No se crea ningún duplicado.

## 3 · Qué NO hace

`--dry-run` no escribe plan ni recibo, no abre red, no lee Supabase, no ejecuta
SQL y no puede mutar QA ni Production. Es una simulación local del runner.

```text
REMOTE_EXECUTION = NO
QA_CHANGED       = NO
PRODUCTION_CHANGED = NO
```
