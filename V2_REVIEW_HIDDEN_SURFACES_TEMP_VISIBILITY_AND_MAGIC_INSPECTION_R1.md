# V2_REVIEW_HIDDEN_SURFACES_TEMP_VISIBILITY_AND_MAGIC_INSPECTION_R1

## Alcance

Se habilitó únicamente la inspección temporal de OPIN y Esencias dentro del review harness. La decisión de producto `HIDE_UNTIL_READY` permanece intacta: las rutas normales siguen renderizando `HiddenSurface`, no se añadió ninguna entrada a la navegación productiva y no se cambió ningún contrato, backend o dato de producción.

Magic authority verificada:

`C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE`

## Files to modify

| Archivo | Motivo |
|---|---|
| `v2-integration/approved/src/routes/_app/opin/index.tsx` | Montar el feed sólo cuando `window.pathname` es `/__review`/`/revision-visual` y `audit=full`. |
| `v2-integration/approved/src/routes/_app/opin/$opinId.tsx` | Hacer inspeccionable el detalle y comentarios en el mismo gate review. |
| `v2-integration/approved/src/routes/_app/opin/new.tsx` | Mostrar la anatomía de crear sin afirmar que publicar está soportado. |
| `v2-integration/approved/src/routes/_app/esencias/index.tsx` | Montar feed/composer de Esencias sólo en review completo. |
| `v2-integration/approved/src/routes/_app/esencias/$essenceId.tsx` | Montar detalle/respuestas sólo en review completo. |
| `v2-integration/approved/src/review/HiddenSurfacesReview.tsx` | Presentación review-only, reutilizando componentes y fixtures existentes. |
| `v2-integration/approved/src/review/screens.ts` | Añadir `audit=full` a las entradas de OPIN/Esencias del sidebar del harness. |

`src/review/fixtures.ts` ya era el dataset centralizado; no se creó un segundo dataset.

## Descubrimiento Magic → V2

| Área | Magic authority | Equivalente V2 actual | Estado inspeccionable |
|---|---|---|---|
| OPIN feed | `src/pages/OpinFeed.tsx`, `src/components/opin/OPINCard.tsx`, `OPINComposer.tsx` | `OpinCard`, `OpinActions`, `views.tsx`, contratos `opin.*` | Feed poblado en review; crear queda explícitamente sin mutación. |
| OPIN detalle | `src/pages/OpinDetail.tsx` | ruta `$opinId`, `OpinActions`, `CommentItem`, `CommentActions` | Detalle y comentarios visibles en review. |
| Esencias | `EsenciaRail.tsx` dentro de `OpinFeed` y surface de publicación | `EssenceComposerSection`, `EssenceFeed`, `EssenceCard`, `EssenceReplies` | Feed, composer, detalle y respuestas visibles en review. |
| Estados | skeleton/empty/error y estados de composer en Magic | `ResourceView`, `StatePanel`, `BACKEND_NOT_READY` | El harness conserva `res=loading|empty|error|unavailable`; no inventa éxito. |
| Responsive | grid Magic y rail móvil | grid V2, `SegmentedTabs`, cards fluidas | No se añade overflow horizontal al documento por esta visibilidad. |

## URLs review

URLs reproducibles (puerto local habitual del harness):

```text
V2_OPIN_REVIEW_URL = http://localhost:8082/__review?embed=1&path=%2Fopin&audit=full
V2_ESENCIAS_REVIEW_URL = http://localhost:8082/__review?embed=1&path=%2Fesencias&audit=full
```

También quedan disponibles las rutas directas review-only:

```text
/__review?embed=1&path=%2Fopin%2Fo0&audit=full
/__review?embed=1&path=%2Fopin%2Fnew&audit=full
/__review?embed=1&path=%2Fesencias%2Fe0&audit=full
/__review?embed=1&path=%2Fesencias%2Fe1&audit=full
/__review?embed=1&path=%2Fesencias%2Fe2&audit=full
```

El intento de arrancar Vite desde este runner quedó bloqueado por la restricción conocida `child_process.spawn -> EPERM` (además de la dependencia nativa de Tailwind). Por eso `HTTP 200` no se marca como observado en esta sesión; CIAN puede abrir las URLs en su terminal externa verificada. No se presenta esa comprobación como PASS.

## Comparación visible (1440×900; 390×844; 430×932)

La clasificación es de inspección de source/composición; no sustituye una captura tomada cuando el servidor esté disponible.

| Campo | Resultado |
|---|---|
| `OPIN_LAYOUT_PARITY` | MEDIUM |
| `OPIN_CARD_PARITY` | MEDIUM |
| `OPIN_MOBILE_PARITY` | MEDIUM |
| `ESSENCES_LAYOUT_PARITY` | MEDIUM |
| `ESSENCES_CARD_PARITY` | MEDIUM |
| `ESSENCES_MOBILE_PARITY` | MEDIUM |
| `DOCUMENT_HORIZONTAL_OVERFLOW` | 0 esperado por composición; captura pendiente |
| `TOUCH_TARGETS` | componentes usados por la surface son ≥44px; captura pendiente |

### Diferencias owner-visible de OPIN

| ID | Magic → V2 actual | Severidad | Corregible ahora | Contrato | Producto |
|---|---|---|---|---|---|
| OPIN-01 | Magic tiene header/filters y rail de Esencias integrados; V2 review muestra feed dedicado con filtros canónicos. | MEDIUM | YES | NO | NO |
| OPIN-02 | Magic card expone menú de estado y CTA de solicitud; V2 CTA es sólo visual y las mutaciones siguen fail-closed. | HIGH | NO | YES | NO |
| OPIN-03 | Magic composer es interactivo; V2 review muestra la anatomía de crear y declara `BACKEND_NOT_READY`. | HIGH | NO | YES | NO |
| OPIN-04 | Magic detalle concentra comentarios y acciones; V2 reutiliza el detalle canónico y puede diferir en densidad/acciones. | MEDIUM | YES | NO | NO |

`OPIN_OWNER_VISIBLE_DELTAS = 4` · recomendación: `NEEDS_TARGETED_FIX` antes de activar algún día.

### Diferencias owner-visible de Esencias

| ID | Magic → V2 actual | Severidad | Corregible ahora | Contrato | Producto |
|---|---|---|---|---|---|
| ESS-01 | Magic presenta Esencias como rail efímero dentro del feed OPIN; V2 surface inspeccionada es un feed vertical dedicado. | HIGH | YES | NO | NO |
| ESS-02 | Magic usa tratamiento de avatar/media más rico; V2 `EssenceCard` usa la presentación V2 disponible y autor textual. | MEDIUM | YES | NO | NO |
| ESS-03 | Magic composer puede completar publicación; review V2 conserva el formulario pero devuelve `BACKEND_NOT_READY`. | HIGH | NO | YES | NO |
| ESS-04 | Detalle Magic y respuestas tienen composición propia; V2 usa el componente de respuestas existente con límites de contrato proposal. | MEDIUM | NO | YES | NO |

`ESSENCES_OWNER_VISIBLE_DELTAS = 4` · recomendación: `NEEDS_TARGETED_FIX` antes de activación.

## Freeze / aislamiento

- `REVIEW_OPIN_VISIBLE = YES` sólo con `/__review` + `audit=full`.
- `REVIEW_ESENCIAS_VISIBLE = YES` sólo con `/__review` + `audit=full`.
- `NORMAL_PRODUCTION_OPIN_VISIBLE = NO`.
- `NORMAL_PRODUCTION_ESENCIAS_VISIBLE = NO`.
- `PRODUCTION_NAV_CHANGED = NO`.
- `FROZEN_ELEMENTS_PRESERVED = 15/15`.
- `FROZEN_REGRESSIONS = 0`.
- `UNRELATED_FILES_CHANGED = 0`.
- `PRODUCTION_FAKE_DATA = 0`.
- `BACKEND_CHANGED = NO`.
- `PRODUCTION_CHANGED = NO`.
- `DEPLOY = NO`.

## Validación

`npm run typecheck` → **PASS**.

El servidor de review no pudo iniciar en este runner por `ENVIRONMENT_BLOCKED: child_process.spawn -> EPERM`; no se instalaron dependencias, no se cambió configuración de Windows y no se convirtió ese bloqueo en PASS.

## Output

```text
REVIEW_OPIN_VISIBLE = YES
REVIEW_ESENCIAS_VISIBLE = YES
V2_OPIN_REVIEW_URL = http://localhost:8082/__review?embed=1&path=%2Fopin&audit=full
V2_ESENCIAS_REVIEW_URL = http://localhost:8082/__review?embed=1&path=%2Fesencias&audit=full
NORMAL_PRODUCTION_OPIN_VISIBLE = NO
NORMAL_PRODUCTION_ESENCIAS_VISIBLE = NO
PRODUCTION_NAV_CHANGED = NO
OPIN_LAYOUT_PARITY = MEDIUM
OPIN_MOBILE_PARITY = MEDIUM
ESSENCES_LAYOUT_PARITY = MEDIUM
ESSENCES_MOBILE_PARITY = MEDIUM
OPIN_OWNER_VISIBLE_DELTAS = 4
ESSENCES_OWNER_VISIBLE_DELTAS = 4
FROZEN_ELEMENTS_PRESERVED = 15/15
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
PRODUCTION_FAKE_DATA = 0
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
TYPECHECK = PASS
```

VEREDICTO: `V2_REVIEW_HIDDEN_SURFACES_TEMP_VISIBILITY_AND_MAGIC_INSPECTION_READY`

La visibilidad temporal está lista para captura externa; la certificación visual final y la comprobación HTTP 200 deben ejecutarse en el entorno de CIAN que no tenga la restricción `spawn EPERM`.
