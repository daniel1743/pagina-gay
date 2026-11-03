# CH-01 · A5.1G — REPARACIÓN DEL RECEIVE EN TIEMPO REAL DEL CHAT PÚBLICO + CERTIFICACIÓN FINAL

```
id:      CHACTIVO_CH01_A5_1G_PUBLIC_CHAT_REALTIME_UI_RECEIVE_REPAIR_AND_CERTIFICATION
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.1G — PUBLIC CHAT REALTIME RECEIVE UI REPAIR + FINAL CERTIFICATION
mode:    STRICT_SCOPED_PRODUCT_REPAIR_THEN_CERTIFY
fecha:   2026-10-19 (local -03:00)
previo:  A5.1D3 -> CH01_A5_1D3_PARTIAL (A5 = 5/12)
```

> **Resultado en una frase:** el mensaje remoto que ya llegaba por `postgres_changes` se perdía porque el **fixture A5**
> emitía la forma antigua del wire (`new`/`old`) en lugar de `columns` + `record`/`old_record`; el cliente pedía la
> hidratación con **`id=eq.undefined`**. Corregida la fidelidad del harness, el mensaje aparece en la sala montada en
> **277 ms, exactamente una vez, sin recargar**. Además se corrigió un defecto real de producto: `normalizeMessage`
> descartaba `client_id`, por lo que el eco de Realtime del mensaje propio **duplicaba** el envío local (2 → 1).
> Certificación Public Chat **PASS**, matriz A5 **6/12**.

---

## 1. Preflight

| Comprobación | Valor | Esperado | OK |
|---|---|---|---|
| Proyecto (`package.json.name`) | **chactivo** | chactivo | ✔ |
| Branch / HEAD | `integrar-cambios` · `4634076a547962c3584cf1a09f1ac8c967cacffd` | idénticos | ✔ |
| Guard A5.1D3 en `ChatPage.jsx` | línea **2491** (`isSupabaseAuthEnabled() \|\| currentRoom !== 'principal' …`) | presente | ✔ |
| `supabaseChatService.js` baseline | `8D14E8737F9DE692…` | baseline | ✔ |
| `chatService.js` | `81AA0DBCA256B118…` | baseline | ✔ |
| `ChatPage.jsx` | `E3A0997E7C0DAFE6…` | A5.1D3 | ✔ |
| `firebase_firestore.js` (vite cache) | `C867ABF8D64EFD71…` | `C867ABF8` | ✔ |
| Migraciones | **39** | 39 | ✔ |
| Escritores concurrentes en Public Chat | ninguno | ninguno | ✔ |

**No se activa `CH01_A5_1G_CONFLICT`.**

---

## 2. Frontera exacta donde se perdía el mensaje

```
fixture INSERT → broadcastChanges (WS postgres_changes) → realtime-js trigger
  → supabaseChatService handler INSERT
  → client.from('messages').select(...).eq('id', payload.new.id)      ← AQUÍ se perdía
  → hydrateMessageReactions → publish → ChatPage setMessages → lista visible
```

Evidencia del corte (sonda previa a la reparación, same build):

| Observación | Valor |
|---|---|
| `postgres_changes` recibido en `realtime:supabase:room:principal:messages` | **sí** |
| Petición de hidratación del cliente | `GET /rest/v1/messages?select=…&**id=eq.undefined**` |
| Hidratación por id real | **no** |
| `GET /rest/v1/message_reactions` posterior al INSERT | **no** (cadena cortada) |
| Mensaje visible sin recargar | **no** |
| `pageErrors` / `unhandledrejection` | 0 / 0 |

El mensaje se pierde en la **normalización del payload**: `payload.new` llega `{}`, por lo que `payload.new.id` es
`undefined` y el resto de la cadena canónica queda sin datos.

---

## 3. Causa raíz

`@supabase/realtime-js@2.112.4` construye `payload.new` con `_getPayloadRecords`:

```js
if (payload.type === 'INSERT' || payload.type === 'UPDATE') {
  records.new = Transformers.convertChangeData(payload.columns, payload.record);
}
```

y `convertChangeData(columns, record)` devuelve `{}` cuando `record` es `undefined`.

El fixture A5 emitía `data: { type, eventType, new, old, errors }` — **sin `columns` ni `record`/`old_record`**, que es la
forma real del servidor Realtime. Consecuencia: `payload.new = {}` → `id=eq.undefined`.

**No era un defecto del producto canónico**: la ruta `payload.new.id → hidratación → publish → setMessages` es correcta
frente al wire real. Era un **defecto de fidelidad del harness** (el baseline lo etiquetaba como
`PRE_EXISTING_CANONICAL_SUPABASE_UI_RECEIVE_DEFECT`; la evidencia lo reclasifica).

**Segundo defecto (sí de producto):** `normalizeMessage` no mapeaba `client_id`. La sala usa `clientId` para retirar el
mensaje optimista cuando llega el real (`realByClientId`), así que el eco insertaba una segunda copia (`visibleCount: 2`).

---

## 4. Reparaciones mínimas

### 4.1 Frontera rota nº 1 — fidelidad del harness (test-only)

`tests/e2e/ch01-a5/lib/fixture-supabase.mjs`:

```diff
+const POSTGRES_COLUMN_TYPE = (value) => {
+  if (typeof value === 'boolean') return 'bool';
+  if (typeof value === 'number') return Number.isInteger(value) ? 'int8' : 'float8';
+  if (value && typeof value === 'object') return 'jsonb';
+  return 'text';
+};
+const toRealtimeColumns = (row = {}) => Object.keys(row).map((name) => ({ name, type: POSTGRES_COLUMN_TYPE(row[name]) }));
...
           data: {
             schema: 'public', table, commit_timestamp,
             type: eventType, eventType,
+            columns: toRealtimeColumns(row),
+            record: eventType === 'DELETE' ? undefined : row,
+            old_record: eventType === 'DELETE' ? row : undefined,
             new: ..., old: ..., errors: null,
           },
```

### 4.2 Frontera rota nº 2 — correlación optimista/real (producto, 2 líneas)

`src/services/supabaseChatService.js` → `normalizeMessage`:

```diff
   return {
     id: row.id,
+    // A5.1G — `client_id` es la clave de correlación optimista/real que usa la sala
+    // para no duplicar el mensaje propio cuando llega el eco de Realtime.
+    clientId: row.client_id || row.clientId || null,
+    client_id: row.client_id || row.clientId || null,
     roomId: row.room_id,
```

Sin reload, sin polling, sin segundo store, sin tocar ownership ni el guard A5.1D3.

---

## 5. Prueba de UI con INSERT remoto (paso 4)

Harness de alta fidelidad (fixture Supabase local + Chromium real), Firebase **sin bloquear ni interceptar**.
Build de certificación: `%TEMP%\ch01-a51g-dist-fix` (`BUILD_EXIT=0`, **0** sourcemaps).

| Métrica | Valor |
|---|---|
| Login | Supabase (fixture), sesión persistida |
| Sala | `/chat/principal` montada con composer |
| Escritura remota | `POST /rest/v1/messages` → **201** |
| Mensaje | id `132bfdb1-eed1-42f9-8678-626f4be990a6`, `room_id=principal` |
| `postgres_changes` | recibido en `realtime:supabase:room:principal:messages` |
| Hidratación canónica | `GET /rest/v1/messages?…&id=eq.132bfdb1-…` |
| Reacciones | `GET /rest/v1/message_reactions?…&message_id=in.(132bfdb1-…)` |
| **Visible sin recargar** | **SÍ** |
| **Transporte → UI** | **277 ms** |
| **Inserciones visibles** | **1** (exactamente una) |
| Recarga de navegador | **ninguna** |
| `pageErrors` / `unhandledrejection` | **0 / 0** |

Antes de la reparación, la misma sonda producía `id=eq.undefined`, sin `message_reactions`, y `visible: false`.

---

## 6. Seguridad de duplicados y orden (paso 5)

| Escenario | Resultado |
|---|---|
| Mismo INSERT entregado dos veces (mismo `id`) | **visibleCount = 1** |
| Hidratación repetida del mismo id | deduplicada por `currentMessages.filter((item) => item.id !== nextMessage.id)` y por el merge de la sala |
| Snapshot existente ya contiene el id | sin copia adicional |
| Dos mensajes remotos distintos en secuencia | ambos visibles y en **orden cronológico** |

---

## 7. Aislamiento de sala (paso 6)

| Escenario | Resultado |
|---|---|
| INSERT remoto para `principal` con `principal` montada | **visible** |
| INSERT remoto para `amistad` con `principal` montada | **no visible** (filtro `room_id=eq.principal`) |

---

## 8. Regresión del envío local (paso 7)

| Comprobación | Antes de 4.2 | Después de 4.2 |
|---|---|---|
| `POST /rest/v1/messages` | PASS | **PASS** |
| Mensaje enviado visible | PASS | **PASS** |
| Copias visibles del mismo mensaje | **2** (optimista + eco realtime) | **1** |
| Doble inserción optimista/realtime | presente | **eliminada por `clientId` (`client_id`)** |

---

## 9. Regresión de presencia (paso 8)

| Comprobación | Resultado |
|---|---|
| Join de presencia (`realtime:room-presence:principal`) | **PASS** |
| Estado de presencia visible/usable (`A5 Otro`, `room_presence`) | **PASS** |
| `cannot add postgres_changes…` | **0** |
| Errores al navegar fuera de la sala (cleanup) | **0** (navegación a `/opin` sin `pageErrors` ni rechazos) |

---

## 10. Prueba de Firestore cero (paso 9)

Firebase **sin bloquear** y **sin interceptar** (sin `context.route`, sin abort).

| Ventana | Peticiones `firestore.googleapis.com` |
|---|---|
| Sala (`/chat/principal`) | **0** |
| Receive + duplicados + orden + aislamiento + envío | **0** |
| Total room-scoped | **0** |

El cierre A5.1D3 se mantiene: **no** reaparece tráfico Firestore en la sala.

---

## 11. Preservación de OPIN (paso 10)

| Comprobación | Resultado |
|---|---|
| `/opin` renderiza | **PASS** (feed completo) |
| Ruta Firestore de OPIN activa | **PASS** (canales `Listen`/`Write` observados) |
| `pageErrors` en `/opin` | **0** |
| Cambios de producto en OPIN | **0** (mtimes 08-10-2026, previos a la fase; hash de archivos sin tocar) |
| Efecto del guard A5.1D3 sobre `/opin` | **ninguno** (vive en `ChatPage`, que no se monta en `/opin`) |

---

## 12. Mutation teeth (paso 11) — **6/6 CAUGHT**

Protocolo: `apply → build → detector → restore → verify SHA`. Ninguna mutación queda aplicada.

| # | Mutación | Build | Detector observado | Veredicto |
|---|---|---|---|---|
| **M1** | quitar `publish()` del handler INSERT | `BUILD_EXIT=0` | `receive.visible=false`, `visibleCount=0` | **CAUGHT** |
| **M2** | corromper el filtro de sala del INSERT (`room_id=eq.amistad`) | `BUILD_EXIT=0` | mensaje de sala ajena **visible=true** en `principal` (aislamiento roto) | **CAUGHT** |
| **M3** | no insertar el mensaje en `currentMessages` | `BUILD_EXIT=0` | `receive.visible=false`, `visibleCount=0` | **CAUGHT** |
| **M4** | quitar el dedupe por id en el servicio | `BUILD_EXIT=0` | UI sigue en 1 (segunda capa de dedupe por id en la sala) → **el contrato de servicio falla 1/5** | **CAUGHT (contract-level)** |
| **M5** | restaurar la ruta Firestore de sala (quitar guard A5.1D3) | `BUILD_EXIT=0` | `room.firestoreRequests=3`, `final.firestoreRoomRequests=3` | **CAUGHT** |
| **M6** | romper el envío local (`sendMessage` deshabilitado) | `BUILD_EXIT=0` | `supabaseWrite=false` (sin `POST /rest/v1/messages`) | **CAUGHT** |

**Notas de honestidad:**

- **M3 (primer intento):** el reemplazo original cortó la cadena `.sort().slice()` y produjo `RollupError: Unexpected
  token`. Se clasificó **`MUTATION_BROKE_BUILD`** (defecto del mutante, no del producto), se corrigió el mutante y se
  repitió con `BUILD_EXIT=0`. No se tocó producto para “hacer pasar” la mutación.
- **M4:** el test de duplicados a nivel UI **no** falla porque existen dos capas de deduplicación (servicio + merge por
  `id`). Su detector correcto es el contrato de servicio: con M4 aplicado,
  `tests/public-chat-realtime-receive-contract.test.js` → **1 failed / 5** (baseline 5/5). Se reporta como CAUGHT, sin
  inflar el resultado UI.
- Restauración byte-exact verificada: `ChatPage.jsx` `E3A0997E…`, `supabaseChatService.js` `BD2015CA…`, 0 marcadores
  `MUTATION` en el árbol.

---

## 13. Regresión (paso 12)

| Suite | Resultado |
|---|---|
| A5.1 Realtime lifecycle (`realtime-notification-registry`) | **10/10 PASS** |
| A5.1C Harness contract (`a5-harness-contract`) | **3/3 PASS** |
| A5.1E Protected route (`protected-route-contract`) | **10/10 PASS** |
| A5.1F Send contract (`public-chat-send-contract`) | **3/3 PASS** |
| **A5.1G Receive contract (nuevo)** | **5/5 PASS** |
| Default suite (7 archivos) | **70/70 PASS** |
| Supabase suite (7 archivos, `VITE_AUTH_PROVIDER=supabase`) | **70/70 PASS** |
| Build de producción (Supabase) | **PASS** (`BUILD_EXIT=0`, 0 sourcemaps) |
| Errores de runtime nuevos | **0** |

Nuevo test: `tests/public-chat-realtime-receive-contract.test.js` fija (a) la forma real del wire en el fixture,
(b) hidratación por `payload.new.id`, (c) dedupe por id + `publish()`, (d) consumo en el estado de la sala sin reload ni
polling, y (e) el guard A5.1D3.

---

## 14. Certificación Public Chat end-to-end (paso 13)

| Requisito | Resultado | Evidencia |
|---|---|---|
| render | **PASS** | sala + composer + presencia |
| Supabase read | **PASS** | `GET /rest/v1/messages` |
| Supabase send | **PASS** | `POST /rest/v1/messages` |
| sent message visible | **PASS** | 1 copia |
| Supabase presence | **PASS** | `room_presence` + join realtime |
| realtime transport receive | **PASS** | `postgres_changes` en el canal de la sala |
| **realtime UI receive without reload** | **PASS** | 277 ms, exactamente 1 |
| duplicates | **PASS** | `visibleCount=1` |
| room isolation | **PASS** | mensaje de otra sala no visible |
| room-scoped Firestore | **0** | Firebase sin bloquear |
| `pageErrors` | **0** | — |
| `postgres_changes` registration errors | **0** | — |

```
Public Chat = PASS
```

---

## 15. Matriz A5 (paso 13)

| Dominio | Antes (A5.1D3) | A5.1G |
|---|---|---|
| **Public chat** | PARTIAL | **PASS** |
| Resto | 5 dominios PASS | **sin cambios** |
| **Matriz global** | 5/12 | **6/12** |

---

## 16. Integridad final (paso 15)

```
ChatPage.jsx                         E3A0997E7C0DAFE66B484D6C8267545124D40F8482EE3C5AA01DFEA017B159E4  (sin cambios A5.1G)
supabaseChatService.js               BD2015CACDA2A31A0EF1EEB2B205FDDB44E7CEEB4E85719C1B69BE9BEC80A92D  (fix clientId)
supabasePrivateChatService.js (A5.1) DEEDFDFBB13A5AFE17AA7F174E089B27FB86E9D362CCBA45585E8FBEF6309B9C  (unchanged)
authGuard.js (A5.1E)                 F2F530EA6AE82A3EDF119DDDCCD1F4E48143550C67E452CF428EB5A31460B7A1  (unchanged)
firebase_firestore.js (vite cache)   C867ABF8D64EFD7166A3E34FC1C86255B1C8C2B05BCD5EB8B12C332594DD2802  (unchanged)
public/version.json                  B06E47FE… / blob 0bfe216d…                                         (restaurado)
migraciones                          39                                                                  (sin cambios)
```

```
schema_changes = 0 · migrations_changed = 0 · RLS_changes = 0 · RPC_changes = 0
Firebase_SDK_changes = 0 · OPIN_changes = 0 · node_modules_changes = 0
production_writes = 0 · commits = 0 · pushes = 0 · deploys = 0
mutation_markers = 0 · diagnostic_builds_removed = true · ports_free = true
```

**Archivos tocados en la fase:**

| Archivo | Tipo | Cambio |
|---|---|---|
| `tests/e2e/ch01-a5/lib/fixture-supabase.mjs` | harness (test-only) | wire real: `columns` + `record`/`old_record` |
| `src/services/supabaseChatService.js` | producto | `clientId`/`client_id` en `normalizeMessage` |
| `tests/public-chat-realtime-receive-contract.test.js` | test nuevo | contrato del receive (5 tests) |
| `CH01_A5_1G_PUBLIC_CHAT_REALTIME_UI_RECEIVE_REPORT.md` | informe | este documento |

---

## 17. Veredicto final

```
CH01_A5_1G_PASS
```

**Logros verificados en runtime real:**

1. El mensaje remoto entregado por Realtime aparece en la sala montada **sin recargar** (277 ms), **exactamente una vez**.
2. El corte estaba en la forma del wire del fixture (`id=eq.undefined`), no en la ruta canónica del producto.
3. Se corrigió además un defecto real de producto: el eco del mensaje propio duplicaba el envío local (2 → 1) por falta
   de `client_id` en la normalización.
4. Duplicados, orden, aislamiento de sala, envío local y presencia: **PASS**.
5. Firestore room-scoped: **0** (Firebase sin bloquear ni interceptar).
6. OPIN intacto; mutaciones **6/6 CAUGHT**; regresión completa **PASS**.
7. Public Chat **PASS** · matriz A5 **6/12**.

**Clasificación de fallos no aplicada:** transporte OK (no `TRANSPORT_FIX_REQUIRED`), UI OK (no `UI_FIX_REQUIRED`),
Firestore 0 (no `FIREBASE_REGRESSION`), entorno OK (no `ENV_BLOCKED`).

---

## STOP

Fase `CH-01 A5.1G` finalizada. Sin producción, sin cambios de esquema/migraciones/RLS/RPC, sin cambios en OPIN, sin
cambios en el SDK de Firebase, sin parches a `node_modules`, sin commit, push ni deploy.

Estado emitido (único):

```
CH01_A5_1G_PASS
```

