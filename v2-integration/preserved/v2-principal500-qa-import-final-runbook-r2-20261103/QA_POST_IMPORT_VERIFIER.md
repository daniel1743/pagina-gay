# QA_POST_IMPORT_VERIFIER — verificación read-only posterior al import

```text
POST_IMPORT_VERIFIER_READY = YES
SQL_EXECUTED               = NO
TIPO                       = SELECT / lectura únicamente
DESTINO                    = lbabocnkvdxjuddbaarn (QA)
PROHIBIDO                  = uvggszuvxdrdbaaedqyr (PRODUCTION)
```

Todo el SQL de este documento es **read-only**. No se ejecutó. Se ejecutará
sólo después de un import autorizado y desde QA, nunca desde Production.

Parámetro único: `batch` = `$BATCH_ID` del import.

```sql
\set batch 'principal500-qa-r2-YYYYMMDD-HHmm'
```

---

## 0 · Snapshot PRE (obligatorio, antes del import)

```sql
-- PRE-1: conteos por sala
select room_id, count(*) as rows
from public.messages
group by room_id
order by room_id;

-- PRE-2: tablas OPIN y ledger (deben estar en 0 reales)
select
  (select count(*) from public.opin_posts)    as opin_posts,
  (select count(*) from public.opin_comments) as opin_comments,
  (select count(*) from public.import_ledger) as ledger;

-- PRE-3: perfiles
select count(*) as profiles from public.profiles;

-- PRE-4: huella por sala (sin contenido) para detectar cambios que no alteran conteos
select
  room_id,
  count(*) as rows,
  md5(string_agg(
    id::text || '|' || created_at::text || '|' ||
    coalesce(author_id::text, '') || '|' ||
    coalesce(reply_to_id::text, ''),
    ',' order by id
  )) as room_fingerprint
from public.messages
group by room_id
order by room_id;
```

Guardar el resultado como `PRE_SNAPSHOT`. Todas las comparaciones siguientes
son contra ese snapshot.

---

## 1 · Filas, IDs legacy y duplicados

```sql
-- V1: PRINCIPAL_IMPORTED_ROWS / LEGACY_IDS_UNIQUE / DUPLICATES
select
  count(*)                                                           as imported_rows,
  count(distinct legacy_message_id)                                  as distinct_legacy_ids,
  count(*) filter (where legacy_message_id is null)                  as null_legacy_ids,
  count(*) filter (where legacy_source is null)                      as null_legacy_source,
  count(*) filter (where is_historical is distinct from true)        as not_historical,
  count(*) filter (where import_batch is null)                       as null_batch,
  count(*) filter (where imported_at is null)                        as null_imported_at,
  count(*) filter (where historical_author is null)                  as null_historical_author
from public.messages
where import_batch = :'batch';
```

| Campo exigido | Esperado |
|---|---|
| `PRINCIPAL_IMPORTED_ROWS` | **500** |
| `LEGACY_IDS_UNIQUE` | **YES** (`distinct_legacy_ids = 500`, `null_legacy_ids = 0`) |
| `DUPLICATES` | **0** (`count - distinct = 0`) |
| `null_legacy_source` / `not_historical` / `null_batch` / `null_imported_at` | **0 / 0 / 0 / 0** |

---

## 2 · Sala

```sql
-- V2: ROOM
select room_id, count(*) as rows
from public.messages
where import_batch = :'batch'
group by room_id;
```

| Campo exigido | Esperado |
|---|---|
| `ROOM` | una sola fila: `principal` = **500** |

---

## 3 · Autoría (cuentas falsas y UUIDs fabricados)

```sql
-- V3: FAKE_ACCOUNTS_CREATED / FABRICATED_UUIDS
select
  count(*) filter (where author_id is not null)                                  as non_null_author_ids,
  count(*) filter (where historical_author is null)                              as null_historical_author,
  count(*) filter (where (historical_author->>'identity_status')
                        is distinct from 'LEGACY_UNOWNED')                       as non_legacy_unowned,
  count(*) filter (where (historical_author->>'profile_available')::boolean)     as profile_available_true
from public.messages
where import_batch = :'batch';

-- V3b: perfiles sin cambios
select count(*) as profiles from public.profiles;
```

| Campo exigido | Esperado |
|---|---|
| `FAKE_ACCOUNTS_CREATED` | **0** (`non_null_author_ids = 0`; `profiles` delta vs PRE = 0) |
| `FABRICATED_UUIDS` | **0** (`non_null_author_ids = 0`) |
| `null_historical_author` / `non_legacy_unowned` / `profile_available_true` | **0 / 0 / 0** |

El ejecutor no realiza ninguna escritura en Auth. No hay cuentas creadas.

---

## 4 · Respuestas

```sql
-- V4: REPLIES_RESOLVED
select
  count(*) filter (where m.reply_to_id is not null)                              as with_reply_target,
  count(*) filter (where m.reply_to_id = m.id)                                   as self_replies,
  count(*) filter (
    where m.reply_to_id is not null
      and not exists (
        select 1 from public.messages p
        where p.id = m.reply_to_id
          and p.import_batch = m.import_batch
      )
  )                                                                              as target_outside_batch
from public.messages m
where m.import_batch = :'batch';
```

| Campo exigido | Esperado |
|---|---|
| `REPLIES_RESOLVED` | **33** (`with_reply_target = 33`) |
| `self_replies` | **0** |
| `target_outside_batch` | **0** |

Los 33 `reply_to_id` apuntan a mensajes reales del mismo batch (UUIDs reales,
no fabricados). El plan sólo traía `legacy_reply_to_id`/`reply_resolution`; el
ejecutor debe haber resuelto la FK.

---

## 5 · Timestamps y orden

```sql
-- V5: TIMESTAMPS_PRESERVED
select
  min(created_at)                                    as min_created_at,
  max(created_at)                                    as max_created_at,
  count(*) filter (where created_at is null)         as null_created_at
from public.messages
where import_batch = :'batch';
```

| Campo exigido | Esperado |
|---|---|
| `min_created_at` | `2026-10-15T13:14:42.548Z` |
| `max_created_at` | `2026-11-02T18:01:19.220Z` |
| `null_created_at` | **0** |
| `TIMESTAMPS_PRESERVED` | **YES** (además del comparador exacto por ID, §6) |

```sql
-- V6: ORDER_PRESERVED (export read-only para comparación offline)
select legacy_message_id
from public.messages
where import_batch = :'batch'
order by created_at asc;
```

El plan RUN 1 tiene 500 `created_at` **estrictamente crecientes**, sin empates.
El orden anterior debe coincidir exactamente, posición por posición, con la
secuencia de `legacy_id` de las 500 operaciones del plan RUN 1.

| Campo exigido | Esperado |
|---|---|
| `ORDER_PRESERVED` | **YES** (500/500 ids en el mismo orden) |

---

## 6 · Comparador exacto por ID (offline, sin escritura)

Con la salida de V6 y el plan RUN 1:

```js
// node verifier-order.mjs <ids.txt> <run1/migration-plan.json>
const fs = require('node:fs');
const ids = fs.readFileSync(process.argv[2], 'utf8').trim().split(/\r?\n/);
const plan = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const expected = plan.operations.map((o) => o.legacy_id);
const ok = ids.length === 500 && ids.every((id, i) => id === expected[i]);
console.log(JSON.stringify({ ORDER_PRESERVED: ok, compared: ids.length }));
process.exit(ok ? 0 : 1);
```

Para `TIMESTAMPS_PRESERVED` exacto, exportar también `created_at` por
`legacy_message_id` y comparar contra el mismo par en el plan (sin imprimir
contenido).

---

## 7 · Otras salas, OPIN y ledger

```sql
-- V7: OTHER_ROOMS_CHANGED (comparar contra PRE-1)
select room_id, count(*) as rows
from public.messages
group by room_id
order by room_id;
```

`principal` debe tener `PRE_principal + 500`; toda otra sala debe tener
exactamente el mismo conteo que en `PRE_SNAPSHOT`.

```sql
-- V7b: huella de las filas PREEXISTENTES (excluye el batch importado)
select
  room_id,
  count(*) as rows,
  md5(string_agg(
    id::text || '|' || created_at::text || '|' ||
    coalesce(author_id::text, '') || '|' ||
    coalesce(reply_to_id::text, ''),
    ',' order by id
  )) as room_fingerprint
from public.messages
where import_batch is distinct from :'batch'
group by room_id
order by room_id;
```

Cada `room_fingerprint` debe ser **idéntico** al `PRE-4` correspondiente para
todas las salas. Un cambio de contenido no se detecta con la huella (no incluye
`content`), pero el ejecutor tiene prohibido escribir fuera del batch; la huella
detecta altas, bajas y cambios de identidad/timestamp/FK.

```sql
-- V8: OPIN_IMPORTED
select
  (select count(*) from public.opin_posts    where import_batch = :'batch') as opin_posts_batch,
  (select count(*) from public.opin_comments where import_batch = :'batch') as opin_comments_batch,
  (select count(*) from public.opin_posts)                                 as opin_posts_total,
  (select count(*) from public.opin_comments)                              as opin_comments_total;
```

| Campo exigido | Esperado |
|---|---|
| `OPIN_IMPORTED` | **NO** (`opin_posts_batch = 0`, `opin_comments_batch = 0`) |
| `opin_posts_total` / `opin_comments_total` | iguales a `PRE_SNAPSHOT` |
| `OTHER_ROOMS_CHANGED` | **NO** |

```sql
-- V9: ledger del batch
select
  count(*)                                                   as ledger_rows,
  count(distinct legacy_id)                                  as distinct_legacy_ids,
  count(*) filter (where payload_hash ~ '^[0-9a-f]{64}$')    as valid_payload_hashes,
  count(*) filter (where status is null)                     as null_status
from public.import_ledger
where import_batch = :'batch';
```

Esperado: `ledger_rows = 500`, `distinct_legacy_ids = 500`,
`valid_payload_hashes = 500`, `null_status = 0`.

---

## 8 · Veredicto automático

```text
PRINCIPAL_IMPORTED_ROWS = 500
LEGACY_IDS_UNIQUE       = YES
DUPLICATES              = 0
ORDER_PRESERVED         = YES
TIMESTAMPS_PRESERVED    = YES
REPLIES_RESOLVED        = 33
ROOM                    = principal
FAKE_ACCOUNTS_CREATED   = 0
FABRICATED_UUIDS        = 0
OTHER_ROOMS_CHANGED     = NO
OPIN_IMPORTED           = NO
LEDGER_ROWS             = 500
```

Cualquier desviación → **ROLLBACK** (`ROLLBACK_CLEANUP_PLAN.md`) y STOP.
