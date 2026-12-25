# CHACTIVO · CH-01 · FASE A4 — CONFIGURATION TRUTH + CONTRACT CLEANUP

```
id:      CHACTIVO_CH01_A4_CONFIGURATION_AND_CONTRACT_CLEANUP
version: 1.0
front:   CH-01 (Chatactivo → Supabase)
phase:   A4 — CONFIGURATION TRUTH + CONTRACT CLEANUP
mode:    SURGICAL_LOCAL_IMPLEMENTATION  ·  implementation_authorized: true
fecha:   2026-10-16 (UTC 19:5x–20:2x)
anterior: A3 → CH01_A3_READY_WITH_VERCEL_ENV_UNVERIFIED
```

## 1. Preflight

| Comando | Resultado |
|---|---|
| `git branch --show-current` | `integrar-cambios` |
| `git rev-parse HEAD` | `4634076a547962c3584cf1a09f1ac8c967cacffd` |
| `git worktree list` | un solo worktree: `…/gay chat  4634076a [integrar-cambios]` |
| `git status --short` (inicio) | **180 entradas** = 178 modificadas pre-existentes + 2 informes sin trackear (A2, A3) |

### 1.1 Verificación de la baseline A3 (antes de tocar nada)

| Dato A3 | Valor A3 | Re-verificado en A4 |
|---|---|---|
| Importadores directos de `@/config/firebase` | 53 | **53** ✔ |
| Módulos duales (Firebase + Supabase) | 42 | **42** ✔ |
| Ramas `if (isSupabaseAuthEnabled())` | 200 | **200** ✔ |
| Ocurrencias `isSupabaseAuthEnabled()` | 235 | **235** ✔ |
| Archivos `.js`/`.jsx` en `src/` | 345 | **345** ✔ |
| Suite de tests | 60/61 (1 fallo pre-existente) | **60/61** ✔ (mismo fallo, `public-surface-contract.test.js:150`) |
| Build Supabase local | PASS | **PASS** ✔ |

### 1.2 Bloqueo de concurrencia (hash + mtime antes de modificar)

| Archivo objetivo | SHA-256 (pre-A4) | mtime | Bytes |
|---|---|---|---|
| `src/config/supabase.js` | `4AE18DEB59CD48CD…ADFCD7` | 2026-10-08T11:37:21 | 5.345 |
| `src/services/reportService.js` | `449068A6D0DDBCE1…AA61ADC` | 2026-09-27T23:35:23 | 8.733 |
| `.env.example` | `A84A2BD3069A33BA…A9F82F` | 2026-09-27T23:35:22 | 1.688 |
| `package.json` | `8743B92D511A47BA…4F45DA` | 2026-10-07T22:34:02 | 3.019 |
| `tests/public-surface-contract.test.js` | `9AAB66EA27EAF559…B36CDD` | 2026-09-27T23:35:24 | 10.226 |

**Concurrencia:** ninguno de los 5 archivos cambió externamente durante la fase → **no se activó `A4_CONFLICT`**. (Se detectó un cambio *causado por herramientas del propio repo*, no concurrente: §10.3.)

## 2. Corrected Domain Count

A3 (§5 y §13) fue inconsistente: el resumen decía **11 READY / 4 PARTIAL / 2 BLOCKED**, pero su tabla tiene **18 filas**. Recuento exacto de la tabla de A3:

| Estado | Nº | Dominios / filas |
|---|---|---|
| `SUPABASE_READY` | **12** | Auth · Profiles · Public chat · Private chat · Presence · Media/uploads · Notifications · Events · Rewards · Forum · Verification · Analytics |
| `PARTIAL_FIREBASE_RESIDUE` | **3** (dominios) | Tickets · Moderation · Activity |
| `FIREBASE_BLOCKED` | **2** | OPIN · Admin |
| **Subtotal dominios** | **17** | |
| `PARTIAL_FIREBASE_RESIDUE` (fila transversal) | **1** | **Boot path** (entry chunk que importa `@/config/firebase`) — no es un dominio de producto |

**Números correctos:** **17 dominios → 12 `SUPABASE_READY`, 3 `PARTIAL_FIREBASE_RESIDUE`, 2 `FIREBASE_BLOCKED`, 0 `NOT_TESTABLE`**, más **1 hallazgo transversal** (`boot path`, PARTIAL).

**Qué se contó mal en A3:** (a) se dijo 11 READY cuando son **12**; (b) la fila transversal `boot path` se sumó a PARTIAL como si fuera un dominio, inflando el resumen a 4 PARTIAL y dejando la suma en 17 con un READY de menos.

**Corrección derivada:** los residuos Firebase fuera de OPIN son **4 filas = 3 dominios (Tickets, Moderation, Activity) + 1 transversal (boot)**, no 4 dominios.

## 3. Canonical Configuration

Fuente de verdad única creada:

- **`docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md`** — documento canónico: variables efectivas, cómo se combinan, estado actual vs. objetivo, tabla de deprecated, cómo ejecutar en modo Supabase, prohibiciones para agentes y enforcement automatizado.
- **`src/config/authProvider.js`** *(nuevo)* — implementación **pura** del dominio de valores (`firebase` | `supabase`), sin DOM, sin red y sin SDK, consumible por runtime y tests.
- **`src/config/supabase.js`** — el selector ahora se resuelve vía ese módulo:

```js
const authProviderDiagnostics = describeAuthProvider(import.meta.env.VITE_AUTH_PROVIDER);
const authProvider = authProviderDiagnostics.provider;          // default: 'firebase'
const supabaseAuthEnabledByProvider = authProvider === 'supabase';
if (authProviderDiagnostics.invalid) console.error(`❌ [SUPABASE] ${buildAuthProviderWarning(...)}`);
export const getAuthProviderDiagnostics = () => ({ ...authProviderDiagnostics });
```

**Comportamiento preservado:** el default sigue siendo `firebase`, la normalización (`trim` + `toLowerCase`) es idéntica y `isSupabaseAuthEnabled()` no cambia su lógica. Lo único añadido es **diagnóstico visible** cuando el valor no está en el dominio.

**No se cambió el default productivo de Firebase a Supabase** (regla crítica respetada). La variable sigue sin declararse en ningún `.env` del repo; ahora eso está documentado como estado actual y como pendiente de verificación en Vercel.

## 4. Deprecated Flags

Las 8 variables sin consumidores quedaron **nombradas en un solo lugar** (documento canónico §3) y **protegidas por test**:

| Variable | Referencias en `src/` | Estado A4 |
|---|---|---|
| `VITE_USE_SUPABASE_AUTH` | 0 | `DECLARED_BUT_UNUSED` documentada |
| `VITE_DATA_BACKEND` | 0 | `DECLARED_BUT_UNUSED` documentada |
| `VITE_USE_SUPABASE_CHAT` | 0 | `DECLARED_BUT_UNUSED` documentada |
| `VITE_USE_SUPABASE_OPIN` | 0 (sólo comentario) | `DECLARED_BUT_UNUSED` documentada |
| `VITE_CHACTIVO_IDENTITY_SOURCE` | 0 | `DECLARED_BUT_UNUSED` documentada |
| `VITE_CHACTIVO_PUBLIC_CHAT_SOURCE` | 0 | `DECLARED_BUT_UNUSED` documentada |
| `VITE_CHACTIVO_PUBLIC_CHAT_WRITE_SOURCE` | 0 | `DECLARED_BUT_UNUSED` documentada |
| `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` | 0 | `DECLARED_BUT_UNUSED` documentada |

Además, `.env.example` (plantilla versionada) ahora:
- declara que **sólo dos variables gobiernan el backend**;
- lista las 8 deprecated **comentadas** con la etiqueta `DEPRECATED — NO LEÍDAS POR EL CÓDIGO (0 consumidores en src/)`;
- apunta al documento canónico.

**No se tocaron `.env`, `.env.local` ni `.env.qa.local`** (fuera de git, con secretos). No se mostró ninguna key. No se editó nada en Vercel.

## 5. VITE_AUTH_PROVIDER Contract

| Requisito | Estado |
|---|---|
| Dominio de valores válidos documentado (`firebase` \| `supabase`) | ✔ en `authProvider.js` (código) y en el documento canónico |
| Default actual documentado (`firebase`, por variable ausente) | ✔ documento §2 |
| Target futuro documentado (`supabase`, tras cutover verificado) | ✔ documento §2 |
| Producción requiere verificación en Vercel | ✔ documento §2, con aviso explícito `NOT_ACCESSIBLE` |
| Test que detecte valores inválidos | ✔ `tests/backend-configuration-contract.test.js` (9 tests) |
| Un solo punto de lectura del selector | ✔ test lo fija: sólo `src/config/supabase.js` |
| Sin credenciales nuevas / sin secretos expuestos | ✔ `VITE_AUTH_PROVIDER` no es secreto; no se añadió ninguna variable |

Comportamiento ante valor inválido (diseño deliberado): **no lanza excepción en el arranque** (un `throw` por un typo dejaría la app en blanco) → registra `console.error` con el motivo, usa `firebase` y expone el diagnóstico para que un test/observabilidad lo detecte. El test de contrato **falla** si el valor efectivo del entorno es inválido (ver §11, mutación 1).

## 6. Public Surface Failure

### 6.1 La causa real NO era la que se asumió

El encargo describía la causa como «`src/services/reportService.js` tiene 3 ocurrencias de Firestore». **Eso es direccionalmente cierto pero incompleto.** La causa determinante es un **desajuste de fin de línea** en el propio test:

```js
// tests/public-surface-contract.test.js (HEAD, antes de A4)
const createReportSource = reportService.slice(
  reportService.indexOf('export const createReport'),
  reportService.indexOf('/**\n * Obtiene todas las denuncias')   // ← marca con LF
);
```

| Medición | Resultado |
|---|---|
| `reportService.js` | **CRLF = 228**, LF desnudo = **0** |
| `tests/public-surface-contract.test.js` | **CRLF = 181**, LF desnudo = **0** |
| `indexOf('/**\n * Obtiene todas las denuncias')` | **-1** (la marca busca `\n`, el archivo tiene `\r\n`) |
| `slice(start, -1)` resultante | **8.127 caracteres** — casi el archivo completo |
| ¿Ese slice contiene `collection(db, 'reports')`? | **Sí** (de `getAllReports` y `getUserReports`) |

Consecuencia: el test **creía medir sólo `createReport`** (que nunca usó Firestore: llama a Supabase y lanza `SUPABASE_REQUIRED_FOR_REPORTS` si no está configurado), pero en realidad medía **todo el archivo**. Es decir, el fallo era **estructural del test**, no del contrato de producto; y por eso fallaba también en `HEAD`, en modo Firebase y en modo Supabase por igual.

**Las 3 ocurrencias Firestore sí existían** (`getAllReports:68`, `getUserReports:103`, `getReportStats:200`) y sí estaban dentro del slice efectivo. El desajuste de fin de línea fue lo que las hizo visibles a una aserción que no apuntaba a ellas.

### 6.2 Decisión aplicada (según `decision_rule`)

**¿El equivalente Supabase está completo? → SÍ.** Verificado en esquema y código:

| Función afectada | Equivalente Supabase | Evidencia |
|---|---|---|
| `getAllReports(status)` | `supabase.from('reports').select('*')` + RLS `reporter_id = auth.uid() or is_admin_user()` | rama Supabase ya existente y completa |
| `getUserReports(userId)` | `.eq('reporter_id', userId)` + verificación de sesión | ídem |
| `updateReportStatus(...)` | RPC `admin_update_report_status` (`security definer` + `is_admin_user()`) | migración `202608270013`, líneas 3–44 |
| `getReportStats()` | composición sobre `getAllReports()` (rama Supabase) | ídem |
| Notificación al denunciante | El **propio RPC** inserta en `notifications` (`type='report_update'`) | migración `202608270013`, líneas 27–40 |

→ Se aplica la acción prevista: **eliminar/reemplazar quirúrgicamente las ramas Firestore preservando las firmas públicas.** No se relajó ninguna aserción.

## 7. Repair

### 7.1 `src/services/reportService.js` — dominio Supabase-only

| Cambio | Detalle |
|---|---|
| Imports residuales eliminados | `firebase/firestore` (`collection, query, orderBy, getDocs, serverTimestamp, where, updateDoc, doc`) y `@/config/firebase` (`db, auth`) |
| `getAllReports`, `getUserReports`, `getReportStats` | Se retiró la rama Firestore; ahora empiezan con `if (!isSupabaseAuthEnabled()) throw new Error('SUPABASE_REQUIRED_FOR_REPORTS')` y ejecutan exactamente la rama Supabase que ya existía |
| `updateReportStatus` | Se retiró la rama Firestore **y** el bloque cliente de notificación (duplicaba lo que ya hace el RPC del servidor). `reporterId` se conserva en la firma por compatibilidad (`void reporterId;`) |
| Firmas públicas | **Intactas**: `createReport(reportData)`, `getAllReports(status)`, `getUserReports(userId)`, `updateReportStatus(reportId, newStatus, reviewNotes, reporterId)`, `getReportStats()` |
| Encabezado | Documenta que el dominio es Supabase-only desde CH-01 A4 y por qué |
| Efecto en modo Firebase | Estas 4 funciones ahora lanzan `SUPABASE_REQUIRED_FOR_REPORTS` en vez de leer/escribir Firestore (coherente con `createReport`, que ya lo hacía, y con el contrato declarado del repo). Ver §14 |

Reducción neta: **8.733 → 6.324 bytes** (−28 %); `firebase` / Firestore: **0 referencias**; guards `SUPABASE_REQUIRED_FOR_REPORTS`: **4** (5 llamadas al gate en total, contando `createReport`).

### 7.2 `tests/public-surface-contract.test.js` — aserción robusta y **más fuerte**

| Antes | Después | ¿Es relajación? |
|---|---|---|
| Slice con marca LF (dependiente del fin de línea; medía el archivo entero por accidente) | Sin slice: se evalúa **el archivo completo** | **No — es estrictamente más fuerte** |
| `expect(createReportSource).not.toContain("collection(db, 'reports')")` | `expect(reportService).not.toContain("collection(db, 'reports')")` **+** `not.toContain("from 'firebase/firestore'")` **+** `not.toContain("from '@/config/firebase'")` | **No — añade dos prohibiciones y quita la dependencia del slice** |
| `expect(createReportSource).toContain('SUPABASE_REQUIRED_FOR_REPORTS')` | `expect(reportService).toContain('SUPABASE_REQUIRED_FOR_REPORTS')` | equivalente |

Se mantienen sin cambios las otras dos aserciones del bloque (`reportsReady` y `El formulario no enviará datos` en `DenunciaModal`), y **el resto del archivo de test queda intacto**.

Por qué esto es además **necesario** para A4: la mutación 3 de §11 exige que reintroducir una rama Firestore **en cualquier punto** de `reportService` haga fallar el contrato. Con un slice, eso no se cumpliría.

## 8. Regression Firebase Mode

```powershell
Remove-Item Env:\VITE_AUTH_PROVIDER, Env:\VITE_ENABLE_SUPABASE   # estado por defecto
npm test
```

| Resultado | Valor |
|---|---|
| **Exit code** | **0** |
| Test Files | **7 passed (7)** |
| Tests | **70 passed (70)** |
| Duración | 6,10 s |

| Archivo | Tests | Estado |
|---|---|---|
| `tests/cards-service-contract.test.js` | 7 | ✓ |
| `tests/supabase-migration-contract.test.js` | 17 | ✓ |
| `tests/public-surface-contract.test.js` | 16 | ✓ (era 1 fallo) |
| `tests/firestore.rules.static.test.js` | 5 | ✓ |
| `tests/avatar-and-media-contract.test.js` | 12 | ✓ |
| `tests/backend-configuration-contract.test.js` *(nuevo)* | 9 | ✓ |
| `tests/safety-and-local-services.test.js` | 4 | ✓ |

## 9. Regression Supabase Mode

```powershell
$env:VITE_AUTH_PROVIDER='supabase'; $env:VITE_ENABLE_SUPABASE='true'
npm test
```

| Resultado | Valor |
|---|---|
| Exit code | **0** (0 fallos; `stderr` con **0 líneas**) |
| Test Files | **7 passed (7)** |
| Tests | **70 passed (70)** |
| Duración | 5,42 s |

**Comparativa de la meta de aceptación:**

| Momento | Tests | Resultado |
|---|---|---|
| Baseline A3 (pre-A4) | 61 | 60 ✓ / **1 ✗** |
| A4 modo Firebase | **70** | **70 ✓ / 0 ✗** |
| A4 modo Supabase | **70** | **70 ✓ / 0 ✗** |

El total sube de 61 → 70 porque se añadieron **9 tests de contrato de configuración**. Los 61 originales siguen existiendo y los 61 pasan.

## 10. Local Supabase Build

### 10.1 Ejecución

```powershell
$env:VITE_AUTH_PROVIDER='supabase'; $env:VITE_ENABLE_SUPABASE='true'
npx vite build --outDir "$env:TEMP\ch01-a4-dist" --emptyOutDir
```

### 10.2 Resultado

| Registro | Valor |
|---|---|
| Exit | **0 (implícito)** — evidencia: `✓ built in 4m 46s`, `stderr` con **0 bytes**, artefacto completo |
| Módulos transformados | **9.471** (A3: 9.470 → **+1** por `src/config/authProvider.js`) |
| Errores / warnings de build | 0 errores; sólo warnings de tamaño de chunk (no bloqueantes) |
| Salida | `%TEMP%\ch01-a4-dist` — `index.html` + **71 chunks JS** |
| `dist/` del repo | **intacto** (nunca se usó como salida) |

### 10.3 Prueba del gate en el bundle (evidencia dura)

```js
// App-c7777ede.js (build A4, modo Supabase)
…return{declared:t,raw:t?String(e).trim():null,provider:a||"firebase",invalid:r,
        reason:r?"INVALID_AUTH_PROVIDER":t?"OK":"UNSET_USING_DEFAULT"}})("supabase"),
qc="supabase"===…
const Jc=Object.freeze(["firebase","supabase"])
```

- `describeAuthProvider("supabase")` quedó **inlineado con el literal** → `provider === 'supabase'` → **gate verdadero** en este build.
- El módulo del contrato (`INVALID_AUTH_PROVIDER`, `UNSET_USING_DEFAULT`, `Object.freeze(["firebase","supabase"])`) está presente.
- Contraste con producción (08-oct): `"supabase" === String({}.VITE_AUTH_PROVIDER || "firebase")` → **false** (firebase).
- `firebase-vendor-967f0e8d.js` = **691.331 bytes**, hash idéntico a producción (el residuo de bundle documentado en A3 §4.4 sigue igual; su retiro pertenece a una fase posterior).

### 10.4 Protección de `dist/**` y `public/version.json`

| Elemento | Estado |
|---|---|
| `dist/**` | **sin cambios** (el build escribió en `%TEMP%`) |
| `public/version.json` | **restaurado exactamente** a su valor pre-fase: `1791494994391-4634076a` / `2026-10-08T21:29:54.664Z` |

**Hallazgo relevante sobre el plugin de versión:** `vite-plugin-generate-version.js` ejecuta `writeFileSync('./public/version.json')` en su hook `buildStart`, y ese hook **también se dispara en las corridas de `vitest`** (no sólo en `build`). Durante A4 lo reescribió **4 veces** (2 corridas de test detached, 1 mutación, 1 build). En cada caso se restauró el valor pre-fase. **Recomendación:** guardar el hook tras `command === 'build'` o mover el archivo fuera de `public/` (ver §14, R2).

## 11. Mutation Tests

Los tres tests de mutación se aplicaron sobre el árbol real, se ejecutó el contrato correspondiente y **se restauró el estado exacto** (verificado por SHA-256).

### Mutación 1 — `VITE_AUTH_PROVIDER` con valor inválido

| Campo | Valor |
|---|---|
| Método | Override de proceso `VITE_AUTH_PROVIDER='supa'` y correr `tests/backend-configuration-contract.test.js` (**sin tocar archivos**) |
| Esperado | El contrato falla |
| **Observado** | **Exit code 1** · `Tests 1 failed \| 8 passed (9)` · falla exactamente: `el valor efectivo del entorno es válido o no está declarado (sin fallback silencioso)` |
| Restauración | No aplica (no hubo cambios de archivo) |
| Conclusión | El test de contrato **detecta valores inválidos del entorno**; no hay fallback silencioso |

### Mutación 2 — Una bandera deprecated aparentando ser efectiva

| Campo | Valor |
|---|---|
| Método | Backup exacto de `src/config/featureFlags.js` → se añadió `export const __a4MutationProbe = import.meta.env.VITE_DATA_BACKEND;` |
| Esperado | Falla el test «source of truth» de variables deprecated |
| **Observado** | **Exit code 1** · `Tests 1 failed \| 8 passed (9)` |
| Hash antes | `98C56AD55232FEF2…86B86406` |
| Hash mutado | `31F971A8BC372B3F…0716FC7` |
| Restauración | `Copy-Item` del backup → hash restaurado `98C56AD55232FEF2…86B86406` → **`RESTORE_EXACT=OK`** |

### Mutación 3 — Reintroducir una rama Firestore prohibida

| Campo | Valor |
|---|---|
| Método | Backup exacto de `src/services/reportService.js` → se insertó `const __forbiddenFirestoreBranch = collection(db, 'reports');` dentro de `getAllReports` |
| Esperado | Falla el contrato de superficie pública |
| **Observado** | **Exit code 1** · `Tests 1 failed \| 15 passed (16)` |
| Hash antes | `6F601958D9B29D7D…643DD452` |
| Hash mutado | `1C412CE0BDAF5B16…958DB20` |
| Restauración | `Copy-Item` del backup → hash `6F601958D9B29D7D…643DD452` → **`RESTORE_EXACT=OK`**; `node --check` limpio; 0 apariciones de `__forbiddenFirestoreBranch` |

**Resultado global:** los 3 contratos **tienen dientes** (fallan cuando deben) y **las 3 restauraciones fueron byte-exactas**, verificadas por hash y por `git status` (`src/config/featureFlags.js` quedó limpio, sin figura como modificado).

## 12. Files Changed

### 12.1 Archivos del repositorio modificados o creados por A4

| Archivo | Acción | SHA-256 (post-A4, prefijo) | Bytes |
|---|---|---|---|
| `src/config/authProvider.js` | **Nuevo** | `D67B91A74927B4DA` | 2.534 |
| `src/config/supabase.js` | Modificado (selector canónico + diagnóstico) | `17553E476BEAD84C` | 6.212 |
| `src/services/reportService.js` | Modificado (Firestore fuera) | `6F601958D9B29D7D` | 6.324 |
| `.env.example` | Modificado (contrato + deprecated) | `C85DA468BFE92369` | 2.719 |
| `package.json` | Modificado (nuevo test en `npm test`) | `A7AC00CF61C13B57` | 3.064 |
| `tests/public-surface-contract.test.js` | Modificado (aserción robusta y más fuerte) | `280417F5237AF5D1` | 10.559 |
| `tests/backend-configuration-contract.test.js` | **Nuevo** | `2D66342A821D1C79` | 5.076 |
| `docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md` | **Nuevo** | `48F828A929F18232` | 6.638 |
| `CHACTIVO_CH01_A4_CONFIGURATION_AND_CONTRACT_CLEANUP_REPORT.md` | **Nuevo** (este informe) | — | — |
| `public/version.json` | **Tocado por herramientas del repo y restaurado** (sin delta neto) | — | — |

### 12.2 Evidencia de que no se tocó nada más

- Barrido de mtimes del repo (excluyendo `node_modules`, `.git`, `dist`) en la ventana de la fase: sólo aparecen los archivos de la tabla anterior (+ el informe A3 de la fase previa).
- `src/config/featureFlags.js`: mutado y **restaurado byte-exacto** → `git status` lo reporta **sin cambios**.
- `dist/**`: sin cambios.
- Ninguna migración nueva: `supabase/migrations` mantiene 39 archivos (los mismos que al inicio).

### 12.3 Cambio estructural neto (deliberado, con número)

| Métrica | A3 | A4 | Δ |
|---|---|---|---|
| Importadores directos de `@/config/firebase` | 53 | **52** | **−1** (`reportService.js`) |
| Módulos duales (Firebase + Supabase) | 42 | **41** | **−1** (`reportService.js`) |
| Ramas `if (isSupabaseAuthEnabled())` | 200 | **196** | **−4** (convertidas a guardas fail-fast) |
| Ocurrencias `isSupabaseAuthEnabled()` | 235 | **235** | 0 |
| Archivos `.js`/`.jsx` en `src/` | 345 | **346** | +1 (`authProvider.js`) |

### 12.4 Corrección de un dato que A2/A3 reportaron mal

A2 y A3 afirmaron «178 archivos modificados sin commitear». **Era una inferencia, no una medición**: se asumió que el conteo total de `git status --short` menos 1 informe equivalía a modificados.

Medición real (A4, antes de mis cambios): **180 entradas = 136 archivos trackeados ya modificados + 44 rutas sin trackear**. La cifra correcta de WIP preexistente es **136 trackeados modificados**, no 178.

## 13. Protected WIP

Todo lo declarado como «fase futura» quedó **intacto**. Verificación por hash y por barrido de mtime:

| Elemento protegido | Estado A4 | Evidencia |
|---|---|---|
| Esquema OPIN | **Intacto** | `supabase/migrations` con **39 archivos** (igual que al inicio); ninguna migración nueva; ninguna sentencia `alter table` redactada |
| `isSupabaseOpinEnabled()` | **Sigue en `false`** | `export const isSupabaseOpinEnabled = () => false;` presente en `src/config/supabase.js` |
| Decisión `author_id` nullable | **No tomada** | Sin cambios de esquema |
| `legacy_id` / columnas snapshot | **No implementadas** | Sólo descritas como `A4_REQUIRED_*` en el informe A3 |
| Transformación `expires_at` | **No aplicada** | Sin importación de datos |
| Comentarios huérfanos (18) | **No resueltos** | Sin importación |
| Migración de Admin | **No hecha** | `src/services/adminService.js` → hash `D58CF3CBA5B55386` **idéntico a A3**; `AdminTicketsPage.jsx` / `TicketDetailPage.jsx` fuera de la ventana de mtime |
| Migración de Activity | **No hecha** | `src/services/activityService.js` → hash `2905E38BAB3FE332` **idéntico a A3** |
| Retiro del boot de Firebase | **No hecho** | `src/App.jsx` no fue tocado en A4 (fuera de la ventana de mtime; su modificación es WIP previo) |
| `opinService.js` / `supabaseOpinService.js` | **Intactos** | Hashes `AA8BDF362CD472E2` / `4C5D9CFA7852243C` idénticos a A3 |
| `AuthContext.jsx` | **Intacto** | Hash `4396A73D2434610A` idéntico a A3 |
| Importación de datos históricos | **No ejecutada** | 0 escrituras a Firestore y 0 a Supabase |
| Vercel / producción / deploy / commit / push | **No ejecutados** | 0 cambios remotos; sin commit |

**Dentro de alcance A4 (sí modificado, por mandato explícito):** `src/services/reportService.js` — dominio de **denuncias**, no incluido en la lista protegida de fases futuras.

## 14. Remaining Risks

| # | Riesgo | Severidad | Mitigación sugerida |
|---|---|---|---|
| R1 | **`VITE_AUTH_PROVIDER` sigue sin verificarse en Vercel.** Ya está documentado quién manda, pero su valor real en Production/Preview/Development es desconocido | **Alta** | Leerlo en el panel (sin cambios) y registrarlo en el documento canónico §2 |
| R2 | **El plugin de versión ensucia un archivo trackeado en cada `vitest`.** `writeFileSync('./public/version.json')` corre en `buildStart`, que vitest también dispara | **Alta** | Guardar el hook con `command === 'build'` o mover el archivo fuera de `public/` |
| R3 | **Cambio de comportamiento de denuncias en modo Firebase.** `getAllReports`/`getUserReports`/`getReportStats`/`updateReportStatus` ahora lanzan `SUPABASE_REQUIRED_FOR_REPORTS` en vez de leer Firestore | **Media** | Es intencional y coherente con el contrato y con `createReport` (que ya lo hacía). Si el negocio necesita leer denuncias históricas de Firestore **antes** del cutover, debe decidirse explícitamente en una fase funcional |
| R4 | **Bloqueantes de OPIN (B1–B9 de A3) siguen abiertos**: RLS por `status='active'`, 307 autores históricos sin cuenta, IDs no-UUID, `expires_at`, 18 huérfanos, snapshots, import con `service_role` | **Alta (para A5)** | Son el paquete de entrada de la fase de migración de OPIN |
| R5 | **El residuo Firebase del boot (bundle) sigue igual**: `firebase-vendor` en 33 chunks, incluido el entry | **Media** | Fase posterior (`FILES_TO_MIGRATE` de A2) |
| R6 | **136 archivos trackeados siguen sin commitear.** La baseline está medida y es reproducible, pero no congelada en git | **Alta** | Commit/tag de baseline antes de A5 |
| R7 | **El documento canónico vive en `docs/`, una ruta SIN TRACKEAR.** Un agente que clone desde git no lo verá hasta que se commitee | **Alta** | Incluir `docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md` en el próximo commit, o moverlo a una ruta ya trackeada |
| R8 | **`src/config/authProvider.js` y `tests/backend-configuration-contract.test.js` también están sin trackear** | **Alta** | Ídem: el contrato sólo queda activo tras commitear |
| R9 | Las **mutaciones** se ejecutaron manualmente y no quedaron como harness de CI | **Baja** | Añadir un script `test:mutation` o documentar el procedimiento en el propio test |
| R10 | A2/A3 citaron «178 archivos modificados» (inferencia). Corregido en §12.4; otras notas antiguas podrían repetir el dato | **Baja** | Corregir al actualizar esos documentos |

## 15. Final Verdict

### 15.1 Acceptance gate

| Gate | Exigido | Resultado |
|---|---|---|
| `configuration.canonical_flags_documented` | true | **true** — `docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md` + `src/config/authProvider.js` |
| `configuration.ghost_flags_no_longer_ambiguous` | true | **true** — 8 flags documentadas como deprecated, `.env.example` limpio y test que falla si alguien las lee |
| `tests` | **61/61 en ambos modos** | **70/70 en ambos modos** (61 originales + 9 nuevos, 0 fallos, exit code 0) → **supera** el objetivo |
| `build.supabase_local` | PASS | **PASS** — 9.471 módulos, `✓ built in 4m 46s`, `stderr` vacío, gate inlineado como `"supabase"` |
| `production.mutations` | 0 | **0** — sin deploy, sin variables Vercel, sin cambios remotos |
| `databases.mutations` | 0 | **0** — ninguna escritura a Firestore ni Supabase; ninguna migración aplicada |

### 15.2 Qué queda demostrado

1. **La configuración ya no es ambigua**: una sola fuente de verdad, un solo punto de lectura del selector, dominio de valores validado, fallback visible y protección por test.
2. **El desajuste de contrato está resuelto en la dirección correcta**: no se relajó ninguna aserción; se hizo **más fuerte** (archivo completo en vez de un slice roto por CRLF) y se retiró el código que sobraba.
3. **La causa del fallo estaba mal diagnosticada en el encargo** y quedó documentada con evidencia dura (CRLF + `indexOf` → `-1` → slice de 8.127 caracteres).
4. **Los tres contratos tienen dientes**: se demostró con tres mutaciones que fallan cuando deben y se restauraron byte-exacto.
5. **La suite está completamente verde en ambos modos** y el build Supabase sigue en PASS.
6. **Cero mutaciones remotas** y **cero escrituras a bases de datos**.

### 15.3 Estado emitido (uno solo)

```
CH01_A4_PASS
```

**Por qué este estado y no otro:**

- **Es `PASS`** porque la configuración quedó inequívoca, los conteos quedaron corregidos, la suite está 100 % verde en los dos modos (70/70), el build Supabase es PASS y las mutaciones de producción y de bases de datos son 0.
- **No es `SCOPE_REQUIRED`** porque el equivalente Supabase de las 4 funciones era completo (incluida la notificación, que el RPC ya inserta del lado servidor), así que la rama Firestore **no era necesaria** y se retiró sin abrir una fase funcional aparte.
- **No es `PARTIAL`** porque dentro del alcance de A4 no queda deuda no bloqueante: lo pendiente son fases explícitamente protegidas (§13) y riesgos declarados (§14), no trabajo a medias de esta fase.
- **No es `CONFLICT`** porque ningún archivo fue modificado externamente durante la fase; el único cambio no-concurrente (versión) lo causaron herramientas del propio repo y se restauró.

### 15.4 Pendiente inmediato para que esto sirva fuera de este árbol

Los cuatro artefactos nuevos están **sin trackear**. Para que un agente que clone el repositorio vea el contrato, el próximo commit debe incluir:

```
docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md
src/config/authProvider.js
tests/backend-configuration-contract.test.js
CHACTIVO_CH01_A4_CONFIGURATION_AND_CONTRACT_CLEANUP_REPORT.md
```

(más las 5 modificaciones: `src/config/supabase.js`, `src/services/reportService.js`, `.env.example`, `package.json`, `tests/public-surface-contract.test.js`).

---

## STOP

Fase CH-01 A4 finalizada. No se migró OPIN, no se tocó el esquema, no se cambiaron variables de Vercel, no se modificó producción, no hubo cutover, deploy, commit ni push. Las mutaciones de prueba quedaron restauradas byte-exacto y `public/version.json` volvió a su valor pre-fase.

Estado emitido (único):

```
CH01_A4_PASS
```