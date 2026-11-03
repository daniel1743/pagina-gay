# V2_MAGIC_PATTERNS_PHASE2_BATCH_C3_MODAL_CONSUMER_ISOLATION_SPEC_R1

| Campo | Valor |
|---|---|
| Gate | `V2_MAGIC_PATTERNS_PHASE2_BATCH_C3_MODAL_CONSUMER_ISOLATION_SPEC_R1` |
| Modo | `READ_ONLY EXACT_ISOLATION_SPEC` |
| Frontend canónico | `v2-integration/approved` |
| Magic authority | ZIP SHA-256 `C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE` |
| Viewports futuros | `390x844`, `430x932`, `768x1024`, `1280x800`, `1440x900` |

## 1. Conclusión de aislamiento

La auditoría del árbol actual encuentra diez consumidores runtime de `Modal`/`ConfirmDialog`/
drawers. El único consumidor no congelado con un delta visual aislable es el diálogo de
cierre de una solicitud de Soporte (`/soporte/$ticketId`, `SupportThread`).

No existe actualmente un consumidor modal en `/ajustes`: las rutas de ajustes son páginas
normales. Por eso no se crea `SettingsModalSurface.tsx` por anticipación. El siguiente gate
puede resolver el único delta con un prop opt-in en `ConfirmDialog.tsx` y el consumidor de
Soporte, sin cambiar `Modal.tsx` ni sus defaults.

`ConfirmDialog` es un wrapper compartido, pero no lo consume ninguna superficie Phase 1
congelada en el árbol canónico actual. El cambio futuro debe ser opt-in y conservar el
default vigente para cualquier adopción posterior.

## 2. Inventario de consumidores

| Consumidor | Ruta/superficie | Dependencia | Clasificación | Motivo de congelamiento/aislamiento |
|---|---|---|---|---|
| `personas.tsx` — quick view | `/personas` | `Modal variant="drawer"` | `FROZEN_CONSUMER` / `DO_NOT_TOUCH` | Quick View de Personas ya certificado; cualquier cambio altera drawer, overlay y foco |
| `notificaciones.tsx` — detalle | `/notificaciones` | `Modal size="sm"` | `FROZEN_CONSUMER` / `DO_NOT_TOUCH` | Notificaciones Phase 1 certificadas |
| `ParticipantsDrawer.tsx` | Chat Salas y Chat Privados | `Modal variant="drawer"` | `FROZEN_CONSUMER` / `DO_NOT_TOUCH` | Afecta `Chat room drawer`, participantes y Privados |
| `ProfileEditor.tsx` | `/perfil` | `Modal` | `FROZEN_CONSUMER` / `DO_NOT_TOUCH` | Editor de Perfil excluido explícitamente del C3 |
| `PhotoPresentation.tsx` — original | Perfil público y pipeline de fotos; avatar compartido por Ahora/Personas | `Modal` | `FROZEN_CONSUMER` / `DO_NOT_TOUCH` | Comparte presentación de foto con superficies congeladas y contrato de privacidad |
| `SafetyActions.tsx` — report/block | Perfil, ajustes/bloqueados, mensajes y OPIN | `Modal` | `FROZEN_CONSUMER` / `DO_NOT_TOUCH` | `ReportDialog` también se monta desde `ChatParts`; no tocar seguridad compartida |
| `AlbumPanel.tsx` — pase/compartir álbum | Perfil propio/público | `Modal` | `DO_NOT_TOUCH` / `BLOCKED_BY_CONTRACT` para nuevas capacidades | Superficie de Perfil concurrente; contrato de álbum y pase no es objetivo C3 |
| `SupportThread.tsx` — cerrar solicitud | `/soporte/$ticketId` | `ConfirmDialog` | `SAFE_FOR_C3` | Único consumidor no congelado con corrección visual localizable |
| `OpinActions.tsx` | OPIN | `Modal` | `DO_NOT_TOUCH` / `OWNER_DECISION_EXCLUSION` | OPIN no se reactiva ni se visualiza por decisión de producto |
| `Essences.tsx` | Esencias | `Modal` | `DO_NOT_TOUCH` / `OWNER_DECISION_EXCLUSION` | Esencias no se activa en producción |

Helpers no contados como consumidores runtime adicionales:

- `src/components/v2/ui/Modal.tsx`: primitive global, **prohibida**.
- `src/components/v2/ui/ConfirmDialog.tsx`: wrapper compartido, sólo se ajustaría con
  variante opt-in para Soporte.
- tests de accesibilidad/participants: no son superficies de producto.

## 3. Comparación Magic/V2 y registro exacto de deltas

La `Modal` de Magic y la `Modal` V2 tienen la misma geometría base: `sm:max-w-sm`,
`md:max-w-md`, `lg:max-w-2xl`; `max-h-[92svh]`; `rounded-t-3xl` móvil y
`rounded-3xl` desktop; header `px-5/sm:px-6`; body scrollable; footer con divider y
botones en orden cancelar/confirmar. V2 además añade `aria-describedby`, inert real y
filtrado de controles disabled, lo que no es una pérdida visual.

| Consumer | Route | Element | Magic | V2 | Visible delta | Exact target | Exact file | Shared primitive | Frozen consumers | Local isolation possible | Classification |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `SupportThread` / `ConfirmDialog` | `/soporte/$ticketId` | Error state | `bg-danger-soft text-danger` | `bg-danger-soft text-danger-strong` | Token de texto más fuerte en el alert de fallo | Exponer una variante opt-in de alerta y usar el tono base de Magic sólo en Soporte; no cambiar el footer ni el wording | `src/components/v2/ui/ConfirmDialog.tsx` + `src/components/v2/SupportThread.tsx` | `ConfirmDialog` (no `Modal.tsx`) | Ninguno en el árbol actual | Sí, mediante prop opt-in sin wrapper nuevo | `VISUAL_CORRECTABLE_NOW` |

### Verificaciones sin delta visual en el consumidor C3

Para `SupportThread`/`ConfirmDialog`, quedan `FROZEN_MATCH` y no requieren cambios:

- width/max-width: `size="sm"` / `sm:max-w-sm`;
- padding y spacing de header/body/footer;
- heading, close control, divider y radius/shadow;
- footer, orden y tamaño de botones (`Cancelar` antes de `Cerrar solicitud`);
- tratamiento destructivo del botón y estados `working`, `disabled` y `failed`;
- overlay, sheet/dialog responsive, Escape, focus inicial, focus trap, inert y restore;
- scroll lock y error semántico `role="alert"`.

No hay delta de datos ni contrato para abrir un nuevo flujo: el ticket, `canClose`,
mensaje de error y la mutación ya provienen de `SupportThread`/`SupportPorts`.

`UNCLASSIFIED_VISUAL_DIFFERENCES = 0`.

## 4. Estrategia de aislamiento

### ¿Hace falta `SettingsModalSurface.tsx`?

`REQUIRED = NO`.

Razones:

1. No hay modal activo en una ruta de `/ajustes`.
2. Sólo existe un consumidor C3 seguro (`SupportThread`).
3. Un wrapper nuevo duplicaría el ciclo de confirmación y añadiría una abstracción sin
   segundo consumidor real.

### Composición futura mínima

El siguiente gate puede añadir a `ConfirmDialog` una prop opt-in, por ejemplo
`alertTone?: 'strong' | 'base'`, con default `'strong'` para preservar el comportamiento
actual, y pasar `alertTone="base"` desde `SupportThread`. La prop sólo cambia el color
del alert de error; no cambia el contrato, handlers ni la primitive `Modal`.

**Props del aislamiento:** `open`, `onClose`, `title`, `description`, `confirmLabel`,
`workingLabel`, `cancelLabel`, `tone`, `onConfirm` y el nuevo `alertTone` opt-in.

**Qué envuelve:** el `ConfirmDialog` existente y sus estados `idle/working/failed`.

**Qué no sobreescribe:** `Modal.tsx`, tamaños globales, overlay, focus management,
Escape, inert, restore, scroll lock, `Button`, contratos de Soporte y copy del ticket.

**Focus:** al abrir, entra al primer control habilitado; mientras trabaja no cierra por
Escape ni permite cancelar; al cerrar, la primitive restaura el trigger. Se debe probar
Tab/Shift+Tab y Escape en el gate de implementación.

**Responsive:** conserva el diálogo Magic/V2: hoja inferior a `390`/`430`, diálogo
centrado desde `768`, `sm:max-w-sm` en desktop y body con scroll interno. No se cambia a
drawer lateral.

## 5. Seguridad de vecinos congelados

El gate de implementación C3 debe demostrar que no cambia hashes ni snapshots de:

- `src/components/v2/ui/Modal.tsx`;
- `routes/_app/notificaciones.tsx`;
- `routes/_app/personas.tsx`;
- `components/v2/ParticipantsDrawer.tsx` y las rutas de Chat Salas/Privados;
- `components/v2/ProfileEditor.tsx`;
- `components/v2/ChatParts.tsx` y `PhotoPresentation.tsx`;
- `components/v2/SafetyActions.tsx`.

Si la corrección propuesta requiere editar `Modal.tsx`, el estado pasa inmediatamente a
`BLOCKED_BY_SHARED_PRIMITIVE` y no se implementa.

## 6. Files map

| Categoría | Archivos |
|---|---|
| `FILES_TO_MODIFY` futuro | `v2-integration/approved/src/components/v2/ui/ConfirmDialog.tsx`; `v2-integration/approved/src/components/v2/SupportThread.tsx` |
| `FILES_TO_CREATE` | Ninguno |
| `FILES_FORBIDDEN` | `v2-integration/approved/src/components/v2/ui/Modal.tsx`; `ParticipantsDrawer.tsx`; `routes/_app/notificaciones.tsx`; `routes/_app/personas.tsx`; `ProfileEditor.tsx`; `ChatParts.tsx`; `PhotoPresentation.tsx`; `SafetyActions.tsx`; contracts/backend/SQL |
| `SettingsModalSurface.tsx` | No crear; no hay consumidor que lo justifique |

## 7. Owner proof plan

La futura evidencia debe incluir, con URL, route, timestamp, SHA de fuente y Magic
authority:

- `MAGIC_MODAL_DESKTOP` / `V2_MODAL_DESKTOP` — `1440x900` y `1280x800`;
- `MAGIC_MODAL_MOBILE` / `V2_MODAL_MOBILE` — `390x844` y `430x932`;
- `768x1024` como transición dialog/sheet;
- un caso representativo de Soporte en estado idle, pending y error;
- comprobación de Escape, Tab/Shift+Tab, inert, focus restore, disabled/cancel y
  overflow horizontal `0`.

No se debe usar una captura de Personas, Notificaciones, Chat o Perfil editor como
prueba de C3: esas superficies quedan congeladas.

## 8. Salida

```text
MODAL_CONSUMERS_FOUND = 10

FROZEN_CONSUMERS = 6
SAFE_C3_CONSUMERS = 1
BLOCKED_CONSUMERS = 3

C3_VISUAL_DELTAS = 1
C3_CORRECTABLE_NOW = 1
C3_BLOCKED = 0

LOCAL_WRAPPER_REQUIRED = NO

FILES_TO_MODIFY = 2
FILES_TO_CREATE = 0

MODAL_BASE_TOUCHED = NO
FROZEN_REGRESSION_RISK = LOW
UNCLASSIFIED_VISUAL_DIFFERENCES = 0

READY_FOR_C3_IMPLEMENTATION = YES

CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO:
V2_MAGIC_PATTERNS_PHASE2_BATCH_C3_MODAL_CONSUMER_ISOLATION_SPEC_READY
STOP.
```
