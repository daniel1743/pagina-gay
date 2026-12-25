# CHACTIVO · CH-01 · RECOVERY AUDIT — ESTADO REAL TRAS LA MEZCLA DE FRENTES

```
id:      CHACTIVO_CH01_RECOVERY_AUDIT_AFTER_FRONT_MIXUP
version: 1.0
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   CH-01-RECOVERY-AUDIT — RECOVERY AUDIT AFTER YAML/AGENT MIXUP
mode:    STRICT_READ_ONLY_FORENSIC_AUDIT
fecha:   2026-10-16 (local -03:00), ventana 21:00-21:30
anterior: A5 -> CH01_A5_FIX_REQUIRED (FIX_REQUIRED / PARTIAL, 3 de 12 dominios)
veredicto: CH01_RECOVERY_A5_1_NOT_STARTED
```

> **Resultado en una frase:** el árbol de CH-01 está **byte-igual** al estado con el que A5 se cerró (los checkpoints
> posteriores del agente y el árbol actual coinciden en **0 archivos**), **A5.1 nunca empezó** — no existe ninguna
> reparación del canal de Realtime, ni artefacto, ni test, ni commit, ni cambio de archivo — y el defecto original de
> Realtime **se reprodujo en vivo** en esta misma auditoría (navegador real + reproducción determinista offline del
> mensaje de error exacto). Se emite **`CH01_RECOVERY_A5_1_NOT_STARTED`**.

---

## 1. Correct Project Verification

| Comprobación | Resultado |
|---|---|
| `pwd` | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| Repository root | `C:/Users/Lenovo/Desktop/proyectos desplegados importante/gay chat` |
| `git worktree list` | **1** solo worktree: `…/gay chat  4634076a [integrar-cambios]` |
| `package.json` | `"name": "chactivo"` → proyecto **CHACTIVO** ✔ |

**Evidencia positiva de que el árbol es Chatactivo (CH-01):**

| Evidencia exigida | Presente |
|---|---|
| Chatactivo source tree | ✔ `src/` (≈1.000 archivos), `documentacion_md/`, `public/chactivo-logo-*.svg` |
| `authProvider.js` u equivalente CH-01 | ✔ `src/config/authProvider.js` (blob verificado, ver §5) |
| Código runtime dual Supabase/Firebase | ✔ `src/config/supabase.js`, `src/services/supabase*.js` + ramas Firebase en los servicios |
| Módulos de chat/notificaciones Chatactivo | ✔ `src/pages/ChatPage.jsx`, `src/components/notifications/NotificationBell.jsx`, `src/services/supabasePrivateChatService.js`, `src/services/socialService.js` |

**Indicadores de proyecto equivocado: NINGUNO.** Búsqueda en todo el árbol de
`conversion-advisor`, `CA-9A`, `cripqer`, `mercado` → **0 coincidencias de front ajeno**.

**Observación de contexto (no es el worktree auditado):** en la máquina hay procesos `node` de **otros frentes**
(`generador de QR`, `evidence-guest-editor-v1/verify-guest-flow.mjs`, `ca9a2-mutations.mjs`, `verify-full-rotation-frozen.mjs`).
Están **fuera** de este directorio y **no escribieron en este árbol** (§3). Coherente con el incidente de mezcla de frentes
que motiva esta auditoría, pero **este worktree es CHATACTIVO y la auditoría continúa**.

✅ **No se activa `CH01_RECOVERY_WRONG_WORKTREE`.**

---

## 2. Branch and HEAD

| Dato | Valor medido | Esperado (`last_confirmed_truth`) | Veredicto |
|---|---|---|---|
| Branch | `integrar-cambios` | `integrar-cambios` | ✔ MATCH |
| HEAD (full) | `4634076a547962c3584cf1a09f1ac8c967cacffd` | prefijo `4634076a` | ✔ MATCH |
| HEAD (short) | `4634076a` | `4634076a` | ✔ MATCH |
| HEAD fecha/autor | 2026-09-27 23:40:53 -0300 · `ignore firebase admin credential` | — | — |
| `refs/heads/migracion-visual-magic` | `4634076a` (mismo commit) | — | — |
| `refs/heads/main` | `a7f1c9e0` (anterior al merge) | — | — |

**No hay commits nuevos** respecto de la baseline confirmada: las últimas 15 entradas de `git log` terminan exactamente
en `4634076a`. Única actividad de refs posterior: **checkpoints automáticos de Cline** (§3.3), que no son commits de producto.

---

## 3. Working Tree

### 3.1 Clasificación

```
MATCHES_LAST_CONFIRMED_BASELINE   (branch + HEAD)
+ EXPECTED_WIP_PRESENT            (árbol sucio pre-existente, documentado por A5)
+ 0 drift desde A5                (probado por igualdad de blobs contra los checkpoints)
=> NO es UNEXPLAINED_DRIFT
```

| Métrica | Valor | Referencia A5 | Comentario |
|---|---|---|---|
| `git status --porcelain` (entradas) | **190** | **190 al cerrar A5** (188 al iniciar) | ✔ idéntico |
| Archivos tracked modificados | **141** | “141 archivos tracked ya modificados” (A5 §STOP) | ✔ idéntico |
| Entradas untracked (porcelain) | **49** | +1 `tests/e2e/` y +1 informe A5 | ✔ idéntico |
| Archivos untracked (expandidos) | **78** | — | incluye `docs/`, `tests/e2e/`, `src/components/brand/`, `_*.cjs` |
| `dist/` del repo | sin tocar (máx. 2026-10-08 18:31:42) | no tocado por A5 | ✔ |

Los 141 archivos modificados son el **WIP de branding/UI/OPIN del 07-08/10/2026** (`#1473E6 → #1560EF`, `tailwind.config.js`,
`OpinFeedPage.jsx`, `reportService.js`, etc.): es el **árbol sucio pre-existente que A5 declaró preservado**, no drift de A5.1.

### 3.2 Archivos recientes / informes

| Archivo | mtime | ¿Posterior a A5? |
|---|---|---|
| `CHACTIVO_CH01_A3_SUPABASE_RUNTIME_READINESS_REPORT.md` | 2026-10-16 16:37:49 | sí (A3) |
| `CHACTIVO_CH01_A4_CONFIGURATION_AND_CONTRACT_CLEANUP_REPORT.md` | 2026-10-16 17:29:26 | sí (A4) |
| `CHACTIVO_CH01_A5_SUPABASE_CORE_BROWSER_E2E_REPORT.md` | 2026-10-16 19:03:28 | **último artefacto de fase** |
| `tests/e2e/ch01-a5/**` | 2026-10-16 18:01:42 → 19:02:55 | A5 (harness) |
| Cualquier archivo de `src/`, `tests/` (excepto e2e), `supabase/` | **≤ 2026-10-08 19:30:51** | **NO** → nada tocado después de A5 |

**No existe `tests/e2e/ch01-a5` nuevo ni carpeta de A5.1.** No hay artefactos de A5.1 en ninguna ruta del repo.

### 3.3 Prueba de procedencia por checkpoints (evidencia dura)

El agente dejó checkpoints de sesión en `refs/cline/checkpoints/**`. Se compararon sus árboles con el árbol actual:

| Checkpoint | Fecha local | Sesión | `git diff --name-only <cp>` vs árbol actual |
|---|---|---|---|
| `2278bb43` | 2026-10-16 **19:11:36** | `1792183272363_qeec8/2` (cierre de A5) | **0 archivos** |
| `d08a4628` | 2026-10-16 **20:21:23** | `1792192861055_bmnv3/1` (sesión post-A5) | **0 archivos** |
| `a31f0736` | 2026-10-16 **21:00:55** | `1792195228729_724nz/1` (**esta auditoría**) | **0 archivos** |

Blobs de los archivos críticos, idénticos en los tres checkpoints y en el árbol actual:

```
supabasePrivateChatService.js  d208e8a3c7e583ba6e81de949c715b7078750834
NotificationBell.jsx           8597ba3422bf93d1495412cbdb7589983b032c7f
ChatPage.jsx                   4590b6e53bff19cfa2c8fee417b1861d37466aef
socialService.js               aaf2b1627c0135704dfab5c091df3c0e2c76940f
```

**Conclusión:** entre el cierre de A5 (19:11) y esta auditoría (21:00) **no cambió ni un solo archivo tracked**.
La sesión post-A5 de las 20:21 (**la del incidente de mezcla de frentes**) operó sobre este árbol **sin escribir nada**:
no hay rastro de trabajo de A5.1 ni de ningún otro cambio.

---

## 4. A5 Artifacts

Todos los artefactos de A5 **sobreviven intactos** (mtime ≤ 19:03:28, nada reescrito después):

| Artefacto | Presente | mtime | SHA-256 (16 primeros) |
|---|---|---|---|
| `tests/e2e/ch01-a5/` (13 archivos + README) | ✔ | 18:01:42 → 19:02:55 | — |
| `tests/e2e/ch01-a5/README.md` | ✔ | 2026-10-16 19:02:55 | `78DC19368BF85E0D` |
| `tests/e2e/ch01-a5/run-a5.mjs` (orquestador + bloqueo Firebase) | ✔ | 2026-10-16 18:34:01 | `CA024EF74E7A1B51` |
| `tests/e2e/ch01-a5/lib/matrix.mjs` (matriz por dominio) | ✔ | 2026-10-16 18:47:27 | `626F1D9BA7448B3A` |
| `tests/e2e/ch01-a5/lib/fixture-supabase.mjs` (fixture Auth/REST/Storage/Realtime) | ✔ | 2026-10-16 18:22:18 | `FC3C003C15D46702` |
| `CHACTIVO_CH01_A5_SUPABASE_CORE_BROWSER_E2E_REPORT.md` | ✔ | 2026-10-16 19:03:28 | `8F2E50CAE29B5C73` |
| `CHACTIVO_CH01_FIREBASE_LEGACY_ISOLATION_AUDIT.md` | ✔ | 2026-10-16 15:58:06 | — |

Evidencia externa de A5 **también preservada** en `%TEMP%` (no versionada): `ch01-a5-dist` (build de certificación 18:08),
`ch01-a5-dist-evidence` (build diagnóstico 18:53), `ch01-a5-evidence\matrix.json` (18:49) + `prod-runtime-root-cause.log` (18:54),
`ch01-a5-fixture.pfx`, logs y scripts de fase. Nada de eso fue modificado ni borrado por esta auditoría (el re-run de §7-§8
escribió en **directorios nuevos**: `%TEMP%\ch01-audit-evidence`, `%TEMP%\ch01-audit-*.log`).

**Ningún artefacto de A5 fue modificado después de A5.** No hay README, matriz ni informe de A5.1 porque **A5.1 no generó artefactos**.

---

## 5. A5.1 Runtime Forensics

### 5.1 Hashes contra la baseline de A5 (§1.1 del informe A5)

| Archivo | SHA-256 (prefijo) medido hoy | Valor A5 | ¿Igual? |
|---|---|---|---|
| `src/config/authProvider.js` | `D67B91A74927B4DA` | `D67B91A74927B4DA` | ✔ |
| `src/config/supabase.js` | `17553E476BEAD84C` | `17553E476BEAD84C` | ✔ |
| `src/services/reportService.js` | `6F601958D9B29D7D` | `6F601958D9B29D7D` | ✔ |
| **`src/services/supabasePrivateChatService.js`** | **`0993ED05047D3457`** | `0993ED05047D3457` | ✔ |
| **`src/pages/ChatPage.jsx`** | **`C9082B77881D35D2`** | `C9082B77881D35D2` | ✔ |
| `src/App.jsx` | `2EE64E77C1CFD84C` | `2EE64E77C1CFD84C` | ✔ |
| **`src/components/notifications/NotificationBell.jsx`** | **`6160F02DF3FB5F1E`** | `6160F02DF3FB5F1E` | ✔ |
| `docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md` | `48F828A929F18232` | `48F828A929F18232` | ✔ |
| `tests/backend-configuration-contract.test.js` | `2D66342A821D1C79` | `2D66342A821D1C79` | ✔ |

**Los cuatro archivos que A5.1 debía tocar (`supabasePrivateChatService.js`, `ChatPage.jsx`, `NotificationBell.jsx`, `socialService.js`)
tienen exactamente el mismo contenido que la baseline. Ninguno se modificó ni una vez desde A5.**

### 5.2 Búsqueda de patrones esperados de A5.1

Búsqueda en todo el repo (1.005 archivos) de `A5.1`, `A5_1`, `REALTIME_NOTIFICATION_CHANNEL_REPAIR` → **0 resultados**.
No hay módulo de registro compartido, ni `Map` por uid/topic, ni `Set` de listeners, ni contador de referencias, ni fichero nuevo
relacionado con Realtime en `src/`.

| Patrón esperado por el encargo | Indicador buscado | ¿Presente? |
|---|---|---|
| `shared_registry` | `Map` por uid/topic | **✗** (los `Map` que existen en el archivo son sólo `actorMap`/`conversationByMessage`/`requestMap`, efímeros por llamada, dentro de `load()`) |
| `shared_registry` | `Set` de listeners | **✗** |
| `shared_registry` | un único canal Supabase subyacente | **✗** (se crea un canal por invocación) |
| `shared_registry` | un único `.on` / un único `subscribe` | **✗** (`.on(...).subscribe()` en cada llamada) |
| `listener_multiplexing` | múltiples callbacks locales / fan-out de un payload | **✗** |
| `ref_count_or_equivalent` | quitar un listener sin matar el canal / matar sólo en el último | **✗** (`return () => { active = false; client.removeChannel(channel); }` mata el canal compartido en el primer unmount) |
| `user_isolation` | entrada de registro por uid / limpieza en logout | **✗** (no hay registro que aislar) |

### 5.3 Código actual (runtime real, no comentarios)

`src/services/supabasePrivateChatService.js` (líneas 343-378, sin cambios):

```js
export const subscribeToNotifications = (userId, callback) => {
  let client;
  try { client = ensureClient(); } catch { callback?.([]); return () => {}; }
  let active = true;
  const load = async () => { /* GET notifications + profiles + private_messages + private_requests */ };
  load();
  const channel = client.channel(`notifications:${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, load)
    .subscribe();                                                  // ← línea 376
  return () => { active = false; client.removeChannel(channel); };  // ← línea 377
};
```

Consumidores (ambos sin cambios, ambos con el mismo `userId` → mismo topic):

| Consumidor | Línea | Hash | Vía |
|---|---|---|---|
| `src/components/notifications/NotificationBell.jsx` | 96 | `6160F02DF3FB5F1E` | `socialService.subscribeToNotifications` |
| `src/pages/ChatPage.jsx` | 5167 | `C9082B77881D35D2` | `socialService.subscribeToNotifications` |
| `src/services/socialService.js` | 2333-2334 | `aaf2b162…` (blob) | delega en `supabasePrivateChatService` cuando Supabase está activo |

**No existe ningún cambio de comportamiento; el código es idéntico al que produjo el fallo de A5.**

### 5.4 Estado A5.1

```
NOT_STARTED
```

Cumple la condición del encargo: *«Realtime implementation remains equivalent to A5 baseline and no shared-subscription
repair exists»*. No es `PARTIAL_IMPLEMENTATION` (no hay lógica de registro), no es `IMPLEMENTED_UNVERIFIED` (no hay reparación),
no es `UNKNOWN_DRIFT` (no hay archivos cambiados sin procedencia: los 141 del WIP son anteriores a A5 y están documentados).

---

## 6. Subscription Lifecycle

Ciclo de vida **actual** del topic `notifications:<uid>` (idéntico al de A5, sin reparación):

| Fase | Comportamiento observado en el código |
|---|---|
| **Creación** | cada llamada a `subscribeToNotifications(userId, cb)` ejecuta `ensureClient()`, `load()` y crea/obtiene el canal con `client.channel('notifications:'+userId)` |
| **Reutilización del topic** | `RealtimeClient.channel(topic)` (`node_modules/@supabase/realtime-js/dist/module/RealtimeClient.js:335-343`) devuelve **la instancia existente** si ya hay un canal con ese topic → el segundo consumidor recibe **el mismo canal** |
| **Registro del callback** | el segundo consumidor llama `.on('postgres_changes', …)` sobre un canal ya `joining`/`joined` → `RealtimeChannel.on()` (`RealtimeChannel.js:411-417`) **lanza** `cannot add \`postgres_changes\` callbacks for <topic> after \`subscribe()\`.` |
| **Fan-out** | **no existe**: sin multiplexado; un único `subscribe` sirve un único callback (`load` del primer consumidor) |
| **Unmount del primer consumidor** | `removeChannel(channel)` → **destruye el canal compartido** y con él la suscripción del otro consumidor (sin ref-count) |
| **Unmount del último consumidor** | mismo camino (`removeChannel`), sin distinción |
| **Cambio de usuario / logout** | sin registro ni limpieza por uid; depende sólo de que React ejecute el cleanup de cada efecto |
| **Aislamiento por uid** | no hay registro por uid; el topic deriva del uid, lo que **no evita** la colisión entre dos consumidores del **mismo** usuario (caso real NotificationBell + ChatPage) |

**Resultado:** el ciclo de vida sigue siendo *“un canal por llamada, un callback por canal, el primer cleanup destruye el canal”*.
Es exactamente la suscripción que A5 documentó como defectuosa: **no existe ninguna reparación de ciclo de vida**.

---

## 7. Tests

### 7.1 Inventario de la suite (producto)

`tests/` contiene **7 archivos de contrato** (70 tests) + el harness E2E de A5:

`tests/safety-and-local-services.test.js`, `tests/firestore.rules.static.test.js`, `tests/avatar-and-media-contract.test.js`,
`tests/cards-service-contract.test.js`, `tests/supabase-migration-contract.test.js`, `tests/public-surface-contract.test.js`,
`tests/backend-configuration-contract.test.js`. `package.json` → `test:` exactamente esos 7.

### 7.2 Cobertura de los 9 casos exigidos por la auditoría

| Caso exigido | ¿Test presente? | Archivo | Resultado conocido |
|---|---|---|---|
| dos consumidores mismo uid | **✗ NO** | — | — |
| un único canal subyacente | **✗ NO** | — | — |
| un único `subscribe` | **✗ NO** | — | — |
| fan-out de evento a N callbacks | **✗ NO** | — | — |
| unmount de un listener | **✗ NO** | — | — |
| unmount del último listener | **✗ NO** | — | — |
| limpieza en logout | **✗ NO** | — | — |
| aislamiento entre uids distintos | **✗ NO** | — | — |
| NotificationBell + ChatPage juntos | **✗ NO** | — | — |

Los únicos matches de “channel/realtime/notification” en `tests/` son **de esquema/SQL**:
`tests/supabase-migration-contract.test.js` (migraciones `supabase_realtime`, `system_notifications`, `private_request_notification_state`)
y `tests/cards-service-contract.test.js:45` (`createUserNotificationRecord`). **Ninguno ejercita el canal de Realtime del runtime.**

> Regla aplicada: *existing test source ≠ PASS certification*. Aquí no hay ni siquiera test source.

**No se creó, modificó ni añadió ningún test de producto en esta auditoría.**

### 7.3 Ejecución de tests (read-only) — comandos y resultados exactos

Condiciones de §7 cumplidas: **sin escrituras activas en el worktree** (`git diff` contra el checkpoint de 20:21 = 0 archivos antes de empezar)
y tests que **no modifican** el repo salvo `public/version.json`, que fue respaldado y **restaurado**.

| Modo | Comando exacto | Resultado | Exit |
|---|---|---|---|
| Default (`VITE_AUTH_PROVIDER` sin declarar) | `npx vitest run tests/safety-and-local-services.test.js tests/firestore.rules.static.test.js tests/avatar-and-media-contract.test.js tests/cards-service-contract.test.js tests/supabase-migration-contract.test.js tests/public-surface-contract.test.js tests/backend-configuration-contract.test.js` | **Test Files 7 passed (7) · Tests 70 passed (70)** (7,24 s) | **0** |
| Supabase (`VITE_AUTH_PROVIDER=supabase`, `VITE_ENABLE_SUPABASE=true`) | ídem con override de entorno | **Test Files 7 passed (7) · Tests 70 passed (70)** (10,39 s) | **0** |
| Harness A5 (navegador real) | `node tests\e2e\ch01-a5\run-a5.mjs --mode=matrix --dist="%TEMP%\ch01-a5-dist" --out="%TEMP%\ch01-audit-evidence"` | `CH01_A5_PARTIAL` · 12 probados · 3 funcionales | **0** |
| Reproducción determinista | `node "%TEMP%\ch01-audit-repro-offline.mjs"` (offline, sin red) | error original reproducido (`matches_original_a5_error: true`) | **0** |

**Nota de `public/version.json` (efecto colateral documentado por A5, riesgo R11):** el plugin `vite-plugin-generate-version.js`
reescribe ese archivo en cada build/dev/vitest. Esta auditoría lo respaldó en `%TEMP%\ch01-audit-version-backup.json`,
detectó la reescritura y **restauró el contenido de baseline**, verificado por blob de git:
`git hash-object public/version.json` = `0bfe216d0aaad3ddd84cb177104b20c54d027dd3` = el blob de los checkpoints de A5 ✔
(la única diferencia observable es EOL: LF 139 B vs el CRLF 144 B que A5 registró con SHA-256 `8812B340…`; **el contenido git es idéntico**).
Tras la restauración: `git diff --name-only 2278bb43` = **vacío** y `git diff --name-only d08a4628` = **vacío**.

---

## 8. Original Realtime Bug

### 8.1 Reproducción en navegador real (harness A5, artefacto pre-compilado, escrituras sólo en `%TEMP%`)

Se re-ejecutó el **harness existente de A5** contra el `dist` ya compilado por A5 (`%TEMP%\ch01-a5-dist`, 18:08) —
**sin recompilar**, por lo que no se tocó ningún archivo del repo:

```powershell
node tests\e2e\ch01-a5\run-a5.mjs --mode=matrix --dist="$env:TEMP\ch01-a5-dist" --out="$env:TEMP\ch01-audit-evidence"
```

Resultado (`%TEMP%\ch01-audit-evidence\matrix.json`, 2026-10-16 21:20:10) — **idéntico al de A5**:

| Dato | A5 (18:49) | Re-run auditoría (21:20) |
|---|---|---|
| `verdict` | `CH01_A5_PARTIAL` | **`CH01_A5_PARTIAL`** |
| dominios probados | 12 | **12** |
| `PASS` | 3 (auth, forum, analytics) | **3 (auth, forum, analytics)** |
| `PARTIAL` | 9 | **9** (profiles, public_chat, private_chat, presence, media, notifications, events, rewards, verification) |
| peticiones Firebase en los 12 dominios READY | 0 | **0** |
| Firebase bloqueadas (OPIN) | 1 | **1** |
| `production_mutations` / `remote_database_writes` | 0 / 0 | **0 / 0** |
| `pageErrors` | 0 | **0** |

Síntoma exacto en la sala autenticada (checks del dominio `public_chat` / `notifications`):

```
public_chat   → "room loads"                      ok=true
public_chat   → "room loads (composer present)"   ok=false   detalle: "sin textarea"
public_chat   → "no ErrorBoundary fallback…"      ok=false   detalle: ErrorBoundary: "Algo salió mal" reemplazó la sala
notifications → "notification surface loads"      ok=false   detalle: "campana no encontrada"
notifications → "notification surface uses Supabase" ok=true  detalle: ["GET /rest/v1/notifications","GET /rest/v1/notifications"]
```

Reproducción del *root cause* con el **mismo script de A5** (`debug-prod-evidence.mjs`, escribe sólo en `%TEMP%`):

```json
{
  "chatView": { "url": "http://127.0.0.1:4181/chat/principal",
                "text": "Algo salió mal Ocurrió un error inesperado. Por favor, intenta recargar la página. …" },
  "notificationChannelEvents": ["phx_join realtime:notifications:1111…1111", "phx_leave realtime:notifications:1111…1111"],
  "notificationJoins": 1
}
```

**`notificationJoins: 1`** = un solo join para un topic que consumen **dos** componentes: la firma exacta del defecto de A5
(el segundo consumidor no llega a crear join: revienta antes, en el `.on()`).
*(Nota de honestidad: en esta corrida el capturador de consola del harness registró un error de red `ERR_CONNECTION_CLOSED`
en lugar del texto de la excepción; la reproducción determinista de §8.2 aporta ese texto exacto.)*

### 8.2 Reproducción determinista del error exacto (offline, dependencia real del producto)

Script de auditoría en `%TEMP%` (no en el repo) que usa `@supabase/supabase-js` desde `node_modules` del repo y ejecuta
**el mismo camino que el producto**: canal `notifications:<uid>` → `.on('postgres_changes', …)` → `.subscribe()`;
luego el segundo consumidor hace `client.channel(<mismo topic>)` + `.on(...)`:

```json
{
  "channel_reused_same_instance": true,
  "channel_state_after_subscribe": "joining",
  "second_on_throw": "cannot add `postgres_changes` callbacks for realtime:notifications:11111111-1111-4111-8111-111111111111 after `subscribe()`.",
  "matches_original_a5_error": true
}
```

Es **el mensaje original de A5** (`cannot add postgres_changes callbacks for realtime:notifications:`) reproducido
carácter por carácter en el árbol actual, sin red y sin escribir en el repo.

### 8.3 Clasificación

```
REPRODUCED   → A5.1 no está cerrado
```

Evidencia: (a) re-run del harness con veredicto y síntomas idénticos a A5; (b) reproducción determinista del error exacto;
(c) evidencia preservada de A5 (`%TEMP%\ch01-a5-evidence\prod-runtime-root-cause.log`); (d) **código y dependencia sin cambios** (§5.1).
---

## 9. Firebase Isolation

| Verificación | Resultado |
|---|---|
| El harness de bloqueo de endpoints Firebase de A5 sigue existiendo | ✔ `tests/e2e/ch01-a5/run-a5.mjs` con **8 patrones** (`firestore`, `identitytoolkit`, `securetoken`, `firebaseio`, `firebasestorage`, `firebaseapp`, `firebaseinstallations`, `firebase`) y `context.route('**/*')` + `route.abort('blockedbyclient')` |
| ¿Se reintrodujo una regresión intencional? | **No.** `docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md` (`48F828A929F18232`) y `src/config/authProvider.js` (`D67B91A74927B4DA`) conservan los hashes de A4/A5 |
| Peticiones Firebase en los **12 dominios READY** (re-run 21:20) | **0** |
| Peticiones Firebase bloqueadas en toda la matriz | **1** — sólo `firestore.googleapis.com/…/Listen/channel?…chat-gay-3016f…` en `/opin` (OPIN es `FIREBASE_BLOCKED` por diseño) |
| `pageErrors` (excepciones no capturadas) | **0** |
| Contrato de configuración | ✔ presente y sin cambios (`authProvider.js`, test de contrato) |

**Conclusión:** el aislamiento Firebase establecido por A5 sigue **intacto**; no se detecta ninguna regresión.
(No se repitió la auditoría completa de migración Firebase, tal como pedía el encargo.)

---

## 10. A5.2 Schema Boundary

| Verificación (sólo lectura) | Resultado |
|---|---|
| Migración más reciente en `supabase/migrations/` | `202608270038_opin_posts_status_pausado.sql` · **2026-10-08 17:42:02** (anterior a A5) |
| Total de migraciones | **39** (ninguna nueva desde A5; las 3 sin commitear son OPIN del 08-10) |
| ¿Se aplicó/alteró esquema remoto? | **No.** Cero migraciones ejecutadas, cero escrituras remotas (§8.1: `remote_database_writes: 0`) |
| ¿Existe carpeta/artefacto de A5.2? | **No** |
| Tablas que A5 detectó ausentes en el proyecto Supabase real (`events`, `user_rewards`, `forum_threads`, `user_verifications`, `analytics_events`, `tickets*`) | **Siguen sin trabajo iniciado**: no se creó ni modificó ninguna tabla ni política en esta auditoría |

```
A5_2_started: false
```

---

## 11. Completed

Fases/gates **probados completos** (según sus propios informes + verificación de hashes/artefactos en esta auditoría):

| Fase | Estado | Evidencia de supervivencia |
|---|---|---|
| A1 · OPIN historical rescue/forensics | **PASS** | artefactos `_auditoria_opin_firebase_supabase/`, informes históricos intactos |
| A2 · Firebase/Supabase architecture audit | **PASS** | `CHACTIVO_CH01_FIREBASE_LEGACY_ISOLATION_AUDIT.md` (59 KB, 2026-10-16 15:58) |
| A3 · Supabase runtime readiness | **PASS_LOCAL** → `CH01_A3_READY_WITH_VERCEL_ENV_UNVERIFIED` | informe A3 (42 KB) presente |
| A4 · configuration truth + contracts | **PASS** → `CH01_A4_PASS` | informe A4 + `authProvider.js`/`supabase.js`/`reportService.js` con hash de A4/A5 ✔ |
| A5 · Supabase core browser E2E | **PARTIAL / `CH01_A5_FIX_REQUIRED`** | informe A5 + harness + evidencia en `%TEMP%`, todo intacto |

---

## 12. Remaining

| Fase | Estado | Bloqueo / trabajo que falta |
|---|---|---|
| **A5** (browser E2E de los 12 dominios `SUPABASE_READY`) | **PARTIAL** | Certificar 12/12. Bloqueo único y probado: el defecto de Realtime por topic duplicado (§8). 9 dominios en `PARTIAL` caen en cascada por ese mismo defecto |
| **A5.1** (REALTIME_NOTIFICATION_CHANNEL_REPAIR) | **NOT_STARTED** | Reparar `supabasePrivateChatService.subscribeToNotifications`: un solo productor del topic `notifications:<uid>` (canal cacheado con N listeners o suscriptor compartido), `.on()` sólo antes de `subscribe()`, ref-count para no matar el canal en el primer unmount, limpieza por uid/logout |
| **A5.2** (deployed Supabase schema truth) | **NOT_STARTED** | Aplicar/verificar el esquema en el proyecto Supabase real (`events`, `user_rewards`, `forum_threads`, `user_verifications`, `analytics_events`, `tickets*` ausentes). **Prohibido en A5 y no iniciado aquí** |
| **A6+** (OPIN migration / cutover) | **NOT_STARTED** | Sin tocar |
| Riesgos heredados vigentes | — | R1 (esquema real incompleto), R2 (Realtime §8), R3 (Rewards sin superficie Supabase), R10 (`VITE_AUTH_PROVIDER` sin verificar en Vercel; ~136 archivos tracked sin commit), R11 (`version.json` reescrito por build/dev/vitest) |

---

## 13. Exact Resume Point

**Una sola fase a retomar:**

```
CH-01 · A5.1 — REALTIME_NOTIFICATION_CHANNEL_REPAIR   (desde el inicio de implementación)
```

Motivo: A5.1 está en `NOT_STARTED`; **no hay nada implementado que certificar ni que continuar**. No procede «certificar»
ni «completar»: procede **implementar desde cero** la reparación del canal de notificaciones, y después repetir A5
(mismo harness, `--mode=matrix`) para mover los 9 dominios `PARTIAL` a `PASS`.

Alcance mínimo esperado por la evidencia de esta auditoría (no ejecutado, sólo enunciado):
`src/services/supabasePrivateChatService.js` (`subscribeToNotifications`, líneas 343-378) como **único** productor del topic,
con fan-out a N consumidores (`NotificationBell.jsx:96`, `ChatPage.jsx:5167`) y ciclo de vida por referencia.

---

## 14. Files Changed

| Categoría | Archivos | Nota |
|---|---|---|
| **Código de producto (`src/`, `package.json`, `dist/`, Vercel, Supabase)** | **0** | `source_changes: 0` ✔ |
| **Tests de producto** | **0** | ningún test creado/modificado |
| **Configuración / esquema** | **0** | 0 migraciones, 0 cambios de esquema, 0 escrituras remotas |
| Informe de auditoría | `CHACTIVO_CH01_RECOVERY_AUDIT_REPORT.md` | **nuevo** (este documento) → `git status` 190 → **191** entradas |
| Artefactos fuera del repo (`%TEMP%`) | `ch01-audit-regression.ps1/.out.log`, `ch01-audit-matrix.ps1/.out.log`, `ch01-audit-repro.ps1/.log`, `ch01-audit-repro-offline.mjs`, `ch01-audit-version-backup.json`, `ch01-audit-evidence/matrix.json` | no versionados; la evidencia original de A5 (`ch01-a5-*`) **no fue modificada** |
| `public/version.json` | reescrito por el plugin de vitest y **restaurado** al contenido de baseline (`git blob 0bfe216d`) | EOL LF/139 B vs CRLF/144 B de A5; **contenido git idéntico** ✔ |
| Git (reset/clean/stash/restore/commit/push) | **0 operaciones** | ningún `git` de escritura; sólo lectura y `git diff`/`rev-parse`/`hash-object` |

**Estado final del árbol:** `git diff --name-only 2278bb43` = vacío · `git diff --name-only d08a4628` = vacío ·
`git status --porcelain` = 191 (190 de baseline + este informe).

---

## 15. Final Verdict

```
CH01_RECOVERY_A5_1_NOT_STARTED
```

**Significado:** A5 sigue siendo la **última** ejecución de CH-01 y **A5.1 nunca comenzó**.

**Justificación (resumen de la evidencia):**

1. **Proyecto correcto**: `chactivo`, `integrar-cambios`, HEAD `4634076a` — sin rastro de Cripqer / Conversion Advisor / Analytics / Guest Editor / Mercado Pago en este worktree.
2. **Cero drift desde A5**: árbol tracked **byte-igual** a los checkpoints del cierre de A5 (19:11) y de la sesión post-A5 (20:21); `git status` = 190 (el mismo número con el que A5 cerró).
3. **A5.1 sin implementar**: los cuatro archivos implicados conservan exactamente los hashes de A5; no existe registro compartido, multiplexado, ref-count ni aislamiento por uid; 0 resultados para `A5.1`/`REALTIME_NOTIFICATION_CHANNEL_REPAIR`.
4. **Sin certificación posible**: no hay ningún test (ni producto ni e2e) que cubra los 9 casos de canal compartido.
5. **Defecto original vivo**: reproducido en navegador real (`CH01_A5_PARTIAL`, 3/12, `notificationJoins: 1`) y de forma determinista con el mensaje exacto `cannot add \`postgres_changes\` callbacks for realtime:notifications:… after \`subscribe()\``.
6. **Fronteras respetadas**: `A5_2_started: false`; aislamiento Firebase intacto; OPIN, Admin, Mercado Pago, Cripqer **no tocados**; 0 escrituras remotas, 0 producción, 0 commit/push/deploy.

**Handoff:** retomar **CH-01 A5.1 desde el inicio de implementación** (no certificación, no continuación de trabajo parcial).
Nada se reparó en esta auditoría, por diseño.

---

## STOP

Fase `CH-01-RECOVERY-AUDIT` finalizada. **No** hubo cambios de producto, tests, esquema, Firebase, OPIN, Admin,
Mercado Pago ni Cripqer. **No** hubo `git reset/clean/stash/restore`, ni commit, ni push, ni deploy, ni mutación remota,
ni acceso a producción. La única escritura deliberada en el repo es este informe (`+1` entrada de `git status`).

Estado emitido (único):

```
CH01_RECOVERY_A5_1_NOT_STARTED
```

