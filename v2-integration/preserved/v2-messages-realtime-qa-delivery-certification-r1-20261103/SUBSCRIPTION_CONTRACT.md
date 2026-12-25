# SUBSCRIPTION CONTRACT — frontend vs Realtime

**Gate:** `V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1`

---

## 1. Contrato real del frontend

Fuente: `src/services/supabaseChatService.js`.

| Elemento | Línea | Valor |
|---|---|---|
| `subscribeToRoomMessages` | 270 | export |
| Canal | 296 | `supabase:room:${roomId}:messages` |
| `postgres_changes` INSERT | 298 | `schema: public`, `table: messages`, `filter: room_id=eq.${roomId}` |
| `postgres_changes` UPDATE | 319 | mismo schema/tabla/filtro |
| `postgres_changes` reactions | 333 | `table: message_reactions`, `event: '*'` (fuera de alcance) |
| `sendMessage` canónico | 171 | `from('messages').insert(...)` con JWT de usuario (182–183) |

El MVP **recibe mensajes por INSERT**. UPDATE se usa para ediciones y está en el
mismo canal; `message_reactions` es otra suscripción y queda fuera del alcance
de este gate.

## 2. Contrato exigido por el gate

```text
schema = public
table  = messages
room_id = principal
event  = INSERT
```

La suscripción de certificación se abrió con **INSERT únicamente**, para aislar
el requisito funcional del MVP. Además se ejecutó una sonda read-only separada
con UPDATE para registrar el comportamiento de ese evento (sin mensajes).

## 3. Forma wire observada

```jsonc
// join
{ "topic": "realtime:public:messages:room_id=eq.principal",
  "event": "phx_join",
  "payload": { "config": { "postgres_changes": [
    { "event": "INSERT", "schema": "public", "table": "messages",
      "filter": "room_id=eq.principal" } ] } } }

// respuesta 1 (optimista)
{ "event": "phx_reply", "status": "ok",
  "response": { "postgres_changes": [{ "id": ..., "event": "INSERT",
    "filter": "room_id=eq.principal", "schema": "public",
    "table": "messages" }] } }

// respuesta 2 (autoritativa) — QA actual
{ "event": "system", "status": "error",
  "message": "Unable to subscribe to changes with given parameters.
    Please check Realtime is enabled for the given connect parameters:
    [event: INSERT, schema: public, table: messages,
     filters: [{\"room_id\",\"eq\",\"principal\",false}], select: nil]" }
```

## 4. Compatibilidad

| Contrato | Estado QA |
|---|---|
| INSERT sobre `public.messages` | **INCOMPATIBLE**: rechazado por publication |
| UPDATE sobre `public.messages` | **INCOMPATIBLE**: rechazado por publication |
| Canal combinado INSERT+UPDATE (cliente real) | **FALLA COMPLETO**: el error de un evento invalida el canal |
| Payload `data.record` / `columns` | No observable (no hay entrega) |
| Filtro `room_id=eq.principal` | Sintaxis aceptada por el servidor; el rechazo es por tabla no publicada |

## 5. Consecuencia para el cliente

`supabaseChatService` abre **un solo canal** con INSERT y UPDATE. Mientras la
tabla no esté publicada, el servidor rechaza el canal y no entrega ni INSERT ni
UPDATE. Cuando se publique la tabla, el gate de re-ejecución debe validar el
canal combinado exacto (INSERT+UPDATE), no sólo INSERT aislado, porque es el
contrato que usa el producto.

## 6. Qué no se probó

- `message_reactions`: fuera de alcance y no publicada.
- DELETE: no forma parte del contrato del chat; no se suscribió ni se mutó.
- UPDATE de mensajes históricos: prohibido; no se ejecutó.
