# CHACTIVO · CH-01 · FASE A3 — SUPABASE RUNTIME READINESS CERTIFICATION

```
id:      CHACTIVO_CH01_A3_SUPABASE_RUNTIME_READINESS
version: 1.0
front:   CH-01 (Firebase / Supabase coexistence)
phase:   A3 — SUPABASE RUNTIME READINESS CERTIFICATION
mode:    READ_ONLY_PLUS_LOCAL_QA   ·  implementation_authorized: false
fecha:   2026-10-16  (UTC 19:1x–19:4x)
anterior: A2 → CH01_HYBRID_TEMPORARY
```

## 1. Preflight

| Comando | Resultado |
|---|---|
| `git branch --show-current` | `integrar-cambios` |
| `git rev-parse HEAD` | `4634076a547962c3584cf1a09f1ac8c967cacffd` |
| `git status --short` | **179 entradas** = 178 archivos modificados (pre-existentes) + 1 no trackeado (`CHACTIVO_CH01_FIREBASE_LEGACY_ISOLATION_AUDIT.md`, informe A2) |
| `git worktree list` | un solo worktree: `…/gay chat  4634076a [integrar-cambios]` |
| `node -v` / `npm -v` | `v24.21.0` / `11.19.0` |
| Gate de sintaxis/typecheck existente | **No existe script `typecheck` ni archivo ESLint** en el repo. El gate real de sintaxis es el propio build (Rollup/Rollup-parse de 9.470 módulos) + `vitest` |
| `preserve_dirty_tree` | cumplido: **0** archivos trackeados modificados por esta fase (verificación al final, §10 y §11) |

No hay cambios concurrentes de otro proceso: la única escritura detectada en el repo durante A3 fue un efecto colateral del propio build (§4.5), ya revertido.

## 2. Vercel Runtime Truth

**Resultado: `VERCEL_ENV_NOT_VERIFIED`.**

| Vía de inspección intentada | Resultado |
|---|---|
| Toolkit Vercel en los servicios disponibles | **No existe.** Dos búsquedas de herramientas (`read Vercel project environment variables`, `Vercel environment variables and project settings read`) devolvieron exclusivamente herramientas de **Supabase**; ninguna de Vercel |
| Credenciales en entorno local | `Get-ChildItem env: | Where Name -match VERCEL` → **NONE** (0 variables) |
| CLI de Vercel | `node_modules/.bin/vercel` → **NO LOCAL** (no instalado) |
| Config de proyecto | `.vercel/` contiene sólo `project.json` y `README.txt`; **no** contiene variables de entorno. `project.json` = `{"projectId":"prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk","orgId":"team_deX8lDbMqrcHEh7o3LiG7aNk","projectName":"pagina-gay."}` |
| Entornos Production / Preview / Development | **NOT_ACCESSIBLE** (sin sesión autorizada; prohibido crear o cambiar variables) |

### 2.1 Lo que sí se puede afirmar del proveedor de producción (evidencia local)

El artefacto de build presente en el repo — `dist/assets/App-9cce719c.js`, generado el **2026-10-08T21:29:54Z** sobre el mismo commit `4634076a` (`public/version.json` lo registra) — contiene, en su código minificado:

```js
Hc={VITE_ENABLE_SUPABASE:"true", VITE_SUPABASE_URL:"https://uvgg…supabase.co", VITE_SUPABASE_ANON_KEY:"eyJ…"}
Yc = "true" === String(Hc.VITE_ENABLE_SUPABASE).toLowerCase()          // ← true
Jc = "supabase" === String({}.VITE_AUTH_PROVIDER || "firebase").trim().toLowerCase()   // ← false
getAuthProvider: () => ad() ? "supabase" : "firebase"
```

`{}.VITE_AUTH_PROVIDER` significa que **`VITE_AUTH_PROVIDER` no existía al construir** → el selector resolvía a `firebase`.

| Campo exigido | Valor |
|---|---|
| `production_auth_provider` | **`firebase`** (por evidencia del último artefacto de build en el repo) |
| consulta directa a Vercel | **`NOT_ACCESSIBLE`** |
| `VITE_ENABLE_SUPABASE` en ese build | `"true"` (cliente Supabase inicializado, pero selector de identidad en firebase) |

**Limitación declarada:** `dist/` puede no corresponder al deploy vigente si alguien publicó un build distinto sin dejar artefacto. No se puede cerrar esa duda sin acceso a Vercel. Esta es la única razón por la que A3 no puede emitir un veredicto sin reservas (§13).

## 3. Effective Configuration Matrix

Barrido recursivo sobre `src/`, `scripts/`, `tests/`, `supabase/`, `plugins/`, `vite.config.js`, `index.html` (excluye `node_modules`, `dist`).

| # | Flag | Declarada en | Referencias en código | Dónde | Clasificación |
|---|---|---|---|---|---|
| 1 | `VITE_AUTH_PROVIDER` | **en ningún `.env`** (sólo `.env.example`, que Vite no carga) | **1** | `src/config/supabase.js:22` | **RUNTIME_EFFECTIVE** |
| 2 | `VITE_ENABLE_SUPABASE` | `.env`, `.env.qa.local` | **8** | `src/config/supabase.js` (12,18,21,44) + `scripts/verify-supabase-env.mjs` (25,35,36,40) | **RUNTIME_EFFECTIVE** |
| 3 | `VITE_USE_SUPABASE_AUTH` | `.env` (`true`) | **0** | — | **DECLARED_BUT_UNUSED** |
| 4 | `VITE_DATA_BACKEND` | `.env` (`supabase`) | **0** | — | **DECLARED_BUT_UNUSED** |
| 5 | `VITE_USE_SUPABASE_CHAT` | `.env` (`true`) | **0** | — | **DECLARED_BUT_UNUSED** |
| 6 | `VITE_USE_SUPABASE_OPIN` | `.env` (`false`) | **1, sólo en un comentario** | `src/config/supabase.js:114` (texto explicativo, no lectura) | **DECLARED_BUT_UNUSED** |
| 7 | `VITE_CHACTIVO_IDENTITY_SOURCE` | `.env.local` (`firebase`), `.env.qa.local` (`supabase`) | **0** | — | **DECLARED_BUT_UNUSED** |
| 8 | `VITE_CHACTIVO_PUBLIC_CHAT_SOURCE` | `.env.qa.local` (`supabase`) | **0** | — | **DECLARED_BUT_UNUSED** |
| 9 | `VITE_CHACTIVO_PUBLIC_CHAT_WRITE_SOURCE` | `.env.qa.local` (`supabase`) | **0** | — | **DECLARED_BUT_UNUSED** |
| 10 | `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` | `.env` (`true`), `.env.local` (`false`), `.env.qa.local` (`false`) | **0** | — | **DECLARED_BUT_UNUSED** |

Ninguna flag resultó `DEAD` (todas están declaradas en algún archivo) ni `UNKNOWN`.

**Contrato futuro (certificado, NO ejecutado en esta fase):** sólo `VITE_AUTH_PROVIDER` (identidad) y `VITE_ENABLE_SUPABASE` (cliente) deben quedar efectivas. Las 8 restantes deben documentarse como obsoletas o eliminarse en la fase de limpieza; hoy siguen ahí y siguen siendo la causa raíz nº 1 de confusión de agentes descrita en A2 §10.2.

**Hallazgo de configuración crítico:** el único interruptor que decide el runtime (`VITE_AUTH_PROVIDER`) **no está escrito en ningún archivo versionado ni local del repo**. Su valor efectivo sólo existe (o no) en el panel de Vercel. Esto, por sí solo, justifica el estado final de §13.

## 4. Local Supabase Build

### 4.1 Cómo se seleccionó el modo Supabase sin tocar archivos compartidos

```powershell
$env:VITE_AUTH_PROVIDER='supabase'     # override en el proceso, no en .env
$env:VITE_ENABLE_SUPABASE='true'
npx vite build --outDir "$env:TEMP\ch01-a3-dist" --emptyOutDir
```

- **Ningún `.env` fue escrito ni modificado.** Vite prioriza `process.env` para claves con prefijo `VITE_`, así que el override de proceso basta.
- **Salida redirigida fuera del repo** (`%TEMP%\ch01-a3-dist`) → `dist/` de producción **intacto** (verificado: `dist/assets/App-9cce719c.js` conserva mtime `2026-10-08 18:31:42`).
- Se invocó `vite build` directamente en vez de `npm run build` porque `postbuild` (`scripts/generate-static-seo-pages.mjs`) escribe HTML estático dentro de `dist/`. Es la misma compilación de producción; sólo se omite el generador de HTML estático. Desviación consciente y registrada.
- Sin `secrets` en logs: la key anónima se muestra ofuscada (`eyJ…`).

### 4.2 Resultado

| Registro | Valor |
|---|---|
| Exit code | **0 (PASS)** |
| Módulos transformados | **9.470** |
| Duración | `✓ built in 4m 60s` (formato literal de Vite ≈ 5 min) |
| Errores | 0 |
| Warnings | sólo *chunk size* (amarillos): `App-03d7c1e7.js` **1.911,89 kB**, `firebase-vendor-967f0e8d.js` **691,33 kB**, `AdminPage-47403735.js` **613,06 kB** |
| Artefacto | `index.html` + 80+ chunks JS/CSS en `%TEMP%\ch01-a3-dist` |
| Fuente Supabase incluida | `supabase.auth.token`, `x-client-info`, `SUPABASE_NOT_CONFIGURED` (3 chunks), `NOT_AUTHENTICATED` (4), `chat-private`, `room_presence` (3) |

### 4.3 Prueba del gate de runtime (evidencia dura)

En el bundle Supabase, el mismo módulo de configuración quedó compilado así:

```js
Yc = "true" === String(Jc.VITE_ENABLE_SUPABASE).toLowerCase(),      // true
Wc = "supabase" === String("supabase").trim().toLowerCase();        // true  ← VITE_AUTH_PROVIDER inlined
```

Comparación de artefactos:

| Artefacto | Expresión del gate | `isSupabaseAuthEnabled()` |
|---|---|---|
| `dist/App-9cce719c.js` (prod, 08-oct) | `"supabase" === String({}.VITE_AUTH_PROVIDER \|\| "firebase")` | **false** |
| `%TEMP%\ch01-a3-dist\App-03d7c1e7.js` (A3) | `"supabase" === String("supabase").trim().toLowerCase()` | **true** |

→ El mismo código fuente produce **ambos modos** correctamente según la variable: el build Supabase es reproducible y verificable. `App.jsx` monta `SupabaseAuthProvider` cuando ese gate es `true`.

### 4.4 Residuo Firebase dentro del bundle Supabase

| Métrica | Valor |
|---|---|
| Chunk de Firebase | `firebase-vendor-967f0e8d.js` — **691,33 kB** — hash **idéntico** al del build de producción |
| Chunks que importan `firebase-vendor` | **33** |
| Incluye el chunk de entrada | **Sí**: `App-03d7c1e7.js` referencia `firebase-vendor` |
| Rutas que lo arrastran | `App` (entrada), `LobbyPage`, `ChatPage`, `AuthPage`, `ProfilePage`, `ProfileViewPage`, `TicketDetailPage`, `AdminTicketsPage`, `BaulPage`, `PremiumPage`, `ThreadDetailPage`, `AnonymousChatPage`, `FAQPage`, `CommunityPolicyPage`, 4 landings SEO; y los chunks de servicio `chatService`, `ticketService`, `eventosService`, `forumService`, `reportService`, `badgeService`, `opinService`, `PriorityPill`, `UserActionsModal` |

**Lectura correcta:** el gate apaga las *llamadas*, no el *código*. `src/config/firebase.js` se importa estáticamente desde `App.jsx`, así que en modo Supabase el SDK **se descarga e inicializa** (`initializeApp`, `getAuth`, `getStorage`, `getFunctions`) aunque no haga lecturas de datos. Es residuo de peso y de arranque — no tráfico de datos — y es exactamente lo que A2 puso en `FILES_TO_MIGRATE` (retirar `@/config/firebase` del entry).

### 4.5 Efecto colateral detectado y revertido (transparencia)

El plugin propio del repo `vite-plugin-generate-version.js` ejecuta `writeFileSync('./public/version.json')` en `buildStart`. El build de A3, por tanto, **reescribió `public/version.json`** dentro del repo (`1791494994391-4634076a` → `1792178747036-4634076a`).

- El archivo **ya estaba modificado** antes de A3 (dirty vs HEAD), por lo que el conteo de `git status` no cambió y no se detectó de inmediato.
- **Acción:** restaurado su contenido exacto previo a A3 (`1791494994391-4634076a`, buildDate `2026-10-08T21:29:54.664Z`). Verificado: el `git diff` del archivo vuelve al delta pre-existente y el árbol sigue con **179** entradas.
- **Motivo:** dejar el árbol **idéntico a como se encontró** (`preserve_dirty_tree`) y no dejar publicado un timestamp de un build Supabase **no desplegado**.

## 5. Domain Runtime Matrix

Clasificación: `SUPABASE_READY` · `PARTIAL_FIREBASE_RESIDUE` · `FIREBASE_BLOCKED` · `NOT_TESTABLE`.

| Dominio | Clasificación | Evidencia / motivo |
|---|---|---|
| **Auth** | **SUPABASE_READY** | `SupabaseAuthProvider` + `supabaseAuthService` (signUp/signIn/anon/reset/refresh). Gate probado en §4.3. RLS `profiles_insert_self` (`id = auth.uid() and is_guest = false`) + trigger `handle_new_user_profile`. No requiere Firebase |
| **Profiles** | **SUPABASE_READY** | `supabaseProfileService` + `profiles`/`profile_private_settings`/`user_preferences`; política `profiles_select_visible` = `profile_visible = true or id = auth.uid()` cubre perfil propio y visibles |
| **Public chat** | **SUPABASE_READY** | `supabaseChatService` + `messages`/`room_states`/`message_reactions`/`room_presence`; `chatService.sendMessage` delega con `return` (sin dual-write). Contrato `supabase-migration-contract` 17/17 ✓ |
| **Private chat** | **SUPABASE_READY** | `supabasePrivateChatService` (28 KB, ~20 funciones) + `conversations`/`conversation_members`/`private_messages`/`private_requests`/`private_typing`/`private_message_receipts`; 28 guards en `socialService`; UI `PrivateChatWindowV2.jsx` (la v1 se auto-bloquea) |
| **Presence** | **SUPABASE_READY** | `supabasePresenceService` + `room_presence` en publication Realtime; 11 guards en `presenceService.js`, todos con `return` previo |
| **Media / uploads** | **SUPABASE_READY** | `supabaseMediaService` (buckets `avatars` público, `card-media`, `chat-public`, `chat-private` con URL firmada de 1 h y re-firma al leer) + políticas de Storage (004/032/036) |
| **Notifications** | **SUPABASE_READY** | `notifications` + `systemNotificationsService`/`subscribeToNotifications`; `Header.jsx` gateado. Push FCM **desactivado a propósito** en modo Supabase |
| **Tickets** | **PARTIAL_FIREBASE_RESIDUE** | El dominio opera en Supabase, pero la **autorización** sigue en Firestore (§8) |
| **Events** | **SUPABASE_READY** | `events`/`event_attendees` (014) + branch Supabase en `eventosService` |
| **Rewards** | **SUPABASE_READY** | `user_rewards` (016) + branch Supabase; el contrato `RewardInbox` exige `isSupabaseAuthEnabled()` y pasa |
| **Forum** | **SUPABASE_READY** | `forum_threads`/`forum_replies` (022) + branch Supabase |
| **Verification** | **SUPABASE_READY** | migración 015 + branch Supabase en `verificationService`; RLS `user_id = auth.uid() or is_admin_user()` |
| **Moderation** | **PARTIAL_FIREBASE_RESIDUE** | RPCs existen y operan (009/010/013/023/033), **pero** `reportService.js` conserva ramas legacy Firestore (`collection(db, 'reports')` en 3 funciones) que **su propio test de contrato prohíbe** → 1 test en rojo (§10.2) |
| **Analytics** | **SUPABASE_READY** | `analytics_events` (019) + branch Supabase en `analyticsService`/`eventTrackingService`/`limitService` |
| **OPIN** | **FIREBASE_BLOCKED** | Pin explícito `isSupabaseOpinEnabled() = () => false`. Además, **aunque se quitara el pin seguiría sin funcionar** por desajuste de dominio de `status` en RLS (§7, bloqueante B1) |
| **Admin** | **FIREBASE_BLOCKED** | `AdminPage`/`AdminCleanup`/`AdminChatWindow` devuelven pantalla de "no disponible" en modo Supabase (bloqueo honesto, sin adapter). `AdminTicketsPage`/`TicketDetailPage` sí montan y caen en §8 |
| **Activity** | **PARTIAL_FIREBASE_RESIDUE** | `activityService.js` es **100 % Firestore**; en modo Supabase devuelve ceros vía sus `catch` internos, sin romper la UI (§9) |
| **Boot path (transversal)** | **PARTIAL_FIREBASE_RESIDUE** | El entry chunk importa `@/config/firebase` (§4.4): el SDK se descarga e inicializa en modo Supabase. Sólo `RewardInboxListener` está gateado |

**`NOT_TESTABLE`:** ningún dominio quedó en ese estado. Lo que **no** se ejecutó es la verificación en navegador (§6.3), declarada explícitamente en vez de reclasificar dominios.

**Resumen:** 11 `SUPABASE_READY` · 4 `PARTIAL_FIREBASE_RESIDUE` (Tickets, Moderation, Activity, Boot path) · 2 `FIREBASE_BLOCKED` (OPIN, Admin) · 0 `NOT_TESTABLE`.

## 6. Firebase Network Isolation Test

### 6.1 Diseño del test (harness futuro)

**Objetivo:** demostrar que con `VITE_AUTH_PROVIDER=supabase`, Firebase puede caer sin tumbar el Chatactivo nuevo.

**Preparación (reproducible, validada en §4):**

```powershell
$env:VITE_AUTH_PROVIDER='supabase'; $env:VITE_ENABLE_SUPABASE='true'
npx vite build --outDir "$env:TEMP\ch01-a3-dist" --emptyOutDir
npx vite preview --outDir "$env:TEMP\ch01-a3-dist" --port 4173   # sólo local
```

**Bloqueo de dominios (Chrome DevTools Protocol, sólo la sesión del harness):**

```js
await client.send('Network.enable');
await client.send('Network.setBlockedURLs', { urls: [
  '*://firestore.googleapis.com/*',
  '*://identitytoolkit.googleapis.com/*',
  '*://securetoken.googleapis.com/*',
  '*://*.firebaseio.com/*',
  '*://*.firebasestorage.googleapis.com/*',
  '*://*.firebaseapp.com/*',
  '*://*.googleapis.com/*'
]});
```

**Aserciones que deben pasar (“isla limpia”):** registrar usuario, iniciar sesión, cargar perfil, escribir en `/chat/principal`, abrir privado con otro usuario, ver presencia, subir foto de perfil, abrir notificaciones, abrir un ticket y ver un evento.

**Restricciones cumplidas por diseño:** no bloquea tráfico de usuarios reales, no toca DNS, no modifica infraestructura; sólo la sesión local del harness.

**Exclusiones documentadas (no toleradas en silencio):** `/opin` (lectura pública de Firestore), `AdminTicketsPage`/`TicketDetailPage` (rol en Firestore), `ActivityDashboardModal` (métricas Firestore), superficies admin bloqueadas.

### 6.2 Proxy estático ejecutado en A3

| Verificación | Resultado |
|---|---|
| El SDK de Firebase se descarga en modo Supabase | **Sí** — `firebase-vendor` importado por 33 chunks, incluido el entry (§4.4) |
| El gate resuelve a Supabase en el artefacto | **Sí** — `"supabase" === String("supabase")` (§4.3) |
| Servicios Supabase presentes en el bundle | **Sí** — `SUPABASE_NOT_CONFIGURED`, `NOT_AUTHENTICATED`, `supabase.auth.token`, `chat-private`, `room_presence` |
| Puntos que *intentarán* Firebase en modo Supabase | **3**: OPIN (lectura), rol admin en tickets, métricas de actividad — más las superficies admin ya bloqueadas |

### 6.3 Veredicto de este test

**NO EJECUTADO (browser-level).** Sin navegador/Playwright/Puppeteer disponibles y sin autorización para crear archivos de implementación en A3, la prueba de bloqueo de red queda **diseñada y documentada, no corrida**. Se declara para no confundir diseño con certificación.

**Resultado esperado al ejecutarlo hoy:** **PASS** en los 11 dominios `SUPABASE_READY` y **FAIL esperado y ya identificado** en las 3 superficies de §6.2 — coherente con `FIREBASE_IS_NOT_ISOLATED` de A2.

## 7. OPIN Cutover Preconditions

No se migró nada. Lo que sigue es el paquete de precondiciones para A4, derivado de comparar el corpus real con el esquema real.

### 7.1 Corpus vs. esquema (medido sobre los dumps de 262 posts / 455 comentarios)

| Dato del corpus | Impacto en el esquema destino |
|---|---|
| IDs Firestore tipo `0DrZ9tAO8boPoEKlB7ei` — **0/262 y 0/455 son UUID** | El PK destino es `uuid default gen_random_uuid()`: **no se puede reutilizar el ID**; se necesita mapeo `legacy_id` para idempotencia |
| **307 autores históricos distintos** (213 de posts + 167 de comentarios, unión) | `author_id uuid not null references profiles(id)`: esos 307 no tienen cuenta Supabase → **no se puede cumplir el NOT NULL ni la FK** |
| `expiresAt` presente en 251 posts, **237 ya expirados**; `is_stable` en 11 | `getOpinFeed()` filtra `is_stable \|\| !expires_at \|\| expires_at > now` → **sólo 25 de 262 quedarían visibles** |
| `status`: 139 `buscando`, **115 sin status**, 6 `hablando`, 1 `quiero_mas`, 1 `pausado` | Columna `not null default 'buscando'` → normalizar los 115 nulos; `pausado` requiere el CHECK de la migración 038 |
| `text` 10–280 chars (0 vacíos) · `title` ≤160 | `content` check 1–3000 ✓ · `title` ≤160 ✓ |
| `createdAt` completo en 262 y 455 | Se puede preservar `created_at` histórico |
| Agregados: views 39.227 · likes 888 · comments 385 · profileClicks 1 · `reactionCounts` en 262 | Mapean directo a `view_count`/`like_count`/`comment_count`/`profile_click_count`/`reaction_counts` ✓ |
| `likedBy` con 77 entradas de UID · `reactions` con UID en 85 docs | **No migrar** (privacidad): degradar a contadores |
| `type` en 10 docs, `contactMethod` en 10, `contactValue` **vacío en todos** | Defaults del esquema (`crush`, `chactivo`, null) ✓ |
| Comentarios: `comment` 1–108 chars (0 vacíos), **18 con `postId` inexistente** | `content` check 1–1200 ✓ · los 18 huérfanos rompen la **FK** `post_id → opin_posts` |
| Avatares de comentarios: 451 no vacíos (426 URL externa Cloudinary/DiceBear, 25 `data:`) | No hay media que subir; pero el servicio resuelve por **join a `profiles`** → sin snapshot se pierden |
| `isAdminReply` en 4 comentarios | No existe columna equivalente |
| Patrón tipo teléfono: **25 posts** y **3 comentarios** (los 3 conocidos) | Redacción obligatoria antes de importar |

### 7.2 `A4_REQUIRED_SCHEMA` (migración nueva, NO ejecutada)

1. `opin_posts`: `legacy_source text`, `legacy_id text`, `unique (legacy_source, legacy_id)`, `author_username_snapshot text`, `author_avatar_snapshot text`, `is_historical boolean not null default false` y **`author_id` nullable** (o tabla `historical_authors` + FK si se prefiere integridad).
2. `opin_comments`: mismos campos (`legacy_id`, `author_username_snapshot`, `author_avatar_snapshot`, `author_id` nullable, `is_historical`) y, opcionalmente, `is_admin_reply boolean`.
3. **Corrección de RLS (bloqueante):** `opin_posts_select_active` usa `using (status = 'active' and deleted_at is null)`, pero el dominio real de `status` es `buscando/hablando/quiero_mas/pausado`. Con esa política las filas `buscando` son **invisibles para el cliente** y el `INSERT … RETURNING` del propio servicio puede fallar. Debe pasar a algo equivalente a `deleted_at is null and is_active` (o `status <> 'deleted'`).
4. Alinear la comprobación de `opin_metrics` (migración 007, `status = 'active'`) con el dominio corregido.
5. Verificar contra el proyecto real que 036/037/038 están aplicadas (la 003 fue un no-op silencioso; la 037 lo documenta).

### 7.3 `A4_REQUIRED_TRANSFORM`

1. IDs nuevos (UUID) + `legacy_id` = ID de Firestore.
2. `text → content`; `status` faltante → `buscando`; `type` faltante → `crush`; `contactMethod` faltante → `chactivo`; `contactValue` → `''`.
3. **`expires_at` → `NULL`** para el histórico (o `is_stable`); si no, 237 posts desaparecen del feed.
4. Métricas agregadas tal cual; `reaction_counts` desde `reactionCounts`; **descartar** `likedBy` y los mapas de UID en `reactions`.
5. Redactar los 3 comentarios con teléfono y revisar los 25 posts con patrón numérico.
6. Preservar `created_at`/`updated_at`; `is_active = true` en los 262.
7. Decidir los **18 comentarios huérfanos** (omitir o crear post contenedor).
8. Autor histórico: `author_*_snapshot` + `author_id = NULL` (o perfil histórico dedicado).
9. Ejecutar con **`service_role`** (server-side): las políticas de insert exigen `author_id = auth.uid()` y los autores históricos no tienen sesión. Ya existe `SUPABASE_SERVICE_ROLE_KEY` en `.env.local` para tooling server-side.

### 7.4 `A4_REQUIRED_TESTS`

1. Paridad de conteo: 262 posts + 455 comentarios (o exclusiones documentadas).
2. `getOpinFeed(500)` devuelve el histórico completo → atrapa la trampa de `expires_at`.
3. Perfil del autor histórico resuelve por snapshot (hoy devolvería "Usuario" sin avatar).
4. RLS/dominio: usuario autenticado crea un post con `status='buscando'` y lo vuelve a leer → prueba la corrección de la política.
5. Privacidad: 0 patrones telefónicos y 0 listas de UID en las filas importadas.
6. Idempotencia: re-ejecutar el importador → 0 duplicados (`legacy_id` único).
7. Paridad de feed Firestore vs. Supabase con `isSupabaseOpinEnabled()` encendido.

### 7.5 `A4_BLOCKERS` (situación hoy)

| ID | Bloqueante | Tipo |
|---|---|---|
| B1 | Política RLS / `opin_metrics` exige `status='active'` vs. dominio real de la app | **Duro (schema)** |
| B2 | `author_id uuid not null` FK a `profiles` con 307 autores históricos sin cuenta Supabase | **Duro (schema + decisión)** |
| B3 | IDs Firestore no son UUID → falta mapeo `legacy_id` | **Duro (schema)** |
| B4 | `expires_at` histórico expirado ocultaría 237/262 posts del feed | **Duro (transform)** |
| B5 | 18 comentarios huérfanos violan la FK | **Decisión** |
| B6 | Faltan columnas de snapshot **y** `supabaseOpinService` no las lee (cambio de código en A4) | **Duro (schema + código)** |
| B7 | La importación requiere `service_role` (RLS de insert) | Operativo |
| B8 | El proyecto desplegado podría tener `opin_posts` incompleta (documentado en la migración 037) → verificar antes | Precondición |
| B9 | No se puede verificar desde aquí si 036/037/038 están aplicadas (sin acceso a la DB) | Precondición |

**Corrección de A2:** A2 afirmó que los snapshots `username_snapshot`/`avatar_url_snapshot` “ya los prevé `opin_comments`”. Verificado ahora en el repo: **esas columnas no existen** en `supabase/migrations/202608270003_opin_baul_media.sql` (la tabla usa `content`, `status`, `deleted_at` y resuelve el autor por join a `profiles`). Pasan a formar parte de `A4_REQUIRED_SCHEMA` (B6).

## 8. Admin Residue

Lista cerrada de la dependencia Firebase fuera de OPIN, en la superficie administrativa.

| Símbolo inspeccionado | Qué hace hoy | Destino de migración | ¿El esquema Supabase ya lo soporta? |
|---|---|---|---|
| `adminService.checkUserRole(userId)` (`adminService.js:492`) | Llama `getUserInfo` → `doc(db,'users',userId)` → `role`; devuelve `{isAdmin, isSupport, role}` | `profiles.role` (valores `user`/`moderator`/`admin`) leído por RLS propia; para terceros, vía `is_admin_user()`/RPC admin | **Sí**: `profiles.role` existe con CHECK `('user','moderator','admin')` (migración 001) y `public.is_admin_user()` ya existe (004) |
| `adminService.getUserInfo(userId)` (`adminService.js:442`) | Lee `users/{id}` completo y mapea timestamps | `supabaseProfileService.getSupabaseProfile(id)` (+ `mapSupabaseProfileToLegacy`) | **Sí** para perfil propio o perfiles visibles (`profiles_select_visible`) |
| `AdminTicketsPage.jsx:100` | `await checkUserRole(user.id)` para autorizar la página | misma función renombrada a adapter | **Sí** (perfil propio siempre legible por RLS) |
| `TicketDetailPage.jsx:122` | `await checkUserRole(user.id)`; además importa 6 helpers de `adminService` | idem | **Sí** |
| `TicketDetailPage.jsx:613` → `UserInfoCard` (`UserInfoCard.jsx:37`) | `getUserInfo(ticket.userUid)` para mostrar la ficha del usuario denunciado/ticket | `getSupabaseProfile` o RPC admin con `is_admin_user()` | **Parcial**: si el perfil objetivo tiene `profile_visible = false`, la lectura directa no lo verá → se recomienda RPC `security definer` con `is_admin_user()` (patrón ya usado en 009/010/013) |

**Superficie mínima de código:** **2 funciones** (`checkUserRole`, `getUserInfo`) + opcionalmente **1 RPC** para lecturas cruzadas de admin. Los 3 componentes/páginas **no cambian** si se preservan las firmas.

**Hallazgo de seguridad relevante (a favor de Supabase):** el trigger `protect_profile_system_fields` bloquea cambios de `role`, `is_premium` y `verified` salvo `service_role` (`raise exception 'system_profile_fields_are_server_owned'`). Es decir, migrar la autorización a `profiles.role` **no** abre una escalada de privilegios desde el cliente; hoy en Firestore esa protección vive en `firestore.rules`.

**Nada de esto requiere migración de datos ni cambio de esquema.**

## 9. Activity Residue

`activityService.getUserActivityStats(userId)` (Firestore puro) calcula 5 métricas; su único consumidor es `ActivityDashboardModal`, montado desde `Header.jsx` (ruta autenticada).

| Métrica | Cómo la calcula hoy | Destino Supabase (ya existente) | Complejidad |
|---|---|---|---|
| `messagesSent` (hoy) | Recorre **todas** las colecciones `rooms` y cada subcolección `messages` filtrando por `userId` | `messages` (`room_id`, `author_id`, `created_at`, `deleted_at`) → un `count` con `.gte('created_at', inicioDía)` | Baja (y **mucho** más barato que el fan-out actual) |
| `uniqueInteractions` | Iteración de mensajes por sala y `Set` de autores | `messages` por `room_id` + `author_id` | Baja |
| `favoriteCount` | `getFavoriteAudienceCount` → callable de Firebase Functions | `saved_profiles` (`owner_id`, `profile_id`) → `count` sobre `profile_id = userId`. **Hoy en modo Supabase `getFavoriteAudienceCount` devuelve `0`** (`secureUserDataService.js:24`), por lo que la métrica miente sin romperse | Media (requiere nueva consulta) |
| `privateChatsCount` | Recorre `private_chats` y cuenta donde `participants.includes(userId)` | `conversations` + `conversation_members` (`left_at is null`) | Baja |
| `topConversationPartner` | Recorre `private_chats` y sus `messages` | `private_messages` agrupado por contraparte; nombre/avatar vía `getPublicProfileById` (ya dual) | Media |

**Superficie mínima:** **1 archivo** (`activityService.js`) con una rama Supabase por métrica (mismo patrón que el resto del repo). `ActivityDashboardModal` **no cambia** (misma forma de objeto).

**Comportamiento actual en modo Supabase (y por qué no es un crash):** cada subfunción tiene su propio `try/catch` con `return 0`/`null`, así que el modal abre con **ceros** en lugar de fallar. Es una degradación silenciosa: clasificación `PARTIAL_FIREBASE_RESIDUE` con riesgo de **dato falso mostrado al usuario** (más peligroso que un error visible, porque nadie lo nota).

**Sin cambios de esquema requeridos.**

## 10. Regression Baseline

Baseline que A4/A5/A6 deben proteger. Todo medido hoy, en el mismo árbol y commit.

### 10.1 Estado de pruebas (comando `npm test`, 6 archivos, 61 tests)

| Modo | Comando | Exit | Resultado |
|---|---|---|---|
| Firebase (ambiente por defecto) | `npm test` | **1** | `Test Files 1 failed \| 5 passed (6)` · **`Tests 1 failed \| 60 passed (61)`** |
| Supabase (`$env:VITE_AUTH_PROVIDER='supabase'`) | `npm test` | **1** | `Test Files 1 failed \| 5 passed (6)` · **`Tests 1 failed \| 60 passed (61)`** |

Detalle por archivo (idéntico en ambos modos):

| Archivo | Tests | Estado |
|---|---|---|
| `tests/cards-service-contract.test.js` | 7 | ✓ |
| `tests/supabase-migration-contract.test.js` | 17 | ✓ |
| `tests/safety-and-local-services.test.js` | 4 | ✓ |
| `tests/avatar-and-media-contract.test.js` | 12 | ✓ |
| `tests/firestore.rules.static.test.js` | 5 | ✓ |
| `tests/public-surface-contract.test.js` | 16 | ❯ **1 falla** |

### 10.2 La falla, caracterizada con precisión

```
FAIL tests/public-surface-contract.test.js:150
  > integridad de superficies públicas
  > no habilita denuncias nuevas sobre Firestore ni promete envío cuando falta Supabase
AssertionError: expected 'export const createReport = async (re…' not to contain "collection(db, 'reports')"
```

- La aserción exige que el archivo `reportService.js` **no contenga** `collection(db, 'reports')`; el archivo lo contiene en **3 funciones** (`getAllReports:68`, `getUserReports:103`, `getReportStats:200`), además de `createReport` que ya es Supabase-only (`SUPABASE_REQUIRED_FOR_REPORTS`).
- **Es pre-existente y ajeno a A3.** Verificado con git:
  - `git status --short src/services/reportService.js tests/public-surface-contract.test.js` → **sin salida** (ambos archivos están limpios, no forman parte de los 178 modificados).
  - `git show HEAD:src/services/reportService.js` **ya contiene** `collection(db, 'reports')`.
  - Por tanto: **el test ya estaba en rojo en `HEAD` `4634076a`**, antes de cualquier cambio de esta sesión.
- **Es independiente del modo**: da idéntico en Firebase y en Supabase (es una prueba estática de contrato, no de runtime).

**Interpretación:** es un desajuste entre el *contrato de aislamiento* que el propio repo declara y el *código* de la superficie de denuncias. No rompe el runtime Supabase (las ramas Firestore quedan inalcanzables con el gate encendido), pero **impide declarar "suite verde"** y es exactamente del tipo que A4/A5 deben arreglar (borrar la rama legacy o relajar el contrato, decisión del propietario).

### 10.3 Estado de build

| Artefacto | Estado |
|---|---|
| Build Supabase local (§4) | **PASS** — exit 0, 9.470 módulos, ~5 min, sólo warnings de tamaño de chunk |
| `dist/` de producción (08-oct) | **intacto** — no recompilado ni sobrescrito |
| Deploy | **no ejecutado** |

### 10.4 Huellas SHA-256 (primeros 16 hex; calculadas con `Get-FileHash -Algorithm SHA256`)

Config y contexto:

| Archivo | SHA-256 (prefijo) |
|---|---|
| `src/config/supabase.js` | `4AE18DEB59CD48CD` |
| `src/config/firebase.js` | `F5A52F425DF940FD` |
| `src/contexts/AuthContext.jsx` | `4396A73D2434610A` |
| `src/contexts/SupabaseAuthProvider.jsx` | `87A15C82E2DB960A` |

Adapters Supabase:

| Archivo | SHA-256 (prefijo) |
|---|---|
| `supabaseAuthService.js` | `A48440C99D10DD4E` |
| `supabaseBaulService.js` | `185F8238FFE62711` |
| `supabaseChatService.js` | `8D14E8737F9DE692` |
| `supabaseMediaService.js` | `D6A1939B10E9A094` |
| `supabaseOpinService.js` | `4C5D9CFA7852243C` |
| `supabasePresenceService.js` | `73FD3D0B2BD0FCF6` |
| `supabasePrivateChatService.js` | `0993ED05047D3457` |
| `supabaseProfileService.js` | `EC4BE253FD7FE988` |

Servicios OPIN y superficies bajo auditoría:

| Archivo | SHA-256 (prefijo) |
|---|---|
| `src/services/opinService.js` | `AA8BDF362CD472E2` |
| `src/services/supabaseOpinService.js` | `4C5D9CFA7852243C` |
| `src/services/adminService.js` | `D58CF3CBA5B55386` |
| `src/services/activityService.js` | `2905E38BAB3FE332` |
| `src/services/reportService.js` | `449068A6D0DDBCE1` |
| `src/services/socialService.js` | `C8690E4B0E13D8F8` |
| `src/services/chatService.js` | `81AA0DBCA256B118` |
| `src/services/userService.js` | `C3FAECB8C3EE59E2` |
| `tests/public-surface-contract.test.js` | `9AAB66EA27EAF559` |
| `supabase/migrations/202608270037_opin_posts_align_columns.sql` | `9A56E73BE5A366F2` |

### 10.5 Conteos estructurales (idénticos a A2 → sin deriva)

| Métrica | A2 | A3 (hoy) |
|---|---|---|
| Archivos `.js`/`.jsx` en `src/` | 345 | **345** |
| Importadores directos de `@/config/firebase` | 53 | **53** |
| Módulos duales (Firebase + Supabase) | 42 | **42** |
| Ramas `if (isSupabaseAuthEnabled())` | 200 | **200** |
| Ocurrencias `isSupabaseAuthEnabled()` | 235 | **235** |

**Lectura:** A3 no introdujo deriva estructural alguna. Si A4/A5 cambian estos números, es por decisión explícita, y esta tabla es el punto de comparación.

## 11. Files Changed

### 11.1 Dentro del repositorio

| Archivo | Acción | ¿Fuente productiva? |
|---|---|---|
| `CHACTIVO_CH01_A3_SUPABASE_RUNTIME_READINESS_REPORT.md` | **Creado** (este informe) | No (documento) |
| `public/version.json` | **Escrito por el build y luego restaurado** a su valor exacto previo a A3 (§4.5) | Sí, pero sin delta neto: el `git diff` vuelve al estado pre-A3 |
| …cualquier otro archivo del repo | **0 cambios** | — |

**Verificación de mutación:** `git status --short` = **179 entradas** al inicio de A3 (178 modificados pre-existentes + 1 informe A2 sin trackear) y **180 entradas** al final (178 modificados pre-existentes + informe A2 + este informe A3, ambos sin trackear). Es decir: **+1 archivo** (este informe) y **0 archivos trackeados alterados** respecto al inicio de la fase.

**No ejecutado:** `git add`, `git commit`, `git push`, `git worktree add`, `firebase deploy`, `supabase migration`, cualquier escritura a Firestore/Supabase, cualquier cambio en Vercel, `npm run build` (que además habría escrito en `dist/` y disparado el generador SEO).

### 11.2 Fuera del repositorio (artefactos temporales de QA)

Todos en `%USERPROFILE%\AppData\Local\Temp\`; ninguno forma parte del proyecto ni se commitea:

| Ruta | Contenido |
|---|---|
| `%TEMP%\ch01-a3-dist\` | Build Supabase completo (index.html + ~80 chunks; `firebase-vendor-967f0e8d.js`, `App-03d7c1e7.js`, etc.) |
| `%TEMP%\ch01-a3-build.out.log`, `ch01-a3-build.err.log` | Salida del build (exit 0; stderr vacío) |
| `%TEMP%\ch01-a3-build.pid` | PID del build detached |
| `%TEMP%\ch01-a3-test-firebase.log` | Resultado de `npm test` en modo Firebase |
| `%TEMP%\ch01-a3-test-supabase.log` | Resultado de `npm test` en modo Supabase |
| `%TEMP%\ch01-a3-dump-analysis.cjs` | Script de análisis de los dumps OPIN (sólo lectura) |

Pueden borrarse en cualquier momento sin afectar al repo.

## 12. Remaining Risks

| # | Riesgo | Severidad | Mitigación sugerida |
|---|---|---|---|
| R1 | **`VITE_AUTH_PROVIDER` no verificable en Vercel.** Es el único interruptor del runtime y sólo existe (o no) en el panel | **Alta** | Leer el valor en el panel (sin cambios) y documentarlo también en un `.env` versionado para que deje de ser variable fantasma |
| R2 | **178 archivos modificados sin commitear** son la base de toda la evidencia local; la baseline §10 es reproducible pero no está congelada en git | **Alta** | Commit/tag de "baseline A3" antes de A4 |
| R3 | **1 test en rojo pre-existente** (`public-surface-contract`, reportes) | **Media** | Decidir: borrar la rama Firebase de `reportService.js` o ajustar el contrato; hoy impide declarar suite verde |
| R4 | **`expires_at` histórico** ocultaría 237/262 posts si se importan sin transformar (§7.3) | **Alta (A4)** | Aplicar la transformación antes de cualquier import |
| R5 | **307 autores históricos sin cuenta Supabase** (§7.5 B2) | **Alta (A4)** | Decisión de esquema (`author_id` nullable + snapshots, o tabla de autores históricos) |
| R6 | **RLS de OPIN exige `status='active'`** y el dominio real es otro (§7.5 B1): OPIN no funcionaría ni quitando el pin | **Alta (A4)** | Corregir política + `opin_metrics` antes de encender `isSupabaseOpinEnabled()` |
| R7 | **No se sabe si 036/037/038 están aplicadas** en el proyecto real; la 003 fue no-op silencioso | **Media** | Ejecutar `supabase/VERIFICACION_FINAL_ESQUEMA.sql` (lectura) antes de A4 |
| R8 | **Degradación silenciosa de métricas de actividad** (ceros en vez de error) | **Media** | Al migrar `activityService`, preferir error visible a dato falso |
| R9 | **El SDK Firebase sigue en el entry chunk** en modo Supabase (peso + init) | **Baja/Media** | Retirar `@/config/firebase` de `App.jsx` en la fase de `FILES_TO_MIGRATE` |
| R10 | **FCM/push desactivado** en modo Supabase por diseño | **Baja (producto)** | Diseño server-side si se quiere push real |
| R11 | **`dist/` podría no corresponder al deploy vigente** | **Media** | Confirmar con Vercel fecha/hash del deploy actual |
| R12 | El test de aislamiento de red **no se ejecutó** (§6.3) | **Media** | Implementarlo como harness local en A4/A5 y correrlo antes del cutover |

## 13. Final Verdict

### 13.1 Cumplimiento del acceptance gate

| Gate | Exigido | Resultado |
|---|---|---|
| `configuration_truth` | required | **Parcial**: matriz completa de las 10 banderas con evidencia de código; el valor de `VITE_AUTH_PROVIDER` en Vercel queda `NOT_ACCESSIBLE` |
| `local_supabase_build` | **PASS** | **PASS** (exit 0, 9.470 módulos, gate `"supabase"` incrustado y verificado) |
| `domain_matrix` | required | **Entregado**: 17 dominios + boot path → 11 `SUPABASE_READY`, 4 `PARTIAL_FIREBASE_RESIDUE`, 2 `FIREBASE_BLOCKED`, 0 `NOT_TESTABLE` |
| `opin_cutover_requirements` | required | **Entregado**: `A4_REQUIRED_SCHEMA` (5 ítems), `A4_REQUIRED_TRANSFORM` (9), `A4_REQUIRED_TESTS` (7), `A4_BLOCKERS` (B1–B9) |
| `production_mutation` | 0 | **0** — sin deploy, sin variables, sin bases; `dist/` intacto; el único efecto colateral (versión) fue revertido |
| `database_mutation` | 0 | **0** — ninguna lectura ni escritura a Firestore o Supabase |

### 13.2 Lo que la fase demuestra

1. **Supabase es un runtime ejecutable real**, no un prototipo: el mismo código fuente compila en modo Supabase (PASS), el gate se resuelve correctamente (`"supabase" === String("supabase")`) y los 8 adapters + 43 tablas están presentes en el bundle.
2. **No hay dual-write, ni transacciones cruzadas, ni fusión de identidad**, reconfirmado en este árbol y **sin deriva estructural** (§10.5).
3. **La excepción de OPIN es más profunda de lo que se creía**: no es sólo un pin. El esquema real (RLS por `status='active'`, `author_id` NOT NULL, PK UUID) **impediría la migración tal como está**. A4 tiene ahora una lista de bloqueantes concreta y verificable.
4. **Los residuos fuera de OPIN son exactamente 3** (rol admin en tickets, métricas de actividad, ramas muertas de reportes), los tres con destino Supabase ya existente y **sin cambios de esquema**.
5. **La baseline está medida y es reproducible** (61 tests, hashes, conteos, árbol sin mutar).

### 13.3 Lo que la fase NO demuestra

- Que el runtime Supabase **arranque en un navegador con datos reales** (no se ejecutó; requeriría harness de red, fuera del alcance seguro de A3).
- Que **producción** esté en modo Supabase o Firebase: Vercel inaccesible desde este entorno; la evidencia del último artefacto apunta a `firebase`.
- Que la suite esté verde: hay **1 fallo pre-existente** en `public-surface-contract`.
- Que OPIN pueda migrarse hoy: **no puede** (§7.5).

### 13.4 Estado emitido (uno solo)

```
CH01_A3_READY_WITH_VERCEL_ENV_UNVERIFIED
```

**Lectura del estado:** el runtime Supabase está **certificado localmente** — build reproducible PASS, gate de proveedor probado, 11 de 17 dominios listos sin Firebase, y los 6 restantes acotados a 3 residuos concretos + OPIN con plan de A4 detallado.

No se emite el estado de **fallo parcial** (fallos nuevos al ejecutar en modo Supabase) porque **no apareció ninguno**: los tres residuos ya estaban probados en A2 (listados en `previous_phase.proven.coupled_product_points`) y el único test en rojo es **pre-existente en `HEAD`, idéntico en ambos modos y ajeno a esta fase** (registrado en §10.2 y R3 como deuda a resolver).

No se emite el estado de **listo para cutover sin reservas** porque (a) **el proveedor efectivo de producción no pudo verificarse** — es el único interruptor del sistema y sólo vive en el panel de Vercel — y (b) la suite no está verde.

No se emiten los estados de **bloqueo** ni de **conflicto**: la evidencia es suficiente para decidir, el árbol no tuvo cambios concurrentes y la baseline quedó fijada.

---

## STOP

Fase CH-01 A3 finalizada en modo **READ_ONLY_PLUS_LOCAL_QA**. No se cambió producción, no se migró OPIN, no se cambiaron variables de Vercel, no se eliminó ni modificó Firebase, no se modificó Supabase, no hubo deploy, commit ni push.

Estado emitido (único):

```
CH01_A3_READY_WITH_VERCEL_ENV_UNVERIFIED
```
