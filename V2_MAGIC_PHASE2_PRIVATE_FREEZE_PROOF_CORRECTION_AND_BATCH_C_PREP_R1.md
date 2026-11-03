# V2_MAGIC_PHASE2_PRIVATE_FREEZE_PROOF_CORRECTION_AND_BATCH_C_PREP_R1

## Phase A — corrección de la prueba de Privados

Se repitió el procedimiento con Node, leyendo `ChatShell.tsx` como UTF-8, tomando SHA-256 sobre el
segmento desde `function InboxList(` hasta el límite que antes estaba dado por `function RequestsList(`.
Tras el aislamiento Batch B, ese límite ya no existe porque Requests fue extraído; el segmento privado
equivalente termina en EOF. No se normalizaron espacios, saltos de línea ni casing.

Procedimiento reproducible usado:

```js
const fs = require('fs');
const crypto = require('crypto');
const source = fs.readFileSync('src/components/v2/ChatShell.tsx', 'utf8');
const start = source.indexOf('function InboxList(');
const marker = source.indexOf('function RequestsList(', start);
const end = marker >= 0 ? marker : source.length;
const segment = source.slice(start, end);
const hash = crypto.createHash('sha256')
  .update(Buffer.from(segment, 'utf8'))
  .digest('hex');
console.log(hash, hash.length, Buffer.byteLength(segment, 'utf8'));
```

Resultado observado: `d58d48edcd0602e337ef55126eb71e244b15999551d178e52c1ad99316015ecf 64 4449 true`.

La cadena de 63 caracteres que aparecía en el informe anterior (`...15ecf`) era un valor escrito
incorrectamente, no un cambio de Privados.

```text
PRIVATE_BASELINE_SHA256 = d58d48edcd0602e337ef55126eb71e244b15999551d178e52c1ad99316015ecf
PRIVATE_CURRENT_SHA256 = d58d48edcd0602e337ef55126eb71e244b15999551d178e52c1ad99316015ecf
PRIVATE_SEGMENT_BYTE_EQUIVALENT = YES
PRIVATE_SEGMENT_BYTES = 4449
PRIVATE_DIFF_COUNT = 0
PRIVATE_DIFF_CLASSIFICATION = EXPECTED_WIRING_ONLY (sin diferencia dentro del segmento privado)
```

No se modificó código en este gate y no fue necesario generar diff del segmento: los hashes y el tamaño
son idénticos.

## Phase B — inventario de candidatos Batch C

La base es `V2_MAGIC_PATTERNS_FULL_PRODUCT_FIDELITY_AUDIT_R1` y el estado actual de
`v2-integration/approved`. Se excluyen explícitamente Personas, Ahora, Notifications, Privados y Perfil
mientras CIAN termina su revisión/captura.

| Área candidata | MAGIC_COMPONENTS | V2_COMPONENTS | CURRENT_PARITY | VISIBLE_DELTAS | FILES | SHARED_WITH_FROZEN | CAN_ISOLATE | BLOCKED_BY_DATA | BLOCKED_BY_CONTRACT | USER_IMPACT | IMPLEMENTATION_RISK | Clasificación |
|---|---|---|---:|---|---|---|---|---|---|---|---|---|
| Mobile navigation | `components/layout/AppShell.tsx`, `navItems.ts` | `components/v2/layout/AppShell.tsx` | 78% | 4 items vs Magic; OPIN deliberadamente oculto; estados activos/safe-area | `src/components/v2/layout/AppShell.tsx` | Sí, todo el producto | Parcial | No | No | Alto | Alto | `DO_NOT_TOUCH_FROZEN` / owner decision |
| Modals / sheets | `ui/Modal.tsx`, `settings/DeleteAccountFlow.tsx`, `chat/RequestPrivateModal.tsx` | `ui/Modal.tsx`, `ConfirmDialog.tsx`, `ParticipantsDrawer.tsx` | 60% | Shelles y tamaños no idénticos; algunos flujos Magic no tienen contrato V2 | `src/components/v2/ui/Modal.tsx`, `ConfirmDialog.tsx`, `ParticipantsDrawer.tsx` | Modal base se usa en superficies congeladas | Sí, sólo por consumidor | No | Sí para flujos inexistentes | Alto | Medio | `NEEDS_ISOLATION` |
| Badges / identity | `ui/Badge.tsx`, `chat/IdentityBadges.tsx`, `ChatAvatar.tsx` | `ui/Badge.tsx`, `ChatParts.tsx`, `SupportStatusBadge` | 53% | Faltan rol/verificación/disponibilidad social; tokens genéricos sí existen | `src/components/v2/ui/Badge.tsx`, `ChatParts.tsx`, `Support.tsx` | Sí, Badge/ChatParts son compartidos | No para identidad social | Sí | Sí | Alto | Alto | `WAIT_CONTRACT` |
| Cards / lists no congeladas | `components/settings/*`, `components/support/*` | `routes/_app/ajustes/$section.tsx`, `Support.tsx`, `SupportNew.tsx` | 61% | Densidad, filas, truncation y jerarquía de cards no igualan completamente | `src/routes/_app/ajustes/$section.tsx`, `src/components/v2/Support.tsx`, `SupportNew.tsx` | No con Phase 1 si se evita `Card/PersonRow` global | Sí, por ruta | No | No conocido | Medio | Bajo/medio | `SAFE_NEXT_BATCH` |
| Global empty/loading/error states | `ui/StatePanel.tsx`, `ui/Skeleton.tsx` | `ResourceView.tsx`, `StatePanel.tsx`, `HiddenSurface.tsx` | 80% | Iconografía, espaciado y jerarquía aún no son una capa única; algunos estados dependen de adapters | `src/components/v2/ResourceView.tsx`, `ui/StatePanel.tsx`, `HiddenSurface.tsx` | ResourceView/StatePanel consumidos por Phase 1 | Sí, con wrapper/variant opt-in | Sí en recursos sin lectura | No | Medio | Bajo | `SAFE_NEXT_BATCH` |
| Responsive residuals | `layout/AppShell.tsx`, settings/mobile compositions | `routes/_app/ajustes/$section.tsx`, `Support.tsx`, `HiddenSurface.tsx` | 70% | Composición móvil de ajustes/soporte difiere; nav global requiere decisión | Rutas de ajustes/soporte y wrappers locales | AppShell sí; rutas de ajustes/soporte no | Sí en rutas locales | No | No | Medio | Bajo | `SAFE_NEXT_BATCH` |

## Batch C recomendado

Máximo tres grupos, ordenados por impacto visual y riesgo compartido.

### C1 — Settings cards + responsive residuals

```text
EXACT_SCOPE = /ajustes/$section y sus filas/cards locales; no AppShell, no Profile, no Phase 1
EXPECTED_FILES = src/routes/_app/ajustes/$section.tsx + nuevo componente local si hace falta
FROZEN_NEIGHBORS = Personas, Ahora, Notifications, Privados, Perfil, AppShell global
VISUAL_TARGET = composición Magic de navegación lateral/móvil, cards de preferencias, spacing, truncation y active state
EXPECTED_PARITY_GAIN = +8–12 puntos sobre el baseline 69% de Legal/Ajustes
CLASSIFICATION = SAFE_NEXT_BATCH
```

### C2 — Opt-in global state surfaces

```text
EXACT_SCOPE = estados empty/loading/error/pending de HiddenSurface, soporte y rutas legales no congeladas
EXPECTED_FILES = src/components/v2/HiddenSurface.tsx + wrapper local de estados; no cambiar defaults de ResourceView/StatePanel
FROZEN_NEIGHBORS = cualquier consumidor Phase 1 de ResourceView/StatePanel
VISUAL_TARGET = iconografía, tamaños, copy hierarchy, acciones y responsive sin modificar el estado base certificado
EXPECTED_PARITY_GAIN = +4–7 puntos sobre el baseline de Estados 80%
CLASSIFICATION = SAFE_NEXT_BATCH (aislamiento obligatorio)
```

### C3 — Modal/sheet consumers no congelados

```text
EXACT_SCOPE = ConfirmDialog y un consumidor de Ajustes/Soporte; no tocar Modal.tsx base
EXPECTED_FILES = src/components/v2/ui/ConfirmDialog.tsx + consumidor local seleccionado
FROZEN_NEIGHBORS = Modal base, Notifications, Personas quick view, Chat/Privados
VISUAL_TARGET = footer, botones, tamaño, drawer/dialog responsive, focus y estados de error del consumidor
EXPECTED_PARITY_GAIN = +5–8 puntos sobre el baseline de Modals/Drawers 60%
CLASSIFICATION = NEEDS_ISOLATION
```

### Exclusiones Batch C

- Mobile navigation queda fuera hasta decisión explícita sobre OPIN; no se puede mejorar el número de
  items sin tocar el shell compartido.
- Badges/identity queda `WAIT_CONTRACT`; no se fabrican rol, verificación, presencia ni disponibilidad.
- Ningún cambio de Batch C puede tocar `ChatShell` privado, Personas, Ahora, Notifications o Perfil.

## OUTPUT

```text
PRIVATE_BASELINE_SHA256 = d58d48edcd0602e337ef55126eb71e244b15999551d178e52c1ad99316015ecf
PRIVATE_CURRENT_SHA256 = d58d48edcd0602e337ef55126eb71e244b15999551d178e52c1ad99316015ecf
PRIVATE_SEGMENT_BYTE_EQUIVALENT = YES
PRIVATE_DIFF_COUNT = 0

BATCH_C_CANDIDATES = 6
SAFE_NEXT_BATCH = 3
NEEDS_ISOLATION = 2
WAIT_BACKEND = 0
WAIT_CONTRACT = 1

RECOMMENDED_BATCH_C = C1 Settings cards + responsive residuals; C2 opt-in global state surfaces; C3 non-frozen modal/sheet consumers

CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PHASE2_PRIVATE_FREEZE_PROOF_CORRECTION_AND_BATCH_C_PREP_READY
```
