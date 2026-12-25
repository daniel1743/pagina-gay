# V2_FIREBASE_LEGACY_DATA_CENSUS_R1

**Gate:** `V2_FIREBASE_LEGACY_DATA_CENSUS_R1` · **Agente:** AGENTE 1
**Modo:** STRICT READ ONLY · **Prioridad:** P0_CRITICAL
**Proyecto auditado:** `chat-gay-3016f` (Firebase/Firestore/Auth/Storage de V1)
**Fecha de ejecución:** 2026-10-31T20:04Z
**Veredicto:** `V2_FIREBASE_LEGACY_DATA_CENSUS_R1_BLOCKED`

> **Causa del bloqueo:** la cuota diaria de lecturas de Firestore del proyecto está agotada
> (plan **Spark**, `billingEnabled: false`). A partir de ~15.000 documentos enumerados, toda
> lectura devuelve `429 RESOURCE_EXHAUSTED / "Quota exceeded."`, incluida una consulta de
> conteo a una colección de 8 documentos. Los reintentos con espera (5 s → 60 s, seis veces)
> no recuperaron la cuota. Se entrega el censo **medido** y se marca explícitamente lo que
> quedó **UNKNOWN**. No se inventó ninguna cifra.

---

## 0. Método y garantías de solo lectura

- Lectura en vivo con el token OAuth de la sesión local del CLI de Firebase ya autenticada
  (`firebase login:list` → cuenta del owner). El token **no** se imprimió, exportó ni transmitió.
- Consultas usadas: `documents:listCollectionIds`, `documents:runAggregationQuery`,
  `documents:runQuery`, `documents.list`, `accounts:batchGet` (Auth) y
  `storage.googleapis.com/storage/v1` (Storage).
- **No** se ejecutó ninguna escritura, borrado, export, deploy ni migración.
- **No** se imprimieron ni exportaron contenidos de mensajes privados, correos, teléfonos,
  nombres de usuario ni cuerpos de OPIN. Sólo se procesaron agregados y conteos.
- Los scripts auxiliares se escribieron en `%TEMP%\chactivo_census`, **fuera del repositorio**.
- Estado del repo: sin cambios de código. El único archivo nuevo es este informe.

---

## 1. Resultado requerido

```yaml
FIREBASE_SOURCE_CONFIRMED: "YES"

CHAT_PUBLIC_ROOMS_COUNT: "14"          # salas con mensajes; `rooms` tiene 0 documentos raíz
CHAT_PUBLIC_MESSAGES_TOTAL: "7071"     # suma exacta de las 14 salas identificadas
ROOMS_WITH_200_OR_MORE_MESSAGES: "7"
ROOMS_WITH_LESS_THAN_200_MESSAGES: "7"

LAST_200_EXPORTABLE_PER_ROOM: "PARTIAL" # mecanismo determinista verificado; extracción no ejecutada por cuota

CHAT_ORPHAN_MESSAGES: "UNKNOWN"
CHAT_ANONYMOUS_AUTHOR_MESSAGES: "UNKNOWN"

PRIVATE_CHAT_COUNT: "8662"
PRIVATE_CHAT_MESSAGES_APPROX: "~37357"  # por diferencia; muestreo da ~24300. NO exacto

OPIN_TOTAL: "267"                       # conteo live
OPIN_MIGRATABLE: "231"                  # baseline 2026-10-16 (264 posts); live pendiente
OPIN_QUARANTINE: "33"                   # baseline: 8 sembrados + 25 con PII, sin solape
OPIN_ORPHAN: "0"                        # baseline: todos los autores resuelven en Auth live

FIREBASE_AUTH_USERS_TOTAL: "17742"
REGISTERED_USERS: "1518"
ANONYMOUS_USERS: "16224"

MEDIA_RELEVANT_COUNT: "791 objetos chat_media (38,6 MB) + 1202 JSON de historial admin"
```

---

## 2. Chat público

### 2.1 Estructura real

- No existe documento raíz en `rooms` (**0 documentos**) ni en `secondary-rooms`.
- Los mensajes viven en **subcolecciones huérfanas**: `rooms/{roomId}/messages`.
- Orden real que usa V1: `orderBy('timestamp', 'desc')` (`src/services/chatService.js:706`,
  `src/services/socialService.js:166`). Los documentos tienen ID estable de Firestore.
- Campos observados en mensajes públicos: `userId`, `senderUid`, `username`, `avatar`,
  `content`, `type`, `timestamp`, `clientId`, `trace`, `replyTo`, `media`, `status`,
  `deliveredTo`, `readBy`, `_unauthenticated`, entre otros.

### 2.2 Conteo por sala (agregado live)

| Sala | Mensajes |
|---|---:|
| principal | 5.642 |
| admin-testing | 205 |
| global | 205 |
| conversas-libres | 205 |
| mas-30 | 205 |
| santiago | 205 |
| gaming | 205 |
| amistad | 79 |
| pasivos-buscando | 56 |
| es-main | 25 |
| br-main | 17 |
| mx-main | 9 |
| ar-main | 7 |
| lesbianas | 6 |
| **Total** | **7.071** |

- **7 salas** tienen ≥200 mensajes; **7 salas** tienen <200.
- Seis salas distintas reportan **exactamente 205** mensajes. Los IDs de documento son
  distintos entre salas (no es la misma subcolección), pero el patrón sugiere **corpus
  sembrado/copiado**. Debe verificarse por hash de contenido antes de migrar.

### 2.3 Collection group `messages`

- Total de documentos en el collection group `messages`: **44.435** (agregado exacto).
- Público identificado: **7.071**.
- Mensajes de tickets: **7** (9 tickets, subcolección `messages`).
- Resto atribuible a `private_chats`: **≈37.357**.
- La enumeración de rutas se cortó a las 15.000 entradas por el 429; no se completó el
  desglose exacto por padre.

### 2.4 Qué no pudo medirse

- Últimos 200 mensajes por sala y timestamp del más antiguo de esa ventana.
- Duplicados por `clientId`.
- Mensajes sin autor resoluble y mensajes de autor anónimo
  (`_unauthenticated`, `userId` vacío, username `Anónimo`, `trace.actorType`).
- Salas no listadas en el código: al no haber documentos raíz, sólo se pudieron sondear
  IDs conocidos. Los 14 encontrados cubren el catálogo de `src/config/rooms.js` y
  `AdminCleanup.jsx`; no se descarta alguna sala histórica no sondeada.

---

## 3. Chat privado

### 3.1 Volumen y estructura (metadata live)

| Métrica | Valor |
|---|---:|
| Documentos `private_chats` | **8.662** |
| Participantes por chat | **2** en 8.662/8.662 |
| Participantes distintos | **5.740** |
| `active == true` | 8.662 |
| `status = "active"` | 7.710 |
| `status` ausente | 952 |
| Con `lastMessageAt` | **30** (sólo 2026-03-28 → 2026-03-29) |
| Rango `createdAt` | 2026-01-02 → 2026-10-31 |
| Pares de participantes duplicados | 18 pares → **111 documentos extra** |

- Identificación de conversación: `chatId` = los dos UID ordenados y unidos por `_`
  (`buildPrivateGroupChatId`, `socialService.js:123`).
- Estructura: `participants[]`, `participantProfiles[]`, `acceptedBy{}`, `blockedBy{}`,
  `lastSeenMessageId{}`, `status`, `active`, `createdAt`, `updatedAt`, `lastMessageAt`,
  `lastMessage`, `lastMessageType`.
- Mensajes en `private_chats/{chatId}/messages`, orden `timestamp` desc.

### 3.2 Volumen de mensajes

- Por diferencia del collection group: **≈37.357**.
- Muestreo determinista de 61 chats: 171 mensajes, media **2,80**; 40/61 con mensajes.
  Extrapolación lineal: **≈24.300**.
- La diferencia entre ambas cifras (13.000) indica **sesgo de muestra** o chats muy
  voluminosos. El valor exacto requiere enumerar los padres restantes (bloqueado por cuota).

### 3.3 Media privada

- Prefijo Storage `chat_media/private/`: **290** carpetas de primer nivel (UID).
- En la muestra de mensajes privados no apareció media; el conteo exacto de mensajes con
  adjunto requiere lectura de mensajes (bloqueada).

### 3.4 Retención

- No se observa política de retención: hay chats creados hasta el mismo día de la auditoría
  y `lastMessageAt` sin mantenimiento (sólo 30 documentos, todos de marzo 2026).

---

## 4. OPIN

### 4.1 Live vs baseline

| Fuente | Posts | Comentarios |
|---|---:|---:|
| Conteo live (2026-10-31) | **267** | **476** |
| Volcado repo `ch01_dryrun` (2026-10-16) | 264 | 462 |
| Volcado repo `_auditoria_opin_firebase_supabase` (2026-10-08) | 262 | 455 |

El análisis estructural siguiente usa el volcado del **2026-10-16** cruzado con la lista
**live** de Firebase Auth (17.742 UIDs). Los 3 posts y 14 comentarios posteriores no están
analizados.

### 4.2 Autores e identidad

| Métrica | Valor |
|---|---:|
| Autores distintos de posts | 214 |
| Autores distintos de comentarios | 169 |
| UIDs OPIN distintos (unión) | 309 |
| UIDs OPIN presentes en Auth live | **309 / 309** |
| Posts con `userId` vacío | **0** |
| Posts con username `Anónimo` | 253 |
| Comentarios con `userId` vacío | **0** |

**No hay posts huérfanos de autor** en el baseline: todos los UIDs resuelven contra Auth vivo.
El anonimato es de presentación (`username = "Anónimo"`), no de identidad.

### 4.3 Clasificación para migración (baseline 264)

| Categoría | Valor |
|---|---:|
| Sembrados (`isSeeded: true`) | 8 |
| Estables (`isStable: true`) | 11 |
| Con patrón de teléfono en texto | **25 posts** |
| Comentarios con teléfono `+56` | **3** |
| Posts con PII **únicos** (sembrados ∪ teléfono) | **33** |
| **Migrables** (264 − 33) | **231** |
| Expirados (`expiresAt` < ahora) | 241 |
| Sin `expiresAt` | 11 |
| No expirados | 12 |
| `isActive = true` | 264/264 |
| Posts con `likedBy` | 53 (77 refs, 40 UIDs) |
| Posts con `reactions` | 86 (170 refs, 58 UIDs) |
| Posts con `imageUrl` no vacío | **0** |
| Avatares `data:` URI | 3 |
| Avatares vacíos | 261 |
| Comentarios huérfanos (post borrado) | **18** |
| Posts sin comentarios | 128 |

**Hallazgo PII relevante:** el baseline contiene **25 posts con patrón telefónico**
(19 coincidencias con prefijo `+56`, 5 de 9 dígitos sin prefijo y 1 con separadores;
**16 números distintos**), más 3 comentarios con `+56`. Esto supera el hallazgo previo de
«3 comentarios» de `AUDITORIA_OPIN.md`, que sólo miró comentarios. Requiere redacción antes
de importar.

**Inconsistencia de estado:** 241 posts están expirados por `expiresAt` pero todos tienen
`isActive: true`. El estado de expiración no se aplica en los documentos.

### 4.4 Campos potencialmente PII

- `userId` / `profileId`: UID de Firebase (identificador interno, visible en lectura pública).
- `likedBy` y `reactions`: exponen 40 y 58 UIDs respectivamente (vínculo de comportamiento).
- `text` / `title`: contienen los teléfonos detectados.
- `contactValue`: presente en 12 docs, **vacío en todos**.
- `avatar`: sin URLs externas; 3 `data:` URI y 261 vacíos.
- `imageUrl`: campo presente en 12 docs, **vacío en todos**.

---

## 5. Usuarios

### 5.1 Firebase Auth (live, `accounts:batchGet`)

| Métrica | Valor |
|---|---:|
| Cuentas totales | **17.742** |
| Con proveedor `password` + email | **1.518** |
| Sin `providerUserInfo` (anónimas) | **16.224** |
| Email verificado | **0** |
| Deshabilitadas | **0** |
| Rango `createdAt` | 2025-10-09 → 2026-10-31 |
| Rango `lastLoginAt` | 2025-10-09 → 2026-10-31 |

Dominios de email más frecuentes (sólo conteo): `gmail.com` 1.307, `hotmail.com` 85,
`outlook.com` 11, `icloud.com` 11, `hotmail.es` 6. El resto son dominios de cola larga,
incluidos varios con errores tipográficos (`gamil.com`, `gmai.com`, `gmail.con`, etc.).

### 5.2 Perfiles Firestore (conteos live)

| Colección | Documentos |
|---|---:|
| `users` | **1.494** |
| `guests` | **12.199** |
| `public_user_profiles` | **515** |

- **Usuarios con perfil:** 1.494 documentos en `users` (no equivale 1:1 a las 1.518 cuentas
  registradas; faltan lecturas para cruzar UID a UID).
- **Usuarios sin perfil:** ≈16.248 por diferencia Auth − `users`; **aproximado**, porque
  `users` puede incluir documentos sin cuenta Auth.
- **Uids usados por Chat:** UNKNOWN (bloqueado).
- **Uids usados por OPIN:** 309 (ver §4.2).

> Nota: `accounts:query` devolvió sólo 500 registros y sin paginación; se descartó como
> fuente. El total fiable es el de `accounts:batchGet` (17.742).

---

## 6. Media / Storage

### 6.1 Bucket

- Bucket accesible: `chat-gay-3016f.firebasestorage.app` (el alias `*.appspot.com` devuelve 404).
- Región `US-CENTRAL1`, clase `REGIONAL`, creado 2026-03-04.

### 6.2 Contenido

| Prefijo | Objetos | Bytes | Rango |
|---|---:|---:|---|
| `chat_media/` | **791** | 38.604.854 (38,6 MB) | 2026-03-08 → 2026-06-10 |
| `admin-room-history/` | **1.202** | 378.465 | 2026-04-21 → 2026-04-27 |

- `chat_media`: 762 `image/jpeg`, 25 `image/png`, 4 `image/webp`.
  - `chat_media/rooms/` → **6** carpetas de primer nivel (UID).
  - `chat_media/private/` → **290** carpetas de primer nivel (UID).
- `admin-room-history/raw/principal/...`: 1.202 JSON, sólo de la sala `principal`.
- **No existen** prefijos `avatars/`, `tarjetas/`, `opin/` en Storage.
- Avatares de OPIN: 3 `data:` URI y 261 vacíos; 0 URLs `http` en OPIN. La auditoría previa
  (`CHACTIVO_CH01_FIREBASE_LEGACY_ISOLATION_AUDIT.md`) documenta que los avatares de chat son
  `data:` URI, DiceBear o Cloudinary; en esta pasada no se pudieron re-verificar los avatares
  de los mensajes por la cuota.
- `imageUrl` de OPIN: 0 valores no vacíos.

### 6.3 Referencias rotas / objetos sin referencia

- **UNKNOWN**: requiere cruzar `media[].path` de los mensajes con el listado de Storage.
  Bloqueado por cuota de Firestore.

---

## 7. Censo de colecciones raíz (live)

37 colecciones. Conteos por agregado:

| Colección | Docs | Colección | Docs |
|---|---:|---|---:|
| `analytics_events` | 66.535 | `opin_actions` | 42 |
| `analytics_stats` | 141 | `opin_comments` | 476 |
| `admin_seeded_rooms` | 0 | `opin_posts` | 267 |
| `blocks` | 0 | `private_chat_group_invites` | 1 |
| `chat_photo_privileges` | 5.958 | `private_chats` | 8.662 |
| `discoverable_user_locations` | 1 | `public_user_profiles` | 515 |
| `esencias` | 8 | `reports` | 8 |
| `eventos` | 4 | `rewards` | 15 |
| `featured_ads` | 2 | `roomPresence` | 0 |
| `featured_participants` | 29 | `rooms` | **0** |
| `forum_threads` | 1 | `sanctions` | 4 |
| `globalActivity` | 563 | `spam_warnings` | 27 |
| `guests` | 12.199 | `systemNotifications` | 1.924 |
| `matches` | 99 | `tarjetas` | 3.118 |
| `moderationLogs` | 311 | `tickets` | 9 |
| `moderation_alerts` | 104 | `userHuellas` | 96 |
| `muted_users` | 10 | `userModerationState` | 291 |
| `user_activity_state` | 5.958 | `user_connections` | 1.218 |
| `users` | 1.494 | | |

`secondary-rooms` no aparece porque no tiene documentos raíz (sólo subcolecciones vacías).

---

## 8. BLOCKERS

1. **Cuota diaria de Firestore agotada.** Proyecto Spark con `billingEnabled: false`.
   Toda lectura devuelve `429 RESOURCE_EXHAUSTED`. Bloquea: últimos 200 por sala,
   autores/anónimos, OPIN live detallado, cruce `users` ↔ Auth, referencias de media,
   enumeración completa de padres del collection group.
   - Reinicio esperado: **medianoche hora del Pacífico** (≈11 h desde la ejecución).
2. **`rooms` sin documentos raíz.** No hay forma de enumerar salas por API; sólo se pudieron
   sondear IDs conocidos del código. No se descarta una sala histórica no sondeada.
3. **Enumeración de mensajes incompleta:** 15.000 de 44.435 rutas leídas antes del 429; el
   desglose exacto público/privado no quedó cerrado.
4. **3 posts y 14 comentarios OPIN posteriores al 2026-10-16** no están analizados.

---

## 9. MIGRATION_RISKS

1. **≈37.357 mensajes fuera de las 14 salas públicas** sin split exacto entre privados y
   posibles salas desconocidas.
2. **Seis salas con exactamente 205 mensajes** → probable corpus sembrado/copiado; riesgo de
   duplicar contenido al migrar.
3. **18 pares de participantes con más de un `private_chats`** (111 documentos extra) →
   conversaciones duplicadas si se importan todos los documentos.
4. **952 chats sin `status` y `lastMessageAt` sólo en 30** → no se puede usar `lastMessageAt`
   para retención ni para ordenar la migración.
5. **16.224 cuentas anónimas** y **0 emails verificados** → el mapa de identidad Firebase →
   Supabase no puede basarse en email; requiere `firebase_uid` o snapshots.
6. **OPIN con PII:** 25 posts y 3 comentarios con teléfonos; 8 posts sembrados; 18 comentarios
   huérfanos. Redactar y descartar `likedBy`/`reactions` antes de importar.
7. **Inconsistencia `expiresAt` vs `isActive`:** 241 posts expirados siguen `isActive: true`.
8. **Subcolecciones huérfanas:** `rooms/*/messages` sin documento padre; un proceso que
   reconstruya `rooms` podría alterar la visibilidad de esas subcolecciones.
9. **Storage con rutas que codifican UID** (`chat_media/rooms/<uid>/`,
   `chat_media/private/<uid>/`): la migración debe reescribir rutas y firmar URLs.
10. **66.535 `analytics_events`:** no son necesarios para continuidad funcional, pero
    inflan cualquier export completo.

---

## 10. Plan de reanudación (cuando la cuota se reinicie)

Ejecutar en este orden, reutilizando `%TEMP%\chactivo_census`:

1. `runQuery` del collection group `messages` con `select __name__`, cursor por `__name__`,
   páginas de 1.000 hasta agotar 44.435. Persistir cursor en `state_05.json`.
2. Por cada padre `rooms/*` y `private_chats/*`: conteo exacto.
3. Por cada sala: `orderBy('timestamp','desc') limit 200` con `select` de
   `timestamp,userId,senderUid,username,replyTo,media,clientId,_unauthenticated,trace`;
   calcular el timestamp del más antiguo de la ventana y los agregados de autor.
4. Agregados filtrados para anónimos y huérfanos (cruzar contra los 17.742 UIDs de Auth y
   los IDs de `users`/`guests`).
5. Lectura live de `opin_posts` (267) y `opin_comments` (476) para reemplazar el baseline.
6. Enumerar `users` (1.494 IDs) y `guests` (12.199 IDs) para el cruce de perfiles.
7. Cruzar `media[].path` de mensajes contra el listado de Storage (791 objetos).

Límite operativo: el plan Spark da **50.000 lecturas/día**. La enumeración completa
(44.435 + 12.199 + 1.494 + 743 ≈ 58.871 lecturas) **no cabe en un solo día**. Debe
ejecutarse en dos ventanas o habilitar facturación. Recomendación: priorizar primero
público + OPIN (≈52.000) y dejar `guests` para la segunda ventana, o usar exportación
administrada de Firestore (fuera del alcance de este gate).

---

## 11. Integridad

```yaml
CODE_CHANGED: "NO"
FIREBASE_CHANGED: "NO"
SUPABASE_CHANGED: "NO"
PRODUCTION_CHANGED: "NO"
DEPLOY: "NO"
FIRESTORE_WRITES: "0"
AUTH_WRITES: "0"
STORAGE_WRITES: "0"
SUPABASE_MUTATIONS: "0"
PII_EXPORTED: "NO"
PRIVATE_CONTENT_PRINTED: "NO"
```

**Stop.** No se migró, importó, borró ni desplegó nada. Se espera decisión del supervisor.
