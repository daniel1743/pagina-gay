# V2_MAGIC_PATTERNS_PHASE2_BATCH_C1_C2_IMPLEMENTATION_BLUEPRINT_R1

## Estado

Blueprint read-only. No se modificó `v2-integration/approved`. Phase 1, Perfil y el código privado de
ChatShell quedan fuera del alcance.

Los porcentajes son baselines del audit anterior corroborados por este register; no son una certificación
visual AFTER. CIAN debe capturar antes de implementar y después de cada lote.

## C1 — Settings `/ajustes/$section`

Referencia principal: Magic `src/pages/Settings.tsx`, `components/ui/FormControls.tsx` y
`components/ui/StatePanel.tsx`. V2 actual: `src/routes/_app/ajustes/$section.tsx`,
`components/v2/views.tsx`, `components/v2/ResourceView.tsx` y primitives de `ui/`.

| AREA | ROUTE | ELEMENT | MAGIC_REFERENCE | V2_CURRENT | VISIBLE_DELTA | TARGET_CHANGE | EXACT_FILE | SHARED_COMPONENT | FROZEN_CONSUMERS | SAFE_TO_CHANGE | IMPLEMENTATION_METHOD | EXPECTED_VISUAL_GAIN | STATUS |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C1 | `/ajustes/$section` | Layout desktop | Sidebar 220px + contenido amplio `max-w-5xl` | Una columna `max-w-3xl` | Menor jerarquía y demasiado ancho útil perdido | Reproducir sidebar local sólo en desktop | `src/routes/_app/ajustes/$section.tsx` | `PageContainer`, `Card` | Ninguno Phase 1 | YES | Route-local grid; no tocar AppShell | Alto | REPLICATE |
| C1 | `/ajustes/$section` | Navegación móvil local | Lista vertical con chevron y ruta activa | Tabs horizontales desplazables | Composición móvil distinta | Diseñar lista/selector móvil equivalente sin overflow | `src/routes/_app/ajustes/$section.tsx` | `PageContainer` | Ninguno Phase 1 | YES | Render condicional por breakpoint | Alto | REPLICATE |
| C1 | `/ajustes/$section` | Section header | Título de sección + descripción + autosave | Sólo título global “Ajustes” | Falta contexto de sección | Añadir `SectionHeader` route-local y estado de guardado real | `src/routes/_app/ajustes/$section.tsx` | Ninguno nuevo | Ninguno Phase 1 | YES | Composición local con `PageTitle`/texto existente | Alto | REPLICATE |
| C1 | `/ajustes/$section` | Cards de opciones | Radio cards y paneles con superficie consistente | Card única con filas simples | Menor agrupación visual | Agrupar por fieldset/card sin cambiar contratos | `src/routes/_app/ajustes/$section.tsx` | `Card` | Ninguno Phase 1 | YES | Wrappers locales | Medio | IMPROVE |
| C1 | `/ajustes/$section` | Preference rows | Switches con copy, descripción y trailing state | Switches reales, menos separación | Densidad y ritmo diferentes | Alinear padding, min-height y separación | `src/routes/_app/ajustes/$section.tsx` | `Switch` | Ninguno Phase 1 | YES | Clases route-local; no cambiar `Switch` default | Medio | IMPROVE |
| C1 | `/ajustes/$section` | Labels/descriptions | Copy contextual por sección | Copy contractual más breve | Jerarquía textual menor | Ajustar sólo labels ya soportados | `src/routes/_app/ajustes/$section.tsx` | Ninguno | Ninguno Phase 1 | YES | Copy/presentation only | Medio | IMPROVE |
| C1 | `/ajustes/$section` | Switches/buttons | Estados saving/saved/failed y acciones | Capabilities reales, disabled honestos | V2 no finge interacción, pero no replica autosave visual | Presentar pending/error con el patrón existente | `src/routes/_app/ajustes/$section.tsx` | `FormAlert` | Ninguno Phase 1 | YES | Consumer-specific state row | Medio | IMPROVE |
| C1 | `/ajustes/$section` | Dividers | `divide-y`, bordes suaves y superficies | `divide-y` ya presente | Diferencia menor de contenedor | Mantener defaults y ajustar sólo wrapper | `src/routes/_app/ajustes/$section.tsx` | `Card` | Ninguno Phase 1 | YES | Class-level local change | Bajo | FROZEN_MATCH |
| C1 | `/ajustes/$section` | Spacing | Ritmo 16/24/32px entre grupos | Menor separación global | Pantalla se percibe más compacta | Ajustar gaps del route-local layout | `src/routes/_app/ajustes/$section.tsx` | `PageContainer` | Ninguno Phase 1 | YES | Grid/space utilities locales | Medio | IMPROVE |
| C1 | `/ajustes/$section` | Typography | H2 24px, descripción 15px, rows 15px | PageTitle y texto de card más pequeños | Menor jerarquía | Escala local alineada a Magic | `src/routes/_app/ajustes/$section.tsx` | `PageTitle` | Ninguno Phase 1 | YES | Local class tokens | Medio | REPLICATE |
| C1 | `/ajustes/$section` | Truncation | Labels y copy preservan ancho móvil | Algunos textos fluyen sin layout dedicado | Riesgo de wraps irregulares | `min-w-0`, max widths y wrap intencional | `src/routes/_app/ajustes/$section.tsx` | `Switch` | Ninguno Phase 1 | YES | Local responsive constraints | Medio | IMPROVE |
| C1 | `/ajustes/$section` | Active/hover/focus | Sidebar active + hover y focus visibles | Links activos en tabs, focus básico | Estado activo no tiene la misma composición | Alinear active state local; conservar focus | `src/routes/_app/ajustes/$section.tsx` | Router `Link` | Ninguno Phase 1 | YES | Route-local classes | Medio | REPLICATE |
| C1 | `/ajustes/$section` | Disabled/pending | States de guardado y controles disabled | `capability` fail-closed | V2 es honesto pero visualmente más austero | Añadir copy/indicator sin habilitar backend | `src/routes/_app/ajustes/$section.tsx` | `FormAlert` | Ninguno Phase 1 | YES | Consumer-only pending composition | Bajo | IMPROVE |
| C1 | `/ajustes/$section` | Empty/loading/error | Paneles explícitos con acciones | `ResourceView` ya cubre estados | No hay delta crítica | Mantener defaults globales | `src/components/v2/ResourceView.tsx` | `ResourceView`, `StatePanel` | Ahora, Personas, Notifications, Chat, Perfil | NO | No tocar defaults | Bajo | FROZEN_MATCH |
| C1 | `/ajustes/$section` | Responsive 390/430/768/1280/1440 | Sidebar desktop, navegación local móvil | Una card + tabs horizontales en todos | Mobile es adaptación de desktop | Diseñar dos composiciones explícitas | `src/routes/_app/ajustes/$section.tsx` | `PageContainer` | AppShell global fuera de alcance | YES | Breakpoint-local layout | Alto | REPLICATE |

`C1_ELEMENTS_COMPARED = 15`; `C1_VISIBLE_DELTAS = 12`; `C1_SAFE_CHANGES = 12`; `C1_BLOCKED = 2`
(los dos bloqueados son estados cuyo contenido depende de capabilities/backend; los estados visuales
honestos sí pueden conservarse).

## C2 — State surfaces no congeladas

Referencia principal: Magic `src/components/ui/StatePanel.tsx`, `layout/SystemBanners.tsx` y los
consumidores de estados de `pages/Legal.tsx`/superficies de soporte. V2 actual:
`ResourceView.tsx`, `ui/StatePanel.tsx`, `HiddenSurface.tsx`, `SupportUnavailable.tsx` y
`routes/legal/$slug.tsx`.

| AREA | ROUTE | ELEMENT | MAGIC_REFERENCE | V2_CURRENT | VISIBLE_DELTA | TARGET_CHANGE | EXACT_FILE | SHARED_COMPONENT | FROZEN_CONSUMERS | SAFE_TO_CHANGE | IMPLEMENTATION_METHOD | EXPECTED_VISUAL_GAIN | STATUS |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| C2 | `/soporte`, `/soporte/*` | Pending frame | Panel centrado con icono, título, copy y salidas | `HiddenSurface` con card similar | V2 ya cercano; falta composición específica por contexto | Ajustar wrapper sólo del consumidor de soporte | `src/components/v2/SupportUnavailable.tsx` | `HiddenSurface`, `StatePanel` | Ninguno Phase 1 | YES | Consumer wrapper; defaults intactos | Medio | IMPROVE |
| C2 | `/legal/$slug` | Pending/legal state | StatePanel con icono, heading y copy | StatePanel directo sin frame contextual | Falta max-width/surface consistente | Crear `NonFrozenStateSurface` o wrapper local | `src/routes/legal/$slug.tsx` | `StatePanel` | Phase 1 usa StatePanel en Ahora/Notifications/Chat | YES | Wrapper local; no editar StatePanel | Medio | REPLICATE |
| C2 | `/opin`, `/esencias` | Hidden state | Magic no muestra ruta oculta como producto activo | `HiddenSurface` fail-closed | V2 debe seguir ocultando, pero la superficie puede ser consistente | No activar; sólo alinear wrapper si owner lo mantiene | `src/components/v2/HiddenSurface.tsx` | `StatePanel` | Ahora/AppShell product decision | NO para activación; YES para wrapper neutro | Opt-in class/consumer-only | Bajo | OWNER_DECISION_EXCLUSION |
| C2 | no congelado | Empty iconography | Brand mark para empty | Brand mark ya existe | Delta menor | Reusar icono sin tocar defaults | `src/components/v2/HiddenSurface.tsx` | `StatePanel` | Todos los consumidores globales | YES vía wrapper | Composition-only | Bajo | FROZEN_MATCH |
| C2 | no congelado | Loading skeleton | Magic rows/skeletons con ritmo consistente | `ResourceView` usa `SkeletonRow` global | Cambiar global podría afectar Phase 1 | No cambiar default; documentar como baseline | `src/components/v2/ResourceView.tsx` | `SkeletonRow` | Personas/Ahora/Notifications/Chat/Perfil | NO | Sólo futura variant opt-in | Bajo | DO_NOT_TOUCH |
| C2 | no congelado | Error/pending copy | Copy de estado y acción alineados al contexto | `failureView` centraliza copy real | Diferencia de copy según adapter | Ajustar únicamente consumidor que tenga decisión de copy | `src/components/v2/HiddenSurface.tsx`, `SupportUnavailable.tsx` | `failureView` | ResourceView global | YES sin cambiar `failureView` | Consumer copy | Medio | IMPROVE |
| C2 | no congelado | Action hierarchy | Acción primaria + secundaria visibles | `StatePanel` ya compone botones | V2 cercano | Mantener Button y ajustar wrapper local | `src/components/v2/HiddenSurface.tsx` | `Button`, `StatePanel` | Phase 1 action states | YES | Consumer composition | Bajo | FROZEN_MATCH |
| C2 | no congelado | Desktop/mobile | Card centrada y spacing estable | `PageContainer max-w-2xl` | Requiere comprobar 390/430/768/1280/1440 | Capturar y ajustar sólo wrapper | `src/components/v2/HiddenSurface.tsx`, `routes/legal/$slug.tsx` | `PageContainer` | Ninguno directo; evitar AppShell | YES | Route/consumer-local responsive classes | Medio | REPLICATE |
| C2 | no congelado | Semantic heading/status | Heading nivel 1/3 y `role=status/alert` | V2 tiene `headingLevel` y roles | V2 es más explícito | Conservar semántica actual | `src/components/v2/ui/StatePanel.tsx` | `StatePanel` | Muchos consumidores congelados | NO | No modificar default | Bajo | FROZEN_MATCH |
| C2 | no congelado | Surface/shadow/radius | Surface y shadow consistentes | `rounded-2xl`, `shadow-e1` en HiddenSurface | Legal directo no tiene wrapper equivalente | Añadir sólo wrapper legal/support | `routes/legal/$slug.tsx`, `SupportUnavailable.tsx` | `Card`/tokens | Ninguno directo | YES | Wrapper local | Medio | REPLICATE |

`C2_ELEMENTS_COMPARED = 10`; `C2_VISIBLE_DELTAS = 6`; `C2_SAFE_CHANGES = 7`; `C2_BLOCKED = 3`
(loading/default global, semántica y activación OPIN/Esencias).

## Ownership y archivos

```text
FILES_TO_CHANGE_C1 =
  src/routes/_app/ajustes/$section.tsx
  (opcional) src/components/v2/settings/SettingsSectionHeader.tsx
  (opcional) src/components/v2/settings/SettingsMobileNav.tsx

FILES_TO_CHANGE_C2 =
  src/components/v2/SupportUnavailable.tsx
  src/routes/legal/$slug.tsx
  (opcional) src/components/v2/NonFrozenStateSurface.tsx

FILES_EXPLICITLY_FORBIDDEN =
  src/routes/_app/personas.tsx
  src/routes/_app/ahora.tsx
  src/routes/_app/notificaciones.tsx
  src/routes/_app/perfil.tsx
  src/routes/_app/u/$personId.tsx
  src/components/v2/ChatShell.tsx (private code)
  src/components/v2/ResourceView.tsx (default behavior)
  src/components/v2/ui/StatePanel.tsx (default behavior)
  src/components/v2/layout/AppShell.tsx
  src/contracts/*
  src/server/photo/derivative/*
```

## Parity derivation

| Lote | Baseline audit | Register | Expected after implementation |
|---|---:|---|---:|
| C1 Settings | 69% (Legal/Ajustes baseline) | 15 elementos; 12 deltas visibles, 2 dependencias no habilitables | 84% estimado, pendiente de captura |
| C2 State surfaces | 80% (Estados baseline) | 10 elementos; 6 deltas visibles, 3 no tocables/bloqueados | 88% estimado, pendiente de captura |

La estimación AFTER sólo cuenta cierres visuales route-locales previstos; no supone que backend,
capabilities o decisiones de producto cambien.

## Owner proof plan

CIAN debe capturar después de la implementación, con Magic y V2 en el mismo viewport/zoom/theme:

| Lote | Magic reference | V2 URL esperada (no verificada) | Viewports |
|---|---|---|---|
| C1 | Magic Settings desktop + mobile | `http://127.0.0.1:<VERIFIED_PORT>/ajustes/privacidad` | 390x844, 430x932, 768x1024, 1280x800, 1440x900 |
| C2 | Magic StatePanel / Legal pending | `http://127.0.0.1:<VERIFIED_PORT>/legal/privacidad` y `/soporte` | 390x844, 430x932, 768x1024, 1280x800, 1440x900 |

Cada captura debe adjuntar `AREA`, `ROUTE`, `VIEWPORT`, `URL`, `TIMESTAMP`, `SOURCE_HASH` completo y
`MAGIC_REFERENCE_USED`. Las URLs son objetivos de captura, no verificaciones actuales.

## C3 — sólo aislamiento futuro

```text
ISOLATION_REQUIRED_FILES =
  src/components/v2/ui/ConfirmDialog.tsx
  (nuevo) src/components/v2/SettingsModalSurface.tsx
  un consumidor local de /ajustes o /soporte

FROZEN_CONSUMERS = Modal base, Personas quick view, Notifications modal, ChatRoomInfo/ParticipantsDrawer, ProfileEditor
SAFE_ISOLATION_STRATEGY = no tocar Modal.tsx; componer un wrapper/consumer-specific footer, spacing y responsive; probar focus/Escape/inert contra la primitive existente
```

## OUTPUT

```text
C1_ELEMENTS_COMPARED = 15
C1_VISIBLE_DELTAS = 12
C1_SAFE_CHANGES = 12
C1_BLOCKED = 2

C2_ELEMENTS_COMPARED = 10
C2_VISIBLE_DELTAS = 6
C2_SAFE_CHANGES = 7
C2_BLOCKED = 3

C1_FILES_TO_CHANGE = 3 (1 requerido + 2 opcionales locales)
C2_FILES_TO_CHANGE = 3 (2 requeridos + 1 wrapper opcional)
FROZEN_FILES_TOUCHED = 0

C1_CURRENT_VISUAL_PARITY = 69%
C1_EXPECTED_AFTER_PARITY = 84%
C2_CURRENT_VISUAL_PARITY = 80%
C2_EXPECTED_AFTER_PARITY = 88%

C3_ISOLATION_PLAN = READY
UNCLASSIFIED_VISUAL_DIFFERENCES = 0

CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PATTERNS_PHASE2_BATCH_C1_C2_IMPLEMENTATION_BLUEPRINT_READY
```
