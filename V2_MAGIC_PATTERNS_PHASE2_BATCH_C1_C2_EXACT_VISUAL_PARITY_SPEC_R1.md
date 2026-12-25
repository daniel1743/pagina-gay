# V2_MAGIC_PATTERNS_PHASE2_BATCH_C1_C2_EXACT_VISUAL_PARITY_SPEC_R1

## Estado

Especificación read-only. No se modificó `approved/`, no se implementó C1/C2 y no se activaron OPIN ni
Esencias. La referencia Magic es el ZIP con SHA-256
`C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE`.

La regla de cierre es `ALL_CORRECTABLE_VISUAL_DELTAS_CLOSED = YES`; los porcentajes son sólo
estimaciones de planificación y no sustituyen capturas owner.

## C1 — Settings exact implementation spec

Magic authority: `src/pages/Settings.tsx`, `src/components/layout/PageHeader.tsx` y
`src/components/ui/FormControls.tsx`.

### Valores exactos extraídos de Magic

```text
PAGE_CONTAINER = max-w-5xl; px-4 py-6; sm:px-6; lg:px-8 lg:py-8
MAIN_GRID = gap-8; md:grid-cols-[220px_minmax(0,1fr)]
SIDEBAR_TITLE = mb-4 text-[28px] font-extrabold tracking-tight
SIDEBAR_MOBILE = rounded-2xl border border-line bg-surface; rows px-4 py-3.5
SIDEBAR_DESKTOP = md:border-0 md:bg-transparent; md:rounded-xl md:py-2.5
ACTIVE = bg-surface text-fg md:shadow-e1
INACTIVE = text-fg-muted hover:text-fg
SECTION_TITLE = text-2xl font-extrabold tracking-tight; description mt-1 text-[15px]
SECTION_SPACING = space-y-8
OPTION_GRID = grid gap-2 sm:grid-cols-2
RADIO_CARD = rounded-xl border px-4 py-3; active border-brand bg-brand-soft/60
SWITCH_ROW = flex items-start justify-between gap-4 py-3.5
SWITCH_LABEL = text-[15px] font-medium; description mt-0.5 text-[13px] leading-relaxed
SWITCH_CONTROL = h-7 w-12; thumb h-5 w-5; rounded-full; focus ring brand
ROW_GROUP = divide-y divide-line rounded-2xl border border-line bg-surface px-4
```

### Element difference register

| ELEMENT | MAGIC_COMPONENT | MAGIC_VALUE/BEHAVIOR | V2_CURRENT | EXACT_TARGET | EXACT_FILE | EXACT_SCOPE | SAFE_TO_IMPLEMENT |
|---|---|---|---|---|---|---|---|
| Outer layout | `Settings`, `PageContainer` | `max-w-5xl`; `gap-8`; sidebar 220px from `md` | `max-w-3xl`, single card | Use Magic container/grid values above | `src/routes/_app/ajustes/$section.tsx` | C1 route only | YES |
| Local navigation desktop | `Settings` | Vertical local sidebar; active `bg-surface` + `shadow-e1` | Horizontal links for every breakpoint | Desktop vertical 220px sidebar; preserve route links | same | C1 route only | YES |
| Local navigation mobile | `Settings` | Full-width bordered list, chevrons, row `py-3.5` | Horizontal scrolling pills | Mobile list composition; no horizontal overflow | same | 390/430 only | YES |
| Section header | `PageHeader`/`SectionTitle` | H2 24px, description 15px, gap 4 | Only global `Ajustes` title | Section-specific heading and description | same | Each section | YES |
| Preference groups | `RadioCard`, `Switch` | Radio grid, grouped cards, `space-y-8` | Single `Card` with rows | Route-local groups/cards; no change to primitive defaults | same | Privacy/notifications | YES |
| Rows | `Switch` | `py-3.5`, gap 4, 15/13px type | Switch rows already real but compressed | Apply exact row rhythm and copy hierarchy | same | Preference lists | YES |
| Dividers/surfaces | `Settings` | `divide-y`, `rounded-2xl`, `border-line`, `bg-surface` | Partial match | Preserve exact group wrapper values | same | Groups only | YES |
| Active/hover/focus | `Settings` + links | Active surface/shadow; muted hover; visible focus | Active pill and generic focus | Match Magic active state locally; keep keyboard focus | same | Local nav | YES |
| Disabled/pending | `useAutosave`, `Switch` | Saving/saved/failed indicator, disabled opacity | Capability fail-closed notice | Replicate visual state only; do not enable mutation | same | Capability-gated rows | YES |
| Empty/loading/error | Magic `StatePanel` | Explicit centered state/actions | `ResourceView` already owns state | Keep global defaults unchanged | `ResourceView.tsx` | C1 states | NO |
| Typography/truncation | Magic tokens | 15/13px rows, constrained text | Mixed `PageTitle`/row sizes | Apply local sizes and `min-w-0`/wrap rules | same | All C1 breakpoints | YES |

`C1_EXACT_TARGETS_DEFINED = 11/11`.

### C1 responsive contract

| Viewport | MOBILE_LAYOUT | TABLET_LAYOUT | DESKTOP_LAYOUT |
|---|---|---|---|
| 390x844 | Local settings list is a bordered vertical selector; one content column; rows wrap copy without horizontal scroll | — | — |
| 430x932 | Same one-column selector/content; preserve 16px side padding and 3.5 row padding | — | — |
| 768x1024 | — | `md:grid-cols-[220px_minmax(0,1fr)]`, local sidebar visible, content min-width 0 | — |
| 1280x800 | — | — | `max-w-5xl`, 220px sidebar, 32px grid gap, content cards/fieldsets |
| 1440x900 | — | — | Same max-width and hierarchy; no stretching beyond Magic container |

### C1 component plan

| Component | NEEDED | WHY | PROPS | CONSUMERS | FROZEN_IMPACT |
|---|---|---|---|---|---:|
| `SettingsSectionHeader.tsx` | NO | One route-local function can render section title/description; a new file adds no reuse | N/A | `/ajustes/$section` | 0 |
| `SettingsMobileNav.tsx` | NO | Existing `SettingsNav` can branch by breakpoint without a separate component | N/A | `/ajustes/$section` | 0 |

### C1 blocked classification

```text
C1_BLOCKED_BY_BACKEND = 0
C1_BLOCKED_BY_CAPABILITY = 2
  - autosave mutation unavailable
  - preference update capability may remain disabled
VISUAL_CHANGE_ALLOWED = YES for both; only behavior remains fail-closed.
```

## C2 — State surfaces exact implementation spec

Scope is limited to `SupportUnavailable.tsx`, `routes/legal/$slug.tsx` and an optional local wrapper.
Defaults of `ResourceView.tsx`, `ui/StatePanel.tsx` and `HiddenSurface` activation logic remain frozen.

### Values and behavior

| ELEMENT | MAGIC_REFERENCE | V2_CURRENT | EXACT_TARGET | EXACT_FILE | SAFE_TO_IMPLEMENT |
|---|---|---|---|---|---|
| State frame | StatePanel centered, no product activation | `HiddenSurface` already wraps a card; legal route does not use same frame | Consumer-specific surface with consistent max-width/card only | `SupportUnavailable.tsx`, `routes/legal/$slug.tsx` | YES |
| Width/alignment | StatePanel body `max-w-sm`, centered | Same StatePanel body; outer legal main `max-w-3xl` | Keep body `max-w-sm`; align outer support/legal wrapper to its route | same | YES |
| Icon placement | Centered icon above heading; compact 11x11, normal 14x14 | Same defaults plus `pending` icon | Preserve icon sizes; no new icon per product state | wrapper only | YES |
| Heading hierarchy | `h3`, bold tracking-tight, 18px normal/15px compact | Supports `headingLevel`, currently direct legal `h3` | Keep semantics; choose `h1` only where panel is main page | consumer | YES |
| Body | `mt-1`, text-sm normal / 13px compact, centered | Same | Preserve exact copy rhythm; no fake availability | consumer | YES |
| Actions | Centered flex, gap 2, primary + secondary | Same via `StatePanel` | Keep Button variants/order; only wrapper spacing may change | consumer | YES |
| Gap/padding | Normal `gap-4 px-6 py-12`; compact `gap-2.5 px-4 py-6` | Same | Do not change global defaults; opt-in wrapper only | wrapper | YES |
| Radius/shadow | Magic StatePanel itself no card; V2 HiddenSurface `rounded-2xl shadow-e1` | Legal has `rounded-2xl border bg-surface` | Use one consistent consumer frame, not a global primitive change | support/legal consumers | YES |
| Mobile | Centered, full-width within page padding, actions wrap | HiddenSurface/Legal already stack | Verify 390/430 actions wrap and no overflow | consumer | YES |
| Error/status semantics | `role=status`, error `role=alert` | V2 has same plus pending kind | Preserve roles and `headingLevel`; do not change StatePanel | no default edits | NO |

`C2_EXACT_TARGETS_DEFINED = 10/10`.

### C2 blocked classification

```text
C2_BLOCKED_BY_BACKEND = 1
  - support/legal content may remain pending because source data is not certified
C2_BLOCKED_BY_CONTRACT = 0
C2_OWNER_DECISION_EXCLUSION = 1
  - OPIN/Esencias remain hidden and must not be activated
VISUAL_CHANGE_ALLOWED = YES for pending/empty/error framing while functionality remains honest.
```

## Implementation order

```text
STEP 1  Capture current C1/C2 Magic and V2 baselines at all five viewports.
STEP 2  Implement C1 outer grid and local navigation; do not touch AppShell.
STEP 3  Implement C1 section header and route-local card/row rhythm.
STEP 4  Implement C1 responsive branches for mobile, tablet and desktop.
STEP 5  Implement C1 disabled/pending presentation without enabling mutations.
STEP 6  Implement C2 support/legal consumer wrappers only; leave StatePanel/ResourceView defaults unchanged.
STEP 7  Validate typography, surfaces, radius, shadows, focus, disabled and overflow.
STEP 8  Run typecheck, relevant tests and build; then CIAN captures owner proof.
```

## Expected file diff

```text
EXPECTED_FILES_MODIFIED =
  src/routes/_app/ajustes/$section.tsx
  src/components/v2/SupportUnavailable.tsx
  src/routes/legal/$slug.tsx

EXPECTED_FILES_CREATED = 0

EXPECTED_FILES_UNCHANGED =
  src/components/v2/ResourceView.tsx
  src/components/v2/ui/StatePanel.tsx
  src/components/v2/HiddenSurface.tsx activation logic
  src/components/v2/layout/AppShell.tsx
  src/components/v2/ChatShell.tsx private code
  src/routes/_app/personas.tsx
  src/routes/_app/ahora.tsx
  src/routes/_app/notificaciones.tsx
  src/routes/_app/perfil.tsx
  src/routes/_app/u/$personId.tsx
  src/contracts/*
  src/server/photo/derivative/*
```

## Validation plan

- `npm run typecheck`.
- Relevant settings/state component tests plus accessibility checks for headings, roles, focus and
  disabled switches.
- Build using the external Windows terminal if the Codex runner remains `spawn EPERM`/Bun-blocked.
- Capture 390x844, 430x932, 768x1024, 1280x800 and 1440x900.
- Check `document.documentElement.scrollWidth === window.innerWidth`.
- Keyboard: tab order, active/focus states, Escape where a consumer has a modal, disabled controls.
- Loading/error/pending/empty states remain honest and do not activate OPIN/Esencias.

## Owner proof plan

CIAN must provide, with identical zoom/theme and full source hash:

```text
C1_MAGIC_DESKTOP = Magic Settings at 1280x800 or 1440x900
C1_V2_DESKTOP = /ajustes/privacidad at the same viewport
C1_MAGIC_MOBILE = Magic Settings at 390x844 or 430x932
C1_V2_MOBILE = /ajustes/privacidad at the same viewport

C2_MAGIC_DESKTOP = Magic StatePanel/Legal pending at 1280x800 or 1440x900
C2_V2_DESKTOP = /legal/privacidad and /soporte at the same viewport
C2_MAGIC_MOBILE = Magic StatePanel/Legal pending at 390x844 or 430x932
C2_V2_MOBILE = /legal/privacidad and /soporte at the same viewport
```

The owner proof must include a real navigable localhost served from `v2-integration/approved`; URLs
remain unverified until CIAN launches the external server.

## OUTPUT

```text
C1_CORRECTABLE_DELTAS = 12
C1_BLOCKED_DELTAS = 2
C1_EXACT_TARGETS_DEFINED = 11/11

C2_CORRECTABLE_DELTAS = 7
C2_BLOCKED_DELTAS = 3
C2_EXACT_TARGETS_DEFINED = 10/10

C1_NEW_COMPONENTS_REQUIRED = 0
C2_NEW_COMPONENTS_REQUIRED = 0

EXPECTED_FILES_MODIFIED = 3
EXPECTED_FILES_CREATED = 0
IMPLEMENTATION_STEPS = 8

UNCLASSIFIED_VISUAL_DIFFERENCES = 0
READY_FOR_IMMEDIATE_IMPLEMENTATION = YES

CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PATTERNS_PHASE2_BATCH_C1_C2_EXACT_VISUAL_PARITY_SPEC_READY
```
