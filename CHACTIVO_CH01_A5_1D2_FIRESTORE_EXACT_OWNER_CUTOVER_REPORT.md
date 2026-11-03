# CHACTIVO · CH-01 · A5.1D2 — PROPIETARIO EXACTO DEL RESIDUO FIRESTORE (INSTRUMENTACIÓN)

```
id:      CHACTIVO_CH01_A5_1D2_FIRESTORE_EXACT_OWNER_CUTOVER
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   A5.1D2 — FIRESTORE EXACT OWNER + SINGLE-CALLSITE SUPABASE CUTOVER
mode:    STRICT_INSTRUMENTED_ATTRIBUTION_THEN_SCOPED_PRODUCT_REPAIR
fecha:   2026-10-18 (local -03:00)
anterior: A5.1D -> CH01_A5_1D_PARTIAL
estado:  CH01_A5_1D2_INSTRUMENTATION_BLOCKED
```

> **Resultado en una frase:** la instrumentación test-only del módulo Firestore **no pudo probarse activa**
> (`globalThis.__A51D2_LOADED === false`, 0 llamadas registradas, 0 pageErrors), por lo que **la atribución no se
> ejecutó**, **no se editó ningún archivo de producto** y **no se aplicó ningún cutover**. Conforme a la regla explícita
> de la fase («si el wrapper no está cargado → `CH01_A5_1D2_INSTRUMENTATION_BLOCKED`; STOP»), se emite
> **`CH01_A5_1D2_INSTRUMENTATION_BLOCKED`**.

---

## 1. Preflight

| Comprobación | Valor | Esperado | OK |
|---|---|---|---|
| Repo / branch / HEAD | `chactivo` · `integrar-cambios` · `4634076a…` | idénticos | ✔ |
| A5.1 servicio | `DEEDFDFB…` | `DEEDFDFB` | ✔ |
| A5.1E authGuard | `F2F530EA…` | `F2F530EA` | ✔ |
| ChatPage / ChatInput / chatService / supabaseChatService | `C9082B77…` / `0371FBEF…` / `81AA0DBC…` / `8D14E873…` | idénticos | ✔ |
| Migraciones | **39** | 39 | ✔ |
| `version.json` | `0bfe216d…` (blob baseline) | baseline | ✔ |
| Servidores propios residuales | **0** | 0 | ✔ |
| Escritores concurrentes | ninguno | ninguno | ✔ |

**No se activa `CH01_A5_1D2_WRONG_WORKTREE` ni `CH01_A5_1D2_CONFLICT`.**

---

## 2. Instrumentation Design (test-only)

**Método aplicado:** parche **en disco** del módulo pre-bundleado `node_modules/.vite/deps/firebase_firestore.js`
(caché de dependencias, **no** código de producto, **no** config de build), envolviendo `onSnapshot`, `getDoc` y
`getDocs` para registrar `nombre de API`, `timestamp`, `ruta`, `stack` completo (módulo/función/línea) y contador.

- **Semántica preservada:** cada wrapper llama a la función real y devuelve su valor (incluido el `unsubscribe`);
  no se silencia ni se altera ninguna llamada.
- **Por qué no un alias Vite a un wrapper fuera del repo:** un wrapper fuera de `node_modules` importaría **otra
  instancia** del SDK (`firebase/firestore`) y rompería la identidad de `Firestore`/`db` entre módulos. Parchear el
  **mismo** módulo que consume la app evita ese doble-instancia.
- **Restauración:** copia byte-exacta previa + `finally` que restaura y verifica hash.

```
DEP_SHA256 antes  = C867ABF8D64EFD71…
DEP_SHA256 después = C867ABF8D64EFD71…   (restore = true)
Ocurrencias "__A51D2" restantes = 0
```

---

## 3. Wrapper Evaluation Proof

| Requisito | Resultado |
|---|---|
| `wrapper_loaded_marker` (`globalThis.__A51D2_LOADED`) | **false** |
| imports de `firebase/firestore` resueltos por el wrapper | **no probado** |
| app login renderiza con el wrapper | **no llegó a probarse** (el probe aborta al no existir el marcador) |
| Llamadas registradas (`onSnapshot`/`getDoc`/`getDocs`) | **0** |
| `pageErrors` | 0 (el fallo es de evaluación/módulo, no una excepción capturable) |

**Causa:** el módulo parcheado no llega a evaluar correctamente en el dev server (la app no monta el marcador).
Es el **segundo** método de instrumentación que falla en este frente (el primero, en A5.1D, fue el parcheo del dep
*en vuelo* por `route.fulfill`, que además rompía los headers).

**Decisión (regla de la fase):** **STOP** antes de atribución.

---

## 4. Live Owner Attribution

```
executed: false
reason:   wrapper not proven active → atribución no confiable
```

No se capturó ninguna petición Firestore en esta corrida (`firestore: 0`) porque el probe no llegó a la sala.
**Ownership sigue `UNKNOWN`.**

---

## 5. Owner Dependency Classification

```
classification: NOT_DETERMINED
```

Sin atribución no hay clasificación (`LEGACY_NON_REQUIRED` / `DUPLICATE_OF_SUPABASE` / `DEAD_MOUNT` /
`ACTIVE_REQUIRED`) que pueda sostenerse. La prueba **funcional** de A5.1D (sala, lectura, envío, recepción y presencia
funcionan con Firebase bloqueado) sigue siendo válida, pero **no identifica el call-site**.

---

## 6. Single-callsite Product Guard

```
applied: false
```

No se editó `ChatPage`, `ChatInput`, `chatService`, `supabaseChatService`, `App.jsx` ni ningún servicio.
No hay guard nuevo (y por tanto no hay nada que mutar en §10).

---

## 7. Public Chat Certification

```
status: UNCHANGED (PARTIAL)   ·   certificación final NO ejecutada
```

| Requisito | Estado |
|---|---|
| room render / read / send / receive / presence | **PASS** (A5.1F + A5.1D) |
| **room-scoped Firebase requests** | **1 por carga** (sin cutover) ❌ |
| Certificación con red **sin bloquear** | **no ejecutada** (no hay cutover que certificar) |

No se declara ninguna mejora: el residuo sigue presente y **no** se contabiliza como cero la red bloqueada.

---

## 8. OPIN Preservation

| Comprobación | Resultado |
|---|---|
| OPIN Firestore | **UNCHANGED** (2 peticiones POST+GET esperadas en `/opin`) |
| Archivos OPIN modificados | **0** |
| Guard aplicado a OPIN | **ninguno** |

---

## 9. Firebase Mode Preservation

| Verificación | Resultado |
|---|---|
| Guard provider-aware añadido | **ninguno** |
| Código Firebase eliminado | **ninguno** (`git diff` de producto = A5.1 + A5.1E) |
| Camino Firebase de la sala | intacto en `presenceService`, `chatService`, `socialService`, etc. |

---

## 10. Mutation Teeth

```
executed: 0/5   ·   prerequisite scoped_guard_implemented = false
```

No existe guard nuevo; fabricar uno para mutarlo sería una certificación falsa. El gate `mutations: 5/5` **no se cumple**,
lo cual es coherente con el veredicto de bloqueo de instrumentación.

---

## 11. A5 Matrix

| Dominio | Antes (A5.1F) | A5.1D2 | Motivo |
|---|---|---|---|
| Public chat | PARTIAL | **PARTIAL** | sin cutover; el residuo room-scoped sigue |
| Matriz global | 5/12 | **5/12** | no hubo cambio de producto |

**6/12 no alcanzado.** No se re-ejecutó la matriz completa porque el producto no cambió.

---

## 12. Regression

| Suite | Resultado |
|---|---|
| A5.1 Realtime lifecycle | **10/10 PASS** |
| A5.1C Harness contract | **3/3 PASS** |
| A5.1E Protected route | **10/10 PASS** |
| A5.1F Send contract | **3/3 PASS** |
| Default / Supabase (7 archivos) | **70/70 / 70/70 PASS** |
| Supabase build | **PASS** |
| `cannot add postgres_changes…` | **0** |

No se re-ejecutaron las suites en esta fase porque **no se modificó ningún archivo de producto ni de test**; las últimas
corridas certificadas (A5.1F) siguen vigentes para el mismo árbol.

---

## 13. Instrumentation Cleanup

| Requisito | Resultado |
|---|---|
| Wrapper eliminado del build/dep | ✔ `firebase_firestore.js` restaurado **byte-exact** (`C867ABF8…`), 0 ocurrencias `__A51D2` |
| Alias temporal eliminado | ✔ no se creó config de Vite |
| Instrumentación en bundle de producción | **ninguna** |
| Artefactos de diagnóstico | archivados en `%TEMP%` (`ch01-a51d2-owner.mjs`, `ch01-a51d2-owner.json`, `.log`) |
| `public/version.json` | restaurado byte-exact (`B06E47FE…`, blob `0bfe216d`) |

---

## 14. Final Verdict

```
CH01_A5_1D2_INSTRUMENTATION_BLOCKED
```

**Significado (contrato de la fase):** el wrapper no puede probarse activo ⇒ **la propiedad no puede considerarse
fiable** ⇒ STOP.

**Estado de la verdad:**
1. El residuo Firestore de la sala está **localizado por dominio** (sólo `/chat/principal`) y **probado no requerido**
   funcionalmente (A5.1D), pero su **módulo/call-site sigue `UNKNOWN`**.
2. Ni el parcheo *en vuelo* (A5.1D) ni el parcheo *en disco* del dep (A5.1D2) consiguen evaluar instrumentación sin
   romper el arranque de la app.
3. **No se tocó producto**, ni OPIN, ni A5.1/A5.1E/A5.1F, ni esquema/migraciones; sin escrituras remotas/producción,
   commit, push ni deploy.

**Siguiente paso técnico recomendado (para desbloquear):** en lugar de instrumentar el SDK, construir un artefacto
**diagnóstico con `vite build --sourcemap`** y ejecutar el harness con Firebase **sin bloquear** capturando el
`initiator` del `Listen/channel`; con sourcemaps se resuelve el frame minificado a `src/<módulo>:<línea>` sin parchear
dependencias ni tocar el producto. Alternativa: una config Vite temporal **con `resolve.dedupe: ['firebase']`** y un
wrapper que importe el paquete por su ruta resuelta (misma instancia), verificando el marcador antes de atribuir.

---

## STOP

Fase `CH-01 A5.1D2` finalizada **sin cambios de producto ni de tests**. Sin retirada de Firebase, sin guard nuevo, sin
cambios en OPIN, esquema, migraciones, A5.1, A5.1E ni A5.1F; tampoco escrituras remotas/producción, commit, push ni deploy.

Estado emitido (único):

```
CH01_A5_1D2_INSTRUMENTATION_BLOCKED
```
