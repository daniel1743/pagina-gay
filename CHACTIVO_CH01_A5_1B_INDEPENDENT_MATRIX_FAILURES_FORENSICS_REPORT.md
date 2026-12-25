# CHACTIVO · CH-01 · A5.1B — FORENSE DE LOS FALLOS INDEPENDIENTES DE LA MATRIZ A5

```
id:      CHACTIVO_CH01_A5_1B_INDEPENDENT_MATRIX_FAILURES_FORENSICS
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.1B — INDEPENDENT A5 MATRIX FAILURES FORENSICS
mode:    STRICT_READ_ONLY_AND_TEST_ONLY_FORENSICS
fecha:   2026-10-17 (local -03:00)
anterior: A5.1 -> CH01_A5_1_PARTIAL
estado:  CH01_A5_1B_MIXED
```

> **Resultado en una frase:** los 8 `Listen/channel` bloqueados se reparten **6 room-scoped** (sólo aparecen en
> `/chat/principal`, ninguno en `/home`, `/premium`, `/profile` ni `/events`) y **2 de OPIN** (esperados); el
> consumidor concreto de los 6 **no es observable en runtime** (el stack del initiator sólo contiene frames internos de
> Firestore) y **todos los call-sites estáticos montables en la sala están guardados por Supabase** → ownership de módulo
> **UNKNOWN**, clase **LEGACY_MOUNTED_BUT_NON_REQUIRED**. Además: campana = **FALSE_POSITIVE** (selector imposible
> `svg.lucide-bell`), modal de privados = **HARNESS_INTERACTION**, `/profile` = **PRODUCT_SUPABASE_DEFECT** (guard sin
> estado de carga), chat send = **HARNESS_INTERACTION** (probable), rewards = **EXPECTED_UNIMPLEMENTED_SURFACE**.
> Veredicto: **`CH01_A5_1B_MIXED`**.

---

## 1. Preflight

| Comprobación | Valor | Esperado | OK |
|---|---|---|---|
| `package.json` name | `chactivo` | `chactivo` | ✔ |
| Branch | `integrar-cambios` | `integrar-cambios` | ✔ |
| HEAD | `4634076a547962c3584cf1a09f1ac8c967cacffd` | idéntico | ✔ |
| `git status --porcelain` | **194** entradas (142 tracked + 52 untracked) | 194 tras A5.1 | ✔ |
| Informe A5.1 | `CHACTIVO_CH01_A5_1_REALTIME_NOTIFICATION_CHANNEL_REPAIR_REPORT.md` | existe | ✔ |
| Reparación Realtime presente | 10 marcas (`notificationSubscriptionRegistry`, `releaseNotificationSubscriptions`, `getNotificationSubscriptionRegistrySnapshot`) | presente | ✔ |
| Suite de ciclo de vida | `tests/realtime-notification-registry.test.js` (10 tests) | presente | ✔ |

**No se activa `CH01_A5_1B_WRONG_WORKTREE`.**

---

## 2. Frozen A5.1 Baseline

Hashes capturados **al inicio y verificados al final** (ninguno cambió en esta fase):

| Archivo | SHA-256 (16) |
|---|---|
| `src/services/supabasePrivateChatService.js` (reparación A5.1) | `DEEDFDFBB13A5AFE` |
| `tests/realtime-notification-registry.test.js` | `2FB2DD6A1567311C` |
| `tests/e2e/ch01-a5/run-a5.mjs` | `CA024EF74E7A1B51` |
| `tests/e2e/ch01-a5/lib/matrix.mjs` | `6367C64C9253A57C` |
| `tests/e2e/ch01-a5/lib/fixture-supabase.mjs` | `FC3C003C15D46702` |
| `src/contexts/AuthContext.jsx` | `4396A73D2434610A` |
| `src/config/supabase.js` | `17553E476BEAD84C` |
| `src/config/firebase.js` | `F5A52F425DF940FD` |
| `src/services/presenceService.js` | `10780546484B6E91` |
| `src/services/socialService.js` | `C8690E4B0E13D8F8` |
| `src/services/analyticsService.js` | `E3CB5D9D5A7B08E6` |
| `src/services/rewardsService.js` | `3257AC1B68D1705` |

**A5.1 no se reabre**: el límite reparado no muestra regresión (0 apariciones de `cannot add …`, sala renderizada).

---

## 3. Firebase Request Inventory

**Bloqueo Firebase activo** (8 patrones) + logging de red con CDP (`Network.requestWillBeSent`: URL, método, documento
de origen, tipo de initiator y stack hasta 60 frames) + **dos sondas con servidor de desarrollo** (fuentes sin minificar)
para intentar el caller de producto.

### 3.1 Inventario del run A5.1 (matriz oficial, producción, Firebase bloqueado)

| # | Dominio/escenario | Ruta | Método | Endpoint | Bloqueada |
|---|---|---|---|---|---|
| 1 | `public_chat` | `/chat/principal` | POST | `firestore.googleapis.com/.../Firestore/Listen/channel` | ✔ abortada |
| 2 | `presence` | `/chat/principal` | POST | idem | ✔ |
| 3 | `notifications` | `/chat/principal` | POST | idem | ✔ |
| 4 | `rewards` | `/chat/principal` | POST | idem | ✔ |
| 5 | `analytics` | `/chat/principal` | POST | idem | ✔ |
| 6 | `private_chat` | `/chat/principal` | POST | idem | ✔ |
| 7 | `opin` (blocked domain) | `/opin` | POST | idem | ✔ (esperada) |
| 8 | `opin` (blocked domain) | `/opin` | GET | idem | ✔ (esperada) |

Proyecto destino: `projects/chat-gay-3016f` (Firebase legacy del repo). **6/8 son la misma petición lógica repetida en
cada carga de `/chat/principal`; 2/8 son el listener propio de OPIN (POST+GET del mismo canal).**

### 3.2 Confirmación de alcance por ruta (sonda dev, sesión Supabase real)

| Ruta | Requests Firestore (ventana) | Bell DOM | Botones |
|---|---|---|---|
| `/home` (tras login, sin navegar) | **0** | 0 | 5 |
| `/chat/principal` (25 s) | **3** (reintentos del mismo canal) | 0 | 7 |
| `/chat/principal` (reload, 25 s) | **3** | 0 | 7 |
| `/premium` (15 s) | **0** | 0 | 5 |
| `/profile/:id` | 0 | — | — |
| `/chat/evento_fixture` | 0 | — | — |
| `/opin` | 2 (POST+GET) | — | — |

⇒ El listener es **room-scoped** (no app-wide): aparece sólo al montar la sala y **una vez por carga** (los 3 registros
son handshake + reintentos del mismo target, no 3 listeners).

### 3.3 Stack del initiator

En las 3 sondas, el `initiator.stack` contiene **únicamente** frames del SDK
(`node_modules/.vite/deps/firebase_firestore.js`, p. ej. `h.ea:2019`, `Eb:1275`, `Cb:1249`) — **ningún frame de producto**.
Se intentó además atribución por *breakpoints* CDP en los 25 call-sites candidatos; la sonda se colgó por pausas en rutas
calientes y se abortó **sin escribir nada**. Conclusión honesta: **el caller de producto no es observable con la
instrumentación disponible**.

---

## 4. Firebase Ownership Map

### 4.1 Clasificación (conteo exacto)

| Clasificación (paso 4) | Conteo | Detalle |
|---|---|---|
| `ACTIVE_PRODUCT_DEPENDENCY` | **0** | Ninguna funcionalidad requerida depende del listener: la sala renderiza y sus datos llegan por Supabase REST/Realtime |
| `LEGACY_MOUNTED_BUT_NON_REQUIRED` | **6** | Las 6 peticiones room-scoped de `/chat/principal` (public_chat, presence, notifications, rewards, analytics, private_chat) |
| `HARNESS_ONLY` | **0** | Aparecen también en sonda dev con navegador normal y sesión real |
| `OPIN_EXPECTED` | **2** | POST + GET de `/opin` (OPIN deliberadamente sin migrar) |
| `UNKNOWN` (ownership de módulo) | **6** | Los mismos 6 room-scoped: clase probada, **módulo/caller no probado** |

### 4.2 Auditoría de call-sites (40 `onSnapshot` + `getDoc`/`getDocs`)

| Archivo:línea | Guardado por Supabase | ¿Montado en `/chat/principal` en modo Supabase? | Resultado |
|---|---|---|---|
| `AuthContext.jsx:703` (`users/{id}`) | n/a — **provider Firebase no montado** (`AuthProvider` → `SupabaseAuthProvider`) | No | descartado |
| `presenceService.js:349`, `:423`, `:148` | ✔ (`327`, `393`) | Sí (rama Supabase) | descartado |
| `chatService.js:717`, `:1340`, `:842/877/1427` | ✔ (`695`, `1318`; escrituras) | Sí (rama Supabase) | descartado |
| `socialService.js:2096/2357/2426/2462` | ✔ (`useSupabasePrivateChat`) | Sí (rama Supabase) | descartado |
| `systemNotificationsService.js:324` | ✔ (`292`) | Sí (rama Supabase) | descartado |
| `rewardsService.js:542/763` + `getDoc` 86/277/408/500 | ✔ + **gate de UI** (`App.jsx:208`) | No | descartado |
| `featuredAdsService.js:153/187` | ✔ (`138`, `172`) | Sí (rama Supabase; `GET featured_ads`) | descartado |
| `topParticipantsService.js:472/555/583/612` | ✔ (`461`, `508`) | Sí (rama Supabase) | descartado |
| `analyticsService.js:484/874` | ✔ (`478`, `864`) | Sí (rama Supabase; RPC observada) | descartado |
| `eventosService.js:184` | ✔ | Sí sólo en sala de evento | descartado |
| `esenciasService.js:206/227` | ✔ | No | descartado |
| `blockService.js:128` | ✔ (`123`) | Sí (rama Supabase; `GET blocks`) | descartado |
| `chatStatesService.js:130/187` | ✔ (`89`, `112`, `152`) | Sí (rama Supabase) | descartado |
| `limitService.js:198/250/293` | ✔ (`175`, `227`, `278`) | Sí (rama Supabase) | descartado |
| `messageDeliveryService.js:93/149` | ✔ (`84`, `141`) | Sí (rama Supabase) | descartado |
| `antiSpamService.js:979` | ✔ (`963`) | Sí (rama Supabase) | descartado |
| `badgeService.js:79/107` | ✔ (`62`, `97`) | Sí (rama Supabase) | descartado |
| `verificationService.js:39/251/308` | ✔ (`23`, `155`, `237`, `291`) | Sí (rama Supabase) | descartado |
| `userService.js:159/239/268` (+`getDocs`) | ✔ (todas; `390-445`) | Sí (rama Supabase) | descartado |
| `AvatarMenu.jsx:118` (`getDoc`) | ✔ (`111`) | Sí | descartado |
| `Header.jsx:73` (`getDoc`) | n/a | No (header global, no en sala) | descartado |
| `PrivateChatWindow.jsx:442/582` | legacy **bloqueado** | No | descartado |
| `PrivateChatWindowV2.jsx:365/639` | ✔ (`347`, `478`, `618`) | Sólo con privado abierto | descartado |
| Admin (`AdminPage:360`, `AdminChatWindow:178`, `adminService`, `sanctions`, `ticket`, `tarjeta`, `moderation`) | admin/baul | No | descartado |
| `activityService.js` (`getDocs` ×8) | ✘ **sin guard** | **No**: sólo lo importa `ActivityDashboardModal` | descartado por montaje |
| `lib/avatars/avatarStorage.js:87` (`getDoc`) | ✘ **sin guard** | **No**: `loadAvatarSelection` sin call-sites | descartado por montaje |
| `utils/chatDiagnostics.js:324` | ✘ sin guard | Importado por `ChatPage:96`, pero el listener sólo se crea con `window.runChatDiagnostics()` | descartado (on-demand) |

### 4.3 Conclusión de ownership

- **Dominio:** probado — sólo `/chat/principal`.
- **Módulo/caller:** **UNKNOWN** — no observable (stacks sólo del SDK) y **ningún call-site montable en la sala queda sin guardar**.
- **Impacto:** **no rompe comportamiento visible** (sala renderiza, `pageErrors=0`, datos de sala por Supabase). Es
  **residuo legacy** de un listener Firestore que monta la sala; retirarlo exige un build instrumentado (parche de
  `firebase_firestore` en dev para capturar el caller), **no realizado aquí** (fase read-only).

---

## 5. Chat Send

| Observación | Resultado |
|---|---|
| Secuencia | `textarea` presente (1) → `fill("A5.1B probe send")` → `press("Enter")` → espera 5 s |
| Handler de producto | `ChatInput.jsx:1802` `onKeyDown` → `handleSubmit` (`:717`) → `onSendMessage` → `ChatPage.jsx:5968` `handleSendMessage` |
| Proveedor seleccionado | Supabase (`isSupabaseAuthEnabled()` → `chatService.sendMessage` → `supabaseChatService.sendMessage`) |
| ¿Handler invocado? | **No observable**: sin `POST /rest/v1/messages` y sin error de red |
| ¿Falló antes de red? | Sin rastro: **no** apareció el modal de nickname (`nicknameModalDetected=false`) |
| ¿El harness dispara el submit? | **Probablemente no** |

**Clasificación:** `HARNESS_INTERACTION_DEFECT` (**probable**, con incertidumbre residual): el camino de producto está
presente y cableado y la sonda no reproduce ningún error de producto. Siguiente paso: clic real en `button[type="submit"]`
en lugar de `Enter`, capturando `console` del handler.

---

## 6. Profile Auth Redirect

| Paso | Evidencia |
|---|---|
| Sesión Supabase | `localStorage['supabase.auth.token']` presente tras login; `/home` renderiza `A5 Self` |
| Ruta protegida | `App.jsx:637-639` → `/profile` envuelto en `<PrivateRoute>` |
| Guard | `App.jsx:75-78`: `const { user } = useAuth(); return user && !user.isGuest ? children : <Navigate to="/auth" />;` |
| Hidratación | `SupabaseAuthProvider` arranca `user=null` y lo hidrata en `onAuthStateChange` + `ensureSupabaseProfile` (async) |
| Resultado | Navegación directa a `/profile` durante el boot → `user` aún `null` → redirección a `/auth` (2/2 sondas) |

**Clasificación:** `PRODUCT_SUPABASE_DEFECT` — el guard **no consulta `loading/authReady`**; un deep-link a `/profile`
(y `/home`, que también redirige) ocurre antes de la hidratación. No tiene relación con Realtime ni con A5.1.

---

## 7. Notification Bell Preconditions

| Hipótesis | Evidencia | Veredicto |
|---|---|---|
| Falta contexto de usuario | Login OK; `/chat/principal` muestra `A5 Self`; `GET /rest/v1/notifications` (efecto que exige `user.id`) | **descartada** |
| `NotificationBell` null por guest | `is_guest = Boolean(authUser.is_anonymous)` → `false` con login por password | **descartada** |
| El selector del harness no puede coincidir | `lucide-react@0.292.0`: `className: 'lucide lucide-bell'` y **después** `...rest` (que trae `className="w-5 h-5"`) → el `svg` final **no lleva `lucide-bell`** | **CONFIRMADA** |
| El botón no existe | Sala: `buttonCount=7` (5 en `/home`) ⇒ 2 botones extra en el header de sala; ningún `svg` del DOM contiene `bell` | compatible con "existe, sin clase" |

**Clasificación:** `FALSE_POSITIVE` (defecto de selector del harness, no de producto).
`notifications` seguirá en `PARTIAL` mientras el check use `button:has(svg.lucide-bell)`.

---

## 8. Private Chat Modal

| Paso | Evidencia |
|---|---|
| Elemento disparador | `button:has-text("A5 Otro")` (tarjeta de participante) — `count=1`, **`isVisible=false`** |
| Click real | ❌ timeout (elemento no visible) |
| Click DOM (fallback de `clickFirstUserCard`) | ✔ ejecutado (`clicked='dom'`) |
| Transición de estado | **Ninguna**: `modalText` idéntico al de la sala; no apareció `UserActionsModal` |
| Peticiones Supabase del escenario | sólo carga de sala (`profiles`, `notifications`, `featured_ads`, `blocks`, `messages`, `room_presence`, `auth/user`, analytics); **0** a `conversations`/`private_messages` |
| Causa | la tarjeta vive en la **sidebar/tab colapsada** a 1440×900; sin abrirla, el nodo existe pero no es interactuable |

**Clasificación:** `HARNESS_INTERACTION_DEFECT` — el harness no abre la sidebar ni el modal; el producto no muestra
ningún error (`pageErrors=0`). Siguiente paso: abrir la sidebar (botón de menú) antes de clicar la tarjeta, o usar el
botón "Mensaje privado" del modal.

---

## 9. Rewards

| Pregunta | Evidencia | Respuesta |
|---|---|---|
| ¿Hay superficie Supabase prevista? | `rewardsService.subscribeToUserRewards` **sí** tiene rama Supabase (`user-rewards:<uid>` sobre `user_rewards`) | sí, a nivel servicio |
| ¿La UI se monta en modo Supabase? | `App.jsx:208` `if (isSupabaseAuthEnabled() || !user?.id || …) return;` en `RewardInboxListener` | **no, por diseño** |
| ¿Está congelado por contrato? | `tests/public-surface-contract.test.js:159` exige exactamente ese gate | sí |
| ¿Falta la tabla en el proyecto real? | A5 §16.4: `user_rewards` ausente (`404 PGRST205`) | sí |
| Matrix | `reward surface loads ok=false` (`user_rewards=0`, `modal=false`) | coherente |

**Clasificación:** `EXPECTED_UNIMPLEMENTED_SURFACE` (primaria) + `EXPECTED_MISSING_SCHEMA` (condición de A5.2).
No es un defecto de producto ni una dependencia Firebase.

---

## 10. Domain Matrix Reclassification

| Dominio | Estado A5.1 | Dependencia de producto | Dependencia de harness | Dependencia de esquema | Firebase | Blocker exacto | Siguiente fase |
|---|---|---|---|---|---|---|---|
| **Auth** | PASS | — | — | — | 0 | — | cerrado |
| **Profiles** | PARTIAL | **sí** (guard sin loading) | — | — | 0 | deep-link `/profile` → `/auth` | **A5.1C (fix de guard)** |
| **Public chat** | PARTIAL | no | **sí** (submit) | — | 1 (residuo) | `Enter` no dispara POST; listener Firestore room-scoped | A5.1C (harness) + A5.1D (residuo) |
| **Private chat** | PARTIAL | no | **sí** (sidebar cerrada) | — | 1 (residuo) | modal no abierto | A5.1C (harness) |
| **Presence** | PARTIAL | no | no | — | 1 (residuo) | sólo el check `no Firebase` | A5.1D |
| **Media/uploads** | PARTIAL | no | no | — | 0 | depende de Profiles (sin `/profile` no hay input) | tras A5.1C |
| **Notifications** | PARTIAL | no | **sí** (selector `svg.lucide-bell`) | — | 1 (residuo) | check imposible de satisfacer | A5.1C (selector) |
| **Events** | **PASS** | — | — | — | 0 | — | cerrado |
| **Rewards** | PARTIAL | no | expectativa inválida | **sí** (`user_rewards`) | 1 (residuo) | superficie no montada por diseño | **A5.2** (+ decisión funcional) |
| **Forum** | **PASS** | — | — | — | 0 | — | cerrado |
| **Verification** | PARTIAL | **sí** (guard) | — | — | 0 | hereda `/profile` → `/auth` | tras A5.1C |
| **Analytics** | PARTIAL | no | no | — | 1 (residuo) | sólo el check `no Firebase` (la ruta escribe por RPC) | A5.1D |

---

## 11. Product vs Harness vs Schema

| Categoría | Fallos | Detalle |
|---|---|---|
| `PRODUCT_FIREBASE_DEPENDENCY` | **0** | Ninguna superficie requerida depende de Firebase para funcionar (la sala opera por Supabase) |
| `PRODUCT_SUPABASE_DEFECT` | **1** | `/profile` (y `/home`) redirigen a `/auth` en deep-link por guard sin estado de carga |
| `HARNESS_AUTH_SESSION_DEFECT` | **0** | La sesión Supabase se establece y persiste en las sondas |
| `HARNESS_INTERACTION_DEFECT` | **2 confirmados + 1 probable** | campana (selector), privados (sidebar cerrada), chat send (Enter sin submit) |
| `FALSE_POSITIVE` | **1** | check de campana (`svg.lucide-bell`) |
| `EXPECTED_MISSING_SCHEMA` | **1** | `user_rewards` (y el resto de tablas de A5.2) |
| `EXPECTED_UNIMPLEMENTED_SURFACE` | **1** | Rewards en modo Supabase |
| `LEGACY_MOUNTED_BUT_NON_REQUIRED` (Firestore) | **6** | listener(s) room-scoped sin ownership de módulo probado |
| `OPIN_EXPECTED` (Firestore) | **2** | `/opin` POST + GET |
| `UNKNOWN` | **1** (ownership de los 6) | requiere build instrumentado |

---

## 12. A5.2 Boundary Decision

```
MIXED_REPAIR_PLAN_REQUIRED
```

Motivo: los fallos restantes **no** se explican sólo por esquema desplegado. Conviven **cuatro** categorías independientes:

1. **Harness** (campana/selector, privados/sidebar, chat send/submit) → impide certificar aunque el producto esté bien.
2. **Producto** (guard de `/profile` sin estado de carga) → rompe deep-links con sesión válida.
3. **Residuo Firebase room-scoped** (6 `Listen/channel`, ownership de módulo sin probar) → debe aislarse antes de afirmar
   `firebase_dependencies_ready_domains: 0`.
4. **Esquema/superficie** (`user_rewards` y tablas de A5.2; Rewards sin UI Supabase por diseño).

**Orden recomendado (fases separadas, sin mezclar):**

| Orden | Fase propuesta | Alcance | Por qué antes |
|---|---|---|---|
| 1 | **A5.1C — harness certification fixes** | selector de campana, abrir sidebar antes de clicar tarjeta, clic en `button[type=submit]` | Desbloquea Profiles/Media/Verification/Notifications/Private chat con cambios **test-only** y sin tocar producto |
| 2 | **A5.1E — profile guard hydration** | `PrivateRoute`/`HomeRoute` respetan `loading/authReady` | 1 cambio pequeño de producto, desbloquea Profiles, Media y Verification |
| 3 | **A5.1D — Firestore room residue** | build instrumentado (parche de `firebase_firestore` en dev) para probar el caller; retirar el listener | Necesario para el gate `firebase_dependencies_ready_domains: 0` |
| 4 | **A5.2 SCHEMA TRUTH** | aplicar/verificar esquema real (`events`, `user_rewards`, `forum_threads`, `user_verifications`, `analytics_events`, `tickets*`) + decidir superficie Rewards | Sólo tiene sentido cuando 1-3 estén cerrados |

**No** se propone tocar OPIN, Tickets, Admin ni Mercado Pago en ninguna de estas fases.

---

## 13. Files Changed

| Categoría | Archivos | Cambio |
|---|---|---|
| **Producto (`src/`)** | **0** | `product_files_changed: 0` ✔ |
| **Tests del repo** | **0** | `tests_changed: 0` ✔ (no se tocó harness ni suite) |
| **Migraciones / esquema** | **0** | `migrations_changed: 0` ✔ (39 migraciones, intactas) |
| Informe | `CHACTIVO_CH01_A5_1B_INDEPENDENT_MATRIX_FAILURES_FORENSICS_REPORT.md` | **nuevo** (este documento) |
| Fuera del repo (`%TEMP%`) | `ch01-a51b-firestore-probe.mjs/.log`, `ch01-a51b-auth-probe.mjs/.log`, `ch01-a51b-longprobe.mjs/.log`, `ch01-a51b-attribution.mjs` (abortada), `ch01-a51b-*.json`, `ch01-a51b-version-original.json` | sondas de sólo lectura |
| `public/version.json` | reescrito por el dev server de las sondas y **restaurado byte-exact** (`B06E47FE…`, blob `0bfe216d`) | ✔ |
| Git | `reset/clean/stash/restore = 0` · `commit/push/deploy = 0` | ✔ |

**Integridad:** la reparación A5.1 conserva su hash `DEEDFDFBB13A5AFE…`; `remote_writes: 0`; `production_writes: 0`.

---

## 14. Final Verdict

```
CH01_A5_1B_MIXED
```

**Significado (contrato de la fase):** los fallos restantes abarcan **múltiples categorías independientes** que exigen
fases separadas y acotadas.

**Síntesis de la evidencia:**

1. **Los 8 `Listen/channel` están inventariados y clasificados**: **6 room-scoped** (`/chat/principal`, clase
   `LEGACY_MOUNTED_BUT_NON_REQUIRED`, ownership de módulo `UNKNOWN`) + **2 de OPIN** (`OPIN_EXPECTED`).
   **No hay ninguna dependencia Firebase activa requerida** (`ACTIVE_PRODUCT_DEPENDENCY = 0`).
2. **Campana = `FALSE_POSITIVE`**: `lucide-react` sobrescribe `className`, así que `svg.lucide-bell` es inalcanzable;
   el producto **sí** tiene usuario y lee notificaciones por Supabase.
3. **Privados = `HARNESS_INTERACTION_DEFECT`**: tarjeta presente pero no visible (sidebar cerrada); click DOM sin transición.
4. **Chat send = `HARNESS_INTERACTION_DEFECT` (probable)**: handler de producto cableado, sin POST y sin modal de guest.
5. **`/profile` = `PRODUCT_SUPABASE_DEFECT`**: guard sin estado de carga; sesión válida redirigida a `/auth` en deep-link.
6. **Rewards = `EXPECTED_UNIMPLEMENTED_SURFACE` + `EXPECTED_MISSING_SCHEMA`** (gate por contrato y tabla ausente).
7. **A5.1 sigue cerrado y sin regresión**: 10/10 lifecycle, matriz sin `cannot add …`, sala renderizando.

**Handoff:** ejecutar **A5.1C (harness)** → **A5.1E (guard de perfil)** → **A5.1D (residuo Firestore con build
instrumentado)** → **A5.2 SCHEMA TRUTH**. Nada de esto se implementó aquí.

---

## STOP

Fase `CH-01 A5.1B` finalizada en modo **read-only + test-only**. No hubo cambios de producto, tests, esquema, migraciones,
harness, OPIN, Rewards, Admin, Firebase, ni escrituras remotas/producción; **no** hubo commit/push/deploy ni
`git reset/clean/stash`. La única escritura en el repo es este informe.

Estado emitido (único):

```
CH01_A5_1B_MIXED
```



