# IS_HISTORICAL_DECISION

## Clasificación

```text
IS_HISTORICAL_CLASSIFICATION = R2_VERIFIER_CONTRACT_DRIFT
```

`messages.is_historical` **no** es parte del contrato canónico de `messages`.
No se añade artificialmente para satisfacer a un verifier desactualizado.

## Evidencia

### 1. No existe en ninguna migración de `messages`

Búsqueda en `supabase/migrations/*.sql`:

- `is_historical` aparece en el modelo de `opin_posts` / `opin_comments`.
- **Ninguna** migración añade `is_historical` a `public.messages`.

### 2. No la escribe el executor

`principal500-qa-import-executor.mjs:392-405` construye la fila con:

```js
historical_author: op.historical_author_snapshot,
legacy_source: contract.legacySource,
legacy_message_id: op.legacy_id,
```

No incluye `is_historical`. El marcador histórico de `messages` en la
foundation es `historical_author` + `legacy_source`, no un booleano.

### 3. No la usa la aplicación

`grep is_historical` sobre `src/`, `v2-integration/src/` y
`v2-integration/approved/src/`: **0 coincidencias**.

### 4. La foundation tampoco la define para `messages`

En `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql`, `is_historical` se añade
solo a `opin_posts` (línea 234) y `opin_comments` (línea 314/326). Los checks de
`messages` usan `legacy_source` / `historical_author` / `author_id`.

### 5. Única dependencia: verifier R2

`preserved/v2-principal500-qa-import-final-runbook-r2-20261103/QA_POST_IMPORT_VERIFIER.md:69`

```sql
count(*) filter (where is_historical is distinct from true) as not_historical
from public.messages
```

Ese SQL no puede ejecutarse contra el contrato canónico actual. Es una
expectativa obsoleta del runbook, no una columna faltante.

## Acción

1. **NO** añadir `messages.is_historical`.
2. Reportar `R2_VERIFIER_CONTRACT_DRIFT` a CIAN.
3. CIAN debe corregir su propio verifier en un gate separado. Este gate **no**
   modifica el runbook R2 (está explícitamente fuera de alcance).

## Sugerencia para CIAN (no ejecutada por MORADO)

Para filas históricas importadas, el contrato real de `messages` permite
verificar la condición con columnas existentes, por ejemplo:

```sql
count(*) filter (
  where historical_author is null or legacy_source is null
) as not_historical
```

La expresión exacta debe validarla CIAN contra su propia definición de "fila
histórica"; MORADO no modifica su verifier.

## Por qué no añadirla

- Crearía una columna sin significado canónico ni escritor.
- Daría un PASS falso al verifier R2 sin demostrar el contrato real.
- Contradiría el principio del gate: no agregar columnas solo porque un
  consumidor las espera.
