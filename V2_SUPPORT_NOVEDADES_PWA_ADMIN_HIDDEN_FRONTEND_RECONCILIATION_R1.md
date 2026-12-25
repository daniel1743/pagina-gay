# V2_SUPPORT_NOVEDADES_PWA_ADMIN_HIDDEN_FRONTEND_RECONCILIATION_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 / UX / ACCESSIBILITY / ROUTING
**Fecha:** 2026-10-29
**Alcance:** reconciliación de cinco superficies — SOPORTE, NOVEDADES, PWA / INSTALL PROMPT, ADMIN / STAFF, `/sistema`.
**Modo:** sólo lectura del backend, del contrato y de Producción. Cero SQL, cero Supabase, cero Firebase, cero deploy.

---

## 0. Pre-flight (medido, no asumido)

| Dato | Valor |
|---|---|
| Rama | `integrar-cambios` |
| HEAD | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` — `fix(seo): restore visible hero and legacy-route text` |
| `CANONICAL_FRONTEND` | `v2-integration/approved` |
| `ROOT_SRC_LEGACY_NOT_TOUCHED` | `YES` — ninguna escritura fuera de `v2-integration/approved` |
| Contrato | `2.0.0-design.2`, `capabilitiesRevision = r7-design2-20261022.1`, `catalogGate = CLOSED_AF2_OWNER_CAPTURE_2026-10-20T21:39:55Z`, `remoteCertification = false` |
| Manifiesto medido | **102 operaciones, 0 con `available: true`** |
| Tramo de autoridad visual | `magic-approved.zip` (prototipo `chactivo-magic-ref`), no la carpeta «nuevo estilo» |
| Dev server | `http://127.0.0.1:4390` (tarea en segundo plano ya activa; no se reinició) |

**Dato que ordena las cinco superficies.** De las 102 operaciones del contrato **no existe ni una sola con prefijo `support.`**: soporte no está en el contrato canónico, vive en `src/proposals/support.ts` (propuesta de presentación, seis operaciones, adapter de producción que responde `BACKEND_NOT_READY`). Y de las 15 `NOT_NEEDED_V2` del manifiesto, **`adminPrototype`** cierra por sí sola la sección ADMIN. Con **0/102 disponibles**, además, todo `_app` queda detrás del gate de sesión: medido en §6 (s9, s10).

---

## 1. Método

- **Rutas reales del router**, no maquetas: el harness `src/review/` (`/__review`, plugin dev-only) monta `routeTree` con un router en memoria y sustituye sólo los ports.
- **`?deny=all`** (añadido en el gate anterior en `src/review/shims/capabilities.ts`) deja las 102 operaciones **tal cual el manifiesto real**: es el único modo de fotografiar el fail-closed verdadero en vez del mundo encendido del harness.
- **Rutas que el harness no puede fotografiar** (`/sistema`, `/admin`: el router en memoria fija una entrada) se capturan contra la **URL real** del dev server, y se comprueba además el **status HTTP** con `fetch`.
- Captura por CDP con `Emulation.setDeviceMetricsOverride` (390×844 y 1280×900) y espera de pintado real. `--window-size` de Chrome headless en Windows impone un viewport mínimo y miente.
- 12 PNG + 8 sondas de DOM + manifiesto/head/assets/status HTTP. Script reproducible: `evidence/support-novedades-pwa-admin-r1/capture.mjs`.

---

## 2. Tabla maestra

| SURFACE | ORIGINAL_STATE | CURRENT_STATE | EVIDENCE | BACKEND_DEPENDENCY | OWNER_DECISION | FRONTEND_ACTION | FINAL_CLASSIFICATION |
|---|---|---|---|---|---|---|---|
| `/soporte` (índice) | **No existía.** El prototipo no tenía superficie de soporte: el único canal era el correo escrito en el aviso de sanción del login (`Login.tsx:80`, `soporte@chatactivo.cl`) | Ruta real dentro de `_app`; sirve la superficie honesta (`SupportUnavailable`): título de estado, sin formulario, dos salidas | `s1-soporte-390.png`, `s2-soporte-1280.png`; sonda: `formField:false`, `mainButtons:[]`, `hrefs` incluyen `/normas-comunidad` y `/faq`, `docWidth==viewport==390` | `src/proposals/support.ts` — 6 operaciones, adapter de producción `BACKEND_NOT_READY`; **sin operaciones `support.*` en el contrato** | Ninguna para el placeholder | **Corregido**: la salida secundaria apuntaba a `/legal/seguridad` (documento vacío) y el texto afirmaba que ahí se podía «revisar el centro de seguridad»; ahora `/faq` (contenido publicado) y texto ajustado; las tres rutas comparten `src/components/v2/SupportUnavailable.tsx` | `PRESENT_BUT_INCOMPLETE` |
| `/soporte/nuevo` | No existía | Ruta real; mismo estado honesto; `validateSearch` acepta sólo `relacion` (referencia opaca de una denuncia) | `s3-soporte-nuevo-390.png`; `src/routes/_app/soporte/nuevo.tsx:6-9` | Íd. | Íd. | **Corregido** (comparte componente; salida `/faq`) | `PRESENT_BUT_INCOMPLETE` |
| `/soporte/$ticketId` | No existía | Ruta real; un enlace guardado a una solicitud no abre un hilo que el servidor no sirve | `s4-soporte-ticket-390.png`; `src/routes/_app/soporte/$ticketId.tsx:5-9` | Íd. | Íd. | **Corregido** (comparte componente; salida `/faq`) | `PRESENT_BUT_INCOMPLETE` |
| UI de soporte propuesta (historial, alta, hilo) | No existía | Construida y **no cableada**: `SupportHome`, `SupportTicketList`, `SupportNew`, `SupportThread` no tienen ni un importador fuera de tests | `grep "v2/Support'" src/` → sólo `src/test/support-tickets.test.tsx`; `Support.tsx:55-115`, `SupportNew.tsx`, `SupportThread.tsx` | `support.*` no está en el contrato; seis operaciones de propuesta | Si soporte entra en V2, decidir antes si estas pantallas son la base o se rehacen contra el contrato | Ninguna: **no se cablea nada**. Queda a la espera del canal | `HIDDEN` |
| Entrada «Ayuda y soporte» (menú de cuenta) | No existía | Presente; navega a `/soporte`, que es honesto y tiene salidas | `src/components/v2/layout/AppShell.tsx:67` | Íd. | — | Ninguna | `PRESENT_AND_VALID` |
| **Ayuda alcanzable sin elegibilidad** | — | **No alcanzable**: `_app` exige `status === 'eligible'`; a quien está atascado en la incorporación se le redirige a `/incorporacion` antes de ver soporte | `s5-soporte-sin-elegibilidad-390.png` — con `stage=photo`, `/soporte` pinta «Completa tu incorporación»; `src/routes/_app.tsx:4`, `EligibilityGate.tsx:61` | — | **Sí:** ¿el gate de elegibilidad (o la incorporación) debe ofrecer una salida de ayuda pública mientras no hay canal? Hoy no la tiene | Ninguna: añadir acciones al gate es diseño de producto, no un defecto comprobado | `OWNER_DECISION_REQUIRED` |
| Canal de contacto heredado (`soporte@chatactivo.cl`) | Existía en el prototipo, dentro del aviso de sanción del login | **Sin equivalente**: V2 no contiene ni un `mailto:` ni `soporte@` | `grep -rn "soporte@\|mailto:" v2-integration/approved/src/` → 0 resultados; prototipo `Login.tsx:80` | El estado de sanción no existe en el modelo de sesión de V2 (`models.ts:35` no tiene `suspended`) | **Sí:** ¿se publica un correo de contacto como respaldo mientras el canal de tickets no existe? Es una decisión de producto y de privacidad, no de UI | Ninguna: escribir un correo inventado sería peor que no tenerlo | `OWNER_DECISION_REQUIRED` |
| Enlaces a soporte desde `/perfil` y `/legal/*` | — | No existen: el único enlace es el del menú de cuenta | `grep -rn "soporte" src/routes/_app/perfil.tsx src/routes/legal/` → sin resultados | Íd. | — | Ninguna: enlazar más un placeholder fail-closed repartiría el callejón, no lo cerraría | `PRESENT_BUT_INCOMPLETE` |
| Harness de revisión · sección «Soporte» | Ocho entradas con estados `soporteRules/soporteList/soporteTicket/soporteEstado` | **Las ocho pintaban lo mismo**: ningún componente de soporte está montado, así que el revisor veía estados que no pueden existir | `src/review/screens.ts` (antes, líneas 45-53); los fixtures (`src/review/shims/support.ts`) siguen ahí pero nada los importa desde una ruta | — | — | **Corregido**: quedan las tres entradas reales, con etiqueta «no habilitado». El shim y sus fixtures se conservan a propósito para cuando exista canal | `HIDDEN` |
| NOVEDADES (panel de `/ahora`) | Existía: `<section>` «Novedades» con items compactos, vacío «No tienes novedades sin leer.» y «Ver todas» → `/notificaciones` (`Ahora.tsx:184-190`) | **No existe**: `/ahora` compone tres paneles —«Continuar donde ibas», «Disponibles ahora», «Salas con conversación»— y ninguno es Novedades | sonda s6: `h2 = [Continuar donde ibas, Disponibles ahora, Salas con conversación]`, `novedades:false`; `s6-ahora-390-contenido.png`, `s7-ahora-1280-contenido.png` | `ahora.getSummary` = `NOT_IMPLEMENTED_YET`; su campo `unreadNotifications` (`models.ts:191`) **no tiene consumidor en la UI** | El contrato B5 de `/ahora` fija siete filas y **no incluye novedades**: la consolidación ya está decidida | Ninguna: no se restaura el panel | `NOT_NEEDED_V2` |
| Centro de notificaciones + campana (destino de Novedades) | `/notificaciones` en el prototipo | `/notificaciones` real: lista, marcar leída, educación de permiso honesta («no hay entrega push hasta que el servicio esté certificado»); la campana sólo monta contador si `notifications.list` está certificada | `s8-notificaciones-390-contenido.png`; `src/routes/_app/notificaciones.tsx`; `NotificationOptIn.tsx:147-157` | `notifications.list/markRead` = `AVAILABLE_AFTER_BOUNDED_FIX` (`available:false`) | — | **Corregido (menor)**: comentario en portugués en `NotificationOptIn.tsx:160` | `PRESENT_AND_VALID` |
| PWA · núcleo instalable | **El prototipo no tenía nada**: sin manifiesto, sin iconos, sin service worker | Manifiesto real servido por el dev server, enlazado en el `<head>` SSR, con `theme-color`, `apple-touch-icon` y los dos iconos presentes | `manifest.webmanifest` → **200 `application/manifest+json`** (`start_url:/ahora`, `scope:/`, `display:standalone`, iconos 192/512); `head /` → `<link rel="manifest" href="/manifest.webmanifest"/>` + `<meta name="theme-color" content="#1560EF">`; `/icon-192.png`, `/icon-512.png`, `/apple-touch-icon.png` → **200**; `__root.tsx:80,88,89` | Ninguna: instalable sin backend | — | Ninguna | `PWA_CORE_PRESENT` |
| PWA · install prompt (`beforeinstallprompt`) | Existía en **V1 legacy** (`src/components/ui/PWAInstallBanner.jsx` e inline en `OpinFeedPage.jsx:164,347-361`); **nunca en el prototipo** | **No existe en V2** y no hay copy que lo prometa en ningún sitio | `grep -rni "instal\|pantalla de inicio\|beforeinstallprompt" src/` → sólo comentarios que niegan push/SW; `AGENTS.md`: «PWA scope is manifest-only installability» | — | Ya decidido por el repo (alcance manifest-only) | Ninguna: **no se inventa un install prompt** | `NOT_NEEDED_V2` |
| PWA · service worker / push | V1 legacy tenía `public/firebase-messaging-sw.js` | V2 no registra ningún SW ni tiene archivo SW | `grep -rn "serviceWorker\|sw.js\|registerSW\|vite-plugin-pwa" src/ scripts/ vite.config.* package.json` → 0; `public/` sin `sw.js` | `push.subscribe/unsubscribe/subscriptionStatus/delivery.serverOnly` = `NOT_IMPLEMENTED_YET` | — | Ninguna | `BACKEND_BLOCKED` |
| PWA · modo standalone en iOS | — | No se añade `apple-mobile-web-app-capable`; el manifiesto ya declara `display:standalone` | `__root.tsx:80-90` (sin ese meta) | — | **Sí:** activar ventana sin chrome en iOS es una decisión de producto, no un arreglo | Ninguna: se documenta y se deja como está | `OWNER_DECISION_REQUIRED` |
| ADMIN · `/admin` del prototipo | Existía: «Panel de moderación», cuatro pestañas (`reportes / tickets / salas / sistema`), montado bajo `RequireAuth` + `RequireModerator` con `userRole: 'member' \| 'moderator'` | **No existe en V2**: ni ruta, ni componente, ni operación | prototipo `Admin.tsx:19,37` y `App.tsx:41,62-64`; V2: `/admin` → **404** con salida `/` (`s12-404-admin-390.png`), sonda `moderation:false`; `seo-redirect-preservation.test.ts:313` lo menciona sólo como `Disallow:` de robots | El manifiesto lo cierra: `adminPrototype` = **`NOT_NEEDED_V2`** | Cerrado por manifiesto. El contrato Staff/Supervisor es de Agent 3 | **Ninguna**: no se desarrolla panel nuevo ni se asumen roles | `NOT_NEEDED_V2` |
| ADMIN · panel de V1 legacy | Existía y es grande: `AdminPage.jsx`, `AdminTicketsPage.jsx`, `AdminCleanup.jsx` + **25** componentes en `src/components/admin/` | No migrado; nada de V1 se importa en V2 | `ls src/components/admin/ \| wc -l` → 25; los tres `src/pages/Admin*.jsx` | Requiere `staff_memberships` y el contrato de Agent 3 | — | Ninguna: fuera de alcance por decisión | `REMOVED` |
| ADMIN · lado usuario (denuncias) | — | La UI de usuario no ofrece consola; `safety.report` / `safety.listOwnReports` siguen `AVAILABLE_AFTER_BOUNDED_FIX` con `available:false` | `capabilities.json` (2 filas `safety.*`) | Sin backend de moderación no hay a quién dirigir una denuncia | — | Ninguna | `BACKEND_BLOCKED` |
| `/sistema` | Existía en el prototipo **sólo con `internalGallery`**: galería interna de sistema de diseño (tokens, componentes, estados); con la bandera apagada la ruta no existe | **No existe en V2**: 404 con salida | prototipo `App.tsx:37-38,60`; V2 `/sistema` → **404**, `s1..s12` → `s11-404-sistema-390.png`, sonda `h1:["404"]`, salida `["/"]` | — | Ya decidido: la galería era interna y tras bandera | Ninguna: **no se restaura** | `NOT_NEEDED_V2` |
| `/sistema` · equivalente actual | — | El equivalente vivo es el **Visual Review Harness** (`/__review`, dev-only, import-map, sin ruta de producción) + los tokens en `src/styles.css` | `scripts/review-harness-plugin.ts:8-11`; `AGENTS.md` (harness dev-only); `src/styles.css` | — | — | Ninguna | `PRESENT_AND_VALID` |

---

## 3. Defectos corregidos (sólo los cinco tipos permitidos)

| # | Defecto comprobado | Tipo (§F) | Archivos | Corrección |
|---|---|---|---|---|
| FIX-01 | Las tres rutas de soporte ofrecían «Centro de seguridad» como salida, y el texto afirmaba que ahí se podía «revisar». `/legal/seguridad` sólo dice «Texto vigente en preparación»: una salida honesta llevaba a otro hueco | *copy que afirma funcionalidad inexistente* + *dead end* | `src/components/v2/SupportUnavailable.tsx` (nuevo), `src/routes/_app/soporte/{index,nuevo,$ticketId}.tsx` | Salida secundaria → `/faq` (10 preguntas publicadas, incluida «¿Cómo reporto comportamiento inapropiado?»); texto → «…las normas de la comunidad y las preguntas frecuentes»; las tres rutas comparten un componente para que no vuelvan a divergir |
| FIX-02 | `HiddenSurface` documentaba «No está en la nav», y `/soporte` **sí** está en el menú de cuenta | *estado falso* (documentación de contrato del componente) | `src/components/v2/HiddenSurface.tsx:4-10` | El comentario describe la realidad: fuera de la navegación principal, alcanzable a propósito desde el menú, y por eso debe ser honesta siempre |
| FIX-03 | Comentario en portugués en un repo íntegramente en español | *copy* | `src/components/v2/notifications/NotificationOptIn.tsx:160` | Traducido |
| FIX-04 | El harness indexaba 8 pantallas de soporte; **ninguna ruta monta** los componentes, así que las 6 que fingían estados (vacío, esperando usuario, cerrado, no existe…) pintaban todas el mismo placeholder: evidencia visual mentirosa | *estado falso* (tooling de evidencia) | `src/review/screens.ts` (sección «Soporte») | Quedan las 3 rutas reales, etiquetadas «no habilitado». `shims/support.ts` y sus fixtures se conservan a propósito |
| FIX-05 | Ningún test impedía que una salida de soporte volviera a apuntar a un documento vacío | guarda de regresión | `src/test/hidden-surfaces.test.tsx:37-39` + 1 test nuevo | Las tres filas esperan `['/normas-comunidad', '/faq']`; el test nuevo comprueba que ambos destinos **publican texto** y que `/legal/seguridad` no es salida |

Ninguna corrección tocó backend, contrato, SQL, Producción ni datos. Ninguna restaura una superficie retirada.

---

## 4. Lo que NO se hizo, y por qué

1. **No se cableó soporte.** `Support*.tsx` sigue sin importadores: sin canal certificado, montarlo convertiría un placeholder honesto en un formulario que termina en `BACKEND_NOT_READY`. Ver §2, fila `HIDDEN`.
2. **No se inventó backend ni correo de contacto.** `soporte@chatactivo.cl` existía en el prototipo; publicarlo hoy es una decisión de producto y privacidad (y en V2 no hay modelo de sanción que lo sitúe).
3. **No se tocó el gate de elegibilidad.** Que la única entrada de ayuda sea inalcanzable para quien está atascado en la incorporación es un hallazgo real (s5), pero la respuesta correcta es diseño de producto, no un enlace añadido por el agente.
4. **No se restauró Novedades** en `/ahora` (el contrato B5 no la incluye; se consolidó en `/notificaciones`), **ni `/admin`** (`adminPrototype = NOT_NEEDED_V2`), **ni `/sistema`** (galería interna tras bandera). Tampoco se construyó panel de staff: el contrato Staff/Supervisor es de Agent 3.
5. **No se añadió `apple-mobile-web-app-capable`.** El manifiesto ya declara `display:standalone`; forzar la ventana sin chrome en iOS cambia el comportamiento de la app instalada y no es un defecto comprobado.

**Observación sin acción** (cierre del inventario): `ahora.getSummary.unreadNotifications` (`models.ts:191`) no tiene consumidor en la UI desde que Novedades se retiró; es un brazo muerto del contrato, propiedad de ingeniería, no un defecto de frontend.

**Frontera con Agent 2/3.** El contrato de producto de moderación y staff ya está `READY` (`V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1`: cinco roles —`owner`, `admin`, `supervisor`, `moderator`, y **`support`**—, caso de seis estados, 7 decisiones `PENDING`), y su handoff exige `staff_memberships` antes de implementar. Este gate no lo duplica ni lo adelanta: sólo confirma que en el frontend de V2 **no existe hoy ninguna superficie de staff** que reconciliar.

---

## 5. Verificación

| Comprobación | Resultado |
|---|---|
| `tsgo --noEmit` | **limpio**, código de salida 0 |
| Tests relevantes — `hidden-surfaces`, `route-coverage`, `support-tickets` | **3 archivos / 50 tests PASS** |
| Suite completa | 1.ª pasada: **584/585**, 1 fallo en `essences.test.tsx` (doble clic en «Publicar» con la suite en paralelo — archivo no tocado por este gate). 2.ª pasada: **verde**. `essences.test.tsx` aislado: **9/9 PASS ×3** |
| Typecheck + tests tras las correcciones | sin cambios pendientes |

El fallo de `essences` es un flake de carga preexistente, no una regresión de este gate: los archivos que toca son `src/routes/_app/soporte/*`, `SupportUnavailable.tsx`, `HiddenSurface.tsx`, `NotificationOptIn.tsx` (un comentario), `review/screens.ts` y `test/hidden-surfaces.test.tsx`.

---

## 6. Evidencia visual y medidas

Directorio: `evidence/support-novedades-pwa-admin-r1/` (12 PNG + `capture.mjs` reproducible).

| Captura | Qué prueba |
|---|---|
| `s1-soporte-390`, `s2-soporte-1280` | Estado honesto, sin formulario, dos salidas reales; `docWidth == viewport == 390`, sin desbordamiento |
| `s3-soporte-nuevo-390`, `s4-soporte-ticket-390` | Las otras dos rutas sirven el mismo estado; ningún formulario enviable |
| `s5-soporte-sin-elegibilidad-390` | Con `stage=photo`, `/soporte` **no** se pinta: redirige a la incorporación («Completa tu incorporación») |
| `s6-ahora-390-contenido`, `s7-ahora-1280-contenido` | `/ahora` compone 3 paneles; **no hay Novedades** en 390 ni en 1280 |
| `s8-notificaciones-390-contenido` | El centro de notificaciones es el destino real de Novedades y es honesto sobre push |
| `s9-ahora-390-composicion-real`, `s10-notificaciones-390-composicion-real` | Con `deny=all` (manifiesto real, 0/102) ambas páginas quedan detrás del gate: «Necesitas una cuenta para entrar.» |
| `s11-404-sistema-390`, `s12-404-admin-390` | `/sistema` y `/admin` no existen; 404 **con salida** a `/`; sin ninguna traza de moderación |

Medidas fuera del DOM (misma ejecución): manifiesto **200** `application/manifest+json`; `<link rel="manifest">` y `theme-color` presentes en el HTML del servidor; los tres iconos **200**; `/sistema` y `/admin` → **404**.

---

## 7. Veredictos

- **`SUPPORT_FRONTEND_RECONCILED`**
- **`NOVEDADES_FRONTEND_CLASSIFIED`**
- **`PWA_FRONTEND_CLASSIFIED`**
- **`ADMIN_STAFF_FRONTEND_CLASSIFIED`**
- **`SISTEMA_FRONTEND_CLASSIFIED`**

Las cinco superficies están clasificadas con evidencia medida. Dos quedan con decisión del owner abierta — **ayuda alcanzable sin elegibilidad** y **correo de contacto de respaldo** — y una tercera, **standalone en iOS**, es una decisión de producto que no se toma aquí.

**STOP.** No se abre otro gate.
