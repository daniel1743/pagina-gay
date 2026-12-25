# GAP-03 & GAP-04: Reply Contract Repair (Read & Write)

**Gate**: `V2_PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIR_R1`  
**Archivo intervenido**: `src/services/supabaseChatService.js`  
**Funciones**: `validateMessagePayload`, `sendMessage`, `normalizeMessage`, `resolveReplyTargets`

---

## 1. Problemas Identificados

### A. Escritura (GAP-03)
Al enviar un mensaje con respuesta (`replyTo`), `validateMessagePayload` generaba un objeto con la columna legacy `reply_to` (un objeto JSON anidado) en vez de la columna relacional canónica `reply_to_id` (UUID del mensaje citado).
El backend de Supabase rechaza o ignora inserciones que intentan escribir en columnas inexistentes, mientras que el esquema canónico espera que `reply_to_id` contenga el UUID del mensaje padre.

### B. Lectura Histórica (GAP-04)
El corpus de 500 mensajes importados incluye 33 respuestas con la columna `reply_to_id` poblada.
Sin embargo, `normalizeMessage` únicamente buscaba `row.reply_to || row.replyTo`. Como las filas en la base de datos sólo tienen la columna `reply_to_id`, el mapper producía `replyTo: null`. Las 33 respuestas históricas no renderizaban la cita (`0/33 renderables`), rompiendo la experiencia de conversación.

---

## 2. Reparación Aplicada

### A. Corrección del Contrato de Escritura
Se creó el extractor `extractReplyToId` y se actualizó `validateMessagePayload`:
```javascript
const extractReplyToId = (input = {}) => {
  if (!input) return null;
  if (typeof input.reply_to_id === 'string' && input.reply_to_id.trim()) {
    return input.reply_to_id.trim();
  }
  const reply = input.replyTo || input.reply_to;
  if (reply && typeof reply === 'object') {
    const id = reply.messageId || reply.id || reply.message_id;
    if (typeof id === 'string' && id.trim()) return id.trim();
  }
  if (typeof reply === 'string' && reply.trim()) {
    return reply.trim();
  }
  return null;
};
```
En `validateMessagePayload`, el payload retornado incluye `reply_to_id: replyToId` y omite completamente `reply_to`.
En `sendMessage`, el objeto enviado al `.insert(...)` contiene `reply_to_id` y ninguna propiedad `reply_to`.

### B. Corrección del Contrato de Lectura y Normalización
1. **Resolución de objetivos de respuesta**:
   Se introdujo `resolveReplyTargets`, que inspecciona el batch de mensajes y resuelve los mensajes objetivo:
   - Si el target ya se encuentra en el mismo conjunto de filas de la sala (la gran mayoría), se reutiliza directamente desde memoria (`byId`).
   - Si no está presente, se consulta en un único batch por ID:
   ```javascript
   export const resolveReplyTargets = async (client, rows = []) => { ... };
   ```
2. **Normalización en `normalizeMessage`**:
   `normalizeMessage` acepta `(row = {}, author = null, replyTarget = null)`.
   Si existe `reply_to_id`, construye el objeto canónico de cita:
   ```javascript
   const target = replyTarget || row.reply_message || null;
   const replyToId = row.reply_to_id || row.replyToId || (row.reply_to && typeof row.reply_to === 'object' && (row.reply_to.messageId || row.reply_to.id)) || null;

   let replyTo = null;
   if (replyToId) {
     const targetAuthor = target?.historical_author?.legacy_display_name || target?.username || 'Usuario';
     replyTo = {
       id: String(replyToId).slice(0, 120),
       messageId: String(replyToId).slice(0, 120),
       username: String(targetAuthor).slice(0, 80),
       content: String(target?.content || '').slice(0, 500),
       type: String(target?.message_type || target?.type || 'text').slice(0, 20),
     };
   } else if (row.reply_to || row.replyTo) {
     replyTo = normalizeReplyTo(row.reply_to || row.replyTo);
   }
   ```
   El mensaje normalizado incluye `replyTo`, `reply_to` y `reply_to_id`.

---

## 3. Verificación Objetiva

La prueba ejecutada por `PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs` arrojó:

### GAP-03 (Escritura):
- **Estado**: `PASS`
- **Código**: `WRITE_CONTRACT_USES_REPLY_TO_ID`
- **Evidencia**:
  - `validate_reply_to_id`: true
  - `validate_reply_to`: false
  - `insert_reply_to_id`: true
  - `insert_reply_to`: false
  - `reply_to_id_matches_target`: true

### GAP-04 (Lectura Histórica):
- **Estado**: `PASS`
- **Código**: `HISTORICAL_REPLIES_RENDERABLE_33_33`
- **Evidencia**:
  - `corpus_rows`: 40
  - `reply_rows`: 33
  - `messages_read`: 40
  - `mapped_reply_objects`: 33
  - `resolved_targets`: 33
  - `unresolved_targets`: 0
  - `renderable`: `33/33` (100% de respuestas históricas renderables)
  - `mapper_reads_reply_to_id`: true
  - `ui_quote_renderer`: true
