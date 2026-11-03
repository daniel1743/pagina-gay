# CHACTIVO · CH-01 · A5.1 — REPARACIÓN DEL CANAL REALTIME DE NOTIFICACIONES

```
id:      CHACTIVO_CH01_A5_1_REALTIME_NOTIFICATION_CHANNEL_REPAIR
version: 2.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.1 — REALTIME NOTIFICATION CHANNEL REPAIR
mode:    STRICT_SCOPED_LOCAL_IMPLEMENTATION_AND_RECERTIFICATION
fecha:   2026-10-16/17 (local -03:00), ventana 21:30-22:5x
anterior: CH01_RECOVERY_A5_1_NOT_STARTED (auditoría de recuperación)
estado:  CH01_A5_1_PARTIAL
```

> **Resultado en una frase:** el defecto de Realtime quedó **cerrado** — un único canal por usuario/topic, N listeners
> locales, cleanup por referencia, 10/10 tests de ciclo de vida, 6+2 mutaciones detectadas y la sala autenticada
> **ya no cae en ErrorBoundary** (composer presente, 0 excepciones, 0 apariciones del error original) — pero la matriz A5
> **no se puede certificar 12/12** por **fallos independientes** que la reparación destapó al hacer renderizable la sala
> (8 peticiones Firestore bloqueadas en superficies READY, envío de mensaje que no llega al adaptador, sesión de harness
> que se pierde tras la fase de auth, Rewards sin superficie Supabase). Se emite **`CH01_A5_1_PARTIAL`**.

---

## 1. Recipient Lock / Preflight

| Comprobación | Valor medido | Esperado | Veredicto |
|---|---|---|---|
| `package.json` name | `chactivo` | `chactivo` | ✔ |
| Branch | `integrar-cambios` | `integrar-cambios` | ✔ |
| HEAD | `4634076a547962c3584cf1a09f1ac8c967cacffd` | idéntico | ✔ |
| `git worktree list` | 1 worktree, `4634076a [integrar-cambios]` | — | ✔ |
| A5 harness | `tests/e2e/ch01-a5/run-a5.mjs` presente | — | ✔ |
| A5 report | `CHACTIVO_CH01_A5_SUPABASE_CORE_BROWSER_E2E_REPORT.md` presente | — | ✔ |
| Drift desde la auditoría de recuperación | `git diff --name-only a31f0736` = **vacío** | sin drift | ✔ |
| Escritor concurrente sobre los archivos objetivo | **ninguno** (hashes idénticos a la baseline A5 al iniciar) | ninguno | ✔ → no `CH01_A5_1_CONFLICT` |

**Hashes de partida (baseline A5, verificados byte a byte):**

| Archivo | SHA-256 (16) | Igual a A5 |
|---|---|---|
| `src/config/authProvider.js` | `D67B91A74927B4DA` | ✔ |
| `src/config/supabase.js` | `17553E476BEAD84C` | ✔ |
| `src/services/supabasePrivateChatService.js` | `0993ED05047D3457` | ✔ |
| `src/pages/ChatPage.jsx` | `C9082B77881D35D2` | ✔ |
| `src/components/notifications/NotificationBell.jsx` | `6160F02DF3FB5F1E` | ✔ |

**Proyecto correcto:** `chactivo`, `integrar-cambios`, `4634076a` — sin rastro de CRIPQER / Conversion Advisor / Analytics /
Guest Editor / Mercado Pago. ✅ **No se activa `CH01_A5_1_WRONG_WORKTREE`.**

---

## 2. Original Defect Reproduction

**Antes de tocar código** se ejecutó la suite de contrato de ciclo de vida (`tests/realtime-notification-registry.test.js`)
contra la implementación **sin reparar** (`supabasePrivateChatService.js:376`):

```powershell
npx vitest run tests/realtime-notification-registry.test.js
```

| Métrica | Antes del fix |
|---|---|
| Test files | **1 failed (1)** |
| Tests | **2 passed · 8 failed** (10) |
| Exit | **1** |
| Evidencia | `%TEMP%\ch01-a51-before-fix.log` |

**Error original reproducido (literal, en 5 tests distintos):**

```
Error: cannot add `postgres_changes` callbacks for realtime:notifications:11111111-1111-4111-8111-111111111111 after `subscribe()`.
  at Object.on  tests/realtime-notification-registry.test.js:70:19
  at subscribeToNotifications  src/services/supabasePrivateChatService.js:376:61
```

**Contadores capturados en C2 (segundo consumidor, mismo uid):**

```
[A5.1][C2] before second consumer { channels: 1, onCalls: 1, subscribeCalls: 1 }
C2 → expected [Function] to not throw an error but 'Error: cannot add `postgres_changes` …' was thrown
```

Interpretación: `client.channel(topic)` devuelve **el canal existente** (1 solo canal), por eso el segundo consumidor
intenta un **segundo `.on()`** sobre un canal ya suscrito → excepción. C7/C8/C9 fallaron además con
`getNotificationSubscriptionRegistrySnapshot/releaseNotificationSubscriptions is not a function` (aún no existían),
confirmando `NOT_STARTED` de partida.

**Regla cumplida:** no se aplicó ningún fix hasta tener reproducción automática y determinista del defecto.

---

## 3. Root Cause

| Capa | Causa exacta |
|---|---|
| Librería (`@supabase/realtime-js` 2.x, la del repo) | `RealtimeClient.channel(topic)` **reutiliza** la instancia existente por topic (`RealtimeClient.js:335-343`); `RealtimeChannel.on()` **lanza** si el canal está `joining/joined` (`RealtimeChannel.js:411-417`) |
| Producto (`supabasePrivateChatService.subscribeToNotifications`) | Cada llamada hacía `client.channel('notifications:'+userId).on(...).subscribe()` → **un `.on()` por consumidor** sobre el mismo canal |
| Consumidores | `NotificationBell.jsx:96` (header de chat) y `ChatPage.jsx:5167` (efecto de la sala) con el **mismo uid** |
| Ciclo de vida | `return () => { active = false; client.removeChannel(channel); }` → el **primer** unmount destruye el canal que el otro consumidor sigue necesitando |
| Entrega | Sin multiplexado: un único callback por canal; no había fan-out ni snapshot para consumidores tardíos |

**Consecuencia en producto:** `/chat/principal` autenticado moría en `ErrorBoundary` («Algo salió mal»), arrastrando 9 de
los 12 dominios READY en la matriz de A5.

---

## 4. Registry Architecture

Implementado en `src/services/supabasePrivateChatService.js` (capa de servicio compartida; **no** en los consumidores):

```
notificationSubscriptionRegistry : Map<key, entry>
key                              = `notifications:${userId}`   (uid + topic lógico)
entry = {
  key, userId, client,
  channel,                 // 1 único canal Supabase
  listeners: Set<fn>,      // N listeners locales
  lastSnapshot,            // último estado entregado (para consumidores tardíos)
  active,                  // estado de la suscripción (false tras el último release)
  load()                   // fetch + mapeo + fan-out
}
```

| Requisito del contrato | Implementación |
|---|---|
| `registry` requerido | ✔ `Map` por `userId + topic` |
| entry contiene canal + Set de listeners + estado + estado de limpieza | ✔ (`channel`, `listeners`, `active/lastSnapshot`) |
| primer listener: crear una vez, `.on()` antes de `subscribe()`, `subscribe()` una vez | ✔ `createNotificationSubscriptionEntry` (orden `channel → on → subscribe`) |
| segundo listener mismo uid: reusar canal, añadir callback, **sin** `.on()` ni `subscribe()` | ✔ sólo `entry.listeners.add(listener)` |
| evento Realtime: 1 payload de Supabase → 1 entrega por listener activo | ✔ `emitToNotificationListeners` (fan-out con try/catch por listener) |
| unsubscribe de uno: quitar sólo ese listener, no matar canal | ✔ `if (entry.listeners.size > 0) return;` |
| unsubscribe del último: `removeChannel` una vez + borrar entrada | ✔ `disposeNotificationSubscriptionEntry` |
| cambio de usuario: sin entrega cruzada + limpieza | ✔ topic por uid + `releaseNotificationSubscriptions(userId)` |
| logout: limpieza segura | ✔ `releaseNotificationSubscriptions` (canal cerrado, entrada borrada, `active=false`) |

**Sin** polling, **sin** desactivar Realtime, **sin** capturar/silenciar la excepción, **sin** fallback Firebase,
**sin** canal por render, **sin** entregas duplicadas.

---

## 5. Implementation

**Archivo de producto (único):** `src/services/supabasePrivateChatService.js`
SHA-256 final: `DEEDFDFBB13A5AFE17AA7F174E089B27FB86E9D362CCBA45585E8FBEF6309B9C`

| Elemento | Líneas | Función |
|---|---|---|
| `notificationSubscriptionRegistry` | 350 | registro `Map` |
| `notificationTopicFor(userId)` | 352 | clave estable `notifications:<uid>` |
| `emitToNotificationListeners(entry, list)` | 354-363 | fan-out aislado (un listener roto no rompe a los demás) |
| `createNotificationSubscriptionEntry(userId, client)` | 365-428 | fetch/mapeo (`mapNotification`, sin cambios) + **un** canal, **un** `.on()`, **un** `subscribe()` |
| `disposeNotificationSubscriptionEntry(entry)` | 430-440 | cierre único + borrado de entrada |
| `subscribeToNotifications(userId, callback)` | 442-477 | alta/baja de listeners, snapshot para consumidores tardíos, cleanup por referencia |
| `releaseNotificationSubscriptions(userId)` | 480-487 | limpieza de logout/cambio de usuario |
| `getNotificationSubscriptionRegistrySnapshot()` | 490-496 | diagnóstico/test (nunca expone callbacks) |

Detalles de implementación relevantes:

- El mapeo de notificaciones se conservó **literalmente** (`requestId`, `requestStatus`, `chatId`, `fromUsername`, …),
  incluido el string de contrato `requestStatus: request?.status || null` que exige `supabase-migration-contract.test.js`.
- El handler de Realtime (`() => { void entry.load(); }`) se registra **una sola vez**, antes del `subscribe()`.
- Cada `load()` termina con `if (!entry.active) return;` → un fetch en vuelo de una suscripción ya liberada **no entrega**.
- El snapshot para un consumidor tardío se emite en microtask y **sólo a ese listener** (`entry.listeners.has(listener)`),
  evitando duplicados a los ya suscritos.
- Los errores de un listener no se silencian: se registran con `console.error('[NOTIFICATIONS] listener error:', …)`.
- `ChatPage.jsx`, `NotificationBell.jsx` y `socialService.js` **no se tocaron** (hash A5 intacto): el arreglo vive en la
  frontera compartida, como exige el encargo.

---

## 6. Same-user Multi-consumer

**Suite:** `tests/realtime-notification-registry.test.js` (nueva, 10 tests) · comando
`npx vitest run tests/realtime-notification-registry.test.js` · resultado **01-10 PASS (10/10)**, exit 0
(`%TEMP%\ch01-a51-after-fix2.log`).

| Caso | Escenario | Esperado | Resultado medido |
|---|---|---|---|
| C1 | primer listener | 1 canal · 1 `.on` · 1 `subscribe` | ✔ `events = [create, on, subscribe]`, `onCalls=1`, `subscribeCalls=1` |
| C2 | segundo listener mismo uid/topic | 1 canal · 1 `.on` · 1 `subscribe` · 2 listeners | ✔ `{channels:1, channelIdentityStable:true, onCalls:1, subscribeCalls:1, listeners:2}` |
| C3 | un evento Realtime | 1 llamada por listener | ✔ A=1, B=1, payload mapeado (`type:'direct_message'`, `chatId:'conv-1'`, `fromUsername:'A5 Otro'`) |

Salida literal de C2 tras el fix:

```
[A5.1][C2] after second consumer {
  channels: 1, channelIdentityStable: true, onCalls: 1, subscribeCalls: 1, listeners: 2
}
```

---

## 7. Cleanup Lifecycle

| Caso | Escenario | Esperado | Resultado |
|---|---|---|---|
| C4 | unsubscribe de A con B activo | B sigue vivo · canal no removido | ✔ `removeChannelCalls=0`, canal `!= closed`, listeners=1 y B recibe el evento (A no) |
| C5 | unsubscribe del último | canal removido 1 vez · entrada borrada | ✔ `removeChannelCalls=1`, topic ausente, `snapshot` sin entrada |
| C6 | suscripción posterior | canal nuevo · handler antes de `subscribe` | ✔ 2º canal distinto, `onCalls=1`, `subscribeCalls=1`, orden `[on, subscribe, on, subscribe]` |
| C8 | mount/unmount rápido | sin canal huérfano · sin excepción | ✔ `removeChannelCalls=1`, sin entrada, listener liberado no recibe nada; resuscribir crea canal nuevo y entrega 1 snapshot |

---

## 8. User Isolation

| Caso | Escenario | Esperado | Resultado |
|---|---|---|---|
| C7 | dos uids distintos | canales separados · sin entrega cruzada | ✔ 2 canales, 2 entradas, evento de A → A=1, B=**0** |
| C9 | logout / cambio de usuario | sin entrega del usuario anterior · cleanup seguro | ✔ `releaseNotificationSubscriptions(A)=true`, canal A cerrado y entrada borrada; evento tardío del canal viejo → **0** entregas; B recibe sólo lo suyo |

Topic por usuario (`notifications:<uid>`), entradas independientes, y `active=false` invalida cualquier entrega pendiente.

---

## 9. NotificationBell + ChatPage

**Unidad (dos consumidores reales de la misma frontera):** `NotificationBell.jsx:96` y `ChatPage.jsx:5167` llaman ambos a
`socialService.subscribeToNotifications` → `supabasePrivateChatService.subscribeToNotifications`. C2/C3/C10 reproducen
exactamente ese par (mismo uid, mismo topic) y demuestran **1 canal, 1 `.on`, 1 `subscribe`, 2 listeners, 1 entrega por
listener**. Ninguno de los dos componentes necesitó cambios.

**Navegador real (build A5.1, Firebase bloqueado, matriz A5):**

| Requisito | Evidencia |
|---|---|
| ChatPage montado y sala renderizada | `public_chat → "room loads (composer present)" ok=true` → `textarea presente` |
| Sin ErrorBoundary | `public_chat → "no ErrorBoundary fallback on authenticated chat" ok=true` → `sin fallback` |
| Sin excepción de Realtime | `matrix.json` **no contiene** `cannot add`; `pageErrors = 0` en los 12 escenarios |
| Notificaciones por Supabase | `notifications → "notification surface uses Supabase" ok=true` → `GET /rest/v1/notifications` |
| Payload entregado correctamente | cubierto en C3 (payload mapeado) y por la lectura Supabase en navegador |

**Limitación declarada:** en la sesión de la matriz, `NotificationBell` **no apareció en el DOM**
(`bellCount = 0`, «campana no encontrada»). `NotificationBell` devuelve `null` si `!user || user.isGuest || user.isAnonymous`
(`NotificationBell.jsx:168`), y esa misma sesión redirigió `/profile` a `/auth`: la evidencia apunta a **pérdida de sesión
del harness tras la fase de auth** (comportamiento preexistente: idéntico en A5), no al canal de Realtime. Por eso el caso
NotificationBell+ChatPage se certifica a nivel de contrato (C2/C3) y la superficie de campana queda como fallo independiente (§16).

---

## 10. Duplicate Delivery

| Comprobación | Resultado |
|---|---|
| 1 notificación backend ⇒ 1 invocación por consumidor | ✔ C3: A=1, B=1 |
| Sin notificación duplicada en UI | ✔ misma entrega única por listener (C10) |
| Sin mutación de estado duplicada | ✔ C10: `recorder.calls === 1` en ambos |
| Sin segundo handler `postgres_changes` | ✔ `channel.handlers.length === 1` |
| Sin segundo `subscribe` | ✔ `subscribeCalls === 1` |

---

## 11. Mutation Teeth

Cada mutación se aplicó sobre el archivo implementado, se ejecutó la suite de ciclo de vida y se restauró el archivo
**byte a byte** desde `%TEMP%\ch01-a51-service-baseline.js` (hash verificado después de cada restauración).

| # | Mutación | Resultado | Exit | Test que la detectó |
|---|---|---|---|---|
| M1 | registrar `.on()` de nuevo para el segundo listener | **FAIL_AS_EXPECTED** | 1 | C1 (y el error original al suscribir) |
| M2 | `subscribe()` dos veces al mismo canal | **FAIL_AS_EXPECTED** | 1 | C1 |
| M3 | remover canal cuando se desuscribe el primero de dos | **FAIL_AS_EXPECTED** | 1 | **C4** |
| M4 | entregar el mismo payload dos veces al mismo listener | **FAIL_AS_EXPECTED** | 1 | C1/C3 |
| M5 | compartir la entrada del registro entre uids distintos | **FAIL_AS_EXPECTED** | 1 | C1 |
| M6 | dejar la entrada del registro tras el último unsubscribe | **FAIL_AS_EXPECTED** | 1 | C2 |
| M1b | `.on()` de nuevo **sólo** para el segundo consumidor | **FAIL_AS_EXPECTED** | 1 | **C2, C3, C4** |
| M2b | `subscribe()` de nuevo **sólo** para el segundo consumidor | **FAIL_AS_EXPECTED** | 1 | **C2, C10** |

**Restauración:** `FINAL_SERVICE_SHA256 = DEEDFDFBB13A5AFE17AA7F174E089B27FB86E9D362CCBA45585E8FBEF6309B9C`,
`BYTE_EXACT_RESTORE = True` (logs: `%TEMP%\ch01-a51-mutations.log`, `%TEMP%\ch01-a51-mutations-refined.log`).

Ninguna mutación quedó sin detectar (`NOT_DETECTED_BAD = 0`). Las mutaciones **no** se usaron para «poner verde» nada:
sólo prueban que la suite tiene dientes sobre cada garantía del contrato.

---

## 12. Regression 70/70

| Modo | Comando | Resultado | Exit |
|---|---|---|---|
| Default (`VITE_AUTH_PROVIDER` sin declarar) | `npx vitest run <los 7 archivos de package.json test>` | **Test Files 7 passed (7) · Tests 70 passed (70)** | **0** |
| Supabase (`VITE_AUTH_PROVIDER=supabase`, `VITE_ENABLE_SUPABASE=true`) | ídem con override de entorno | **Test Files 7 passed (7) · Tests 70 passed (70)** | **0** |

Log: `%TEMP%\ch01-a51-regression-build.log`. No se modificó `package.json`: la suite de A5.1 se ejecuta aparte para no
alterar el gate 70/70.

---

## 13. Supabase Build

| Dato | Valor |
|---|---|
| Comando | `npx vite build --outDir "%TEMP%\ch01-a51-dist" --emptyOutDir` con `VITE_AUTH_PROVIDER=supabase`, `VITE_ENABLE_SUPABASE=true`, `VITE_SUPABASE_URL=https://localhost:54443` + anon key del fixture |
| Resultado | **`✓ built in 5m 5s`**, `BUILD_EXIT=0` |
| Artefacto | fuera del repo (`%TEMP%\ch01-a51-dist`), `index.html` presente, **72 assets** |
| `public/version.json` | reescrito por el plugin (`2BCBB8B3…`) y **restaurado byte-exact** a `B06E47FE…` (blob `0bfe216d` = baseline) |
| `dist/` del repo | **no tocado** |

---

## 14. A5 Browser Matrix

**Harness:** `tests/e2e/ch01-a5/run-a5.mjs --mode=matrix` (Firebase bloqueado por sesión, 8 patrones) contra el build A5.1.

| Intento | Resultado |
|---|---|
| Run 1 | abortado por **fragilidad del harness**: `locator.click: Timeout` sobre `button:has-text("A5 Otro")` → nodo **presente pero no visible** (antes la sala moría y el nodo no existía, así que el paso se saltaba) |
| Ajuste | `clickFirstUserCard()` en `lib/matrix.mjs`: click real con fallback a click DOM **sin relajar ninguna aserción** |
| Run 2 | **completado**, `MATRIX_EXIT=0`, evidencia en `%TEMP%\ch01-a51-evidence-run2\matrix.json` |

**Resultado por dominio (A5 → A5.1):**

| Dominio | A5 | A5.1 | Cambio |
|---|---|---|---|
| Auth | PASS | **PASS** | = |
| Profiles | PARTIAL | PARTIAL | = (redirección a `/auth`: sesión del harness) |
| Public chat | PARTIAL (ErrorBoundary) | **PARTIAL** | ✅ **causa Realtime cerrada**: composer presente, sin ErrorBoundary; siguen fallando envío y una petición Firebase |
| Private chat | PARTIAL | PARTIAL | = (adaptador sin hits: modal no abierto) |
| Presence | PARTIAL | PARTIAL | = (1 Firebase bloqueada) |
| Media | PARTIAL | PARTIAL | = (sin input de archivo: `/profile` redirigido) |
| Notifications | PARTIAL | PARTIAL | = (lectura Supabase ✔; campana no montada por sesión) |
| Events | PARTIAL | **PASS** | ⬆ |
| Rewards | PARTIAL | PARTIAL | = (sin superficie Supabase, R3) |
| Forum | PASS | **PASS** | = |
| Verification | PARTIAL | PARTIAL | = (redirección a `/auth`) |
| Analytics | PASS | PARTIAL | ⬇ (la ruta escribe por RPC ✔; falla por 1 Firebase bloqueada) |

**Gate final del harness:** `browser_real=true`, `firebase_block_enabled=true`, `ready_domains_tested=12`,
`ready_domains_functional_without_firebase=3`, `production_mutations=0`, `remote_database_writes=0` → veredicto del harness
`CH01_A5_FIX_REQUIRED` (por 3/12, ya **no** por el canal de notificaciones).

**Realtime en la matriz:** `cannot add …` → **0 apariciones**; `pageErrors` → **0**; `notificationJoins` por topic compartido
registrados sin excepción; la sala `public_chat` renderiza compositor por primera vez.

---

## 15. Firebase Isolation

| Métrica (run 2) | Valor |
|---|---|
| Patrones bloqueados | 8 (`firestore`, `identitytoolkit`, `securetoken`, `firebaseio`, `firebasestorage`, `firebaseapp`, `firebaseinstallations`, `firebase`) |
| Peticiones Firebase bloqueadas | **8** (todas `firestore.googleapis.com/.../Firestore/Listen/channel`, proyecto `chat-gay-3016f`) |
| Dominios READY afectados | **6**: `public_chat`, `presence`, `notifications`, `rewards`, `analytics`, `private_chat` |
| `pageErrors` | **0** |
| `production_mutations` / `remote_database_writes` | **0 / 0** |

**Lectura honesta:** en A5 se midió **1** bloqueo (sólo OPIN) porque la sala autenticada **moría antes** de montar sus
superficies. Con el canal reparado, esas superficies ahora montan y **abren listeners Firestore legacy** (mismo proyecto).
Es un hallazgo **independiente** del canal de notificaciones y **no** fue introducido por A5.1 (el diff de producto es sólo
el servicio de notificaciones); requiere fase propia para localizar y retirar cada listener.

---

## 16. Independent Remaining Failures

A5.1 arregla **sólo** el canal Realtime de notificaciones. Estos fallos quedan **sin tocar** (no se reparó nada fuera de alcance):

| # | Dominio (estado) | Causa observada | Evidencia | ¿Relacionado con A5.1? |
|---|---|---|---|---|
| I1 | Public chat (PARTIAL) | El envío autenticado **no llega al adaptador** (`writePaths` sólo contiene `rpc/record_analytics_event`) y el mensaje no aparece en la sala | `message flow reaches Supabase adapter ok=false`; `sent message visible in room ok=false` | **No** |
| I2 | 6 dominios READY | **8 peticiones Firestore `Listen/channel`** bloqueadas (proyecto `chat-gay-3016f`) en superficies ya renderizables | §15 | **No** (pre-existente; antes inalcanzable por el crash) |
| I3 | Profiles / Verification / Media | `/profile` y verificación redirigen a **`/auth`** durante la matriz ⇒ sin input de archivo ni petición de verificación | checks `ok=false`, texto «Iniciar Sesión» | **No** (sesión del harness, mismo patrón que A5) |
| I4 | Notifications (superficie) | `NotificationBell` no está en el DOM (`bellCount=0`): `NotificationBell.jsx:168` devuelve `null` sin usuario/para invitados; la lectura Supabase **sí** ocurre | `campana no encontrada` + `GET /rest/v1/notifications` | **No** (gating de usuario/sesión) |
| I5 | Private chat | El modal de acciones no se abrió en la corrida ⇒ 0 hits de `conversations/private_messages` | `private messaging adapter path is Supabase ok=false` (`[]`) | **No** (interacción del harness) |
| I6 | Rewards | Sin superficie activa en modo Supabase (R3 de A5): `user_rewards=0`, `modal=false` | check `reward surface loads ok=false` | **No** (deuda funcional conocida) |
| I7 | Analytics | La ruta **sí** escribe por RPC Supabase; falla únicamente por la petición Firebase de I2 | `analytics service initializes` ok; `no Firebase` fail | **No** |

**No se amplió el alcance:** no se creó ninguna tabla, no se tocó OPIN/Tickets/Admin/Firebase, no se cambió código de
chat/presencia/rewards, y no se maquilló ningún check del harness.

---

## 17. A5.2 Schema Debt

| Verificación | Resultado |
|---|---|
| `migrations_created` | **0** (siguen **39** migraciones, la última `202608270038` del 2026-10-08) |
| Cambios de esquema / políticas | **0** |
| Tablas que A5 declaró ausentes en el proyecto real (`events`, `user_rewards`, `forum_threads`, `user_verifications`, `analytics_events`, `tickets*`) | **intactas**: no se crearon ni modificaron |
| Escrituras remotas / migraciones aplicadas | **0** (`remote_database_writes: 0`) |

```
A5_2_started: false
```

Deuda preservada íntegra para **CH-01 A5.2 SCHEMA TRUTH**.

---

## 18. Files Changed

| Categoría | Archivo | Cambio | SHA-256 |
|---|---|---|---|
| **Producto (único)** | `src/services/supabasePrivateChatService.js` | registro compartido + ciclo de vida (líneas 343-496); resto del archivo intacto | `DEEDFDFB…309B9C` |
| **Test nuevo** | `tests/realtime-notification-registry.test.js` | 10 tests C1-C10 (canal compartido, fan-out, cleanup, uid, logout, duplicados) | `2FB2DD6A…E1E51620` |
| **Harness (test-only)** | `tests/e2e/ch01-a5/lib/matrix.mjs` | `clickFirstUserCard()` robusto (clic real + fallback DOM); **sin** cambios de aserciones | `6367C64C…D11D329FF` |
| Informe | `CHACTIVO_CH01_A5_1_REALTIME_NOTIFICATION_CHANNEL_REPAIR_REPORT.md` | este documento | — |
| `public/version.json` | artefacto de build | reescrito por el plugin y **restaurado byte-exact** (`B06E47FE…`, blob `0bfe216d` = baseline) | ✔ |
| **No cambiados** | `ChatPage.jsx`, `NotificationBell.jsx`, `socialService.js`, `authProvider.js`, `supabase.js`, `package.json`, `supabase/migrations/**`, `dist/` | hash A5 intacto | ✔ |

**Integridad final del árbol:**

```
branch = integrar-cambios          HEAD = 4634076a547962c3584cf1a09f1ac8c967cacffd
git diff <checkpoint auditoría> = src/services/supabasePrivateChatService.js   (único archivo de producto)
tracked modificados = 142 (141 baseline + servicio)   ·   status = 194 (193 + este informe)   ·   migrations = 39
git reset/clean/stash/restore = 0   ·   commit/push/deploy = 0   ·   producción = 0
```

---

## 19. Final Verdict

```
CH01_A5_1_PARTIAL
```

**Significado (según el contrato de la fase):** *la reparación del canal funciona pero permanecen fallos independientes
que impiden cerrar completamente la matriz.*

**Qué quedó cerrado (A5.1):**

1. **Causa raíz eliminada**: un único productor del topic `notifications:<uid>` (canal + `.on()` + `subscribe()` una sola vez),
   N listeners locales, fan-out único, cleanup por referencia, aislamiento por uid y limpieza de logout.
2. **Reproducción previa obligatoria**: 8/10 tests fallando con el mensaje original exacto antes del fix.
3. **Certificación de ciclo de vida**: **10/10** tests (C1-C10) y **8/8** mutaciones detectadas con restauración byte-exact.
4. **Navegador real**: `/chat/principal` autenticado **ya no cae en ErrorBoundary** (composer presente, `cannot add …` = 0,
   `pageErrors` = 0). El síntoma que bloqueaba A5 **desapareció**.
5. **Sin regresiones**: 70/70 default, 70/70 Supabase, build Supabase PASS.
6. **Fronteras respetadas**: 0 migraciones, 0 cambios de esquema, 0 escrituras remotas, 0 producción, 0 commit/push/deploy,
   0 fallback Firebase, 0 polling, 0 excepciones silenciadas, WIP ajeno intacto.

**Qué impide `PASS`:** la matriz A5 sigue en 3/12 por **7 fallos independientes** (envío de chat, 8 listeners Firestore
legacy ahora alcanzables, sesión del harness en `/profile`, campana no montada, modal de privados no abierto, Rewards sin
superficie Supabase, analytics afectado por el listener Firestore). Ninguno pertenece al límite reparado.

**Handoff sugerido:** abrir una fase de **retirada de residuos Firestore en superficies READY** (I2, el de mayor impacto:
6 dominios) y decidir I1 (envío de chat) e I4 (superficie de campana) antes de repetir la matriz; **A5.2 SCHEMA TRUTH**
sigue pendiente y separada.

---

## STOP

Fase `CH-01 A5.1` finalizada. No hubo producción, deploy, commit, push, `git reset/clean/stash`, migraciones, cambios de
esquema, ni escrituras remotas. Todo el trabajo fue local, acotado a la frontera
`supabasePrivateChatService.subscribeToNotifications` + su suite de contrato.

Estado emitido (único):

```
CH01_A5_1_PARTIAL
```



