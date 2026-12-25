# CHACTIVO · CH-01 · A5.1C — REPARACIÓN DE PRECISIÓN DEL HARNESS A5

```
id:      CHACTIVO_CH01_A5_1C_HARNESS_ACCURACY_REPAIR
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.1C — A5 MATRIX HARNESS ACCURACY REPAIR
mode:    STRICT_TEST_HARNESS_ONLY
fecha:   2026-10-17 (local -03:00)
anterior: A5.1B -> CH01_A5_1B_MIXED
estado:  CH01_A5_1C_PARTIAL
```

> **Resultado en una frase:** se eliminaron las tres mediciones falsas del harness (selector SVG imposible, click DOM
> sobre nodo oculto y `Enter` como sustituto del submit real) y ahora el harness **sólo** reporta lo que un usuario
> visible puede hacer; el envío real destapó **evidencia de defecto de producto** (submit real, sin POST al adaptador),
> mientras **dos interacciones siguen sin resolverse** (panel de notificaciones no aparece y la acción de privados no
> dispara el adaptador) → **`CH01_A5_1C_PARTIAL`**.

---

## 1. Preflight

| Comprobación | Valor | Esperado | OK |
|---|---|---|---|
| Repo | `chactivo` | `chactivo` | ✔ |
| Branch | `integrar-cambios` | idéntico | ✔ |
| HEAD | `4634076a547962c3584cf1a09f1ac8c967cacffd` | idéntico | ✔ |
| Hash A5.1 (servicio) | `DEEDFDFBB13A5AFE…` | empieza `DEEDFDFB` | ✔ |
| Lifecycle A5.1 | `tests/realtime-notification-registry.test.js` (10 tests) | 10/10 | ✔ (§10) |
| Migraciones | **39** | 39 | ✔ |
| Escritor concurrente | `git diff` vs checkpoint A5.1B = sólo el servicio A5.1 | ninguno | ✔ |
| Informe A5.1B | presente | presente | ✔ |

**No se activa `CH01_A5_1C_WRONG_WORKTREE` ni `CH01_A5_1C_CONFLICT`.**

---

## 2. Product Freeze

Hashes de producto capturados antes y verificados después (ninguno cambió):

| Archivo | SHA-256 (16) |
|---|---|
| `src/components/notifications/NotificationBell.jsx` | `6160F02DF3FB5F1E` |
| `src/components/chat/ChatHeader.jsx` | `B5F751B8967AAEDD` |
| `src/components/chat/ChatInput.jsx` | `0371FBEFD737D224` |
| `src/pages/ChatPage.jsx` | `C9082B77881D35D2` |
| `src/App.jsx` | `2EE64E77C1CFD84C` |
| `src/services/supabasePrivateChatService.js` (A5.1) | `DEEDFDFBB13A5AFE…` |

`product_files_changed: 0` · `service_files_changed: 0` · `migrations_changed: 0`.

---

## 3. Notification Bell

**Origen del falso negativo (A5.1B):** `lucide-react@0.292.0` aplica `...rest` **después** de
`className: 'lucide lucide-bell'`; `<Bell className="w-5 h-5" />` **sobrescribe** la clase ⇒ `svg.lucide-bell` **nunca**
existe en el DOM.

**Contrato nuevo (sin clases SVG, sin índices, sin `force`):**

```
1) getByRole('button', { name: /notific/i }) + isVisible()      ← etiqueta accesible
2) si no existe: botones VISIBLES del <header> que
   - no tienen aria-label/title
   - contienen un <svg>
   → candidatos por REGLA (no índice); click real en cada uno
3) éxito sólo si el panel contiene el marcador del fixture
   "Notificacion fixture" (NOTIFICATION_PANEL_MARKER)
```

**Evidencia DOM (1440×900):** 7 botones en el header; 5 con nombre accesible (`Abrir menú`, `Conectar al azar`,
`Ocultar chat…`, `Cambiar a tema…`, `Silenciar sonidos`) y **2 sin nombre** (campana y menú de avatar) ⇒ la campana no
tiene etiqueta; se usa la regla anterior.

**Resultado matriz:** `notification surface loads` → **KO** (`panel-no-encontrado`) en las 2 corridas; el resto del
dominio pasa (`GET /rest/v1/notifications`). **No se declara PASS.**

**Clasificación:** selector **reparado** (sin falso negativo por clase SVG); interacción con el panel **sin resolver**.

---

## 4. Private Chat Interaction

**Problema A5.1B:** la tarjeta `.first()` del DOM está **clipeada/oculta**; el click DOM no representa a un usuario.

**Contrato nuevo:**

```
1) pickVisibleUserCard(): primera tarjeta "A5 Otro" VISIBLE
2) si no hay: openChatSidebarIfNeeded() → botón accesible /abrir menú/i (sólo si es visible)
3) click REAL sobre la tarjeta visible
4) acción de privados: click real con timeout 5 s; si un overlay intercepta el puntero,
   fallback de usuario real = focus() + Enter (sin click DOM sintético)
5) PASS del adaptador sólo si hay peticiones Supabase de conversaciones
```

**Evidencia DOM (1440×900):** 3 nodos "A5 Otro"; el primero está en un contenedor `max-h-72 overflow-y-auto` (no visible);
el **tercero sí es visible** en la columna derecha de presencia (`aside` display=flex). El harness ahora elige ese.

**Resultado matriz:** `real visible interaction opens the user actions surface` → **OK**
(`acciones=["card-visible","accion:/privad/i:keyboard"]`) pero `private messaging adapter path is Supabase` → **KO**
(`hits=0`). **No se declara PASS.**

**Clasificación:** interacción **real** reparada; el **efecto de contrato** no ocurre → aún sin resolver.

---

## 5. Chat Send Interaction

| Paso | Evidencia |
|---|---|
| `textarea` visible | ✔ 1 |
| mensaje único | `Mensaje A5 <timestamp>` |
| control de envío | `getByRole('button', { name: /enviar mensaje/i })` (`aria-label="Enviar mensaje"`, `ChatInput.jsx:1855`) |
| estado del control | `{present:true, visible:true, enabled:true, clicked:true}` |
| efecto esperado | `POST /rest/v1/messages` **o** mensaje visible |

**Resultado:** el submit real **se ejecutó** y **no** produjo `POST` al adaptador ni mensaje renderizado (`writePaths` sólo
`rpc/record_analytics_event` + `room_presence`); `sent message visible in room` KO; **0** `pageError`.

**Clasificación:** `PRODUCT_DEFECT_EVIDENCE`. Hipótesis para fase propia (no reparadas aquí): gate de invitado/nickname,
`chatBackendAvailable` o `needsNickname` en `ChatPage.handleSendMessage` (`:5968`).

---

## 6. Profile Baseline

**No reparado por diseño (A5.1E).**

| Dato | Valor |
|---|---|
| Guard | `App.jsx:75-78` `user && !user.isGuest ? children : <Navigate to="/auth" />` |
| Hidratación | `SupabaseAuthProvider` arranca `user=null` y lo hidrata async |
| Matriz | `profiles`, `media`, `verification` siguen **PARTIAL** por `/profile` → `/auth` |

---

## 7. Rewards Baseline

**No reparado por diseño (A5.2 / decisión funcional).**

| Dato | Valor |
|---|---|
| Gate | `App.jsx:208` `if (isSupabaseAuthEnabled() || …) return;` |
| Contrato | `tests/public-surface-contract.test.js:159` |
| Matriz | `reward surface loads` KO (`user_rewards=0`, `modal=false`) |
| Clasificación | `EXPECTED_UNIMPLEMENTED_SURFACE` + `EXPECTED_MISSING_SCHEMA` |

---

## 8. Firebase Network Observation

| Métrica | Valor (corrida A5.1C) |
|---|---|
| Peticiones Firebase bloqueadas | **8** |
| Agrupación | **6** room-scoped (`/chat/principal`) + **2** OPIN (`/opin` POST+GET) |
| `pageErrors` | **0** |
| `cannot add postgres_changes…` | **0 apariciones** |
| Dependencia activa requerida | **0** (no se instrumentó ni se retiró nada: A5.1D) |

---

## 9. Updated A5 Matrix

**Veredicto del harness:** `CH01_A5_FIX_REQUIRED` · `ready_domains_tested=12` · `ready_domains_functional_without_firebase=3`
· `production_mutations=0` · `remote_database_writes=0`.

| Dominio | Estado | Blocker de producto | Blocker de harness | Blocker de esquema | Blocker Firebase |
|---|---|---|---|---|---|
| Auth | **PASS** | — | — | — | 0 |
| Profiles | PARTIAL | guard sin `loading` (`/profile` → `/auth`) | — | — | 0 |
| Public chat | PARTIAL | **envío no llega al adaptador** (submit real) | — | — | 1 (residuo) |
| Private chat | PARTIAL | — | acción de privados no dispara el adaptador | — | 1 (residuo) |
| Presence | PARTIAL | — | — | — | 1 (residuo) |
| Media/uploads | PARTIAL | guard de `/profile` (sin input de archivo) | — | — | 0 |
| Notifications | PARTIAL | — | panel de notificaciones no se materializa | — | 1 (residuo) |
| Events | **PASS** | — | — | — | 0 |
| Rewards | PARTIAL | — | expectativa | `user_rewards` ausente | 1 (residuo) |
| Forum | **PASS** | — | — | — | 0 |
| Verification | PARTIAL | guard de `/profile` | — | — | 0 |
| Analytics | PARTIAL | — | — | — | 1 (residuo) |

**Checks que ahora son honestos (antes falsos):**

| Dominio | Antes (A5.1) | Ahora (A5.1C) |
|---|---|---|
| Public chat | `Enter` sin efecto → parecía harness | **submit real clickeado**; sin efecto ⇒ **producto** |
| Private chat | click DOM sobre nodo oculto (inválido) | **click real en tarjeta visible**; acción con foco+Enter |
| Notifications | selector SVG imposible | regla semántica + visibilidad; el fallo persiste ⇒ **no es selector** |

**OPIN** sigue fuera del cómputo de fallos de los dominios READY (sus 2 peticiones se contabilizan aparte).

---

## 10. Regression

| Suite | Comando | Resultado | Exit |
|---|---|---|---|
| Lifecycle A5.1 | `npx vitest run tests/realtime-notification-registry.test.js` | **1 file · 10/10 PASS** | **0** |
| Default (7 archivos) | `npx vitest run <7 archivos de package.json test>` | **7 files · 70/70 PASS** | **0** |
| Supabase | ídem con `VITE_AUTH_PROVIDER=supabase`, `VITE_ENABLE_SUPABASE=true` | **7 files · 70/70 PASS** | **0** |
| Error original de Realtime | `matrix.json` | **0 apariciones** (`cannot add …`) | — |
| `pageErrors` en la matriz | `matrix.json` | **0** | — |

`public/version.json` fue reescrito por vitest en cada corrida y **restaurado byte-exact**
(`B06E47FE…`, blob `0bfe216d` = baseline). Log: `%TEMP%\ch01-a51c-regression.log`.

`package.json` **no** se modificó: la suite de contrato del harness se ejecuta aparte (`tests/a5-harness-contract.test.js`).

---

## 11. Mutation Teeth

Cada mutación se aplicó sobre `tests/e2e/ch01-a5/lib/matrix.mjs`, se ejecutó el contrato del harness y se restauró el
archivo **byte a byte** desde `%TEMP%\ch01-a51c-matrix-baseline.mjs`.

| # | Mutación | Resultado | Test que la detectó |
|---|---|---|---|
| M1 | restaurar el selector imposible `svg.lucide-bell` | **FAIL_AS_EXPECTED** (exit 1) | *localiza la campana sin clases SVG y exige visibilidad* |
| M2 | omitir el paso de abrir sidebar | **FAIL_AS_EXPECTED** (exit 1) | *clica solo tarjetas visibles y nunca simula clicks sobre nodos ocultos* |
| M3 | sustituir el submit real por un click inexistente | **FAIL_AS_EXPECTED** (exit 1) | *envía con el control visible etiquetado y exige efecto observable* |
| M4 | aceptar la ausencia de red/efecto como PASS (`ok: true`) | **FAIL_AS_EXPECTED** (exit 1) | *envía con el control visible etiquetado y exige efecto observable* |

```
FINAL_MATRIX_SHA256 = 4D0C2A830A776DC4443740F28319A1740CF720678EB46C8081A73BB80B051092
BYTE_EXACT_RESTORE  = True
FINAL_VERSION_SHA256= B06E47FEE658F93F4AF60741C480498CAF7D5628E6DB5EFBFF2060E8522067F6
```

Log: `%TEMP%\ch01-a51c-mutations.log`. Ninguna mutación quedó sin detectar (`NOT_DETECTED_BAD = 0`).

---

## 12. Files Changed

| Categoría | Archivo | Cambio | SHA-256 |
|---|---|---|---|
| **Producto (`src/`, servicios, config)** | — | **ninguno** | `product_files_changed: 0` ✔ |
| **Harness (test-only)** | `tests/e2e/ch01-a5/lib/matrix.mjs` | 3 interacciones reparadas: resolutor semántico de campana, tarjeta visible + drawer accesible, submit real etiquetado; se elimina el click DOM sobre nodos ocultos y el `Enter` como envío | `4D0C2A83…B051092` |
| **Test nuevo (test-only)** | `tests/a5-harness-contract.test.js` | contrato del harness (3 tests; dientes de M1-M4) | `AB875E66…557AD58D` |
| Informe | `CHACTIVO_CH01_A5_1C_HARNESS_ACCURACY_REPAIR_REPORT.md` | este documento | — |
| `public/version.json` | artefacto de build | reescrito por vitest y **restaurado byte-exact** (`B06E47FE…`, blob `0bfe216d`) | ✔ |
| **No cambiados** | `supabasePrivateChatService.js` (`DEEDFDFB…`), `ChatPage.jsx`, `NotificationBell.jsx`, `ChatInput.jsx`, `ChatHeader.jsx`, `App.jsx`, `supabase/migrations/**` | hash intacto | ✔ |

**Integridad final:**

```
branch = integrar-cambios        HEAD = 4634076a547962c3584cf1a09f1ac8c967cacffd
product diff vs checkpoint A5.1B = src/services/supabasePrivateChatService.js (A5.1, sin cambios)
status = 197 (195 + informe + test de contrato)     migrations = 39
remote_writes = 0   production_writes = 0   commits = 0   pushes = 0   deploys = 0
A5.1 service hash unchanged = true
```

---

## 13. Final Verdict

```
CH01_A5_1C_PARTIAL
```

**Significado (contrato):** al menos una interacción del harness sigue sin resolverse.

**Qué quedó reparado (harness):**
1. **Campana**: se elimina `svg.lucide-bell` (imposible por `lucide-react@0.292.0`) y se sustituye por un contrato
   semántico (etiqueta accesible → control icon-only visible sin nombre), con visibilidad obligatoria y éxito sólo si el
   panel muestra el marcador del fixture. **Nunca se declara PASS sin panel.**
2. **Privados**: se elimina el click DOM sobre nodos ocultos. Se elige una **tarjeta visible** (la columna de presencia)
   y se abre el drawer con su control accesible (`Abrir menú`) si hiciera falta; la acción usa click real y, si un overlay
   intercepta el puntero, `focus` + `Enter`.
3. **Envío**: se elimina `Enter` como sustituto del submit; se usa el control visible y etiquetado
   (`aria-label="Enviar mensaje"`), se espera a que esté habilitado y se exige efecto (POST o mensaje renderizado).

**Qué NO queda resuelto (por eso PARTIAL):**
- El panel de notificaciones **no se materializa** con ninguno de los controles candidatos (`panel-no-encontrado`) — ya no
  es un problema de selector SVG, sino de superficie/interacción.
- La acción de privados se ejecuta (click o foco+Enter) pero **no produce** petición Supabase de conversaciones (`hits=0`).

**Nuevo hallazgo de producto (sólo reportado, no reparado):** con **submit real** el envío de chat no llega al adaptador
Supabase (`PRODUCT_DEFECT_EVIDENCE`).

**Handoff:**
- **A5.1E** — reparar la hidratación de sesión y `PrivateRoute`/`HomeRoute` (desbloquea Profiles, Media, Verification).
- **A5.1D** — retirar el residuo Firestore room-scoped (6 `Listen/channel`) antes de poder afirmar
  `firebase_dependencies_ready_domains: 0`.
- **Fase acotada de producto** — envío de chat (submit real sin POST) y superficie del panel de notificaciones.
- **A5.2** — esquema real (`user_rewards`, etc.) y decisión funcional de Rewards.

---

## STOP

Fase `CH-01 A5.1C` finalizada en modo **estrictamente harness/test**. No hubo cambios de producto, servicios, auth,
Firebase, OPIN, Rewards, esquema ni migraciones; tampoco escrituras remotas/producción, commit, push ni deploy.
La reparación A5.1 conserva su hash `DEEDFDFBB13A5AFE…` y su lifecycle 10/10.

Estado emitido (único):

```
CH01_A5_1C_PARTIAL
```

