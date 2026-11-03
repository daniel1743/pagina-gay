# V2_MAGIC_PHASE2_REQUESTS_TARGETED_VISUAL_IMPLEMENTATION_R1

## Integridad previa

Se recalculó el slice estable antes de escribir. Se usó el orden lexicográfico de los 11 archivos y el formato equivalente a:

`sha256sum <archivos ordenados> | sha256sum`

El repositorio contiene `src/components/v2/chat-format.ts` (no `src/lib/chat-format.ts`); se usó la ruta real del árbol. El resultado coincidió con el baseline sellado.

```text
REQUEST_SLICE_BASELINE = 4396cd4a1eba3cbde8ba230e86e51b8f1fec606d42a29e32011ce5ed9b2b19f7
REQUEST_SLICE_BASELINE_MATCH = YES
```

## Alcance implementado

Sólo se modificaron:

- `v2-integration/approved/src/components/v2/RequestsPane.tsx`
- `v2-integration/approved/src/components/v2/RequestActions.tsx`

No se crearon archivos. `PersonRow`, `SegmentedTabs`, `Badge`, `Button`, contratos y backend permanecen intactos.

| Delta | Acción | Resultado |
|---|---|---|
| RQ-02 timestamp | `requestAge()` local, `<time dateTime>`, vocabulario relativo y omisión de fechas inválidas/vacías | CLOSED |
| RQ-03 badge position | badge/status al pie, alineado a la izquierda | CLOSED |
| RQ-06 filter count | badge sólo con `nextCursor === null` y pendientes reales > 0 | CLOSED |
| RQ-09 action order | Rechazar antes de Aceptar | CLOSED |
| RQ-10 action icons | `XIcon` / `CheckIcon` de 16px, sin dependencias nuevas | CLOSED |
| RQ-11 action row | acciones sin padding propio, pie local con `mt-3` y gap Magic | CLOSED |
| RQ-12 card inset | `px-3` estable en todos los breakpoints | CLOSED |
| RQ-13 card padding | tarjeta local `p-3.5`; no se toca `PersonRow` | CLOSED |
| RQ-14 filter container | wrapper confirmado por source: `px-3 pb-3 pt-3` | CLOSED |
| RQ-15 name scale | nombre `text-[15px]` | CLOSED |
| RQ-16 secondary scale | ciudad `text-[12px]` | CLOSED |
| RQ-22 accepted CTA | `<a>` conservado, guardas intactas, estilo secondary Magic | CLOSED |

RQ-22 mantiene el copy vigente `Abrir conversación`; no se cambió a `Ir al chat`. No se creó fixture accepted ni se fabricó `conversationId`, por lo que su certificación live queda pendiente de estado QA/real.

RQ-01 y el resto de deltas bloqueados permanecen sin prótesis: no se agregaron quotes, líneas de origen, alturas falsas ni datos inventados.

## Resultado

```text
REQUESTS_TARGETED_DELTAS = 12
REQUESTS_IMPLEMENTED = 12
REQUESTS_CLOSED = 12
REQUESTS_REMAINING = 0

RQ02_TIMESTAMP = CLOSED
RQ03_BADGE_POSITION = CLOSED
RQ06_FILTER_COUNT = CLOSED
RQ09_ACTION_ORDER = CLOSED
RQ10_ACTION_ICONS = CLOSED
RQ11_ACTION_ROW = CLOSED
RQ12_INSET = CLOSED
RQ13_PADDING = CLOSED
RQ14_FILTER_CONTAINER = CLOSED
RQ15_NAME_SCALE = CLOSED
RQ16_SECONDARY_SCALE = CLOSED
RQ22_ACCEPTED_CHAT_CTA = CLOSED

RQ22_COPY_CHANGED = NO
RQ22_ANCHOR_PRESERVED = YES
RQ22_CONVERSATION_GUARD_PRESERVED = YES
ACCEPTED_FIXTURE_CREATED = NO

BLOCKED_DATA_FABRICATED = 0
BLOCKED_CONTRACT_CONTENT_FABRICATED = 0
PROSTHETIC_SPACERS_ADDED = 0
```

## Integridad posterior

```text
REQUEST_SLICE_SHA256_AFTER = a1dbdbfd7e19fb4ee8916f856aeb44cc8a75781fac4d8cd4e90a9780382f43dc
```

Los hashes individuales de los dos archivos modificados también cambiaron; los otros nueve archivos del slice no se tocaron.

## Frozen / regresión

```text
FROZEN_ELEMENTS_PRESERVED = 19/19
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
```

Se preservaron Privados, RoomsPane, Chat private segment, Personas, Ahora, Notifications, Perfil, Settings, C2, AppShell, ChatParts, `PersonRow/views.tsx`, `SegmentedTabs`, `Badge`, `Button`, contracts, backend, Supabase y SQL; además `RevealActions` y los archivos de concurrencia de CIAN no se tocaron.

## Validación

```text
TYPECHECK = PASS
TESTS = ENVIRONMENT_BLOCKED
BUILD = ENVIRONMENT_BLOCKED
```

- `npm run typecheck`: PASS.
- `npx vitest run src/test/request-actions.test.tsx src/test/a11y-primitives.test.tsx src/test/chat-magic-fidelity-recovery.test.tsx`: `ENVIRONMENT_BLOCKED` por `spawn EPERM` al cargar Vite.
- `npm run build`: `ENVIRONMENT_BLOCKED`; Bun no está disponible.
- `npx vite build`: `ENVIRONMENT_BLOCKED`; Nitro falla con `TypeError: Cannot read properties of undefined (reading 'meta')`.

No se reinstalaron dependencias, no se modificó `node_modules` ni la configuración del runner.

```text
CODE_CHANGED = YES
APPROVED_CHANGED = YES
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

## Veredicto

`V2_MAGIC_PHASE2_REQUESTS_TARGETED_VISUAL_IMPLEMENTATION_READY`
