# V2 · Chat → Salas → Chat Principal · certificación mobile-first

**Gate:** `V2_MAGIC_CIAN_CHAT_ROOMS_MOBILE_FIRST_OWNER_CERTIFICATION_R1`
**Agente:** AGENTE 1 CIAN — INDEPENDENT VISUAL QA + OWNER PREVIEW
**Modo:** `READ_ONLY VISUAL CERTIFICATION` · **Fecha:** 2026-10-30 · HEAD `f2d9d7d1`
**Canonical:** `v2-integration/approved`
**Input certificado:** `V2_REVIEW_CHAT_ROOMS_MAGIC_RESTRUCTURE_VISUAL_PARITY_R1`
**Autoridad Magic:** `Downloads\153402f9-…zip` → `C4D20D79…085FE` · design id `4ihzjfkcut2kujfyzysfuz`

Alcance cerrado: **Salas + Chat Principal**. Privados y Solicitudes no se auditaron ni se tocaron.

---

## PASO 0 · Qué se está certificando exactamente

El input ya está en el árbol y se leyó antes de medir:

| Pieza | Archivo | Qué hace |
|---|---|---|
| Filas de sala ricas | `src/review/ReviewRoomsPane.tsx` | título + **preview** + **hora** + **no leídos** |
| Hilo de revisión | `src/review/ReviewRoomThread.tsx` | 6 mensajes con reply, reacciones, media, sticker, moderación; 4 miembros |
| Entrada | `src/components/v2/RoomsPane.tsx` | `audit=full` → demo rico; si no, `RoomsWithRules` |

**Aviso de alcance, no un defecto:** en producción la lista de salas sigue pintando
`título + descripción` (`RoomsPane.tsx:20-52`) porque `RoomVM` sólo trae
`{id,title,description,canRead,canSend}`. La paridad que se certifica aquí es la del **baseline de
revisión**, que es lo que el gate pide.

---

## PRIORIDAD DE VIEWPORTS (en el orden exigido)

| # | Viewport | Uso |
|---|---|---|
| 1 | **390×844** | rooms (captura) + hilo + drawer |
| 2 | **430×932** | hilo (captura) |
| 3 | **360×800** | stress test de overflow, nav y toque |
| 4 | **768×1024** | tableta (2 columnas, 340 de lista) |
| 5 | **1440×900** | 3 columnas (captura) |

Móvil pesa más que escritorio: por eso 390 y 430 son los que llevan captura de owner.

---

## SALAS MÓVIL

| Comprobación | 360 | 390 | 430 | Resultado |
|---|---|---|---|---|
| Ancho útil de la lista | 360 | 390 | 430 | ocupa el ancho completo |
| Icono/avatar de sala (`RoomMark`) | sí | sí | sí | ✓ |
| Nombre completo | `Chat Principal` | ✓ | ✓ | ✓ |
| Preview | `Andrés: ¿alguien para un café?` | ✓ | ✓ | ✓ |
| Timestamp | `08:35 · 13:10 · Ayer · Lun` | ✓ | ✓ | ✓ |
| No leídos | pill `3` / `1` | ✓ | ✓ | ✓ |
| Presencia / actividad | **no** | **no** | **no** | Magic sí: 5 puntos verdes «Activa ahora» |
| Alto de fila (toque) | 64 px | 64 px | 64 px | ≥ 44 ✓ (Magic 77) |
| Truncado absurdo | no (`truncate` de 1 línea en preview) | no | no | ✓ |
| Navegación a la conversación | **por toque real**: fila → hilo 390×844, lista oculta, «Volver» 44×44 | | | ✓ |

```
MOBILE_ROOMS_NAVIGATION = PASS
```

---

## CONVERSACIÓN MÓVIL

| Elemento | 360 | 390 | 430 |
|---|---|---|---|
| Avatar del autor | sí (5) | sí | sí |
| Autor | sí | sí | sí |
| Timestamp + acuse propio | sí (`✓`) | sí | sí |
| Chips de estado del autor | **no** | **no** | **no** |
| Mensajes largos | envuelven, `break-words`, máx 86 % | ✓ | ✓ |
| Mensajes propios | burbuja azul, alineada a la derecha | ✓ | ✓ |
| Reply quote | «Matías / Confirmado 🙌» | ✓ | ✓ |
| Reacciones | 3 pastillas | ✓ | ✓ |
| Media | imagen 16:9 con etiqueta y pie | ✓ | ✓ |
| Sticker | «⚡ VAMOS» | ✓ | ✓ |
| Moderación | caja discontinua | ✓ | ✓ |
| Continuidad del transcript | 6 mensajes, anclado al final, scroll propio | ✓ | ✓ |
| Separador de día | **no** (Magic: pastilla «Hoy») | **no** | **no** |

```
MOBILE_CONVERSATION = PASS
```
Todo lo que el gate enumera se ve y funciona. Los dos huecos (chips de identidad y separador de
día) se reportan abajo como deltas, no como fallo de certificación.

---

## INFO / MIEMBROS

Drawer abierto desde el botón **Participantes** (44×44) en 390×844:

| Medida | Valor |
|---|---|
| Caja del drawer | 390 × 604, de y=240 a y=844 (bottom sheet) |
| Miembros demo | **4** (Matías, Camila, Diego, Valentina) |
| Alto de fila | 52 px |
| Avatar + punto de presencia | sí (`aria-label="En línea"`) |
| Nombre + estado | `Matías · Ahora` |
| Chip / status | `Conversando`, `Disponible`, `Fin de semana`, `Nuevo` |
| Affordance de perfil | enlace 36×36 con `aria-label="Ver perfil de X"` |
| Desborde horizontal | 0 |

```
MOBILE_ROOM_INFO = PASS
REAL_PRESENCE_ACTIVATED = NO
```

No se pulsó «Activar presencia» ni se abrió ningún stream. Además, en producción el panel dice
literalmente «La lista de personas se activará cuando la presencia esté certificada»
(`ChatRoomInfo.tsx`), así que lo certificado aquí es la **demo de revisión**; el producto sigue
fail-closed.

---

## COMPOSITOR

| Comprobación | 390 | 430 | 360 |
|---|---|---|---|
| Input visible | sí (textarea 236×44) | 276×44 | 206×44 |
| Enviar visible | 44×44 | 44×44 | 44×44 |
| Emoji / media visibles | 44×44 ambos | ✓ | ✓ |
| Detrás del bottom nav | **no** — el hilo es overlay `inset-0 h-[100dvh]` que cubre el nav | no | no |
| Distancia al borde inferior | **0 px** | 0 | 0 |
| Textarea rompe el ancho | **no** — 90 caracteres sin espacios + URL de 76: crece a 120 px (máx), `scrollWidth == clientWidth` | | |

```
MOBILE_COMPOSER = PASS
```

---

## KEYBOARD

```
MOBILE_KEYBOARD_SAFETY = NOT_TESTABLE
```

Chrome headless no tiene teclado virtual: `visualViewport` existe pero no cambia de tamaño, así que
medirlo daría un PASS falso. Queda pendiente para device QA. Lo que sí está en el código y se leyó:
el hilo usa `h-[100dvh]`, hay un módulo `chat-viewport.ts` que ajusta con `visualViewport`, el
compositor es `shrink-0 pb-safe` y crece hasta 120 px publicando `--chat-composer-h`.

---

## OVERFLOW — MEDICIÓN REAL

`document.documentElement.scrollWidth` vs `document.body.scrollWidth` vs `innerWidth`:

| Viewport | V2 rooms | V2 hilo | Magic rooms | Magic hilo |
|---|---|---|---|---|
| **360×800** | 360 / 360 / 360 | 360 / 360 / 360 | 360 / 360 / 360 | 360 / 360 / 360 |
| **390×844** | 390 / 390 / 390 | 390 / 390 / 390 | 390 / 390 / 390 | 390 / 390 / 390 |
| **430×932** | 430 / 430 / 430 | 430 / 430 / 430 | 430 / 430 / 430 | 430 / 430 / 430 |
| **768×1024** | 768 / 768 / 768 | 768 / 768 / 768 | **768 / 861 / 768** | **768 / 861 / 768** |
| **1440×900** | 1440 / 1440 / 1440 | 1440 / 1440 / 1440 | 1440 / 1440 / 1440 | 1440 / 1440 / 1440 |

Barrido de elementos (`getBoundingClientRect().right > innerWidth`) en V2: **0 infractores** en
transcript, mensajes largos, chips, replies, imagen, sticker, drawer y compositor, en los cuatro
anchos móviles/tableta. El único desborde medido es **de Magic**, en 768: `div.flex.shrink-0.items-center`
(menú de cuenta) termina en 861 sobre un viewport de 768.

```
MOBILE_HORIZONTAL_OVERFLOW = 0
```

---

## SAFE AREA / BOTTOM NAV

| Comprobación | 360 | 390 |
|---|---|---|
| Caja del bottom nav | 360 × 69, y=731→800 | 390 × 69, y=775→844 |
| Última fila de sala | termina en 439 | termina en 471 |
| ¿El nav tapa el compositor? | no: en el hilo el nav no se pinta (overlay) | no |
| ¿Doble scroll? | no — `body.scrollHeight == innerHeight` | no |
| ¿El nav se superpone al drawer? | no | no: drawer 240→844 es Modal con foco atrapado |

`MOBILE_BOTTOM_NAV_SAFETY = PASS` · `MOBILE_SAFE_AREA = PASS`

El compositor declara `pb-safe` (`styles.css:111` → `env(safe-area-inset-bottom)`). En headless ese
inset vale 0, así que se certifica la **estructura** (padding declarado y compositor pegado al
borde inferior), no el inset físico de un iPhone.

---

## TOUCH TARGETS

| Control | Medida | ≥44 |
|---|---|---|
| Volver | 44×44 | ✓ |
| Participantes / info | 44×44 | ✓ |
| Fila de sala | 374×64 | ✓ |
| Enviar | 44×44 | ✓ |
| Emoji | 44×44 | ✓ |
| Adjuntar imagen | 44×44 | ✓ |
| **Affordance de perfil de miembro** | **36×36** | ✗ |

```
MOBILE_TOUCH_TARGETS = FAIL (6/7)
```

El único objetivo pequeño es el enlace de perfil de cada miembro en `ReviewRoomThread.tsx:36`
(`h-9 w-9`, cromo del arnés). En producción ese panel no lista personas todavía.

---

## DESKTOP 1440×900

| Columna | V2 | Magic |
|---|---|---|
| Lista | 380 px | 380 px |
| Conversación | 760 px (380→1140) | 760 px (380→1140) |
| Info de sala | 300 px (1140→1440) | 300 px (1140→1440) |

Lista: mismas filas (título, preview, hora, no leídos) y misma densidad; Magic añade el punto verde.
Cabecera: misma altura (57 px), marca, título y subtítulo; V2 pone la descripción, Magic
«Activa ahora · descripción». Transcripción: V2 ancla al final y respeta 3xl de ancho máximo; Magic
igual. Miembros: V2 4 filas de 52 px con avatar+punto, nombre, estado, chip y affordance; Magic 6
filas con chip de rol y acciones. Compositor: 760 px, mismos 44 px y mismo orden.

```
DESKTOP_LAYOUT = PASS
```

---

## PARIDAD MAGIC

| Campo | Valor | Qué lo sostiene |
|---|---|---|
| `ROOM_LIST_PARITY` | **HIGH** | fila = icono + título + preview + hora + no leídos, misma densidad; sólo falta el punto de actividad |
| `THREAD_PARITY` | **MEDIUM** | todos los tipos de contenido coinciden; faltan chips de identidad por mensaje y el separador de día |
| `MEMBERS_PARITY` | **HIGH** | avatar + presencia + nombre + estado + chip + affordance; Magic añade chip de rol |
| `COMPOSER_PARITY` | **HIGH** | geometría y orden idénticos, 44 px, mismo placeholder |
| `CHAT_VISUAL_PARITY` | **GOOD** | móvil al nivel de escritorio; no llega a EXCELLENT por THREAD_PARITY |

Deltas de owner que quedan (**6**), sin microdeltas:

| # | Delta | Nivel | Por qué no está cerrado |
|---|---|---|---|
| 1 | Sin punto de actividad «Activa ahora» en la fila de sala | MEDIUM | `RoomVM` no trae actividad |
| 2 | Sin chip de rol/presencia por mensaje (`Diego · Activo · ● Ahora`) | MEDIUM | `AuthorVM` no trae rol ni presencia |
| 3 | Sin separador de día («Hoy»/«Ayer») en el hilo de revisión | MEDIUM | el demo de revisión no lo pinta; producción sí agrupa (`chat-grouping.ts`) |
| 4 | Franja de normas con texto pendiente; Magic muestra las 4 normas | MEDIUM | texto legal pendiente |
| 5 | Profundidad del demo: **5 salas / 4 miembros / 6 mensajes** vs Magic **8 / 6 / 21**; en 390 quedan ~370 px vacíos bajo la lista | MEDIUM | fixture, no diseño |
| 6 | Affordance de perfil de miembro a 36 px | LOW | cromo del arnés |

```
OWNER_VISIBLE_DELTAS_REMAINING = 6
```

---

## LOOK HERE (5 puntos)

1. **Lista de salas (390)** — `Chat Principal · Andrés: ¿alguien para un café? · 08:35 · 3`. Estructura
   de la autoridad, sin punto de actividad.
2. **Transcripción (430)** — burbuja ajena con nombre y hora, propia en azul, mensaje largo envuelto,
   imagen con pie y acuse `✓`.
3. **Reply / reacciones / media / sticker / moderación** — los cinco, en el mismo hilo, sin desbordar.
4. **Miembros (drawer 390)** — 4 personas con punto de presencia, estado, chip y enlace de perfil.
5. **Compositor y navegación** — pegado al borde inferior, 44 px en todos los controles, sin nav
   encima; tocar una fila abre el hilo a pantalla completa y «Volver» mide 44.

---

## CAPTURAS (6 de 6)

| # | Archivo | Bytes |
|---|---|---:|
| 1 | `chat-magic-390-rooms.png` | 74 250 |
| 2 | `chat-v2-390-rooms.png` | 44 476 |
| 3 | `chat-magic-430-thread.png` | 97 404 |
| 4 | `chat-v2-430-thread.png` | 99 235 |
| 5 | `chat-magic-1440-thread.png` | 316 404 |
| 6 | `chat-v2-1440-thread.png` | 178 992 |

Carpeta `V2_AHORA_R2_EVIDENCE/`. No se generó ninguna captura adicional.

### Tres trampas del instrumento, para no leer de más

- El hilo de **Magic no tiene ganchos `data-chat-*`**: un primer barrido devolvió ceros que parecían
  «sin reply ni reacciones». Se corrigió con un barrido genérico por texto. Magic **sí** tiene reply,
  reacciones, sticker, media, moderación y separador de día.
- Magic a 768 desborda **él mismo** (`body.scrollWidth 861`). No es un defecto de V2.
- El fixture pinta dos veces «Mensaje retirado por moderación» (campo `moderation` y `content` con el
  mismo texto). Es dato del demo, no del componente.

---

## TYPECHECK / BUILD / DISCO

```
SPACE_FREE        = 3325 MB
TYPECHECK         = PASS   (.\node_modules\.bin\tsgo.exe --noEmit → exit 0)
BUILD             = SKIPPED_LOW_DISK (no prioritario en este gate)
URL de revisión   = HTTP 200
```

---

## NO MUTATIONS

```
CODE_CHANGED       = NO
APPROVED_CHANGED   = NO
PRODUCTION_CHANGED = NO
DEPLOY             = NO
PACKAGE_INSTALL    = NO
DISK_CLEANUP       = NO
SQL_EXECUTED       = NO
GIT_WRITE          = NO
```

No se envió ningún mensaje: el estrés del compositor sólo escribió en el `textarea` local. No se
activó presencia ni se abrió ningún stream.

---

## OUTPUT

```
FULL_REVIEW_DEMO_VISIBLE = YES
  (5 salas con preview/hora/no leídos · 6 mensajes con reply, reacciones,
   media, sticker y moderación · 4 miembros con presencia)

MOBILE_ROOMS_NAVIGATION = PASS
MOBILE_CONVERSATION = PASS
MOBILE_ROOM_INFO = PASS
MOBILE_COMPOSER = PASS
MOBILE_KEYBOARD_SAFETY = NOT_TESTABLE
MOBILE_BOTTOM_NAV_SAFETY = PASS
MOBILE_SAFE_AREA = PASS
MOBILE_HORIZONTAL_OVERFLOW = 0
MOBILE_TOUCH_TARGETS = FAIL (6/7 — affordance de perfil de miembro 36×36)
DESKTOP_LAYOUT = PASS

REAL_PRESENCE_ACTIVATED = NO

ROOM_LIST_PARITY = HIGH
THREAD_PARITY = MEDIUM
MEMBERS_PARITY = HIGH
COMPOSER_PARITY = HIGH
CHAT_VISUAL_PARITY = GOOD

OWNER_VISIBLE_DELTAS_REMAINING = 6

PWA_MOBILE_READY = NO
  (PWA es manifest-only por contrato: sin service worker de app-shell, sin
   entrega push; el shell móvil es responsivo, pero no hay flujo instalable
   que certificar)

CHAT_FREEZE_RECOMMENDATION = YES
  (alcance: Salas + hilo de sala, móvil y escritorio. No incluye Solicitudes
   ni Privados; los 6 deltas son de contrato/fixture y no justifican reabrir)

V2_CHAT_REVIEW_URL =
  http://127.0.0.1:4390/__review?embed=1&path=/chat/salas&audit=full&theme=light
  → HTTP 200
V2_CHAT_THREAD_REVIEW_URL =
  http://127.0.0.1:4390/__review?embed=1&path=/chat/salas/r0&audit=full&theme=light
  → HTTP 200

TYPECHECK = PASS
BUILD = SKIPPED_LOW_DISK
PREVIEW_SERVER_STATUS = RUNNING
CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

```
VEREDICTO: V2_MAGIC_CIAN_CHAT_ROOMS_MOBILE_FIRST_OWNER_CERTIFICATION_READY
```

**STOP.**
