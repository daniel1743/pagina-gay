# V2_MAGIC_PHASE2_REMAINING_HIGH_IMPACT_VISUAL_GAPS_RECON_R1

| Campo | Valor |
|---|---|
| Gate | `V2_MAGIC_PHASE2_REMAINING_HIGH_IMPACT_VISUAL_GAPS_RECON_R1` |
| Modo | `READ_ONLY PRIORITIZATION RECON` |
| Frontend canónico | `v2-integration/approved` |
| Magic authority | ZIP SHA-256 `C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE` |
| Fuentes | `V2_MAGIC_PATTERNS_FULL_PRODUCT_FIDELITY_AUDIT_R1.md`, `V2_P0_VISUAL_UX_CONSISTENCY_AUDIT_R1.md`, código canónico y Magic reference |
| Viewports para la siguiente ola | `390x844`, `430x932`, `768x1024`, `1280x800`, `1440x900` |

## 1. Límite de la revisión

No se reauditaron Perfil, C1 Settings, C2 State surfaces, C3 Modal, Personas, Ahora,
Notifications, Privados, Solicitudes ni Salas. Tampoco se reabrieron Chat shell, OPIN,
Esencias, navegación móvil o contratos sociales.

Se revisaron únicamente residuos visibles no preparados todavía: fallback global SSR,
FAQ preservada, chrome legal/soporte, entrada pública/auth y soporte de tickets. El
resultado distingue correcciones locales de bloqueos de datos, contrato o decisión.

## 2. Candidate register

| ID / área | Route | Magic reference | V2 current | Visible deltas | Count | Impact | Scope | Frozen risk | Without data | Without contract | Expected files | Shared with frozen | Can isolate | Blockers | Status |
|---|---|---|---|---|---:|---|---|---|---|---|---|---|---|---|---|---|
| CAND-01 — SSR error fallback | cualquier route cuando SSR falla | `StatePanel`, `PublicHeader/Footer` y tokens de error de Magic | `src/lib/error-page.ts`: HTML en inglés, fondo `#fafafa`, CTA negro, sin Logo, sin tokens ni focus ring | Idioma, marca, paleta, tipografía, CTA, foco/safe-area | 6 | HIGH | LOCAL | LOW | YES | YES | `src/lib/error-page.ts` | No | YES | Ninguno | `HIGH_VALUE_NEXT` |
| CAND-02 — FAQ preserved shell | `/faq` | Patrones públicos Magic (`PublicHeader`, `PublicFooter`, cards y StatePanel); no hay una página FAQ equivalente en el ZIP | `PreservedPage.tsx`: header propio, CTA autorreferente «Ver preguntas frecuentes», CTA múltiple, sin `pt-safe/nowrap` | Header se parte a 390; CTA que vuelve a la misma FAQ; jerarquía de conversión repetida; chrome distinto al resto de páginas públicas; spacing responsive | 5 | HIGH | LOCAL | LOW | YES | YES | `src/components/v2/PreservedPage.tsx` (route sólo monta el componente) | No | YES | Ninguno | `HIGH_VALUE_NEXT` |
| CAND-03 — Informational chrome legal/soporte | `/legal/*`, `/soporte`, `/soporte/nuevo`, `/soporte/$ticketId` | `pages/Legal.tsx`, `PublicHeader`, `PublicFooter`; no hay flujo de soporte Magic | `legal/$slug.tsx` y `InformationalSupportLayout.tsx` usan headers propios; la píldora activa legal no se desplaza; falta `pt-safe` y nowrap en headers informativos | Safe-area superior, CTA/header wrapping, nav activa fuera de viewport a 390, jerarquía de header/footer no uniforme | 4 | MEDIUM | LOCAL (3 superficies) | LOW | YES | YES | `src/routes/legal/$slug.tsx`, `src/components/v2/layout/InformationalSupportLayout.tsx`; `SupportUnavailable.tsx` sólo si cambia copy/layout | No | YES | Contenido legal sigue en preparación; no sustituirlo por texto Magic | `MEDIUM_VALUE_LATER` |
| CAND-04 — Auth/landing public entry | `/`, `/entrar`, `/crear-cuenta` | `Landing`, `CapabilityList`, `AIAdvisor`, `AuthLayout` con 5 capacidades y botones sociales | Landing V2 oculta OPIN/Esencias; AuthLayout muestra 3 valores; no hay social auth equivalente; copy/CTA difiere | Densidad de capabilities, panel de valores, social buttons, CTA/copy y estados de altura | 5 | HIGH | LOCAL | LOW | NO | NO | `src/routes/index.tsx`, `src/components/v2/AuthForms.tsx`, `src/components/v2/layout/AuthLayout.tsx` | No | YES | OPIN es decisión de producto; social auth requiere contrato/capability | `WAIT_CONTRACT` |
| CAND-05 — Support ticket surfaces | `/soporte`, `/soporte/nuevo`, `/soporte/$ticketId` | Sin consumidor de soporte en Magic; sólo patrón de cards/StatePanel | V2 ya tiene `Support.tsx`/`SupportNew.tsx`, pero las rutas canónicas muestran `SupportUnavailable` mientras no existe ticket backend | La superficie real no muestra cards/lista/formulario; composición preparada queda detrás del gate | 4 | MEDIUM | LOCAL | LOW | NO | YES | `routes/_app/soporte/*`, `Support.tsx`, `SupportNew.tsx` | No | YES después del contrato | `support.getRules`, alta/listado de tickets y estados server-side | `WAIT_BACKEND` |

### Exclusiones confirmadas

- **Badges/identity:** no hay delta visual local separable con honestidad; lo faltante es
  rol/verificación/disponibilidad/colores de contrato y comparte vecinos congelados.
  `WAIT_CONTRACT`, no candidato de implementación visual inmediato.
- **OPIN/Esencias:** permanecen `DO_NOT_TOUCH` por decisión de producto. No se suma
  navegación, rail ni contenido aunque Magic lo muestre.
- **Responsive de Personas/Chat/Ahora/Privados/Notifications:** ya está cubierto por
  gates anteriores o por la captura concurrente de CIAN; no se reabre.

## 3. Ranking de valor visual

Escala ordinal: `impacto (1–5) + deltas significativos (1–5) + exposición (1–5) −
riesgo compartido (0–3) − dependencia de contrato (0–3) − dependencia de datos
(0–3)`. No es un porcentaje de fidelidad.

| Rank | Candidato | Justificación | Visual value score |
|---:|---|---|---:|
| 1 | CAND-01 — SSR error fallback | Sustituye toda la pantalla por una interfaz en inglés/negro cuando algo falla; afecta cualquier ruta y se corrige en un archivo estático sin tocar runtime | **15** |
| 2 | CAND-02 — FAQ preserved shell | Primera superficie pública desde enlaces legales; el CTA autorreferente y el header roto a 390 son visibles, frecuentes y locales | **13** |
| 3 | CAND-03 — Informational chrome | Unifica safe-area, wrapping y nav activa en legal/soporte sin tocar contenido legal ni backend; impacto transversal menor que FAQ | **10** |
| — | CAND-04 — Auth/landing | Exposición alta, pero OPIN/social auth dependen de decisiones/contrato; no es seguro implementarlo como sólo visual | **7** |
| — | CAND-05 — Support tickets | La composición sería visible, pero el canal real está correctamente fail-closed hasta backend | **5** |

### TOP 3

1. `CAND-01 — SSR error fallback` (`HIGH_VALUE_NEXT`).
2. `CAND-02 — FAQ preserved shell` (`HIGH_VALUE_NEXT`).
3. `CAND-03 — Informational chrome legal/soporte` (`MEDIUM_VALUE_LATER`).

Los tres son aislables y no requieren editar `Modal.tsx`, `AppShell`, Chat shell,
contratos sociales ni datos ficticios de producción.

## 4. Targets exactos de una siguiente ola

### CAND-01 — Fallback SSR

- Cambiar `lang="en"` a `lang="es"` y copy a Chactivo.
- Reemplazar colores hard-coded por tokens equivalentes de canvas/surface/brand.
- Añadir identidad mínima de marca, CTA primario azul y CTA secundario de superficie.
- Añadir `:focus-visible`, `pt-safe` y layout responsive de acciones.
- Mantenerlo como HTML estático: no importar React, runtime, contrato ni backend.

### CAND-02 — FAQ

- Mantener el contenido preservado y su honestidad; no activar OPIN/Esencias.
- Quitar el CTA autorreferente «Ver preguntas frecuentes» cuando la ruta ya es `/faq`.
- Aplicar `whitespace-nowrap`/`shrink-0` a acciones del header y `pt-safe`.
- Reducir la repetición de conversión a una acción primaria y una secundaria coherentes.
- Conservar cards, FAQ details, footer y enlaces legales existentes.

### CAND-03 — Chrome informativo

- En `legal/$slug.tsx`, añadir el mismo comportamiento de `scrollIntoView` de la nav
  activa ya existente en Settings, incluyendo espera de `document.fonts.ready`.
- Añadir `pt-safe` y nowrap/shrink-safe a headers legales y de soporte.
- No cambiar `DOCS`, textos legales, estado pending ni habilitar soporte.
- Mantener `SupportUnavailable` fail-closed; sólo mejorar marco responsive y jerarquía.

## 5. Vecinos congelados y archivos prohibidos

No tocar: `ChatShell.tsx`, `ChatParts.tsx`, `AppShell.tsx`, Personas, Ahora,
Notifications, Privados, Solicitudes, Salas, Perfil, C1/C2/C3, `Modal.tsx`,
`ResourceView`/`StatePanel` defaults, contratos, adapters de producción, Supabase,
SQL, OPIN, Esencias, navegación móvil y datos QA.

La única excepción futura sería una regresión demostrada, no una mejora de esta ola.

## 6. Estado de C3

`C3_SUPPORT_MODAL = LOW_VALUE_POLISH`.

El único delta restante del `ConfirmDialog` es el tono de texto del alert de error. No
se prepara otra implementación independiente ni se usa para desplazar los gaps
estructurales CAND-01/CAND-02.

## 7. Output

```text
AREAS_REVIEWED = 8
REMAINING_VISUAL_CANDIDATES = 5

HIGH_VALUE_NEXT = 2
MEDIUM_VALUE_LATER = 1
LOW_VALUE_POLISH = 1
WAIT_CONTRACT = 1
DO_NOT_TOUCH = 2 (OPIN, Esencias; exclusions, not new candidates)

TOP_1 = CAND-01 SSR error fallback
TOP_2 = CAND-02 FAQ preserved shell
TOP_3 = CAND-03 informational chrome legal/soporte

C3_SUPPORT_MODAL = LOW_VALUE_POLISH
PREVIOUSLY_PREPARED_AREAS_REAUDITED = 0
UNCLASSIFIED_VISUAL_GAPS = 0

READY_FOR_NEXT_VISUAL_WAVE = YES

CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO:
V2_MAGIC_PHASE2_REMAINING_HIGH_IMPACT_VISUAL_GAPS_RECON_READY
STOP.
```
