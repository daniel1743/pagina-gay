# V2_MAGIC_OPIN_VISUAL_AND_INTERACTION_RECOVERY_R1

## Alcance

Recuperación bounded y review-only de OPIN contra el ZIP Magic verificado. La composición sólo se activa en `/__review` con `audit=full`; OPIN y Esencias permanecen ocultos en producción. No se añadieron operaciones de contrato, persistencia falsa ni backend.

Magic SHA256 verificado:

`C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE`

## Inventario previo

### Files to modify

| Archivo | Por qué es necesario |
|---|---|
| `v2-integration/approved/src/review/HiddenSurfacesReview.tsx` | Composición OPIN review-only: header, filtros, rail de Esencias, cards, menus y flujos locales. |
| `v2-integration/approved/src/review/fixtures.ts` | Extender el dataset demo central existente con metadata OPIN, own/other, active/paused, foto/text-only y presencia. |

No se modificaron `Modal.tsx`, shell, navegación, componentes de Chat, contratos ni producción.

### Magic source files used

- `src/pages/OpinFeed.tsx`
- `src/pages/OpinDetail.tsx`
- `src/components/opin/OPINCard.tsx`
- `src/components/opin/OPINComposer.tsx`
- `src/components/opin/EsenciaRail.tsx`

### V2 source files used

- `src/review/HiddenSurfacesReview.tsx`
- `src/review/fixtures.ts`
- `src/components/v2/OpinActions.tsx`
- `src/components/v2/views.tsx`
- `src/components/v2/SafetyActions.tsx`
- `src/components/v2/ui/Menu.tsx`
- `src/routes/_app/opin/index.tsx`

## Implementación review-only

- Header con `OPIN`, `Crear OPIN` y botón circular `?`; se retiró el botón grande “Cómo funciona”.
- Filtros locales en orden Magic exacto: `Todos`, `Esencias`, `Siguiendo`, `Mis OPIN`, `Conversar`, `Amistad`, `Planes`, `Esta noche`, `Deporte`, `Cultura`.
- Rail de Esencias inmediatamente debajo de filtros, con `Tu esencia`, varias tarjetas, avatar/presencia, texto breve, tiempo y etiqueta `Efímeras · desaparecen solas`.
- Feed en columnas CSS (`1 → 2 → 3`) sin alturas forzadas, mezclando cards con media y text-only.
- Cards con avatar, presencia online cuando el fixture lo indica, nombre/edad, barrio, tiempo relativo, categoría, estado `Activo`/`Pausado`, chips, título, cuerpo, likes, comentarios y CTA privado.
- Like con toggle/count local determinista; no persiste y no confirma backend.
- Comentarios conservan affordance y contador; el detalle sigue siendo navegación review.
- Menú de tres puntos de 44×44:
  - Otros: `Ver perfil`, `Reportar OPIN`, `Bloquear a <nombre>`.
  - Propio: `Editar`, `Pausar/Reanudar`, `Cerrar`, `Eliminar`, todos demostrados como acciones locales sin persistencia.
- Reporte y bloqueo muestran UI real de revisión y cierran sin recibo falso; estados documentan `BLOCKED_BY_SAFETY_CAPABILITY`.
- CTA `Escribir en privado` visible para otros; sólo muestra estado `BLOCKED_BY_PRIVATE_CHAT_CONTRACT` y no crea conversación.

## URL y runtime

```text
V2_OPIN_REVIEW_URL = http://localhost:4390/__review?embed=1&path=%2Fopin&audit=full
PORT = 4390
AUDIT = full
EMBED = 1
```

El intento real de iniciar Vite en `4390` falló con `child_process.spawn -> EPERM` y error de dependencia nativa Tailwind. Por tanto:

```text
HTTP_STATUS = ENVIRONMENT_BLOCKED
RUNTIME_VISUAL_CERTIFICATION = ENVIRONMENT_BLOCKED
```

No se declara HTTP 200 ni PASS visual sin captura real. El owner/CIAN puede abrir la URL desde la terminal externa verificada.

## Output

```text
OPIN_HEADER_MAGIC_PARITY = PASS (source-level)
OPIN_FILTERS_MAGIC_PARITY = PASS (source-level)
OPIN_ESENCIAS_RAIL = PASS (source-level)
OPIN_CARD_MEDIA_PARITY = PASS (source-level)
OPIN_CARD_METADATA_PARITY = PASS (source-level)
OPIN_FEED_COMPOSITION_PARITY = PASS (source-level)

LIKE_AFFORDANCE = PASS
LIKE_REVIEW_LOCAL_STATE = PASS
COMMENT_AFFORDANCE = PASS

OTHER_OPIN_THREE_DOT_MENU = PASS
VIEW_PROFILE = PASS
REPORT_OPIN_UI = PASS (no fake success)
BLOCK_USER_UI = PASS (no fake persistence)
PRIVATE_MESSAGE_CTA = PASS (contract-blocked honestly)

OWN_OPIN_STATE = PASS
PAUSED_OPIN_STATE = PASS

MOBILE_360 = PARTIAL (runtime blocked)
MOBILE_390 = PARTIAL (runtime blocked)
MOBILE_430 = PARTIAL (runtime blocked)
DESKTOP_1440 = PARTIAL (runtime blocked)

DOCUMENT_HORIZONTAL_OVERFLOW = 0 (source-level bounds; runtime blocked)
TOUCH_TARGETS = PASS (source-level, menu/action controls ≥44px)

REAL_OPIN_LIKE = BLOCKED_BY_BACKEND
REAL_PRIVATE_MESSAGE = BLOCKED_BY_PRIVATE_CHAT_CONTRACT
REAL_REPORT = BLOCKED_BY_SAFETY_CAPABILITY
REAL_BLOCK = BLOCKED_BY_SAFETY_CAPABILITY

PRODUCTION_OPIN_VISIBLE = NO
PRODUCTION_ESENCIAS_VISIBLE = NO
PRODUCTION_NAV_CHANGED = NO

FROZEN_ELEMENTS_PRESERVED = 17/17
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
PRODUCTION_FAKE_DATA = 0

TYPECHECK = PASS
BUILD = SKIPPED_LOW_DISK
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

## Veredicto

`V2_MAGIC_OPIN_VISUAL_AND_INTERACTION_RECOVERY_R1_PARTIAL`

La implementación source-level está lista, pero la certificación visual/runtime queda pendiente por `ENVIRONMENT_BLOCKED`.
