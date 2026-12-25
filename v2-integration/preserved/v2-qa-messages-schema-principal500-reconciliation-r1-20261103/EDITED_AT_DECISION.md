# EDITED_AT_DECISION

## Clasificación

```text
EDITED_AT_CLASSIFICATION = CANONICAL_REQUIRED
```

## Evidencia

### 1. Definición canónica en migración

`supabase/migrations/202608270002_chat_private_moderation.sql:18`

```sql
edited_at timestamptz,
```

### 2. Reconciliación explícita del schema legacy

`supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql:79`

```sql
add column if not exists edited_at timestamptz,
```

### 3. Uso real de la aplicación

`src/services/supabaseChatService.js`

- `:418` escribe `edited_at` en cada edición:

```js
.update({ content, edited_at: new Date().toISOString() })
```

- `:71` lo lee al normalizar el mensaje (`editedAt`).

Sin la columna, la edición de mensajes falla en QA con `PGRST204`, aunque el
import de Principal500 no dependa de ella.

### 4. Dependencias CIAN

- Executor: **NO** usa `edited_at`.
- Verifier R2: **NO** usa `edited_at`.

Es un gap de paridad del schema de la aplicación, no un bloqueo directo del
import. Se repara en el mismo cambio porque es parte del contrato canónico y el
coste es una columna nullable sin default (0 filas reescritas).

## Acción

Añadir `messages.edited_at timestamptz` nullable.

- Sin default.
- Sin índice.
- Sin backfill.
- Sin cambios de RLS.

## Nota

Este gate no modifica el código de la app. El código ya espera la columna; la
reparación alinea QA con ese contrato.
