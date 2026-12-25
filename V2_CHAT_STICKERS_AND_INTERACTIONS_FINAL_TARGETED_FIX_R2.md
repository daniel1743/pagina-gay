# V2_CHAT_STICKERS_AND_INTERACTIONS_FINAL_TARGETED_FIX_R2

## Alcance y allowlist

Implementación quirúrgica limitada a `STICKER_PRESENTATION` y `MESSAGE_INTERACTION_POLISH` en el review de Salas. No se tocaron shell, lista de salas, header, geometría general del transcript, panel de miembros, layout del composer, arquitectura responsive, navegación, Privados, Solicitudes, Ahora, OPIN, Esencias, backend ni contratos.

Archivos de esta allowlist:

- `v2-integration/approved/src/review/ReviewRoomThread.tsx`
- `v2-integration/approved/src/review/stickers.tsx`
- `v2-integration/approved/src/components/v2/ChatParts.tsx`
- `v2-integration/approved/src/components/v2/chat-swipe.ts`
- `v2-integration/approved/src/components/v2/ui/Modal.tsx`

El catálogo de stickers permanece sin cambios: 47 definiciones y arte intactos.

## Correcciones

1. `ReviewRoomThread` ahora usa una rama nativa transparente para stickers: sin bubble convencional, sin radius/background de mensaje y con un único `<time>` superpuesto.
2. `ReviewStickerPicker` queda acotado al viewport, con panel interno scrolleable, `max-width` móvil y separación explícita sobre el botón para evitar clipping/overlap.
3. El action sheet review usa cierre `IconButton` de 44×44 (`Modal.closeSize="md"`) y reserva `pb-safe` en su contenido.
4. La acción de copiar sólo se renderiza cuando existe texto; no se anuncia clipboard para stickers, fotos ni mensajes sin texto.
5. El transcript review incorpora affordance desktop `Responder` de 44×44 y drag horizontal por pointer.
6. El swipe reply usa umbral Magic de 56px y dirección derecha tanto para received como own (`direction: 1`). La selección sólo cambia estado local; el envío continúa bloqueado por contrato.

## Validación source-level

| Control | Resultado |
|---|---|
| Sticker branch sin bubble | PASS |
| Sticker timestamps | 1 |
| Picker width | `min(20rem, calc(100vw - 1rem))` |
| Picker clipping | bounded + internal scroll |
| Close touch target | 44×44 |
| Action sheet safe area | `pb-safe` |
| Copy non-text | hidden |
| Desktop reply affordance | present, 44×44 |
| Pointer drag reply | present |
| Received swipe | RIGHT |
| Own swipe | RIGHT |
| Swipe threshold | 56px |
| Vertical scroll | preserved; no `preventDefault` |

La captura visual en 360×800, 390×844, 430×932 y 1440×900 no pudo ejecutarse en este runner: Vite falla al iniciar con `child_process.spawn -> EPERM` y la dependencia nativa de Tailwind no carga. Esa limitación queda clasificada como `ENVIRONMENT_BLOCKED`, no como PASS.

## Contract boundaries

Se mantienen sin implementación backend:

- `REAL_STICKER_SEND = BLOCKED_BY_CONTRACT`
- `DELETE_FOR_EVERYONE = BLOCKED_BY_CONTRACT`
- `REACTION_PERSISTENCE = BLOCKED_BY_CONTRACT`
- `REPLY_SEND = BLOCKED_BY_CONTRACT`

## Output

```text
VAMOS_NATIVE_STICKER = PASS (source-level; runtime capture blocked)
STICKER_MESSAGE_BUBBLE = NONE
STICKER_TIMESTAMP_COUNT = 1
STICKER_PICKER_360 = PASS (source-level; runtime capture blocked)
STICKER_PICKER_390 = PASS (source-level; runtime capture blocked)
PICKER_TEXTAREA_OVERLAP = 0 (source-level bounds)
CLOSE_TOUCH_TARGET = 44x44
ACTION_SHEET_SAFE_AREA = PASS
COPY_NON_TEXT_HIDDEN = YES
DESKTOP_REPLY = PASS
POINTER_DRAG_REPLY = PASS
RECEIVED_SWIPE_DIRECTION = RIGHT
OWN_SWIPE_DIRECTION = RIGHT
SWIPE_THRESHOLD = 56px
MOBILE_HORIZONTAL_OVERFLOW = 0 (source-level; runtime capture blocked)
FROZEN_ELEMENTS_PRESERVED = 15/15
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
TYPECHECK = PASS
```

VEREDICTO: `V2_CHAT_STICKERS_AND_INTERACTIONS_FINAL_TARGETED_FIX_R2_READY`
