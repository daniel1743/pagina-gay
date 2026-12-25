# CHACTIVO V2 — AUDITORÍA DE NOTIFICACIONES DE PUNTA A PUNTA (R1)

**Agente:** 3 — NARANJA
**Estado:** `READ_ONLY / AUDIT ONLY`. Ninguna mutación, ningún SQL ejecutado, ningún deploy, ninguna notificación real emitida, ningún contrato modificado.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`.
**Frente:** notificaciones (PRODUCT_CRITICAL). El frente del Assistant queda pausado.
**Entregables hermanos:** `V2_NOTIFICATIONS_EVENT_MATRIX_R1.md` · `V2_NOTIFICATIONS_GAP_MAP_R1.md`.

---

# 0 · Veredicto en una frase

> **El sistema de notificaciones de V2 no entrega ninguna notificación de extremo a extremo. Existe la *forma* completa —contrato, tipos, pantalla, campana, prompt de permiso— sobre un sustrato que no produce, no persiste para V2 y no entrega. Lo único que funciona de verdad es la educación del permiso del navegador.**

Matriz de clasificación: **0 eventos `END_TO_END_READY`** · 1 superficie `PARTIAL` real (permiso) · 8 operaciones `CONTRACT_ONLY` · 7 productores `BACKEND_ONLY` (en el sustrato legacy, no en V2) · 1 evento `CONTRACT_ONLY` · 13 eventos `MISSING`.

---

# 1 · Método y fuentes

## 1.1 · Qué se leyó

| Fuente | Qué aporta | Nivel |
|---|---|---|
| `v2-integration/approved/src/contracts/{models,ports}.ts` | Modelo y operaciones de notificación | Código, leído |
| `v2-integration/approved/src/contracts/capabilities.json` | Certificación real de cada operación | Manifiesto, leído completo |
| `v2-integration/approved/src/v2/{runtime,availability,capability,streams}.ts` | Composición y puerta de disponibilidad | Código, leído |
| `src/routes/_app/notificaciones.tsx`, `components/v2/notifications/NotificationOptIn.tsx`, `layout/AppShell.tsx`, `ajustes/$section.tsx` | Superficie de usuario | Código, leído |
| `supabase/migrations/*.sql` (raíz del repo) | Sustrato productor **V1** | SQL local leído; **ejecución no verificada** |
| `v2-integration/preserved/agent2-*/P0_SERVER_AUTHORITY_CONSOLIDATION_R1.md` | Estado del backend según Agent 2 | Documento |
| `src/services/{pushNotificationService,systemNotificationsService,userNotificationDispatchService,opinService,socialService}.js` (V1) | Comportamiento histórico | Código, leído |
| Suites de test | Qué está certificado y qué no | Ejecutadas |

## 1.2 · Qué NO se puede afirmar desde aquí

- **No hay canal SQL.** No se ha consultado la base de datos de Production ni la de QA. Todo lo que se dice del esquema es «lo que el repositorio contiene» o «lo que Agent 2 reporta», no «lo que existe en el servidor».
- **No se ha emitido ninguna notificación real.** No se ha pedido permiso de push en ningún navegador real.
- **No se ha usado Production.** Ni lectura autenticada ni escritura.
- No se ha modificado ni un archivo de `src/`.

## 1.3 · Advertencia metodológica

Existen **dos sustratos de notificaciones distintos** y confundirlos produce diagnósticos falsos:

| Sustrato | Qué es | Evidencia |
|---|---|---|
| **A · Legacy (V1)** | `public.notifications` con productores (mensajes privados, solicitudes, contactos, baúl, moderación, sistema). Se corresponde con el proyecto Supabase histórico. | `supabase/migrations/202608270002…011…040`; comentario de esquema en `src/services/systemNotificationsService.js:33-47` («el remoto legacy canonicaliza el texto en `message` y el estado de lectura en `is_read`… No existe `read_at`») |
| **B · V2** | Según Agent 2: **sin tablas**. `notifications.*` y `notificationPreferences.*` son `NOT_IMPLEMENTED_P0` | `P0_SERVER_AUTHORITY_CONSOLIDATION_R1.md:108-112` |

El manifiesto de capacidades describe un tercer matiz: `physicalSubstrate: "notifications; Realtime publication"` con `missing: "FK to legacy users, public producer and column-wide UPDATE; is_read mapping and single scope store"`. Es decir: **el sustrato existe pero está atado al modelo legacy y su productor es público**. Las tres cosas —«no hay tablas», «hay tablas legacy», «hay tablas atadas a `users`»— describen el mismo problema desde tres ángulos: **no hay una tabla canónica de notificaciones para V2**.

---

# 2 · Mapa completo

## 2.1 · Cadena por capa

```
UI                       CONTRACT                    PORT                       BACKEND                      DELIVERY                 TARGET
──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
/notificaciones      NotificationVM            notifications.list        [NO EXISTE PARA V2]          ninguno                  /opin/$opinId
(app.getRules limit) (models.ts:128-133)      (ports.ts:62)             legacy: public.notifications  in-app: nada            /chat/privados/$threadId
                                                                         (sin read projection)                                  /chat/solicitudes
Marcar leída         canMarkRead               notifications.markRead    [NO EXISTE]                  in-app: nada             /u/$personId
                     (models.ts:131)           (ports.ts:63)                                                                  /esencias
Marcar todas         —                         notifications.markAllRead [NO EXISTE]                  in-app: nada             —
(no hay UI)                                   (ports.ts:64)                                                                   
Preferencias         NotificationPrefsVM       notificationPreferences.* [NO EXISTE]                   —                        —
(estáticas)          (models.ts:134-146)       (ports.ts:68-69)                                                                 
Campana+badge        —                         notifications.list        [NO EXISTE]                  —                        —
Prompt permiso       —                         —                         —                            Notification.permission  —
Push                 PushSubscriptionVM        push.subscribe/…          push_subscriptions AUSENTE   SERVICE WORKER AUSENTE   —
                     (ports.ts:70-72,          (ports.ts:70-72)          VAPID AUSENTE                VAPID AUSENTE
                      capabilities.json)
Realtime             Stream kind 'notifications' realtime.notifications   notificaciones publicadas    Realtime gated           —
                                                (streams.ts:16)          en el sustrato legacy
```

## 2.2 · La puerta que lo decide todo

`src/v2/runtime.tsx:18`:

```ts
const productionPorts: Ports = gatePorts(createUnavailablePorts());
```

`createUnavailablePorts` devuelve `BACKEND_NOT_READY` para **toda** operación y **toda** suscripción (`src/contracts/runtime.ts:97-106`). `gatePorts` añade una segunda condición: la operación debe estar `CERTIFIED_AVAILABLE` **con evidencia no nula** (`src/v2/availability.ts:31-40, 79-101`).

Consecuencia directa y comprobable: **en producción, `notifications.list` no puede leer nada**. La pantalla mostrará el estado honesto «Muy pronto disponible» (`ResourceView.tsx:9-11`), no una lista vacía ni datos de ejemplo. Eso es correcto por diseño, y a la vez demuestra que no hay sistema: **no existe una sola operación de notificaciones certificada**.

## 2.3 · Certificación de las 8 operaciones del dominio

Fuente: `src/contracts/capabilities.json` (manifiesto `2.0.0-design.2`, catálogo `CLOSED_AF2_OWNER_CAPTURE_2026-10-20`).

| Operación | Clasificación | `available` | Motivo declarado |
|---|---|---|---|
| `notifications.list` | `AVAILABLE_AFTER_BOUNDED_FIX` | **false** | `BACKEND_NOT_READY` — «FK to legacy users, public producer and column-wide UPDATE; is_read mapping and single scope store» |
| `notifications.markRead` | `AVAILABLE_AFTER_BOUNDED_FIX` | **false** | ídem |
| `notifications.markAllRead` | `AVAILABLE_AFTER_BOUNDED_FIX` | **false** | «FK to profiles, single read-state store, bounded UPDATE (is_read) and producer certification» |
| `notificationPreferences.read` | `NOT_IMPLEMENTED_YET` | **false** | «per-category preference table, writer and read projection» |
| `notificationPreferences.update` | `NOT_IMPLEMENTED_YET` | **false** | «patch allowlist and **server-side enforcement at delivery**» |
| `push.subscribe` | `NOT_IMPLEMENTED_YET` | **false** | «subscription table, unique endpoint hash, register RPC, VAPID public key delivery» |
| `push.unsubscribe` | `NOT_IMPLEMENTED_YET` | **false** | «per-device revocation… terminal 404/410 cleanup» |
| `push.subscriptionStatus` | `NOT_IMPLEMENTED_YET` | **false** | «server-authored subscription and preference status without exposing endpoint or keys» |
| `push.delivery.serverOnly` | `NOT_IMPLEMENTED_YET` | **false** | «Web Push sender, outbox worker, VAPID private key, retry and terminal cleanup» |
| `realtime.notifications` | `AVAILABLE_AFTER_BOUNDED_FIX` | **false** | «Own-only projection/FK/producer/scope certification» |

**Ninguna** operación del dominio está certificada. Ninguna tiene `evidence` (todas `null`).

---

# 3 · Inventario de superficies

| # | Superficie | Archivo | Estado real | Clasificación |
|---|---|---|---|---|
| S-1 | Campana en cabecera (desktop y móvil) | `AppShell.tsx:132,144` → `NotificationBell` (`NotificationOptIn.tsx:147`) | Visible siempre. **El badge nunca se monta** porque `useCapability('notifications.list').allowed === false` | `UI_ONLY` |
| S-2 | Centro de notificaciones | `routes/_app/notificaciones.tsx` (36 líneas) | Lista título+cuerpo; botón «Marcar leída»; sin fecha, sin categoría, sin icono, sin enlace, sin paginación, sin «marcar todas» | `UI_ONLY` |
| S-3 | Prompt global de permiso | `NotificationOptIn.tsx:112-140` | **Funciona**: no pide permiso al montar, sólo tras clic; «Ahora no» es dismissal de sesión | `PARTIAL` (lo único con comportamiento real) |
| S-4 | Panel de permiso en `/notificaciones` | `NotificationOptIn.tsx:44-97` | Lee `Notification.permission` real; estados `default/granted/denied/unsupported` honestos | `PARTIAL` |
| S-5 | Ajustes → Notificaciones | `ajustes/$section.tsx:66` → `NotificationSettings` (`:194`) | Permiso real + **13 categorías estáticas no interactivas** con `aria-disabled` | `UI_ONLY` |
| S-6 | Preferencias por categoría | — | **No existe UI operable**. La nota de la pantalla lo declara: «se podrán ajustar cuando el servicio esté certificado» | `CONTRACT_ONLY` |
| S-7 | Realtime in-app | `streams.ts:16` | Cableado explícito, pero `gatePorts.subscribe` devuelve `BACKEND_NOT_READY` | `CONTRACT_ONLY` |
| S-8 | Push / Web Push / PWA | — | **No hay service worker, ni VAPID, ni suscripciones** | `MISSING` |
| S-9 | Deep-links | `NotificationIntent` (`models.ts:121-127`) | **Ningún componente lee `intent`** (verificado: sólo fixtures y un test de contrato) | `CONTRACT_ONLY` |
| S-10 | Contador global de no leídas | `ahora.getSummary.unreadNotifications` (`models.ts:191`) | **Nadie lo renderiza**: se resuelve en fixtures y tests, nunca en UI | `CONTRACT_ONLY` |
| S-11 | Badge por conversación | `ConversationVM.unreadCount` (`models.ts:99`) | Renderizado en `ahora.tsx:123,275` y `chat/privados/index.tsx:19`; depende de `privateChat.list`, no certificado | `PARTIAL` (UI lista, datos no) |
| S-12 | Badge por solicitud pendiente | `ahora.tsx:275` | Cuenta solicitudes `pending` + conversaciones con `unreadCount>0`; igual de bloqueado | `PARTIAL` |
| S-13 | Correo | `NotificationPreferencesVM.emailChannel = 'not_implemented'` (`models.ts:138`) | Declarado imposible | `MISSING` (por diseño) |

---

# 4 · Eventos de producto

El detalle completo está en `V2_NOTIFICATIONS_EVENT_MATRIX_R1.md`. Aquí, lo que decide.

## 4.1 · Los tres eventos P0 del owner

### «Alguien respondió mi OPIN»
- **Contrato**: sí — `opin_reply`, `opin_comment`, `opin_reaction` (`models.ts:101-116`), categoría `opin`, intent `{kind:'opin', postId, commentId}`.
- **Productor V2**: **ninguno**. No hay `insert into notifications` con evento OPIN en ninguna migración.
- **Productor V1**: hay código (`opinService.js:1210,1626` → `dispatchUserNotification('opin_reply', …, {forceFirebase:true})`), **pero está desactivado por lista blanca**:
  ```js
  // userNotificationDispatchService.js:5-11
  const ENABLED_NOTIFICATION_ACTIONS = new Set([
    'private_chat_request', 'private_chat_request_response',
    'private_group_invite_request', 'private_group_invite_rejected',
    'private_group_chat_ready',
  ]);
  ```
  `opin_reply` no está en el conjunto ⇒ devuelve `skipped / disabled_for_cost_control` **antes** de invocar la función.
- **Veredicto**: `MISSING`. La notificación de OPIN no se produce ni en V1 ni en V2. Es el hueco más grande respecto a la prioridad P0 nº1.

### «Alguien interactuó con mi Esencia»
- **Contrato**: sí — `essence_reply`, `essence_like`, `essence_repost` (`models.ts:110-112`), intent `{kind:'essence', essenceId}`.
- **Producto V2**: el proposal de Esencias declara `replyEssence`/`repostEssence` (`src/proposals/essences.ts:69-71`) con contadores `replyCount`/`repostCount`/`likeCount` (`:45-47`) — el evento tiene sentido de producto.
- **Productor**: **ninguno** en V2; **ninguno** en V1 (no hay literales `essence_*` en ningún servicio de notificación).
- **Veredicto**: `MISSING`.

### «Solicitud / contacto»
- **Contrato**: `private_request_received`, `private_request_accepted`, `private_request_rejected` (`models.ts:103-105`).
- **Productor en el sustrato legacy**: sí — `private_request` y `private_request_accepted` (`202608270006:166,286`; `202608270040:631,681`).
- **`private_request_rejected`**: el RPC actualiza el estado (`202608270006:383`) **sin insertar notificación**. El evento está en el contrato y no tiene productor.
- **Contacto**: el sustrato produce `private_contact_request` y `private_contact_accepted` (`202608270008:93,129`) — **eventos que el contrato de V2 no contempla**. Hueco de contrato, no de backend.
- **Veredicto**: `BACKEND_ONLY` (legacy) + `CONTRACT_ONLY` (rechazo) + hueco de contrato (contacto).

## 4.2 · Chat
- **`private_message`**: productor real en el sustrato legacy (`040:563`, `006:396`, `028:132`), contrato correcto, **contenido del mensaje incluido en la notificación** (`left(normalized_content, 500)`). Ver §8.
- **Menciones / respuestas en sala**: **no hay evento contractual ni productor**. `MessageVM.reply` existe (`models.ts:94`), pero no genera notificación.

## 4.3 · Cuenta y sistema
- **`system_notification`**: productor doble — `create_system_notification` (self o admin) y `admin_broadcast_system_notification` (sólo admin, audita en `audit_events`) (`202608270011:14-77`). Contractual y correcto en forma.
- **Moderación**: el sustrato emite `report_update` (`202608270013:28`) — **tipo que no existe en `NotificationEventName`**.
- **Tickets**: sin productor en ningún sitio.

## 4.4 · Futuro (documentado, no implementado)
- **Estados 24 h**: requeriría `notification_intent` nuevo + productor efímero; el modelo actual no tiene intent ni categoría para ello.
- **Foro anónimo**: el evento chocaría con el anonimato de pantalla; exigiría un intent `{kind:'forum_thread'}` y decidir qué identidad aparece.
- **Rondas temáticas**: es un aviso programado, no un evento de interacción; el contrato no tiene categoría `events`. Requeriría decisión de producto antes de contrato.

---

# 5 · Centro de notificaciones (S-2)

Archivo completo: 36 líneas. Auditoría línea a línea.

| Requisito | Estado | Evidencia |
|---|---|---|
| Listado | ✅ Renderiza `p.items` | `notificaciones.tsx:19-23` |
| Orden | ❌ No se especifica; depende del backend | — |
| Paginación | ❌ **No existe.** Una sola llamada con `cursor:null` y `limit:rules.pageLimitMax`; no hay `nextCursor` ni botón | `:15` |
| Loading | ✅ Skeleton vía `ResourceView` | `ResourceView.tsx:44-51` |
| Empty | ✅ «Estás al día» | `:18` |
| Error | ✅ Estado honesto + reintento si `retryable` | `ResourceView.tsx:53-63` |
| Marcar leída | ✅ Individual, con `canMarkRead && !isRead` y `OperationalButton` | `:22` |
| Marcar todas | ❌ **No hay botón**, aunque `notifications.markAllRead` está en el contrato | `ports.ts:64` |
| Contador de no leídas | ⚠️ Sólo el badge de la campana; la pantalla no muestra total | `NotificationOptIn.tsx:161-175` |
| Categoría / icono | ❌ **No se pinta**; `category` llega en el VM y se ignora | `models.ts:130` |
| Texto | ✅ `title` + `body` | `:21` |
| Timestamp | ❌ **No se pinta**; `createdAt` llega en el VM y se ignora | `models.ts:129` |
| Navegación al destino | ❌ **No existe.** El `<li>` no es enlace ni tiene `onClick`; `intent` nunca se lee | `:20-23` |

**Deep-link por destino — todos ausentes por el mismo motivo:**

| Destino | Intent disponible en contrato | Implementado |
|---|---|---|
| OPIN concreto (`postId`, opcional `commentId`) | `{kind:'opin'}` | ❌ |
| Esencia | `{kind:'essence'}` | ❌ |
| Perfil / persona | — **no hay intent de persona** | ❌ (hueco de contrato) |
| Solicitud | `{kind:'request'}` | ❌ |
| Chat privado | `{kind:'conversation'}` | ❌ |
| Sala | — **no hay intent de sala** | ❌ (hueco de contrato) |
| Ticket | — **no hay intent de ticket ni dominio de tickets** | ❌ |
| Revelado de foto | `{kind:'reveal'}` | ❌ |
| Álbum | `{kind:'album'}` | ❌ |

Un detalle que merece crédito: el diseño de `NotificationIntent` como **unión cerrada** (`models.ts:121-127`) es la decisión correcta frente al `link: text` libre del legado. Elimina por construcción la clase de riesgo «URL suministrada por el usuario» de §8.4.

---

# 6 · Unread / badges

## 6.1 · El hallazgo legacy `unreadCount`, diseccionado

En V1 conviven **dos cálculos incompatibles** del mismo número:

| Ruta | Cómo se calcula | Problema |
|---|---|---|
| Supabase | `getUnreadNotificationsCount` → `select count(*) where user_id=? and is_read=false` (`systemNotificationsService.js:465-470`) | Correcto: cuenta en servidor, sin traer filas |
| Firebase | `subscribeToNotifications` → listener `limit(USER_NOTIFICATIONS_LISTENER_LIMIT)` y el bell filtra `!item.read` en memoria (`NotificationBell.jsx:100-112`) | **Subcuenta** si hay más notificaciones que el límite; cuenta sólo lo cargado |
| Bell (ambas) | `importantCount` = no leídas **tras filtrar por preferencias locales** (`:105-111`) | El badge depende de `localStorage`, no del servidor |
| Badge del SO | `updateAppBadge(importantCount)` + espejo en `localStorage` (`:140-150`) | Tercera fuente de verdad, por dispositivo |

Tres fuentes para un número, dos de ellas por dispositivo. **Ese es el hallazgo legacy**: no que el contador estuviera mal calculado, sino que **no había una única autoridad**.

## 6.2 · Qué tiene V2

| Requisito | Estado |
|---|---|
| Contrato de contador dedicado | ❌ **No existe operación**; el único campo es `ahora.getSummary.unreadNotifications` (`models.ts:191`), **sin ningún consumidor en UI** (verificado por grep) |
| Contador global en UI | ⚠️ Recalculado en cliente: `list.data.items.filter(n => !n.isRead).length` (`NotificationOptIn.tsx:163`) sobre **una página** — repite exactamente el defecto legacy |
| Contador por categoría | ❌ |
| Contador en Chat / Privados / Solicitudes | ⚠️ `unreadCount` por conversación (`ahora.tsx:123`, `chat/privados/index.tsx:19`) y suma en `ahora.tsx:275` — UI lista, datos bloqueados |
| Reset al leer | ⚠️ Tras `markRead` se hace `list.retry()` (`notificaciones.tsx:22`), sin actualización optimista |
| Consistencia multi-device | ❌ Imposible: no hay backend |
| Realtime | ❌ `realtime.notifications` no certificado |
| Reload | ⚠️ Relee la misma página |
| Deduplicación | ❌ Sin `clientMutationId` no aplica; `markRead` es idempotente por naturaleza, pero no hay idempotencia de producción de eventos |

**Conclusión:** V2 no tiene sustrato real de unread. Tiene **una fórmula de contador en cliente** y **un campo de contrato huérfano**. Es el mismo antipatrón que el legado, con menos piezas.

---

# 7 · Preferencias

## 7.1 · Contrato

`NotificationPreferencesVM` (`models.ts:135-142`) es notablemente bueno:

```ts
type NotificationCategoryPreference = { inApp: boolean; push: boolean };
type NotificationPreferencesVM = {
  revision: string;
  globalInApp: boolean;
  globalPush: boolean;
  categories: Record<NotificationCategory, NotificationCategoryPreference>;
  emailChannel: 'not_implemented';
};
```

Dos decisiones correctas:
1. **`inApp` y `push` son canales independientes** — desactivar push no puede vaciar el centro. Está escrito en el comentario del contrato (`models.ts:133`).
2. **Sólo `globalPush` y las categorías son mutables**; el centro in-app no se puede desactivar (`NotificationPreferencesPatch`, `:144-146`).

## 7.2 · Implementación

| Requisito | Estado |
|---|---|
| UI operable | ❌ 13 tarjetas con `aria-disabled="true"`, sin control (`NotificationOptIn.tsx:220-226`) |
| Lectura de preferencias | ❌ `notificationPreferences.read` sin consumidores (verificado: sólo `design2-contract.test.ts`) |
| Persistencia | ❌ No hay tabla ni columna por categoría |
| Autoridad del servidor | ❌ Declarada como requisito en el manifiesto («server-side enforcement at delivery») y no existe |
| Defaults | ⚠️ Sólo definidos implícitamente (`globalInApp: true` improbable de cambiar); no hay documento de defaults |
| Comportamiento con push denegado | ✅ Correcto: la UI sigue prometiendo el centro aunque el navegador bloquee (`:66-67`) |
| Distinción in-app / push | ✅ En el contrato; ❌ en la práctica, porque no hay push |

**Inconsistencia de taxonomía detectada.** `NOTIFICATION_CATEGORIES` en la UI (`NotificationOptIn.tsx:177-191`) usa **13 identificadores de evento** (`private_message`, `opin_reply`, `essence_like`…) mientras el contrato define **7 categorías** (`messages`, `private_requests`, `opin`, `essences`, `photo_reveal`, `album`, `system`, `models.ts:117-119`). Son dos vocabularios distintos presentados al usuario como si fueran el mismo. Si mañana se persisten las preferencias con los ids de la UI, el backend y el contrato no coincidirán.

---

# 8 · Push / Web Push / PWA

| Requisito | Estado | Evidencia |
|---|---|---|
| Manifest PWA (instalabilidad) | ✅ | `public/manifest.webmanifest` — `start_url: /ahora`, iconos 192/512 |
| Service worker | ❌ **No existe** | `public/` no contiene ninguno; cero referencias a `serviceWorker`/`registerSW` en `src/` |
| Solicitud de permiso | ✅ Sólo tras clic explícito | `NotificationOptIn.tsx:27-41,92,135` |
| Momento del opt-in | ✅ Prompt global de primera sesión elegible, dismissal por sesión | `:112-140,99-104` |
| Subscription / unsubscribe | ❌ | `push.subscribe`/`unsubscribe` sin UI ni adaptador |
| `subscriptionStatus` | ❌ | — |
| Persistencia de endpoint | ❌ No hay `push_subscriptions` | Manifiesto: «push_subscriptions (absent)» |
| VAPID | ❌ Ausente en V2 | `docs/proposals/notifications-pwa.md:15,28` |
| Entrega desde servidor | ❌ | `push.delivery.serverOnly` `NOT_IMPLEMENTED_YET` |
| Expiración / rotación / 404-410 | ❌ | Manifiesto: «retry and terminal cleanup» pendiente |
| Múltiples dispositivos | ❌ | Requiere tabla por endpoint |
| Fallos | ❌ | — |
| Seguridad de claves | ✅ Decisión correcta ya escrita: VAPID es **secreto de servidor**, nunca `VITE_*` | `AGENTS.md` (regla PWA) |

## 8.1 · Contraste con el legado

V1 sí tenía push: `firebase/messaging`, `getToken(messaging, {vapidKey: VITE_FIREBASE_VAPID_KEY})` (`pushNotificationService.js:8,148`), `onMessage` en foreground (`:184-203`) y App Badge API (`:300-308`).

Ese camino **no se hereda** y no debe heredarse: la clave VAPID pública sí puede viajar al cliente en Web Push estándar, pero el patrón Firebase Messaging acopla el cliente a un SDK propietario, y el proyecto ya decidió Vercel/Nitro como runtime con Supabase como fuente. El valor recuperable no es el transporte, es **la señal de sistema operativo** (el badge) que el usuario percibe; eso se consigue con Web Push estándar + VAPID cuando exista backend.

---

# 9 · Realtime

Separación estricta que el código respeta:

| Plano | Mecanismo | Estado |
|---|---|---|
| **IN_APP_REALTIME** | `notifications.list` → stream `notifications` (`streams.ts:16`), registry con referencia compartida y limpieza por scope (`streams.ts:33-60`) | Cableado correcto; **gateado**: `gatePorts.subscribe` exige `realtime.notifications` certificado (`availability.ts:85-89`) ⇒ `BACKEND_NOT_READY`, cero conexión |
| **PUSH_BACKGROUND** | Web Push | Inexistente |

Otros hechos:
- **`markRead` no propaga por stream**: no hay evento de «leída» en el contrato. En multi-tab, una pestaña marcaría leída y la otra seguiría mostrando el badge hasta releer. El `bumpScope` sólo limpia registros cuando cambia la identidad (`runtime.tsx:61-75`), no cuando cambia una fila.
- El stream de notificaciones **abre al montar la página y la campana** (ambas usan `useOp('notifications.list')`), con deduplicación por clave de registro. Buena propiedad.
- Un `streamError` no bloquea la pantalla: se pinta como aviso «Actualización en vivo no disponible» (`ResourceView.tsx:69`). Honesto.

---

# 10 · Privacidad y seguridad

## 10.1 · Contenido de la notificación

**Riesgo real, heredado del legado y aún no resuelto en el diseño de V2.**

El productor legacy escribe el contenido del mensaje dentro de la notificación:

```sql
-- 202608270040_ch01_legacy_schema_reconciliation.sql:563-568
insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read)
select cm.user_id, actor_id, 'private_message', 'Nuevo mensaje privado',
  case when normalized_type = 'image' then 'Te enviaron una imagen.'
       else left(normalized_content, 500) end, …
```

Hoy ese texto vive en la tabla y se vería en el centro de notificaciones. El día que exista push, **el mismo cuerpo viajaría al sistema operativo** — que lo muestra en pantalla de bloqueo por defecto.

Esto choca con la regla del producto de no revelar contenido privado. La mitigación correcta ya está a mano: **el `NotificationIntent` permite notificar sin contenido** («Tienes un mensaje nuevo» + intent a la conversación). Es una decisión de producto, no de ingeniería: §12, `OWNER-04`.

Aplicación por evento:

| Evento | Contenido actual en el sustrato | Recomendación |
|---|---|---|
| `private_message` | Hasta 500 caracteres del mensaje | **No incluir contenido**; intent a conversación |
| `private_request` | `coalesce(normalized_message, 'Alguien quiere conversar contigo')` | Fragmento ya es el mensaje de la solicitud; aceptable si el solicitante lo escribió para eso |
| `private_reveal_*` | No hay productor | Si se implementa: **nunca** la foto, nunca el nombre si aún no es visible |
| `report_update` | Texto administrativo | Aceptable |
| Foro anónimo futuro | — | Exigiría decisión explícita: el push revela que la persona usa el foro |

## 10.2 · Autorización del recipient

- Sustrato legacy: `notifications_owner_select … using (user_id = auth.uid())` y `UPDATE … with check (user_id = auth.uid())` (`202608270040:817-823`, `…004:338-344`). **No hay IDOR horizontal**: un usuario no puede leer ni escribir la fila de otro, y el `WITH CHECK` impide reasignar `user_id`.
- Escritura: `revoke` de DML directo no consta para `notifications` (sí para `conversations`/receipts). El productor escribe por `SECURITY DEFINER`, que es la vía correcta.

## 10.3 · UPDATE de columna completa

El manifiesto lo marca como defecto: la política permite actualizar **cualquier columna** de la fila propia, no sólo `is_read`. Impacto práctico bajo (sólo afecta a filas propias), pero impide certificar el estado de lectura como único mutables. Requiere política/trigger que limite a `is_read` (y `read_at` si se adopta).

## 10.4 · URLs suministradas por el usuario

- **V1**: sí. `notifications.link` es texto libre de hasta 500 caracteres (`202608270011:23,31`); `SystemNotificationsPanel.jsx:109-111,390` hace `navigate(selectedNotification.link)`. Sólo un admin puede escribir el link de otro usuario (`create_system_notification` exige `is_admin_user` cuando el destino no es uno mismo), así que el vector es **cuenta de admin comprometida**, no un usuario cualquiera. Aun así, es una superficie de phishing perfecta: un aviso con el logotipo de la app y un enlace externo.
- **V2**: cerrado por construcción. `NotificationIntent` es una unión de ids; no hay campo libre. **Buena decisión, conservarla.**

## 10.5 · Spoofing de tipo de evento y doble entrega

- **Spoofing**: no hay ruta por la que un cliente elija el `type` de una notificación ajena. `create_system_notification` fija `type` pero el destino es uno mismo o admin→otro.
- **Doble entrega**: los productores insertan sin clave de idempotencia explícita (`on conflict do nothing` no aparece en los `insert into notifications`). Si un RPC se reintenta, puede insertar dos veces. En el chat privado, el `inserted_now` del RPC protege el mensaje, no la notificación. Riesgo para la fase de backend de Agent 2.

## 10.6 · Tokens y subscriptions

- **No hay tabla de suscripciones** en V2, así que hoy no hay tokens que exponer. La regla de que VAPID privada no salga del servidor ya está escrita en `AGENTS.md`. Cuando exista la tabla, el manifiesto exige `unique endpoint hash` — es decir, **no almacenar el endpoint en claro**, lo que también limita la fuga.

---

# 11 · V1 como evidencia histórica (sin heredar arquitectura)

## 11.1 · Qué hacía V1

| Pieza | Evidencia | Comportamiento |
|---|---|---|
| Campana con badge | `components/notifications/NotificationBell.jsx` | Listener Firestore o Supabase; filtro por preferencias locales; toast sólo si el conteo sube exactamente 1 |
| Panel | `NotificationsPanel.jsx` (718 líneas) | Marcar leída, marcar todas, borrar todas, aceptar/rechazar invitación en línea, navegar por tipo |
| Panel de sistema | `SystemNotificationsPanel.jsx` | `markAllNotificationsAsRead`, navegación por `link` |
| Escritura | `userNotificationDispatchService.js` | Cloud Function `dispatchUserNotification`, **con lista blanca de 5 acciones** |
| Productores SQL | `supabase/migrations` | private_message, private_request, accepted, contact_*, baul_like/match, report_update, system |
| Preferencias | `pushNotificationService.js:220-283` | `localStorage` primero; espejo a Supabase/Firestore; **enforcement en cliente** |
| Push | `pushNotificationService.js` (Firebase Messaging) | token FCM, foreground handler, App Badge |
| Sonidos | `notificationSounds.js` | — |

## 11.2 · Lo único que merece recuperarse

1. **Badge del sistema operativo** (`navigator.setAppBadge`). Es la única señal que sobrevive a la app cerrada y funciona incluso sin push. Recuperable con Web Badging API estándar.
2. **Panel con acciones en línea** (aceptar/rechazar una solicitud desde la propia notificación). Reduce un salto y es lo que hace útil un centro de notificaciones.
3. **Agrupación por tipo en la lectura** (`NotificationsPanel` distingue visualmente por `type`).

## 11.3 · Lo que NO se hereda

| Patrón V1 | Por qué no |
|---|---|
| Preferencias en `localStorage` que filtran en cliente | No hay autoridad; multi-device inconsistente; desactivar no afecta a la entrega |
| Conteo derivado de una lista truncada | Subcuenta en silencio |
| Tres fuentes para el mismo contador (servidor, lista, localStorage) | Deriva garantizada |
| `link` de texto libre | Phishing vía admin comprometido |
| Contenido del mensaje dentro de la notificación | Fuga a pantalla de bloqueo el día que haya push |
| Firebase Messaging + `VITE_FIREBASE_VAPID_KEY` | SDK propietario; V2 es Supabase/Vercel |
| Avisos automáticos desde la campana | Duplican los toasts del chat (el propio código lo comenta) |

---

# 12 · Tests y evidencia ejecutada

## 12.1 · Suites de notificación

```
./node_modules/.bin/vitest run src/test/notifications.test.tsx \
  src/test/design2-contract.test.ts src/test/revision4.test.tsx
→ Test Files 3 passed (3) · Tests 55 passed (55)
```

## 12.2 · Suite completa

```
./node_modules/.bin/vitest run
→ Test Files 1 failed | 34 passed (35)
→ Tests 1 failed | 393 passed (394)
```

El único fallo es `src/test/esencias-composer.test.tsx` (doble envío del compositor de Esencias y `clientMutationId`), **ajeno a notificaciones**. Se registra por honestidad; no se ha tocado.

## 12.3 · Qué certifican realmente esos tests

| Test | Qué prueba | Qué NO prueba |
|---|---|---|
| `notifications.test.tsx` (5) | Que el permiso nativo no se pide al montar, que los 4 estados se muestran honestamente | Nada de entrega, backend ni datos |
| `design2-contract.test.ts` | Que las 8 operaciones existen en el tipo `Operation`; que las **fixtures** mapean intent→categoría | Que exista un backend |
| `revision4.test.tsx` | `UnreadBadge` oculto con `null`/`0` y visible con 3; lista de operaciones certificadas | Conteo real |
| `residual-quick-wins.test.tsx:174` | El badge muestra 3 | Ídem |

**La suite está verde sobre un sistema que no entrega.** Eso no es un fallo de los tests: es exactamente lo que el fail-closed garantiza. Pero conviene decirlo sin rodeos: **verde aquí ≠ listo**.

---

# 13 · Resumen ejecutivo

## WORKING END TO END
**Ninguno.** No hay un solo evento que llegue al usuario de punta a punta, porque no hay operación de notificaciones certificada y el adaptador de producción devuelve `BACKEND_NOT_READY` para todo.

## PARTIALLY IMPLEMENTED
- **Educación del permiso de navegador** (S-3/S-4/S-5): real, testeada, honesta. Es lo único que se comporta como producto.
- **Contrato de notificaciones**: rico, coherente y bien diseñado (intents cerrados, canales separados, categorías, preferencias). Está por delante de su implementación.
- **Badges de conversación y solicitudes en UI**: pintan correctamente, pero sobre datos que no existen.

## COMPLETELY MISSING
- Productores de OPIN y Esencias.
- Centro de notificaciones con fecha, categoría, enlace, paginación y «marcar todas».
- Deep-links (`intent` no se usa en ningún sitio).
- Contador de no leídas con autoridad de servidor.
- Preferencias por categoría operables y persistidas.
- Push completo: service worker, suscripciones, VAPID, entrega, limpieza.
- Correo (declarado imposible).

## BACKEND BLOCKERS
1. No existe proyección de lectura de notificaciones para V2 (ni tabla canónica ni `read` por scope).
2. `notifications` está atada al modelo legacy (`users`), con productor público.
3. Estado de lectura en columna completa, no acotada a `is_read`.
4. Sin tabla de preferencias por categoría.
5. Sin `push_subscriptions`, sin outbox, sin VAPID.
6. `realtime.notifications` sin proyección propia ni certificación de scope.
7. **Discrepancia entre fuentes**: el manifiesto habla de «FK a legacy users» (la tabla existe); Agent 2 reporta «sin tablas». Debe reconciliarse antes de planificar.

## FRONTEND GAPS
1. La lista ignora `createdAt`, `category`, `canRemove` e `intent`.
2. No hay «marcar todas» aunque la operación existe.
3. No hay paginación (existe el patrón en `personas.tsx:180-196`).
4. El contador se deriva de una página, no de una fuente autoritativa.
5. `ahora.getSummary.unreadNotifications` existe y no se renderiza.
6. Dos taxonomías de categorías (13 ids de UI vs 7 del contrato).
7. Sin badge/indicador en la navegación para OPIN o Esencias.

## SECURITY RISKS
1. **Contenido del mensaje dentro de la notificación** → se filtrará a pantalla de bloqueo cuando exista push.
2. UPDATE de columna completa en la fila propia (impacto bajo, impide certificar).
3. Doble inserción posible por falta de clave de idempotencia en productores.
4. (Legacy, no V2) `link` libre + `navigate()` = phishing desde cuenta admin comprometida.
5. Sin `push_subscriptions` no hay riesgo actual de fuga de endpoints; cuando exista, guardar hash del endpoint, no el endpoint.

## OWNER DECISIONS
1. **¿Qué se notifica?** Confirmar el conjunto P0 y quién más entra (respuestas de comentarios, reacciones, seguidores).
2. **¿Qué viaja en el push?** Contenido o sólo «tienes actividad» (recomendación: sólo actividad + intent).
3. **¿Preferencias por categoría o por canal?** El contrato propone ambas; hay que fijar los 7 grupos reales.
4. **¿Rechazo de solicitud notifica?** Hoy el contrato lo promete y el backend no lo produce.
5. **¿Eventos de contacto compartido entran al contrato?** Hoy el backend los emite y el contrato no los conoce.
6. **¿Retención de notificaciones?** No hay política; `expires_at` existe en el sustrato legacy y nadie la usa.
7. **¿Correo alguna vez?** Hoy está declarado `not_implemented`.
8. **¿Push es requisito para abrir el chat privado?** Si sí, es P0 de backend; si no, el centro in-app basta para el lanzamiento.
9. **¿Badge del sistema operativo?** Recuperable sin push (Web Badging API); decisión de producto.

## P0 MUST FIX
1. Productor para «alguien respondió mi OPIN» (prioridad nº1 del owner; **no existe ni en V1**).
2. Productor para Esencias (respuesta / like).
3. Proyección de lectura canónica + `markRead`/`markAllRead` acotados a `is_read`.
4. Fuente autoritativa de no leídas (operación de contrato o `unreadNotifications` renderizado).
5. Centro con fecha, categoría y **deep-link por `intent`**.
6. Preferencias: tabla, patch allowlist y **enforcement en entrega**.
7. Decisión y ejecución sobre contenido en push (privacidad).
8. Push completo (SW + suscripciones + VAPID + entrega + limpieza) **si** la decisión 8 es «sí».

## CAN WAIT
- Paginación del centro, borrado (`canRemove`), iconos por categoría.
- Eventos de álbum, revelado y sistema «ricos».
- Integración de notificaciones de estados 24 h, foro anónimo y rondas.
- Correo.
- Deduplicación fina y métricas de entrega.

---

# 14 · Veredicto

`V2_NOTIFICATIONS_END_TO_END_AUDIT_READY`

**No está listo, y el documento dice exactamente por qué.** Lo que existe es un contrato bien pensado y una pantalla honesta sobre un sustrato inexistente para V2. La UI no miente al usuario —eso es un logro real de la doctrina fail-closed— pero tampoco le entrega nada.

Los tres eventos que el owner marcó como P0 comparten el mismo hueco en tres grados distintos:
- **mensaje privado**: producto backend existe en el sustrato legacy, sin proyección ni certificación para V2;
- **solicitud/contacto**: igual, más un evento de rechazo que el contrato promete y el backend no produce;
- **respuesta a mi OPIN y a mi Esencia**: **no existe productor en ninguna parte**, ni siquiera en V1.

Ninguna funcionalidad se ha implementado. No se ha modificado ningún contrato, ningún archivo de V2, ningún SQL. No se ha consultado Production. Ninguna notificación real se ha emitido.

**Detenerse aquí.** No se abre ningún gap sin nueva instrucción del owner.
