# CH-01 · A5.1H — PRIVATE CHAT SUPABASE END-TO-END: REPARACIÓN Y CERTIFICACIÓN

```
id:      CHACTIVO_CH01_A5_1H_PRIVATE_CHAT_SUPABASE_END_TO_END_REPAIR_AND_CERTIFICATION
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.1H — PRIVATE CHAT SUPABASE END-TO-END REPAIR + CERTIFICATION
mode:    AUDIT_ONCE_IMPLEMENT_REPAIR_CERTIFY
fecha:   2026-10-19 (local -03:00)
previo:  A5.1G -> CH01_A5_1G_PASS (A5 = 6/12)
```

> **Resultado en una frase:** el dominio de Chat Privado ya era canónico en Supabase (RPCs, lectura, envío y
> `postgres_changes`), pero el harness no emulaba los RPCs (`{ok:true}`) y además la apertura de privados ejecutaba
> **2 `getDoc` de Firestore sin guard de proveedor**. Se implementaron los RPCs reales en el fixture, se añadió el guard
> provider-aware en `signalPrivateChatOpen` y un reset de estado al cambiar de conversación. Certificación en navegador
> real: abrir, leer, enviar (1 copia), recibir (279 ms, 1 copia), duplicados, aislamiento, cambio+cleanup y
> **0 peticiones Firestore** en todo el flujo privado. `Private Chat = PASS`, **A5 = 7/12**.

---

## 1. Preflight

| Comprobación | Valor | Esperado | OK |
|---|---|---|---|
| Proyecto (`package.json.name`) | **chactivo** | chactivo | ✔ |
| Branch / HEAD | `integrar-cambios` · `4634076a547962c3584cf1a09f1ac8c967cacffd` | idénticos | ✔ |
| A5.1G presente | `supabaseChatService.js` `BD2015CA…`, fixture `CFFD258D…`, receive contract `2EF85A09…` | presentes | ✔ |
| `supabasePrivateChatService.js` (baseline) | `DEEDFDFBB13A5AFE…` | baseline | ✔ |
| `ChatPage.jsx` / `authGuard.js` | `E3A0997E…` / `F2F530EA…` | A5.1D3/A5.1E | ✔ |
| `firebase_firestore.js` (vite cache) | `C867ABF8D64EFD71…` | `C867ABF8` | ✔ |
| Migraciones | **39** | 39 | ✔ |
| Escritores concurrentes en privados | ninguno | ninguno | ✔ |

**No se activa `CH01_A5_1H_CONFLICT`.**

---

## 2. Pipeline exacto del chat privado (clasificación)

| Frontera | Implementación | Clasificación |
|---|---|---|
| Entrada desde la sala | botón `aria-label="Abrir chat privado con <user>"` → `ChatPage.handlePrivateChatRequest` → `openOrCreatePrivateChatWithTarget` | `SUPABASE_CANONICAL` |
| Resolución de conversación | `getOrCreatePrivateChat` → `rpc('get_or_create_direct_conversation')` | `SUPABASE_CANONICAL` |
| Lectura inicial | `subscribeToPrivateChatMessages` → `fetchMessages` (`private_messages` + `profiles` + `private_message_receipts`) | `SUPABASE_CANONICAL` |
| Envío | `sendRichPrivateChatMessage` → `rpc('send_private_message')` con `client_id` | `SUPABASE_CANONICAL` |
| Render optimista | `optimisticMessages` + `clientId` en `messages` (dedupe `client:<id>`) | `SUPABASE_CANONICAL` |
| Realtime | canal `private-chat:<chatId>:messages`, `postgres_changes` `table=private_messages` `filter=conversation_id=eq.<chatId>` | `SUPABASE_CANONICAL` |
| Recepción remota | hidratación por id + `fetchMembers` + receipts → `mapMessage` → `publish` | `SUPABASE_CANONICAL` |
| Cambio de conversación | nueva ventana (`key=chatId`) + efecto por `chatId`; minimize → unsubscribe | `SUPABASE_CANONICAL` (con defecto de estado, ver §3) |
| Cleanup | `return () => { active = false; client.removeChannel(channel); }` | `SUPABASE_CANONICAL` |
| Señal de apertura | `socialService.signalPrivateChatOpen` → **Firebase `getDoc` ×2** sin guard | **`LEGACY_FIREBASE_NON_REQUIRED` → reparado** |
| Fidelidad del harness | RPCs privados devolvían `{ok:true}` (sin `conversation_id`/`message_id`) | **`BROKEN` (harness) → reparado** |

---

## 3. Identidad y aislamiento de participantes

| Comprobación | Resultado |
|---|---|
| Identidad determinista de conversación | RPC `get_or_create_direct_conversation` reutiliza la existente (`c0000001…` SELF↔OTHER) y crea una nueva para SELF↔THIRD |
| Identidad del actor | `assertActor` + sesión Supabase (el RPC usa el `sub` del token) |
| Participante resuelto | `fetchMembers` + `profiles` (A5 Otro / A5 Tercero) |
| Cambio B → C | **PASS** con reset de estado (ver §8) |
| Fuga B→C | **0** (ni propios, ni remotos, ni semilla) |
| Colisión de claves | sin colisión: una conversación por par de usuarios |

**Sin `SECURITY_BLOCKER`.**

---

## 4. Lectura inicial

| Comprobación | Resultado |
|---|---|
| Apertura real de conversación | `rpc:get_or_create_direct_conversation` + `GET /rest/v1/private_messages?conversation_id=eq.c0000001…` |
| Mensaje semilla visible | **PASS** (`Mensaje privado fixture`) |
| Sólo mensajes de la conversación | **PASS** (filtro `conversation_id`) |
| Orden cronológico | **PASS** (`order by created_at` + `timestampMs`) |
| Duplicados | **0** |
| Conversación vacía (C) | estado vacío veraz: sin mensajes previos, sin spinner colgado |

---

## 5. Envío privado

| Comprobación | Resultado |
|---|---|
| RPC canónico | `rpc:send_private_message` ✔ |
| Escritura en `private_messages` | **PASS** |
| Mensaje visible en la conversación | **PASS** |
| Copias visibles tras el eco de Realtime | **1** (`client_id` correlaciona optimista/real) |
| Error de envío | no deja estado exitoso falso (el optimista se retira por `client_id`) |
| A5.1G `normalizeMessage` | el servicio privado **ya** mapeaba `clientId: row.client_id`; sin cambios |

---

## 6. Recepción en tiempo real

| Métrica | Valor |
|---|---|
| `postgres_changes` | recibido en `realtime:private-chat:<chatId>:messages` |
| Hidratación canónica | `GET /rest/v1/private_messages?id=eq.<messageId>` |
| Visible sin recarga | **SÍ** |
| Transporte → UI | **279 ms** |
| Inserciones visibles | **1** |
| `pageErrors` / rechazos | **0 / 0** |

Sin reload, sin polling, sin segundo store.

---

## 7. Aislamiento de conversación

| Escenario | Resultado |
|---|---|
| Evento de la conversación montada | **visible** |
| Evento de otra conversación privada | **no visible** |
| Evento de la sala pública `principal` | **no visible dentro del privado** |
| Entrega duplicada del mismo `id` | **visibleCount = 1** |
| Evento de B con C montada (B minimizada) | **no visible en C** |

---

## 8. Cambio de conversación y cleanup

| Comprobación | Resultado |
|---|---|
| Minimizar B | **PASS** (contenido oculto; suscripción liberada por `isMinimized`) |
| Abrir C (SELF↔THIRD) | **PASS** (conversación nueva y distinta) |
| Fuga de mensajes de B en C | **0** |
| Estado vacío de C | **PASS** |
| Evento para C | **visible 1** (581 ms) |
| Evento viejo para B | **no contamina C** |
| Cerrar ventana | **PASS** — `phx_leave` ×2 en topics `private-chat` |
| Errores / rechazos al salir | **0 / 0** |

**Defecto de producto corregido:** `PrivateChatWindowV2` no limpiaba `recentMessages`/`olderMessages` al cambiar
`chatId` (fuga potencial de la conversación anterior y marcado de leídos cruzado). Se añadió el reset por `chatId`.

---

## 9. Dependencia de Firebase (privados)

Firebase **sin bloquear ni interceptar**, por dominio:

| Ventana | Peticiones `firestore.googleapis.com` |
|---|---|
| Sala pública (`/chat/principal`) | **0** |
| Abrir privado (B) | **0** (antes: **3**) |
| Enviar / recibir / duplicar / aislar | **0** |
| Cambio B→C y evento viejo | **0** |
| **Total privados** | **0** |

**Dueño exacto del residuo:** `socialService.signalPrivateChatOpen` ejecutaba `getDoc(doc(db,'users',…))` y
`getDoc(doc(db,'private_chats',chatId))` **antes** del early-return de coste, sin comprobar proveedor. En Supabase abría
el canal Firestore (3 peticiones) y fallaba con `private_chat_open_signal_failed` (`authUid: null`).
**Reparación:** `if (useSupabasePrivateChat()) return supabasePrivateChatService.signalPrivateChatOpen();`.
OPIN conserva su ruta Firebase sin cambios.

---

## 10. Fidelidad del harness

| Frontera | Antes | Ahora |
|---|---|---|
| `get_or_create_direct_conversation` | `{ok:true}` → `CONVERSATION_CREATE_FAILED` | busca/crea conversación + miembros; `{conversation_id, created}` |
| `send_private_message` | `{ok:true}` → `MESSAGE_INSERT_FAILED` | inserta en `private_messages` (con `client_id`), actualiza conversación y **broadcast** `INSERT` |
| `mark_private_message_receipts` | `{ok:true}` | upsert real de receipts |
| `mark_private_conversation_read` | `{ok:true}` | actualiza `last_read_at` |
| Presencia de A5 Tercero | ausente | añadida a `room_presence` (permite B→C) |
| Wire de Realtime | corregido en A5.1G (`columns`/`record`) | sin regresión |

Correcciones **test-only** en `tests/e2e/ch01-a5/lib/`; no tocan producto.


---

## 11. Mutation teeth (paso 10) — **6/6 CAUGHT**

Protocolo: `apply → build → detector → restore → verify SHA`.

| # | Mutación | Detector | Observado | Veredicto |
|---|---|---|---|---|
| **M1** | quitar `publish()` del handler de mensajes privados | receive privado | `receive.visible=false`, `visibleCount=0` | **CAUGHT** |
| **M2** | quitar el filtro `conversation_id` del canal | aislamiento de conversación | `foreignConversationVisible=true` y `oldBLeakedIntoC=true` | **CAUGHT** |
| **M3** | quitar el dedupe por id | contrato del servicio | `1 failed / 4` (baseline 4/4) | **CAUGHT (contract-level)** |
| **M4** | romper `clientId` (`row.client_id → null`) | duplicado del eco propio | `send.visibleCount=2` (baseline 1) | **CAUGHT** |
| **M5** | no liberar la suscripción en el cleanup | cleanup/switch | `cleanup.privateLeaves=0` (baseline 2) | **CAUGHT** |
| **M6** | quitar el guard provider-aware de `signalPrivateChatOpen` | Firestore-zero de privados | `firestorePrivateRequests=3` + `private_chat_open_signal_failed` | **CAUGHT** |

**Notas de honestidad:**

- **M5 (primer intento):** el ancla `return () => { … removeChannel … }` aparece **3 veces** en el servicio (mensajes,
  typing, inbox). El mutador rechazó la ambigüedad (`ANCHOR_HITS_3`, exit 3, sin escribir nada) y se refinó el ancla con
  el contexto `.subscribe();`. Clasificación: **`MUTATION_ANCHOR_AMBIGUOUS`**, no defecto de producto.
- **M3:** el detector correcto es el contrato de servicio (la UI tiene una segunda capa de dedupe por `clientId`/`id`, que
  A5.1H conserva). Se reporta como CAUGHT a nivel contrato, sin inflar el resultado UI.
- Restauración byte-exact verificada: `supabasePrivateChatService.js` `DEEDFDFB…`, `socialService.js` `46D8B259…`,
  `PrivateChatWindowV2.jsx` `A93D990A…`, 0 marcadores `MUTATION` en el árbol.

---

## 12. Regresión (paso 11)

| Suite | Resultado |
|---|---|
| A5.1 Realtime lifecycle (`realtime-notification-registry`) | **10/10 PASS** |
| A5.1C Harness contract | **3/3 PASS** |
| A5.1E Protected route | **10/10 PASS** |
| A5.1F Public Chat send contract | **3/3 PASS** |
| A5.1G Public Chat receive contract | **5/5 PASS** |
| **A5.1H Private Chat contract (nuevo)** | **4/4 PASS** |
| Default suite (7 archivos) | **70/70 PASS** |
| Supabase suite (7 archivos, `VITE_AUTH_PROVIDER=supabase`) | **70/70 PASS** |
| Build de producción (Supabase) | **PASS** (`BUILD_EXIT=0`, 0 sourcemaps) |
| **Public Chat A5.1G runtime (regresión)** | **PASS** — receive 331 ms, 1 copia, Firestore sala **0**, `pageErrors` 0 |
| OPIN | **preservado** (archivos con mtime previo a la fase; sin cambios) |
| Errores de runtime nuevos | **0** |

Nuevo contrato: `tests/private-chat-supabase-contract.test.js` fija filtro `conversation_id`, hidratación por id, dedupe,
`client_id`, reset de estado por `chatId` y el guard de `signalPrivateChatOpen`.

---

## 13. Certificación en navegador real (paso 12)

Build `%TEMP%\ch01-a51h-dist2` (post-fix, sin sourcemaps), Firebase **sin bloquear ni interceptar**.

| Requisito | Resultado | Evidencia |
|---|---|---|
| conversation opens | **PASS** | RPC `get_or_create_direct_conversation` + ventana |
| messages read | **PASS** | `GET /rest/v1/private_messages?conversation_id=eq.c0000001…` |
| send succeeds | **PASS** | `rpc:send_private_message` |
| sent message visible once | **PASS** | `visibleCount=1` |
| remote message appears without reload | **PASS** | 279 ms, `visibleCount=1`, hidratación por id |
| duplicates prevented | **PASS** | 1 copia con entrega doble del mismo id |
| conversation isolation | **PASS** | conversación ajena y sala pública no visibles en el privado |
| switch cleanup | **PASS** | B minimizada/oculta, C distinta, sin fuga, `phx_leave` ×2 |
| private-chat Firestore non-required | **PASS** | **0** peticiones en todo el flujo privado |
| `pageErrors` | **0** | — |
| `cannot add postgres_changes…` | **0** | — |

```
Private Chat = PASS
```

---

## 14. Integridad (paso integrity)

```
supabasePrivateChatService.js        DEEDFDFBB13A5AFE17AA7F174E089B27FB86E9D362CCBA45585E8FBEF6309B9C  (sin cambios; baseline A5.1)
socialService.js                     46D8B259DAD28D11B6270A0099E76DA093FE486627F1DF6AF130140CF9F00491  (guard A5.1H)
PrivateChatWindowV2.jsx              A93D990A7F4ABFAA054FD3D29746353FB3BF2A77EBC5BAD24F80AC99652DE613  (reset por chatId)
supabaseChatService.js               BD2015CACDA2A31A0EF1EEB2B205FDDB44E7CEEB4E85719C1B69BE9BEC80A92D  (A5.1G; unchanged)
ChatPage.jsx                         E3A0997E7C0DAFE66B484D6C8267545124D40F8482EE3C5AA01DFEA017B159E4  (A5.1D3; unchanged)
authGuard.js                         F2F530EA6AE82A3EDF119DDDCCD1F4E48143550C67E452CF428EB5A31460B7A1  (unchanged)
firebase_firestore.js (vite cache)   C867ABF8D64EFD7166A3E34FC1C86255B1C8C2B05BCD5EB8B12C332594DD2802  (unchanged)
public/version.json                  B06E47FE… / blob 0bfe216d…                                         (restaurado)
migraciones                          39                                                                  (sin cambios)
```

```
schema_changes = 0 · migrations_changed = 0 · RLS_changes = 0 · RPC_changes = 0
OPIN_changes = 0 · Firebase_SDK_changes = 0 · node_modules_changes = 0
production_writes = 0 · commits = 0 · pushes = 0 · deploys = 0
mutation_markers = 0 · diagnostic_builds_removed = true · ports_free = true
HEAD = 4634076a547962c3584cf1a09f1ac8c967cacffd (sin cambios)
```

**Archivos tocados en la fase:**

| Archivo | Tipo | Cambio |
|---|---|---|
| `src/services/socialService.js` | producto | guard provider-aware en `signalPrivateChatOpen` |
| `src/components/chat/PrivateChatWindowV2.jsx` | producto | reset de mensajes/cursor al cambiar `chatId` |
| `tests/e2e/ch01-a5/lib/fixture-supabase.mjs` | harness | RPCs privados reales (get-or-create, send, receipts, read) |
| `tests/e2e/ch01-a5/lib/fixture-store.mjs` | harness | presencia de A5 Tercero |
| `tests/private-chat-supabase-contract.test.js` | test nuevo | contrato privado (4 tests) |
| `CH01_A5_1H_PRIVATE_CHAT_SUPABASE_CERTIFICATION_REPORT.md` | informe | este documento |

Sin esquema, sin migraciones, sin RLS/RPC, sin OPIN, sin SDK, sin `node_modules`, sin producción.

---

## 15. Matriz A5 final

| Dominio | Antes (A5.1G) | A5.1H |
|---|---|---|
| Public Chat | PASS | **PASS** (regresión 331 ms, Firestore 0) |
| **Private Chat** | (no certificado) | **PASS** |
| Auth / Profiles / Presence / Media / Notifications / Events / Rewards / Forum / Verification / Analytics | PASS (5 dominios de la matriz) | **sin cambios** |
| **Matriz global** | 6/12 | **7/12** |

---

## 16. Veredicto final

```
CH01_A5_1H_PASS
```

**Logros verificados en navegador real:**

1. El chat privado completo funciona sobre Supabase: abrir conversación, leer, enviar, recibir por `postgres_changes` y
   cambiar de conversación, con **una sola copia** por mensaje y **sin recargar**.
2. El aislamiento entre conversaciones se certificó (conversación ajena, sala pública y evento viejo de B fuera de C).
3. El cleanup libera las suscripciones (`phx_leave` ×2) sin errores ni rechazos.
4. **Firestore = 0** en todo el flujo privado; el residuo provenía de `signalPrivateChatOpen` y quedó cerrado con un
   guard de proveedor.
5. El harness dejó de ser un falso bloqueo: emula los RPCs reales y el wire real de Realtime.
6. Public Chat (A5.1G) y OPIN permanecen intactos; mutaciones **6/6 CAUGHT**; regresión **35/35 + 70/70 + 70/70 + build**.

**Clasificaciones de fallo no aplicadas:** sin `SECURITY_BLOCKER`, sin `CH01_A5_1H_CONFLICT`, sin dependencia Firebase
requerida para privados.

---

## STOP

Fase `CH-01 A5.1H` finalizada. Sin producción, sin cambios de esquema/migraciones/RLS/RPC, sin cambios en OPIN, sin
cambios en el SDK de Firebase, sin parches a `node_modules`, sin commit, push ni deploy.

Estado emitido (único):

```
CH01_A5_1H_PASS
```

