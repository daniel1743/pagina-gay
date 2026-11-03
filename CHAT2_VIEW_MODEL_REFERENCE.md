# Referencia de view models

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Los 20 modelos se exportan por nombre y en VIEW_MODELS desde src/viewmodels/chat2/models.js. Son proyecciones puras sin consultas, SDK ni mutaciones. Sus claves estables se prueban; no se pasa el objeto fuente crudo a Lovable. null significa desconocido, nunca cero medido, edad inferida o fecha actual inventada. Arrays vacíos sólo describen la entrada ya confirmada por el servicio, no recuperan errores.

| Modelo | Claves estables |
| --- | --- |
| Auth | state, loading, user, communityPolicy |
| User | id, displayName, avatarUrl, age, profileRole, comuna, bio, verification |
| Profile | id, displayName, avatarUrl, age, profileRole, comuna, bio, verification, visible, hasPhotoAlbum, receivedCommentsSupported |
| OPIN | id, authorId, body, title, rawStatus, status, intent, createdAt, expiresAt, imageUrl |
| OPINComment | id, authorId, body, createdAt |
| OPINReaction | postId, likeCount, reactionCounts, liked, selectedReaction |
| Esencia | id, authorId, body, createdAt, expiresAt |
| Room | id, name, description, access |
| RoomPresence | roomId, personId, online, availableForChat, lastSeenAt |
| Conversation | id, participantIds, counterpartId, unread, unreadMessageCount, lastMessage, lastMessageAt |
| PrivateMessage | id, clientId, authorId, body, type, imageUrl, createdAt, status, replyTo |
| PrivateRequest | id, senderId, recipientId, body, status, createdAt, conversationId, expiresAt |
| Notification | id, type, title, body, read, createdAt, intent, targetState |
| Person | id, displayName, avatarUrl, age, profileRole, comuna, bio, intent, presence |
| Favorite | personId, createdAt |
| Interest | personId, domain, interested, matched, matchId |
| Match | id, participantIds, status, read, createdAt, updatedAt |
| Media | ref, url, mimeType, size |
| Block | personId, createdAt |
| Report | id, status, reason, details, createdAt, resolvedAt |

Reglas de interpretación:

- Auth.state: hydrating/signed-out/guest/member. Mientras hidrata, user=null y política desconocida. No incluye email, teléfono, claims, rol de autorización ni tokens. communityPolicy={accepted:boolean|null,version:string|null} no concede acceso.
- User/Profile.verification={kind:'activity',verified:boolean|null}; no selfie ni identidad. Profile.visible es el booleano existente, no audiencia sólo conversaciones.
- OPIN conserva rawStatus. buscando/hablando/quiero_mas/active→active; pausado/paused→paused; cerrado/closed→closed; hidden/deleted→unavailable; expired→expired; cualquier otro→unknown. El mapper no escribe esos estados ni traduce taxonomías. OPINReaction separa likeCount/reactionCounts; valores ausentes no se convierten a cero.
- Esencia es otro dominio y tiene su propio ID/autor/expiración de fuente. No se crea un OPIN kind=esencia. Room.access='undetermined': existir en un mapper no abre una sala. RoomPresence recibe roomId explícito: no significa presencia global.
- Conversation.unread es boolean|null y unreadMessageCount=null; counterpartId sólo se deriva de exactamente dos miembros incluyendo al viewer. No crear membresía ni conversación al mapear.
- PrivateMessage.status se deriva de receipts de receptores, excluyendo el del remitente: read/delivered/sent. Sólo usar el mapper sobre mensajes persistidos normalizados cuando se habilite su puerto; drafts/reintentos pendientes o fallidos necesitan su estado local separado. replyTo se proyecta a {messageId,displayName,body,type}; no se expone mediaBucket/mediaPath.
- PrivateRequest no inventa dirección sin actor ni siete días de caducidad: expiresAt=null. Notification.targetState='unresolved'; su intent no autoriza el deep link. El host valida entidad/permiso y resuelve stale/notfound/forbidden al abrir.
- Person es proyección de tarjeta Baúl, no directorio global. age usa edad ya filtrada por la fuente; presence='unknown'. Favorite es persona privada del dueño. Interest.domain='baul'; matched proviene de isMatch del servicio. Match preserva el ID del servidor, incluso compuesto; no lo recalcula ni genera chat.
- Media contiene {ref,url,mimeType,size}. No incluye bucket/path/SDK. url ya resuelta sirve sólo para render; puede contener una firma del proveedor y no es un identificador persistente. ref de upload es efímero y no se almacena como ID remoto. displayURL admite HTTPS o ruta relativa desde raíz; rechaza blob:, javascript: y paths sin resolver. No implementa refresco firmado aquí.
- Fechas son ISO UTC o null; toISO acepta fechas normalizadas y timestamps del servicio sin inventar ahora. Grouping visual por America/Santiago queda a la presentación, sin cambiar fechas persistidas. ID='me', IDs vacíos o ausentes se rechazan. No se convierten UIDs históricos a UUID.

## Ejemplos de forma (fixtures de pruebas; nunca datos de producto)

### Auth

```json
{
  "state": "member",
  "loading": false,
  "user": {
    "id": "actor-1",
    "displayName": "Ana",
    "avatarUrl": "https://example.test/avatar.jpg",
    "age": 30,
    "profileRole": "Activo",
    "comuna": "Santiago",
    "bio": "Hola",
    "verification": {
      "kind": "activity",
      "verified": false
    }
  },
  "communityPolicy": {
    "accepted": true,
    "version": "existing-policy-version"
  }
}
```

### User

```json
{
  "id": "actor-1",
  "displayName": "Ana",
  "avatarUrl": "https://example.test/avatar.jpg",
  "age": 30,
  "profileRole": "Activo",
  "comuna": "Santiago",
  "bio": "Hola",
  "verification": {
    "kind": "activity",
    "verified": false
  }
}
```

### Profile

```json
{
  "id": "actor-1",
  "displayName": "Ana",
  "avatarUrl": "https://example.test/avatar.jpg",
  "age": 30,
  "profileRole": "Activo",
  "comuna": "Santiago",
  "bio": "Hola",
  "verification": {
    "kind": "activity",
    "verified": false
  },
  "visible": null,
  "hasPhotoAlbum": false,
  "receivedCommentsSupported": false
}
```

### OPIN

```json
{
  "id": "post-1",
  "authorId": "actor-1",
  "body": "Texto",
  "title": null,
  "rawStatus": "hablando",
  "status": "active",
  "intent": null,
  "createdAt": null,
  "expiresAt": null,
  "imageUrl": null
}
```

### OPINComment

```json
{
  "id": "comment-1",
  "authorId": "actor-1",
  "body": "Hola",
  "createdAt": null
}
```

### OPINReaction

```json
{
  "postId": "post-1",
  "likeCount": 2,
  "reactionCounts": {
    "heart": 3
  },
  "liked": null,
  "selectedReaction": null
}
```

### Esencia

```json
{
  "id": "esencia-1",
  "authorId": "actor-1",
  "body": "Hola mundo",
  "createdAt": "1970-01-01T00:00:01.000Z",
  "expiresAt": "1970-01-01T00:00:02.000Z"
}
```

### Room

```json
{
  "id": "principal",
  "name": "Sala",
  "description": null,
  "access": "undetermined"
}
```

### RoomPresence

```json
{
  "roomId": "principal",
  "personId": "actor-1",
  "online": true,
  "availableForChat": false,
  "lastSeenAt": null
}
```

### Conversation

```json
{
  "id": "conversation-1",
  "participantIds": [
    "actor-1",
    "peer-1"
  ],
  "counterpartId": "peer-1",
  "unread": true,
  "unreadMessageCount": null,
  "lastMessage": null,
  "lastMessageAt": null
}
```

### PrivateMessage

```json
{
  "id": "message-1",
  "clientId": null,
  "authorId": "actor-1",
  "body": "Hola",
  "type": "text",
  "imageUrl": null,
  "createdAt": null,
  "status": "sent",
  "replyTo": null
}
```

### PrivateRequest

```json
{
  "id": "request-1",
  "senderId": "actor-1",
  "recipientId": "peer-1",
  "body": null,
  "status": "pending",
  "createdAt": null,
  "conversationId": null,
  "expiresAt": null
}
```

### Notification

```json
{
  "id": "notification-1",
  "type": null,
  "title": null,
  "body": "Hola",
  "read": false,
  "createdAt": null,
  "intent": {
    "destination": "chat-private",
    "entityId": "conversation-1"
  },
  "targetState": "unresolved"
}
```

### Person

```json
{
  "id": "peer-1",
  "displayName": "Otro",
  "avatarUrl": null,
  "age": null,
  "profileRole": null,
  "comuna": null,
  "bio": null,
  "intent": null,
  "presence": "unknown"
}
```

### Favorite

```json
{
  "personId": "peer-1",
  "createdAt": null
}
```

### Interest

```json
{
  "personId": "peer-1",
  "domain": "baul",
  "interested": false,
  "matched": false,
  "matchId": null
}
```

### Match

```json
{
  "id": "stable_server_composite_key",
  "participantIds": [
    "actor-1",
    "peer-1"
  ],
  "status": null,
  "read": null,
  "createdAt": null,
  "updatedAt": null
}
```

### Media

```json
{
  "ref": "upload:1",
  "url": "https://example.test/image.png",
  "mimeType": "image/png",
  "size": 80000
}
```

### Block

```json
{
  "personId": "peer-1",
  "createdAt": null
}
```

### Report

```json
{
  "id": "report-1",
  "status": "open",
  "reason": null,
  "details": null,
  "createdAt": null,
  "resolvedAt": null
}
```

Los mappers de OPIN/chat/solicitudes/notificaciones existen como contrato futuro, pero sus puertos siguen bloqueados. Un ejemplo serializable no es una prueba end to end ni habilita su fuente.
