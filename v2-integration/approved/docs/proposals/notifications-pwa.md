# Propuesta: Notificaciones — experiencia PWA (sin push real)

Estado: **propuesta frontend implementada**, sin backend de notificaciones push. Componente en `src/components/v2/notifications/NotificationOptIn.tsx`; visible globalmente tras elegibilidad en AppShell, en `/notificaciones` y en Ajustes → Notificaciones. Diseño de entrega 4 congelado en revisión 5.

## Qué incluye

- **Prompt educativo propio**: explica qué notificaciones existen (mensajes, solicitudes, respuestas OPIN) antes de pedir nada.
- **Permiso nativo sólo tras acción explícita**: `Notification.requestPermission()` se llama únicamente desde el botón "Activar notificaciones"; nunca al cargar.
- **Estados reales**: `default`, `granted`, `denied` (con guía para reactivar desde el navegador) y no soportado; se lee el permiso real del navegador, no se inventa.
- **Ajustes informativos**: categorías de notificación como preferencias de presentación, sin efecto real hasta que exista el servicio.
- **Instalabilidad**: `public/manifest.webmanifest` + iconos (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`) y meta theme-color. Sólo manifest: **sin service worker, sin push, sin VAPID, sin caché offline**.

## Qué NO incluye (explícito)

- No hay servidor push, suscripciones, claves VAPID ni worker de mensajería. `granted` significa sólo que el navegador permite notificaciones locales; ninguna notificación real se envía.
- No se promete entrega de notificaciones en la UI; el estado granted se describe como "permiso concedido", no como servicio activo.

## Trabajo de ingeniería pendiente

1. Servicio push real (suscripciones, VAPID, worker de mensajería separado del app-shell).
2. Persistencia remota de las preferencias por categoría.
3. Vinculación con `notifications.list`/streams del contrato canónico.

## Identidad y alcance — Revisión 5

Prompt global de primera entrada elegible; “Ahora no” usa dismissal sólo de sesión. Campana siempre visible, badge sólo con conteo real conocido/no cero y operación certificada. Manifest `start_url: /ahora`. La captura histórica de permiso default usó stub explícito; no prueba entrega push.

Push real es **P0_MANDATORY** por decisión posterior. El contrato `2.0.0-design.2` (R7.0C) retiró `pushExternal` y clasifica `push.subscribe`, `push.unsubscribe` y `push.subscriptionStatus` como `NOT_IMPLEMENTED_YET` con `available: false`; la implementación sigue pendiente de un gate de backend autorizado. Esta entrega no incorpora service worker, backend push, VAPID ni promesa de entrega. `realtime.notifications` requiere certificación independiente de `notifications.list`.
