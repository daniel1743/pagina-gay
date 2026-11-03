# CHACTIVO — Auditoría de UX olvidada de V1 (R1)

**Estado:** `DESIGN/RESEARCH ONLY` · sin implementación, sin cambios en V1 ni V2, sin SQL, sin backend, sin Production, sin deploy, sin commit.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`.
**Brief:** `CHACTIVO_V1_FORGOTTEN_UX_FEATURES_AUDIT_R1`.
**Documento hermano:** `CHACTIVO_V1_FORGOTTEN_UX_FEATURES_INDEX_R1.md`.
**Auditoría previa de funcionalidades:** `CHACTIVO_V1_FORGOTTEN_FEATURES_AUDIT_R1.md` (F-01…F-26). Esta auditoría **no la repite**: mira las mismas superficies desde el ángulo de **UX, navegación e interacción**, y añade hallazgos `U-xx` que la anterior no cubría.

> V1 es **referencia histórica**, no fuente canónica de diseño. Aquí se recuperan **ideas de producto y comportamientos útiles**; no se copia código legacy ni se propone revivir UX mala por nostalgia.

---

## 1 · Alcance, método y límites

### 1.1 Qué se auditó

| Fuente V1 | Qué se leyó |
|---|---|
| Rutas | `src/App.jsx` completo (758 líneas, ~113 entradas de ruta, incluidos alias y redirects) |
| Navegación y shell | `layout/Header`, `AvatarMenu`, `Footer`, `LandingLayout`, `ChatBottomNav`, `ChatHeader`, `ChatSidebar` |
| Contextos y estado global | `PrivateChatContext`, `ThemeContext`, `OpinFiltersContext`, `AuthContext` |
| Pantallas | Lobby, Chat, Baúl, OPIN, Perfil, Auth, Premium, Admin, tickets, AnonymousChat/Forum, landings SEO |
| Componentes de interacción | modales, drawers, toasts, bottom sheets, banners, popovers, pickers |
| Hooks y servicios con efecto UX | `useChatScrollManager`, `useEngagementNudge`, `useGuestIdentity`, `useVersionChecker`, `notificationSounds`, `privateChatSafetyService`, `userStatus` |
| Plataforma | `index.html`, `manifest.json`, service worker, `public/` (avatares de estado, iconos, sitemaps) |
| Señales de muerte | grep de importadores, imports comentados, renders comentados, flags, `return null`, `.backup`/`.new` |

### 1.2 Cómo se contrastó con V2

El baseline V2 es **`v2-integration/approved`** (TanStack Start/Router, contratos `2.0.0-design.2`, fail-closed). Se leyó el árbol de 28 rutas, `AppShell`, las pantallas de `_app/**`, `ChatParts`, `views.tsx`, `SafetyActions`, `NotificationOptIn`, `AlbumPanel`, `ProfileEditor`, y el manifiesto `src/contracts/capabilities.json`.

No se ejecutó la aplicación V1: sus credenciales Firebase/Supabase no están disponibles en este entorno y el brief prohíbe backend/Production. **Todos los estados V1 son “aparentes”**, derivados de lectura estática. No se ejecutó V2 tampoco: el contraste es de código y contrato.

### 1.3 Niveles de evidencia

| Nivel | Significado |
|---|---|
| `EVIDENCE_CONFIRMED` | Se leyó el código que implementa la interacción y se verificó su punto de montaje o su ausencia con grep. |
| `INFERENCE_ONLY` | La conclusión se apoya en el nombre, el comentario o la estructura, sin verificar el flujo completo. Se marca explícitamente. |

Cada hallazgo indica su nivel. Una recomendación puede ser válida aunque la evidencia sea parcial; el nivel mide la **evidencia**, no el valor de la idea.

### 1.4 Límites declarados

- No se auditaron flujos que dependen de servicios externos (pagos, push real, correo, moderación) más allá de su superficie visible.
- No se evaluó contenido editorial (textos legales, copies de marketing) salvo cuando la pantalla entera es una función de producto.
- No se propone ninguna implementación. Las recomendaciones son de producto.

---

## 2 · Mapa de superficies V1

### 2.1 Rutas por familia

| Familia | Rutas representativas | Estado aparente |
|---|---|---|
| SEO / adquisición | `/`, `/chat-gay-chile`, `/chat-gay-santiago-centro`, `/argentina`, `/ar`, `/brasil`, `/br`, `/mexico`, `/mx`, `/mx/cdmx`, `/españa`, `/es`, `/es/madrid`, `/ar/buenos-aires`, `/br/sao-paulo`, `/global`, `/mas-30`, `/santiago`, `/hetero*` | ACTIVE (renderizan; muchas excluidas de indexación) |
| Acceso | `/auth` | ACTIVE |
| App registrada | `/home`, `/inicio`, `/lobby`, `/profile`, `/profile/:userId`, `/premium`, `/baul`, `/opin`, `/opin/new` | ACTIVE con flags y gates |
| Chat | `/chat/:roomId`, `/chat/conversas-libres` (aviso), `/chat/global`, `/chat/amistad`, `/chat/quedar-ya`, `/anonymous-chat`, `/thread/:threadId` | ACTIVE / aviso legacy / informativa |
| Foro | `/anonymous-forum`, `/foro-gay` → redirect a `/chat/principal` | ARCHIVED (redirect) |
| Soporte / admin | `/admin`, `/admin/tickets`, `/admin/tickets/:ticketId`, `/admin/cleanup`, `/normas-comunidad`, `/faq` | ACTIVE con rol |
| PWA / sistema | splash gate, aviso offline, actualizador de versión, `* → /chat/principal` | ACTIVE |

### 2.2 Chrome y navegación

| Superficie | Desktop | Mobile |
|---|---|---|
| `Header` | nav `Chat / OPIN (Baúl)`, campana, avatar, CTA «ENTRAR AL CHAT» para visitantes | oculto (`md:flex`); se usa la barra inferior |
| `AvatarMenu` | perfil, editar, cambiar foto, avisos, admin, cerrar sesión | mismo menú |
| `ChatBottomNav` | oculto (`lg:hidden`) | 4 acciones: `OPIN`, `Conecta`, `Canales`, `Chat` + badges |
| `ChatHeader` | título, ticker, mute, tema, notificaciones, avatar, menu | variantes responsive |
| `ChatSidebar` | salas + herramientas + presencia + Conecta | drawer con overlay |
| `Footer` | misión, visión, FAQ, legales, «Centro de Seguridad» | 1 columna |
| Ventanas privadas | hasta 3 flotantes, minimizables y arrastrables | pantalla completa |

### 2.3 Contraste V2 (resumen)

V2 tiene una navegación más simple y accesible: seis secciones (`Ahora`, `OPIN`, `Esencias`, `Chat`, `Personas`, `Perfil`), campana de notificaciones, menú de cuenta, `Ajustes` con `Privacidad / Notificaciones / Bloqueos / Apariencia`, y botón de tema. No tiene: ventanas privadas persistentes, hub unificado de conversaciones, badges de navegación, notificaciones accionables, push, toasts de privados, modo privacidad, invitados, PWA instalable con splash, aviso offline, actualizador de versión, temas personalizados, ni landings regionales. Tampoco tiene la capa de presencia de V1: columna de conectados, disponibilidad con caducidad, intenciones declaradas, oportunidades contextuales ni reacciones a mensajes. Y su perfil es más estrecho: nombre, ciudad y bio, sin rol, estado ni intereses.

---

## 3 · Hallazgos — navegación, shell y sesión

> Convención: cada tarjeta lleva los campos pedidos por el brief. `V1` usa `ACTIVE / PARTIAL / DEAD_CODE / UNKNOWN`; `V2` usa `EXISTS / PARTIAL / MISSING / REPLACED`.

### U-01 · Chats privados persistentes (hasta 3 ventanas simultáneas)

| Campo | Valor |
|---|---|
| Nombre funcional | Ventanas de chat privado persistentes, minimizables y arrastrables |
| Ruta / pantalla | Global, sobre cualquier ruta autenticada |
| Evidencia | `src/App.jsx:200-205` (provider + `GlobalPrivateChatWindow` fuera de las rutas), `src/contexts/PrivateChatContext.jsx:17-21` (`MAX_OPEN_PRIVATE_CHATS = 3`, `MAX_RECENT_PRIVATE_CHATS = 20`, TTL 48 h), `src/components/chat/GlobalPrivateChatWindow.jsx:30-69`, `src/components/chat/PrivateChatWindowV2.jsx:1913-1968` (burbuja minimizada), `:1671-1753` (posición arrastrable persistida) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Mantenía hasta tres conversaciones privadas montadas al navegar entre secciones. Cada una podía minimizarse a una burbuja con avatar, último mensaje y presencia; la posición de la burbuja se guardaba por chat. Sólo se cerraba explícitamente. |
| Interacción principal | Abrir desde una notificación, invitación o lista; minimizar / restaurar / arrastrar / cerrar; el historial reciente se conserva y los chats descartados se ocultan 48 h. |
| Mobile / desktop | Desktop: ventanas apiladas a la derecha (+392 px por ventana). Mobile: pantalla completa, con offsets de seguridad sobre la barra inferior. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — V2 tiene `/chat/privados` y `/chat/privados/$threadId` como páginas; salir del hilo lo desmonta. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es el patrón que hace que un chat se sienta “de mensajería” y no “de foro”: la conversación no se pierde al mirar OPIN o Personas. V2 ya tiene el contrato de conversaciones y recepits; lo que falta es la **persistencia de superficie**, no el dato. Es recuperable sin copiar la implementación V1.

**Riesgo de nostalgia.** Tres ventanas en mobile pueden tapar la app. En V2 conviene una sola ventana persistente en mobile y varias en desktop, o un dock de conversaciones.

---

### U-02 · «Conecta»: bandeja unificada de conversaciones y personas

| Campo | Valor |
|---|---|
| Nombre funcional | Hub móvil que reúne solicitudes pendientes, chats abiertos, historial y sugerencias |
| Ruta / pantalla | `ChatBottomNav` → bottom sheet «Conecta» (mobile) |
| Evidencia | `src/components/chat/ChatBottomNav.jsx:720-1058` (sheet, búsqueda, tabs `Chats / Sugeridos`), `:317-327` (badge = pendientes + no leídos, tope 99), `:373-401` (pulso de atención cada 16 s), `:861-1053` (historial, «Recurrentes para ti», «En ${comuna} ahora», «También podría interesarte») · `EVIDENCE_CONFIRMED` |
| Qué hacía | Una sola superficie, a un toque desde cualquier pantalla, con: solicitudes pendientes con Aceptar / Rechazar; historial de chats con no leídos y borrado; búsqueda de conversaciones o personas; sugerencias ordenadas por comuna, rol y recurrencia. |
| Interacción principal | Tap en la pestaña `Conecta`; tabs, búsqueda, aceptar/rechazar, abrir chat, borrar conversación. |
| Mobile / desktop | Diseñado para mobile (`lg:hidden`, `max-w-md`, `max-h-[68vh]`). En desktop el equivalente es la columna lateral de chat. |
| Estado V1 | `ACTIVE` en la página de chat; `PARTIAL` en los layouts que montan la barra sin props. |
| Equivalente V2 | `PARTIAL` — existen `/chat/privados`, `/chat/solicitudes` y `/chat/salas` como páginas separadas; no hay bandeja única, ni badge combinado, ni sugerencias dentro del hub. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es la diferencia entre “tengo que acordarme de tres pantallas” y “todo lo que me espera está en un sitio”. V2 ya tiene las tres listas y la acción de aceptar; el patrón que falta es **agregarlas y darles un solo indicador**.

**Riesgo de nostalgia.** El sheet de V1 mezcla demasiadas cosas y usa tres tabs; en V2 conviene una sola lista con secciones, no un sheet de 300 líneas. Se recupera la **idea de bandeja**, no la composición.

---

### U-03 · Badges de actividad y pulso de atención en la navegación

| Campo | Valor |
|---|---|
| Nombre funcional | Contadores de pendientes/no leídos sobre la navegación, con animación de atención |
| Ruta / pantalla | `ChatBottomNav`, `NotificationBell`, icono de app PWA |
| Evidencia | `src/components/chat/ChatBottomNav.jsx:1081-1087` (badge `Math.min(99, pendientes + no leídos)`), `:1068` (pulso en `Conecta`), `:373-401` (pulso 2,2 s cada 16 s); `src/components/notifications/NotificationBell.jsx:152-161` (`updateAppBadge`) · `EVIDENCE_CONFIRMED` |
| Qué hacía | El badge de `Conecta` sumaba solicitudes y mensajes no leídos; cambiaba de color según el tipo; la pestaña pulsaba si había algo pendiente. La campana actualizaba también el badge del icono de la app. |
| Interacción principal | Pasivo; el pulso desaparece al abrir la bandeja. |
| Mobile / desktop | Mobile (barra inferior) y app instalada (badge del sistema). |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL` — hay badge en la campana y contadores por conversación en `/chat/privados`, pero la navegación principal no muestra pendientes. |
| Valor | `MEDIUM` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** El usuario que está en OPIN no sabe que tiene una solicitud esperando. Es un patrón barato: el dato ya existe en el contrato (`requests.list`, `privateChat.list`, `notifications.list`).

**Riesgo de nostalgia.** El pulso permanente es ansiedad; V2 debería usar como máximo un punto estático y reservar la animación para el primer aviso.

---

### U-04 · Centro de notificaciones accionable

| Campo | Valor |
|---|---|
| Nombre funcional | Panel de notificaciones con contador, “marcar todas”, detalle y “Ir al enlace” |
| Ruta / pantalla | `Header` → `SystemNotificationsPanel`; `NotificationBell` en chat |
| Evidencia | `src/components/notifications/SystemNotificationsPanel.jsx:210-218` («Marcar todas como leídas»), `:223-243` (tarjeta de permiso push), `:329-403` (detalle + «Ir al enlace»), `:39` (sólo registrados) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Panel flotante con no leídos, prioridad visual por tipo, acción masiva de lectura, detalle por ítem y enlace directo a la superficie implicada (OPIN, solicitud, perfil). |
| Interacción principal | Abrir campana, leer, marcar todas, abrir detalle, navegar al contexto. |
| Mobile / desktop | Panel flotante `top-16 right-4 w-96`, adaptado a `max-w-[calc(100vw-2rem)]`. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL` — `/notificaciones` lista y marca leídas de una en una; no hay «marcar todas» cableado (`notifications.markAllRead` está declarada y sin uso), ni enlace al contexto, ni panel flotante. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Una notificación sin destino obliga a buscar a mano. El contrato V2 ya trae `NotificationVM.intent` y eventos tipados; el enlace es una traducción de `intent` a ruta, no un backend nuevo.

**Riesgo de nostalgia.** V1 tenía dos sistemas de campana en paralelo (Header y ChatHeader). En V2 debe haber uno solo.

---

### U-05 · Opt-in de push por intereses

| Campo | Valor |
|---|---|
| Nombre funcional | Activación de notificaciones push + seis intereses conmutables |
| Ruta / pantalla | `AvatarMenu` → «Ajustes de notificaciones» |
| Evidencia | `src/components/layout/AvatarMenu.jsx:61-68` (`INTEREST_OPTIONS`: más personas conectadas, actividad de sala, mensajes directos, visitas al perfil, comentarios OPIN, visitas a la tarjeta Baúl), `:473-531` (diálogo + switches + permiso push) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Pedía permiso push en el momento en que el usuario elegía qué quería recibir, no al entrar. Los seis intereses se guardaban por usuario y se podían apagar por separado. |
| Interacción principal | Diálogo con un botón de activación y seis switches; bloqueo con aviso de registro para invitados. |
| Mobile / desktop | Diálogo `sm:max-w-[460px]`. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL` — `notificationPreferences.*` existe en el contrato y `Notificaciones` tiene un `NotificationOptIn`, pero push no está disponible (`push.*` sin transporte) y no hay intereses granulares. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` (cuando el backend de push esté certificado) |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** El patrón “primero elijo qué me interesa, después concedo el permiso” convierte mejor que el banner genérico. V2 ya tiene siete categorías de notificación; la granularidad de intereses es una decisión de producto, no de infraestructura.

**Riesgo de nostalgia.** Seis switches con nombres de crecimiento (“más personas conectadas”) pueden ser spam disfrazado. En V2 deben mapearse a las categorías reales del contrato, no a objetivos de engagement.

---

### U-06 · Avisos de chat privado no intrusivos

| Campo | Valor |
|---|---|
| Nombre funcional | Toast de invitación con cuenta atrás y toast de mensaje directo que no abre el chat solo |
| Ruta / pantalla | Global, sobre la página de chat |
| Evidencia | `src/components/chat/PrivateChatInviteToast.jsx:19-25,44-53` («te ha invitado a un chat privado», Aceptar / Declinar, cierre a 10 s, barra de cuenta atrás, variante grupal); `src/components/chat/PrivateChatDirectMessageToast.jsx:7,15,33` (4,2 s, «Queda disponible en Conecta. Solo se abre si haces clic.») · `EVIDENCE_CONFIRMED` |
| Qué hacía | Avisaba de una invitación o de un mensaje privado sin secuestrar la pantalla. El mensaje directo **no abría** la conversación; sólo ofrecía «Abrir» o «Ahora no». |
| Interacción principal | Toast con acción; aceptar, declinar, abrir, descartar; auto-cierre. |
| Mobile / desktop | `bottom-[4.8rem] sm:bottom-6` para no chocar con la barra inferior. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — sin transporte realtime/push, V2 sólo descubre mensajes al entrar a la lista. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es una decisión de **consentimiento de atención**: el aviso informa, no interrumpe. Encaja con el principio de V2 de no inventar actividad ni forzar flujos.

**Riesgo de nostalgia.** Dos toasts distintos con temporizadores propios pueden solaparse. En V2 conviene una cola única con prioridad.

---

### U-07 · Modo privacidad / ocultar chat

| Campo | Valor |
|---|---|
| Nombre funcional | Pantalla de privacidad que tapa el chat al instante |
| Ruta / pantalla | `ChatHeader` (grupo visible sólo en XL) → `ScreenSaver` |
| Evidencia | `src/pages/ChatPage.jsx:7905` (`onSimulate`), `:8488-8490` (render condicional); `src/components/chat/ScreenSaver.jsx:36-82` (reloj, fecha, «Toca la pantalla o presiona VOLVER para continuar») · `EVIDENCE_CONFIRMED` |
| Qué hacía | Cubría toda la pantalla con un reloj y una fecha; cualquier clic o «VOLVER» devolvía al chat. Servía para ocultar conversaciones de miradas cercanas. |
| Interacción principal | Un clic para activar, un clic para volver. Sin estado persistente. |
| Mobile / desktop | Sólo desktop XL (`hidden xl:flex`); en mobile no había entrada. |
| Estado V1 | `PARTIAL` |
| Equivalente V2 | `MISSING` |
| Valor | `MEDIUM` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** En una app de chat gay, el “modo discreto” es una función de seguridad física, no un adorno. V1 la tenía escondida en desktop; la idea merece existir en mobile con una entrada clara (y, idealmente, un gesto o atajo).

**Riesgo de nostalgia.** El reloj a pantalla completa es un patrón de 2010. En V2 basta una cortina neutra con la marca y un botón de volver; no hace falta simular un salvapantallas.

---

### U-08 · «En privado ahora»: presencia de conversaciones privadas

| Campo | Valor |
|---|---|
| Nombre funcional | Franja que muestra quién está en un chat privado en ese momento |
| Ruta / pantalla | `ChatPage`, sobre la sala |
| Evidencia | `src/pages/ChatPage.jsx:7947-8005` (`Conecta activo`, `En privado ahora`, contador, chips, pin/ocultar, cierre) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Mostraba durante unos segundos una franja con las personas actualmente en privado; se podía fijar o cerrar. Al tocar un chip se abría el perfil/acciones. |
| Interacción principal | Pasivo + pin, chip, cerrar. |
| Mobile / desktop | Chips con scroll horizontal; etiqueta oculta en `<sm`. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — V2 tiene presencia (`online / recent / offline / hidden`) pero no expone “quién está en privado”. |
| Valor | `MEDIUM` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es una señal social ambigua: puede leerse como “hay conversación” o como vigilancia. V1 la mostraba sin explicar el consentimiento. Antes de recuperarla, el owner debe decidir si “estar en privado” es un dato público, y con qué opt-out.

**Riesgo de nostalgia.** Alta. No recuperar sin una regla de privacidad explícita; V2 ya tiene `showOnlineStatus` y `hiddenFromDiscovery` como precedentes.

---

### U-09 · Identidad de invitado y onboarding progresivo

| Campo | Valor |
|---|---|
| Nombre funcional | Invitado persistente con apodo, edad, rol, comuna y aceptación de normas; conversión posterior a cuenta |
| Ruta / pantalla | `ChatPage` → `GuestUsernameModal`; `AvatarMenu` → «Cambiar nombre» |
| Evidencia | `src/components/auth/GuestUsernameModal.jsx:19-40` (10 avatares, rol, comuna), `:225-245` (persistencia de edad, normas, política y contexto SEO); `src/hooks/useGuestIdentity.js` (crear/actualizar identidad, `linkGuestToFirebase`, migración); `src/components/layout/AvatarMenu.jsx:417-459` (cambio de nombre), `:199-243` (upsell a registro); `src/components/chat/GuestBanner.jsx:6-33` (banner, 0 importadores) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Permitía entrar y escribir sin cuenta, con una identidad local persistente. El onboarding pedía apodo, edad, rol, comuna y aceptación de normas **sólo al intentar escribir**. Después, cada acción de perfil ofrecía crear cuenta y migrar los datos. |
| Interacción principal | Modal de onboarding, edición de apodo, avisos de conversión con acción. |
| Mobile / desktop | Diálogo; banner con copy extra en `sm`. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` por contrato — `guest` está en el manifiesto como `available:false`, `UNSUPPORTED excluded`. V2 exige cuenta y pasa por `/incorporacion`. |
| Valor | `HIGH` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** El invitado es el embudo de adquisición de V1: elimina la fricción antes de la primera conversación. V2 lo excluyó deliberadamente (consentimiento, edad, moderación). Recuperarlo no es una tarea de UI: es una decisión de producto, legal y de moderación.

**Riesgo de nostalgia.** V1 recargaba la página para aplicar el cambio de nombre y guardaba la verificación de edad en `localStorage` por apodo. Eso no se copia.

---

### U-10 · PWA: instalación, splash y badge de aplicación

| Campo | Valor |
|---|---|
| Nombre funcional | Instalar Chactivo como app, splash de marca y badge en el icono |
| Ruta / pantalla | `PWAInstallBanner` en `/home`; splash global en modo standalone; `NotificationBell` |
| Evidencia | `src/components/ui/PWAInstallBanner.jsx:18-118` (espera `beforeinstallprompt`, «Instalar Ahora», «Después», oculta si está instalada o descartada, muestra pendientes); `src/App.jsx:722-751` (splash sólo en PWA, una vez por sesión, `splashShown`); `src/components/pwa/PWASplashScreen.jsx:19-44`; `src/components/notifications/NotificationBell.jsx:152-161` (`updateAppBadge`) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Ofrecía instalar la app tras 3 s de `beforeinstallprompt`; mostraba splash de marca 2,5 s; actualizaba el badge del icono con pendientes. |
| Interacción principal | Instalar / después; pasivo para splash y badge. |
| Mobile / desktop | Banner flotante abajo; splash a pantalla completa. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL` — V2 tiene `manifest.webmanifest`, iconos y `apple-touch-icon`, pero no hay prompt de instalación, splash ni badge de app. |
| Valor | `MEDIUM` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** La instalación es retención barata y el badge es el único canal de re-engagement fuera de la pestaña. V2 ya es una PWA instalable; falta la capa de invitación.

**Riesgo de nostalgia.** Un splash de 2,5 s es un peaje. En V2 conviene splash nativo del sistema o uno mínimo, y nunca bloquear la primera ruta.

---

### U-11 · Actualización de versión con recarga automática

| Campo | Valor |
|---|---|
| Nombre funcional | Verificador de `/version.json` que limpia caché y recarga la app |
| Ruta / pantalla | Global |
| Evidencia | `src/App.jsx:717-720` (`useVersionChecker({ checkInterval: 60000, autoReload: true })`); `src/hooks/useVersionChecker.js:16-21`; `src/utils/versionChecker.js:303-313,357-359` (limpia localStorage, IndexedDB, caches, desregistra SW y hace `location.replace`) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Cada 60 s, al recuperar foco o red, comparaba la versión; si cambiaba, borraba almacenamiento y recargaba sin preguntar. |
| Interacción principal | Automática, sin diálogo. |
| Mobile / desktop | Ambos. |
| Estado V1 | `ACTIVE` en producción; desactivado en DEV. |
| Equivalente V2 | `MISSING` — no hay verificador de versión. |
| Valor | `MEDIUM` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Sin actualización, los clientes con un chunk viejo ven errores hasta que recargan a mano. Pero la versión V1 **borraba datos locales** sin avisar: es exactamente el tipo de UX que no se debe recuperar.

**Riesgo de nostalgia.** Alto. En V2: detectar versión, mostrar «Hay una versión nueva · Actualizar», y no tocar almacenamiento salvo necesidad demostrada.

---

### U-12 · Tema personalizado por usuario (colores y tipografía)

| Campo | Valor |
|---|---|
| Nombre funcional | Paletas y fuentes por usuario, aplicadas globalmente |
| Ruta / pantalla | `MainLayout` / `OpinLayout`; «Tienda y Ajustes Premium» (inalcanzable) |
| Evidencia | `src/App.jsx:122-129,175-182` (inyecta `user.theme.colors` y `user.theme.font` en `:root` y `body`); `src/components/lobby/AjustesModal.jsx:42,115-128` (paletas, fuentes, frases rápidas, avatares); `src/pages/LobbyPage.jsx:148-165` (la tarjeta se intercepta como «Próximamente» y el modal nunca se abre) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Inyectaba variables CSS y una fuente por usuario en todos los layouts. La UI para elegirlas existía pero estaba desconectada; el modal se anunciaba como «Próximamente». |
| Interacción principal | Habría sido un diálogo con tabs; en la práctica, sin entrada viva. |
| Mobile / desktop | Ambos. |
| Estado V1 | `PARTIAL` |
| Equivalente V2 | `PARTIAL` — sólo hay tema claro/oscuro de dispositivo; `preferences.updateTheme` está declarado y sin uso. |
| Valor | `MEDIUM` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** La personalización es una palanca de pertenencia, pero también un riesgo de contraste y de coherencia de marca. V2 está en plena decisión de tokens de contraste (OWNER_DECISION_REQUIRED): abrir colores arbitrarios antes de cerrar esa base sería contraproducente.

**Riesgo de nostalgia.** Alto. Recuperar sólo si el owner quiere un sistema de temas **acotado** (2–3 paletas aprobadas), no CSS libre por usuario.

---

## 4 · Hallazgos — chat y mensajería

V1 tenía una capa de **calidad de conversación** que V2 no ha recuperado: compositor con emoji e imagen, ayuda al primer mensaje, scroll inteligente, sonidos, chats grupales y un filtro de seguridad que bloquea el intercambio de contacto en las primeras conversaciones. Algunas piezas dependen de backend o de contrato; otras son sólo UI.

### U-13 · Compositor rico: emoji reciente e imagen

| Campo | Valor |
|---|---|
| Nombre funcional | Selector de emoji con recientes + envío de imágenes comprimidas |
| Ruta / pantalla | Sala de chat (`ChatInput`) |
| Evidencia | `src/components/chat/ChatInput.jsx:6,23` (picker lazy), `:55,614-626,798-805` (16 emojis recientes en localStorage), `:1050-1127` (compresión, límite 140 KB, subida y mensaje `kind: 'image'`), `:1091` (aviso HEIC/GIF), `:1754-1768` (input de archivo) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Insertaba emojis desde un picker y recordaba los últimos 16; permitía adjuntar una imagen, comprimirla en cliente y enviarla como mensaje de imagen con aviso de normas. |
| Interacción principal | Botón de emoji, selección; botón de imagen, selector de archivo, previsualización y envío. |
| Mobile / desktop | Ambos; el picker se adapta y se cierra con Escape. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — el compositor V2 (`ChatParts.tsx:60-90`) sólo tiene texto y `replyToMessageId`; las fotos del contrato son de perfil, no de mensaje. |
| Valor | `MEDIUM` |
| Recomendación | `RECOVER` (emojis primero; imágenes cuando exista puerto de media de chat) |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** El emoji es lenguaje base de chat; su ausencia hace que V2 se sienta más rígido que V1. Los recientes son un detalle de retención barato.

**Riesgo de nostalgia.** La subida de imágenes en salas públicas es un vector de moderación y de coste. No recuperar el pipeline de Supabase; si se hace, con moderación y cuota.

---

### U-14 · Entrenador de primer mensaje («Antes de enviar»)

| Campo | Valor |
|---|---|
| Nombre funcional | Ayuda contextual que puntúa la calidad del primer mensaje y ofrece plantillas |
| Ruta / pantalla | Sala de chat (`ChatInput`) |
| Evidencia | `src/components/chat/ChatInput.jsx:92-115` (chips `Tengo lugar`, `Sin lugar`, `Me muevo`, `Ahora`), `:117-140` (patrones de baja señal: «hola», «alguien», «activo»…), `:311-340` (checklist de 4 señales y resumen), `:1390-1475` («Cómo hablar aquí», ejemplo, chips de rol y plantillas), `:1520-1605` (rescate «Ese mensaje todavía se pierde en la sala», mejorar o enviar igual) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Antes de enviar, mostraba un checklist de contexto (rol, comuna, lugar, intención), chips para completarlo y un botón «Usar ejemplo útil». Si el mensaje era genérico, ofrecía un rescate no bloqueante con «Mejorar mensaje» o enviar de todos modos. También explicaba «Cómo hablar aquí» al entrar. |
| Interacción principal | Chips que insertan fragmentos, contador 0/4, ejemplo, rescate con dos salidas; se descarta por sesión. |
| Mobile / desktop | Ambos; el panel se colapsa sobre el compositor. |
| Estado V1 | `ACTIVE` en salas no-hetero; excluido explícitamente del contexto hetero (`:239`). |
| Equivalente V2 | `MISSING` — V2 tiene un compositor plano; el asistente existe en otra superficie y no interviene en el mensaje. |
| Valor | `HIGH` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es la función de producto más interesante del chat V1: ataca el problema real de las salas (mensajes de dos palabras que no reciben respuesta) sin inventar actividad ni bloquear al usuario. Sube la tasa de respuesta y enseña el código de la comunidad.

**Riesgo de nostalgia.** Las señales «rol / comuna / lugar» son específicas del cruising y pueden sentirse coercitivas o excluyentes. En V2 debe reformularse como **contexto opcional** («cuenta a qué vienes», «qué te interesa») y nunca impedir el envío.

---

### U-15 · Scroll inteligente e indicador de mensajes nuevos

| Campo | Valor |
|---|---|
| Nombre funcional | Auto-scroll sólo si estás al final; pausa al escribir o seleccionar; contador de no leídos |
| Ruta / pantalla | Sala de chat |
| Evidencia | `src/hooks/useChatScrollManager.js:6-8` (comportamiento inspirado en Discord/Slack), `:45-46` (`AUTO_FOLLOW`, `PAUSED_USER`, `PAUSED_INPUT`, `PAUSED_SELECTION`, `unreadCount`), `:116-130` (restauración de ancla); montado en `src/pages/ChatPage.jsx:3920` · `EVIDENCE_CONFIRMED` |
| Qué hacía | Mantenía el hilo abajo mientras el usuario leía; si subía a leer, dejaba de arrastrarlo, contaba los mensajes nuevos y permitía volver al final sin perder la posición. |
| Interacción principal | Pasivo + botón/gesto de «volver abajo» cuando hay nuevos. |
| Mobile / desktop | Ambos. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — el hilo V2 no tiene lógica de scroll ni contador de nuevos. |
| Valor | `MEDIUM` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Sin esto, un chat activo te expulsa del mensaje que estabas leyendo. Es una regresión perceptible para cualquiera que use V1 y V2 el mismo día.

---

### U-16 · Sonidos de notificación con agrupación y silencio

| Campo | Valor |
|---|---|
| Nombre funcional | Tonos para enviar, recibir, entrada y desconexión; agrupación de ráfagas; mute persistente |
| Ruta / pantalla | Chat y ventanas privadas; control en `ChatHeader` |
| Evidencia | `src/services/notificationSounds.js:6-13` (cuatro tonos), `:26` (ventana de agrupación de 2 s), `:60-95` (mute en localStorage), `:108-127` (reproducir y agrupar); `src/components/chat/ChatHeader.jsx:36,66` (toggle) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Daba feedback sonoro discreto y agrupaba ráfagas de mensajes en un solo sonido; el silencio se recordaba entre sesiones. |
| Interacción principal | Icono de silencio en el header del chat. |
| Mobile / desktop | Ambos; el control se oculta en `<sm`. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` |
| Valor | `MEDIUM` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** El sonido es parte de la sensación de “app viva”. Pero V1 lo activaba por defecto y dependía de WebAudio tras el primer clic.

**Riesgo de nostalgia.** En V2 debe ser **opt-in**, respetar `prefers-reduced-motion`/silencio del sistema y no sonar en segundo plano sin permiso.

---

### U-17 · Chats privados grupales

| Campo | Valor |
|---|---|
| Nombre funcional | Conversación privada de más de dos participantes |
| Ruta / pantalla | Ventana privada; invitación grupal |
| Evidencia | `src/components/chat/PrivateChatWindowV2.jsx:322` (`isGroupChat = chatParticipants.length > 2`), `:331` (título grupal), `:783` (el contacto sólo se comparte en 1:1); `src/components/chat/PrivateChatInviteToast.jsx` (variante grupal) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Permitía que una conversación privada tuviera más de dos participantes, con título propio y reglas de contacto distintas. |
| Interacción principal | Invitar, aceptar, conversar en grupo. |
| Mobile / desktop | Ventana completa en mobile; flotante en desktop. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — el contrato V2 modela `PrivateConversationVM` con un único `counterparty` (`src/contracts/models.ts:98`); no hay grupo. |
| Valor | `MEDIUM` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Los grupos son una palanca de retención y de eventos, pero multiplican moderación y consentimiento. No es una decisión de frontend: exige contrato y backend.

---

### U-18 · Filtro de seguridad en las primeras conversaciones privadas

| Campo | Valor |
|---|---|
| Nombre funcional | Bloqueo de teléfonos, correos, links y handles antes de que la conversación madure |
| Ruta / pantalla | Mensajes privados 1:1 |
| Evidencia | `src/services/privateChatSafetyService.js:1` (mensaje literal: «Por seguridad, todavía no pueden compartir telefonos, redes ni links en este chat. Primero conversen un poco dentro de Chactivo.»), `:12` (regex de teléfono, email, link y handle); aplicación en `src/services/socialService.js:211-226` (`detectPrivateChatExternalContact` + `evaluatePrivateChatContactGate`), con telemetría de riesgo en `contactSafetyTelemetryService` · `EVIDENCE_CONFIRMED` |
| Qué hacía | Detectaba intentos de sacar la conversación de la app en chats recientes y los bloqueaba con un mensaje educativo; se desbloqueaba tras suficiente conversación o por consentimiento. |
| Interacción principal | El envío falla con explicación; no hay formulario. |
| Mobile / desktop | Ambos. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — V2 tiene denuncia y bloqueo, pero no filtra el contenido saliente. |
| Valor | `HIGH` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es una protección **proactiva** contra estafa, suplantación y fuga de menores, justo en el momento de máximo riesgo (primer contacto). V2 es fail-closed y consent-first, pero deja esa ventana abierta.

**Riesgo de nostalgia.** La implementación V1 es heurística y puede dar falsos positivos (números, enlaces legítimos). En V2 debe ser un aviso o una retención suave, no un muro silencioso, y con revisión humana.

---

### U-19 · Compartir contacto con consentimiento explícito

| Campo | Valor |
|---|---|
| Nombre funcional | Solicitud y revelado de teléfono entre dos personas, con expiración y visibilidad controlada |
| Ruta / pantalla | Chat privado 1:1 |
| Evidencia | `src/services/socialService.js:1032-1122` («Compartir contacto solo esta disponible en chats privados entre dos personas», solicitud y respuesta), `:154-196` (`contactSharingUnlocked`, contadores), `:252` (visibilidad por par); UI en `src/components/chat/PrivateChatWindowV2.jsx:782-834` (guía, solicitud, expiración) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Permitía pedir el contacto, aceptarlo o rechazarlo y definir quién lo ve; el acceso caducaba. Se acompañaba de una guía que se podía descartar. |
| Interacción principal | Solicitar, aceptar/rechazar, ver, ocultar y expirar. |
| Mobile / desktop | Ambos. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL` — V2 tiene revelado de fotos con consentimiento (`RevealRequests`) y álbum con acceso, pero no intercambio de contacto. |
| Valor | `MEDIUM` |
| Recomendación | `MERGE` con el modelo de consentimiento de fotos |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** El patrón «pedir → aceptar → caducar» ya existe en V2 para fotos; extenderlo a contacto reutiliza la misma gramática de consentimiento en lugar de inventar otra.

**Riesgo de nostalgia.** Un teléfono es un dato personal permanente; el modelo debe ser más estricto que el de una foto. Prioridad del owner.

---

### U-20 · Indicador de «escribiendo…»

| Campo | Valor |
|---|---|
| Nombre funcional | Señal de que la otra persona está escribiendo |
| Ruta / pantalla | Sala y chat privado |
| Evidencia | Sala: `src/components/chat/ChatInput.jsx:676-700` (publica typing con timeout) pero el indicador se monta siempre con la lista vacía: `src/pages/ChatPage.jsx:8188` `<TypingIndicator typingUsers={[]} />`. Privado: `src/components/chat/PrivateChatWindowV2.jsx:301` bajo `ENABLE_PRIVATE_TYPING`, `src/config/featureFlags.js:2` (`ENABLE_PRIVATE_TYPING = false`) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Se emitía la señal de escritura, pero **ninguna superficie la mostraba**: en sala el indicador recibía `[]` y en privado la bandera estaba apagada. |
| Interacción principal | Pasivo. |
| Mobile / desktop | La variante privada era sólo desktop (`:301`). |
| Estado V1 | `PARTIAL` |
| Equivalente V2 | `PARTIAL` — sólo el asistente muestra «Chactivo está escribiendo» (`Assistant.tsx:233`); no hay typing entre personas. |
| Valor | `LOW` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es una señal ambigua: puede aumentar la sensación de presencia o generar ansiedad («está escribiendo y no envía»). V1 la dejó **a medias** —emitida pero nunca mostrada—; V2 debería decidirlo explícitamente, no heredarlo. No es un patrón a recuperar por nostalgia: es una decisión pendiente.



## 5 · Hallazgos — descubrimiento, comunidad y contenido

V1 intentó resolver el problema de “entrar a una sala vacía” con señales de actividad reales, estados efímeros, rondas programadas y un foro de apoyo. V2 conserva el descubrimiento por personas y OPIN, pero perdió las superficies de **comunidad en el tiempo** (estados, rondas) y la lectura anónima.

### U-21 · Estados de sala de 24 h con reacciones

| Campo | Valor |
|---|---|
| Nombre funcional | «Estados» efímeros por sala, con reacciones y caducidad de 24 h |
| Ruta / pantalla | Sala de chat (`ChatStatesStrip`) |
| Evidencia | `src/components/chat/ChatStatesStrip.jsx:115-122` (indicador `24h`, «Solo lectura» para invitados), `:298` («Tu estado estará visible por 24 horas»), `:326` (desde el 4.º estado se exige foto real), `:366-385` (reacciones); `src/services/chatStatesService.js:19` (`STATE_TTL_MS = 24 h`), `:83` (filtra expirados), `:93` (consulta Supabase `room_states`), `:284-289` (reacciones) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Cada persona publicaba un estado breve visible en la sala durante 24 h; los demás reaccionaban. Los invitados podían leer pero no publicar; a partir del cuarto estado se pedía foto de perfil real. |
| Interacción principal | Publicar texto, ver estados, reaccionar, esperar caducidad; sin hilo ni comentarios. |
| Mobile / desktop | Franja horizontal sobre el feed; scroll horizontal. |
| Estado V1 | `DEAD_CODE` — `ChatStatesStrip` no tiene importadores; el servicio y las tablas existen. |
| Equivalente V2 | `MISSING` |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es la pieza de comunidad que V2 no tiene: un formato efímero, de bajo coste y sin la presión de un post permanente. Encaja con el principio de V2 de no inventar actividad: el estado es de una persona real y caduca solo.

**Riesgo de nostalgia.** V1 exigía foto real desde el cuarto estado y tenía reglas de Firestore frágiles. En V2 debe nacer con moderación, consentimiento de imagen y sin exposición fuera de la sala.

**Referencia:** ya estaba en `F-08`; aquí se documenta como patrón de interacción.

---

### U-22 · Foro anónimo de apoyo

| Campo | Valor |
|---|---|
| Nombre funcional | «Foro Anónimo» / «Foro de Apoyo»: hilos por categoría con respuestas y votos |
| Ruta / pantalla | `/anonymous-forum`, `/foro-gay` (hoy redirigen); `AnonymousForumPage`; `/thread/:threadId` |
| Evidencia | `src/App.jsx:629-632` (redirect a `/chat/principal`), `:633` (monta `ThreadDetailPage`); `src/pages/AnonymousForumPage.jsx` (sin importadores); `src/pages/ForumThreadDetailPage.jsx` **0 bytes** (resto sin usar); `src/pages/ThreadDetailPage.jsx:85-108` (responder con `@mención`, foco en textarea), `:111-117` (resalta `@menciones` en el contenido), `:105-108` (`handleVote`/`handleVoteReply` **stubs** de estado local y `formatTime` que **siempre** devuelve «Hace un momento»); servicio y tablas descritos en `F-01` · `EVIDENCE_CONFIRMED` |
| Qué hacía | Listado de hilos con filtro por categoría y orden, creación y detalle con respuestas, @menciones y votos. El anonimato era de pantalla («Usuario Anónimo #N»); la base guardaba el autor. Lectura pública, escritura con cuenta. |
| Interacción principal | Leer, filtrar, publicar hilo, responder (con @mención), votar. |
| Mobile / desktop | Listado y detalle responsive. |
| Estado V1 | `PARTIAL` — **listado** `DEAD_CODE` (sin importadores) y ruta de lista redirigida; **detalle vivo** en `/thread/:threadId`, con votos simulados y fechas falsas. |
| Equivalente V2 | `MISSING` |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es el único formato de V1 pensado para **leer sin hablar**, que es el modo de participación mayoritario en una comunidad de apoyo. V2 no tiene ninguna superficie de lectura anónima.

**Riesgo de nostalgia.** El «anonimato» de V1 no era real frente al backend, los votos del detalle eran estado local y **todas las fechas decían «Hace un momento»**. En V2 el anonimato debe ser una decisión de producto y de datos, no una etiqueta; y ninguna superficie debe mostrar recencia falsa.

**Referencia:** `F-01`, con el caso completo en el índice anterior.

---

### U-23 · Salas por intención y estado de actividad

| Campo | Valor |
|---|---|
| Nombre funcional | Salas temáticas por intención («amistad», «Quedar Ya», «conversas libres», «global», «+30», «Santiago») y etiqueta de actividad real |
| Ruta / pantalla | `/chat/:roomId`; `ChatSidebar`; avisos de consolidación |
| Evidencia | `src/App.jsx:464-620` (rutas legacy con `NoindexRouteNotice`), `:625` (`/chat/:roomId`); `src/components/chat/ChatSidebar.jsx:19-37` (estados `ACTIVA` / `MUY ACTIVA` según usuarios reales, 1-5 / 6-15 / 16+), `:567-590` (punto y pulso) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Agrupaba la conversación por intención y mostraba cuánta gente real había en cada sala, con un pulso más intenso a más usuarios. Las salas consolidadas dejaban un aviso explicativo en vez de un redirect mudo. |
| Interacción principal | Elegir sala en la lista o el drawer; ver actividad antes de entrar. |
| Mobile / desktop | Sidebar desktop; drawer mobile. |
| Estado V1 | `ACTIVE` para el chat principal; `ARCHIVED` para varias salas por intención. |
| Equivalente V2 | `PARTIAL` — V2 lista salas planas (`/chat/salas`) con título y descripción; no muestra actividad ni agrupa por intención. |
| Valor | `MEDIUM` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** «¿Hay alguien?» es la pregunta previa a entrar. Mostrar actividad real reduce el coste de probar una sala vacía. V2 ya tiene el dato de presencia; falta exponerlo.

**Riesgo de nostalgia.** El pulso intenso y las etiquetas «MUY ACTIVA» pueden presionar a entrar; V2 debería usar un dato sobrio (personas en línea) y nunca inventarlo.

---

### U-24 · Canales destacados (publicidad nativa)

| Campo | Valor |
|---|---|
| Nombre funcional | Columna/panel «Canales Destacados» con promos y contenido recomendado |
| Ruta / pantalla | Chat (columna desktop; bottom sheet mobile desde la barra inferior) |
| Evidencia | `src/components/featured/FeaturedChannelsColumn.jsx:116,152,189` («Canales Destacados», «promos y contenido recomendado»), `:49-54` (hint móvil por sesión); `src/pages/ChatPage.jsx:8230-8236` (montaje con `showDesktop={false}` y lanzador móvil); `src/services/featuredAdsService.js` · `EVIDENCE_CONFIRMED` |
| Qué hacía | Mostraba anuncios/promos dentro del chat, con tarjetas, refresco, estados vacío/error y click medido. En desktop la columna estaba desactivada; en mobile se abría como panel. |
| Interacción principal | Abrir panel, desplazar, tocar tarjeta (nueva pestaña), refrescar. |
| Mobile / desktop | Mobile vía `Canales`; desktop deshabilitado en chat. |
| Estado V1 | `PARTIAL` |
| Equivalente V2 | `MISSING` — el manifiesto marca `featuredAds` como `available:false` (`UNSUPPORTED`). |
| Valor | `MEDIUM` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es una línea de ingreso y un canal de promoción de la propia comunidad. Pero también es la superficie con más riesgo de degradar la confianza.

**Riesgo de nostalgia.** V1 tenía anuncios de ejemplo y un banner de Telegram ajeno a la marca. Si vuelve, debe ser inventario real, etiquetado y con moderación.

**Referencia:** `F-15`.

---

### U-25 · Eventos y rondas temáticas programadas

| Campo | Valor |
|---|---|
| Nombre funcional | Rondas de 30 minutos cada 3 horas, con tema rotativo, y calendario de eventos |
| Ruta / pantalla | Sala principal; `EventsCalendar` (inalcanzable); admin de eventos |
| Evidencia | `src/config/scheduledEvents.js:1-10` («Crea hábito en usuarios», «Solución ética al cold start problem»), `:20-70` (cuatro temas: Ronda Express, Ronda de Zonas, Ronda Hot, Ronda de Chat; 30 min; cada 3 h; 7 días); `src/components/events/EventsCalendar.jsx` (sólo importado por `ChatLandingPage`, a su vez no montado); `EventoBanner` y `EventReminderPopup` con 0 importadores · `EVIDENCE_CONFIRMED` |
| Qué hacía | Anunciaba una ronda temática cada tres horas y un calendario semanal; la conversación se concentraba en una ventana concreta sin crear actividad falsa. |
| Interacción principal | Ver próxima ronda, entrar a la sala, recibir recordatorio. |
| Mobile / desktop | Banner y calendario responsive; recordatorio como popup. |
| Estado V1 | `DEAD_CODE` — la configuración existe, pero el calendario y los avisos no están montados. |
| Equivalente V2 | `MISSING` |
| Valor | `MEDIUM` |
| Recomendación | `RECOVER` (rondas sin backend; el calendario después) |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es la solución más barata al problema de “no hay nadie”: un horario compartido crea masa crítica sin simular usuarios. No necesita backend: tema + reloj + aviso en la sala.

**Riesgo de nostalgia.** Los temas «Ronda Hot» son específicos de V1 y pueden no encajar con el tono de V2. Se recupera el **mecanismo**, no los títulos.

**Referencia:** `F-12` y `F-11`.

---

### U-26 · Favoritos de personas (máx. 15)

| Campo | Valor |
|---|---|
| Nombre funcional | «Lista de Amigos»: favoritos con límite y acceso rápido |
| Ruta / pantalla | Perfil propio; filtro de personas |
| Evidencia | `src/pages/ProfilePage.jsx:324-402` (carrusel, `{favorites.length}/15`, estados vacío/carga); `src/services/socialService.js:2292-2304` (`FAVORITES_LIMIT_REACHED`) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Guardaba hasta 15 personas y las mostraba en el perfil para volver a ellas. |
| Interacción principal | Agregar/quitar favorito, abrir perfil, ver todos. |
| Mobile / desktop | Fila horizontal con overflow. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL` — `personas` declara «Favoritos» como filtro pendiente (`personas.tsx:20-24`) y `opin.listFavorites` existe para OPIN; no hay favoritos de personas cableados. |
| Valor | `LOW` |
| Recomendación | `MERGE` con el filtro pendiente de Personas |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es una memoria afectiva simple; V2 ya lo tiene en el backlog visible, así que no requiere una decisión nueva.

**Referencia:** `F-09`.

---

### U-27 · Señales de vida en la sala (pulso de actividad)

| Campo | Valor |
|---|---|
| Nombre funcional | Franja de pulso con actividad reciente y «En privado ahora» |
| Ruta / pantalla | Sala de chat |
| Evidencia | `src/pages/ChatPage.jsx:7908-7938` (badges de actividad en scroll horizontal), `:7947-8005` («En privado ahora») · `EVIDENCE_CONFIRMED` |
| Qué hacía | Mostraba indicadores ambientales de que la sala estaba viva: actividad reciente y personas en conversaciones privadas. |
| Interacción principal | Pasivo; pin/cierre en la franja de privados. |
| Mobile / desktop | Scroll horizontal; etiquetas ocultas en `<sm`. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — V2 muestra presencia por persona, no señales agregadas de sala. |
| Valor | `MEDIUM` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Una sala vacía con señales de vida se percibe distinta de una sala muerta. Pero el indicador agregado es fácil de inflar o de malinterpretar.

**Riesgo de nostalgia.** V1 tenía una franja saturada de badges. En V2 conviene una sola línea: «N personas en la sala · M conversando en privado», con datos reales.



## 6 · Hallazgos — perfil, identidad y confianza

V1 entendía el perfil como una **carta de presentación** (`rol`, `estado`, `intereses`) y no sólo como un nombre con foto. También tenía un canal humano de soporte y un sistema de sanciones con mensaje al usuario. V2 conserva la foto y el nombre; lo demás es el hueco más grande que queda en identidad.

### U-28 · Perfil expresivo: rol, estado e intereses (máx. 5)

| Campo | Valor |
|---|---|
| Nombre funcional | `profileRole` + `estado` (100 caracteres) + hasta 5 intereses de una lista fija |
| Ruta / pantalla | Perfil propio y ajeno; cabecera de chat |
| Evidencia | `src/pages/ProfilePage.jsx:219-232` (chip de `estado`, chip de `displayProfileRole`, `user.interests.map`); `src/components/profile/EditProfileModal.jsx:54,77-82,125-126,205-215,283-297` (lista `INTERESTS`, máximo 5, contador `/5`, `estado` con contador `/100`); `src/components/chat/ChatMessages.jsx` y `UserActionsModal` leen el rol · `EVIDENCE_CONFIRMED` |
| Qué hacía | Cada persona declaraba un rol (activo/pasivo/versátil…), un estado breve y hasta cinco intereses. El perfil se leía de un vistazo y el chat podía mostrar el rol junto al nombre. |
| Interacción principal | Elegir chips, escribir estado, guardar. |
| Mobile / desktop | Chips con wrap; modal de edición. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — `ProfileVM` sólo expone `displayName`, `city`, `bio` (`contracts/models.ts:52-60`); `ProfileEditor.tsx` edita esos tres campos. |
| Valor | `HIGH` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** La ciudad y la bio no bastan para decidir con quién hablar. Sin rol ni intereses, la única señal de compatibilidad es la foto — que es exactamente lo que V2 quiere evitar como criterio único.

**Riesgo de nostalgia.** La taxonomía de V1 («Soy Activo/Pasivo/Versátil») es cerrada y deja fuera identidades; debe diseñarse de nuevo, con opción de no declarar y sin exponerlo a invitados. `estado` como texto libre necesita moderación.

---

### U-29 · Interruptor único «Mi perfil visible»

| Campo | Valor |
|---|---|
| Nombre funcional | `profileVisible`: oculta todo el perfil a los demás |
| Ruta / pantalla | Edición de perfil |
| Evidencia | `src/components/profile/EditProfileModal.jsx:71,125,158-177` («Mi perfil visible», «Otros pueden ver tu foto, rol, intereses y descripción») · `EVIDENCE_CONFIRMED` |
| Qué hacía | Un solo interruptor para no aparecer en el perfil público; no era visibilidad por campo. |
| Interacción principal | Switch + guardar. |
| Mobile / desktop | Igual. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL` — `ajustes/privacidad` tiene switches, pero el perfil público y la ocultación global no están declarados en `ProfilePatch`. |
| Valor | `MEDIUM` |
| Recomendación | `MERGE` con la sección Privacidad de V2 |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es la salida de emergencia más simple para quien no quiere ser encontrado. Debe ser una preferencia del servidor, no un estado del cliente.

---

### U-30 · Tickets de soporte

| Campo | Valor |
|---|---|
| Nombre funcional | «Crear Ticket de Soporte»: asunto, prioridad, mensaje, historial de respuestas |
| Ruta / pantalla | Modal desde el menú/perfil; `/admin/tickets`, `/admin/tickets/:id` |
| Evidencia | `src/components/tickets/CreateTicketModal.jsx:12,26-34,62,70,100,142`; `src/services/ticketService.js`; `src/pages/AdminTicketsPage.jsx`, `src/pages/TicketDetailPage.jsx` · `EVIDENCE_CONFIRMED` |
| Qué hacía | Abría un ticket con asunto y prioridad, confirmaba «Te responderemos pronto» y dejaba al usuario consultar el estado de sus tickets. |
| Interacción principal | Formulario → envío → seguimiento. |
| Mobile / desktop | Modal responsive; admin en tabla. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — no hay ruta de soporte ni ticket en el manifiesto. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Sin un canal humano, el reporte se convierte en la única vía de contacto y no sirve para cuentas, pagos o problemas que no son de moderación. Es el hueco de confianza más visible para un usuario con un problema.

**Riesgo de nostalgia.** El backend de V1 es Firebase. En V2 debe entrar como capacidad de Agent 2, con estados honestos mientras no exista.

**Referencia:** `F-19`.

---

### U-31 · Sanción explicada al usuario en el login

| Campo | Valor |
|---|---|
| Nombre funcional | Bloqueo de acceso con motivo: «expulsada permanentemente» / «suspendida temporalmente» |
| Ruta / pantalla | Login / carga de sesión |
| Evidencia | `src/contexts/AuthContext.jsx:507-520` (`checkUserSanctions`, `signOut`, toast según `banType`) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Si la cuenta estaba sancionada, cerraba la sesión y explicaba por qué, en lugar de fallar en silencio. |
| Interacción principal | Pasivo; sin recurso de apelación. |
| Mobile / desktop | Toast/diálogo de login. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` (no hay superficie de sanción en el contrato) |
| Valor | `MEDIUM` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** El fail-closed de V2 puede dejar a alguien sin acceso sin explicación. Un estado de cuenta claro evita que el usuario lo interprete como un fallo del producto.

**Riesgo de nostalgia.** No exponer detalles internos de moderación; sí el motivo general y a quién escribir.

---

### U-32 · Consola de administración y moderación

| Campo | Valor |
|---|---|
| Nombre funcional | Panel admin: usuarios, sanciones, reportes, recompensas, tickets, foro |
| Ruta / pantalla | `/admin`, `/admin/*` |
| Evidencia | `src/pages/AdminPage.jsx:1027-1041`; páginas `AdminTicketsPage`, `AdminReportsPage`, `AdminSanctionsPage`, `AdminRewardsPage`; `ForumThread` importado sólo allí · `EVIDENCE_CONFIRMED` |
| Qué hacía | Un único lugar para sancionar, revisar reportes, otorgar recompensas y responder tickets. |
| Interacción principal | Tablas, filtros, acciones por fila. |
| Mobile / desktop | Desktop; sin adaptación mobile clara. |
| Estado V1 | `ACTIVE` (protegido por rol) |
| Equivalente V2 | `MISSING` — `adminPrototype` está excluido en el manifiesto (`available:false`). |
| Valor | `MEDIUM` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Cualquier superficie social que se recupere (foro, tickets, reportes) necesita una cola de moderación. V2 no tiene ninguna.

**Riesgo de nostalgia.** El panel de V1 es un prototipo con permisos de cliente. No se recupera su implementación bajo ninguna circunstancia.

---

### U-33 · Insignias, progreso de 30 días y comentarios de perfil

| Campo | Valor |
|---|---|
| Nombre funcional | Anillos de verificación, «progreso» de participación y muro de comentarios |
| Ruta / pantalla | Perfil propio |
| Evidencia | `ProfilePage.jsx:147-157` (anillos), `:291-315` (progreso 30 días), `:324-402` (favoritos); `src/components/profile/ProfileComments.jsx:11-14` (`initialComments` hardcodeados «Carlos», «Matias»), `:18` · `EVIDENCE_CONFIRMED` |
| Qué hacía | Decoraba el perfil con métricas de constancia y un muro simulado de comentarios con likes/dislikes. |
| Interacción principal | Pasiva; el muro abría «ComingSoon». |
| Mobile / desktop | Igual. |
| Estado V1 | `PARTIAL` (muro simulado) |
| Equivalente V2 | `MISSING` |
| Valor | `LOW` |
| Recomendación | `DISCARD` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué se descarta.** El progreso de 30 días premia constancia, no calidad, y los comentarios eran contenido inventado. Recuperarlos sería importar exactamente lo que V2 prohíbe. **Referencia:** `F-10`, `F-18`.



## 7 · Hallazgos — presencia, disponibilidad y oportunidad

Esta es la capa que V1 construyó con más cuidado y la que V2 tiene **declarada pero no cableada**: `app.getAvailability` figura como `BACKEND_NOT_READY` en el manifiesto. El patrón de V1 es siempre el mismo: **declarar intención con caducidad, mostrar sólo gente real, y dar una salida concreta**.

### U-34 · Columna «Usuarios conectados»

| Campo | Valor |
|---|---|
| Nombre funcional | Rail derecho con personas en línea, en privado y con mensajes sin leer |
| Ruta / pantalla | Sala de chat (desktop) |
| Evidencia | `src/pages/ChatPage.jsx:8225-8246` (montaje con `roomUsers`, `fallbackUsers`, `privateInboxItems`, `unreadPrivateMessages`); `src/components/chat/ChatOnlineUsersColumn.jsx:310` («Usuarios conectados»), `:426` («En privado»), `:448` («Ver más (N)»), `:7-8` (importa oportunidades y disponibilidad) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Listaba quién está conectado, marcaba a quien está en un privado y a quién tiene mensajes sin leer; se podía expandir y abrir la ficha de cada persona. |
| Interacción principal | Tap en persona → ficha de acciones; expandir/colapsar. |
| Mobile / desktop | Desktop; en mobile la lista vive en el drawer de sala. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — V2 tiene `/personas` como página, no una presencia lateral en el chat. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** En una sala con poca gente, “¿con quién hablo?” se responde mirando una lista, no escribiendo al vacío. Es también el lugar natural para la ficha de acciones.

**Riesgo de nostalgia.** No mostrar “en privado” de forma que presione o exponga; es información de disponibilidad, no de estado íntimo.

---

### U-35 · «Tu disponibilidad» con caducidad

| Campo | Valor |
|---|---|
| Nombre funcional | Disponibilidad temporal para conversar, con expiración y modo |
| Ruta / pantalla | Barra lateral de la sala; `principal` únicamente |
| Evidencia | `src/components/chat/PresenceSidebarStatusPanel.jsx:72` (`'expirada'`), `:218` (`availableForChatExpiresAtMs`), `:285` («Al activar, apareces visible para que otros te escriban sin interrumpir el chat principal»), `:358` (sólo `principal`), `:369-432` (activar/desactivar/guardando) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Activaba «disponible para conversar» durante una ventana; al expirar, desaparecía solo. Otros podían verlo y escribir. |
| Interacción principal | Activar/desactivar; la caducidad es automática. |
| Mobile / desktop | Panel lateral, ambos. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` (declarado `BACKEND_NOT_READY` como `app.getAvailability`) |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Resuelve el consentimiento de disponibilidad sin obligar a responder: “estoy abierto ahora”, no “estoy siempre disponible”. La caducidad evita el estado zombi.

**Riesgo de nostalgia.** No convertirlo en un “online” permanente ni en ranking. Si el backend no está, V2 debe mostrarlo apagado, no simularlo.

---

### U-36 · «Radar express»: intención declarada

| Campo | Valor |
|---|---|
| Nombre funcional | Intenciones con microcopy: Chat · Hot · Paja · Juntarse · Mirando |
| Ruta / pantalla | Barra lateral de la sala |
| Evidencia | `src/components/chat/PresenceSidebarStatusPanel.jsx:18-56` (etiquetas y microcopy), `:446` («Radar express activo»), `:475` («Radar express») · `EVIDENCE_CONFIRMED` |
| Qué hacía | Cada persona marcaba para qué estaba abierta; los demás veían quién estaba disponible para qué, con una explicación explícita de lo que significa cada marca. |
| Interacción principal | Tap en intención; visible para la sala. |
| Mobile / desktop | Panel lateral, ambos. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` |
| Valor | `HIGH` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es el mecanismo de consentimiento más honesto del legado: la intención se **declara** y el microcopy elimina la ambigüedad. Encaja con la doctrina de V2 de no inferir intención.

**Riesgo de nostalgia.** Las etiquetas «Hot» y «Paja» son explícitas y pueden chocar con el tono y con la política de contenido de V2. Se recupera **el patrón** (intención declarada + caducidad + microcopy), no el vocabulario.

---

### U-37 · «Disponible ahora»: oportunidades contextuales

| Campo | Valor |
|---|---|
| Nombre funcional | Hasta tres personas sugeridas con motivo y acción «Hablar ahora» |
| Ruta / pantalla | Rail derecho del chat |
| Evidencia | `src/components/chat/ContextualOpportunitiesPanel.jsx:25-26` («Disponible ahora», «1 buena oportunidad > 10 irrelevantes.»), `:91-92` (motivo y «Activo hace poco»), `:166` («Hablar ahora»); montado vía `ChatOnlineUsersColumn.jsx:7` y props `contextualOpportunities` en `ChatPage.jsx:8237-8243` · `EVIDENCE_CONFIRMED` |
| Qué hacía | En lugar de un feed infinito, mostraba pocas personas con una razón explícita (intención, comuna, actividad) y una acción directa. |
| Interacción principal | «Hablar ahora» → solicitud de privado; descartar. |
| Mobile / desktop | Rail desktop; panel mobile. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es la antítesis del scroll infinito y el mejor encaje con `/personas` de V2, que hoy lista sin priorizar. La razón visible (“por qué te lo muestro”) es lo que lo hace confiable.

**Riesgo de nostalgia.** El motivo debe venir de datos reales (intención declarada, comuna, disponibilidad), nunca de una heurística opaca ni de un texto fijo.

---

### U-38 · «Resolución rápida» en la sala principal

| Campo | Valor |
|---|---|
| Nombre funcional | Panel que resume la intención propia, la disponibilidad y el «mejor candidato ahora» |
| Ruta / pantalla | `principal` (no en salas hetero) |
| Evidencia | `src/pages/ChatPage.jsx:8134-8148` (montaje con `preventiveOpportunity`); `src/components/chat/ChatPrimaryResolutionPanel.jsx:410` («Resolucion rapida»), `:431` («Mensaje util»), `:534-551` («Disponible para conversar» / «Activar ahora»), `:579` («Mejor candidato ahora»), `:664` («Hablar en privado») · `EVIDENCE_CONFIRMED` |
| Qué hacía | Concentraba en un bloque: cuánta gente hay por intención, activar disponibilidad, ver el candidato sugerido y hablar en privado; además prellenaba un mensaje útil. |
| Interacción principal | Activar intención → ver candidato → abrir privado con mensaje prellenado. |
| Mobile / desktop | Ambos. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` |
| Valor | `HIGH` |
| Recomendación | `MERGE` con `/chat/salas` y `/personas` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es el embudo completo de “entré y no sé a quién hablar” resuelto en una tarjeta. En V2 hoy hay que navegar a Personas y adivinar.

**Riesgo de nostalgia.** El panel de V1 es denso y con jerga interna («Resolucion rapida» sin tilde). Se recupera el embudo, no la densidad.

---

### U-39 · Ficha de acciones con límites diarios

| Campo | Valor |
|---|---|
| Nombre funcional | Menú por persona: chat privado (5/día), mensaje directo (3/día), perfil, amigos, comentario, bloquear |
| Ruta / pantalla | Chat y perfil |
| Evidencia | `src/components/chat/UserActionsModal.jsx:47-49` (`chatInvites` 5, `directMessages` 3), `:163-171` («Límite Alcanzado»), `:341-345` (15 favoritos), `:565-597` (acciones con contador restante), `:674` («Bloquear Usuario»); `src/services/limitService.js`; montado en `ChatPage.jsx:8269` y `ProfilePage.jsx:18` · `EVIDENCE_CONFIRMED` |
| Qué hacía | Un solo lugar desde el que hacer todo lo social con una persona, mostrando cuántas aperturas/mensajes quedaban hoy y ofreciendo premium al agotarse. |
| Interacción principal | Abrir ficha → elegir acción; contador visible. |
| Mobile / desktop | Ambos. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL` — `/u/$personId` y solicitudes cubren parte; no hay ficha de acciones con límites ni indicador de restante. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` (patrón; los números son decisión de producto) |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Los límites diarios son el freno anti-spam más simple que existía. V2 no tiene ninguno visible: un usuario puede abrir privados sin coste. Recuperar el **patrón de límite visible** protege a quien recibe.

**Riesgo de nostalgia.** El límite de V1 era a la vez monetización y abuso; en V2 debe justificarse como protección y no como muro de pago.

---

### U-40 · Microinteracciones del feed: reacciones, swipe y respuestas sin leer

| Campo | Valor |
|---|---|
| Nombre funcional | Reacciones por mensaje (5 emojis), responder deslizando y burbuja de respuestas no leídas |
| Ruta / pantalla | Sala de chat |
| Evidencia | `src/components/chat/ChatMessages.jsx:870-895` (`👍 👎 🔥 ❤️ 😈` con conteo desde `message.reactions`), `:1273-1304` (handler por reacción), `:371-416` (swipe ≥ 52 px para responder en mobile); `src/pages/ChatPage.jsx:8191` (montaje de `ReplyIndicator`); `src/components/chat/ReplyIndicator.jsx:34` (`9+`), `:9-12` (click baja al final) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Permitía reaccionar sin escribir, responder deslizando en mobile y volver a la conversación desde un contador flotante de respuestas no leídas. |
| Interacción principal | Tap en emoji; swipe; tap en burbuja. |
| Mobile / desktop | Swipe sólo mobile; reacciones en ambos (hover en desktop). |
| Estado V1 | `ACTIVE` (las reacciones existen en datos, no sólo en UI) |
| Equivalente V2 | `PARTIAL` — V2 tiene responder con cita (`ChatParts.tsx:43-90`), pero **no** reacciones ni burbuja de no leídas. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` (reacciones y burbuja) / `MERGE` (swipe) |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Bajar el coste de participar es la palanca más barata: reaccionar no exige redactar, y la burbuja evita perderse respuestas al hacer scroll. V2 sólo permite escribir o citar.

**Riesgo de nostalgia.** El set `👍/👎` introduce una lectura de aprobación binaria que puede ser hostil; conviene un set corto y positivo. La burbuja de V1 usa `cyan` fuera de la paleta — se rehace con tokens.

---

### U-41 · «Sala privada sugerida» y «Conectar al azar»

| Campo | Valor |
|---|---|
| Nombre funcional | Tarjeta proactiva de match y botón de conexión aleatoria |
| Ruta / pantalla | Chat (tarjeta); cabecera de sala (botón) |
| Evidencia | `src/components/chat/PrivateMatchSuggestionCard.jsx:16` («Chactivo los conectó porque ambos están en línea ahora.»), `:19` (saludos fijos «Hola 👋» / «¿Qué haces?»), `:33` («Sala privada sugerida») — **0 importadores**; `src/components/chat/ChatHeader.jsx:128-131` («Conectar al azar», icono `Shuffle`) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Ofrecía iniciar un privado con una persona al azar o con una sugerencia “porque ambos están en línea”. |
| Interacción principal | Aceptar la sugerencia o pulsar shuffle. |
| Mobile / desktop | Tarjeta en feed; botón en header desktop (`xl`). |
| Estado V1 | `DEAD_CODE` (tarjeta) / `ACTIVE` (botón) |
| Equivalente V2 | `MISSING` |
| Valor | `MEDIUM` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** La conexión aleatoria reduce la fricción de elegir, pero es exactamente donde V2 no quiere inventar razones.

**Riesgo de nostalgia.** El texto «Chactivo los conectó porque ambos están en línea ahora» es una **afirmación de sistema hardcodeada**, no un dato. Recuperar la tarjeta obligaría a que el motivo sea verificable; si no, se descarta.

---

## 8 · Hallazgos — lobby, notificaciones y OPIN

### U-42 · Panel «Conversaciones» con bandeja completa

| Campo | Valor |
|---|---|
| Nombre funcional | Bandeja de conversaciones con búsqueda, fijados, «Marcar todas leídas», «Borrar todas» y aceptar/rechazar solicitudes |
| Ruta / pantalla | Campana de notificaciones |
| Evidencia | `src/components/notifications/NotificationsPanel.jsx:352` («Conversaciones»), `:369` («Buscar conversaciones…»), `:399` («Marcar todas leídas»), `:410` («Borrar todas»), `:591/605` («Rechazar»/«Aceptar»); `src/components/notifications/NotificationBell.jsx:13-19,121,198` (tipos importantes, «Nueva actividad», `9+`, app badge) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Era el centro de mensajería: buscar, fijar, marcar todo leído, borrar todo y decidir solicitudes de privado sin salir del panel. |
| Interacción principal | Buscar, fijar, aceptar/rechazar, marcar/borrar. |
| Mobile / desktop | Ambos; panel deslizante. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL` — `/notificaciones` sólo marca leído por ítem; no hay búsqueda, fijado, borrar todo ni acciones de solicitud embebidas. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Con volumen, “marcar una por una” deja de ser usable. La bandeja es además donde V2 ya tiene `intent` en `NotificationVM` sin explotarlo como enlace.

**Riesgo de nostalgia.** «Borrar todas» debe ser reversible o confirmado; «marcar todas» es una mutación de backend (`notifications.markAllRead` ya declarada y `BACKEND_NOT_READY`).

**Referencia:** `U-04`, `U-05`.

---

### U-43 · Lobby: «Conversaciones recientes» y «Tu Actividad»

| Campo | Valor |
|---|---|
| Nombre funcional | Retomar conversaciones y ver el resumen personal |
| Ruta / pantalla | `/home` (lobby) |
| Evidencia | `src/pages/LobbyPage.jsx:1120` («Conversaciones recientes»), `:1148-1183` («Tu Actividad», «Mensajes enviados», «Salas visitadas», «Nivel n») · `EVIDENCE_CONFIRMED` (UI); el comportamiento de cada fila es `INFERENCE_ONLY` |
| Qué hacía | Para quien vuelve, mostraba sus últimas conversaciones y un resumen de su participación. |
| Interacción principal | Abrir conversación; lectura pasiva del resumen. |
| Mobile / desktop | Ambos. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — V2 tiene `/chat/privados` como bandeja, no un bloque de reanudación en la entrada. |
| Valor | `MEDIUM` |
| Recomendación | `REIMAGINE` |
| Evidencia | `EVIDENCE_CONFIRMED` (UI) / `INFERENCE_ONLY` (destino de la fila) |

**Por qué importa.** La primera pantalla después de entrar debería responder “¿qué dejé pendiente?”. V2 arranca en `/ahora` con estado agregado, sin historial propio.

**Riesgo de nostalgia.** «Nivel» y contadores pueden convertirse en gamificación vacía; el resumen útil es “conversaciones sin responder”, no “mensajes enviados”.

---

### U-44 · «Próximamente»: Personas cerca y Eventos con copy de privacidad

| Campo | Valor |
|---|---|
| Nombre funcional | Tarjetas que abren un modal «Próximamente», con mensajes explícitos de no simulación |
| Ruta / pantalla | Lobby |
| Evidencia | `src/pages/LobbyPage.jsx:148-153` (`proximamenteModals = ['NearbyUsersModal','EventosModal','AjustesModal']`), `:1259`; `src/components/lobby/NearbyUsersModal.jsx:24` («pausada para proteger tu privacidad… no solicita ni guarda tu ubicación GPS exacta»); `src/components/lobby/EventosModal.jsx:25-27` («No hay eventos publicados», «No mostramos anuncios, fiestas o fechas de ejemplo») · `EVIDENCE_CONFIRMED` |
| Qué hacía | En vez de fingir una función inexistente, explicaba que estaba pausada y por qué. |
| Interacción principal | Abrir modal informativo. |
| Mobile / desktop | Ambos. |
| Estado V1 | `ACTIVE` (el modal); la función detrás es `DEAD_CODE` |
| Equivalente V2 | `MISSING` |
| Valor | `MEDIUM` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** El **copy** es el hallazgo, no la función: V1 ya había resuelto cómo decir “esto no está” sin mentir. V2 tiene varios `Pendiente de habilitación`; conviene un patrón único y explicado.

**Riesgo de nostalgia.** Un lobby lleno de tarjetas «Próximamente» es deuda visible. Reutilizar el tono, no la superficie.

---

### U-45 · OPIN: ciclo de vida de la intención propia

| Campo | Valor |
|---|---|
| Nombre funcional | Intención activa con métricas, «Interesados recientes», «Invitar a privado» y pestañas Activas/Pausadas/Cerradas |
| Ruta / pantalla | `/opin` |
| Evidencia | `src/pages/opin/OpinFeedPage.jsx:964-974` («Vistas», «Interés», «Respuestas»), `:987-1002` («Editar intención», «Cerrar intención»), `:1012-1063` («Interesados recientes», «Invitar a privado»), `:1087-1101` («Tu actividad», Activas/Pausadas/Cerradas) · `EVIDENCE_CONFIRMED` |
| Qué hacía | La persona que publicaba veía el rendimiento real de su intención, quién se interesó y podía convertir el interés en un privado; además gestionaba su historial. |
| Interacción principal | Editar, cerrar, invitar, filtrar por estado. |
| Mobile / desktop | Ambos. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL` — V2 tiene OPIN con reacciones y respuestas (`OpinActions.tsx`), pero no se observó el ciclo de vida propio (métricas, interesados, invitar, pausar/cerrar) en `routes/_app/opin/`. |
| Valor | `HIGH` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Publicar sin saber si sirvió de algo es la razón por la que la gente abandona OPIN. El ciclo de vida cierra el bucle y convierte interés en conversación.

**Riesgo de nostalgia.** «Interés» puede convertirse en métrica de vanidad; debe llevar a una acción (invitar) o no mostrarse.

---

### U-46 · OPIN: buzón, seguir y «Desde tu última visita»

| Campo | Valor |
|---|---|
| Nombre funcional | Contacto por buzón, seguimiento de publicaciones y digest de novedades |
| Ruta / pantalla | `/opin` |
| Evidencia | `src/pages/opin/OpinFeedPage.jsx:1191` («Oportunidades ahora»), `:1269` («Buzón»), `:1286` («Seguir»/«Siguiendo»), `:1319` («Desde tu última visita»); `src/components/opin/OpinCard.jsx:606,625` (buzón/seguir) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Permitía escribir por un buzón interno sin exponer contacto, seguir publicaciones y ver qué cambió desde la última visita. |
| Interacción principal | Abrir buzón, seguir/dejar de seguir, leer digest. |
| Mobile / desktop | Ambos. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `PARTIAL`/`MISSING` — «Seguir» aparece deshabilitado como pendiente (`personas.tsx:20,137`); no se observó buzón ni digest en V2. |
| Valor | `MEDIUM` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** El buzón es la alternativa segura a compartir WhatsApp — y V1 se contradecía permitiendo ambos (ver §11, watchlist). V2 debería quedarse con el buzón.

**Riesgo de nostalgia.** «Seguir» sin contrato es deuda ya declarada en V2; no forzarlo antes de `personFollow`.

---

### U-47 · Baúl: descubrimiento con tarjeta, match y actividad

| Campo | Valor |
|---|---|
| Nombre funcional | Tarjetas 4:5, «Me interesa», matches mutuos y «Quién se interesó en ti» |
| Ruta / pantalla | `/baul` (bandera apagada) |
| Evidencia | `src/components/baul/BaulSection.jsx:716-795`; `src/components/baul/TarjetaUsuario.jsx:33-36,55,254-257`; `src/components/baul/MatchModal.jsx:121,170-177`; `src/components/baul/ActividadFeed.jsx:446,518-539,205`; `src/config/featureFlags.js:1` (`ENABLE_BAUL = false`) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Descubrimiento por tarjeta con intención y presencia, like mutuo → match → chat privado, y bandeja de quién se interesó o visitó. |
| Interacción principal | Like, footprint, match, abrir chat. |
| Mobile / desktop | Ambos. |
| Estado V1 | `PARTIAL` — código completo, apagado por bandera. |
| Equivalente V2 | `PARTIAL` — `/personas` + esencias cubren parte; no hay like/match ni bandeja de actividad. |
| Valor | `MEDIUM` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es un modelo de descubrimiento completo y ya construido; la pregunta no es técnica sino si V2 quiere likes/matches o consentimiento por solicitud.

**Riesgo de nostalgia.** Un like anónimo y una bandeja de “quién te miró” son superficies de presión. **Referencia:** `F-06`.

---

## 9 · Hallazgos — plataforma, SEO y recuperación

### U-48 · Nota de ruta legacy al consolidar salas

| Campo | Valor |
|---|---|
| Nombre funcional | Aviso explicativo en rutas antiguas que redirigen, en lugar de un redirect mudo |
| Ruta / pantalla | `/chat/conversas-libres`, `/chat/global`, `/chat/amistad`, `/chat/quedar-ya` y otras |
| Evidencia | `src/components/seo/NoindexRouteNotice.jsx:76-111`; `src/App.jsx:464-620` (montaje de las rutas con `title`/`description`, `noindex, nofollow, noarchive`) · `EVIDENCE_CONFIRMED` |
| Qué hacía | En vez de redirigir sin explicación, mostraba una tarjeta con el motivo de la consolidación y dos salidas: «Ir al chat principal» y «Volver al inicio», con meta noindex. |
| Interacción principal | Botones de salida; sin formulario. |
| Mobile / desktop | `flex-col sm:flex-row`, `max-w-3xl`. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` — V2 tiene 404 real y redirect `/chat → /chat/salas`, pero no una pantalla de “esta ruta se movió”. |
| Valor | `MEDIUM` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** Es barato y evita que un enlace viejo (o un resultado de buscador) parezca un error. V2 puede tener una ruta legacy genérica con `noindex` y destino sugerido.

**Riesgo de nostalgia.** Bajo. No reintroducir alias de salas muertas; sólo la pantalla de tránsito.

---

### U-49 · Aviso de conexión perdida

| Campo | Valor |
|---|---|
| Nombre funcional | Aviso flotante «Sin conexión» con reintento automático |
| Ruta / pantalla | Global |
| Evidencia | `src/App.jsx:705`; `src/components/ui/OfflineNotice.jsx:16-48` (escucha `offline`/`online`, `ConnectionState state="offline"`, se retira solo) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Informaba de la pérdida de red sin bloquear; al volver la conexión, desaparecía. |
| Interacción principal | Pasivo. |
| Mobile / desktop | Flotante abajo al centro. |
| Estado V1 | `ACTIVE` |
| Equivalente V2 | `MISSING` |
| Valor | `MEDIUM` |
| Recomendación | `RECOVER` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** En una app de chat, “no llegan mensajes” sin explicación se interpreta como que la otra persona no responde. El aviso cambia la atribución.

---

### U-50 · Atajos de teclado / paleta de comandos

| Campo | Valor |
|---|---|
| Nombre funcional | — (no existía) |
| Ruta / pantalla | — |
| Evidencia | grep de `addEventListener('keydown')`: sólo cierres locales de emoji/modales en `ChatInput.jsx:596-600`, `PrivateChatWindow.jsx:683-685`, `MensajeTarjetaModal.jsx:76-80`; sin `ctrl/meta` globales · `EVIDENCE_CONFIRMED` |
| Qué hacía | Nada. V1 no tenía atajos globales ni paleta. |
| Interacción principal | — |
| Mobile / desktop | — |
| Estado V1 | `UNKNOWN` (no implementado) |
| Equivalente V2 | `MISSING` (tampoco existe) |
| Valor | `LOW` |
| Recomendación | `NEEDS_OWNER_RECALL` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué se incluye.** El brief pedía buscar shortcuts. La conclusión es que **no hay una función perdida**: sería una capacidad nueva. No debe presentarse como “recuperar V1”.

---

### U-51 · Footer editorial y centro de seguridad transversal

| Campo | Valor |
|---|---|
| Nombre funcional | Footer con misión, visión, FAQ, legales y «Centro de Seguridad» |
| Ruta / pantalla | `MainLayout` (todas las rutas de app), ausente en chat y landings SEO |
| Evidencia | `src/components/layout/Footer.jsx:14-40`; `:34` (`openDenunciaModal` por `CustomEvent`, escuchado sólo en `LobbyPage.jsx:234-240`) · `EVIDENCE_CONFIRMED` |
| Qué hacía | Daba acceso permanente a información institucional y legales. El enlace «Centro de Seguridad» abría el modal de denuncia **sólo si estabas en el Lobby**; en el resto de rutas no hacía nada. |
| Interacción principal | Enlaces; un `CustomEvent` frágil para la denuncia. |
| Mobile / desktop | `grid-cols-1 md:grid-cols-3`. |
| Estado V1 | `PARTIAL` |
| Equivalente V2 | `PARTIAL` — hay `/legal/$slug` y un footer de legales en la landing; no hay footer de app ni “centro de seguridad” como superficie. |
| Valor | `LOW` |
| Recomendación | `MERGE` |
| Evidencia | `EVIDENCE_CONFIRMED` |

**Por qué importa.** La información legal no debe depender de recordar una URL. Pero V2 ya tiene el menú de cuenta con «Centro de seguridad», que es mejor que un evento global.

**Riesgo de nostalgia.** Bajo. Si se recupera, que sea un enlace de ruta, no un evento.

---

## 10 · Comparación V1 → V2

Sólo se compara lo auditado. La columna V2 se apoya en lectura directa de `v2-integration/approved` (rutas, `AppShell`, `ChatParts`, `models.ts`, manifiesto de capacidades). Cuando el manifiesto declara una capacidad como no disponible, se marca `DECLARED_NOT_READY` en vez de `MISSING`, porque la decisión ya existe y falta el adaptador.

### 10.1 · Shell y navegación

| Patrón V1 | V1 | V2 | Evidencia V2 | Lectura |
|---|---|---|---|---|
| Nav inferior con badge de pendientes | `ACTIVE` | `PARTIAL` | `AppShell.tsx:150-170` (6 ítems, sin badge) | Se pierde la señal «tienes algo que hacer» |
| Hub «Conecta» unificado (chats + solicitudes + sugerencias) | `ACTIVE` | `REPLACED` | `chat/privados/index.tsx`, `chat/solicitudes.tsx` | V2 separa en tres destinos; más limpio, menos descubrible |
| Privados persistentes (máx. 3, minimizar) | `ACTIVE` | `MISSING` | sólo rutas de página completa | No se puede conversar sin salir de la sala |
| Notificaciones accionables / marcar todas / borrar | `ACTIVE` | `PARTIAL` | `notificaciones.tsx` (leído por ítem) | `markAllRead` declarado `BACKEND_NOT_READY` |
| Push opt-in por intereses | `DEAD_CODE` (no montado) | `MISSING` | `NotificationOptIn.tsx` (honesto, sin push) | V2 ya es honesto; falta el backend |
| PWA instalable + splash | `ACTIVE` | `MISSING` | sin manifest/banner en `src/` | — |
| Aviso de nueva versión | `ACTIVE` | `PARTIAL` | V2 es SSR y recarga en navegación | Bajo valor |
| Tema claro/oscuro | **`DEAD_CODE`** (`DARK_MODE_ENABLED = false`) | **`EXISTS`** | `ajustes/$section.tsx` (Apariencia) | **V2 es mejor**: no se recupera nada |
| Aviso «sin conexión» | `ACTIVE` | `MISSING` | — | En chat la atribución del silencio importa |
| Pantalla de ruta legacy | `ACTIVE` | `PARTIAL` | 404 real + redirect `/chat` | — |

### 10.2 · Chat

| Patrón V1 | V1 | V2 | Evidencia V2 | Lectura |
|---|---|---|---|---|
| Responder con cita | `ACTIVE` | `EXISTS` | `ChatParts.tsx:43-90` | Cubierto |
| Reacciones por mensaje | `ACTIVE` | `MISSING` | `ChatParts.tsx` sólo responde | Coste de participar alto |
| Swipe para responder (mobile) | `ACTIVE` | `MISSING` | `ChatParts.tsx` botón | — |
| Burbuja de respuestas no leídas | `ACTIVE` | `MISSING` | — | Fácil de perder el hilo |
| Emoji picker con recientes | `ACTIVE` | `MISSING` | composer sólo texto | — |
| Imagen en chat (comprimida, 3/h, revelado) | `ACTIVE` | `MISSING` | composer sólo texto | El pipeline de fotos de V2 es de perfil, no de chat |
| «Antes de enviar» / rescate de mensaje | `ACTIVE` | `MISSING` | — | **El hallazgo de producto más fuerte** |
| Scroll manager (nuevos mensajes / no saltar) | `ACTIVE` | `MISSING` | sin lógica en `$threadId.tsx` | — |
| Typing entre personas | `PARTIAL` (nunca visible) | `MISSING` | — | No recuperar: no funcionó |
| Privados grupales | `PARTIAL` (`isGroupChat`) | `MISSING` | `models.ts:84,98` 1:1 | Decisión estructural |
| Filtro de contacto temprano | `ACTIVE` | `MISSING` | — | Seguridad proactiva |
| Compartir contacto con consentimiento | `ACTIVE` | `PARTIAL` | `chat/solicitudes.tsx` | — |
| Sonidos + silenciar | `ACTIVE` | `MISSING` | — | — |

### 10.3 · Descubrimiento y comunidad

| Patrón V1 | V1 | V2 | Evidencia V2 | Lectura |
|---|---|---|---|---|
| Estados de sala 24 h | `DEAD_CODE` | `MISSING` | — | Ya estaba apagado; pieza completa |
| Foro anónimo | `PARTIAL` | `MISSING` | — | Lista muerta; detalle vivo con stubs |
| Actividad de sala (real) | `ACTIVE` | `MISSING` | `chat/salas/index.tsx` (título y descripción) | — |
| Rondas temáticas programadas | `DEAD_CODE` | `MISSING` | — | Cero backend |
| Salas por intención | `ARCHIVED` | `PARTIAL` | salas planas | — |
| Presencia lateral («Usuarios conectados») | `ACTIVE` | `MISSING` | `/personas` como página | — |
| Disponibilidad con caducidad | `ACTIVE` | `DECLARED_NOT_READY` | `app.getAvailability` | Contrato ya previsto |
| Intenciones declaradas («Radar express») | `ACTIVE` | `MISSING` | — | — |
| Oportunidades «1 buena > 10» | `ACTIVE` | `MISSING` | — | — |
| Favoritos de personas | `ACTIVE` | `PARTIAL` | `personas.tsx:20-24` pendiente | Ya en backlog |
| Canales destacados | `PARTIAL` | `MISSING` | `featuredAds` `UNSUPPORTED` | Decisión de negocio |
| Esencias con caducidad | `DEAD_CODE` | `REPLACED` | `/esencias` sin caducidad | V2 lo tiene; falta la caducidad |
| Baúl (like/match/actividad) | `PARTIAL` (flag off) | `PARTIAL` | `/personas` | Decisión de modelo |

### 10.4 · Perfil y confianza

| Patrón V1 | V1 | V2 | Evidencia V2 | Lectura |
|---|---|---|---|---|
| Rol, estado e intereses | `ACTIVE` | `MISSING` | `models.ts:52-60`, `ProfileEditor.tsx` | Hueco de identidad |
| Visibilidad global del perfil | `ACTIVE` | `PARTIAL` | `ajustes/$section.tsx` | Falta en el contrato |
| Tickets de soporte | `ACTIVE` | `MISSING` | — | Sin canal humano |
| Sanción explicada | `ACTIVE` | `MISSING` | — | Fail-closed puede quedar mudo |
| Consola de moderación | `ACTIVE` (cliente) | `MISSING` | `adminPrototype` excluido | No recuperar implementación |
| Álbum + revelado de fotos | **no existía** | `EXISTS` | `perfil.tsx`, `PhotoPresentation.tsx` | **V2-only**: no es un hueco |
| Edad y consentimiento | `PARTIAL` (`AgeVerification`) | `EXISTS` | `/incorporacion`, age-policy | V2 mejor |
| Reportar / bloquear | `ACTIVE` | `PARTIAL` | `safety.block/unblock`; `listOwnReports` `BACKEND_NOT_READY` | — |
| Comentarios de perfil | `PARTIAL` (mocks) | `MISSING` | — | Descartar |
| Insignia/progreso 30 días | `ACTIVE` | `MISSING` | — | Descartar |

### 10.5 · OPIN, notificaciones y plataforma

| Patrón V1 | V1 | V2 | Evidencia V2 | Lectura |
|---|---|---|---|---|
| Reacciones OPIN | `ACTIVE` | `EXISTS` | `OpinActions.tsx:48` (contrato `rules.reactions`) | Cubierto |
| Respuestas y edición de OPIN | `ACTIVE` | `EXISTS` | `OpinActions.tsx:52-70` | Cubierto |
| Ciclo de vida de la intención propia | `ACTIVE` | `PARTIAL` | `opin/index.tsx` | Métricas/interesados no observados |
| Filtros por vista/categoría | `ACTIVE` | `PARTIAL` | `opin/index.tsx:28` chips pendientes | Ya declarado pendiente |
| Seguir / buzón / digest | `ACTIVE` | `PARTIAL`/`MISSING` | `personas.tsx:137` «Seguir» pendiente | `personFollow` |
| Bandeja de conversaciones | `ACTIVE` | `PARTIAL` | `notificaciones.tsx` | — |
| Error boundary y 404 | `ACTIVE` | `EXISTS` | `__root.tsx:32-63,94-95` | Cubierto |
| Footer legal | `PARTIAL` | `PARTIAL` | `index.tsx:97-104` | Sólo landing |
| Empty/loading states | `PARTIAL` | `EXISTS` | `StatePanel` | V2 mejor |

**Lectura de conjunto.** V2 es claramente mejor en lo que ya tiene (SSR, fail-closed, estados vacíos, contrato, álbum/revelado, ajustes). Lo que falta no es pulido: son **capas enteras de producto** —presencia y disponibilidad, identidad expresiva, soporte humano, y el ciclo completo de OPIN— más dos microinteracciones de chat (reacciones y burbuja de no leídos) que son baratas y de alto retorno.

## 11 · Lo que se buscó y no existía

El brief pedía buscar también lo que quizá nunca existió. Estas ausencias son tan útiles como los hallazgos: evitan que un informe las presente como “recuperables”.

| Se buscó | Resultado | Evidencia |
|---|---|---|
| Atajos de teclado globales / paleta de comandos | **No existía.** Sólo `keydown` locales para cerrar modales y emojis. | `U-50`; grep de `addEventListener('keydown')` |
| Menciones (`@usuario`) en chat | **No en chat.** Sí en el detalle del foro, con resaltado y autorelleno (`@nombre`). | `ThreadDetailPage.jsx:85-117` |
| Consentimiento de cookies / banner de cookies | **No existía UI.** No se puede afirmar que no hubiera cookies; sólo que no había surface. `INFERENCE_ONLY` sobre cumplimiento. | grep de `cookie` en `src/` sin coincidencias |
| Selector de idioma / i18n | **No existía.** Todo el producto está en español hardcodeado. | grep de `i18n`/`useTranslation`/`language` sin coincidencias |
| «Eliminar cuenta» desde la UI | **No existía en V1.** En V2 el contrato lo declara `available:false` (`accountDeletion`): es capacidad pendiente, no pérdida. | grep de `deleteAccount`/`Eliminar cuenta` sin coincidencias |
| Historial de sanciones visible al usuario | **No existía.** Sólo el aviso al iniciar sesión (`U-31`). | `AuthContext.jsx:509-520` |
| Álbum de fotos de perfil / revelado | **No existía en V1** (`hasPhotoAlbum: false`). Es una función **nueva de V2**, no una pérdida. | auditoría de perfil y medios |
| Encuestas, historias/highlights, destacados | **No existían como producto.** Las coincidencias de `historia/story` son textos de historial. | grep en `src/components` |
| Boost de engagement / métricas infladas | **Existía el servicio, desactivado** (`ENGAGEMENT BOOST DESACTIVADO`) y sin importadores. No se recupera. | `engagementBoostService.js:2`, `F-23` |
| Videollamada / video chat | **No funcional.** Rutas y landings que redirigen; sin implementación. | `F-25` |
| Búsqueda global | **Parcial.** V1 buscaba dentro de «Conecta» y del selector de salas, no en todo el producto. V2 tiene búsqueda en Personas y privados. | `ChatBottomNav.jsx:759`, `RoomsModal.jsx:65` |

**Límite declarado.** La auditoría es estática: no se ejecutó V1 (sin credenciales ni backend), no se abrió sesión y no se probó comportamiento en dispositivo. Todo lo marcado `INFERENCE_ONLY` —destino de una fila del lobby, cumplimiento de cookies— no debe citarse como hecho verificado.

## 12 · Agrupaciones pedidas

### HIGH VALUE TO RECOVER

Ordenados por **retorno sobre coste**, no por valor absoluto. «Necesita» indica qué bloquea: `LOCAL` = sólo frontend de V2; `CONTRATO` = capacidad ya declarada en el manifiesto; `BACKEND` = adaptador nuevo; `DECISIÓN` = criterio de producto.

> `U-14` figura aquí por su retorno aunque su ficha lo clasifica `REIMAGINE`: el **patrón** se recupera, su vocabulario y plantillas no.

| # | ID | Patrón a recuperar | Por qué primero | Necesita |
|---|---|---|---|---|
| 1 | `U-14` | «Antes de enviar»: detecta saludo de bajo contexto, ofrece chips y ejemplo, y permite «Enviar igual» sin bloquear | Ataca la primera causa de silencio en una sala: el «hola» que nadie responde. Es local y reversible. | `LOCAL` |
| 2 | `U-40` | Reacciones por mensaje + burbuja de respuestas no leídas + swipe para responder | Participar sin redactar y no perder el hilo. La burbuja y el swipe son locales. | `LOCAL` / `CONTRATO` (reacciones) |
| 3 | `U-01` | Hasta 3 privados persistentes, minimizados, con historia reciente | Sin esto, mirar un privado te expulsa de la sala. Es la queja estructural del chat de V1. | `LOCAL` |
| 4 | `U-02` | Hub único «Conecta»: chats, solicitudes, sugerencias y búsqueda en una pantalla | V2 ya tiene las tres superficies; falta unirlas. Reduce navegación y hace descubrible lo pendiente. | `LOCAL` |
| 5 | `U-04` | Notificaciones con acción: marcar todas, borrar, aceptar/rechazar y enlace al contexto | Con volumen, el «leído por ítem» de V2 deja de ser usable. | `CONTRATO` (`markAllRead` `BACKEND_NOT_READY`) |
| 6 | `U-39` | Ficha de acciones por persona, con límite diario visible | Freno anti-spam más simple y lugar único para todo lo social. | `LOCAL` + `BACKEND` (contadores) |
| 7 | `U-34` | Columna «Usuarios conectados» con presencia, privado y no leídos | Responde «¿con quién hablo?» sin escribir al vacío. | `LOCAL` (lectura de presencia) |
| 8 | `U-37` | «Disponible ahora»: pocas personas con motivo y acción directa | Convierte la lista en decisión; encaja con `/personas`. | `LOCAL` |
| 9 | `U-35` | Disponibilidad con caducidad | Consentimiento explícito de estar abierto, sin estado zombi. | `CONTRATO` (`app.getAvailability`) |
| 10 | `U-03` | Badges de pendientes en la nav inferior | Señal barata de «hay algo que hacer». | `LOCAL` (derivado) |
| 11 | `U-30` | Tickets de soporte con estado y seguimiento | Único canal humano; sin él, todo problema se vuelve un reporte. | `BACKEND` |
| 12 | `U-21` | Estados de sala de 24 h con reacciones | Formato efímero de bajo coste; no existe nada equivalente en V2. | `BACKEND` |
| 13 | `U-22` | Foro anónimo de apoyo, con anonimato real y moderación | Único modo «leer sin hablar»; recuperable como idea, no como código. | `BACKEND` + `DECISIÓN` |
| 14 | `U-42` | Bandeja de conversaciones dentro de notificaciones | Centro de mensajería; V2 ya tiene el `intent` sin explotar. | `CONTRATO` / `BACKEND` |
| 15 | `U-45` | Ciclo de vida de la intención OPIN (métricas, interesados, invitar, cerrar) | Cierra el bucle de publicar: sin retorno, OPIN se abandona. | `BACKEND` |
| 16 | `U-46` | Buzón interno y «desde tu última visita» | Alternativa segura a compartir contacto externo. | `CONTRATO` (`personFollow`) |
| 17 | `U-05` | Push opt-in por intereses | V2 ya tiene el opt-in honesto; falta el transporte. | `CONTRATO` (`push.*`) |
| 18 | `U-06` | Toasts de invitación y mensaje directo | Hace visible un privado sin abandonar la sala. | `LOCAL` |
| 19 | `U-10` | PWA instalable con splash | Uso recurrente sin tienda. | `LOCAL` |
| 20 | `U-13` | Emoji picker con recientes (y adjuntar imagen si hay backend) | El composer de V2 es sólo texto. Emojis es local; imagen necesita almacenamiento. | `LOCAL` / `BACKEND` |
| 21 | `U-15` | Scroll manager: no saltar al fondo si la persona está leyendo | Detalle que evita perder mensajes. | `LOCAL` |
| 22 | `U-25` | Rondas temáticas por reloj | Masa crítica sin simular usuarios; cero backend. | `LOCAL` |
| 23 | `U-49` | Aviso «sin conexión» | Cambia la atribución del silencio. | `LOCAL` |
| 24 | `U-48` | Pantalla de ruta legacy con destino | Evita que un enlace viejo parezca un error. | `LOCAL` |

**No se recomienda empezar por** el foro, los estados ni los tickets aunque sean de valor alto: los tres necesitan backend y moderación, y bloquearían el resto. El orden propuesto entrega valor visible en V2 sin tocar contratos.

### INTERESTING TO REIMAGINE

La idea sirve; la implementación de V1 no se copia.

| ID | Patrón | Qué conservar | Qué cambiar |
|---|---|---|---|
| `U-14` | Entrenador de primer mensaje | La prevención no bloqueante: avisar antes de enviar y permitir enviar igual | El vocabulario de rol hardcodeado y las plantillas que suenan a guion |
| `U-18` | Filtro de contacto temprano | Advertir antes de abrir un privado con poca interacción previa | El texto literal y el umbral; debe ser configurable y explicable |
| `U-28` | Perfil expresivo | Rol, estado e intereses como señales de compatibilidad | Taxonomía abierta, opción de no declarar, moderación del estado |
| `U-36` | «Radar express» | Intención declarada, con caducidad y microcopy que explica qué significa | Las etiquetas explícitas («Hot», «Paja»); usar un vocabulario compatible con V2 |
| `U-27` | Señales de vida de sala | Que una sala vacía no parezca muerta | Una sola línea con datos reales, no una franja de badges |
| `U-07` | Modo privacidad / ScreenSaver | Ocultar el chat de una mirada ajena, con salida clara | El salvapantallas de V1 es un parche visual; deber ser bloqueo real |
| `U-12` | Tema personalizado | Que la persona elija acento y tipografía | V1 inyectaba colores arbitrarios (contraste); usar tokens y validar contraste |
| `U-16` | Sonidos + silencio | Control de sonido por dispositivo | El set de sonidos y la dependencia de autoplay |
| `U-11` | Recarga por nueva versión | Avisar de una versión nueva sin perder estado | V2 es SSR; sólo tiene sentido como aviso, no como recarga forzada |
| `U-31` | Sanción explicada | Decir por qué no hay acceso y a quién escribir | Nada: V1 no daba apelación ni fecha de fin |
| `U-43` | Lobby «Conversaciones recientes» + «Tu Actividad» | Volver a lo pendiente | Contadores y «Nivel»; medir lo útil (sin responder), no lo enviado |

### NEEDS OWNER MEMORY

Estas no se deciden con código. Cada una necesita una respuesta del owner antes de tocar V2.

| ID | Patrón | La pregunta que sólo el owner puede responder |
|---|---|---|
| `U-09` | Chat como invitado + onboarding de apodo | ¿El invitado sigue siendo la puerta de entrada (sin límite de tiempo) o V2 lo eliminó por decisión? |
| `U-08` | Franja «En privado ahora» | ¿Mostrar que alguien está en un privado es información útil o exposición innecesaria? |
| `U-17` | Privados grupales | ¿El modelo de V2 es estrictamente 1:1 por diseño o es una limitación temporal del contrato? |
| `U-20` | «Está escribiendo» | ¿Se quiere presence en tiempo real entre personas, o el producto debe evitar esa presión? |
| `U-23` | Salas por intención | ¿Se consolidaron por estrategia o por falta de masa? Decide si vuelven como salas o como filtros. |
| `U-24` | Canales destacados / publicidad | ¿La publicidad sigue siendo línea de ingreso? Si sí, hace falta inventario real y política. |
| `U-32` | Consola de administración | ¿Quién modera y con qué herramienta, ahora que V2 no tiene panel? |
| `U-41` | «Sala privada sugerida» / «Conectar al azar» | ¿Se quiere conexión aleatoria? Si sí, el motivo mostrado debe ser verificable. |
| `U-44` | «Próximamente»: Personas cerca, Eventos | ¿Qué se hará con GPS y eventos: se retiran o se retoman con el copy de privacidad de V1? |
| `U-47` | Baúl: like/match/actividad | ¿El descubrimiento es por solicitud/consentimiento (V2) o por like mutuo (V1)? |
| `U-50` | Atajos / paleta de comandos | No existían. ¿Son una capacidad nueva que se quiere, o fuera de alcance? |

**Recordatorio de contexto.** Varias respuestas ya están insinuadas por el propio V2 y no deberían reabrirse sin motivo: GPS exacto está descartado (sólo comuna), el tema es preferencia de dispositivo, y la actividad no se inventa. Las preguntas de esta tabla son las que **no** tienen respuesta en el código actual.

### ALREADY COVERED BY V2

V2 ya resuelve estos patrones. No son huecos y no deben entrar en un plan de recuperación.

| V2 ya tiene | Mejor que V1 porque |
|---|---|
| Tema claro/oscuro en Ajustes → Apariencia | El de V1 estaba **muerto** (`DARK_MODE_ENABLED = false`); V2 lo tiene cableado |
| Álbum de fotos y revelado con consentimiento | V1 **no tenía** álbum; esto es producto nuevo de V2 |
| Edad y consentimiento (`/incorporacion`) | V2 lo trata como flujo de cumplimiento; V1 era un modal suelto |
| OPIN con reacciones, respuestas y edición | V2 lo hace por contrato (`OpinActions.tsx`), no con estado local |
| Responder con cita en chat | `ChatParts.tsx:43-90` ya lo tiene |
| Error boundary y 404 real | `__root.tsx:32-63,94-95`; V1 terminaba en redirect a `/chat/principal` |
| Estados vacíos y de carga | `StatePanel`; V1 mezclaba placeholders con mocks |
| Opt-in de notificaciones honesto | `NotificationOptIn.tsx` dice que no hay push; V1 tenía un menú huérfano |
| Esencias | V2 las tiene con contrato; a V1 le faltaba la caducidad (`F-07`) |

**Parcialmente cubiertos — fusionar, no reconstruir:**

| ID | Patrón | Qué hace V2 hoy | Qué falta |
|---|---|---|---|
| `U-19` | Compartir contacto con consentimiento | Solicitudes y revelado | El intercambio explícito de contacto |
| `U-26` | Favoritos de personas | «Favoritos» declarado como filtro pendiente (`personas.tsx:20-24`) | Cablearlo; no crear superficie nueva |
| `U-29` | Perfil visible | Ajustes de privacidad | Que la preferencia entre en `ProfilePatch` |
| `U-38` | «Resolución rápida» | `/personas` + `/chat/salas` | Un embudo, no un panel denso |
| `U-51` | Footer legal | Footer de la landing (`index.tsx:97-104`) | Footer de app y «Centro de seguridad» como ruta |

### LEGACY UX TO DISCARD

### Patrones de producto

| ID | Patrón | Motivo |
|---|---|---|
| `U-33` | Anillos, progreso de 30 días y comentarios de perfil | El progreso premia constancia, no calidad; los comentarios eran mocks («Carlos», «Matias») |
| `U-20` | «Está escribiendo» | Emitía la señal y nunca la mostraba; en privado estaba apagado por bandera |
| `U-50` | Atajos / paleta | No existía; no es una pérdida |

### Código y superficies que no deben recuperarse

| Superficie | Evidencia | Motivo |
|---|---|---|
| `ChatSecondaryPage.jsx` (974 líneas, sin ruta) | `src/pages/ChatSecondaryPage.jsx` | Duplicado inalcanzable, además con un bug de props en `ReplyIndicator` |
| `ChatLandingPage` y `CompanionWidget` | import comentado en `ChatPage.jsx:27-28`; 0 importadores | Experimentos huérfanos |
| `AdCarousel` | seis anuncios hardcodeados (`Bar Rainbow`, `Hotel Boutique Pride`) con `ejemplo.com` | Contenido ficticio; enlazaría a la nada |
| `LobbyPage.new.jsx` | «🎮 50+ activos» y testimonio «Diego, 31 años» | Prueba social fabricada: contradice la doctrina de V2 |
| `PrivateMatchSuggestionCard` | «Chactivo los conectó porque ambos están en línea ahora» | Afirmación de sistema hardcodeada, no un dato |
| `DistanceBadge` / `LocationPermissionBanner` | 0 importadores | V2 ya decidió: comuna, nunca distancia |
| `ThreadDetailPage` fechas y votos | `:105-108` | `formatTime` siempre «Hace un momento»; votos sólo de estado local |
| `ForumThreadDetailPage.jsx` | 0 bytes | Resto |
| `*.backup`, `*.new`, `presenceService.js.disabled` | varios | Sedimento, no producto |

### Riesgos de fidelidad detectados al auditar V1

- **Contradicción de seguridad en OPIN:** el compositor ofrece contacto por WhatsApp/SMS (`OpinComposerPage.jsx:480-523`) mientras advierte «No publiques telefonos, WhatsApp ni redes» (`:585`). Es una decisión de producto pendiente, no un patrón a copiar.
- **Taxonomía cerrada de rol:** «Soy Activo/Pasivo/Versátil» (`ChatInput.jsx:68-71`) deja fuera identidades; recuperar el concepto exige rediseñarla.
- **Persona del creador hardcodeada:** «Hola, soy Daniel Falcon» (`LobbyPage.jsx:501`); necesita verificación del owner antes de reutilizarse.
- **Fechas y motivos falsos:** el foro dice siempre «Hace un momento» y la tarjeta de match afirma un motivo no calculado. Ambos violan el principio de V2 de no inventar señales.

---

## 13 · Veredicto

`CHACTIVO_V1_FORGOTTEN_UX_FEATURES_AUDIT_READY`

Auditoría e índice entregados. **Ninguna funcionalidad implementada; ningún archivo de V1 o V2 modificado; sin SQL, sin backend, sin Production, sin deploy, sin commit.** La recuperación de cualquiera de los patrones enumerados requiere autorización explícita del owner.
