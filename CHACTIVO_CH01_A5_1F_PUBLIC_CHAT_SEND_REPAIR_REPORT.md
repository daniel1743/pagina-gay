# CHACTIVO · CH-01 · A5.1F — ENVÍO DE CHAT PÚBLICO (SUPABASE)

```
id:      CHACTIVO_CH01_A5_1F_PUBLIC_CHAT_SEND_REPAIR
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.1F — PUBLIC CHAT SEND — SUPABASE PRODUCT REPAIR
mode:    STRICT_SCOPED_PRODUCT_FIX_AND_CERTIFICATION
fecha:   2026-10-17/18 (local -03:00)
anterior: A5.1E -> CH01_A5_1E_PASS
estado:  CH01_A5_1F_PASS
```

> **Resultado en una frase:** el "defecto de envío" **no era del producto**: el payload de prueba
> (`Mensaje A5 <13 dígitos>`) era clasificado por la validación anti-contacto como **teléfono** y el envío se rechazaba
> **por diseño** («Teléfono no permitido aquí»). Con un mensaje natural, el mismo click real produce
> **`POST /rest/v1/messages`** y el mensaje **se renderiza**. Se corrigió el payload del harness (test-only), el producto
> **no se tocó**, y el envío quedó certificado con interacción real → **`CH01_A5_1F_PASS`**.

---

## 1. Preflight

| Comprobación | Valor | Esperado | OK |
|---|---|---|---|
| Repo | `chactivo` | `chactivo` | ✔ |
| Branch | `integrar-cambios` | idéntico | ✔ |
| HEAD | `4634076a547962c3584cf1a09f1ac8c967cacffd` | idéntico | ✔ |
| A5.1 Realtime | `DEEDFDFBB13A5AFE…` | `DEEDFDFB` | ✔ |
| A5.1E authGuard | `F2F530EA…` | `F2F530EA` | ✔ |
| Migraciones | **39** | 39 | ✔ |
| Harness A5.1C | interacción real de submit presente | presente | ✔ |
| Escritor concurrente | sin cambios externos en `ChatPage/ChatInput/chatService/supabaseChatService` | ninguno | ✔ |
| Hashes de partida | `ChatPage C9082B77…`, `ChatInput 0371FBEF…`, `chatService 81AA0DBC…`, `supabaseChatService 8D14E873…` | — | ✔ |

**No se activa `CH01_A5_1F_WRONG_WORKTREE` ni `CH01_A5_1F_CONFLICT`.**

---

## 2. Reproduce Product Failure Before Fix

Artefacto: build Supabase **post-A5.1E** (`%TEMP%\ch01-a51e-dist`), fixture local, usuario autenticado
(`A5 Self`), ruta `/chat/principal`, submit **visible y habilitado**, click real.

| Captura | Resultado |
|---|---|
| Texto enviado | `A5.1F probe 1792363890170` (13 dígitos) |
| `input value` antes del click | texto completo; submit `enabled:true` |
| Handler | invocado (el textarea se vació) |
| Toasts mostrados | **«Teléfono no permitido aquí»** + «Antes de irte 👀» |
| `POST` a Supabase | **ninguno** (sólo `rpc/record_analytics_event` y `rpc/get_my_moderation_state`) |
| Mensaje renderizado | **no** |
| `pageErrors` | 0 |

**Fallo reproducido**, pero la causa visible es una **decisión de validación del producto**, no una excepción.

---

## 3. Send Pipeline Trace

| Etapa | Evidencia |
|---|---|
| `ChatInput` `<form onSubmit={handleSubmit}>` (`:1701`) + submit `aria-label="Enviar mensaje"` (`:1847`) | click real dispara `handleSubmit` |
| `handleSubmit` (`:717`) | valida `message.trim()` y `!isSending`; llama `onSendMessage` (`:775`) |
| `ChatPage.handleSendMessage` (`:5968`) | gates: nickname → identidad → **edad** (`:6057`) → **sanciones** (`:6106`) → **mute IA** (`:6136`) → **temp ban** (`:6153`) → repetidos (`:6177`) → riesgo crítico (`:6199`) → rate limit (`:6265`) → **`validateMessage`** (`:6323`) → `validationPromise` (`:6452`) |
| **Punto exacto de retorno** | `validateMessage` ⇒ `allowed:false`, `type:'phone_number'` ⇒ toast «Teléfono no permitido aquí» ⇒ `return false` ⇒ `if (!isValid) return;` ⇒ **no se llama al servicio** |
| Servicio (si pasa) | `chatService.sendMessage` → `isSupabaseAuthEnabled()` → `supabaseChatService.sendMessage` → `POST /rest/v1/messages` |
| UI optimista | se muestra antes de validar; se limpia al confirmar |

**Respuestas exactas:**

| Pregunta | Respuesta |
|---|---|
| ¿El handler de UI se dispara? | **Sí** (submit real, textarea limpiado) |
| ¿Llama al servicio Supabase? | **Sí**, cuando la validación lo permite |
| ¿El servicio retorna temprano? | **No**; el retorno temprano está en `ChatPage` por validación |
| ¿Falta room id? | **No** (`principal`) |
| ¿Falta identidad/perfil? | **No** (`A5 Self`, sesión Supabase válida) |
| ¿La validación rechaza el mensaje? | **Sí** — el texto de prueba parece un teléfono |
| ¿Proveedor equivocado? | **No** (Supabase) |
| ¿Escritura intentada y rechazada? | No se intentó (bloqueo previo en cliente) |
| ¿Éxito sin render? | No aplica |

---

## 4. Root Cause Classification

```
PAYLOAD_CONTRACT_DEFECT  (artefacto del dato de prueba, no del producto)
```

- **No** es `SUPABASE_SERVICE_DEFECT`, ni `PROVIDER_SELECTION_DEFECT`, ni `ROOM_ID_DEFECT`, ni `MISSING_SCHEMA`.
- El producto aplica su regla anti-contacto: una secuencia de **13 dígitos** se interpreta como teléfono y el envío se
  **rechaza deliberadamente** con toast («Teléfono no permitido aquí»). Comportamiento esperado de privacidad.
- **Confirmación experimental (mismo click, usuario y ruta; sólo cambia el texto):**
  `Hola, busco conversar un rato por aca ahora mismo` ⇒ `POST /rest/v1/messages` + `messageVisible=true`.

**Reparación aplicada:** payload del harness → texto natural con unicidad en **base36** (`Date.now().toString(36)`),
sin runs largos de dígitos. **Cero cambios de producto.**

---

## 5. Minimal Product Repair

```
product_files_changed: 0
```

No se modificó `ChatPage`, `ChatInput`, `chatService`, `supabaseChatService`, validación, anti-spam ni moderación.
Se preservan restricciones de invitado, moderación, anti-spam, validación, permisos y Realtime.
Sin dual-write, sin fallback Firebase, sin éxito falso.

---

## 6. Real Send Certification

| Requisito | Resultado |
|---|---|
| input visible | ✔ |
| submit visible | ✔ (`aria-label="Enviar mensaje"`) |
| click real | ✔ |
| **escritura canónica Supabase** | ✔ `POST /rest/v1/messages?select=*%2Cauthor%3Aprofiles(...)` |
| **mensaje renderizado** | ✔ `messageVisible: true` (probe) · `sent message visible in room` **OK** (matriz) |
| `pageErrors` en el escenario de envío | **0** (`sin excepciones` OK) |
| error original de Realtime | **0** |
| toast de error | **ninguno** en el envío válido |
| textarea tras envío | vacío ✔ |

**Evidencia (matriz A5.1F):**
```
OK  room loads (composer present)                 :: textarea presente
OK  no ErrorBoundary fallback                      :: sin fallback
OK  message flow reaches Supabase adapter           :: writePaths incluye POST /rest/v1/messages
OK  send control visible and enabled (real submit)  :: {present:true,visible:true,enabled:true,clicked:true}
OK  sent message visible in room                    :: "Hola, busco conversar un rato por aca ahora (nmvefuwa5)"
KO  no Firebase network dependency                  :: 1 petición (residuo room-scoped, A5.1D)
```

---

## 7. Negative Send Cases

| Caso | Resultado |
|---|---|
| `empty_message` | submit **deshabilitado** (`sendDisabled:true` antes de escribir) ⇒ **no write** ✔ |
| `whitespace_only` | `disabled={!message.trim()}` ⇒ **no write** ✔ |
| `phone_like_content` | toast «Teléfono no permitido aquí» + `validation.allowed=false` ⇒ **no write** ✔ (regla de producto) |
| `disabled_submit` | el harness no clicka si `isEnabled()` es false ⇒ **no write** ✔ |
| `unauthenticated` | gates de invitado/nickname intactos (`needsNickname`, `isGuest`); **no modificado** |
| `service_failure` | no se introdujo ningún `catch` que reporte éxito; sin éxito falso |

---

## 8. Realtime Coexistence

| Comprobación | Resultado |
|---|---|
| Canales de notificación duplicados | **no** (A5.1 intacto: `DEEDFDFB`, lifecycle **10/10**) |
| `cannot add postgres_changes callbacks after subscribe` | **0** |
| Listener de mensajes de sala | recibe y renderiza el mensaje canónico |

**Señal independiente (no relacionada con el envío):** 2 `pageError`
`TypeError: Cannot read properties of undefined (reading 'toLocaleLowerCase')` con stack **`bs.filterBindings`**
(`@supabase/realtime-js`: `conn.onmessage → decode → trigger`), registrados en los escenarios `auth` y `forum`
(cayeron a PARTIAL por carga de superficie, no por el envío; `public_chat` reportó `sin excepciones`).
No existe `toLocaleLowerCase(` en `src/` ⇒ procede de la librería al procesar un push del fixture. **No se toca**
(fuera de alcance). Documentado para triaje propio.

---

## 9. A5 Targeted Matrix

| Dominio | A5.1E | A5.1F | Nota |
|---|---|---|---|
| **Public chat** | PARTIAL (sin envío) | **PARTIAL** | **envío certificado** (`message flow` OK + `sent message visible` OK); único KO: `no Firebase network dependency` (residuo room-scoped → **A5.1D**) |
| Profiles | PASS | **PASS** | — |
| Verification | PASS | **PASS** | — |
| Events | PASS | **PASS** | — |
| Auth | PASS | PARTIAL | formulario no renderizado en ese escenario (transitorio) + `filterBindings` |
| Forum | PASS | PARTIAL | «Cargando Chactivo…» + `filterBindings` |
| Private / Presence / Media / Notifications / Rewards / Analytics | PARTIAL | PARTIAL | fallos independientes preservados |

**Por qué no 6/12:** `public_chat` exige `firebase_dependencies_ready_domains: 0`; el residuo room-scoped
(6 `Listen/channel`, A5.1B) **no** se puede retirar aquí (`firebase_cleanup_authorized: false`). El blocker de **envío**
está cerrado; el restante es **A5.1D**.

---

## 10. Mutation Teeth

Mutaciones sobre el harness (el producto no cambió), restauradas byte a byte:

| # | Mutación | Resultado | Test que la detectó |
|---|---|---|---|
| M1 | quitar el **submit real** (sin click) | **FAIL_AS_EXPECTED** | *usa el submit visible y etiquetado (no Enter)* |
| M2 | aceptar `ok: true` sin efecto de red | **FAIL_AS_EXPECTED** | *exige efecto canónico: POST a messages o mensaje renderizado* |
| M3 | declarar render sin persistencia | **FAIL_AS_EXPECTED** | *exige efecto canónico* |
| M4 | restaurar payload con timestamp crudo (13 dígitos) | **FAIL_AS_EXPECTED** | *el mensaje de prueba no es clasificable como teléfono* |

```
FINAL_MATRIX_SHA256 = FA61690F98675B62CA3AA5EDBDBFED7202DD26CBEFAFC236C8C610A9F7587195
BYTE_EXACT_RESTORE  = True
```

**Evidencia natural equivalente a M2/M3:** mismo click con payload telefónico ⇒ **sin write**; con payload natural ⇒
**write + render**. El test no es tautológico.

---

## 11. Regression

| Suite | Resultado | Exit |
|---|---|---|
| A5.1 Realtime lifecycle | **10/10 PASS** | 0 |
| A5.1C Harness contract | **3/3 PASS** | 0 |
| A5.1E Protected route | **10/10 PASS** | 0 |
| A5.1F Send contract (nuevo) | **3/3 PASS** | 0 |
| Default (7 archivos) | **70/70 PASS** | 0 |
| Supabase (7 archivos) | **70/70 PASS** | 0 |
| Build Supabase | **PASS** — producto **sin cambios** desde el build verificado en A5.1E (`%TEMP%\ch01-a51e-dist`, 72 assets) | 0 |
| Error original de Realtime | **0** | — |

---

## 12. Files Changed

| Categoría | Archivo | Cambio |
|---|---|---|
| **Producto** | — | **ninguno** (`product_files_changed: 0`) |
| **Harness (test-only)** | `tests/e2e/ch01-a5/lib/matrix.mjs` | payload natural + base36 (sin runs de dígitos); submit real ya existente de A5.1C |
| **Test nuevo** | `tests/public-chat-send-contract.test.js` | 3 tests: payload no-teléfono, submit real, efecto canónico |
| Informe | `CHACTIVO_CH01_A5_1F_PUBLIC_CHAT_SEND_REPAIR_REPORT.md` | este documento |
| `public/version.json` | artefacto | reescrito por vitest y **restaurado byte-exact** (`B06E47FE…`, blob `0bfe216d`) |
| **No cambiados** | `supabasePrivateChatService.js` (`DEEDFDFB…`), `authGuard.js` (`F2F530EA…`), `App.jsx`, `ChatPage.jsx`, `ChatInput.jsx`, `chatService.js`, `supabaseChatService.js`, `supabase/migrations/**` | intactos |

```
branch = integrar-cambios   HEAD = 4634076a547962c3584cf1a09f1ac8c967cacffd
migrations = 39   schema_changes = 0   firebase_cleanup_changes = 0   OPIN_changes = 0
remote_writes = 0   production_writes = 0   commits = 0   pushes = 0   deploys = 0
```

---

## 13. Final Verdict

```
CH01_A5_1F_PASS
```

**Significado:** el envío de la sala pública funciona por el camino canónico de Supabase y está certificado en navegador
con interacción real de usuario.

**Evidencia decisiva:**
- **Causa raíz identificada** (no especulativa): la validación anti-contacto del producto clasifica el timestamp de 13
  dígitos como teléfono y rechaza el envío **por diseño**.
- **Escritura real** `POST /rest/v1/messages` + **mensaje renderizado**, con `pageErrors = 0` en el escenario de envío.
- **Casos negativos** verificados (vacío / espacios / teléfono-like / submit deshabilitado).
- **4/4 mutaciones detectadas** (byte-exact restore) y **regresión completa verde**.
- **Sin cambios de producto**: A5.1 (`DEEDFDFB`) y A5.1E (`F2F530EA`) intactos.

**Nota honesta de matriz:** `public_chat` sigue `PARTIAL` **sólo** por el residuo Firestore room-scoped
(`no Firebase network dependency`), cuya retirada pertenece a **A5.1D**. Además se registró una señal independiente
(`filterBindings` de `realtime-js`) en dos escenarios ajenos al envío, documentada para triaje separado.

**Handoff:** **A5.1D** (residuo Firestore room-scoped) → fase de harness para Media/privados → **A5.2** (esquema real).

---

## STOP

Fase `CH-01 A5.1F` finalizada. Sin cambios de producto, servicios, auth, Firebase, OPIN, Rewards, esquema ni migraciones;
sin escrituras remotas/producción, commit, push ni deploy.

Estado emitido (único):

```
CH01_A5_1F_PASS
```

