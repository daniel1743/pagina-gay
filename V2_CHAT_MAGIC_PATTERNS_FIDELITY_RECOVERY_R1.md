# V2_CHAT_MAGIC_PATTERNS_FIDELITY_RECOVERY_R1

**Modo:** implementación + QA visual + evidencia · **Objetivo:** `v2-integration/approved`
**Fecha:** 2026-10-29 · **Owner:** Daniel
**Restricciones cumplidas:** NO SQL · NO backend mutation · NO Production · NO deploy.

---

## 0 · Veredicto

| Eje | Veredicto |
|---|---|
| `MAGIC_CHAT_FIDELITY` | **PARTIAL** — la forma del prototipo está portada (3 columnas, marca por sala, contadores, encabezado, bienvenida, placeholders); sigue faltando lo que depende de datos que el contrato no tiene (vista previa y hora por sala, reacciones, personas en la sala, favoritos, cita de la solicitud). |
| `DESKTOP_FIDELITY` | **PASS** — a 1280×800 la pantalla es de tres columnas a sangre, con lista de 360 px, marca distinta por sala, contadores reales, banner de bienvenida, acciones de normas y panel «En la sala». |
| `MOBILE_FIDELITY` | **PASS** — a 390×844 el hilo ocupa la pantalla con volver + marca + título + normas + personas, bienvenida descartable y composer anclado. |

No hay PASS vacío: cada fila de la matriz (§4) dice qué se mide, con qué etiqueta de honestidad y con qué evidencia.

---

## 1 · Qué se implementó (E1)

| Archivo | Cambio |
|---|---|
| `src/components/v2/chat-room-mark.tsx` **(nuevo)** | `RoomMark`: tesela de color + icono por sala (8 temas + reparto estable por `id`). Decorativo (`aria-hidden`), nunca un dato. |
| `src/components/v2/ChatShell.tsx` | Layout de **tres columnas** (`md:max-w-7xl`, lista `340/360`, aside `280` en `xl`), `people` opcional; `ChatTabs` con **contadores reales**; placeholder rico (`BrandFire` + leyenda); **explicador de solicitudes**; filtros **Todos/No leídos**; **plazo real** (`expiresAt`) en cada solicitud; `RoomMark` en la lista; icono de imagen en adjuntar. |
| `src/components/v2/ChatParts.tsx` | `ChatTabs` acepta slots de contador (sin número si no hay lectura); se retira `RoomBadge` (hash idéntico para todas); adjuntar usa `ImagePlusIcon`. |
| `src/components/v2/ParticipantsDrawer.tsx` | `ParticipantsButton` acepta `className` para ocultarse en `xl` (donde el panel derecho ya está visible). |
| `src/routes/_app/chat/salas/$threadId.tsx` | `RoomReader` (una lectura, varios huecos), **banner de bienvenida** descartable, **acción de normas** en el encabezado, `RoomMark` real en el encabezado y **columna derecha** `RoomPeople`. |
| `src/test/chat-magic-fidelity-recovery.test.tsx` **(nuevo)** | 10 pruebas nuevas de la recuperación visual (§5). |

Sin tocar contratos, puertos, rutas (siguen 28), ni el arnés. Sin SQL, sin backend, sin despliegue.

---

## 2 · Qué se ve distinto, en una frase

- **Antes:** dos columnas centradas (`max-w-6xl`), las cuatro salas con el mismo icono `#`, pestañas sin contadores, lienzo derecho con un panel de estado, sin bienvenida, sin normas, sin panel de personas.
- **Después:** tres columnas a sangre, una marca por tema y color por sala, contadores reales en las pestañas, banner de bienvenida con enlace a normas, acción de normas en el encabezado, panel «En la sala» con las normas y qué hacer si algo va mal, explicador de solicitudes y filtros de bandeja.

---

## 3 · Evidencia comparativa (E2)

Carpeta: `evidence/chat-fidelity-recovery-r1/`

| Artefacto | Qué contiene |
|---|---|
| `compare.html` | Comparador de tres columnas (referencia del prototipo / antes / después) para sala abierta, lista de salas, móvil y solicitudes. |
| `d1280-sala-hilo.png`, `d1280-salas.png`, `d1280-privados.png`, `d1280-privado-hilo.png`, `d1280-solicitudes.png` | **Después**, 1280×800, Chrome headless por CDP. |
| `m390-sala-hilo.png`, `m390-salas.png`, `m390-privado-hilo.png`, `m390-solicitudes.png` | **Después**, 390×844, touch emulado. |
| `antes/antes-*.png` | **Antes** real: escritorio desde `evidence/chat-visual-port-r1`, móvil desde las capturas del modo QA local del 2026-10-29. |
| `captures.json` | Sondas medidas por captura: pestañas con contador, nº de salas, **marcas distintas**, filas de bandeja, solicitudes, mensajes, composer, `display` del panel derecho, desbordamiento, errores de consola. |

Mediciones clave (de `captures.json`, no de la vista):

| Sonda | Antes | Después |
|---|---|---|
| Marcas distintas en 4 salas | 1 | **4** |
| Contadores en pestañas | ninguno | `Privados 1`, `Solicitudes 2` |
| Panel `Personas en la sala` a 1280 | no existe | `display: flex` |
| Panel a 390 | — | `display: none` |
| Banner «Bienvenido a …» | no | sí (`/chat/salas/qa-r0`) |
| Enlace de normas en el encabezado | 0 | 1 |
| Mensajes / composer en el hilo | 4 / sí | 4 / sí |
| Desbordamiento horizontal | 0 px | 0 px |
| Errores de consola | 0 | 0 |

Nota de método: las capturas «antes» de escritorio provienen del arnés `/__review` y las de móvil del modo QA local; el **conjunto de datos** cambia (nombres y fotos), la **superficie** es la misma. La columna «referencia» de `compare.html` cita el **código** del ZIP aprobado, no una imagen: el ZIP no trae capturas del chat y ejecutarlo exige instalar sus dependencias (ver deuda M-09).

---

## 4 · Matriz de fidelidad (E3)

Etiquetas: **VISUAL_PORTED** (forma del prototipo) · **FUNCTIONAL** (acción/dato real) · **VISUAL_ONLY** (forma sin dato detrás, declarado en pantalla) · **BLOCKED_BY_BACKEND** (el contrato no tiene el dato).

| Elemento | En Magic | En actual antes | En actual después | Estado | Etiqueta |
|---|---|---|---|---|---|
| Tres columnas (lista · hilo · personas) | `md:flex`, `xl:flex w-[280px]` | 2 columnas, `max-w-6xl` centrado | 3 columnas, `max-w-7xl` a sangre | **PASS** | VISUAL_PORTED |
| Ancho de la lista | `md:w-[340px] lg:w-[360px]` | 360 fijo | 340/360 | **PASS** | VISUAL_PORTED |
| Cabeza de la lista («Chat» 28 px + pestañas) | `h1 28px` + `SegmentedTabs` | `h2 28px` + nav sin contadores | igual + contadores | **PASS** | VISUAL_PORTED |
| Contadores de pestañas | `badge: unread / pending` | no | número real; sin lectura, sin número | **PASS** | FUNCTIONAL |
| Marca por sala | `RoomIcon` 8 temas, `h-11 w-11` | `#` idéntico para todas | tesela + icono por tema, estable por id | **PASS** | VISUAL_ONLY |
| Fila de sala: nombre + descripción | nombre + **vista previa** + hora | nombre + descripción | nombre + descripción | **PARTIAL** | BLOCKED_BY_BACKEND |
| Chip «Activa» en la sala | sí | no | no (no hay campo de actividad) | **FAIL** | BLOCKED_BY_BACKEND |
| Fila activa marcada | `bg-brand-soft` | `bg-brand-soft` | igual | **PASS** | VISUAL_PORTED |
| Encabezado del hilo (marca + título + descripción) | sí | marca `#` + título + descripción | marca real + título + descripción | **PASS** | FUNCTIONAL |
| Acción «Normas de la sala» | `IconButton` → modal con `room.rules` | no | enlace a `/legal/normas` | **PARTIAL** | FUNCTIONAL |
| Acción «Personas en la sala» | `IconButton` → drawer | drawer vacío, sin botón oculto en `xl` | drawer vacío, oculto en `xl` (el panel ya está) | **PASS** | VISUAL_PORTED |
| Bienvenida descartable | `bg-brand-soft/60` + «Ver normas» | no | sí, con nombre real y enlace real | **PASS** | VISUAL_PORTED |
| Burbuja ajena / propia | superficie+ring / brand | igual | igual | **PASS** | VISUAL_PORTED |
| Nombre y hora del autor en sala | sí | sí | sí | **PASS** | FUNCTIONAL |
| Hora + acuse en los propios | sí | `receipt` → Enviado/Entregado/Leído/Sin confirmación | igual | **PASS** | FUNCTIONAL |
| Cita de respuesta | `border-l-2` | sí | sí | **PASS** | FUNCTIONAL |
| Reacciones | fila de píldoras `aria-pressed` | no | no | **FAIL** | BLOCKED_BY_BACKEND |
| Mensaje retirado por moderación | texto propio en la burbuja | `SystemNotice` «Mensaje no disponible» | igual | **PARTIAL** | VISUAL_PORTED |
| Hueco de imagen | shell con progreso | «La imagen no se puede mostrar todavía.» | igual | **PASS** | VISUAL_ONLY |
| «escribiendo…» | sí | no | no (prohibido por prueba) | **FAIL por diseño** | BLOCKED_BY_BACKEND |
| Separador de día | sí | sí | sí | **PASS** | VISUAL_PORTED |
| Composer: composición, emoji, enviar redondo | adjuntar + emoji + redondo | papelera + emoji + redondo | imagen + emoji + redondo | **PASS** | VISUAL_PORTED |
| Composer: adjuntar | abre selector | deshabilitado con motivo | deshabilitado con motivo | **PARTIAL** | VISUAL_ONLY |
| Composer: «Escribe en {sala}…» | sí | «Escribe un mensaje» | «Escribe un mensaje» | **PARTIAL** | — (ver M-08) |
| Lienzo vacío de salas/privados | `BrandFire` + leyenda | panel de estado | `BrandFire` + título + explicación + leyenda | **PASS** | VISUAL_PORTED |
| Lienzo vacío de solicitudes | 4 garantías | panel de estado | 4 garantías | **PASS** | VISUAL_PORTED |
| Plazo de la solicitud | «Vence en N días» fijo | no | derivado de `expiresAt` real | **PASS** | FUNCTIONAL |
| Cita «…» de la solicitud | sí | no | no (el VM no trae mensaje) | **FAIL** | BLOCKED_BY_BACKEND |
| Acciones de solicitud | 5 estados | Aceptar/Rechazar/Cancelar/Abrir | igual | **PASS** | FUNCTIONAL |
| Filtros de bandeja | Todos · No leídos · Favoritos | no | Todos · No leídos | **PARTIAL** | FUNCTIONAL |
| Panel «En la sala» | lista de personas con invitar | no existe | sí, con nota honesta + normas | **PARTIAL** | VISUAL_ONLY |
| Móvil: el hilo toma la pantalla | `fixed inset-0 z-nav` | `fixed inset-0 z-overlay` | igual | **PASS** | VISUAL_PORTED |

**Recuento:** 19 PASS · 10 PARTIAL · 4 FAIL (3 por backend, 1 por diseño) · 0 CRITICAL.

---

## 5 · Pruebas ejecutadas (E4)

```
$ ./node_modules/.bin/vitest run
 Test Files  62 passed (62)
      Tests  820 passed (820)

$ ./node_modules/.bin/tsgo --noEmit
 (sin salida) EXIT=0
```

Nuevas (`src/test/chat-magic-fidelity-recovery.test.tsx`, 10/10):

1. Temas distintos dan iconos distintos; el mismo `id` da siempre la misma marca; la marca es decorativa y no tiene texto.
2. La lectura de salas se pinta con una marca por fila y las marcas son distintas.
3. Los contadores de las pestañas salen de lecturas reales (1 conversación sin leer, 1 solicitud pendiente).
4. **Sin lectura no hay número ni cero** (pestañas con su texto limpio).
5. El lienzo vacío muestra `BrandFire`, la explicación y la leyenda.
6. Solicitudes explica las cuatro garantías del contrato.
7. La bandeja filtra por `unreadCount` real y no inventa conversaciones.
8. «Vence en N días» sale de `expiresAt`; ni la aceptada ni la sin fecha lo muestran.
9. La tercera columna aparece sólo con hilo abierto, avisa qué falta y no inventa personas; el layout de tres columnas está en el código.
10. El layout declarado (`md:max-w-7xl`, `lg:w-[360px]`, `xl:flex`, `w-[280px]`) es el que se mide.

Se conservan íntegras las 13 pruebas del port anterior (`chat-magic-visual-port.test.tsx`), incluidas las que **prohíben** reacciones, «escribiendo», presencia, `CheckCheck` decorativo y `photo.readOriginal`.

---

## 6 · Servidor y cómo verlo (E5)

- Servidor: **http://localhost:4390** — Vite dev sirviendo `v2-integration/approved`, PID **4232** (`node`), log en `%TEMP%\cian-4390.log`. Sigue vivo tras la sesión.
- Rutas de chat: **`/chat/salas`**, **`/chat/salas/qa-r0`**, **`/chat/privados`**, **`/chat/privados/t0`**, **`/chat/solicitudes`**.
- Para verlo hay que activar el modo QA visual (doble cerradura: `DEV` + `VITE_LOCAL_VISUAL_QA=true`). En la pestaña, una vez:
  1. Abrir `http://localhost:4390/entrar`.
  2. En la consola: `sessionStorage.setItem('chactivo.local-visual-qa','active'); location.href='/chat/salas/qa-r0'`.
  3. Arriba a la izquierda aparece la insignia **QA VISUAL LOCAL**; sin ella, todo cae a `BACKEND_NOT_READY` (correcto: Producción sigue fail-closed).
- Detener: `Stop-Process -Id 4232`.
- Comparador: abrir `v2-integration/approved/evidence/chat-fidelity-recovery-r1/compare.html`.

---

## 7 · Deuda restante

### CRITICAL
Ninguna. No hay dato inventado en ninguna superficie tocada: sin lectura no hay número, sin `expiresAt` no hay plazo, sin lectura de participantes no hay personas, la marca de sala es decorativa y se declara así.

### MAJOR
- **M-01 · Vista previa y hora por sala.** `RoomVM` sólo trae `id`, `title`, `description`, `canRead`, `canSend`. Sin `lastMessage` ni `unreadCount`, la lista de salas seguirá sintiéndose menos «viva» que la de Magic. Requiere ampliar la lectura `rooms.list` (contrato/backend).
- **M-02 · Personas en la sala.** El panel derecho tiene la posición, el ancho y la tipografía del prototipo, pero no la lista: no existe lectura de participantes ni de presencia por sala. Hoy dice en pantalla qué falta.
- **M-03 · Reacciones.** `MessageVM` no tiene reacciones; el prototipo las muestra y el compositor tiene selector. Portarlas exige contrato + operación.

### MINOR
- **M-04 · «Favoritos».** El filtro del prototipo depende de un estado que el contrato no tiene; no se pinta un control muerto.
- **M-05 · Cita de la solicitud.** `PrivateRequestVM` no trae el mensaje de presentación (aunque `ProductRules.requestMessageMax` sugiera que existe).
- **M-06 · Normas de la sala.** Magic abre un modal con las reglas de esa sala; aquí el enlace lleva a `/legal/normas` porque no hay reglas por sala en el contrato.
- **M-07 · Chip «Activa».** No se porta: no hay campo de actividad de sala, y el texto está prohibido por la prueba del port anterior. Se prefirió no inventarlo.
- **M-08 · Placeholder del composer.** Magic escribe «Escribe en {sala}…»; aquí es genérico a propósito: resolver el nombre exige una lectura que remontaría el composer y podría borrar el borrador a medio escribir.
- **M-09 · Referencia Magic sin captura.** El ZIP aprobado no incluye capturas del chat y ejecutarlo exige instalar sus dependencias; la política del entorno no permite ejecutar código de un archivo externo. La columna «referencia» cita el código fuente del ZIP, no una imagen.
- **M-10 · «escribiendo…».** No se porta: el contrato no tiene eventos de escritura y la prueba del port lo prohíbe explícitamente.
- **M-11 · Prettier del repo (preexistente).** `eslint` falla con ~295 errores `prettier/prettier` en archivos que no toqué (el `.prettierrc` pide comillas dobles y `printWidth: 100`; el código está en comillas simples). Se mantuvo el estilo del archivo vecino en vez de reformatear 5 archivos y arrastrar ruido. No es una regresión de este gate.

---

## 8 · Qué NO se hizo

- No se tocó SQL, ni Supabase, ni Producción, ni se desplegó nada.
- No se modificaron `src/contracts/**`, `src/v2/**`, ni el arnés `/__review`.
- No se inventaron salas, personas, mensajes, reacciones, presencias, contadores ni plazos.
- No se eliminó ningún elemento del prototipo para «simplificar»: lo que falta está listado en §7 con su causa.

---

**Estado final:** `V2_CHAT_MAGIC_PATTERNS_FIDELITY_RECOVERY_PARTIAL` — recuperación visual verificada con capturas comparativas reales y 820 pruebas en verde; lo que resta depende de datos que el contrato `2.0.0-design.2` todavía no expone.

STOP.
