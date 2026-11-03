# V2 Review — Chat / Salas Magic restructure visual parity R1

Implementación review-only para `/__review?audit=full`. Privados, Solicitudes y navegación OPIN quedaron intactos.

## Alcance implementado

- Lista de Salas review con icono, nombre completo, preview, timestamp y unread.
- Hilo de sala review mobile-first, reutilizando `ChatShell`, back móvil, `100dvh`, `visualViewport` y composer existente.
- Header de sala con marca, título, descripción y acción de miembros.
- Transcript demo rico: avatar, autor, hora, mensaje largo, reply, reacciones, media, sticker y estado de moderación.
- Panel desktop y drawer móvil de miembros demo con avatar, presencia, chip/status y affordance de perfil.
- Media demo en `src/review/demo-data.ts`; no se toca `PhotoPresentation` ni el contrato productivo.

## Output

```text
CHAT_ROOMS_RESTRUCTURE_IMPLEMENTED = YES
ROOM_LIST_RICH_PREVIEWS = YES
ROOM_HEADER_ENRICHED = YES
DEMO_TRANSCRIPT_RICH = YES
DEMO_AVATARS_VISIBLE = YES
DEMO_REPLIES_VISIBLE = YES
DEMO_REACTIONS_VISIBLE = YES
DEMO_MEDIA_VISIBLE = YES
DEMO_STICKERS_VISIBLE = YES
DEMO_MODERATION_STATE_VISIBLE = YES
ROOM_MEMBERS_DEMO_VISIBLE = YES
MOBILE_FIRST_IMPLEMENTATION = YES
MOBILE_ROOMS_NAVIGATION = PASS (source)
MOBILE_CONVERSATION = PASS (source)
MOBILE_ROOM_INFO = PASS (source)
MOBILE_COMPOSER = PASS (source)
MOBILE_KEYBOARD_SAFETY = NOT_TESTABLE (sin teclado virtual en este runner)
MOBILE_BOTTOM_NAV_SAFETY = PASS (source)
MOBILE_SAFE_AREA = PASS (source)
MOBILE_HORIZONTAL_OVERFLOW = NOT_MEASURED
MOBILE_TOUCH_TARGETS = PASS (source)
DESKTOP_LAYOUT = PASS (3 columnas desde xl)
PWA_MOBILE_READY = NO
PRIVADOS_CHANGED = NO
REQUESTS_CHANGED = NO
OPIN_NAV_CHANGED = NO
PRODUCTION_FAKE_DATA = 0
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
OWNER_VISIBLE_DELTA = HIGH
TYPECHECK = PASS
BUILD = ENVIRONMENT_BLOCKED (Bun no disponible)
```

`MOBILE_HORIZONTAL_OVERFLOW` no se marca `0` sin una medición real en 360/390/430/768. El CSS review usa `min-w-0`, `overflow-x-hidden` en el transcript y media con `max-width`; la certificación final debe comprobar `document.body.scrollWidth` en esos viewports. La arquitectura de teclado existente queda preservada, pero no se inventa un PASS sin teclado virtual.

## Archivos

- `v2-integration/approved/src/review/ReviewRoomThread.tsx`
- `v2-integration/approved/src/review/ReviewRoomsPane.tsx`
- `v2-integration/approved/src/review/fixtures.ts`
- `v2-integration/approved/src/review/demo-data.ts`
- `v2-integration/approved/src/components/v2/RoomsPane.tsx` (branch review-only)
- `v2-integration/approved/src/routes/_app/chat/salas/$threadId.tsx` (branch review-only)

## Validación

`npm run typecheck` pasó. `npm run build` no pudo iniciar porque el script requiere Bun y el runner reportó `"bun" no se reconoce como un comando interno o externo`; no se modificó el entorno ni el disco.

## Veredicto

`V2_REVIEW_CHAT_ROOMS_MAGIC_RESTRUCTURE_VISUAL_PARITY_PARTIAL`

La implementación visual está completa para review; queda pendiente la certificación reproducible de overflow y teclado móvil antes de declarar `PWA_MOBILE_READY`.
