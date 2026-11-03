# CHACTIVO · CH-01 · A5.1E — REPARACIÓN DE HIDRATACIÓN DE SESIÓN EN RUTAS PROTEGIDAS

```
id:      CHACTIVO_CH01_A5_1E_PROFILE_AUTH_HYDRATION_REPAIR
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.1E — SUPABASE PROFILE AUTH HYDRATION / PRIVATE ROUTE REPAIR
mode:    STRICT_SCOPED_PRODUCT_FIX_AND_CERTIFICATION
fecha:   2026-10-17 (local -03:00)
anterior: A5.1C -> CH01_A5_1C_PARTIAL
estado:  CH01_A5_1E_PASS
```

> **Resultado en una frase:** el guard de rutas dejó de tratar "cargando" como "no autenticado": con una sesión Supabase
> válida, un deep-link a `/profile` **permanece en `/profile`** y renderiza el contenido (antes rebotaba a `/auth` en
> 450 ms), mientras un usuario **sin sesión sigue siendo redirigido** a `/auth`; 4/4 mutaciones detectadas y regresión
> completa verde → **`CH01_A5_1E_PASS`**.

---

## 1. Preflight

| Comprobación | Valor | Esperado | OK |
|---|---|---|---|
| Repo | `chactivo` | `chactivo` | ✔ |
| Branch | `integrar-cambios` | idéntico | ✔ |
| HEAD | `4634076a547962c3584cf1a09f1ac8c967cacffd` | idéntico | ✔ |
| Hash A5.1 (servicio Realtime) | `DEEDFDFBB13A5AFE…` | empieza `DEEDFDFB` | ✔ |
| Lifecycle A5.1 | 10 tests | 10/10 | ✔ (§11) |
| Migraciones | **39** | 39 | ✔ |
| Harness A5.1C | `tests/e2e/ch01-a5/lib/matrix.mjs` + `tests/a5-harness-contract.test.js` | presentes | ✔ |
| Escritor concurrente | `git diff` vs checkpoint A5.1C = sólo servicio A5.1 + harness | ninguno | ✔ |
| Hashes auth iniciales | `App.jsx 2EE64E77…`, `AuthContext 4396A73D…`, `SupabaseAuthProvider 87A15C82…` | — | ✔ |

**No se activa `CH01_A5_1E_WRONG_WORKTREE` ni `CH01_A5_1E_CONFLICT`.**

---

## 2. Before-fix Reproduction

Se usó el **artefacto pre-fix inmutable** (build Supabase de A5.1C, `%TEMP%\ch01-a51-dist`) servido con el fixture local
(HTTPS 54443) — sin dev-server ni HMR, para que la medición sea del producto exacto.

| Caso | Sesión | Timeline observada | Resultado |
|---|---|---|---|
| `unauthenticated-deep-link` | sin sesión | `/profile` → **`/auth` @450 ms** | ✔ redirección correcta |
| `authenticated-deep-link` | `supabase.auth.token` presente | `/profile` → **`/auth` @450 ms** | ❌ **defecto reproducido** |
| `logout-then-profile` | sin sesión | `/profile` → **`/auth` @300 ms` | ✔ redirección correcta |

Evidencia (`%TEMP%\ch01-a51e-before.json`): en el caso autenticado, `session=True` desde el primer sample (0 ms) y aun así
el guard redirigió; `profileVisible=false`, `ErrorBoundary=false` (no fue un crash, fue el guard).

**Conclusión:** el defecto **no** depende del backend ni de la red: el guard decide con `user` aún `null` durante la
hidratación.

---

## 3. Auth Hydration Trace

| Pregunta | Respuesta verificada |
|---|---|
| ¿Qué estado significa "hidratación incompleta"? | `loading === true`. `SupabaseAuthProvider` arranca con `loading=true` (`:49`) y lo mantiene mientras `hydrateUser()` ejecuta `ensureSupabaseProfile` + contacto privado; sólo pasa a `false` al resolver (`:100`, `:106`). `FirebaseAuthProvider` también arranca en `true` (`AuthContext.jsx:273`). |
| ¿Qué estado significa "definitivamente no autenticado"? | `loading === false` **y** ausencia de usuario válido (`!user` o `isGuest/isAnonymous`). |
| ¿`PrivateRoute` los distinguía? | **No.** Antes: `const { user } = useAuth(); return user && !user.isGuest ? children : <Navigate to="/auth" />;` (`App.jsx:75-78`) — sin `loading`. |
| ¿Podía redirigir antes de que la sesión se resolviera? | **Sí**, y ocurría a los ~450 ms con la sesión ya persistida en `localStorage`. |
| `authReady` | Existe (`SupabaseAuthProvider:50`, `AuthContext:274`) y se pone a `true` sólo si hay usuario. **No se usa como "pendiente"** porque, tras una sesión nula, queda `false` de forma permanente y bloquearía la redirección legítima. |
| ¿`getSession`/`onAuthStateChange`? | `SupabaseAuthProvider` usa `supabase.auth.onAuthStateChange` (`:110`); el primer callback puede llegar después del primer render ⇒ la ventana de carrera existe por diseño. |

**Conclusión:** la fuente de verdad de "pendiente" es **`loading`**, no `authReady` ni `user`.

---

## 4. PrivateRoute Repair

**Nuevo módulo puro** `src/routing/authGuard.js` (sin React, sin timers, sin polling, sin Firebase):

```js
resolveProtectedRoute({ loading, user, allowGuests = false }) →
  loading            ? 'pending'   // no se decide nada
  : user válido      ? 'allowed'
  :                    'redirect'
```

**Cableado en `src/App.jsx`:**

| Guard | Antes | Ahora |
|---|---|---|
| `PrivateRoute` | `user ? children : <Navigate to="/auth" />` | `pending → <RouteHydrationPending />` · `allowed → children` · `redirect → /auth` (con `replace`) |
| `HomeRoute` | `!user || guest → /chat/principal` | mismo contrato: `pending → <RouteHydrationPending />` · `allowed → children` · `redirect → /chat/principal` |
| `LandingRoute` | sin cambios (no redirige por auth) | sin cambios |

`RouteHydrationPending` es un estado visible mínimo (`role="status" aria-live="polite"`, spinner + «Verificando sesión…»).

**Semántica preservada:**
- `loading` **nunca** se interpreta como autenticado ni como no autenticado.
- Invitados/anónimos siguen sin acceso a rutas privadas (`isGuestIdentity`).
- Un usuario sin sesión **sí** se redirige, pero **sólo después** de que `loading` sea `false`.
- Sin `setTimeout`, sin `sleep`, sin bypass global, sin fallback a Firebase.

---

## 5. Auth State Matrix

| Caso | Estado | Esperado | Resultado |
|---|---|---|---|
| C1 | `loading=true, user=null` | sin redirección | ✔ `pending` |
| C2 | `loading=false, user` | ruta protegida | ✔ `allowed` |
| C3 | `loading=false, user=null` | `/auth` | ✔ `redirect` |
| C4 | sesión Supabase persistida (usuario tras hidratar) | `/profile` renderiza | ✔ navegador: permanece en `/profile`, `profileVisible=true` |
| C5 | navegación interna `/home` → `/profile` | PASS | ✔ misma decisión (`allowed`) |
| C6 | logout → `/profile` | `/auth` | ✔ navegador: `/auth` @450 ms |
| C7 | hidratación demorada | `pending`, nunca redirección prematura | ✔ `pending` (con y sin usuario) |
| C8 | `getSession` resuelve `null` | redirige sólo tras resolver | ✔ `pending` → (resuelto null) → `redirect` |
| extra | invitado/anónimo | nunca identidad autenticada | ✔ `redirect` |

Unit: `tests/protected-route-contract.test.js` → **10/10 PASS** (`%TEMP%\ch01-a51e-guard.log`).

---

## 6. Real Browser Deep Link

Artefacto: **build Supabase post-fix** (`%TEMP%\ch01-a51e-dist`, `✓ built`, 72 assets) servido con el fixture local;
`VITE_AUTH_PROVIDER=supabase`, sesión válida (`supabase.auth.token`).

| Requisito | Resultado |
|---|---|
| `final_route` | **`/profile`** (sin redirección durante 3,6 s de timeline) |
| `auth_redirect_count` | **0** |
| `protected_content_visible` | **true** (`A5 Self`, `Editar Perfil`, `Crear Ticket`, `Obtener insignia`) |
| `ErrorBoundary` | **false** |
| `pageErrors` | **0** |

**Antes (mismo probe, dist pre-fix):** `/profile` → `/auth` @**450 ms** con `session=true`.
**Después:** sin redirección y con contenido protegido ⇒ **carrera cerrada**.

---

## 7. Unauthenticated Negative

| Escenario | Resultado |
|---|---|
| Sin sesión → `/profile` | `/profile` → **`/auth`** @600 ms ✔ |
| Logout (sesión eliminada) → `/profile` | `/profile` → **`/auth`** @450 ms ✔ |
| Invitado/anónimo (unit) | `redirect` ✔ |

La protección **no** se debilitó: el guard redirige en cuanto `loading=false` y no hay usuario válido.

---

## 8. A5 Targeted Matrix

Build post-fix, matriz completa, Firebase bloqueado.

| Dominio | A5.1C | A5.1E | Evidencia / blocker real |
|---|---|---|---|
| **Profiles** | PARTIAL | **PASS** | perfil público (`A5 Otro`) + **perfil propio** (`A5 Self`, «Editar Perfil») por Supabase; **0** Firebase |
| **Verification** | PARTIAL | **PASS** | `POST /rest/v1/rpc/get_my_verification_status` + superficie renderizada; **0** Firebase |
| **Media** | PARTIAL | **PARTIAL** | `/profile` ya accesible, pero el harness busca `input[type=file]` **fuera** del modal de foto ⇒ blocker de **interacción del harness** (no de auth, no de Firebase: 0 peticiones) |

**Matriz global:** `CH01_A5_FIX_REQUIRED` · `12` probados · **5 PASS** (auth, profiles, events, forum, verification) ·
`pageErrors=0` · `cannot add…=0` · Firebase bloqueadas **10** (6 room-scoped + 2 OPIN + 2 reintentos).

**Lectura honesta de Media:** no se marca PASS. El adapter Supabase de media está demostrado a nivel de cliente (A5 §4.1)
pero en esta corrida no se ejerció porque el control de subida vive dentro de un modal que el harness no abre
(fase de harness, fuera de A5.1E).

---

## 9. Independent Failures Preserved

| Fallo | Clasificación | Estado tras A5.1E |
|---|---|---|
| `public_chat_send` | `PRODUCT_DEFECT_EVIDENCE` | **sin tocar** (submit real sin POST, A5.1C) |
| `private_chat` | `INTERACTION_UNRESOLVED` | **sin tocar** |
| `notifications` | `INTERACTION_UNRESOLVED` | **sin tocar** |
| `rewards` | `EXPECTED_UNIMPLEMENTED_SURFACE` + `EXPECTED_MISSING_SCHEMA` | **sin tocar** |
| `room_firestore` (6 `Listen/channel`) | `LEGACY_MOUNTED_BUT_NON_REQUIRED` (ownership UNKNOWN) | **sin tocar** |
| `opin_firestore` (2) | `OPIN_EXPECTED` | **sin tocar** |

No se removió ningún listener, no se instrumentó `firebase_firestore`, no se tocó OPIN ni Rewards ni el envío de chat.

---

## 10. Mutation Teeth

Cada mutación se aplicó sobre `src/routing/authGuard.js`, se ejecutó el contrato de rutas y se restauró el archivo
**byte a byte** desde `%TEMP%\ch01-a51e-authguard-baseline.js`.

| # | Mutación | Resultado | Test que la detectó |
|---|---|---|---|
| M1 | redirigir con `user=null` mientras `loading` (bug original) | **FAIL_AS_EXPECTED** (exit 1) | C1 · *loading con user=null NO redirige* |
| M2 | tratar `loading` como autenticado | **FAIL_AS_EXPECTED** (exit 1) | C1 |
| M3 | redirigir durante la hidratación | **FAIL_AS_EXPECTED** (exit 1) | C1 |
| M4 | no redirigir nunca a un no autenticado | **FAIL_AS_EXPECTED** (exit 1) | C3 · *hidratación completa sin usuario redirige* |

```
FINAL_AUTHGUARD_SHA256 = F2F530EA6AE82A3EDF119DDDCCD1F4E48143550C67E452CF428EB5A31460B7A1
BYTE_EXACT_RESTORE     = True
FINAL_VERSION_SHA256   = B06E47FEE658F93F4AF60741C480498CAF7D5628E6DB5EFBFF2060E8522067F6
```

Log: `%TEMP%\ch01-a51e-mutations.log`. `NOT_DETECTED_BAD = 0`.

---

## 11. Regression

| Suite | Resultado | Exit |
|---|---|---|
| A5.1 Realtime lifecycle | **1 file · 10/10 PASS** | 0 |
| A5.1C Harness contract | **1 file · 3/3 PASS** | 0 |
| A5.1E Protected route contract | **1 file · 10/10 PASS** | 0 |
| Default (7 archivos de `package.json test`) | **7 files · 70/70 PASS** | 0 |
| Supabase (mismos 7) | **7 files · 70/70 PASS** | 0 |
| Build Supabase (post-fix, fixture runtime) | **`✓ built`** · `BUILD_EXIT=0` · 72 assets | 0 |
| Error original Realtime (`cannot add …`) | **0** | — |
| `pageErrors` en la matriz | **0** | — |

`public/version.json` reescrito por build/vitest y **restaurado byte-exact** (`B06E47FE…`, blob `0bfe216d`).
`package.json` **no** se modificó (las suites nuevas se ejecutan aparte).

---

## 12. Files Changed

| Categoría | Archivo | Cambio | SHA-256 |
|---|---|---|---|
| **Producto (guard, scoped)** | `src/routing/authGuard.js` | **nuevo** módulo puro `resolveProtectedRoute` (`pending`/`allowed`/`redirect`), sin timers ni Firebase | `F2F530EA…3146 0B7A1` |
| **Producto (guard, scoped)** | `src/App.jsx` | `PrivateRoute` y `HomeRoute` usan `loading` + `RouteHydrationPending`; se elimina el redirect prematuro | `4E03C7AD2462D216` |
| **Test (nuevo)** | `tests/protected-route-contract.test.js` | matriz C1-C8 + invitados + cableado (10 tests) | `B2DE4C578BB81B7B` |
| Informe | `CHACTIVO_CH01_A5_1E_PROFILE_AUTH_HYDRATION_REPAIR_REPORT.md` | este documento | — |
| `public/version.json` | artefacto | reescrito y **restaurado byte-exact** | ✔ |
| **No cambiados** | `supabasePrivateChatService.js` (`DEEDFDFB…`), `ChatPage.jsx`, `NotificationBell.jsx`, `ChatInput.jsx`, `ChatHeader.jsx`, `AuthContext.jsx`, `SupabaseAuthProvider.jsx`, `tests/e2e/ch01-a5/lib/matrix.mjs` (`4D0C2A83…`), `supabase/migrations/**` | intactos | ✔ |

**Integridad final:**

```
branch = integrar-cambios      HEAD = 4634076a547962c3584cf1a09f1ac8c967cacffd
product diff vs checkpoint A5.1C = src/App.jsx (A5.1E) + src/services/supabasePrivateChatService.js (A5.1, intacto)
status = 200      migrations = 39      schema_changes = 0
firebase_service_changes = 0   remote_writes = 0   production_writes = 0
commits = 0   pushes = 0   deploys = 0   A5.1 service hash unchanged = true
```

---

## 13. Final Verdict

```
CH01_A5_1E_PASS
```

**Significado:** la hidratación de auth Supabase ya **no** provoca redirecciones prematuras en rutas protegidas, y la
protección de usuarios no autenticados **permanece intacta**.

**Evidencia decisiva:**

| Requisito del gate | Resultado |
|---|---|
| `authenticated_direct_profile` | **PASS** — `/profile` se mantiene y renderiza (`profileVisible=true`, 0 redirecciones) |
| `unauthenticated_profile_redirect` | **PASS** — `/profile` → `/auth` (sin sesión 600 ms; tras logout 450 ms) |
| `hydration_race` | **CLOSED** — antes `/auth` @450 ms con sesión válida; ahora 0 redirecciones |
| `mutations` | **4/4 CAUGHT** (byte-exact restore) |
| `regression` | **PASS** (10/10 · 3/3 · 10/10 · 70/70 · 70/70) |
| `build` | **PASS** (Supabase, 72 assets) |

**Efecto colateral honesto:** **Profiles** y **Verification** pasan de `PARTIAL` a **`PASS`** (5/12 en la matriz global).
**Media** sigue `PARTIAL` por una limitación de **interacción del harness** (el `input[type=file]` vive dentro del modal de
foto) — no se marca PASS y no se tocó.

**Handoff:**
- Fase acotada de **producto**: envío de chat (`submit` real sin POST, A5.1C) y superficie del panel de notificaciones.
- **A5.1D**: retirada del residuo Firestore room-scoped (6 `Listen/channel`).
- Fase de **harness**: abrir el modal de foto y el de acciones privadas para certificar Media y Private chat.
- **A5.2**: esquema real (`user_rewards`, etc.) y decisión funcional de Rewards.

---

## STOP

Fase `CH-01 A5.1E` finalizada. Cambios acotados **exclusivamente** al guard de rutas protegidas (`src/routing/authGuard.js`,
`src/App.jsx`) y a su test. No se tocó A5.1, ni el envío de chat, ni privados, ni notificaciones, ni Firebase, ni Rewards,
ni OPIN, ni esquema/migraciones; tampoco hubo escrituras remotas/producción, commit, push ni deploy.

Estado emitido (único):

```
CH01_A5_1E_PASS
```

