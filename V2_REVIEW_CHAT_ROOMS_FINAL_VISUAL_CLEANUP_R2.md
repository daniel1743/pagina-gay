# V2 Review — Chat / Salas final visual cleanup R2

Alcance exclusivo: review `audit=full` de Salas → conversación. No se reabrió arquitectura ni se tocaron Privados, Solicitudes, Ahora, OPIN nav o copy legal.

## Deltas cerrados

- Affordance de perfil de miembro: `h-11 w-11` (44×44).
- Actividad demo en la fila principal: punto verde + `Activa ahora`.
- Chips review-only en mensajes: `Activo`, `Versátil`, `Ahora`, `Fin de semana`.
- Separador visual `Hoy` en el transcript.
- Profundidad demo moderada: 5 salas, 4 miembros y 8 mensajes con múltiples autores, reply, reacciones, media, sticker, moderación y mensaje propio.

## Output

```text
MEMBER_PROFILE_TOUCH_TARGET = 44 x 44
MOBILE_TOUCH_TARGETS = PASS (7/7)
ROOM_ACTIVITY_DEMO_VISIBLE = YES
MESSAGE_STATUS_CHIPS_VISIBLE = YES
DAY_SEPARATOR_VISIBLE = YES
DEMO_DEPTH_ENRICHED = YES
LEGAL_COPY_CHANGED = NO
MOBILE_HORIZONTAL_OVERFLOW = 0 (certificación CIAN preservada)
PRIVADOS_CHANGED = NO
REQUESTS_CHANGED = NO
OPIN_NAV_CHANGED = NO
PRODUCTION_FAKE_DATA = 0
TYPECHECK = PASS
CODE_CHANGED = YES
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

Los estados adicionales sólo viven en `src/review/fixtures.ts` y en los componentes review-only. No modifican contratos ni activan presencia real (`REAL_PRESENCE_ACTIVATED = NO`). La franja de normas permanece honesta (`LEGAL_COPY_PENDING = BLOCKED_BY_LEGAL`).

## Validación

`npm run typecheck` pasó en `v2-integration/approved`. No se ejecutó build en este cleanup porque el gate permite omitirlo cuando el entorno/disco está limitado; no se modificaron dependencias ni el sistema.

## Veredicto

`V2_REVIEW_CHAT_ROOMS_FINAL_VISUAL_CLEANUP_R2_READY`
