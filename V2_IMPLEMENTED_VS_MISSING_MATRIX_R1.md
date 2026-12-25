# V2 · MATRIZ IMPLEMENTADO vs FALTANTE — R1

**Gate:** `V2_MASTER_IMPLEMENTATION_COVERAGE_AUDIT_R1` · **Modo:** READ_ONLY · **Fecha:** 2026-10-29
**Fuente primaria:** `v2-integration/capabilities.json` (102 features, `contractVersion 2.0.0-design.2`, rev `r7-design2-20261022.1`).

**Lectura obligatoria:** ninguna fila `AVAILABLE_AFTER_BOUNDED_FIX` está disponible. `available=false` y `evidence=null` en **todas**. La clasificación describe *cuánto falta*, no *si funciona*. Hoy funcionan **0**.

---

## 0 · Totales

| Clasificación | N | Significado operativo |
|---|---:|---|
| `CERTIFIED_AVAILABLE` | **0** | Ninguna operación puede ejecutarse en producción |
| `NOT_IMPLEMENTED_YET` | **34** | No existe sustrato; hay que construirlo |
| `AVAILABLE_AFTER_BOUNDED_FIX` | **53** | El sustrato existe; falta un arreglo acotado y certificación |
| `NOT_NEEDED_V2` | **15** | Fuera del MVP por decisión contractual |
| **Total** | **102** | — |

> **Delta medido:** la copia embebida en `approved/src/contracts/capabilities.json` certifica **2** (`photo.readBlurred`, `photo.readOriginal`). El contrato canónico certifica **0**. Ver contradicción §U-1 del informe maestro.

---

## 1 · REGLAS (3) — 0 / 3

| Operación | Clasificación | UI | Falta |
|---|---|---|---|
| `app.getAvailability` | NOT_IMPLEMENTED_YET | ✅ `useCapability` | Publicar disponibilidad versionada |
| `app.getRules` | NOT_IMPLEMENTED_YET | ✅ `WithRules` (envuelve **todas** las rutas) | **Blocker #1**: sin él no existe ni `/entrar` |
| `photo.getRules` | NOT_IMPLEMENTED_YET | ✅ `PhotoPipeline` | Reglas de foto |

## 2 · AUTH (6) — 0 / 6

| Operación | Clasificación | UI | Falta |
|---|---|---|---|
| `auth.getState` | AVAILABLE_AFTER_BOUNDED_FIX | ✅ `useApp` | Proveedor V2, callbacks y certificación de `Result` |
| `auth.signIn` / `signUp` / `signOut` | AVAILABLE_AFTER_BOUNDED_FIX | ✅ `AuthForms` | idem |
| `auth.requestRecovery` / `completeRecovery` | AVAILABLE_AFTER_BOUNDED_FIX | ✅ `recuperar`, `restablecer` | idem |

## 3 · ONBOARDING (3) — 0 / 3

| Operación | Clasificación | UI | Falta |
|---|---|---|---|
| `onboarding.getState` | NOT_IMPLEMENTED_YET | ✅ `incorporacion/index.tsx` | Requisitos protegidos + recibos |
| `onboarding.acceptPolicyAge` | NOT_IMPLEMENTED_YET | ✅ | idem |
| `onboarding.complete` | NOT_IMPLEMENTED_YET | ✅ `PhotoPipeline` | Elegibilidad atada a foto `ready` |

> **Hueco adicional no listado en el contrato:** no existe operación de aceptación de **normas** (T-B-07). El frontend la deja desactivada.

## 4 · PERFILES (3) — 0 / 3

| Operación | Clasificación | UI | Falta |
|---|---|---|---|
| `profile.getOwn` / `profile.get` / `profile.updateOwn` | AVAILABLE_AFTER_BOUNDED_FIX | ✅ `/perfil`, `/u/$personId`, `ProfileEditor` | Proyección segura, allowlist de columnas, `profile_visible`, bloques, foto |

## 5 · PERSONAS (1) — 0 / 1

| Operación | Clasificación | UI | Falta |
|---|---|---|---|
| `people.list` | NOT_IMPLEMENTED_YET | ✅ `/personas` | **Proyección de descubrimiento autorizada ausente** |

## 6 · AHORA (1) — 0 / 1

| Operación | Clasificación | UI | Falta |
|---|---|---|---|
| `ahora.getSummary` | NOT_IMPLEMENTED_YET | ✅ `/ahora` | Resumen por sección (**blocker #4**) |

## 7 · OPIN LIVE (14) — 0 / 14

Todas `AVAILABLE_AFTER_BOUNDED_FIX`. UI existe (`OpinActions`), **ruta oculta** (`HiddenSurface`).

`opin.list` · `opin.get` · `opin.create` · `opin.update` · `opin.setState` · `opin.remove` · `opin.listComments` · `opin.addComment` · `opin.removeComment` · `opin.setLike` · `opin.setReaction` · `opin.setFavorite` · `opin.listFavorites` · `opin.shareIntent`

**Falta común:** DTO/cuerpo, autor de servidor, grants/RLS, moderación, elegibilidad, foto y reglas.

## 8 · OPIN RESPUESTAS (1) — 0 / 1

| Operación | Clasificación | Falta |
|---|---|---|
| `opin.reply` | NOT_IMPLEMENTED_YET | FK padre del mismo post, preview segura, autorización |

## 9 · SOLICITUDES PRIVADAS (4) — 0 / 4

`requests.list` · `requests.send` · `requests.respond` · `requests.cancel` — todas `AVAILABLE_AFTER_BOUNDED_FIX`.
**Falta:** CHECK de rechazo, límites 300/500, transiciones, preferencias, carreras de par, DML directo y cancelación.

> QA certificó 55/55 dos veces (paquete preservado). **No está en el manifiesto canónico.**

## 10 · CHAT PRIVADO (6) — 0 / 6

`privateChat.list` · `open` · `getMessages` · `send` · `markDelivered` · `markRead` — `AVAILABLE_AFTER_BOUNDED_FIX`.
**Falta:** B01, bypass de consentimiento/`left_at`, `author_id`, predicado `ON CONFLICT`, idempotencia de payload.

## 11 · SALAS (3) — 0 / 3

`rooms.list` · `rooms.listMessages` · `rooms.send` — `AVAILABLE_AFTER_BOUNDED_FIX`.
**Falta:** políticas `PUBLIC true`, actor, audiencia, campos y elegibilidad.

## 12 · PRESENCIA (3) — 0 / 3

`presence.join` · `presence.heartbeat` · `presence.leave` — **NOT_IMPLEMENTED_YET**.
**Falta:** OR de políticas, fuga en lookup de preferencias, proyección de lease/heartbeat.
UI: `PresenceControls.tsx` muestra «se activará cuando el servicio esté certificado».

## 13 · NOTIFICACIONES (5) — 0 / 5

| Operación | Clasificación | Falta |
|---|---|---|
| `notifications.list` | AVAILABLE_AFTER_BOUNDED_FIX | FK a `users` legacy, productor público, UPDATE de columna completa, mapeo `is_read` |
| `notifications.markRead` | AVAILABLE_AFTER_BOUNDED_FIX | idem |
| `notifications.markAllRead` | AVAILABLE_AFTER_BOUNDED_FIX | FK a `profiles`, store único, UPDATE acotado |
| `notificationPreferences.read` | NOT_IMPLEMENTED_YET | Tabla por categoría, escritor, proyección |
| `notificationPreferences.update` | NOT_IMPLEMENTED_YET | Patch allowlist + enforcement en entrega |

## 14 · PREFERENCIAS (3) — 0 / 3

`preferences.get` · `updatePrivacy` · `updateTheme` — `AVAILABLE_AFTER_BOUNDED_FIX`.
**Falta:** allowlist de patch, persistencia confirmada, enforcement entre sesiones.

## 15 · SEGURIDAD (5) — 0 / 5

`safety.block` · `unblock` · `listBlocked` · `report` · `listOwnReports` — `AVAILABLE_AFTER_BOUNDED_FIX`.
**Falta:** efectos bilaterales atómicos, targets tipados, resúmenes seguros, sin exposición de notas.

## 16 · FOTO (12) — 0 / 12 canónico · 2 / 12 en `approved`

| Operación | Clasificación canónica | Clasificación `approved` | UI |
|---|---|---|---|
| `photo.beginUpload` | NOT_IMPLEMENTED_YET | NOT_IMPLEMENTED_YET | ✅ `PhotoPipeline` |
| `photo.upload` | NOT_IMPLEMENTED_YET | NOT_IMPLEMENTED_YET | ✅ |
| `photo.getOperation` | NOT_IMPLEMENTED_YET | NOT_IMPLEMENTED_YET | ✅ |
| `photo.activate` | NOT_IMPLEMENTED_YET | NOT_IMPLEMENTED_YET | ✅ |
| `photo.cancel` | NOT_IMPLEMENTED_YET | NOT_IMPLEMENTED_YET | ✅ |
| **`photo.readBlurred`** | NOT_IMPLEMENTED_YET | **CERTIFIED_AVAILABLE** | ✅ endpoint `/api/photo/blur` |
| `photo.requestReveal` | NOT_IMPLEMENTED_YET | NOT_IMPLEMENTED_YET | ✅ `RevealRequests` |
| `photo.listRevealRequests` | NOT_IMPLEMENTED_YET | NOT_IMPLEMENTED_YET | ✅ |
| `photo.respondReveal` | NOT_IMPLEMENTED_YET | NOT_IMPLEMENTED_YET | ✅ `RequestActions` |
| `photo.cancelReveal` | NOT_IMPLEMENTED_YET | NOT_IMPLEMENTED_YET | ✅ |
| `photo.revokeReveal` | NOT_IMPLEMENTED_YET | NOT_IMPLEMENTED_YET | ✅ |
| **`photo.readOriginal`** | NOT_IMPLEMENTED_YET | **CERTIFIED_AVAILABLE** | ✅ endpoint `/api/photo/original` |

**Nota:** aun certificadas, ambas lecturas devuelven `AUTH_REQUIRED` porque `setPhotoRuntimeAccessToken()` no tiene llamadores.

## 17 · ADICIONALES (9) — 0 / 9

| Operación | Clasificación | Falta |
|---|---|---|
| `opin.historical` | NOT_IMPLEMENTED_YET | `author_id NOT NULL`; sin origen protegido, snapshot, ledger, ejes de archivo ni import |
| `realtime.auth` | AVAILABLE_AFTER_BOUNDED_FIX | Proveedor V2, limpieza, cambio de sesión |
| `realtime.conversation` | AVAILABLE_AFTER_BOUNDED_FIX | B01, elegibilidad, consentimiento, permisos, reconexión |
| `realtime.room` | AVAILABLE_AFTER_BOUNDED_FIX | Políticas públicas |
| `realtime.notifications` | AVAILABLE_AFTER_BOUNDED_FIX | Proyección propia, FK, productor |
| `realtime.opin` | AVAILABLE_AFTER_BOUNDED_FIX | Audiencia, snapshot de autor |
| `realtime.presence` | AVAILABLE_AFTER_BOUNDED_FIX | Flags de privacidad, TTL, `in_private_with` |
| `realtime.requests` | NOT_IMPLEMENTED_YET | Canal aprobado de invalidación |
| `realtime.reveal` | NOT_IMPLEMENTED_YET | Entrega autorizada + invalidación por versión |

## 18 · EXCLUIDAS (15) — NOT_NEEDED_V2

`guest` · `firebaseRuntime` · `paidVerification` · `selfieDocument` · `forum` · `events` · `rewards` · `gaming` · `featuredAds` · `typing` · `deviceSessions` · `accountDeletion` · `personFavorites` · `personFollow` · `adminPrototype`

| Caso | Observación de auditoría |
|---|---|
| `accountDeletion` | **Contradice** `D-ACCDEL-01 = A + 7 días`. La UI muestra la fila deshabilitada. |
| `forum` | Existe en V1 y está desconectado. |
| `featuredAds` | **Activo en V1** (`FeaturedChannelsColumn` en `ChatPage.jsx`). |
| `events` | Módulo V1 effectively huérfano. |
| `personFavorites` / `personFollow` | Magic los muestra; el contrato los excluye. La UI los pinta como pendientes. |
| `adminPrototype` | El panel admin V1 sigue vivo en producción. |

## 19 · PUSH (4) — 0 / 4

`push.subscribe` · `push.unsubscribe` · `push.subscriptionStatus` · `push.delivery.serverOnly` — NOT_IMPLEMENTED_YET.
Sin service worker, sin VAPID privado, sin registro de suscripciones.

## 20 · ÁLBUM (1) — 0 / 1

`socialAlbum` — NOT_IMPLEMENTED_YET. DTOs y componentes existen como propuesta (`AlbumPanel.tsx`), con adaptador indisponible.

---

## 21 · RESUMEN: QUÉ EXISTE EN CADA CAPA

| Capa | Cuenta | % del total |
|---|---:|---:|
| Operación declarada en el contrato | 102 | 100 % |
| Con **UI** que la invoca | 87 | 85 % |
| Con **sustrato físico** (`AVAILABLE_AFTER_BOUNDED_FIX`) | 53 | 52 % |
| **Certificada** (contrato canónico) | 0 | 0 % |
| Certificada sólo en la copia de `approved` | 2 | 2 % |
| Excluida por contrato | 15 | 15 % |

**Conclusión de la matriz:** el producto está diseñado al 100 % de lo que el contrato declara, la UI cubre 85 %, el sustrato físico existe para la mitad y **la certificación es 0**. La distancia entre el 85 % de UI y el 0 % operativo es exactamente el trabajo de backend del switch.
