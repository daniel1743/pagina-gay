# GAP-01: Reactions Fail-Soft Repair

**Gate**: `V2_PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIR_R1`  
**Archivo intervenido**: `src/services/supabaseChatService.js`  
**Función**: `hydrateMessageReactions`

---

## 1. Problema

En el entorno QA (`lbabocnkvdxjuddbaarn`), la tabla `public.message_reactions` no está desplegada en el schema cache (código `PGRST205` o 404).
La implementación previa de `hydrateMessageReactions` contenía:
```javascript
const { data, error } = await client.from('message_reactions').select('message_id, reaction').in('message_id', ids);
if (error) throw error;
```
Al lanzar este error, la función `getRoomMessages` capturaba la excepción y retornaba un array vacío:
```javascript
} catch (error) {
  return { messages: [], error };
}
```
Esto causaba que una falla en una tabla no-esencial para el MVP (reacciones) vaciara completamente la sala de chat, impidiendo la lectura de los 500 mensajes históricos.

---

## 2. Solución Fail-Soft

En V2.0, las reacciones de chat son una característica diferida a V2.1. Por ende, la consulta a `message_reactions` debe degradarse suavemente (`fail-soft`) sin interrumpir la entrega de los mensajes base.

Se implementó el patrón de captura segura:
```javascript
const hydrateMessageReactions = async (messages = []) => {
  const list = Array.isArray(messages) ? messages : [];
  const ids = [...new Set(list.map((message) => message?.id).filter(Boolean))];
  if (!ids.length) return list;
  try {
    const client = ensureClient();
    const { data, error } = await client
      .from('message_reactions')
      .select('message_id, reaction')
      .in('message_id', ids);
    if (error) {
      // Fail-soft: if table message_reactions is missing (e.g. PGRST205) or error in schema cache,
      // preserve base messages with neutral zero reaction counts.
      return list.map((message) => ({
        ...message,
        reactions: normalizeReactionCounts([]),
      }));
    }
    const byMessage = new Map();
    (data || []).forEach((row) => {
      const rows = byMessage.get(row.message_id) || [];
      rows.push(row);
      byMessage.set(row.message_id, rows);
    });
    return list.map((message) => ({
      ...message,
      reactions: normalizeReactionCounts(byMessage.get(message.id) || []),
    }));
  } catch (error) {
    return list.map((message) => ({
      ...message,
      reactions: normalizeReactionCounts([]),
    }));
  }
};
```

---

## 3. Verificación Objetiva

La verificación ejecutada mediante `PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs` bajo el chequeo `REACTIONS_FAIL_SOFT` arrojó:
- **Estado**: `PASS`
- **Código**: `BASE_MESSAGES_RENDER_WITHOUT_REACTIONS_TABLE`
- **Evidencia**:
  - `delivered_messages`: 100
  - `expected_page_size`: 100
  - `reactions_error_observed`: false
  - `error_code`: null
  - `all_reactions_default`: true (`like: 0, dislike: 0, fire: 0, heart: 0, devil: 0`)
  - `base_messages_render`: true
  - `hydration_has_try_catch`: true
  - `hydration_has_unguarded_throw`: false
