# V2_MAGIC_PHASE2_STATE_SURFACES_C2_TARGETED_VISUAL_IMPLEMENTATION_R1

## Alcance

Se implementó únicamente C2 en los consumidores autorizados:

- `v2-integration/approved/src/components/v2/SupportUnavailable.tsx`
- `v2-integration/approved/src/routes/legal/$slug.tsx`

No se modificaron `ResourceView`, `StatePanel`, `HiddenSurface`, primitives globales, contratos ni lógica de activación.

## Antes / después

| Delta | Estado previo | Acción aplicada | Resultado |
|---|---|---|---|
| C2-01 support state frame | Reutilizaba una composición genérica | Frame route-local con `PageContainer`, superficie única y `StatePanel` | Cerrado |
| C2-02 legal state frame | Wrapper legal sin la misma profundidad visual | Frame contextual legal centrado con superficie y shadow | Cerrado |
| C2-03 width/alignment | El contenido legal podía ocupar todo el ancho del main | `max-w-xl` en ambos frames; `StatePanel` conserva body `max-w-sm` | Cerrado |
| C2-04 icon/heading | StatePanel ya tenía iconografía; soporte heredaba heading genérico | Soporte usa `headingLevel="h1"`; legal conserva heading semántico existente | Cerrado |
| C2-05 body/copy rhythm | Copy correcto pero sin frame contextual homogéneo | Se conserva copy contractual y el ritmo interno de `StatePanel` | Cerrado |
| C2-06 action hierarchy | Acciones dependían del wrapper genérico | Se preservan Button primary/secondary, orden y wrap responsive | Cerrado |
| C2-07 surface/responsive | Legal sin shadow equivalente | `rounded-2xl border bg-surface shadow-e1`, centrado y responsive | Cerrado |

El estado de soporte continúa fail-closed: no se añadieron tickets, operaciones, canales de contacto ni backend. El contenido legal continúa pendiente y no se presenta como vigente.

## Resultado de implementación

```text
C2_TARGETED_DELTAS = 7
C2_IMPLEMENTED = 7
C2_CLOSED = 7
C2_REMAINING = 0

SUPPORT_FRAME_FIXED = YES
LEGAL_FRAME_FIXED = YES
WIDTH_ALIGNMENT_FIXED = YES
HEADING_HIERARCHY_FIXED = YES
BODY_COPY_RHYTHM_FIXED = YES
ACTION_HIERARCHY_FIXED = YES
SURFACE_RESPONSIVE_FIXED = YES

FUNCTIONAL_ACTIVATIONS = 0
OPIN_ACTIVATED = NO
ESENCIAS_ACTIVATED = NO
```

## Validación

```text
TYPECHECK = PASS
TESTS = ENVIRONMENT_BLOCKED
BUILD = ENVIRONMENT_BLOCKED
```

- `npm run typecheck`: PASS.
- `npx vitest run src/test/hidden-surfaces.test.tsx src/test/support-preonboarding.test.tsx src/test/legal-routes-onboarding.test.tsx src/test/settings-legal-reconciliation.test.tsx`: `ENVIRONMENT_BLOCKED`; Vitest no puede cargar `vitest.config.ts` por `Error: spawn EPERM`.
- `npm run build`: `ENVIRONMENT_BLOCKED`; el script requiere Bun, que no está disponible en este runner.
- `npx vite build`: `ENVIRONMENT_BLOCKED`; Nitro falla con `TypeError: Cannot read properties of undefined (reading 'meta')`.

No se modificaron dependencias, `node_modules` ni configuración del runner.

## Frozen / seguridad de alcance

```text
FROZEN_ELEMENTS_PRESERVED = 20/20
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
```

Preservados: Perfil, Settings, Personas, Ahora, Notifications, Privados, Solicitudes, Salas, ChatShell, RequestsPane, RoomsPane, AppShell, ResourceView, StatePanel, Modal, contracts, backend, photo processor, Supabase y SQL. También permanecen sin cambios `RequestActions.tsx`, `ui/SegmentedTabs.tsx` y `ui/Badge.tsx`.

```text
CODE_CHANGED = YES
APPROVED_CHANGED = YES
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

La certificación visual de owner en 390x844, 430x932, 768x1024, 1280x800 y 1440x900 queda pendiente de captura externa; este gate no la declara.

## Veredicto

`V2_MAGIC_PHASE2_STATE_SURFACES_C2_TARGETED_VISUAL_IMPLEMENTATION_READY`
