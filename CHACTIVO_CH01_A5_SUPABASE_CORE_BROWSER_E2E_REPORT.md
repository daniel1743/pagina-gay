# CHACTIVO · CH-01 · FASE A5 — SUPABASE CORE BROWSER E2E + FIREBASE NETWORK ISOLATION

```
id:      CHACTIVO_CH01_A5_SUPABASE_CORE_BROWSER_E2E
version: 1.0
front:   CH-01 (Chatactivo → Supabase)
phase:   A5 — SUPABASE CORE BROWSER E2E + FIREBASE NETWORK ISOLATION
mode:    STRICT_LOCAL_BROWSER_QA · implementation_authorized: true
fecha:   2026-10-16 (UTC 18:04–19:0x)
anterior: A4 → CH01_A4_PASS
estado:  CH01_A5_FIX_REQUIRED
```

> **Resultado en una frase:** en navegador real, con el runtime Supabase compilado y **todo el tráfico Firebase/Google de Firebase bloqueado por sesión**, **ningún** dominio `SUPABASE_READY` necesitó una llamada Firebase (0 peticiones Firebase en los 12 dominios). Pero **el chat autenticado se cae en tiempo de render** por un defecto real del camino Supabase (`socialService`/`supabasePrivateChatService` suscriben el **mismo topic** de Realtime dos veces), lo que impide certificar 9 de los 12 dominios. Se emite **`CH01_A5_FIX_REQUIRED`**.

---

## 1. Preflight

| Comando / dato | Resultado |
|---|---|
| `git rev-parse --abbrev-ref HEAD` | `integrar-cambios` |
| `git rev-parse HEAD` | `4634076a547962c3584cf1a09f1ac8c967cacffd` |
| `git worktree list` | **1** worktree: `C:/Users/Lenovo/Desktop/proyectos desplegados importante/gay chat  4634076a [integrar-cambios]` |
| `git status --porcelain` | **188 al iniciar A5 → 190 al cerrar** (+1 entrada `tests/e2e/` del harness, +1 informe). Árbol sucio pre-existente; **preservado** |
| Node / npm | `v24.21.0` / `11.19.0` |
| Memoria disponible | **5.002.420 KB libres** de 24.914.488 KB (~4,8 GB libres de ~23,8 GB) |
| Procesos ajenos | **13 procesos `node`** previos (incluidos dev servers del propietario). **No se tocó ni mató ninguno** |
| Escrituras del operador | 0 en `git`, 0 en Vercel, 0 en producción, 0 migraciones |

### 1.1 Hashes de archivos críticos A4/A5 (identidad usada durante toda la fase)

| Archivo | SHA-256 (prefijo) | mtime | Bytes |
|---|---|---|---|
| `src/config/authProvider.js` | `D67B91A74927B4DA` | 2026-10-16T17:05:58 | 2.534 |
| `src/config/supabase.js` | `17553E476BEAD84C` | 2026-10-16T17:05:58 | 6.212 |
| `src/services/reportService.js` | `6F601958D9B29D7D` | 2026-10-16T17:05:58 | 6.324 |
| `src/services/supabasePrivateChatService.js` | `0993ED05047D3457` | 2026-09-27T23:35:23 | 28.822 |
| `src/pages/ChatPage.jsx` | `C9082B77881D35D2` | 2026-10-07T23:45:39 | 334.196 |
| `src/App.jsx` | `2EE64E77C1CFD84C` | 2026-10-08T19:09:10 | 32.514 |
| `src/components/notifications/NotificationBell.jsx` | `6160F02DF3FB5F1E` | 2026-10-08T01:28:06 | 8.631 |
| `docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md` | `48F828A929F18232` | 2026-10-16T16:55:38 | 6.638 |
| `tests/backend-configuration-contract.test.js` | `2D66342A821D1C79` | 2026-10-16T17:05:58 | 5.076 |
| `public/version.json` (pre-fase) | `8812B340BDFC5B11` | — | 144 |

**Concurrencia:** los hashes anteriores se verificaron **antes y después** de la fase. Ninguno cambió durante A5 → **no se activa `CH01_A5_CONFLICT`**. Los únicos archivos nuevos son del propio harness (`tests/e2e/…`, 1 entrada de `git status`) más los artefactos fuera del repo (`%TEMP%`).

### 1.2 Verificación de la baseline A4 (antes de ejecutar)

| Requisito A4 | Verificación A5 |
|---|---|
| `canonical_configuration` | ✔ `docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md` + `src/config/authProvider.js` presentes (hash `D67B91A74927B4DA`) |
| `authProvider contract present` | ✔ `authProvider.js` (dominio `firebase`\|`supabase`, default `firebase`) sin cambios |
| `reportService Supabase-only` | ✔ sólo `supabase.from('reports')`; las 5 funciones lanzan `SUPABASE_REQUIRED_FOR_REPORTS` (líneas 24, 63, 77, 100, 111); **0** `collection(db, 'reports')` |
| `12 READY / 3 PARTIAL / 2 BLOCKED` | ✔ consistente con A4 §2 (12 + 3 + 2 = 17, más 1 transversal `boot path`) |
| `firebase_tests 70/70` | ✔ **70/70**, exit code 0 (re-ejecutado en A5) |
| `supabase_tests 70/70` | ✔ **70/70**, exit code 0 (re-ejecutado con `VITE_AUTH_PROVIDER=supabase`) |
| `supabase_build PASS` | ✔ re-verificado en A5 (§3) |

---

## 2. A4 Baseline

La baseline A4 se re-verificó **sin modificarla** (§1.2). Lo relevante para interpretar A5:

| Hecho A4 | Valor | Impacto en A5 |
|---|---|---|
| Dominios CH-01 | 17 = 12 `SUPABASE_READY` + 3 `PARTIAL_FIREBASE_RESIDUE` + 2 `FIREBASE_BLOCKED` | A5 sólo certifica los **12 READY** |
| Residuo transversal | `boot path` (el entry importa `@/config/firebase`) | A5 lo **mide** (§15), no lo retira |
| Configuración canónica | 2 variables: `VITE_AUTH_PROVIDER`, `VITE_ENABLE_SUPABASE` | A5 las usa como override de proceso, sin tocar `.env` |
| Suite | 70/70 en ambos modos | Re-ejecutada en A5 (§17) |
| Build Supabase | PASS | Re-ejecutado en A5 (§3) |

**Nada de A4 se dio por bueno sin re-comprobarlo.** Los siete asserts de §1.2 se ejecutaron en A5.

---

## 3. Supabase Build

### 3.1 Comando y entorno (sin tocar archivos compartidos)

```powershell
$env:VITE_AUTH_PROVIDER     = 'supabase'
$env:VITE_ENABLE_SUPABASE   = 'true'
$env:VITE_SUPABASE_URL      = 'https://localhost:54443'   # fixture local (§4)
$env:VITE_SUPABASE_ANON_KEY = '<jwt del fixture>'
npx vite build --outDir "$env:TEMP\ch01-a5-dist" --emptyOutDir
```

| Requisito | Resultado |
|---|---|
| `exit_code` | **0** |
| Ubicación del artefacto | `%TEMP%\ch01-a5-dist` (**fuera del repositorio**) |
| `dist/**` del repo | **intacto** (el build escribió fuera) |
| Duración | 18:04:32 → 18:08:53 (≈4 m 21 s) |
| `public/version.json` | guardado antes (hash `8812B340…`, 144 B) y **restaurado byte-exacto** tras cada build/dev server/vitest → hash final `8812B340…` ✔ |

### 3.2 Artefacto y residuo Firebase (medido, no inferido)

| Dato | Valor |
|---|---|
| Chunk de entrada | `assets/App-fee38dbd.js` — **1.912.809 B** |
| Chunk Firebase | `assets/firebase-vendor-967f0e8d.js` — **691.331 B**, hash **idéntico al de A3** |
| Chunks que referencian `firebase-vendor` | **32** |
| Marcadores Supabase en el entry | `supabase.auth.token` ×2, `SUPABASE_NOT_CONFIGURED` ×6 |

**Conclusión §3:** el artefacto Supabase es reproducible y **el residuo Firebase del boot sigue exactamente igual que en A3/A4** (mismo hash de chunk). A5 debía medirlo, no arreglarlo.

---

## 4. Browser Harness

Sin añadir **ninguna** dependencia al repo (`package.json` sin cambios). El harness vive en `tests/e2e/ch01-a5/` y resuelve herramientas **ya presentes en la máquina** por ruta absoluta:

| Pieza | Origen | Uso |
|---|---|---|
| `playwright-core` 1.62.1 | caché local de npx (`_npx/705bc6b2…`) | control del navegador |
| Chromium **156.0.0.0** (`HeadlessChrome/156`) | `%LOCALAPPDATA%\ms-playwright\chromium-1248\…\chrome.exe` | **navegador real** |
| `ws` 8.22.0 | caché local de npx (`_npx/67eb4586…`) | servidor Realtime del fixture |
| `@supabase/supabase-js` del repo | `node_modules` | autotest del fixture (§4.1) |
| Fixture Supabase local | `lib/fixture-supabase.mjs` | HTTPS `https://localhost:54443`: Auth + REST/RPC + Storage + **Realtime (Phoenix)** |
| Servidor estático | `lib/static-server.mjs` | sirve `%TEMP%\ch01-a5-dist` en `http://127.0.0.1:4180` con fallback SPA |

**Por qué fixture local y no la Supabase remota:** el gate `remote_database_writes: 0` es duro. Sin sesión no se puede ejercer perfil propio, privados, envío de mensajes ni presencia; y crear esa sesión/registros en un proyecto remoto habría violado el gate. Por eso el navegador apunta a un **backend Supabase local con fixtures** y la Supabase **real** sólo se sondeó **en lectura** desde Node (§16.4).

**Certificado HTTPS local:** el dominio Media exige URLs `https://` (`supabaseMediaService` lanza `SUPABASE_MEDIA_URL_INVALID` con `http://`). El fixture se sirve por HTTPS con un **PFX autofirmado generado localmente** (`New-SelfSignedCertificate`, retirado del almacén al terminar) y el navegador lo acepta con `ignoreHTTPSErrors`. Con `http://` la prueba de media habría dado un **falso negativo del harness**, no del producto.

### 4.1 Autotest del fixture (antes de creer en la matriz)

`fixture-selftest.mjs` valida el fixture contra el **mismo cliente que usa el producto**:

| Check | Resultado |
|---|---|
| `auth.signIn` | ✔ (`userId 1111…1111`) |
| `rest.profiles.single` | ✔ |
| `rest.messages.list` | ✔ (2 filas) |
| `rest.room_presence.embed` (`*, profile:profiles(...)`) | ✔ (2 filas, `A5 Otro`) |
| `rest.messages.insert` | ✔ |
| `rpc.record_user_connection` | ✔ |
| `storage.upload + getPublicUrl` | ✔ (`https://localhost:54443/storage/v1/object/public/avatars/…`) |
| `storage.createSignedUrl` | ✔ (`https://…/object/sign/…?token=…`) |
| `realtime.postgres_changes` **en Node** | ✘ (§19-R9) — **en el navegador sí funciona**: el journal registra `socket_open` + `phx_join` en todas las pantallas |

---

## 5. Firebase Network Block

### 5.1 Patrones bloqueados (los 6 exigidos + 2 de Firebase puro)

```
*://firestore.googleapis.com/*
*://identitytoolkit.googleapis.com/*
*://securetoken.googleapis.com/*
*://*.firebaseio.com/*
*://*.firebasestorage.googleapis.com/*
*://*.firebaseapp.com/*
*://*.firebaseinstallations.googleapis.com/*   (Firebase puro, refuerzo)
*://*.firebase.googleapis.com/*                (Firebase puro, refuerzo)
```

### 5.2 Alcance

| Regla | Cumplimiento |
|---|---|
| Sólo dentro de la sesión del navegador | ✔ `context.route('**/*')` + `route.abort('blockedbyclient')` |
| No se modifica DNS/hosts/infra del equipo | ✔ ninguna modificación del sistema |
| No se bloquea tráfico de usuarios reales | ✔ proceso aislado, cerrado al terminar |

### 5.3 Evidencia de bloqueo efectivo

| Métrica | Valor |
|---|---|
| Peticiones Firebase **bloqueadas** en toda la matriz | **1** |
| URL bloqueada | `POST https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/channel?…database=projects%2Fchat-gay-3016f…` |
| Momento | **escenario `/opin`** (OPIN es `FIREBASE_BLOCKED` por diseño) |
| Peticiones Firebase en los **12 dominios READY** | **0** |
| Errores de consola por el bloqueo | 1 (`net::ERR_BLOCKED_BY_CLIENT.Inspector`, el Listen de OPIN) |
| Excepciones no capturadas (`pageerror`) | **0** en toda la matriz |

---

## 6. Auth

| Check exigido | Resultado | Evidencia |
|---|---|---|
| `register/login UI loads` | ✔ | `#login-email`, `#login-password`, botón `Entrar` presentes en `/auth` |
| `Supabase provider selected` | ✔ | `localStorage['supabase.auth.token']` escrito y sesión restaurada; el provider Supabase monta (`/home` tras login) |
| `Firebase auth endpoint not required` | ✔ | **0** peticiones a `identitytoolkit`/`securetoken` |
| Login real contra Supabase | ✔ | `POST /auth/v1/token?grant_type=password` → `200`; `GET /rest/v1/profiles?id=eq.1111…` → `200`; `GET /auth/v1/user` → `200` |
| Registro | ✔ (UI presente) | El formulario de registro existe (edad, rol, normas). **No se envió**: crear usuarios no aportaba a la certificación y habría ensuciado el fixture |

**Estado: `PASS`.** Certificado de punta a punta en navegador real con Firebase bloqueado.

---

## 7. Profiles

| Check exigido | Resultado | Evidencia |
|---|---|---|
| `public visible profile loads` | ✔ | `/profile/2222…2222` renderiza `A5 Otro` + contadores (`AMIGOS 0 · INTERESES 0 · NOTAS 0 · OPIN 0`) |
| `own profile loads` | ✘ | `/profile` **redirige a `/auth`** (sin usuario efectivo) como consecuencia de la caída de §8 |
| Peticiones Supabase | ✔ | `GET /rest/v1/profiles?select=*&id=eq.…` → `200` |
| Sin Firebase | ✔ | 0 peticiones Firebase |

**Estado: `PARTIAL`.** El perfil **público** funciona; el **propio** no pudo certificarse por el fallo de §8.

---

## 8. Public Chat

| Check exigido | Resultado | Evidencia |
|---|---|---|
| `room loads` (anónimo) | ✔ | `/chat/principal` renderiza la landing de sala; `GET /rest/v1/messages?select=*,author:profiles(...)&room_id=eq.principal…` → `200`; `GET /storage/v1/object/public/avatars/other.jpg` |
| `room loads` (autenticado, compositor) | ✘ | **no hay `textarea`**: el ErrorBoundary reemplazó la sala |
| **sin fallback de ErrorBoundary** | ✘ | Texto real de la página: `Algo salió mal Ocurrió un error inesperado. Por favor, intenta recargar la página.` |
| `message flow reaches Supabase adapter` | ✘ | Sólo RPC de analytics; **no hay `POST /rest/v1/messages`** porque el compositor nunca se montó |
| `no Firebase network dependency` | ✔ | 0 peticiones Firebase |
| Realtime de sala | ✔ | journal: `phx_join realtime:supabase:room:principal:messages` |

### 8.1 Causa raíz (evidencia dura, reproducible)

**Síntoma:** con sesión Supabase activa, `/chat/principal` muere en render (ErrorBoundary) → cascada a perfil propio, privados, presencia visible, media, notificaciones, eventos y recompensas.

**Causa (runtime de producción real, `console` preservado):**

```
Error: cannot add `postgres_changes` callbacks for realtime:notifications:<uid> after `subscribe()`.
    at .on (assets/App-0eff4ebc.js)                                  ← @supabase/realtime-js
    at supabasePrivateChatService.subscribeToNotifications        (App chunk)
    at socialService.subscribeToNotifications                     (App chunk)
    at ChatPage chunk (react effect)
ErrorBoundary caught an error: Error: cannot add `postgres_changes` callbacks …
```

Y en el mismo instante:

```
notificationChannelEvents: ["phx_join realtime:notifications:<uid>", "phx_leave realtime:notifications:<uid>"]
notificationJoins: 1
```

**Mecanismo:** dos consumidores independientes usan el **mismo topic** de Realtime:

| Consumidor | Línea | Topic |
|---|---|---|
| `NotificationBell.jsx` (header) | 96 | `notifications:<uid>` vía `socialService.subscribeToNotifications` |
| `ChatPage.jsx` | 5167 | **el mismo** `socialService.subscribeToNotifications` |

`supabasePrivateChatService.subscribeToNotifications` (`:375`) hace `client.channel('notifications:'+userId).on('postgres_changes', …)`. En `realtime-js`, `client.channel(topic)` **devuelve el canal existente** si ya existe uno con ese topic; como el primero ya está `subscribe()`d, el `.on(...)` del segundo **lanza**. Sólo llega **1 join** al servidor (el del primer consumidor), exactamente lo que muestra el journal.

**No es artefacto del harness:** el orden y la reutilización del topic son del producto; el fixture sólo hizo posible tener una sesión Supabase real. El mismo error aparece en **tres artefactos**: build de certificación (terser), build diagnóstico (esbuild) y **dev server** (stack con fuentes: `supabasePrivateChatService.js:376`).

**Estado: `PARTIAL`** → es el dominio que **bloquea** la certificación (§20).

---

## 9. Private Chat

| Check exigido | Resultado | Evidencia |
|---|---|---|
| `conversation surface loads` | ✘ | No se pudo abrir: la tarjeta de usuario y el modal de acciones viven dentro de la sala, que está caída (§8) |
| `private messaging adapter path is Supabase` | ✘ | 0 peticiones a `conversations`/`conversation_members`/`private_messages` |
| `no Firebase network dependency` | ✔ | 0 peticiones Firebase |
| Evidencia indirecta (+) | ✔ | `/home` **sí** mostró «Conversaciones recientes» con datos del fixture (`A5 Otro: Mensaje fixture del ada…`): el adaptador Supabase de privados respondió antes de la caída |

**Estado: `PARTIAL`.** El adaptador existe y respondió en `/home`, pero el flujo de apertura **no pudo certificarse** por §8.

---

## 10. Presence

| Check exigido | Resultado | Evidencia |
|---|---|---|
| `presence path initializes without Firebase` | ✔ | `GET /rest/v1/room_presence?select=*,profile:profiles(...)&room_id=eq.principal&is_online=eq.true…` + `phx_join realtime:room-presence:principal` |
| `presence surface visible in room` | ✘ | La sala está en ErrorBoundary: no hay lista de participantes |
| Sin Firebase | ✔ | 0 peticiones Firebase |

**Estado: `PARTIAL`.** El *path* de presencia es Supabase y arranca; no se puede afirmar que sea **visible** para el usuario porque la superficie que la pinta se cae.

**Nota de honestidad:** el primer barrido dejó presencia en `PASS` con evidencia sólo de red. Se **endureció** el criterio (`presence surface visible in room`) para no certificar algo que el usuario no puede ver; con el criterio endurecido el resultado es `PARTIAL` y los dominios certificados bajan de 4 a 3.

---

## 11. Media

| Check exigido | Resultado | Evidencia |
|---|---|---|
| `Supabase media adapter reachable` | ✘ | No se llegó a un `input[type=file]`: el modal de foto vive en `ProfilePage`, que en modo autenticado cayó en `/auth` por §8 |
| Adaptador verificado (autotest) | ✔ | `storage.upload` + `getPublicUrl` + `createSignedUrl` contra el fixture (`https://…/storage/v1/object/…`), con URLs `https://` válidas para la aserción del producto |
| `no Firebase network dependency` | ✔ | 0 peticiones Firebase |

**Estado: `PARTIAL`.** El adaptador Supabase de media está **demostrado a nivel de cliente real** (§4.1), pero **no** en el flujo de UI durante esta ejecución. **No es una dependencia Firebase**: no hubo ninguna petición Firebase en el intento.

---

## 12. Notifications

| Check exigido | Resultado | Evidencia |
|---|---|---|
| `notification surface loads` | ✘ | La campana (`ChatHeader`) no existe en el DOM porque la sala está en ErrorBoundary |
| `no Firebase requirement` | ✔ | 0 peticiones Firebase |
| Adaptador Supabase | ✔ | `GET /rest/v1/notifications` ×2 en el periodo del escenario (el panel de notificaciones del **header** sí llegó a leer Supabase) |

**Estado: `PARTIAL`.** El camino de datos es Supabase; la **superficie de la sala** no pudo mostrarse por §8 (y el mismo topic de Realtime de este dominio es la causa del fallo).

---

## 13. Events · Rewards · Forum · Verification · Analytics

| Dominio | Check exigido | Resultado | Evidencia |
|---|---|---|---|
| **Forum** | `forum surface loads` | ✔ | `/thread/a0000004-…` renderiza `Hilo fixture` + `Respuesta fixture`; `GET /rest/v1/forum_threads` + `GET /rest/v1/forum_replies` |
| **Forum** | sin Firebase | ✔ | 0 peticiones Firebase → **`PASS`** |
| **Events** | `event surface loads` | ✘ | `/chat/evento_fixture` (autenticado) cae en ErrorBoundary por §8 |
| **Events** | `event surface uses Supabase path` | ✔ | `GET /rest/v1/events?…` + `POST /rest/v1/event_attendees` (escritura **en el fixture local**) disparados por `registrarParticipacionEvento` |
| **Events** | sin Firebase | ✔ | 0 peticiones Firebase → **`PARTIAL`** |
| **Rewards** | `reward surface loads` | ✘ | 0 peticiones `user_rewards`; ningún modal de recompensa (`modal=false`) |
| **Rewards** | `no Firebase requirement` | ✔ | 0 peticiones Firebase → **`PARTIAL`** |
| **Verification** | `verification surface uses Supabase path` | ✘ | No hubo petición de verificación: `/profile` no llegó a montar (§8) |
| **Verification** | sin Firebase | ✔ | 0 peticiones Firebase → **`PARTIAL`** |
| **Analytics** | inicializa sin Firebase | ✔ | `POST /rest/v1/rpc/record_analytics_event` (muchas veces, por page views) |
| **Analytics** | sin Firebase | ✔ | 0 peticiones Firebase → **`PASS`** |

**Hallazgo específico de Rewards (no es dependencia Firebase):** en modo Supabase **ninguna** superficie de recompensas se activa, por diseño del propio código:

| Evidencia | Archivo | Qué dice |
|---|---|---|
| `RewardInboxListener` sale temprano | `src/App.jsx` (~228) | `if (isSupabaseAuthEnabled() || !user?.id …) { setPendingRewards([]); … return; }` |
| El test de contrato **exige** ese gate | `tests/public-surface-contract.test.js:159` | Congela la cadena exacta del gate |
| `getUserActiveRewards` sin consumidores | `src/services/rewardsService.js:313` | 0 llamadas en `src/` |
| `isProUser` no se mapea | `src/services/supabaseProfileService.js` | expone `isPremium`, no `isProUser` → `ProCongratsModal` (ChatPage:1282) nunca abre |

---

## 14. Partial/Blocked Surfaces

Estas superficies **no se intentaron convertir en PASS**; se registra exactamente cómo se comportaron con Firebase bloqueado.

| Superficie | Esperado | Observado en A5 |
|---|---|---|
| **Tickets** | `PARTIAL` | `/admin/tickets` es ruta privada: con la sesión no efectiva tras §8 el navegador terminó en `/auth`. **0 accesos Firestore**, **0 peticiones Supabase** de tickets. La autorización administrativa no pudo caracterizarse en esta ejecución |
| **Moderation** | `PARTIAL` | El punto de entrada (modal de acciones del usuario) vive en la sala caída → no se abrió; **0 accesos Firestore** observados. `reportService.js` es Supabase-only (A4): sus 5 funciones lanzan `SUPABASE_REQUIRED_FOR_REPORTS` y sólo usan `supabase.from('reports')` (líneas 24, 63, 77, 100, 111) → **residuo estructural, sin acceso real a Firestore** |
| **Activity** | `PARTIAL` | Panel «📊 Tu Actividad» del header visible tras el login con **ceros** (`0 Mensajes enviados · 0 Salas…`) y **0 peticiones Firebase**. Es la **degradación silenciosa a 0/null** conocida: `activityService.js` sigue siendo Firestore y el panel no muestra dato real. En este informe esos números **no** se presentan como datos reales |
| **OPIN** | `BLOCKED` | **`BLOCKED_CONFIRMADO`**: al abrir `/opin` el navegador **intentó** `POST firestore.googleapis.com/…/Listen/channel` y quedó **bloqueado**; la UI degrada a vacío (`OPIN está vacío · Sé el primero en dejar una intención`) en vez de mostrar error |
| **Admin** | `BLOCKED` | `/admin` exige sesión efectiva; con la sesión no efectiva tras §8 no se alcanzó la pantalla. **Evidencia de código:** `AdminPage.jsx:90` y `AdminCleanup.jsx:43` cortan la pantalla cuando `isSupabaseAuthEnabled()` (bloqueo honesto, sin adapter). Sin acceso Firestore observable |

---

## 15. Boot Firebase Residue

Medición pedida por la fase (**no se retira nada**; es insumo para A11).

| Pregunta | Respuesta medida |
|---|---|
| ¿Se inicializa el SDK? | **Sí.** El chunk `firebase-vendor-967f0e8d.js` (691.331 B) se descarga en modo Supabase y **32** chunks lo referencian, incluido el de entrada. En consola (dev) aparecen `[FIREBASE] Firestore transport: autoDetectLongPolling` y `[FIREBASE] Compatibilidad histórica configurada…` |
| ¿La inicialización dispara peticiones Firebase? | **No por sí sola.** En 12 escenarios de dominios READY con navegador real: **0** peticiones Firebase. La única petición Firebase de toda la matriz la produjo **OPIN** (lectura Firestore esperada) |
| ¿Qué entry/import lo causa? | `src/App.jsx` importa estáticamente `@/config/firebase` (y `firebase/firestore`) → arrastra `firebase-vendor` al chunk de entrada. Es el `boot path` que A2/A3/A4 ya identificaron |
| ¿Bloquearlo produce fallo visible? | **No en los 12 dominios READY**: 0 `pageerror` y 0 errores de consola atribuibles al bloqueo (el único error de consola es el recurso bloqueado de OPIN). El fallo visible de A5 **no** viene de Firebase sino de §8 (Realtime/Supabase) |

---

## 16. Network Evidence

### 16.1 Totales de la matriz (navegador real)

| Métrica | Valor |
|---|---|
| Peticiones totales capturadas | **917** |
| Peticiones al backend Supabase (fixture) | **311** |
| Peticiones Firebase **bloqueadas** | **1** (OPIN) |
| Peticiones Firebase en dominios READY | **0** |
| Peticiones al app server local | 507 |
| `pageerror` | **0** |
| Errores de consola | **1** (`ERR_BLOCKED_BY_CLIENT` del Listen de OPIN) |
| Escrituras al fixture local | **152** |
| Escrituras remotas | **0** |
| Mutaciones de producción | **0** |

### 16.2 Peticiones Supabase representativas (journal del fixture)

```
POST /auth/v1/token?grant_type=password
GET  /auth/v1/user
GET  /rest/v1/profiles?select=*&id=eq.1111…
GET  /rest/v1/messages?select=*,author:profiles(id,username,avatar_url)&room_id=eq.principal&deleted_at=is.null&order=created_at.desc&limit=100
GET  /rest/v1/message_reactions?select=message_id,reaction&message_id=in.(…)
GET  /rest/v1/room_presence?select=*,profile:profiles(…)&room_id=eq.principal&is_online=eq.true…
GET  /rest/v1/notifications?select=*&user_id=eq.1111…&order=created_at.desc&limit=50
GET  /rest/v1/forum_threads?select=*&id=eq.a0000004…
GET  /rest/v1/forum_replies?select=*&thread_id=eq.a0000004…&order=created_at.asc
GET  /rest/v1/events?select=id&room_id=eq.evento_fixture
POST /rest/v1/event_attendees
POST /rest/v1/rpc/record_analytics_event
GET  /storage/v1/object/public/avatars/other.jpg
WS   /realtime/v1/websocket  → phx_join: supabase:room:principal:messages, room-presence:principal,
                               notifications:<uid>, blocks:<uid>, featured-ads-public, …
```

### 16.3 Llamadas externas observadas (fuera del blocklist de la fase)

| Host | Nº | Naturaleza | Impacto |
|---|---|---|---|
| `fonts.googleapis.com` / `fonts.gstatic.com` | 17 / 17 | tipografías | ninguno |
| `www.googletagmanager.com` | 33 | GTM | ninguno en los flujos certificados |
| `www.google-analytics.com` | 52 | GA4 (`gtag`) | ninguno en los flujos certificados |
| `api.dicebear.com` | 10 | avatares generados | ninguno |
| `www.google.com` | 1 | recurso puntual | ninguno |

**No se bloquearon** porque no forman parte del blocklist exigido (Firebase *de Firebase*), pero se documentan: un aislamiento total de Google sería una decisión explícita de A11.

### 16.4 Sondeo **de sólo lectura** contra la Supabase real (desde Node, no desde el navegador)

| Comprobación | Resultado |
|---|---|
| `GET /auth/v1/health` del proyecto del repo | `200` (`GoTrue v2.197.0`) |
| Tablas legibles con `anon` | `messages`, `profiles`, `room_presence`, `notifications`, `conversations`, `rooms`, `opin_*`, `reports`, `blocks`, `media_objects`, `audit_events`, `user_preferences`, `profile_private_settings`, … |
| Tablas **ausentes** para `anon` | `events`, `user_rewards`, `forum_threads`, `user_verifications`, `analytics_events`, `tickets`, `ticket_messages`, `ticket_logs`, … (`404 PGRST205`) |
| Metadatos con `service_role` (sólo lectura) | **30 tablas**, 3 RPC expuestas |
| Escrituras | **0** |

**Consecuencia honesta:** aunque §8 se arregle, Events/Rewards/Forum/Verification/Analytics **no tendrían datos** contra el proyecto Supabase que el repo usa hoy, porque su esquema no está aplicado allí. No es una dependencia Firebase, pero condiciona el cutover (§19-R1).

---

## 17. Regression

Ejecutado **después** del E2E, con los mismos 7 archivos de la suite:

| Modo | Comando | Resultado |
|---|---|---|
| Default (`VITE_AUTH_PROVIDER` sin declarar) | `npx vitest run <7 archivos>` | **Test Files 7 passed (7) · Tests 70 passed (70)** · `exit 0` |
| Supabase (`VITE_AUTH_PROVIDER=supabase`, `VITE_ENABLE_SUPABASE=true`) | ídem con override de proceso | **Test Files 7 passed (7) · Tests 70 passed (70)** · `exit 0` |
| Build Supabase | `npx vite build` (§3) | **PASS**, `exit 0` |
| `public/version.json` tras las corridas | `sha256` | `8812B340BDFC5B11…CFC072` = **valor pre-fase** ✔ |

No se añadió ni modificó ningún test de producto: el harness es **test-only** y vive aparte.

---

## 18. Files Changed

| Categoría | Archivos | Nota |
|---|---|---|
| **Producto (`src/`, `package.json`, `public/`, `dist/`, Vercel)** | **0** | `product_files: 0` ✔ |
| Harness nuevo (test-only) | `tests/e2e/ch01-a5/run-a5.mjs`, `lib/toolchain.mjs`, `lib/fixture-store.mjs`, `lib/fixture-supabase.mjs`, `lib/static-server.mjs`, `lib/matrix.mjs`, `fixture-selftest.mjs`, `debug-fixture.mjs`, `debug-realtime.mjs`, `debug-realtime-supabase.mjs`, `debug-session.mjs`, `debug-dev.mjs`, `debug-prod-evidence.mjs` | sin dependencias nuevas |
| Informe | `CHACTIVO_CH01_A5_SUPABASE_CORE_BROWSER_E2E_REPORT.md` | este documento |
| Fuera del repo | `%TEMP%\ch01-a5-dist` (artefacto), `%TEMP%\ch01-a5-dist-evidence` (build diagnóstico), `%TEMP%\ch01-a5-evidence` (evidencia JSON/logs), `%TEMP%\ch01-a5-fixture.pfx` | temporales, no versionados |
| Estado de git | **188 → 190 entradas** (+1 `tests/e2e/` del harness, +1 informe); el resto del árbol sucio quedó **byte-igual** | `preserve_dirty_tree` ✔ |

**Si se necesitara un cambio de producto:** el paso 9 ordena **no improvisar una reparación amplia**, documentar el defecto y emitir `CH01_A5_FIX_REQUIRED`. Por eso **no se tocó** `socialService.js` / `supabasePrivateChatService.js` / `ChatPage.jsx` / `NotificationBell.jsx`.

---

## 19. Remaining Risks

| # | Riesgo | Severidad | Detalle / mitigación sugerida |
|---|---|---|---|
| R1 | **El esquema Supabase real no cubre 5 dominios READY** | **Alta** | Sólo lectura (§16.4): 30 tablas, sin `events`, `user_rewards`, `forum_threads`, `user_verifications`, `analytics_events`, `tickets*`, etc. Aunque §8 se arregle, esos dominios no servirán datos hasta que el esquema se aplique (fase propia; **prohibido** en A5) |
| R2 | **Defecto de Realtime por topic duplicado** (§8.1) | **Alta** | `NotificationBell` (header) y `ChatPage` usan el mismo topic `notifications:<uid>`; el segundo `.on()` tras `subscribe()` lanza y tumba la sala. Arreglo esperado en fase de fix (p. ej. cachear/servir el canal existente o compartir suscriptor) |
| R3 | **Rewards sin superficie activa en modo Supabase** | Media | El propio árbol congela el gate de `RewardInboxListener` a Firebase (`public-surface-contract.test.js:159`) y `getUserActiveRewards` no tiene consumidores: la tabla y el adapter existen, la UI no se activa. Decidir en fase funcional: cablear el inbox Supabase (`get_my_active_rewards` ya existe) o reclasificar el dominio |
| R4 | **El certificado del harness es local (fixture), no la Supabase real** | Media | Decisión deliberada para garantizar `remote_database_writes: 0`. El comportamiento real de los 12 dominios contra el proyecto remoto sigue **sin verificar** en navegador |
| R5 | **La certificación usa Chromium headless** | Baja | `HeadlessChrome/156` es el mismo motor que un navegador de escritorio; no se probó modo headed ni otros motores. Si se requiere evidencia "visible", repetir con `headless:false` |
| R6 | **Tickets / Moderation / Admin / Activity** quedaron sin caracterizar por la cascada de §8 | Media | Su estado real en Supabase runtime sólo se podrá medir **después** del fix; hoy se reporta lo observado, sin extrapolar |
| R7 | **GA4/GTM/fonts/dicebear no se bloquearon** | Baja | Fuera del blocklist exigido; no afectaron los flujos certificados. Decidir en A11 si el aislamiento debe ser total |
| R8 | **El harness depende de cachés locales de npx** | Baja | `playwright-core` y `ws` se resuelven por ruta absoluta (documentada). En otra máquina hay que ajustar `CH01_A5_PLAYWRIGHT_CORE` / `CH01_A5_WS` o instalar esas herramientas |
| R9 | **Realtime del fixture no validado desde Node** | Baja | Con `realtime-js` en Node el canal expira (`TIMED_OUT` con timeout `NaN`), pero con `ws` crudo y **en el navegador** el join funciona. Es una limitación de la prueba en Node, no del fixture ni del producto |
| R10 | **Pendientes heredados de A4** | Alta | `VITE_AUTH_PROVIDER` sigue sin verificarse en Vercel; ~136 archivos tracked sin commit; `docs/`, `authProvider.js` y el test de contrato sin trackear (el contrato sólo queda activo al commitear) |
| R11 | **`public/version.json` lo reescriben build/dev/vitest** | Baja | Se restauró byte-exacto cada vez (hash `8812B340…`). Mantiene vigente R2 de A4: el plugin debería ejecutarse sólo con `command === 'build'` |

---

## 20. Final Verdict

### 20.1 Matriz de dominios READY (resultado real)

| # | Dominio | Estado A5 | Por qué |
|---|---|---|---|
| 1 | Auth | **PASS** | UI + login real Supabase + sesión persistida; 0 Firebase |
| 2 | Profiles | PARTIAL | Perfil público ✔; propio no certificable (cascada §8) |
| 3 | Public chat | PARTIAL | Lectura anónima ✔ por Supabase; sala autenticada **cae en ErrorBoundary** (§8.1) |
| 4 | Private chat | PARTIAL | Adaptador respondió en `/home`; apertura no certificable (§8) |
| 5 | Presence | PARTIAL | `room_presence` + `phx_join` ✔; presencia no visible por §8 |
| 6 | Media | PARTIAL | Adaptador demostrado con cliente real (§4.1); flujo de UI no ejercitado |
| 7 | Notifications | PARTIAL | Lectura Supabase ✔; superficie de sala no monta por §8 (misma causa: topic duplicado) |
| 8 | Events | PARTIAL | Adapter Supabase ✔ (`events` + `event_attendees`); superficie cae por §8 |
| 9 | Rewards | PARTIAL | Sin superficie activa en modo Supabase (hallazgo §13); 0 Firebase |
| 10 | Forum | **PASS** | Hilo y respuestas renderizados desde Supabase |
| 11 | Verification | PARTIAL | No hubo petición: `/profile` no montó (§8) |
| 12 | Analytics | **PASS** | `record_analytics_event` en cada page view; 0 Firebase |

**12 dominios probados · 3 certificados (`PASS`) · 9 no certificables · 0 dependencias Firebase encontradas.**

### 20.2 Gate de aceptación

| Gate | Exigido | Resultado |
|---|---|---|
| `browser_real` | true | **true** — Chromium 156 real (Playwright, artefacto compilado servido en localhost) |
| `firebase_block_enabled` | true | **true** — 8 patrones; 1 bloqueo efectivo (OPIN) |
| `ready_domains_tested` | 12 | **12** |
| `ready_domains_functional_without_firebase` | 12 | **3** ❌ |
| `regression_default` | 70/70 | **70/70** ✔ |
| `regression_supabase` | 70/70 | **70/70** ✔ |
| `build_supabase` | PASS | **PASS** ✔ |
| `production_mutations` | 0 | **0** ✔ |
| `remote_database_writes` | 0 | **0** ✔ |

### 20.3 Respuesta a la pregunta principal

> **Si Firebase deja de estar disponible, ¿puede un usuario utilizar el Chatactivo nuevo en sus dominios ya clasificados `SUPABASE_READY`?**

- **La pregunta de aislamiento Firebase se responde que SÍ en los 12 dominios**: con todo el tráfico Firebase bloqueado, **ningún** dominio READY necesitó una llamada Firebase (0 peticiones), no hubo ni un `pageerror` y la app siguió inicializando Supabase (auth, REST, RPC, Storage y Realtime).
- **La pregunta de uso real se responde que HOY NO**: en cuanto el usuario **inicia sesión**, la sala de chat se destruye por un defecto del camino Supabase (§8.1) y arrastra a la mayoría de dominios. Con Firebase bloqueado el usuario puede autenticarse, ver el perfil público, leer el foro y navegar landings, pero **no puede chatear**.

### 20.4 Estado emitido (uno solo)

```
CH01_A5_FIX_REQUIRED
```

**Justificación exacta de este estado y no otro**

- **Es `FIX_REQUIRED`** porque **se necesita un cambio de producto** para poder certificar los 12 dominios. El paso 9 del encargo es explícito: *«if_product_change_needed: no improvisar una reparación amplia; documentar defecto y emitir `CH01_A5_FIX_REQUIRED`»*. El defecto está documentado con mecanismo, archivos y líneas, y con evidencia reproducible en tres artefactos (§8.1).
- **Matiz que se declara de forma transparente:** `CH01_A5_FIX_REQUIRED` está definido en el encargo como *«se encontró una dependencia Firebase real en un dominio que debía ser Supabase-ready»*. A5 **no** encontró ninguna dependencia Firebase (0 peticiones Firebase en los 12 dominios). El bloqueante es un **defecto del camino Supabase** (Realtime/topic duplicado). Se emite `FIX_REQUIRED` porque es el estado que el propio encargo manda emitir cuando hace falta tocar producto; si el propietario prefiere leerlo como *"devuelve lo que se encontró (dependencia Firebase)"*, la etiqueta equivalente sería `PARTIAL`.
- **No es `PASS`** porque sólo 3 de 12 dominios quedaron certificados (el gate exigía 12/12).
- **No es `PARTIAL` en su sentido de "deuda menor"** aunque 9 dominios estén en `PARTIAL` a nivel de dominio: la causa es **una sola** y **requiere tocar producto**, que es exactamente el disparador de `FIX_REQUIRED`.
- **No es `BLOCKED`** porque el entorno local **sí** permitió una certificación real en navegador (esto es, precisamente, lo que A3 no pudo hacer).
- **No es `CONFLICT`** porque ningún archivo fue modificado externamente durante la fase y el árbol sucio se preservó.

### 20.5 Qué haría falta para cerrar 12/12 (propuesta, no ejecutada)

1. **Reparar el defecto de Realtime (§8.1)** en `supabasePrivateChatService.subscribeToNotifications`: un solo productor del topic `notifications:<uid>` (canal cacheado con múltiples listeners, o suscriptor compartido), y que un segundo suscriptor **no** llame `.on()` sobre un canal ya `subscribe()`d.
2. **Decidir Rewards** (§19-R3): cablear `get_my_active_rewards` en la UI Supabase o reclasificar el dominio a `PARTIAL_FIREBASE_RESIDUE`.
3. **Confirmar el esquema Supabase real** (§19-R1): aplicar las migraciones en el proyecto destino **en su propia fase** (prohibido en A5).
4. **Repetir A5** con el fix aplicado: reutilizar tal cual `tests/e2e/ch01-a5/run-a5.mjs --mode=matrix` (el harness queda listo para re-ejecución).

---

## STOP

Fase CH-01 A5 finalizada. **No** hubo deploy, commit, push, cambios en Vercel, migraciones, activación/migración de OPIN, migración de Admin/Activity, ni escrituras remotas de ningún tipo. El árbol sucio quedó **igual** que al empezar (188 → 190 entradas: `tests/e2e/` del harness + este informe; 141 archivos tracked ya modificados siguen sin tocarse), `public/version.json` volvió a su hash pre-fase (`8812B340…`), el `dist/` del repo no se tocó, ningún proceso ajeno se detuvo y ninguna petición del navegador salió hacia infraestructura de producción.

Estado emitido (único):

```
CH01_A5_FIX_REQUIRED
```
