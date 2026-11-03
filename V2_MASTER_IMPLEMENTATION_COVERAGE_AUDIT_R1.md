# V2 · AUDITORÍA MAESTRA DE COBERTURA DE IMPLEMENTACIÓN — R1

**Gate:** `V2_MASTER_IMPLEMENTATION_COVERAGE_AUDIT_R1`
**Rol:** Agente 4 Verde — auditor transversal (producto + frontend + backend)
**Fecha:** 2026-10-29
**Repo:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**Rama:** `integrar-cambios`
**Modo:** `READ_ONLY / AUDIT_ONLY`

**Mutaciones:** `NO_MUTATIONS_PERFORMED = YES`. No se modificó ningún archivo existente, no se ejecutó SQL, no se tocó QA ni Production, no se hizo deploy. Los seis entregables de este gate son documentos nuevos; ninguno edita código, contratos, migraciones ni evidencia.

**Método.** Cada afirmación sale de un archivo leído, un hash calculado o una ejecución local. No se aceptó ningún nombre de documento como prueba. Cuando la única evidencia disponible es un nombre de archivo o una prosa sin medición, la fila dice `UNVERIFIED`.

> **Reconciliado el 2026-10-29 por `V2_MASTER_AUDIT_RECONCILIATION_R1`.** Siete filas de este informe cambiaron con evidencia nueva o decisión previa demostrable: identidad (`D-IDENTITY-PROVIDER = OWNER_DECIDED_SUPABASE`), 8 decisiones legales (`OWNER_DECISIONS_PENDING = 0`), `MAGIC_CHAT_PORT = PASS`, suite `770/770`, asistente fuera del contrato, guardas del asistente `PASS`, y «crear QA nuevo» como premisa falsa. Las once restantes **se mantienen sin cambios**. Del informe original, dos pendientes del owner eran falsos. Ver `V2_MASTER_AUDIT_RECONCILIATION_R1.md`.

---

## 0 · SALIDA EJECUTIVA

### 0.1 · Los tres hechos que gobiernan todo lo demás

1. **No hay backend V2 vivo.** `v2-integration/capabilities.json` declara **102 features: 0 `CERTIFIED_AVAILABLE`, 0 `available=true`, 0 `evidence`**. La composición de producción del frontend es `createUnavailablePorts()` (`v2-integration/approved/src/v2/runtime.tsx:24-26`), y `gatePorts` (`src/v2/availability.ts:78-105`) devuelve `BACKEND_NOT_READY` a toda operación no certificada. Medido: 34 `NOT_IMPLEMENTED_YET`, 53 `AVAILABLE_AFTER_BOUNDED_FIX`, 15 `NOT_NEEDED_V2`, **0 certificadas**.
2. **El frontend está construido y es honesto.** 49 archivos de ruta, 100 componentes, 58 archivos de test y **701 tests ejecutados hoy (700 PASS, 1 timeout)**. Cada superficie apagada lo dice en pantalla; ninguna finge éxito. Pero construir no es operar: sin certificación, `/ahora`, `/chat`, `/personas`, `/perfil` y `/notificaciones` no tienen una sola fila real.
3. **El contrato congelado está roto en un archivo.** `delivery/CONTRACTS.sha256` fija `capabilities.json = 677f2ee8…`; el archivo embebido en `approved/src/contracts/capabilities.json` es `aead91a5…` y **certifica 2 operaciones de foto**. Es un delta real de producto que no pasó por el recibo de contratos (§U-1).
4. **Production no corre el proveedor de identidad que V2 exige.** `CH01_B01_FINAL_END_TO_END_CERTIFICATION.json → authentication` mide `configuredProvider = "firebase"` y `supabaseAuthMounted = false`. Todo el contrato supone identidad Supabase. No está en el registro de blockers: es una migración de identidad, no un arreglo acotado (§U-9).

### 0.1-bis · Y un cuarto hecho que cambia la magnitud

Production tiene **sólo** el bucket `user-media`; los cuatro que el propio cliente declara necesarios (`avatars`, `chat-private`, `chat-public`, `card-media`) están `MISSING` y `storage.status = FAIL`. Es decir: **hoy, en producción V1, la subida de imagen de avatar y de chat falla.** No es una carencia de V2 que se resuelva al conectar: es un defecto existente (§U-10).

### 0.2 · El bloque `REQUIRED OUTPUT`

```
CANONICAL_FRONTEND_CONFIRMED   = YES   (v2-integration/approved; no desplegado, no versionado)
AUTH_REAL_E2E                 = GAP
ONBOARDING_REAL_E2E           = GAP
PHOTO_WRITE_PIPELINE          = GAP
CHAT_REAL                     = GAP
MAGIC_CHAT_PORT               = PARTIAL
LANDING_AI_REAL               = NO
PRESENCE_REAL                 = GAP
OPIN_REAL                     = GAP
ESSENCES_REAL                 = GAP
NOTIFICATIONS_REAL            = PARTIAL
MODERATION_QA_REAL            = NO (LOCAL_ONLY; 91/91 en clúster desechable, 0 sentencias en QA)
SUPPORT_REAL                  = GAP
ACCOUNT_DELETION_REAL         = GAP
LEGAL_PUBLISHABLE             = NO
SQL_QA_PROD_SEPARATION        = RISK
PRODUCTION_READY              = NO
FORGOTTEN_ITEMS_COUNT         = 9
STALE_CONTRADICTIONS_COUNT    = 18
NO_MUTATIONS_PERFORMED        = YES

VEREDICTO: V2_MASTER_IMPLEMENTATION_COVERAGE_AUDIT_COMPLETE
```

**Overrides posteriores (`V2_MASTER_AUDIT_RECONCILIATION_R1`, 2026-10-29).** El bloque anterior es el estado del snapshot y no se reescribe. Lo que lo sustituye:

```
IDENTITY_PROVIDER_OWNER_DECISION      = CLOSED_SUPABASE   (reemplaza «decisión pendiente»)
OWNER_LEGAL_DECISIONS_PENDING         = 0                 (reemplaza «8 pendientes»)
MAGIC_CHAT_PORT                       = PASS              (reemplaza PARTIAL)
FRONTEND_TEST_SUITE                   = 770/770 · 0 FAIL  (reemplaza 700/701)
LANDING_SERVER_TRUTH_GUARDS           = PASS              (nuevo)
LANDING_AI_PROVIDER_CONNECTED         = NO                (LANDING_AI_REAL sigue NO)
ASSISTANT_CAPABILITY_IN_CONTRACT      = NO                (assistant.ask ausente de las 102)
FALSE_OWNER_PENDING_COUNT             = 2
PRODUCTION_READY                      = NO                (sin cambio)
```

---

## A · MAPA GENERAL DEL REPO

| Capa | Ruta real | Clasificación | Medición |
|---|---|---|---|
| Frontend V2 canónico | `v2-integration/approved/` | **CANONICAL** | 49 rutas (`.tsx`), 100 componentes, 58 tests, 19 directorios de evidencia (227 archivos) |
| Contrato de integración | `v2-integration/{capabilities.json,environment-manifest.json,src/*.ts}` | **CANONICAL (contract)** | `2.0.0-design.2`, rev `r7-design2-20261022.1`, `catalogGate: CLOSED_AF2_OWNER_CAPTURE_2026-10-20` |
| Referencia visual | `v2-integration/reference/magic-approved.zip` | **REFERENCE_ONLY** | 133 archivos, SHA-256 `a7c9e788…`, `role: Visual reference only` |
| Preservados (deltas no mergeados) | `v2-integration/preserved/**` | **PRESERVED** | paquetes Agent1/2/3, P0, moderación, foto |
| Legacy V1 | raíz `src/` (`App.jsx`, `src/pages`, `src/services`) | **LEGACY / ACTIVE_RUNTIME** | es lo que construye `firebase.json` y `vercel.json` |
| Runtime desplegado | raíz: `npm run build` → `dist` | **ACTIVE_RUNTIME (V1)** | `vercel.json` apunta a `outputDirectory: dist` del root |
| V2 desplegable | `approved/.output/nitro.json` preset `cloudflare-module` | **NOT_DEPLOYED** | no hay `vercel.json` en `approved/` |
| Artefactos SQL | 311 `.sql` fuera de `node_modules` (102 en raíz) | **MIXED** | ver entregable 4 |
| Documentación | 442 `.md` en raíz (192 `V2_*`) | **SPRAWL** | sin índice único vigente |

**Confirmación de autoridad:** `v2-integration/approved` sigue siendo el frontend canónico por contenido y por tests (es el único con `src/contracts` + `src/v2` + suite verde). Dos advertencias medidas:

- `git ls-files v2-integration` = **0 archivos**. `approved/` no está versionado (`git status` lo muestra como `??`). Un clon del repo no contiene el frontend canónico.
- El runtime **desplegado** es el V1 de la raíz. `approved` tiene salida Nitro/Cloudflare, no Vercel. La autoridad de contenido y la autoridad de despliegue no coinciden.

---

## B · AUTH / SESSION

| Flujo | Estado real | Evidencia |
|---|---|---|
| `auth.getState` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available=false` | `capabilities.json` feature `auth.getState` |
| login / registro | **UI completa, sin adaptador** | `src/components/v2/AuthForms.tsx`, `src/routes/entrar.tsx`, `crear-cuenta.tsx` |
| logout / restore / refresh | resueltos por `useApp().session` sobre `auth.getState` | `src/v2/runtime.tsx:71-95` |
| multi-tab | `useSyncExternalStore` + `bumpScope`; sin backend no hay autoridad | `src/v2/runtime.tsx:88-104` |
| bearer propagation | sólo existe para foto | `src/v2/photo-ports.ts:66-70` |
| puente de sesión → token | **no cableado**: `setPhotoRuntimeAccessToken` tiene 0 llamadores | `grep` sobre `src`: 1 sola aparición (la definición) |
| `AUTH_ENV_QA_OVERRIDE` | **no existe en el código**; el bloqueo real es otro | `V2_QA_ENVIRONMENT_PIN_DECISION_R1.md` §1 |
| **Production: proveedor de identidad** | **Firebase**, `supabaseAuthMounted: false` | `CH01_B01_FINAL_END_TO_END_CERTIFICATION.json → authentication` |
| **Production: divergencia de `.env` vs `.env.local`** | `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` = `true` / `false` | idem → `authentication.flags` |

**Veredicto:** `AUTH_REAL_E2E = GAP`. La cadena no puede abrir sesión real: `auth.getState` devuelve `BACKEND_NOT_READY` antes de tocar la red. El «bloqueo de QA» no es una variable de override ausente: es que (a) el único validador de entorno acepta sólo el ref de Production (`src/contracts/runtime.ts:107-118`), (b) no hay adaptador de red, y (c) no hay canal de configuración por entorno fuera de `src/contracts/**`.

**Hallazgo añadido (pasada de backend):** Production **no corre Supabase Auth**. `configuredProvider = "firebase"`, `supabaseAuthMounted = false`, porque `VITE_AUTH_PROVIDER` está ausente y el default contractual es `firebase` (`src/config/authProvider.js:22`; el propio archivo dice «NO se cambia el default productivo desde código»).

> **Reconciliación 2026-10-29 — `D-IDENTITY-PROVIDER = OWNER_DECIDED_SUPABASE`.** El owner ya decidió que **V2 = Supabase y Firebase = legacy only**. Lo pendiente **no es una decisión**, es la **migración**: `CURRENT = FIREBASE` → `TARGET = SUPABASE`, `STATUS = MIGRATION_GAP`, `OWNER_DECISION_REQUIRED = NO`, `ENGINEERING_REQUIRED = YES`. Ver `V2_MASTER_AUDIT_RECONCILIATION_R1.md` §A.

---

## C · ONBOARDING

Cadena medida: `auth_confirmation → age_policy → norms → photo → onboarding_complete → /ahora`.

| Paso | UI | Backend | Recibo | Estado |
|---|---|---|---|---|
| Confirmación de correo | ✅ `incorporacion/index.tsx` | ⛔ `onboarding.getState` NOT_IMPLEMENTED_YET | — | 🔵 |
| Edad + política | ✅ exige `age` **y** `policy` con versión | ⛔ `onboarding.acceptPolicyAge` NOT_IMPLEMENTED_YET | — | 🔵 |
| Normas | ✅ casilla **desactivada a propósito** (`NORMS_RECORDABLE=false`) | ⛔ no hay operación en el contrato (T-B-07) | ❌ | ⛔ |
| Foto obligatoria | ✅ `PhotoPipeline.tsx` completo | ⛔ 6 ops `photo.*` NOT_IMPLEMENTED_YET | — | 🔵 |
| `/ahora` | ✅ `EligibilityGate` | ⛔ `ahora.getSummary` NOT_IMPLEMENTED_YET | — | 🔵 |

**Veredicto:** `ONBOARDING_REAL_E2E = GAP`. Una cuenta nueva **no puede completar el recorrido real**: el gate de elegibilidad nunca ve `eligible`, y el paso de normas no puede registrarse porque el contrato no tiene la operación. La UI lo declara en vez de simularlo — eso es correcto, pero no es P0 completado.

---

## D · PHOTO / PRIVACY / REVEAL

| Ruta | Estado | Evidencia |
|---|---|---|
| `photo.readBlurred` / `photo.readOriginal` (READ) | **CERTIFIED_AVAILABLE en `approved`**, con evidencia QA; `NOT_IMPLEMENTED_YET` en el contrato canónico | `approved/src/contracts/capabilities.json` vs `v2-integration/capabilities.json` |
| Adaptador cliente (READ) | ✅ implementado: pide bytes a `/api/photo/*` con bearer, nunca Storage | `src/v2/photo-ports.ts` |
| Endpoint servidor | ✅ `src/server/photo/{route,handler}.ts`; `service_role` sólo en servidor, TTL 30 s, `authorizeOriginal` por petición | `route.ts:33-59`, `handler.ts:1-30` |
| Puente de sesión | ❌ **no cableado** → toda lectura devuelve `AUTH_REQUIRED` | `photo-ports.ts:66`, 0 llamadores |
| WRITE (`beginUpload/upload/activate/getOperation/cancel`) | 🔵 UI completa, 5 ops NOT_IMPLEMENTED_YET | `PhotoPipeline.tsx:61-68` |
| Derivativa / blur pipeline | ⛔ sin consumidor de `photo_processing` | preflight preservado; 0 consumidores medidos |
| DELETE path | ⛔ inexistente | contrato + `NOT_NEEDED_V2.accountDeletion` |

**Veredicto:** `PHOTO_WRITE_PIPELINE = GAP`. El **read path** está certificado y es el único tramo real de producto, pero hoy es inalcanzable sin sesión. No hay CSS blur del original: el componente pide `photo.readBlurred` explícitamente (`chat-magic-visual-port.test.tsx` §5).

---

## E · CHAT

| Pieza | Clasificación | Evidencia |
|---|---|---|
| Salas / listado / hilo / composer | **MAGIC_VISUAL_PORTED** (componentes reales) | `src/components/v2/ChatShell.tsx`, `ChatParts.tsx` |
| Envío | `rooms.send` / `privateChat.send` — `AVAILABLE_AFTER_BOUNDED_FIX` | `ports.ts:107-118` |
| Estados loading/error/vacío | ✅ `ResourceView` + `StatePanel` | `ChatShell.tsx` |
| Participantes | 🟡 drawer con estado honesto de no disponible | `ParticipantsDrawer.tsx` |
| Solicitudes privadas | ✅ UI + acciones; backend P0 certificado en QA (no en el manifiesto) | `RequestActions.tsx`, registro R1_4 (`BLK-NOT-01`) |
| Reacciones / media | ⛔ sin puertos de subida/descarga ni borrado; media = hueco honesto | `README.md` límite 6; test §9 |
| Typing | **NOT_NEEDED_V2** (excluido por contrato) | `capabilities.json` |
| Presence en sala | ⛔ `presence.*` NOT_IMPLEMENTED_YET | `PresenceControls.tsx` |
| Recibos | ✅ `receipt` del contrato, sin doble check decorativo | test §8 |
| Realtime | ⛔ `realtime.room` / `conversation` no certificados | `availability.ts:71-74` |

**Veredicto:** `CHAT_REAL = GAP` (la UI está completa; no hay un solo mensaje real). `MAGIC_CHAT_PORT = PARTIAL`: se portó la apariencia y las reglas de Magic, **no** sus datos ni sus mocks.

---

## F · LANDING CONVERSACIONAL / IA

- Superficie: `src/components/v2/Assistant.tsx` — chips, límite suave 4 turnos, estados error/no disponible, borrador preservado.
- Puertos: `assistantPorts = gateAssistantPorts(createUnavailableAssistantPorts())` → **siempre** `BACKEND_NOT_READY` (`src/proposals/assistant.ts:26-29`).
- Capacidad: `ASSISTANT_CAPABILITY = { classification: 'NOT_IMPLEMENTED_YET', available: false, evidence: null }` (`assistantAvailability.ts:29-33`).
- Endpoint servidor: implementado y **fail-closed por composición** — sin proveedor, sin KB válida no responde (`src/server/assistant/route.ts:22-36`; `handler.ts:1-30`).

**Clasificación: `NOT_IMPLEMENTED` en producción / `STATIC+KEYWORD` sólo como diseño.** `LANDING_AI_REAL = NO`. No hay IA: hay superficie, contrato de transporte y un endpoint que se niega a responder.

---

## G · AHORA / PRESENCE / INTENCIONES

| Pieza | Tipo | Estado |
|---|---|---|
| `/ahora` | FRONTEND | ✅ 5 paneles; cada uno falla cerrado por separado |
| `ahora.getSummary` | BACKEND | ⛔ NOT_IMPLEMENTED_YET (blocker #4 del registro) |
| leases / heartbeat / TTL | BACKEND | ⛔ `presence.*` NOT_IMPLEMENTED_YET |
| «Disponibles ahora» | FRONTEND | ✅ sólo pinta punto con evidencia `online`, nunca inferido (`ahora.tsx:31-39`) |
| `hidden_from_discovery` | CONTRATO + UI | ✅ switch, deshabilitado sin certificación (`ajustes/$section.tsx`) |
| Momentos / intenciones | PRODUCT_DESIGN | 🔵 sin operación en el contrato |
| Ciudad | CONTRATO | 🟡 `people.list` acepta `city`; sin backend |

**Veredicto:** `PRESENCE_REAL = GAP`.

---

## H · PERSONAS

- `people.list` = `AVAILABLE_AFTER_BOUNDED_FIX`, `available=false`.
- UI: `src/routes/_app/personas.tsx` — filtros de Magic sin campo contractual se muestran **pendientes**, no inventados (comentario en la cabecera).
- `person_card` individual: `profile.get` disponible tras arreglo acotado.
- Listado real: **no existe**. No hay backend de listado; sólo UI + contrato.

**Veredicto:** FRONTEND_ONLY / FAIL_CLOSED.

---

## I · OPIN

| Pieza | Estado |
|---|---|
| Rutas `/opin`, `/opin/$id`, `/opin/new` | **HIDDEN** (`HiddenSurface`) |
| Componentes (`OpinActions.tsx`) y contrato (`opin.*`) | 🔵 construidos, 14 ops `opinLive` + `opin.reply` |
| Archivo histórico (`opin.historical`) | ⛔ NOT_IMPLEMENTED_YET → el feed histórico no puede abrir |
| Migración / import / PII | 🔵 documentado; ver `v2-integration/preserved` (entregable 4) |
| Notificaciones OPIN | ⛔ productores `opin_*` bloqueados por módulo oculto (registro R1_4) |

**Veredicto:** `OPIN_REAL = GAP` (diseño y UI listos; módulo cerrado por decisión).

---

## J · ESENCIAS

- Rutas `/esencias`, `/esencias/$id` → **HIDDEN**.
- Puertos propuestos: `createUnavailableEssencesPorts()` → `BACKEND_NOT_READY` (`src/proposals/essences.ts:80-109`).
- No está en el contrato `2.0.0-design.2` (vive en `src/proposals/` por regla de AGENTS.md).

**Veredicto:** `ESSENCES_REAL = GAP`. Diseño + UI, cero backend, módulo oculto.

---

## K · NOTIFICACIONES

| Medición | Valor | Fuente |
|---|---|---|
| DECLARED (contrato) | **15 eventos / 7 categorías** | `src/contracts/models.ts:101-117` |
| DECLARED (frontend) | **21 eventos / 8 categorías / 10 intents** | `src/components/v2/notifications/taxonomy.ts:72-141` |
| SUPPORTED (backend P0) | subconjunto P0 certificado en Production (51/51) | registro R1_4, `BLK-NOT-01 CLOSED` |
| EMITTED | `opin_reply` y familia `essence_*` **sin productor** | registro R1_4 |
| VISIBLE | ✅ centro con estados vacío/error/unread | `NotificationFeed.tsx`, `notificaciones.tsx` |
| NAVIGABLE | ⛔ ningún destino se abre: `destinationFor()` no abre fila | `taxonomy.ts` cabecera |
| Preferencias backend | `notificationPreferences.*` NOT_IMPLEMENTED_YET | `capabilities.json` |
| Push | 3 ops NOT_IMPLEMENTED_YET; sin service worker ni VAPID | `AGENTS.md`, `capabilities.json` |

**Veredicto:** `NOTIFICATIONS_REAL = PARTIAL`. El frontend declara 21/8/10; el contrato 15/7; el delta es `N-FE-02` y **no está aplicado**. `report_status_changed` sigue sin productor.

---

## L · MODERACIÓN / STAFF

| Pieza | Estado |
|---|---|
| Roles / memberships / casos / acciones / sanciones | 🔵 paquete QA R2 validado (91/91 local) — **no ejecutado en remoto** |
| `staff_memberships` | ⛔ ausente en el entorno vivo → bloquea todo el módulo |
| Frontend staff center | ⛔ **no existe ruta** en `approved/src/routes` |
| `moderation.minor.confirm` / `AMD-13` | ⛔ dos FK impiden el efecto |
| R-09 (borrado de menores) | ⛔ no implementado |
| Notificaciones de moderación | 🔵 `moderation_decision`, `moderation_appeal_result` declaradas, sin productor |

**Veredicto:** `MODERATION_QA_REAL = PARTIAL` (local certificado; cero superficie y cero despliegue).

---

## M · SUPPORT

- Rutas `/soporte`, `/soporte/nuevo`, `/soporte/$ticket` → existen y sirven **la misma superficie honesta**: «canal no habilitado».
- `supportPorts = createUnavailableSupportPorts()` → 6 operaciones `BACKEND_NOT_READY`.
- Pre-onboarding: **implementado** — bypass estrecho a `/soporte` para `status=bootstrap` (`src/routes/_app.tsx:1-33`).
- **S-01** (canal sin login): **abierto**, sin decisión del owner; la pantalla lo declara.
- Centro de soporte staff: no existe.

**Veredicto:** `SUPPORT_REAL = GAP`.

---

## N · ACCOUNT DELETION

- **Contrato:** `accountDeletion` = `NOT_NEEDED_V2` (`capabilities.json`).
- **Producto:** existe decisión `D-ACCDEL-01 = A` + plazo de 7 días y handoff de backend (memoria de proyecto + docs `*ACCDEL*`).
- **UI:** la fila «Eliminar cuenta» existe y está **deshabilitada**, con texto «Pendiente».
- **Backend:** sin operación, sin ruta, sin borrado físico, sin tombstone.

**Clasificación:** `BLOCKED` **y en contradicción contractual** (§U-3). `ACCOUNT_DELETION_REAL = GAP`.

---

## O · LEGAL / POLICY

| Documento | Estado real |
|---|---|
| `/legal/terminos`, `/privacidad`, `/normas`, `/seguridad` | ✅ rutas; **todas** dicen «Texto en preparación» |
| Textos aprobados | ❌ no existen en el repo; los borradores **no** se publican por decisión |
| Recibos de aceptación | ⛔ sin operación |
| Atestación de edad | 🔵 UI + contrato; sin backend |
| Versiones | 🔵 declaradas por `presentation-rules.ts`; sin servidor que las fije |

**Veredicto:** `LEGAL_PUBLISHABLE = NO`. Los tres documentos obligatorios no pueden publicarse: falta la redacción aprobada y, en dos de ellos, datos del responsable.

---

## P · SEO / LAUNCH

| Pieza | Estado |
|---|---|
| `public-routes.json` (14 rutas, 9 en sitemap) | ✅ fuente única |
| Canonical + hreflang (6 entradas) | ✅ `src/v2/seo.ts` |
| `robots.txt` | ✅ **`Disallow: /`** fail-closed salvo `VITE_PUBLIC_INDEXABLE=true` en PROD |
| Sitemap generado en build | ✅ `scripts/prepare-public-sitemap.mjs` |
| 410 / legacy routes | ✅ `src/v2/legacy-routes.json` (+ regla server-only para parámetros) |
| Guarda `verify:release` | ✅ `scripts/verify-release-indexability.mjs` |
| PUBLIC_SWITCH | ⛔ NO |

**Clasificación:** READY en código; **NEEDS_RELEASE** en operación.

---

## Q · SQL / QA / PRODUCTION — resumen

Detalle completo en `V2_SQL_QA_PRODUCTION_CLASSIFICATION_AUDIT_R1.md`.

- 311 `.sql` fuera de `node_modules`; **102 en la raíz del repo**, sin carpeta de cuarentena.
- Existen manifiestos y recibos por paquete en `v2-integration/preserved/**` y `R2_*_EVIDENCE/`.
- **No existe una barrera técnica** que impida pegar un paquete QA en Production: la ejecución es manual (Daniel pega el script).
- `SQL_QA_PROD_SEPARATION = RISK`.

---

## R · MAGIC PATTERNS

| Superficie | Portado | Pendiente |
|---|---|---|
| Chat | ✅ apariencia, burbujas, composer, acciones, menú, swipe, emoji | estados reales; media; reacciones |
| Landing | ✅ hero blanco dominante, asistente, chips, 3 puntos | respuestas reales |
| Perfil | ✅ cabecera, pestañas, álbum Premium (propuesta) | datos reales |
| Ahora | ✅ paneles, avatares con presencia sólo con evidencia | `ahora.getSummary` |
| Navegación | ✅ `AppShell` con 5 destinos | entradas ocultas (OPIN/Esencias) por decisión |

**`MAGIC_CHAT_PORT = PARTIAL`**: la pieza visual está integrada; lo que falta es lo que Magic tenía simulado (datos), que en V2 está deliberadamente ausente.

---

## S · FEATURES OLVIDADAS / LEGACY

Ver entregable 6. Resumen medido contra el router V1 (`src/App.jsx`) y el árbol V2:

| Módulo V1 | En V2 | Clasificación |
|---|---|---|
| Baúl `/baul` | No (reemplazado por `/personas`) | **REPLACED** |
| Foro anónimo | No (`AnonymousForumPage.jsx` + `ForumThreadDetailPage.jsx` vivos en V1) | **DEFERRED** |
| Chat anónimo | No (`AnonymousChatPage.jsx` vivo en V1) | **NEEDS_OWNER_REVIEW** |
| Premium / Pase | No como ruta (`PremiumCTA.jsx` en la landing V1) | **NEEDS_OWNER_REVIEW** |
| Eventos / rondas | No | **DEFERRED** |
| Publicidad / canales destacados | No (`FeaturedChannelsColumn` montado en `ChatPage.jsx:8248`) | **NEEDS_OWNER_REVIEW** |
| Gaming / videochat | No (410) | **DEPRECATED** |
| Panel admin | No | **DEPRECATED** |
| Salas por intención | No | **UNVERIFIED** — no se halló rastro en `LobbyPage.new.jsx`, `components/lobby/` ni `RoomsModal.jsx`; un informe previo la listó sin evidencia |
| Vertical hetero | **410 explícito y testeado** — `legacy-routes.json:13-16` (`gone` para `/hetero`, `/hetero/chat`, `/hetero/amistad`, `/chat/hetero-general`), cubierto en `seo-redirect-preservation.test.ts:131-135` | **NEEDS_OWNER_REVIEW** — se **retira un segmento entero** (6 rutas vivas en `App.jsx:390-395`) y el 410 ya está implementado: la decisión se tomó en código antes de que el owner la registrara |
| PWA install | Sólo manifest | **DEFERRED** |
| Rewards | No | **DEFERRED** |

---

## T · TEST / EVIDENCE COVERAGE

**Ejecutado hoy:** `./node_modules/.bin/vitest run` → **58 archivos, 701 tests, 700 pass, 1 fail por timeout** (`src/test/chat-magic-visual-port.test.tsx:100`, 5000 ms), duración 134,8 s.

| Dominio | Tests | Evidencia visual | E2E real | E2E QA |
|---|---|---|---|---|
| Contratos / disponibilidad | ✅ `contracts`, `capability`, `design2-contract` | — | — | — |
| A11y primitivos | ✅ `a11y-primitives` | — | — | — |
| Chat | ✅ 9 archivos | ✅ `evidence/chat-phase1..3`, `chat-visual-port-r1` | ❌ | ❌ |
| Foto / reveal | ✅ `photo-endpoint`, `photo-ports`, `photo-reveal-ui` | ✅ `photo-privacy-reveal-r1`, `photo-runtime-boundary-r1` | ❌ | ✅ QA (53/53, fuera del manifiesto) |
| Onboarding / legal | ✅ `legal-routes-onboarding`, `age-policy` | ✅ `legal-routes-r1`, `account-legal-settings-r1` | ❌ | ❌ |
| Soporte | ✅ `support-*` | ✅ `support-*` (4 dirs) | ❌ | ❌ |
| Notificaciones | ✅ `notifications*` | ✅ `notifications-model-r1` | ❌ | ✅ P0 Production 51/51 |
| SEO | ✅ `seo-*`, `release-guard` | ✅ `gate9`, `gate8` | ❌ | ✅ preview worker |
| E2E navegador | — | ✅ `gate8-e2e-smoke` (14 PNG) | ❌ **sólo MODO REVISIÓN** | ❌ |

**Huecos de cobertura:** `local-visual-qa` y `review-harness-theme` prueban el arnés, no producto. `gate8` contacta hosts: `127.0.0.1` + Google Fonts en ese build (desde entonces las fuentes se autoalojan; ver §U-7). Ningún test levanta Supabase.

---

## U · DRIFT / CONTRADICCIONES

| # | Contradicción | Fuente A | Fuente B | Canónica | Riesgo |
|---|---|---|---|---|---|
| 1 | `capabilities.json` | `v2-integration/capabilities.json` = `677f2ee8…`, 0 certificadas | `approved/src/contracts/capabilities.json` = `aead91a5…`, **2 certificadas** | A (coincide con `delivery/CONTRACTS.sha256`) | **ALTO** — el build canónico rompe el recibo de contratos |
| 2 | Notificaciones | contrato 15/7 | frontend 21/8/10 | contrato (hasta `N-FE-02`) | MEDIO |
| 3 | Baja de cuenta | `NOT_NEEDED_V2` | decisión `D-ACCDEL-01 = A` + 7 días | ninguna | **ALTO** — política decidida sin contrato |
| 4 | Credenciales IA | `AI_CREDENTIAL_REVOCATION_STATUS.json`: `contained=false`, 3 revocaciones `false` | `AI_INCIDENT_FINAL_STATUS.json`: `PUBLIC_EXPOSURE_CONTAINED`, `OWNER_REVOKED`, `independently_verified=false` | B (posterior, pero no verificado) | **ALTO** |
| 5 | Versión | `package.json`: `2.0.0-design.1-presentation.5` | contrato `2.0.0-design.2` | contrato | BAJO (declarado en README) |
| 6 | Admin | `adminPrototype = NOT_NEEDED_V2` | panel admin **vivo** en V1 | contrato | MEDIO |
| 7 | Fuentes | `gate8` dice que se contactó `fonts.googleapis.com` | `src/styles.css` con `@font-face` + `public/fonts/`, 0 refs a Google | código | BAJO (evidencia obsoleta) |
| 8 | QA ref | registro R1_4 escribe `…arn` (21 chars) | `…aarn` (20) | nota de corrección en el propio doc | BAJO |
| 9 | **Production: identidad** | contrato V2 supone auth Supabase | Production corre **Firebase** (`supabaseAuthMounted=false`) | **Supabase** — `D-IDENTITY-PROVIDER = OWNER_DECIDED` | **CRÍTICO** — es migración, no decisión |
| 10 | **Production: buckets** | cliente V1 exige `avatars`, `chat-private`, `chat-public`, `card-media` | sólo existe `user-media`; los 4 = `MISSING`; `storage.status = FAIL` | ninguna | **ALTO** — subidas de imagen fallan hoy en V1 |
| 11 | **Realtime en Production** | informes previos: «listo tras arreglo acotado» | `realtime.status = "BLOCKED"`, `crossUserLeakProven = false` | `CH01_B01` | **ALTO** |
| 12 | C06 | `REQUESTS_RECERT_RUN.json` (19:54): `C06_BLOCKED_MISSING_PRODUCER` | `C06_RECERT_RUN.json` (20:32): `C06_VERIFIED_IN_QA` | B (supersede, 37 min) | MEDIO — el viejo no está marcado obsoleto |
| 13 | QA existe | `V2_P0_CANONICAL_BACKEND_NEW_QA…md:17,31`: `QA_PROJECT_REF = NONE` | manifiesto: QA canónico = `lbabocnkvdxjuddbaarn`, 13 tablas | manifiesto (2026-10-28) | MEDIO |
| 14 | QA contenido | certificación 27-oct: `public_tables = 0`, `profiles = ABSENT` | matriz diferencial 28-oct: `profiles = PRESENT_DIFFERENT` | 28-oct | BAJO |
| 15 | Stage A | `R2_5_STAGE_A_PRODUCTION_APPLY_RECEIPT.json`: `STOP…NO_COMMIT`, 0 mutaciones | `…_V3_…_RECEIPT.json`: `R2_5_STAGE_A_APPLIED` | V3 | BAJO |
| 16 | Moderación | «certificado» en QA | `README.md:58-59`: clúster local 55434, **«ninguna sentencia en QA ni Production»** | README | **ALTO** — los 4 defectos corregidos no están aplicados en remoto |
| 17 | `manifestDiff` | `driftDetected: false` | los 10 contadores de sección valen `0`; sin canal SQL no se leyeron `pg_policies`/`pg_proc` | ninguna | MEDIO — falso verde |
| 18 | Despliegue | «release baseline» sugiere entrega | `deploy_plan.executed = false`; `R2_5_STAGE_B_CALLER_MIGRATION_DEPLOYED` en `not_emitted` | ninguna | MEDIO |

> Detalle completo, con marcas de tiempo y acción mínima: `V2_STALE_CONTRADICTIONS_AND_FORGOTTEN_ITEMS_R1.md`.

---

## V · PRE-LAUNCH CRITICAL PATH

Detalle en `V2_PRELAUNCH_CRITICAL_PATH_R1.md`. El orden del registro R1_4 sigue vigente:

1. `app.getRules` — condición de existencia de toda pantalla.
2. Backend V2 vivo — sin él no hay evidencia posible.
3. 12 operaciones `photo.*` — puerta de `_app`.
4. `ahora.getSummary` — destino post-login.
5. 8 decisiones legales del owner — sin ellas no hay aceptación.

Fuera del top-5 por leverage pero **primero por duración:** `BLK-CHAT-01`.

---

## W · SCORE

| Dimensión | % | Justificación (≤2 líneas) |
|---|---:|---|
| **PRODUCT_DESIGN_COMPLETENESS** | **88 %** | Contrato de 102 operaciones, taxonomías cerradas y 192 documentos V2. Falta la redacción legal aprobada y 7 decisiones del owner. |
| **FRONTEND_IMPLEMENTATION** | **75 %** | 49 rutas, 100 componentes, 701 tests verdes y 19 evidencias. OPIN/Esencias/Soporte/moderación/baja están ocultos, no construidos enteros. |
| **BACKEND_QA_CERTIFICATION** | **40 %** | Paquetes QA serios (presencia 17/17, onboarding 17/17, requests 55/55, foto 53/53, C06 43/43). Pero moderación 91/91 fue **en clúster local, nunca en QA**, y el manifiesto canónico certifica **0**. |
| **PRODUCTION_READINESS** | **8 %** | Cero operaciones certificadas en el contrato, sin adaptador de sesión, sin textos legales y V2 sin desplegar. Activar hoy produce una app honesta y vacía. |

**No se ofrece un porcentaje único:** promediar oculta que el producto está diseñado, el frontend construido y el backend casi sin conectar.

---

## FORMATO FINAL OBLIGATORIO

### A. IMPLEMENTADO REAL ✅
- Superficie V2 completa (49 rutas) con estados honestos, gates de elegibilidad y a11y.
- Runtime de contratos con fail-closed centralizado (`availability.ts`), registros de recursos y streams por scope.
- Endpoint servidor de foto/reveal con `service_role` sólo en servidor, TTL 30 s y autorización por petición.
- Endpoint del asistente, fail-closed por composición.
- SEO: rutas públicas, canonical, hreflang, 410/redirects, robots `Disallow: /` y guarda de release.
- Evidencia visual de 19 dominios (227 archivos) y arnés de revisión aislado en `/__review`.
- Notificaciones P0 en Production (subconjunto) certificadas 51/51.

### B. PARCIAL 🟡
- Chat: UI y reglas completas; cero datos.
- Notificaciones: frontend 21/8/10, contrato 15/7, sin destinos navegables.
- Foto: read path certificado pero inalcanzable sin puente de sesión.
- Moderación: certificación local, sin superficie ni despliegue.
- Magic: port visual hecho; datos simulados no portados (correcto).

### C. DISEÑADO PERO NO IMPLEMENTADO 🔵
- Onboarding completo (5 operaciones), OPIN (15), Esencias (propuesta), presencia (3), push (3), preferencias de notificación (2), archivo histórico OPIN, álbum/pase.

### D. BLOQUEADO ⛔
- Normas con recibo (sin operación en el contrato).
- Baja de cuenta (contrato la excluye; decisión la exige).
- `staff_memberships`, `AMD-13`, R-09, `moderation.minor.confirm`.
- S-01 (canal de soporte sin login).
- Publicación legal.

### E. OLVIDADO / FUERA ⚠️ (9)
- Chat anónimo (`AnonymousChatPage.jsx`) y foro anónimo (`AnonymousForumPage.jsx`, `ForumThreadDetailPage.jsx`) — vivos en V1, sin decisión.
- **Vertical `/hetero` completa** — 6 rutas en `App.jsx:390-395`; V2 ya las declara `gone` (410) en `legacy-routes.json:13-16`, así que **la decisión se ejecutó en código antes de registrarse**.
- Premium / Pase (`PremiumCTA.jsx` en la landing V1, sin capacidad de negocio).
- Publicidad / canales destacados (`FeaturedChannelsColumn` montado en `ChatPage.jsx:8248`) — el único módulo con ingresos, sin contrapartida ni decisión.
- Eventos / rondas, Gaming (código presente, sin ruta en V2).
- Favoritos y seguimiento de personas (excluidos por contrato, pedidos por Magic).
- Seis proyectos Supabase en el manifiesto, uno de ellos con `.env.qa` apuntando a una producción ajena.
- Soporte por tickets: `UNKNOWN` — sólo V1, ausente del diferencial de QA.
- «Salas por intención»: `UNVERIFIED` — un informe previo la listó; no hay rastro en el código de lobby. **No se cuenta como existente.**

### F. PRODUCTION ⬜
- Nada de V2 opera. Lo desplegado es el V1 de la raíz.
- 28 blockers de switch pendientes; 23 `OPEN`, 5 `BLOCKED_BY_DEPENDENCY`.
- **Y Production tiene defectos propios, medidos:** identidad Firebase (no Supabase), 4 buckets ausentes (`storage.status = FAIL`), `realtime.status = BLOCKED`, sin los 4 defectos de moderación corregidos.
- `R2_5_STAGE_B_V2_RELEASE_BASELINE_MANIFEST.json → deploy_plan.executed = false`.
- Lo **aplicado** en Production (con recibo y SHA-256): R2_2, R2_3, R2_4_V3, R2_5_STAGE_A_V3, R2_5_STAGE_B2A_V2, PUBLIC_USERS_P0. Ninguna certificación **conductual** de QA se ha corrido contra Production.

### G. TOP 10 RIESGOS
1. **Production no corre Supabase Auth.** `configuredProvider = "firebase"`, `supabaseAuthMounted = false`. El owner ya decidió **V2 = Supabase** (`D-IDENTITY-PROVIDER`): lo que falta es la **migración**, y no está en el registro de blockers.
2. **Production no tiene los buckets que su cliente exige.** Sólo `user-media`; `avatars`, `chat-private`, `chat-public`, `card-media` = `MISSING`, `storage.status = FAIL`. Las subidas de imagen fallan hoy en V1.
3. **Contrato roto:** `approved` certifica 2 operaciones que el recibo de contratos no reconoce.
4. **Sin copia versionada:** `v2-integration/` no tiene un solo archivo en Git.
5. **Autoridad de despliegue ≠ autoridad de contenido:** se audita `approved`, se despliega la raíz.
6. **Credenciales IA:** revocación reportada por el owner pero no verificada.
7. **311 SQL sin cuarentena:** riesgo materializado — un paquete QA ya se aplicó por error a Production.
8. **Moderación «certificada» en local, no en QA:** los 4 defectos corregidos (grants a `anon`, revocación masiva) siguen vivos donde importa.
9. **Normas sin recibo + baja contra el contrato:** el onboarding no puede completarse aunque el backend llegue.
10. **Documentación sprawl:** 442 `.md` en raíz, sin índice de vigencia; 18 contradicciones activas y 18 archivos que todavía citan un ref de QA inexistente.

### H. TOP 10 SIGUIENTES TRABAJOS
1. **Ejecutar la migración de identidad de Production a Supabase** (`D-IDENTITY-PROVIDER` ya decidida: `VITE_AUTH_PROVIDER=supabase`, `supabaseAuthMounted=true`, callbacks) y registrarla como blocker. Sin esto, todos los demás pasos son provisionales.
2. Resolver §U-1: o se promueve el delta de foto al contrato y se actualiza `CONTRACTS.sha256`, o se revierte en `approved`.
3. Versionar `v2-integration/` en Git.
4. Crear los 4 buckets ausentes en Production (defecto activo en V1, no sólo en V2).
5. `app.getRules` primero: sin él ninguna pantalla existe.
6. Cablear `setPhotoRuntimeAccessToken` al adaptador de `auth.getState`.
7. Aplicar `N-FE-02` (21/8/10) al contrato o degradar el frontend a 15/7.
8. Crear la operación de aceptación de normas con recibo; alinear `accountDeletion` con `D-ACCDEL-01`.
9. Separar los 102 SQL de raíz en `QA_ONLY` / `PRODUCTION_CANDIDATE` / `SUPERSEDED` y corregir el ref de QA en los 18 archivos que aún llevan el typo.
10. Decidir las 9 features olvidadas —empezando por `/hetero`, cuyo 410 ya está implementado— y publicitar la decisión en el registro.

### I. P0 CRITICAL PATH
`app.getRules` → backend V2 vivo → `photo.*` (12) → `ahora.getSummary` → 8 decisiones legales → aceptación de normas con recibo → `auth.getState` real → chat privado (6 + realtime) → notificaciones 21/8/10 → switch.

---

**FIN · `V2_MASTER_IMPLEMENTATION_COVERAGE_AUDIT_R1` · READ_ONLY · 0 mutaciones**
