# V2_FRONTEND_PRELAUNCH_FINAL_RESIDUAL_DEFECT_CLOSURE_R1

| | |
|---|---|
| **Agent** | `AGENTE 1 CIAN` |
| **Mode** | `SURGICAL_FINAL_CLOSURE` |
| **Frontend** | `v2-integration/approved` |
| **Authority** | `V2_FRONTEND_PRELAUNCH_BLOCKER_MAJOR_CLOSURE_R1.md` + `V2_FRONTEND_PRELAUNCH_RESIDUAL_FINDINGS_CLOSEOUT_R1.md` |
| **Date** | 2026-10-30 |
| **Constraints** | sin SQL, sin backend, sin producción, sin deploy, sin git, sin tocar dependencias ni `package.json`; `FROZEN_100` intacto |

Medido, no inspeccionado: mismo instrumento CDP de los dos gates anteriores (42 cargas =
6 viewports × claro/oscuro, normalización de color por canvas porque Tailwind v4 serializa
`oklab()`), más sondas dirigidas de geometría, foco y reserva con `document.fonts.ready`.

---

## TARGET A — los 3 defectos reales de contraste

### Informe previo a la edición

| # | route | componente | texto | tamaño/peso | umbral | antes | objetivo | cambio mínimo |
|---|---|---|---|---|---|---|---|---|
| A1 | `/chat/salas/r0` y `/chat/privados/t0` | `ChatParts.tsx:419`, chip de día del hilo | «22 de octubre» | 12 px · 500 | 1.4.3 AA · 4,5:1 | **2,98:1** (blanco sobre `rgb(146,150,159)`) | ≥4,5:1 | `bg-navy/45` → `bg-navy/65` |
| A2 | `/chat/salas/r0` | `ChatParts.tsx:318` + `authorNameTone` (`chat-format.ts:10`) | «Camila» | 13,5 px · 600 | 1.4.3 AA · 4,5:1 | **3,77:1** (`text-warning` `rgb(196,110,0)` sobre blanco) | ≥4,5:1 | variantes de texto `-strong` para los tonos de identidad |
| A3 | `/chat/privados/t0` | `FormAlert.tsx:8-9` (y la misma pareja en `Badge`, `ConfirmDialog`, `Menu`) | «Función pendiente de habilitación.» | 14 px · 600 | 1.4.3 AA · 4,5:1 | **4,10:1** (`text-danger` sobre `bg-danger-soft`) | ≥4,5:1 | `--error-strong` + `text-danger-strong` sólo sobre `danger-soft` |

Vecinos congelados: rellenos sólidos con `--on-solid` (A11Y-01), `Badge inverse bg-navy/70`,
`IconButton overlay bg-navy/55`, `Modal bg-navy/60`, `--warning`/`--success` como relleno,
`text-danger` sobre superficie plana (4,86), el icono de `StatePanel` (ver abajo). Ninguno se
tocó.

### Qué se cambió, exactamente

1. **`src/styles.css`** — tres tokens de texto, con el mismo patrón que ya documentaba
   `accent-strong`: `--success-strong`, `--warning-strong`, `--error-strong`, sus tres
   `--color-*-strong` en `@theme inline` y un comentario que explica el porqué. En claro:
   `15 118 58`, `160 90 0`, `185 20 60`. En oscuro valen **lo mismo que el token base**
   (`52 199 110`, `245 166 35`, `255 82 115`), así que el tema oscuro no cambia.
2. **`chat-format.ts`** — los cuatro tonos de identidad pasan a
   `text-success-strong`, `text-warning-strong`, `text-accent-strong` (token que ya existía
   para texto) y `text-brand` (5,19, ya cumplía). Tocar sólo `warning` dejaba vivos los otros
   dos tonos del **mismo** `return`: con otra identidad real el defecto reaparecía.
3. **`ChatParts.tsx:419`** — `bg-navy/45` → `bg-navy/65`. Mismo relleno de familia, mismo
   padding, mismo radio, misma posición sticky.
4. **`FormAlert` (error y blocked), `Badge` (danger), `ConfirmDialog` (aviso de fallo),
   `Menu` (ítem destructivo)** — `text-danger` → `text-danger-strong` **sólo donde el fondo
   es `danger-soft`**. Es la misma pareja que midió el gate; dejarla en los otros tres
   primitivos habría dejado el mismo defecto latente a un estado de distancia.
5. **`StatePanel.tsx:41` NO se toca**: su `tone` pinta el icono (18–24 px), no texto. 4,10:1
   supera el 3:1 de 1.4.11 para elementos no textuales. Cambiarlo habría sido cosmético.

### Después, medido

| # | ruta · viewports | antes | después | umbral | veredicto |
|---|---|---|---|---|---|
| A1 chip de día | `/chat/salas/r0` y `/chat/privados/t0` · 390, 430, 768, 1280 · claro | 2,98:1 | **5,33:1** (blanco sobre `rgb(102,107,119)`) | 4,5 | **PASS** |
| A2 autor | `/chat/salas/r0` · 390, 430, 768, 1280 · claro | 3,77:1 | **5,31:1** (`rgb(160,90,0)` sobre blanco) | 4,5 | **PASS** |
| A3 danger-soft | `/chat/privados/t0` · 390, 1280 · claro | 4,10:1 | **5,48:1** (`rgb(185,20,60)` sobre `rgb(253,230,236)`) | 4,5 | **PASS** |

Oscuro, sin cambios de conducta: chip 17,61:1 (antes 17,53:1), autor 9,06:1 (idéntico),
danger 5,12:1 (idéntico). Ninguno pasa de aprobado a aprobado por los pelos: todos suben.

**Geometría idéntica**, caja por caja contra la medición del gate anterior:

| elemento | antes | después |
|---|---|---|
| chip «22 de octubre» @390 | 145,261 · 100×24 | 145,261 · 100×24 |
| nombre de autor «Camila» @390 | 66,312 · 45×16 | 66,312 · 45×16 |
| aviso de fallo @390 | 46,· · 328×20 | 46,· · 328×20 |

Los tres defectos son **3 → 0** en las 42 cargas: la lista del chat y el hilo privado dejan de
tener cualquier fallo de contraste. `CONTRAST_REAL_DEFECTS_AFTER = 0`.

---

## TARGET B — el aviso sobre «Personas en la sala» a ≥1280

### Clasificación: `NON_BLOCKING_VISUAL_OVERLAP`

No es un defecto de usabilidad: el aviso se apoya sobre **fondo vacío** del panel. Medido con
el aviso visible, a 1280×800 y 1440×900:

| viewport | aviso (x·y·w·h) | panel | intersección | nodos de texto tapados | controles tapados | el contenido del panel termina en |
|---|---|---|---|---|---|---|
| 1280×800 | 816·561·448·163 | 980·64·300·736 | 980·561 · 284×162 | **0** | **0** | y = 443 |
| 1440×900 | 976·661·448·163 | 1140·64·300·836 | 1140·661 · 284×162 | **0** | **0** | y = 443 |

Inventario completo del panel en ambos anchos: icono (96–120), «Chat Principal» (144–170),
«Sala abierta para conversar en vivo.» (174–193), «Normas» (217–237), «La versión definitiva
está en preparación.» (243–262), **enlace** «Ver normas de la comunidad» (266–286), «En la
sala» (310–329), «La lista de personas se activará cuando la presencia esté certificada.»
(329–365), «Estado de presencia» (373–399), **botón** «Activar presencia» (407–443).
Ninguno intersecta el aviso.

Por qué **no** impide leer, interactuar, navegar ni acceder al contenido:

1. **Nada que leer debajo**: el contenido termina 118 px (1280) y 218 px (1440) por encima de
   la intersección. Lo tapado es el fondo del panel (`bg-surface`), no una línea de texto.
2. **Nada que pulsar debajo**: 0 nodos interactivos tapados; el único botón del panel
   («Activar presencia», 149×36) acaba en y = 443.
3. **El panel no hace scroll**: `scrollHeight == clientHeight` (736/736 y 836/836). No hay
   contenido alcanzable sólo desplazando bajo el aviso.
4. **Navegación y contenido intactos**: el aviso no cubre la cabecera, ni las pestañas
   (`118×44`), ni la lista, ni el compositor (medido: `promptBottom ≤ composerTop`).
5. **Se descarta**: «Ahora no» retira el aviso; con la sesión marcada, la sonda vuelve a
   cargar y el aviso ya no existe (`prompt: false`, `panel: true`), luego solape 0.

Se mantiene lo declarado desde el gate anterior: el aviso flota sobre la **caja** del panel
en su esquina inferior. `RIGHT_PANEL_OVERLAP = NON_BLOCKING_VERIFIED`.

Riesgo declarado para el día que la presencia se certifique: «En la sala» crecerá con filas de
participantes justo debajo de y = 329; si esa lista llegara a pasar de ~230 px de alto, sus
últimas filas entrarían bajo el aviso. Hoy la lista no existe (0 participantes en la fixture)
y no se puede medir; queda anotado para el gate de presencia, no como deuda de este.

---

## TARGET C — los 5 enlaces del pie de `/faq`

### Clasificación: `REAL_A11Y_DEFECT`

Criterio aplicable: **WCAG 2.2 · 2.5.8 (AA)**, tamaño mínimo de objetivo 24×24 px. Los cinco
enlaces medían **20 px de alto en todos los anchos**, móvil incluido (390 y 430), no sólo en
escritorio. La excepción de espaciado no los salva: la separación entre filas es de 8 px, de
modo que el círculo de 24 px exigido intersecta el objetivo vecino.

| viewport | altura antes | altura después | ancho mínimo | nav (alto) | documento (alto) |
|---|---|---|---|---|---|
| 390×844 | 20 | **28** | 48 | 95 → 95 | 2089 → 2089 |
| 430×932 | 20 | **28** | 48 | 95 → 95 | 2027 → 2027 |
| 768×1024 | 20 | **28** | 48 | 68 → 68 | 1762 → 1762 |
| 1024×768 | 20 | **28** | 48 | 68 → 68 | 1715 → 1715 |
| 1280×800 | 20 | **28** | 48 | 68 → 68 | 1715 → 1715 |
| 1440×900 | 20 | **28** | 48 | 68 → 68 | 1715 → 1715 |

Cambio: `py-1 -my-1` en los cinco enlaces. El relleno da el área pulsable y el margen
negativo la devuelve: **el pie no se mueve**. Los anchos (132 / 48 / 57 / 65 / 63) y la
altura del documento son idénticos píxel a píxel con la fuente ya cargada
(`document.fonts.check('13px Inter') === true`; sin esa espera la sonda mide una tipografía de
respaldo y falsea los anchos: se vio y se corrigió el instrumento, no la página).

Foco y teclado re-medidos en 390, 768, 1280 y 390 oscuro: los cinco siguen en orden de
tabulación contiguo (índices 11–15 / 13–17, sin saltos), el anillo visible sigue siendo
2 px `--brand` con `outline-offset: 3px` (`rgb(23,98,240)` claro, `rgb(74,138,255)` oscuro), y
las cinco áreas pulsables **no se solapan** entre sí (`overlaps = 0`). 28 px cumple AA;
los 44 px de 2.5.5 son AAA y llegar ahí sí habría movido el pie, que está congelado.
`FAQ_TOUCH_TARGETS = PASS`.

---

## Validación

### 42 cargas (6 viewports × claro/oscuro), después de los cambios

| magnitud | gate anterior | este gate |
|---|---|---|
| fallos de contraste | 10 | **0** |
| desbordamiento | 22 | **22** (los mismos, todos `overflow-x-auto` propios) |
| cargas asentadas | 42/42 | **42/42** |
| objetivos < 24 px | 119 | **89** (−30: los cinco enlaces del pie en 6 páginas) |
| objetivos < 44 px | 370 | 370 |

### `FROZEN_100`: ninguno degradado

| issue | indicador medido después | veredicto |
|---|---|---|
| A11Y-01 | `/ahora` claro y oscuro: 0 fallos de contraste en 12 cargas; 0 rellenos de marca por debajo de AA | intacto |
| A11Y-02 | 0 texto real en `fg-subtle` fallando (total de fallos = 0) | intacto |
| A11Y-03 | 0 insignias `bg-accent` fallando | intacto |
| A11Y-04 | 404: `main = 1`, `robots = "noindex, nofollow"` en las cuatro cargas | intacto |
| A11Y-10 | `summary` 55 px (77 en dos líneas), foco 2 px, abre y cierra | intacto |
| RESP-01 | `/ahora` 0 desbordamiento en 390/430/768/1024/1280/1440 × 2 temas | intacto |
| MOB-01 | aviso y compositor sin solape; geometría de burbuja, pestañas y compositor idénticas | intacto |

### Chat: geometría y reserva (con fuente asentada)

| viewport | aviso | último mensaje (fondo) | holgura | reserva `pb` | ¿solape? |
|---|---|---|---|---|---|
| 390×844 | 594–756 | 580 | 14 px | 203 px | no |
| 430×932 | 682–844 | 668 | 14 px | 203 px | no |
| 768×1024 | 785–947 | 760 | 25 px | 203 px | no |
| 1024×768 | 529–691 | 504 | 25 px | 203 px | no |
| 1280×800 | 561–723 | 536 | 25 px | 203 px | no |
| 1440×900 | 661–823 | 636 | 25 px | 203 px | no |

En la pasada de 42 cargas dos filas de chat salieron distintas del baseline
(`privado-L-390`: `scrolledToBottom`; `sala-L-1280`: reserva 183 en vez de 203). Se
reprodujeron con sonda dirigida que espera `document.fonts.ready`: la reserva vuelve a 203 px
y las posiciones son exactamente las del gate anterior. Era una carrera del instrumento
(900 ms fijos, sin espera de fuente), no un cambio de geometría: estas ediciones no tocan ni
el compositor ni el aviso.

### Herramientas

- `tsgo --noEmit` sobre el conjunto del gate → **0 errores**. (Ver nota externa abajo: una
  segunda pasada del árbol completo falla en un archivo que no es de este gate.)
- `vitest run` completo → **899/902**; los **3 rojos son los mismos preexistentes**, ya
  reproducidos en la copia intacta y declarados `PREEXISTING` desde el gate anterior:
  `no source file assigns an empty retry function`, `Ahora never passes the summary resource
  itself to a panel`, `review_fixtures_not_imported_by_production_entry`. No se intenta
  arreglarlos aquí.
- `vite build` → **exit 0**.

### Archivos tocados en este gate (8, todos relacionados con A o C)

```
src/styles.css                                   tokens de texto -strong
src/components/v2/chat-format.ts                 tonos de identidad → variantes de texto
src/components/v2/ChatParts.tsx                  chip de día: bg-navy/45 → /65
src/components/v2/layout/FormAlert.tsx           error/blocked: text-danger-strong
src/components/v2/ui/Badge.tsx                   danger: text-danger-strong
src/components/v2/ui/ConfirmDialog.tsx           aviso de fallo: text-danger-strong
src/components/v2/ui/Menu.tsx                    ítem destructivo: text-danger-strong
src/components/v2/PreservedPage.tsx              pie: py-1 -my-1 en los 5 enlaces
```

`package.json`, lockfile, `src/server/**`, contratos, rutas y fixtures: intactos.

### Nota externa (no es de este gate, declarada para no confundir al lector)

Durante la validación aparecieron **4 archivos nuevos sin seguimiento** en
`src/server/photo/derivative/` (`contract.ts`, `engine.ts`, `processor.ts`, `supabase-io.ts`,
mtime 11:57–12:01). No los escribió este gate, no los importa nada (`grep` de importadores: 0)
y no entran en la build. El `tsgo` del árbol completo, ya con ellos, falla en
`supabase-io.ts:232` (`Uint8Array` → `BodyInit`); es un error **ajeno a los 8 archivos de este
gate**, que dan 0 errores. No se tocan ni se borran: son trabajo de otra sesión en curso.

### Residuo declarado, fuera de este gate

La misma forma «texto de color sobre su `-soft`» existe por debajo de AA en estados que la
fixture no pinta y que el mandato (3 defectos exactos) no incluye: `warning` sobre
`warning-soft` (3,42), `success` sobre `success-soft` (3,39), `accent` sobre `accent-soft`
(2,94) en `Badge`/`FormAlert`/`StatePanel` de esos tonos. Los tres tokens `-strong` creados
hoy son justamente los valores que los cerrarían; queda como siguiente entrada de cola, no
como deuda escondida.

---

## OUTPUT

```
CONTRAST_REAL_DEFECTS_BEFORE = 3
CONTRAST_REAL_DEFECTS_AFTER = 0

DAY_CHIP = PASS
AUTHOR_WARNING = PASS
DANGER_SOFT = PASS

RIGHT_PANEL_OVERLAP = NON_BLOCKING_VERIFIED
FAQ_TOUCH_TARGETS = PASS

NEW_REAL_DEFECTS = 0
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0

TYPECHECK = PASS
TESTS = PASS_CON_DEUDA_PREEXISTENTE (899/902)
BUILD = PASS

SQL_EXECUTED = NO
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO:
V2_FRONTEND_PRELAUNCH_FINAL_RESIDUAL_DEFECT_CLOSURE_READY
```

STOP.
