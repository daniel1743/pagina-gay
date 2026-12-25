# IDEMPOTENCY_SECOND_RUN — segunda pasada sin duplicados

```text
IDEMPOTENCY_RUN2_READY = YES
NEW_INSERTS_RUN2       = 0
DUPLICATES_RUN2        = 0
UPDATES_RUN2           = 500
```

---

## 1 · Comando ejecutado (offline)

```bash
node scripts/v2-chat-opin-migration-runner.mjs --plan \
  --chat <...>/principal_only_runbook_r2/final/runner-input.chat.principal500.json \
  --opin <...>/principal_only_runbook_r2/final/runner-input.opin.empty.json \
  --existing-state <...>/principal_only_runbook_r2/run1/migration-plan.json \
  --out <...>/principal_only_runbook_r2/run2
```

Salida: `run2/migration-plan.json` (637 374 B)
SHA-256 `b08feb8282819780eff0ab43c98477b0a2c490a340606b92e4a099e215d621c3`

Reporte: `run2/migration-report.md`
SHA-256 `c40d850e9b36c1e0b8d40199c224057a1c6db5ee7427c47aa8edc4fe4a2a9ea5`

---

## 2 · Resultado

| Métrica | RUN 1 | RUN 2 |
|---|---:|---:|
| `source_rows` | 500 | 500 |
| `rows_to_insert` | **500** | **0** |
| `rows_to_update` | 0 | **500** |
| `linkage_updates` | 0 | 0 |
| `duplicates` | **0** | **0** |
| `quarantined` | **0** | **0** |
| `invalid_rows` | 0 | 0 |
| `unmapped_authors` | 500 | 500 |
| Operaciones `chat:insert` | 500 | 0 |
| Operaciones `chat:update` | 0 | **500** |

```text
NEW_INSERTS_RUN2 = 0
DUPLICATES_RUN2  = 0
```

Claves de idempotencia en RUN 2: **500 únicas / 500**; ninguna clave nueva.

---

## 3 · Determinismo

Repetir RUN 2 con los mismos insumos y el mismo `existing-state` produjo el
**mismo SHA-256** (`b08feb82…`). El resultado no depende de la hora ni del
directorio de salida.

---

## 4 · Clave de idempotencia

```text
chat:messages:<legacy_message_id>
```

- 500 mensajes → 500 claves únicas.
- Ninguna clave se repite dentro del corpus.
- Ningún `legacy_message_id` está vacío.

---

## 5 · Comportamiento exigido al ejecutor remoto en la segunda pasada

Aunque el runner local ya demuestra el plan, el ejecutor futuro debe cumplir:

1. Buscar cada `legacy_message_id` en `messages` antes de insertar.
2. Si existe en el mismo `import_batch` o en un batch anterior:
   - **no insertar**;
   - actualizar sólo si el payload cambió;
   - no duplicar `import_ledger`.
3. Reportar `NEW_INSERTS_RUN2 = 0` y `DUPLICATES_RUN2 = 0`.
4. Mantener `PRINCIPAL_IMPORTED_ROWS = 500` y `ledger_rows = 500`.

Verificación remota de la segunda pasada:

```sql
-- después de RUN 2 del ejecutor
select
  count(*)                                  as rows,
  count(distinct legacy_message_id)         as distinct_ids,
  count(*) - count(distinct legacy_message_id) as duplicates
from public.messages
where import_batch = :'batch';
-- esperado: 500 / 500 / 0

select count(*) as ledger_rows
from public.import_ledger
where import_batch = :'batch';
-- esperado: 500 (no 1000)
```

---

## 6 · Alcance

- Esta evidencia es local: no se ejecutó ningún import real.
- El `--execute` del runner no escribe en QA; sólo genera un recibo local.
- La idempotencia remota queda contractualmente especificada y verificable,
  pero no probada contra QA porque la fundación no está certificada.
