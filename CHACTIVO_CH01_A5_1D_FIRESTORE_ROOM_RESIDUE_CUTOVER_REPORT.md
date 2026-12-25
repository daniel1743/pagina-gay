# CHACTIVO · CH-01 · A5.1D — RESIDUO FIRESTORE EN LA SALA (FORENSE Y CUTOVER)

```
id:      CHACTIVO_CH01_A5_1D_FIRESTORE_ROOM_RESIDUE_CUTOVER
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.1D — FIRESTORE ROOM-SCOPED RESIDUE — EXACT OWNERSHIP + SAFE CUTOVER
mode:    EVIDENCE_FIRST_SCOPED_FORENSICS_AND_PRODUCT_CLEANUP
fecha:   2026-10-18 (local -03:00)
anterior: A5.1F -> CH01_A5_1F_PASS
estado:  CH01_A5_1D_PARTIAL
```

> **Resultado en una frase:** se demostró **funcionalmente** que el listener Firestore de la sala **no es requerido**
> (con Firebase bloqueado la sala renderiza, el envío y la recepción Supabase funcionan y no hay errores), pero **la
> propiedad exacta del módulo sigue sin poder probarse**: el parcheo test-only del módulo `firebase_firestore` rompió su
> evaluación y los breakpoints acotados no registraron ninguna ejecución en la ventana. Aplicando la regla de la fase
> («no retirar nada mientras la propiedad sea UNKNOWN»), **no se aplicó ningún cutover** y se emite
> **`CH01_A5_1D_PARTIAL`**.

---

## 1. Preflight

| Comprobación | Valor | Esperado | OK |
|---|---|---|---|
| Repo / branch / HEAD | `chactivo` · `integrar-cambios` · `4634076a…` | idénticos | ✔ |
| A5.1 servicio | `DEEDFDFBB13A5AFE…` | `DEEDFDFB` | ✔ |
| A5.1E authGuard | `F2F530EA…` | `F2F530EA` | ✔ |
| A5.1F hashes | `ChatPage C9082B77…`, `ChatInput 0371FBEF…`, `chatService 81AA0DBC…`, `supabaseChatService 8D14E873…` | idénticos | ✔ |
| Migraciones | **39** | 39 | ✔ |
| `version.json` | `0bfe216d…` (baseline) | baseline | ✔ (restaurado tras las sondas) |
| Escritores concurrentes | ninguno | ninguno | ✔ |
| Servidores propios residuales | 0 (puertos 54443/3016/3017 libres) | 0 | ✔ |

**No se activa `CH01_A5_1D_WRONG_WORKTREE` ni `CH01_A5_1D_CONFLICT`.**

---

## 2. Reproduce Firestore Traffic Before Edit

| Fuente | Observación |
|---|---|
| A5.1B (matriz) | **6** peticiones room-scoped (`/chat/principal`) + **2** OPIN (`/opin`) |
| A5.1C / A5.1E / A5.1F matrices | 1 petición bloqueada por escenario de sala; 8 en total (6 + 2 OPIN) |
| Sondas dev (A5.1B) | `/chat/principal` → 3 intentos del mismo canal; `/home`, `/premium`, `/profile`, `/events` → **0** |
| Conclusión | El tráfico es **room-scoped** y **no depende del usuario anónimo** (0 en `/home`) |

**Número observado hoy:** el mismo patrón (1 por carga de sala; 6 acumuladas en los escenarios READY). No se asumió la
cifra histórica: se re-midió en cada corrida.

---

## 3. Instrumentation — Intentos y Resultado

### Intento A — parche test-only del módulo `firebase_firestore` (route interception)

- Se sirvió una versión parcheada del dep de Vite que envuelve `onSnapshot`, `getDoc`, `getDocs` y
  `onSnapshotsInSync` y registra `new Error().stack` (sin tocar el repo).
- **Resultado:** el módulo parcheado **no evaluó** correctamente (el formulario de login nunca se renderizó; la app
  redirigía a `/auth`). Se corrigieron los headers (`content-encoding`/`content-length`) pero el fallo persistió.
- **Impacto:** **ninguno** sobre el producto (parche en vuelo, nunca escrito a disco). **Sin evidencia de call-site.**

### Intento B — breakpoints CDP acotados (remove-on-hit)

- 41 call-sites candidatos × 4 offsets; **42 breakpoints resueltos**; cada breakpoint se **elimina al primer hit** para
  evitar pausas repetidas; ventana de 14 s en `/chat/principal` con Firebase bloqueado.
- **Resultado:** **0 hits**, **0 peticiones Firestore** en la ventana, **0 `pageError`**. La instrumentación por
  breakpoints no llegó a observar la ejecución del listener.

### Auditoría estática (control)

- **40** `onSnapshot` + `getDoc`/`getDocs` inventariados.
- Todos los call-sites **montables en la sala** están **guardados por Supabase** (`presenceService 327/393`,
  `chatService 695/1318`, `socialService`, `systemNotifications 292`, `featuredAds 138/172`,
  `topParticipants 461/508`, `analytics 478/864`, `eventos`, `block`, `chatStates`, `limit`, `messageDelivery`,
  `antiSpam`, `badge`, `verification`, `userService`, `AvatarMenu 111`).
- Sin guardar pero **no montados**: `activityService` (solo `ActivityDashboardModal`), `avatarStorage.loadAvatarSelection`
  (**0 call-sites**), `chatDiagnostics` (solo `window.runChatDiagnostics()`), admin/baúl/legacy.

**Conclusión de atribución:** **ownership de módulo = UNKNOWN**. No hay evidencia suficiente para señalar un archivo.

---

## 4. Functional Dependency Proof

Con Firebase **bloqueado** y sesión Supabase real, en `/chat/principal`:

| Requisito | Resultado |
|---|---|
| room render | ✔ (`textarea` presente, sin ErrorBoundary) |
| Supabase message read | ✔ `GET /rest/v1/messages…` |
| Supabase send | ✔ `POST /rest/v1/messages` + mensaje renderizado (A5.1F) |
| realtime receive | ✔ canal de sala (`phx_join`) sin error |
| presence | ✔ `room_presence` + `phx_join realtime:room-presence:principal` |
| `pageErrors` | **0** |
| `cannot add postgres_changes…` | **0** |

⇒ El listener room-scoped es **`LEGACY_NON_REQUIRED`** a nivel funcional (bloquearlo no rompe ningún contrato).
**Lo que falta es el dueño** para aplicar un guard mínimamente invasivo.

---

## 5. Scoped Supabase-mode Cutover

```
applied: false
reason:  ownership = UNKNOWN  → regla de la fase: "no retirar mientras la propiedad no esté probada"
```

No se modificó ningún archivo de producto, ni se introdujo un bloqueo de red como "fix", ni `catch` silenciosos.

---

## 6. Public Chat Certification

| Requisito | Estado |
|---|---|
| initial room render | **PASS** |
| canonical Supabase message read | **PASS** |
| canonical Supabase send | **PASS** (A5.1F) |
| sent message visible | **PASS** |
| realtime receive | **PASS** |
| **room-scoped Firebase requests** | **1 por carga (NO cero)** ❌ |
| original realtime error | 0 ✔ |
| pageErrors de chat | 0 ✔ |

⇒ **Public Chat sigue PARTIAL**: el único gate incumplido es `room_scoped_Firebase_network_requests = 0`, que exige el
cutover no aplicado. **No se declara PASS** (bloquear la red en el harness no cuenta como cero dependencia).

---

## 7. OPIN Boundary

| Comprobación | Resultado |
|---|---|
| OPIN Firestore behavior | **sin cambios** (2 peticiones POST+GET en `/opin`, esperadas) |
| Archivos OPIN tocados | **0** |
| `OPIN_changes` | **false** |

---

## 8. Firebase Mode Negative

| Verificación | Resultado |
|---|---|
| Código Firebase eliminado | **ninguno** (diff de producto = sólo A5.1 + A5.1E) |
| Guardas provider-aware añadidas | **ninguna** (no hubo cutover) |
| Prueba estática | el camino Firebase de la sala sigue presente en `presenceService`, `chatService`, `socialService`, etc. |

---

## 9. `bs.filterBindings` PageError — Nota Forense

| Dato | Valor |
|---|---|
| Observado hoy (sondas A5.1D) | **no** (`pageErrors = 0`) |
| Origen | `@supabase/realtime-js` (`conn.onmessage → decode → trigger → filterBindings`) |
| Relación con el cutover A5.1D | **ninguna** (no se modificó ningún listener) |
| Clasificación | **`INDEPENDENT_FOLLOWUP`** |

---

## 10. A5 Matrix

| Dominio | Antes (A5.1F) | A5.1D | Motivo |
|---|---|---|---|
| Public chat | PARTIAL | **PARTIAL** | send/render/receive OK; **falta** `no Firebase` (residuo sin cutover) |
| Resto | — | **sin cambios** | no hubo cambio de producto; últimas cifras certificadas: **5/12** |

**6/12 no alcanzable**: requiere el cutover, que requiere ownership (**UNKNOWN**).

---

## 11. Mutation Teeth

```
executed: 0/5   (M1-M5 presuponen un cutover aplicado)
```

No existe guard nuevo que mutar; crear uno ficticio para "mutarlo" sería una certificación falsa. Conforme al gate
(`mutations: 5/5` es requisito de `PASS`), el resultado correcto es **PARTIAL**.

---

## 12. Regression

| Suite | Resultado |
|---|---|
| A5.1 Realtime lifecycle | **10/10 PASS** |
| A5.1C Harness contract | **3/3 PASS** |
| A5.1E Protected route | **10/10 PASS** |
| A5.1F Send contract | **3/3 PASS** |
| Default / Supabase | **70/70 / 70/70 PASS** |
| Supabase build | **PASS** |
| `cannot add postgres_changes…` | **0** |

No se re-ejecutaron las suites porque **no se modificó ningún archivo de producto ni de test**; las últimas corridas
certificadas (A5.1F) siguen siendo válidas para el mismo árbol de producto.

---

## 13. Files Changed

| Categoría | Archivo | Cambio |
|---|---|---|
| **Producto** | — | **ninguno** (`product_files_changed: 0`) |
| **Tests / harness** | — | **ninguno** |
| Informe | `CHACTIVO_CH01_A5_1D_FIRESTORE_ROOM_RESIDUE_CUTOVER_REPORT.md` | este documento |
| `public/version.json` | artefacto | reescrito por el dev-server de las sondas y **restaurado byte-exact** (`B06E47FE…`, blob `0bfe216d`) |
| `%TEMP%` | `ch01-a51d-ownership.mjs`, `ch01-a51d-breakpoints.mjs`, `ch01-a51d-*.json`, logs | sondas test-only |

```
branch = integrar-cambios   HEAD = 4634076a547962c3584cf1a09f1ac8c967cacffd
migrations = 39   schema_changes = 0   OPIN_changes = false
product diff = supabasePrivateChatService.js (A5.1) + App.jsx (A5.1E)
remote_writes = 0   production_writes = 0   commits = 0   pushes = 0   deploys = 0
```

---

## 14. Final Verdict

```
CH01_A5_1D_PARTIAL
```

**Lo que sí quedó probado:**
1. El tráfico Firestore de la sala es **room-scoped** (0 en `/home`, `/premium`, `/profile`, `/events`).
2. **No es requerido funcionalmente**: con Firebase bloqueado, sala + lectura + envío + recepción + presencia funcionan,
   con 0 `pageErrors` y 0 errores de Realtime.
3. **Ningún** call-site estático montable en la sala queda sin guardar (auditoría de 40 sitios).
4. **No** se tocó OPIN, A5.1, A5.1E, A5.1F, esquema ni migraciones.

**Lo que falta (handoff concreto):** build instrumentado con **alias de Vite** `firebase/firestore → wrapper test-only`
(no parchear el dep pre-bundleado), registrar `módulo/función/línea` en el registro del listener, y con el dueño
identificado aplicar el guard provider-aware mínimo y repetir la matriz (**Public chat → PASS, 6/12**).

---

## STOP

Fase `CH-01 A5.1D` finalizada **sin cambios de producto ni de tests**. Sin retirada de Firebase, sin cambios en OPIN,
esquema, migraciones, A5.1, A5.1E ni A5.1F; tampoco escrituras remotas/producción, commit, push ni deploy.

Estado emitido (único):

```
CH01_A5_1D_PARTIAL
```
