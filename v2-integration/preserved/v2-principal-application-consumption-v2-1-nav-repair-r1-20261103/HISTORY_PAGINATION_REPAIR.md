# GAP-02: History Pagination & Continuation Repair

**Gate**: `V2_PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIR_R1`  
**Archivo intervenido**: `src/services/supabaseChatService.js`  
**Función**: `getRoomMessages`, `getRoomMessagesPage`, `listRoomMessages`, `loadOlderMessages`

---

## 1. Problema

La implementación anterior de `getRoomMessages` restringía forzosamente el límite a 100 mensajes mediante `Math.min(limit, 100)` y no aceptaba ningún parámetro de cursor o continuación:
```javascript
export const getRoomMessages = async (roomId, limit = 50) => {
  const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 100));
  const { data, error } = await client
    .from('messages')
    .select(selectMessage)
    .eq('room_id', roomId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(safeLimit);
  ...
  return { messages: hydrated.reverse(), error: null };
};
```
Esto impedía que el cliente consumiera más allá de los primeros 100 mensajes, dejando 400 de los 500 mensajes importados en el lote `principal500-qa-retry-r1-20261103-1210` inalcanzables.

---

## 2. Reparación Aplicada

1. **Parámetro `cursor`**:
   Se extendió la firma de `getRoomMessages` a `(roomId, limit = 50, cursor = null)`.
   El cursor acepta tanto un formato tokenizado (`<created_at>|<id>` o string ISO) como un objeto de opciones (`{ cursor, beforeIso, before }`).

2. **Filtro de continuación temporal**:
   Cuando se provee un cursor, la consulta aplica un filtro `.lt('created_at', cursorIso)` para obtener la siguiente página de mensajes anteriores en el orden cronológico.

3. **Eliminación del límite artificial de 100**:
   Se ajustó el límite seguro a un máximo de 500 filas (`Math.min(limit, 500)`), permitiendo solicitar tamaños de página mayores si el cliente lo requiere.

4. **Metadatos de continuación**:
   Se retorna `{ messages, nextCursor, hasMore, error }`.
   - `hasMore`: `true` si la cantidad de filas leídas coincide con `safeLimit`.
   - `nextCursor`: `${oldestRow.created_at}|${oldestRow.id}` cuando `hasMore` es verdadero; `null` cuando no hay más mensajes anteriores.

5. **Código implementado**:
```javascript
export const getRoomMessages = async (roomId, limit = 50, cursor = null) => {
  try {
    const client = ensureClient();
    const safeLimit = Math.max(1, Math.min(Number(limit) || 50, 500));
    let cursorIso = null;
    if (cursor) {
      if (typeof cursor === 'object') {
        const raw = cursor.cursor || cursor.beforeIso || cursor.before || cursor.createdAt || cursor.created_at || null;
        if (typeof raw === 'string') cursorIso = raw.includes('|') ? raw.split('|')[0] : raw;
      } else if (typeof cursor === 'string') {
        cursorIso = cursor.includes('|') ? cursor.split('|')[0] : cursor.trim();
      }
    }

    let query = client
      .from('messages')
      .select(selectMessage)
      .eq('room_id', String(roomId || '').trim())
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (cursorIso) {
      query = query.lt('created_at', cursorIso);
    }
    query = query.limit(safeLimit);

    let { data, error } = await query;
    if (error && selectMessage !== '*') {
      let fallbackQuery = client
        .from('messages')
        .select('*')
        .eq('room_id', String(roomId || '').trim())
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (cursorIso) {
        fallbackQuery = fallbackQuery.lt('created_at', cursorIso);
      }
      const fallbackResult = await fallbackQuery.limit(safeLimit);
      data = fallbackResult.data;
      error = fallbackResult.error;
    }
    if (error) throw error;
    const rows = data || [];
    const { authors } = await resolveAuthorsForRows(rows);
    const targetsById = await resolveReplyTargets(client, rows);
    const messages = await Promise.all(
      rows.map((row) => {
        const target = row.reply_message || targetsById.get(row.reply_to_id) || null;
        return hydrateMessageMediaUrl(normalizeMessage(row, authors.get(row.author_id), target));
      })
    );
    const hydrated = await hydrateMessageReactions(messages);
    const hasMore = rows.length === safeLimit;
    const oldestRow = rows.length ? rows[rows.length - 1] : null;
    const nextCursor = hasMore && oldestRow ? `${oldestRow.created_at}|${oldestRow.id}` : null;
    return { messages: hydrated.reverse(), nextCursor, hasMore, error: null };
  } catch (error) {
    return { messages: [], nextCursor: null, hasMore: false, error };
  }
};
```

---

## 3. Verificación Objetiva

La prueba ejecutada por `PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs` bajo `PAGINATION_AVAILABLE` confirmó:
- **Estado**: `PASS`
- **Código**: `PAGINATION_REACHES_FULL_CORPUS`
- **Evidencia**:
  - `expected_rows`: 500
  - `reachable_rows`: 500
  - `unique_rows`: 500
  - `duplicates`: 0
  - `missing`: 0
  - `coverage_percent`: 100%
  - `cursor_loop`: false
  - `pages`: 6 (5 páginas de 100 mensajes + 1 página terminal vacía de confirmación)
  - `page_sizes`: `[100, 100, 100, 100, 100, 0]`
  - `hard_cap_100`: false
