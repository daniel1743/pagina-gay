# V2_FRONTEND_PRELAUNCH_RESIDUAL_FINDINGS_CLOSEOUT_R1

| | |
|---|---|
| **Agent** | `AGENTE 1 CIAN` |
| **Mode** | `SURGICAL_CLOSEOUT` |
| **Frontend** | `v2-integration/approved` |
| **Authority** | `V2_FRONTEND_PRELAUNCH_BLOCKER_MAJOR_CLOSURE_R1.md` |
| **Date** | 2026-10-30 |
| **Constraints** | sin SQL, sin backend, sin producción, sin deploy, sin git, sin tocar dependencias ni `package.json`; `FROZEN_100` respetado |

Todo lo medido aquí se midió: mismo instrumento CDP, misma normalización de color por canvas,
42 cargas (6 viewports × claro/oscuro) más sondas dirigidas de geometría, foco y descarte.

---

## TARGET 1 — el aviso de notificaciones a ≥768

### Hallazgo (remedido, no reinterpretado)

A partir de 768 px el aviso es la tarjeta fija de esquina (`md:right-4 md:bottom-4`) y se
superponía al final del hilo **y al compositor**:

| viewport | aviso | último mensaje | ¿tapado? | ¿compositor tapado? |
|---|---|---|---|---|
| 768×1024 | 846–1008 | 869–951 | **sí, 100 %** | **sí** |
| 1024×768 | 590–752 | 613–695 | **sí, 100 %** | **sí** |
| 1280×800 | 622–784 | 645–727 | **sí, 100 %** | **sí** |
| 1440×900 | 722–884 | 554–636 | sí (parcial) | **sí** |

### Cierre, con el mecanismo que ya existía

Sin quitar el aviso, sin acortarlo y sin números mágicos:

1. El **compositor publica su altura medida** en `--chat-composer-h` (ref + `ResizeObserver`,
   retira la variable al desmontar). Crece con el borrador, así que el valor no puede ser una
   constante.
2. En `md+` el aviso se apoya justo **encima** del compositor:
   `md:bottom-[calc(1rem+var(--chat-composer-h,0px))]`. Fuera del chat la variable no existe y
   el aviso sigue a 16 px del borde, como antes: **misma posición en `/ahora`, `/faq`, etc.**
3. La reserva del último mensaje deja de ser sólo móvil: la regla
   `html[data-notif-prompt] [data-chat-messages]` aplica en todos los anchos con la altura real
   del aviso. Sin aviso no hay atributo: **cero reserva, cero salto**.

### Resultado medido

| viewport | aviso (después) | último mensaje | holgura | compositor | solape |
|---|---|---|---|---|---|
| 390×844 | 594–756 | 498–580 | 14 px | intacto | **no** |
| 430×932 | 682–844 | 586–668 | 14 px | intacto | **no** |
| 768×1024 | **785–947** (antes 846–1008) | 678–760 | 25 px | intacto | **no** |
| 1024×768 | **529–691** (antes 590–752) | 422–504 | 25 px | intacto | **no** |
| 1280×800 | **561–723** (antes 622–784) | 454–536 | 25 px | intacto | **no** |
| 1440×900 | **661–823** (antes 722–884) | 554–636 | 25 px | intacto | **no** |

`promptBottom ≤ composerTop` en los seis anchos (947 ≤ 963, 691 ≤ 707, 723 ≤ 739, 823 ≤ 839).
El aviso sigue visible, con sus dos botones, y «Ahora no» lo descarta igual que antes.

**Sin aviso**, la geometría vuelve exactamente a la de la copia intacta: relleno de la lista
`203px → 12px`, `data-notif-prompt` y `--notif-prompt-h` retirados, último mensaje otra vez en
689–771 (390), 777–859 (430), 869–951 (768) y 645–727 (1280).

Transparencia sobre lo que **no** cambia: el aviso sigue flotando sobre la caja de la lista (en
el hueco reservado, ya vacío) y a 1280/1440 sigue cubriendo parte del panel «Personas en la
sala» en su esquina inferior. Eso ya ocurría antes, no forma parte del hallazgo y queda
declarado abajo, no escondido.

Arriba del scroll actual, los mensajes que el usuario sube pasan por detrás del aviso: es
inherente a un aviso flotante y no cambia respecto de BEFORE ni respecto de la conducta móvil
ya certificada.

---

## TARGET 2 — clasificación del residuo global

### Contraste (10 instancias en 42 cargas · 3 defectos distintos)

Ninguna es de los 7 issues congelados: `fg-subtle` 0, insignias `bg-accent` 0, rellenos de marca
0, `/ahora` oscuro 0. Las tres supervivientes son preexistentes y ajenas a este cierre.

| # | clase | route | viewport | severidad | elemento | evidencia | owner | siguiente acción |
|---|---|---|---|---|---|---|---|---|
| C1 | **REAL_DEFECT** | `/chat/salas/r0` (chip de día) | 390, 430, 768, 1280 · claro | MAJOR (AA 4,5) | `span.rounded-full.bg-navy/45 … text-white` «22 de octubre» | 2,98:1 (blanco sobre `rgb(146,150,159)`) | frontend V2 | subir el relleno a un `navy` que dé ≥4,5 con blanco (o tinta sobre el actual); 1 línea de clase, sin tocar geometría |
| C2 | **REAL_DEFECT** | `/chat/salas/r0` (nombre de autor) | 390, 430, 768, 1280 · claro | MAJOR | `span.break-words` «Camila», `text-warning` | 3,77:1 (`rgb(196,110,0)` sobre blanco), 13,5 px/600 | frontend V2 | usar el tono de aviso de texto (no el de relleno) o peso/tamaño que lo exima |
| C3 | **REAL_DEFECT** | `/chat/privados/t0` | 390 · claro | MAJOR | «Función pendiente de habilitación.» `text-danger` sobre `bg-danger-soft` | 4,10:1 (14 px/600) | frontend V2 | oscurecer el texto `danger` sobre `danger-soft` hasta ≥4,5 |

`RESIDUAL_CONTRAST_TOTAL = 10` · `RESIDUAL_CONTRAST_REAL_DEFECTS = 3`
(las otras 7 instancias son las mismas tres piezas repetidas en otros viewports).

Ninguna se corrige en este gate por mandato explícito.

### Overflow (22 instancias · 0 defectos)

Se comprobó, elemento por elemento, si lo que se sale del viewport vive dentro de una región de
scroll horizontal propia (`overflow-x: auto|scroll`, `scrollWidth > clientWidth`):

| clase | route | instancias | evidencia |
|---|---|---|---|
| `INTENTIONAL_SCROLL_REGION` | `/` (portada) | 13 | carrusel «Personas» (`sw 459 > cw 358`) y fila de preguntas (`sw 1143 > cw 334`), ambos `overflow-x-auto` |
| `INTENTIONAL_SCROLL_REGION` | `/personas` | 7 | chips «Favoritos»/«Siguiendo» en `overflow-x-auto` (`sw 552 > cw 390`) |
| `INTENTIONAL_SCROLL_REGION` | `/legal/terminos` | 2 | chips legales en `overflow-x-auto` (`sw 706 > cw 358`) |

`RESIDUAL_OVERFLOW_TOTAL = 22` · `RESIDUAL_OVERFLOW_REAL_DEFECTS = 0`
Cero `DECORATIVE_OR_EXEMPT`, cero `ALREADY_OWNED_BY_OTHER_GATE`, cero `REAL_DEFECT`: todo el
residuo es scroll intencional en su propio contenedor, no contenido que no quepa.

### Fuera de esas dos listas (declarado)

| clase | qué | detalle |
|---|---|---|
| `PREEXISTING_NONBLOCKING` | aviso de notificaciones sobre el panel «Personas en la sala» a ≥1280 | el aviso (x 816–1264) se apoya en la esquina inferior del panel (980–1280). Ya pasaba antes; no es el hallazgo y no bloquea nada |
| `PREEXISTING_NONBLOCKING` | 5 enlaces del pie de `/faq` a 20 px de alto | A11Y-10 cubría el acordeón, que sigue en 55 px |

---

## Validación

### Congelado: ninguna regresión

Comparado pareja a pareja contra el gate anterior (`after-final3`) en las 42 cargas:

| magnitud | antes de este gate | después | nuevas | peores |
|---|---|---|---|---|
| fallos de contraste | 10 | **10** | **0** | **0** |
| desbordamiento | 22 | **22** | — | — |
| `/ahora` (6 viewports × 2 temas) | 0 / 0 | **0 / 0** | — | — |

Indicadores de los siete issues congelados, re-medidos:

- A11Y-01: `/ahora` oscuro con fallos de contraste **0,0,0,0,0,0**; 0 instancias de relleno de
  marca por debajo de AA.
- A11Y-02: 0 texto real en `fg-subtle` fallando.
- A11Y-03: 0 insignias `bg-accent` fallando.
- A11Y-04: 404 con `main = 1` y `robots = "noindex, nofollow"` en las cuatro cargas.
- A11Y-10: `summary` 55 px (77 en dos líneas); foco visible 2 px, abre y cierra.
- RESP-01: `/ahora` a 0 de desbordamiento en 390/430/768/1024/1280/1440, claro y oscuro.
- MOB-01 móvil: 390/430 exactamente iguales — mismo aviso (594–756 / 682–844), mismo relleno
  (203 px), misma holgura de 14 px, mismo descarte.

### Geometría del chat con el aviso visible

Cabecera, pestañas (`118×44`), compositor (61 px), columnas (conversaciones/thread/panel) y
tamaño de burbuja (`224×54`) **idénticos** a los medidos antes del cambio en los seis anchos.
Lo único que se mueve es el desplazamiento del hilo, que es exactamente la reserva: −191 px =
203 − 12, igual que en móvil desde MOB-01.

### Teclado y foco de lo tocado

«Ahora no» (botón del aviso, 36 px) recibe anillo doble visible (2 px superficie + 2 px `--brand`)
a 390, 768 y 1280. El compositor es el mismo `<form>` de antes con una ref añadida: sin cambios
de foco, orden ni tamaño. `summary` de `/faq` y enlace del 404 siguen con anillo visible.

### Descarte del aviso

Medido a 390, 430, 768 y 1280: al pulsar «Ahora no» el aviso desaparece, se retiran
`data-notif-prompt` y `--notif-prompt-h`, el relleno vuelve a 12 px y el último mensaje recupera
su posición original. No hay salto permanente: el documento nunca reserva espacio sin aviso.

### Herramientas ejecutadas

- `tsgo --noEmit` → **exit 0**
- `vitest run` (suite completa) → **899/902**; los **3 rojos son preexistentes** y se
  reprodujeron en la copia intacta (`app3`, mismos 3 nombres, `3 failed | 22 passed`):
  `no source file assigns an empty retry function`, `Ahora never passes the summary resource
  itself to a panel`, `review_fixtures_not_imported_by_production_entry`. Ninguno lo causa este
  gate y ninguno se toca aquí.
- `vite build` → **exit 0** (sin `spawn EPERM`). `.output/` está en `.gitignore`.

### Archivos tocados en este gate

Sólo tres, y los tres ya estaban en el conjunto declarado del cierre anterior:

```
src/components/v2/ChatParts.tsx                 (publica --chat-composer-h; ref en el form)
src/components/v2/notifications/NotificationOptIn.tsx   (posición md+ encima del compositor)
src/styles.css                                  (la reserva deja de ser sólo móvil)
```

Diff por hash de los dos árboles `src/`: **mismo conjunto de archivos**, mismos 13 archivos con
contenido distinto que ya declaró el gate anterior. Cero archivos nuevos fuera de esa lista.

---

## OUTPUT

```
NOTIFICATION_OVERLAY_390 = PASS
NOTIFICATION_OVERLAY_430 = PASS
NOTIFICATION_OVERLAY_768 = PASS
NOTIFICATION_OVERLAY_1024 = PASS
NOTIFICATION_OVERLAY_1280 = PASS
NOTIFICATION_OVERLAY_1440 = PASS

RESIDUAL_CONTRAST_TOTAL = 10
RESIDUAL_CONTRAST_REAL_DEFECTS = 3

RESIDUAL_OVERFLOW_TOTAL = 22
RESIDUAL_OVERFLOW_REAL_DEFECTS = 0

A11Y_01_REGRESSION = NO
RESP_01_REGRESSION = NO
A11Y_02_REGRESSION = NO
A11Y_03_REGRESSION = NO
A11Y_04_REGRESSION = NO
A11Y_10_REGRESSION = NO
MOB_01_MOBILE_REGRESSION = NO

TYPECHECK = PASS
TESTS = PASS_WITH_PREEXISTING
BUILD = PASS

FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0

SQL_EXECUTED = NO
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO:
V2_FRONTEND_PRELAUNCH_RESIDUAL_FINDINGS_CLOSEOUT_READY
```

STOP.
