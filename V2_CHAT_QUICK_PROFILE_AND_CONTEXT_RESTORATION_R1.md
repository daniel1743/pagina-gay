# V2_CHAT_QUICK_PROFILE_AND_CONTEXT_RESTORATION_R1

## Alcance ejecutado

Implementación limitada al seam autorizado de avatar/nombre de mensajes y a una superficie local de Quick Profile. No se modificó `Modal`, `ChatShell`, geometría del transcript, composer, miembros, navegación mobile, Privados, Solicitudes, stickers, reacciones, replies, spacing, tipografía ni colores.

## Archivos fuente cambiados

1. `v2-integration/approved/src/components/v2/ChatParts.tsx`
   - Añadido `ChatQuickProfile` local que reutiliza `Modal` con `variant="drawer"`.
   - Muestra únicamente `authorProfileId`, `authorDisplayName` y `authorAvatarPresentation` ya presentes en `MessageVM.author`.
   - Añadidos triggers accesibles de avatar y nombre en `MessageBubble`.
   - `MessageList` mantiene el estado del overlay en el mismo árbol del transcript.
2. `v2-integration/approved/src/review/ReviewRoomThread.tsx`
   - Añadidos triggers equivalentes en el mensaje de review para que `/__review?audit=full` pueda demostrar el flujo.
   - Los datos continúan siendo review-only.

No se añadió lectura `profile.get`, edad, barrio, intención, OPIN, presencia, relación privada, bloqueo ni reveal. El enlace `Ver perfil completo` usa el `authorProfileId` existente.

## Restauración de contexto

El overlay se monta dentro del `MessageList` y `Modal` usa portal. El thread, `useChatScroll`, composer y selección de reply no se desmontan al abrir/cerrar. Escape, backdrop y X llaman a `onClose`; el `Modal` existente restaura foco sin modificaciones.

La navegación posterior a `Ver perfil completo` sigue siendo una navegación de ruta y no promete restaurar scroll tras desmontar el thread.

## Evidencia source-level

- Avatar trigger: `ChatParts.tsx:328-330`.
- Name trigger: `ChatParts.tsx:353-354`.
- Overlay: `ChatParts.tsx:216-236`.
- Estado local en el mismo transcript: `ChatParts.tsx:446-471`.
- Review trigger y overlay: `ReviewRoomThread.tsx:105,110,161-168,198,212`.
- Modal sin modificación: `src/components/v2/ui/Modal.tsx` sin cambios.

## Validación

```text
QUICK_PROFILE_IMPLEMENTED = YES (source-level; runtime blocked)
AVATAR_TRIGGER = PASS (source-level)
NAME_TRIGGER = PASS (source-level)
EXISTING_QUICKVIEW_REUSED = PARTIAL (pattern/data discipline reused; local Chat surface)
EXISTING_MODAL_REUSED_WITHOUT_MODIFICATION = YES
CHAT_THREAD_REMAINS_MOUNTED = YES (overlay-local)
SAME_ROOM_AFTER_CLOSE = PASS (source-level)
SAME_SCROLL_AFTER_CLOSE = PASS (source-level)
DRAFT_PRESERVED = PASS (source-level)
REPLY_STATE_PRESERVED = PASS (source-level)
FOCUS_RESTORED = PASS (Modal source-level)
FULL_PROFILE_CONTEXT_RETURN = BLOCKED_FOR_FUTURE_GATE
FAKE_PRODUCTION_DATA_ADDED = NO

FROZEN_ELEMENTS_PRESERVED = 19/19
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0 (scoped gate)
BACKEND_CHANGED = NO
SUPABASE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
TYPECHECK = PASS
RUNTIME_VISUAL_CERTIFICATION = ENVIRONMENT_BLOCKED
VITEST = ENVIRONMENT_BLOCKED
```

El harness no pudo arrancar: Vite/Vitest fallan durante `externalize-deps` con `child_process.spawn -> EPERM` y el binding nativo de Tailwind no cargable. No se modificó el entorno para evitarlo. Quedan pendientes capturas runtime en 360×800, 390×844, 430×932 y 1440×900, además de mediciones de scroll en navegador.

## Veredicto

`V2_CHAT_QUICK_PROFILE_AND_CONTEXT_RESTORATION_R1_PARTIAL`

El flujo está implementado de forma aislada y el typecheck pasa. La certificación visual/behavioral runtime requiere un runner externo que pueda iniciar Vite/Vitest.
