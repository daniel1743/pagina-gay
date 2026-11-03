# CHACTIVO · CH-01 · A5.1D3 — ATRIBUCIÓN EXACTA DEL RESIDUO FIRESTORE (SOURCEMAP + INITIATOR) Y CUTOVER ACOTADO

```
id:      CHACTIVO_CH01_A5_1D3_SOURCEMAP_INITIATOR_ATTRIBUTION_AND_SCOPED_CUTOVER
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.1D3 — SOURCEMAP INITIATOR ATTRIBUTION + SCOPED CUTOVER
mode:    STRICT_RUNTIME_ATTRIBUTION_THEN_MINIMAL_REPAIR
fecha:   2026-10-19 (local -03:00)
anterior: A5.1D2 -> CH01_A5_1D2_INSTRUMENTATION_BLOCKED
```

> **Resultado en una frase:** el `Listen/channel` residual de `/chat/principal` quedó **atribuido con confianza EXACTA**
> por initiator de red (CDP) + source map: **`src/pages/ChatPage.jsx:2510` → `src/services/opinService.js:781`**
> (`getDocs` sobre `opin_posts`, enriquecimiento OPIN del scoring de match privado). Se clasificó
> **`LEGACY_NON_REQUIRED`** y se añadió **un único guard provider-aware** (`isSupabaseAuthEnabled()`) en ese call-site.
> A/B con el mismo harness: **3 → 0** peticiones Firestore room-scoped. La certificación estricta de **realtime receive
> a nivel de UI** no se reprodujo (comportamiento **idéntico pre-guard**, ajeno al cambio), por lo que **no** se declara
> `PASS` y se emite **`CH01_A5_1D3_PARTIAL`**; la matriz A5 permanece **5/12**.

---

## 1. Preflight

| Comprobación | Valor | Esperado | OK |
|---|---|---|---|
| Proyecto (`package.json.name`) | **chactivo** | chactivo | ✔ |
| Branch / HEAD | `integrar-cambios` · `4634076a547962c3584cf1a09f1ac8c967cacffd` | idénticos | ✔ |
| A5.1 servicio (`supabasePrivateChatService.js`) | `DEEDFDFBB13A5AFE…` | `DEEDFDFB` | ✔ |
| A5.1E `authGuard.js` | `F2F530EA6AE82A3E…` | `F2F530EA` | ✔ |
| Caché Firestore (`node_modules/.vite/deps/firebase_firestore.js`) | `C867ABF8D64EFD71…` | `C867ABF8` | ✔ |
| Marcadores de instrumentación (`__A51D2`, `__A5`, `instrument`) | **0** | 0 | ✔ |
| Migraciones | **39** | 39 | ✔ |
| `public/version.json` (SHA256 / git blob) | `B06E47FE…` / `0bfe216d…` | baseline | ✔ |
| Servidores propios residuales | **0** (sin procesos del repo; 3000/3016/3017/4180/54443 libres) | 0 | ✔ |
| Escritores concurrentes | ninguno | ninguno | ✔ |

> El remoto git es `daniel1743/pagina-gay.git` (nombre histórico del hosting); la identidad de proyecto exigida
> (`package.json.name = chactivo`), branch y HEAD coinciden exactamente con el `RECIPIENT_LOCK`.
> **No se activa `WRONG_WORKTREE` ni `CONFLICT`.**

---

## 2. Build diagnóstico con source maps (paso 2)

| Elemento | Valor |
|---|---|
| Comando | `npx vite build --outDir "$env:TEMP\ch01-a51d3-dist" --emptyOutDir --sourcemap` |
| Env | `VITE_AUTH_PROVIDER=supabase`, `VITE_ENABLE_SUPABASE=true`, `VITE_SUPABASE_URL=https://localhost:54443`, anon key del fixture |
| Config de producto | **no modificada** (`vite.config.js` intacto; sólo override CLI) |
| Salida | `%TEMP%\ch01-a51d3-dist` (fuera del repo), **70 archivos `.map`** |
| Chunks relevantes | `ChatPage-7fe48d59.js` (357 kB), `opinService-08f11a5d.js`, `firebase-vendor-967f0e8d.js`, `App-7f07c2ee.js` |
| Duración | 10 min (terser + sourcemaps) |
| `public/version.json` | reescrito por el plugin y **restaurado byte-exact** (`B06E47FE…` / blob `0bfe216d`) |
| Dependencia Firebase | **intacta** (`C867ABF8…` antes y después) |

---

## 3. Ejecución local y captura de red (pasos 3–4)

- Artefacto servido por `tests/e2e/ch01-a5/lib/static-server.mjs` en `127.0.0.1:4184`; fixture Supabase local `https://localhost:54443`.
- **Firebase NO bloqueado, NO interceptado** (sin `context.route`, sin abort, sin `page.route`).
- Login normal (`/auth`, email+password del fixture) y navegación normal a `/chat/principal`.
- **CDP** (`Network.enable`, `Debugger.enable`, `Runtime.enable`) + `Debugger.setAsyncCallStackDepth: 32` para obtener
  la **cadena asíncrona padre** del initiator (sin esta opción Chrome entrega sólo 5 frames internos de `webchannel`).

| Métrica | Valor |
|---|---|
| `pageErrors` en la sala | **0** |
| `cannot add postgres_changes…` | **0** |
| Peticiones `firestore.googleapis.com` en la sala | **3** (1 conexión WebChannel: POST `RID=…`, GET backchannel, POST) |
| Tipo | `Listen/channel` (lectura Firestore; `getDocs` también usa el stream Listen) |
| Initiator | `type: script`; stack con cadena padre de hasta **118 frames** |

## 4. Resolución por source map (paso 5) — **EXACT**

Frame más fuerte (initiator padre, profundidad 8) → chunk generado → fuente original:

| # | Chunk generado | Gen. línea:col | Frame | Fuente original | Línea:col | Contenido original |
|---|---|---|---|---|---|---|
| 1 | `assets/opinService-08f11a5d.js` | `0:13187` | anon | `src/services/opinService.js` | **781:27** | `const snapshot = await getDocs(query(postsRef, where('userId', 'in', idsChunk)));` |
| 2 | `assets/opinService-08f11a5d.js` | `0:13122` | anon | `src/services/opinService.js` | 779:72 | `const queries = chunkArray(uniqueUserIds, 10).map(async (idsChunk) => {` |
| 3 | `assets/opinService-08f11a5d.js` | `0:13115` | anon | `src/services/opinService.js` | 779:48 | ídem |
| 4 | `assets/opinService-08f11a5d.js` | `0:12805` | `ve` | `src/services/opinService.js` | 768:50 | `export const getOpenOpinIntentsByUserIds = async (userIds = []) => {` |
| 5 | `assets/ChatPage-7fe48d59.js` | `0:251793` | anon | `src/pages/ChatPage.jsx` | **2510:4** | `getOpenOpinIntentsByUserIds(opinCandidateUserIds)` |

- Las 3 peticiones son la **misma** conexión WebChannel; 2 conservan la cadena padre con frames de la app
  (la tercera es el long-poll de reconexión, sin cadena propia).
- **Confianza: `EXACT`** — el frame mapeado *contiene* la creación de la operación Firestore (`getDocs`, línea 781)
  y la cadena llega hasta el `useEffect` que la origina (`ChatPage.jsx:2510`).

---

## 5. Confirmación estática del dueño (paso 6)

| Aspecto | Evidencia |
|---|---|
| Módulo resuelto | `src/pages/ChatPage.jsx` (efecto 2486–2530) + `src/services/opinService.js` |
| Función/componente | componente `ChatPage` (efecto de intenciones OPIN) → `getOpenOpinIntentsByUserIds` |
| Ciclo de montaje | corre sólo si `currentRoom === 'principal'`, sala no hetero, `user.id`, `opinCandidateUserIds.length > 0` y página visible |
| Consumo del resultado | `setActiveOpinIntents` → `opinIntentByUserId` → `privateMatchCandidates` (scoring de sugerencias de match privado, líneas 2532–2660) |
| Guards Supabase existentes | **ninguno** en ese call-site. `useSupabaseOpin()` es `isSupabaseOpinEnabled()`, **fijo `false`** por diseño (OPIN anclado a Firebase) |
| Limpieza / unsubscribe | `getDocs` es one-shot (no hay listener que desuscribir); el efecto usa bandera `cancelled` |
| Dependencia funcional de sala | **A5.1D certificó** render/lectura/envío/recepción/presencia con Firebase bloqueado y 0 errores ⇒ la sala **no depende** de esta lectura |

**Clasificación: `LEGACY_NON_REQUIRED`.** Lectura Firestore **exclusiva de Firebase** (OPIN) usada sólo como señal
opcional de scoring; no es requerida por la funcionalidad de la sala en modo Supabase y no tiene equivalente canónico
Supabase en ese punto (no es `DUPLICATE_OF_SUPABASE`); su resultado **sí** se consume (no es `DEAD_MOUNT`).

---

## 6. Guard único en el call-site (paso 7)

`src/pages/ChatPage.jsx` — **una** condición añadida al `useEffect` del call-site atribuido:

```diff
   useEffect(() => {
+    // A5.1D3 — Las intenciones OPIN son un enriquecimiento legacy exclusivo de
+    // Firebase para el scoring de match privado de la sala. En modo Supabase la
+    // sala no debe abrir un canal Firestore por ellas (`getDocs` → `opin_posts`,
+    // atribuido por initiator + sourcemap); en modo Firebase se conserva igual.
-    if (currentRoom !== 'principal' || isHeteroRoom || !user?.id || opinCandidateUserIds.length === 0) {
+    if (isSupabaseAuthEnabled() || currentRoom !== 'principal' || isHeteroRoom || !user?.id || opinCandidateUserIds.length === 0) {
```

- Predicado: **`isSupabaseAuthEnabled()`** (helper canónico ya importado en el archivo, línea 97).
- Semántica: en Supabase **no se crea** la lectura legacy; en Firebase **no cambia nada** (el predicado es `false`).
- Alcance: **un** call-site; sin tocar `opinService`, sin desactivar Firebase, sin cambios en OPIN, chat canónico,
  notificaciones ni privados. `supabasePrivateChatService.js` (A5.1) y `authGuard.js` (A5.1E) **sin cambios**.

---

## 7. Certificación Public Chat (paso 8) — Firebase **sin** bloquear ni interceptar

Build de certificación **sin sourcemaps** (`%TEMP%\ch01-a51d3-dist-cert`, `SOURCE_MAPS_IN_DIST=0`), mismo fixture.

| Requisito | Pre-guard (dist diagnóstico) | Post-guard (certificación) |
|---|---|---|
| room render | PASS | **PASS** |
| Supabase read (`GET /rest/v1/messages`) | PASS | **PASS** |
| Supabase presence (`room_presence` + join realtime) | PASS | **PASS** |
| Supabase send (`POST /rest/v1/messages`) | PASS | **PASS** |
| sent message visible | PASS | **PASS** |
| **room-scoped Firestore requests** | **3** | **0** |
| `pageErrors` | 0 | **0** |
| `cannot add postgres_changes…` | 0 | **0** |
| realtime receive (transporte) | INSERT entregado + hidratación `GET /rest/v1/messages?id=eq…` | **PASS** |
| realtime receive (UI sin recargar) | **no reproducido** | **no reproducido** |

**Definición de cero:** 0 significa que el producto **no inició** la petición; no se abortó, bloqueó ni interceptó nada.

**Hallazgo honesto (fuera de alcance):** al insertar un mensaje remoto por REST, el canal
`realtime:supabase:room:principal:messages` entrega el `postgres_changes` y el cliente hidrata el mensaje
(`GET /rest/v1/messages`), pero la lista visible no se actualiza hasta recargar. Este comportamiento es **idéntico
antes y después del guard** (misma corrida, mismo harness), por lo que **no es una regresión de A5.1D3**; corregirlo
exigiría tocar el chat canónico Supabase (prohibido en esta fase). Por eso **no** se declara `realtime receive PASS`
a nivel UI ni el `PASS` global.

---

## 8. Preservación de OPIN (paso 9)

`/opin` con Supabase, sin bloqueo, misma ventana de 10 s. El conteo **bruto** de HTTP Firestore varía por long-polling
(19–45 en corridas repetidas), así que la comparación válida es **estructural**:

| Métrica estructural | Pre-guard | Post-guard |
|---|---|---|
| Aperturas de `Listen/channel` (POST `RID=…`) | **1** | **1** |
| Aperturas de `Write/channel` (POST `RID=…`) | **3** | **3** |
| `gsessionid` distintas | **8** | **8** |
| `pageErrors` | **0** | **0** |
| Feed OPIN renderizado | PASS (38 365 chars) | PASS (38 365 chars) |

**OPIN: UNCHANGED.** El guard vive en `ChatPage`; `/opin` no monta `ChatPage`, por lo que su ruta Firestore no cambia
(confirmado además por M3, que sí la rompe).

---

## 9. Preservación de modo Firebase (paso 10)

- Implementación Firebase original **intacta** (`opinService.getOpenOpinIntentsByUserIds` no se modificó).
- El guard es **exclusivamente** de proveedor: `isSupabaseAuthEnabled()` es `false` cuando `VITE_AUTH_PROVIDER != supabase`
  ⇒ en modo Firebase la condición evalúa igual que antes y el listener/lectura se ejecuta.
- No se retiró SDK, ni imports, ni ningún camino global. `firebase_firestore.js` sigue con hash `C867ABF8…`.

---

## 10. Mutation teeth (paso 11) — **5/5 CAUGHT**

Protocolo aplicado a cada mutante: `apply → build → detector → restore → verify SHA`. Ninguna mutación queda aplicada.

| # | Mutación | Build | Detector observado | Resultado esperado | Veredicto |
|---|---|---|---|---|---|
| **M1** | eliminar el guard nuevo de Supabase | `BUILD_EXIT=0` | room Firestore **3** (cert exige 0) | certificación room-Firestore FAILS | **CAUGHT** |
| **M2** | invertir el predicado (`!isSupabaseAuthEnabled()`) | `BUILD_EXIT=0` | room Firestore **3** en modo Supabase | contrato de preservación de proveedor FAILS | **CAUGHT** |
| **M3** | `isSupabaseOpinEnabled() => isSupabaseAuthEnabled()` | `BUILD_EXIT=0` | OPIN: `Listen` opens **0**, `Write` opens **0**, total **0** (baseline 1/3) | preservación OPIN FAILS | **CAUGHT** |
| **M4** | `getRoomMessages` devuelve `[]` | `BUILD_EXIT=0` | `supabaseRead: false` | certificación funcional Public Chat FAILS | **CAUGHT** |
| **M5** | `sendMessage` deshabilitado | `BUILD_EXIT=0` | `supabaseWrite: false` (sin `POST /rest/v1/messages`) | certificación de envío FAILS | **CAUGHT** |

**Restauración byte-exact (verificada por SHA-256):**

```
src/pages/ChatPage.jsx              E3A0997E7C0DAFE66B484D6C8267545124D40F8482EE3C5AA01DFEA017B159E4  (guard A5.1D3)
src/config/supabase.js              17553E476BEAD84CD53A023AA466DF7D0F8EC83CF0D93EBAB4C0621BFB8365AC
src/services/supabaseChatService.js 8D14E8737F9DE692B26B859FC702F314907F9A7AAB108A6463145F06114A2A61
mutation_markers                    0
```

> **Nota de recuperación (M4):** el build M4 terminó correctamente (`BUILD_EXIT=0`, `built in 5m 39s`,
> `VERSION_SHA=B06E47FE…`, `DONE=true`). Lo que se agotó fue la **ventana de sondeo** del operador (límite de 30 s por
> comando), no el build: clasificación `MONITOR_TIMEOUT`, **no** `BUILD_HANG`. El mutante se restauró desde su backup y
> se verificó SHA antes de continuar. Ningún proceso ajeno fue terminado.

---

## 11. Regresión (paso 12)

| Suite | Resultado |
|---|---|
| A5.1 Realtime lifecycle (`realtime-notification-registry`) | **10/10 PASS** |
| A5.1C Harness contract (`a5-harness-contract`) | **3/3 PASS** |
| A5.1E Protected route (`protected-route-contract`) | **10/10 PASS** |
| A5.1F Send contract (`public-chat-send-contract`) | **3/3 PASS** |
| Default suite (7 archivos) | **70/70 PASS** |
| Supabase suite (mismos 7 archivos, `VITE_AUTH_PROVIDER=supabase`) | **70/70 PASS** |
| Build Supabase | **PASS** (`BUILD_EXIT=0`, `SOURCE_MAPS_IN_DIST=0`) |
| `cannot add postgres_changes…` | **0** |

---

## 12. Matriz A5 (paso 13)

| Dominio | Antes (A5.1F/A5.1D2) | A5.1D3 | Motivo |
|---|---|---|---|
| **Public chat** | PARTIAL | **PARTIAL** | render/lectura/envío/presencia y **0 Firestore** ✔; `realtime receive` a nivel **UI** no certificado (fallo pre-existente, idéntico pre-guard) |
| Resto | — | **sin cambios** | sin cambios de producto fuera del guard |
| **Matriz global** | 5/12 | **5/12** | el gate `Public_Chat_PASS` exige `receive`; esa comprobación concreta no se cumplió |

**6/12 no se declara**: la regla de la fase exige `receive → PASS` para cerrar Public Chat, y la actualización de la
lista visible sin recargar **no se reprodujo** en este entorno ni antes ni después del guard.

---

## 13. Reparación de exactitud del harness (test-only, divulgada)

Durante la certificación se detectaron **4 `pageError`** (`Cannot read properties of undefined (reading 'toLocaleLowerCase')`)
en `@supabase/realtime-js@2.112.4` (`_updateFilterMessage → binding.event` / `payload.data.type`). Causa: el **fixture**
de A5 emitía `data.eventType` (forma antigua) y un frame por binding, incluyendo `ids` de bindings de otro evento.
Corrección **sólo en el harness** (`tests/e2e/ch01-a5/lib/fixture-supabase.mjs`):

1. `data.type` con el tipo real (`INSERT/UPDATE/DELETE`) además de `eventType`.
2. Un único frame por canal y fila, con `ids` sólo de los bindings cuyo `event` y filtro aplican (semántica real).

Efectos medidos: `pageErrors` 4 → **0**; el cliente pasó a hidratar el mensaje remoto (`GET /rest/v1/messages`).
**No se modificó producto** por esta causa; el guard de A5.1D3 es independiente y no interviene en este camino.

---

## 14. Limpieza de diagnóstico (paso 14)

| Requisito | Resultado |
|---|---|
| Builds de diagnóstico eliminados | ✔ `%TEMP%\ch01-a51d3-dist*` (7 directorios) **eliminados** |
| Sourcemaps fuera de la salida de producto | ✔ `dist/` del repo: **0 archivos `.map`**; build de certificación **sin** `--sourcemap` |
| Dependencia Firebase intacta | ✔ `C867ABF8D64EFD71…` (antes/después) |
| Caché de dependencias Vite intacta | ✔ sin escrituras; 0 marcadores |
| Servidores temporales detenidos | ✔ 0 procesos `node` del frente |
| Puertos libres | ✔ 4180–4195 y 54443 sin listeners |
| Evidencia conservada | `%TEMP%\ch01-a51d3-*.json` / `*.log` (fuera del repo) |

---

## 15. Integridad final (paso 15)

```
A5.1  supabasePrivateChatService.js   DEEDFDFBB13A5AFE17AA7F174E089B27FB86E9D362CCBA45585E8FBEF6309B9C   (unchanged)
A5.1E authGuard.js                    F2F530EA6AE82A3EDF119DDDCCD1F4E48143550C67E452CF428EB5A31460B7A1   (unchanged)
A5.1D3 ChatPage.jsx                   E3A0997E7C0DAFE66B484D6C8267545124D40F8482EE3C5AA01DFEA017B159E4   (único cambio de producto)
firebase_firestore.js (vite cache)    C867ABF8D64EFD7166A3E34FC1C86255B1C8C2B05BCD5EB8B12C332594DD2802   (unchanged)
public/version.json                   B06E47FE… / blob 0bfe216d…                                          (restaurado)
migraciones                           39                                                                   (sin cambios)
schema_changes = 0 · OPIN_changes = 0 · remote_writes = 0 · production_writes = 0
commits = 0 · pushes = 0 · deploys = 0
```

**Cambios de producto de esta fase:** exactamente **uno** — la condición del `useEffect` en `ChatPage.jsx:2491`
(comentario + predicado). **Cambios de test:** el fixture del harness (§13). Nada más.

---

## 16. Veredicto final

```
CH01_A5_1D3_PARTIAL
```

**Lo probado (runtime + source map):**
1. El residuo Firestore de `/chat/principal` tiene **dueño exacto**: `ChatPage.jsx:2510` → `opinService.js:781`
   (`getDocs` sobre `opin_posts`), clasificado **`LEGACY_NON_REQUIRED`**.
2. El guard provider-aware **elimina** el tráfico room-scoped: **3 → 0** (A/B mismo harness, Firebase sin bloquear).
3. La sala conserva render, lectura Supabase, envío, presencia, `pageErrors: 0` y `0` errores de `postgres_changes`.
4. OPIN queda **estructuralmente idéntico** (1 `Listen` + 3 `Write` + 8 `gsessionid`); M3 demuestra que el chequeo tiene dientes.
5. Mutaciones **5/5 CAUGHT**; regresión **26/26 + 70/70 + 70/70**; build PASS.

**Lo que impide declarar `PASS`:** el gate `public_chat.receive = PASS` exige que un mensaje remoto aparezca en la lista
visible **sin recargar**; ese comportamiento no se reprodujo y es **idéntico con y sin el guard** (pre-existente, fuera del
alcance autorizado). Por tanto **A5 = 5/12**.

**Handoff técnico (fase posterior, no autorizada aquí):** investigar la actualización de UI del chat canónico Supabase ante
`postgres_changes` remotos (posible doble montaje de `ChatPage` / re-suscripción y descarte del `publish`), sin tocar
Firebase ni OPIN.

---

## STOP

Fase `CH-01 A5.1D3` finalizada. Sin cambios en Firebase/SDK, sin patch de `node_modules/.vite`, sin cambios de OPIN,
esquema ni migraciones; sin escrituras remotas ni de producción; sin commit, push ni deploy.

Estado emitido (único):

```
CH01_A5_1D3_PARTIAL
```
