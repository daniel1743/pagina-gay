# V2_FRONTEND_PRELAUNCH_BLOCKER_MAJOR_CLOSURE_R1

| | |
|---|---|
| **Agent** | `AGENTE_1_CIAN` |
| **Role** | `FRONTEND_ACCESSIBILITY_RESPONSIVE_CLOSURE` |
| **Mode** | `SURGICAL_IMPLEMENTATION` |
| **Date** | 2026-10-30 |
| **Canonical frontend** | `v2-integration/approved` (V2 canónico; raíz/chactivo.com son legacy) |
| **Authority** | `V2_FRONTEND_PRELAUNCH_ACCESSIBILITY_RESPONSIVE_PERFORMANCE_AUDIT_R1.md` |
| **Constraints honoured** | `sql: FORBIDDEN · backend: FORBIDDEN · production: FORBIDDEN · deploy: FORBIDDEN · git_add/commit/push: FORBIDDEN · mass_refactor: FORBIDDEN · dependency install/remove: FORBIDDEN · package_json/lockfile: FORBIDDEN` · `frozen_100: true` |

Every claim below is measured, never inferred from reading code. The measuring instrument
lives outside the repo (`%TEMP%/chactivo-gate5/`) and only reads the app: a CDP driver that
loads 42 page/viewport/theme combinations, normalises every colour through a canvas
(Tailwind v4 serialises `oklab()`), computes WCAG 2.x relative luminance from the element's
**own** `color` composited over its effective background, and reports per-element geometry.

---

## before_edit (emitted at the start of implementation, reproduced here for the record)

| ISSUE_ID | CURRENT_STATUS | FILES_EXPECTED | FROZEN_NEIGHBORS | EXACT_GAP | MINIMAL_ACTION |
|---|---|---|---|---|---|
| A11Y-01 | BLOCKER | `src/styles.css`, `src/components/v2/ChatParts.tsx` | toda la geometría de chat | texto blanco sobre `bg-brand` / `bg-danger` / `bg-accent-strong` en tema oscuro: 3.98 / 3.13 / 2.65 (AA = 4,5) | token de tinta sobre relleno + ajuste medido del `--brand` oscuro; sin rediseño de paleta |
| RESP-01 | BLOCKER | `src/routes/_app/ahora.tsx`, `src/components/v2/PhotoPresentation.tsx` | loading/error/empty, OPIN/Esencias apagadas | panel de `/ahora` a 476 px dentro de una columna de 358 → desbordamiento horizontal oculto a 390/430 | quitar del hueco de retrato el `ResourceView` de ~384 px y bloquear el `min-width:auto` de las columnas |
| A11Y-02 | MAJOR | 7 archivos con `text-fg-subtle` textual | decorativos y `aria-hidden` (no se tocan) | texto real a 3,75 sobre blanco | `text-fg-subtle` → `text-fg-muted` sólo en texto real |
| A11Y-03 | MAJOR | `src/components/v2/ChatParts.tsx` | TABS (geometría) | insignia `bg-accent` blanca a 3,46 | `bg-accent` → `bg-accent-strong` |
| A11Y-04 | MAJOR | `src/routes/__root.tsx` | diseño de la página | 404 sin `<main>` y sin `noindex` | `div` → `main` + `meta robots` |
| A11Y-10 | MAJOR | `src/components/v2/PreservedPage.tsx` | composición del acordeón | `summary` de 23 px (objetivo táctil mínimo 44) | relleno negativo/positivo: área ≥44 px sin mover la caja visible |
| MOB-01 | MAJOR | `src/components/v2/notifications/NotificationOptIn.tsx`, `src/styles.css` | chat certificado (columnas, pestañas, cabecera, aviso, panel derecho, mensajes, compositor) | aviso de ~163 px tapaba el final de la lista en móvil | publicar el alto medido del aviso y reservar ese espacio **sólo** en el scroller de mensajes; sin quitar el aviso |

---

## TARGETED_ISSUES

`A11Y-01`, `RESP-01`, `A11Y-02`, `A11Y-03`, `A11Y-04`, `A11Y-10`, `MOB-01` — 7 de 7.
No se tocó ningún otro issue de la auditoría.

---

## ISSUES_CLOSED

### A11Y-01 — contraste AA del texto sobre controles primarios/destructivos en tema oscuro

Sin rediseñar la paleta. Un solo token de primer plano no puede satisfacer a la vez «blanco
sobre relleno ≥4,5» y «brand como texto sobre superficie oscura ≥4,5», así que el relleno
publica su propia tinta:

- `--on-solid` (nuevo): `255 255 255` en claro, `10 15 28` en oscuro. `--color-primary-foreground`
  pasa a `rgb(var(--on-solid))`, de modo que `text-primary-foreground` sigue siendo el único
  nombre de clase en los componentes.
- `.dark { --brand: 52 120 255 → 74 138 255 }` (sólo el valor oscuro; el claro no cambia).
- Regla `@layer`-externa para los casos que usaban `text-white` directo:
  `.dark .bg-brand, .dark .bg-brand-strong, .dark .bg-accent-strong, .dark .bg-danger { color: rgb(var(--on-solid)); }`.
- Los hijos del globo propio del chat (hora, cita de respuesta, marcador de media) pasan a
  `text-primary-foreground` / `border-primary-foreground`: 2,94 → 2,51 y 2,60 → 2,27 eran el
  efecto colateral de aclarar el `--brand` y quedaron cerrados en 4,77 (claro) y 5,23 (oscuro).

Medido en las 42 cargas (6 viewports × claro/oscuro):

| par | antes | después |
|---|---|---|
| blanco sobre `--brand` (oscuro) | 3,98 | **5,80** (tinta `10 15 28`) |
| blanco sobre `--accent-strong` (oscuro) | 2,65 | **7,22** |
| blanco sobre `--error`/`danger` (oscuro) | 3,13 | **6,11** |
| blanco sobre `--brand` (claro) | 5,20 | 5,20 (sin cambio) |
| blanco sobre `--accent-strong` (claro) | — | 4,59 |

Fallos de contraste de la regla en `/ahora` oscuro: **6 → 0** en los seis viewports.
Instancias globales que fallaban por «texto claro sobre relleno de marca»: **14 → 0**.

### RESP-01 — desbordamiento horizontal de `/ahora` a 390/430

Causa raíz medida, no el síntoma: cuando la lectura de la foto desenfocada falla, el hueco de
retrato montaba un `ResourceView` completo (panel de estado de ~384–416 px, `max-w-sm`) dentro
de un contenedor `shrink-0` del tamaño de un avatar. Ese panel inflaba la fila de cabecera, la
sección y por último el panel: **476 px en una columna de 358**.

Arreglo: `Blurred` resuelve sus propios estados y ocupa siempre el mismo cuadrado (foto, o la
inicial); el fallo ya no se pinta con un panel sino con un texto para lectores de pantalla
(ver «Nota de regresión congelada»). Además `Panel` y `RoomsList` reciben `min-w-0`, que impide
que el `min-width:auto` de grid/flex vuelva a empujar la columna.

Ningún `overflow-x: hidden` añadido: el contenido cabe.

| ancho | overflow antes | overflow después |
|---|---|---|
| 390 | 69 | **0** |
| 430 | 69 | **0** |
| 768 | 11 | **0** |
| 1024 | 12 | **0** |
| 1280 | 0 | **0** |
| 1440 | 0 | **0** |

(Claro y oscuro por separado; los 6 viewports del contrato, ambos temas, 12 cargas a 0.)
Carga, error y vacío siguen renderizándose; OPIN y Esencias siguen apagadas.

### A11Y-02 — `fg-subtle` como texto real

8 instancias textuales distintas → 0. Sólo texto real; el chevron decorativo y los usos
`aria-hidden` se quedaron en `fg-subtle`:

| superficie | texto | antes |
|---|---|---|
| `/faq`, `/global` (claro y oscuro, 390 y 1280) | lema del logo «Conecta a tu manera» (3,74) | corregido |
| `/chat/salas` 1280 | «La lista de personas se activará cuando…» (3,75) | corregido |
| `/legal/*` 390 | «En preparación» (3,50) | corregido |
| pestañas, hora de sala, placeholder del compositor, `ChatRoomInfo`, `PresenceControls`, `Essences`, `personas` | texto real | corregido |

### A11Y-03 — insignia blanca sobre `bg-accent`

`bg-accent` (3,46) → `bg-accent-strong`. Fallos medidos de la insignia/cápsula: **7 → 0**
(6 en `/ahora` oscuro + el CTA del landing oscuro, todos a 2,65). En claro el nuevo par mide 4,59.

### A11Y-04 — 404 sin `<main>` y sin `noindex`

`NotFoundComponent`: `div` → `<main>` y `meta name="robots" content="noindex, nofollow"`
(izdo por React 19). Medido en 4 cargas (390/1280 × claro/oscuro): `main` **0 → 1**, robots
**null → "noindex, nofollow"**. Sin rediseño: la caja, las clases y el texto son idénticos.

### A11Y-10 — objetivo táctil del acordeón

`summary` en 23 px → 55 px (45 → 77 en las dos líneas) con `-my-4 … py-4`: la caja visible mide
lo mismo que antes; sólo crece el área pulsable. Objetivos <24 px en `/faq` 390: **12 → 5**
(los 5 restantes son enlaces del pie, fuera del issue; ver ISSUES_REMAINING).
Teclado medido: foco visible (`box-shadow` de 2 px en `--brand`), abre y cierra por clic sin
cambiar el layout (la primera pregunta sigue a 37 px del borde, como antes).

### MOB-01 — el aviso de notificaciones no tapa el final de la lista en móvil

El aviso publica su alto **medido** (`ResizeObserver` + `--notif-prompt-h`) y marca
`html[data-notif-prompt]`; sólo entonces, y sólo por debajo de 768 px, el `ul` de mensajes
recibe `padding-bottom: calc(0.75rem + var(--notif-prompt-h) + 1.75rem)`. Sin número mágico y
sin tocar el resto del chat. El aviso no se elimina, no se acorta y su comportamiento
(«Ahora no» → `sessionStorage`) es el mismo.

| viewport | aviso | padding de la lista | último mensaje | ¿se pisa? |
|---|---|---|---|---|
| 390×844 | 594–756 | **203 px** | 498–580 | **no** |
| 430×932 | 682–844 | **203 px** | 586–668 | **no** |
| 390×844, tras «Ahora no» | — | 12 px | 689–771 | no (aviso cerrado) |
| 430×932, tras «Ahora no» | — | 12 px | 777–859 | no (aviso cerrado) |

Al cerrar, el atributo y la variable se retiran y la geometría vuelve exactamente a la anterior.

---

## ISSUES_REMAINING

Ninguno de los 7 issues objetivo queda abierto. Lo que sigue es lo que **no** era objeto de
este gate y se declara en vez de esconderse:

1. **Fallos de contraste preexistentes en el chat (10 instancias, 3 pares distintos, todos en claro).**
   `bg-navy/45` con texto blanco «22 de octubre» 2,98 (×4 viewports); nombre de autor
   `text-warning` 3,77 sobre blanco (×4); «Función pendiente de habilitación» 4,10 sobre
   `danger-soft` (×2). No son A11Y-01 (que era rellenos de marca en oscuro) ni A11Y-02.
2. **Desbordamiento horizontal fuera de `/ahora`** (22 instancias; `/ahora` a 0): carrusel del
   landing (`li` a `right` 475–1429; es un marquee horizontal intencional), chips de filtro de
   `/personas` («Favoritos»/«Siguiendo» a 418/536) y chips legales de `/legal/*` (545/722).
   Mismo antes y mismo después; fuera del alcance de RESP-01.
3. **Aviso de notificaciones a ≥768 px**: es la tarjeta de esquina (`md:right-4 md:bottom-4`) y
   sigue solapando el final de la lista (768: aviso 846–1008 × 304–752; último mensaje 869–951;
   1280 igual). Medido y **sin cambios respecto de BEFORE**: el issue MOB-01 fija el alcance en
   móvil. Queda como deuda declarada, no como falso PASS.
4. **Enlaces del pie de `/faq` a 20 px de alto** (5 enlaces). A11Y-10 cubría el acordeón.
5. **Tests preexistentes en rojo (3), reproducidos en una copia intacta** — ver TESTS.

---

## BLOCKERS_BEFORE / BLOCKERS_AFTER

`BLOCKERS_BEFORE: 2` (`A11Y-01`, `RESP-01`) → **`BLOCKERS_AFTER: 0`**

## MAJORS_BEFORE / MAJORS_AFTER

`MAJORS_BEFORE: 5` (`A11Y-02`, `A11Y-03`, `A11Y-04`, `A11Y-10`, `MOB-01`) → **`MAJORS_AFTER: 0`**

---

## FROZEN_ELEMENTS_PRESERVED

`FROZEN_ELEMENTS_PRESERVED: 7/7`

Geometría del chat medida elemento a elemento en la copia intacta (`:4403`) y en el árbol
intervenido (`:4402`), misma URL del arnés, mismo tema, tras el mismo asentamiento:

| elemento | selector | 390 | 1280 | 1440 |
|---|---|---|---|---|
| THREE_COLUMN_LAYOUT | `[data-chat-layout]` | idéntico | idéntico | idéntico |
| (columna conversaciones) | `aside[aria-label="Conversaciones"]` | idéntico | 0,64 380×736 | idéntico |
| THREAD_HEADER | `[data-chat-header]` | idéntico | idéntico | idéntico |
| NOTICE_STRIP | tercer hijo del hilo | idéntico | idéntico | idéntico |
| RIGHT_PANEL | `aside[aria-label="Personas en la sala"]` | oculto en ambos | 980,64 300×736 | 1140,64 300×736 |
| MESSAGE_GEOMETRY | `[data-chat-bubble]` | 224×54 | 224×54 | 224×54 |
| COMPOSER | `[data-chat-composer]` | idéntico | idéntico | idéntico |
| TABS | `nav[aria-label="Secciones de chat"]` hijos | idéntico | 118×44 ×3 | 118×44 ×3 |

Única diferencia, y es la que MOB-01 pide: a 390 con el aviso visible, el **desplazamiento**
del hilo sube 191 px (= 203 − 12), es decir, exactamente el relleno añadido; el tamaño de
burbuja, cabecera, aviso, compositor y columnas no cambia ni un píxel.

## FROZEN_REGRESSIONS

`FROZEN_REGRESSIONS: 0`

Regresión de contraste en la comparación pareja a pareja (misma etiqueta, mismo color, mismo
elemento): **0 peores, 0 nuevas**. Total: **107 → 10** fallos en 42 cargas; 97 cerrados.
Desbordamiento total: **344 → 22**; `/ahora` **69/69/11/12/0/0 → 0** en los seis viewports.
En claro, ningún par cambia de valor.

**Nota de regresión congelada (resuelta dentro del gate).** Para RESP-01 la primera versión de
`Blurred` dejó de anunciar el fallo, y dos pruebas certificadas —
`announces a failed blur instead of hiding it inside role="img"` y
`marks the blurred read as busy while it loads` — se pusieron en rojo. Eran correctas: el hueco
no puede encogerse callando el fallo. La versión final conserva las tres cosas a la vez:
mientras carga, `role="img"` con el nombre del contrato y un indicador `aria-busy` «Cargando»;
con bytes, la imagen; sin bytes, **no** se anuncia como imagen y el hueco dice «Contenido no
disponible» en texto para lectores de pantalla (0 px de geometría, por eso ya no infla nada).
`photo-reveal-ui.test.tsx`: **19/19 PASS**.

## UNRELATED_FILES_CHANGED

`UNRELATED_FILES_CHANGED: 0`

Comparación por hash de los dos árboles completos (sin `node_modules`, `.git`, `.output`,
`.wrangler`): el **mismo conjunto de archivos** y exactamente **13 archivos con contenido
distinto**, todos necesarios para los 7 issues:

```
src/styles.css
src/components/v2/ChatParts.tsx
src/components/v2/ChatRoomInfo.tsx
src/components/v2/Essences.tsx
src/components/v2/PhotoPresentation.tsx
src/components/v2/PresenceControls.tsx
src/components/v2/PreservedPage.tsx
src/components/v2/brand/Logo.tsx
src/components/v2/notifications/NotificationOptIn.tsx
src/routes/__root.tsx
src/routes/_app/ahora.tsx
src/routes/_app/personas.tsx
src/routes/legal/$slug.tsx
```

`package.json`, el lockfile, la configuración de Vite/Vitest y `src/server/**`: **sin tocar**.

---

## Validación

- **Viewports**: 390×844, 430×932, 768×1024, 1024×768, 1280×800, 1440×900 × claro/oscuro.
- **Contraste**: antes/después por elemento (42 cargas). Ver FROZEN_REGRESSIONS.
- **Desbordamiento horizontal**: por elemento, no por documento (`html, body` llevan
  `overflow-x: hidden`, así que el `scrollWidth` miente).
- **Teclado y foco**: `summary` de `/faq` 55 px, foco visible 2 px `--brand`, abre/cierra;
  enlace del 404 «Ir al inicio» 44 px con contorno sólido de 2 px; primer control de `/ahora`
  («Crear cuenta») 44 px con doble anillo visible.
- **Chat móvil**: geometría del aviso, relleno publicado y descarte (tabla de MOB-01).
- **Regresión claro/oscuro**: sin pares degradados en ninguno de los dos temas.

### Instrumentos (fuera del repo, `%TEMP%/chactivo-gate5/`)

`gate.mjs` (42 cargas), `cmp-final.js` (comparación pareja a pareja), `verify.mjs` (geometría de
MOB-01, foco, descarte), `probe-chat.mjs` (geometría congelada), `probe-faq*.mjs`,
`probe-ahora-focus.mjs`, datos `before2.json`, `after-final3.json`, `verify-final.json`,
`final-chat.json`, `pristine-chat.json`. Dos falsos positivos del propio instrumento se
corrigieron y se documentan: `oklab()` (normalizado por canvas) y las transiciones congeladas
en pestañas en segundo plano (que hacían ver texto oscuro sobre blanco en `/faq` oscuro; el
sondeo directo confirma superficie `16 20 33` sobre lienzo `8 11 20`).

---

## OUTPUT

```
OUTPUT
A11Y_01: PASS
A11Y_02: PASS
A11Y_03: PASS
A11Y_04: PASS
A11Y_10: PASS
RESP_01: PASS
MOB_01: PASS
A11Y_BLOCKERS_AFTER: 0
RESPONSIVE_BLOCKERS_AFTER: 0
MOBILE_BLOCKERS_AFTER: 0
FROZEN_ELEMENTS_PRESERVED: 7/7
FROZEN_REGRESSIONS: 0
UNRELATED_FILES_CHANGED: 0
TYPECHECK: PASS (tsgo --noEmit, exit 0)
TESTS: PASS_CON_DEUDA_PREEXISTENTE (899/902 · 3 en rojo preexistentes, reproducidos en copia intacta · 0 causados por este gate)
BUILD: PASS (vite build exit 0; sin spawn EPERM)
SQL_EXECUTED: NO
BACKEND_CHANGED: NO
PRODUCTION_CHANGED: NO
DEPLOY: NO
VERDICT: V2_FRONTEND_PRELAUNCH_BLOCKER_MAJOR_CLOSURE_READY
STOP.
```

### Detalle de TESTS y BUILD (sin maquillar)

- `vitest run` completo, dos veces: **899/902** y **898/902**, con el mismo trío de rojos
  preexistentes en ambas: `no source file assigns an empty retry function`,
  `Ahora never passes the summary resource itself to a panel`,
  `review_fixtures_not_imported_by_production_entry`. Los tres señalan cosas que ya estaban en
  `ahora.tsx` (un `retry: () => {}` en la rama de QA y la importación dinámica de
  `@/review/fixtures`). **Ejecutar los mismos dos archivos contra una copia intacta devuelve
  exactamente los mismos 3 fallos**, así que no los introduce este gate. No se tocaron porque
  arreglarlos cambia comportamiento o el arnés de revisión, fuera de «cerrar los issues
  demostrados»; quedan listados como deuda.
- Un cuarto rojo intermitente (`essences.test.tsx › stable clientMutationId across retries of the
  same payload`) apareció una vez bajo carga paralela y pasó en las dos ejecuciones
  posteriores (9/9) y en la copia intacta; es flakiness de concurrencia, no del cambio.
- `tsgo --noEmit`: exit 0.
- `vite build`: exit 0, bundle de servidor y cliente generados. **No apareció el `spawn EPERM`**
  diagnosticado antes, así que no se registra `ENVIRONMENT_BLOCKED` y no se tocó dependencia ni
  configuración alguna. El build escribió `.output/`, que está en `.gitignore`.

STOP.
