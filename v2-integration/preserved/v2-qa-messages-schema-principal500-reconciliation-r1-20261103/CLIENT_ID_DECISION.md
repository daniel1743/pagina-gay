# CLIENT_ID_DECISION

## Clasificación

```text
CLIENT_ID_CLASSIFICATION = CANONICAL_REQUIRED
```

No es un campo legacy sin uso. Es parte del contrato canónico de `messages` y
está en la ruta de escritura real de la aplicación.

## Evidencia

### 1. Definición canónica en migración

`supabase/migrations/202608270002_chat_private_moderation.sql:12`

```sql
client_id text check (client_id is null or char_length(client_id) between 8 and 160),
```

Índice único canónico en la misma migración (`:30-32`):

```sql
create unique index if not exists messages_room_client_id_idx
  on public.messages (room_id, author_id, client_id)
  where client_id is not null;
```

### 2. Reconciliación explícita del schema legacy

`supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql:76-77`

```sql
alter table public.messages
  add column if not exists client_id text,
```

Y el índice vigente de 040 (`:297-299`):

```sql
create unique index if not exists messages_room_author_client_uidx
  on public.messages (room_id, author_id, client_id) where client_id is not null;
```

040 incluye además un preflight fail-closed de duplicados
(`A52_DUPLICATE_MESSAGE_CLIENT_KEYS`, `:140-151`), lo que confirma que la
columna es parte del contrato operativo, no un residuo.

### 3. Uso real de la aplicación

`src/services/supabaseChatService.js`

- `:179` genera un `clientId` si el llamador no lo entrega.
- `:186` lo inserta en cada mensaje:

```js
.insert({
  room_id: safeRoomId,
  author_id: user.id,
  client_id: clientId,
  ...payload,
})
```

- `:50-51` lo lee al normalizar filas para la correlación optimista/real.

Sin la columna, `sendMessage` falla con `PGRST204` (unknown column) en QA.

### 4. Dependencia del executor CIAN

`preserved/v2-principal500-qa-remote-executor-candidate-r1-20261103/principal500-qa-import-executor.mjs:396`

```js
client_id: op.client_id ?? null,
```

La clave se envía en **todas** las filas, aunque su valor sea `null`. PostgREST
valida las claves del JSON contra el schema y rechaza la primera escritura si la
columna no existe. Esto es exactamente el bloqueo F1 reportado por CIAN.

### 5. Verifier

El verifier R2 **no** consulta `client_id`. La dependencia es del executor y de
la app, no del verifier.

## Acción

`QA_SCHEMA_REPAIR_CANDIDATE.sql` añade:

1. `messages.client_id text` nullable (sin default; no reescribe filas).
2. `messages_client_id_check` con la expresión canónica de 002.
3. `messages_room_author_client_uidx` único parcial, definición de 040.
4. Preflight de duplicados antes del índice.

## Lo que NO se hace

- No se modifica el executor congelado de CIAN.
- No se rellena `client_id` en filas existentes (QA tiene 0 mensajes; no se
  inventan valores).
- No se hace backfill ni se toca el corpus Principal500.
