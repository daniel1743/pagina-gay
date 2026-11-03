# V2_MAGIC_CIAN_CHAT_STICKERS_AND_MESSAGE_INTERACTIONS_FINAL_CERT_R1

**GATE:** V2_MAGIC_CIAN_CHAT_STICKERS_AND_MESSAGE_INTERACTIONS_FINAL_CERT_R1
**AGENTE:** AGENTE 1 CIAN
**ROL:** INDEPENDENT VISUAL + INTERACTION QA
**MODO:** READ_ONLY TARGETED CERTIFICATION
**REPO:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**CANONICAL:** `v2-integration/approved`
**AUTORIDAD MAGIC:** `153402f9-85c7-42cb-8795-d1f302b1e31c.zip`
**SHA-256:** `C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE` (verificado: espejo en `%TEMP%\magic-ahora-r2`, servido en `127.0.0.1:4395`)
**FECHA:** 2026-10-30
**ALCANCE:** exclusivamente (1) STICKER_SYSTEM_INTEGRATION y (2) MESSAGE_INTERACTIONS. Todo el resto de Chat = FROZEN_100, no auditado, no reabierto.
**INPUTS leídos:** `V2_MAGIC_STICKER_SYSTEM_DISCOVERY_AND_TARGETED_MIGRATION_R1`, `V2_MAGIC_CHAT_MESSAGE_INTERACTIONS_TARGETED_MIGRATION_R1`.

---

## 0. Resumen ejecutivo

| Pregunta del gate | Respuesta medida |
|---|---|
| Catálogo de stickers | **47** — por triple vía (arreglo, contador renderizado, panel de Magic) |
| ¿VAMOS renderiza como sticker nativo? | **NO.** La pieza de arte es idéntica a Magic, pero se pinta **dentro** la burbuja azul sólida (`rgb(23,98,240)`, radio `18/18/6`) y con **dos timestamps** (uno en píldora oscura `bg-navy/60`) |
| ¿Picker usable en 390/430/1440? | **SÍ**, con dos defectos menores: 12 px recortados en 360 y 14 px de solape sobre el textarea en 360/390 |
| ¿Menús de mensaje iguales a Magic? | **SÍ** en acciones (propias, ajenas y `Más`), con 3 desviaciones de acabado |
| ¿Tira de reacciones exacta? | **SÍ**: `❤️ 😂 😮 🔥 👏 😈`, 44×44, selección local y cierre del sheet |
| ¿Swipe reply móvil? | **SÍ**: umbral medido entre 54 (no) y 58 (sí) = **56 px**; direcciones conforme al gate (recibido → derecha, propio → izquierda) — la autoridad no invierte (§8.2, LOOK HERE #7) |
| ¿Reply en desktop? | **NO.** V2 no tiene affordance de respuesta en escritorio; Magic sí (hover `Responder`, arrastre por puntero) |
| Overflow horizontal móvil | **0** en 360/390/430/1440 |
| Regresiones de lo congelado | **0/9** |

---

## 1. Contratos respetados (no se reportan como fallo)

Estos cuatro puntos están **BLOCKED_BY_CONTRACT** y la certificación **no** los exige. En todos los casos V2 **no finge** éxito:

| Punto | Estado | Evidencia de que no se finge |
|---|---|---|
| `REAL_STICKER_SEND` | BLOCKED_BY_CONTRACT | Seleccionar sticker cierra el picker y anuncia por `aria-live`: «Sticker {label} seleccionado. El envío real de stickers queda pendiente de contrato.» (`ReviewRoomThread.tsx:169`). No se agrega mensaje al hilo. |
| `DELETE_FOR_EVERYONE` | BLOCKED_BY_CONTRACT | «Eliminar para todos» solo marca el estado de revisión (`deletedIds`) y pinta «Mensaje eliminado (solo revisión)». No invoca backend. |
| `REACTION_PERSISTENCE` | BLOCKED_BY_CONTRACT | La reacción se guarda en `reactionAdds` local; no hay `invoke`. |
| `REPLY_SEND` | BLOCKED_BY_CONTRACT | Al armar respuesta, `Composer` reenvía `replyToMessageId` a `ports.invoke('rooms.send')`, que en el arnés no persiste. El envío real queda del lado del contrato. |

Lo que **sí** se certifica aquí: presentación, interacción y estado de revisión.

---

## 2. Catálogo: 47 (triple verificación)

| Fuente | Resultado |
|---|---|
| `src/review/stickers.tsx` — entradas del arreglo `REVIEW_STICKERS` | **47** (ids `vamos` … `temazo`) |
| Encabezado del picker renderizado (`{REVIEW_STICKERS.length}`) | **47** |
| Magic `src/data/stickers.ts` | **47** (`grep -c "label:"` = 47) |
| Magic `EmojiPanel` en DOM (390) | 47 stickers pequeños en panel + 2 en hilo |

El comentario del archivo dice «46 entries» y es **obsoleto**: el arreglo tiene 47 y el DOM muestra 47. Es un comentario engañoso, no un defecto funcional (lo dejo anotado abajo como `LOOK HERE` #2).

---

## 3. VAMOS como sticker nativo — **NO CUMPLE** el criterio del gate

### 3.1 Lo que mide el DOM (V2, 390×844)

El mensaje `room-demo-1` (sticker `vamos`, propio) se renderiza así:

| Elemento | Medida |
|---|---|
| Arte del sticker (`span[role=img][aria-label="Sticker Vamos"]`) | **124 × 124**, `rounded: 30%`, `border: 5px rgb(255,255,255)`, `transform: rotate(-4deg)`… (arte idéntico a Magic) |
| Contenedor padre | `div` con `overflow-hidden rounded-[18px]` y **`background-color: rgb(23, 98, 240)`**, radio `18px 18px 6px 0px` |
| `<time>` dentro del bloque del sticker | `18:21`, en píldora **`bg-navy/60`, texto blanco, 10px**, posición absoluta abajo-derecha |
| `<time>` del pie de burbuja | `18:21` **otra vez**, junto al `✓ Enviado` |

Código responsable (`src/review/ReviewRoomThread.tsx:84` y `:90`):

```tsx
<div className={`... rounded-[18px] ... ${item.isOwn ? 'rounded-br-[6px] bg-brand text-primary-foreground' : ...}`}>
  ...
  {sticker && <div className="relative px-1 pb-1 pt-2"><ReviewSticker sticker={sticker} size={124} />
     <time className="absolute bottom-1 right-1 rounded-full bg-navy/60 px-1.5 py-0.5 text-[10px] text-white" ...>…</time></div>}
```

El sticker es hijo directo de la burbuja: hereda su fondo azul, su radio y su padding. No hay envoltorio transparente.

### 3.2 Lo que hace la autoridad (Magic, `MessageBubble.tsx:194-199`)

```tsx
} else if (sticker) {
  content =
  <div className="relative pb-1 pr-1">
      <Sticker sticker={sticker} size={124} />
      {room && <span className="absolute bottom-0 right-0">{roomTime(true)}</span>}
  </div>;
}
```

- **Sin** `radius`, **sin** `surface`, **sin** `bg-brand`, **sin** padding de burbuja: rama `else if` separada de la rama de texto.
- **Un solo** timestamp.
- Medición en DOM (390): cadena de padres del sticker de Magic **100 % transparente** (`rgba(0,0,0,0)` en todos los niveles hasta el `<li>`), un único `<time>` visible.

### 3.3 Veredicto por criterio del gate

| Criterio exigido | V2 | Magic |
|---|---|---|
| «como sticker nativo» | Arte sí; contenedor no | Sí |
| «NO como photo attachment» | **Sí cumple** (`<img>` no se usa; es un `span[role=img]`) | Sí |
| «NO dentro de burbuja rectangular convencional» | **FALLA**: dentro de `bg-brand`, radio 18/18/6 | No hay burbuja |
| «transparencia correcta» | **FALLA**: el arte opaco se recorta contra el azul de la burbuja; el «borde blanco» del troquelado se lee como recorte sobre azul, no sobre el fondo | Sí |
| «borde/troquelado equivalente Magic» | **Sí** (mismo componente, mismo `rounded-[30%]` + `border-white` + tilt) | — |
| «tamaño/proporción correctos» | **Sí**: 124×124 = Magic 124×124 | — |
| «timestamp correcto» | **FALLA**: dos timestamps; uno de ellos en píldora oscura que Magic no usa | Uno |
| «own/other alignment correcto» | **Sí**: propio a la derecha, ajeno a la izquierda | Igual |

→ `VAMOS_NATIVE_STICKER = **NO**`. Un solo cambio de archivo lo corrige (ver §13, D-1).

---

## 4. «3 stickers adicionales de categorías diferentes» — cobertura limitada por el arnés

- El fixture tiene **un solo** mensaje con sticker (`fixtures.ts:244`, `stickerId: 'vamos'`). Ningún otro sticker existe en el hilo.
- Seleccionar un sticker **no** lo envía (correcto según contrato: anuncia y cierra), así que **no es observable** el render en hilo de stickers adicionales sin editar el fixture.

Lo que **sí** se verificó de las otras categorías (arte, en el picker, mismo componente `ReviewSticker`):

| Sticker | Categoría/tono | Fondo medido | Radio | Borde | Tilt |
|---|---|---|---|---|---|
| Orgullo | `rainbow` (rayas) | `rgb(255,255,255)` + 6 franjas | 30% | 2px blanco | −4° |
| Fuego | `fire` | `rgb(255,90,31)` | 30% | 2px blanco | +4° |
| Ahora | `mint` | `rgb(46,211,160)` | 30% | 2px blanco | +4° |
| Una chela | `sun` | `rgb(255,201,60)` | 30% | 2px blanco | +4° |

Es arte correcto y diverso, pero **no sustituye** la verificación en hilo que el gate pide. Se declara como límite del instrumento (remiendo: agregar 3 mensajes de fixture con `stickerId` de 3 categorías — cambio de código, fuera de este gate READ_ONLY).

---

## 5. Sticker picker

### 5.1 Geometría por viewport

| Viewport | Panel | Dentro del viewport | Solape con textarea | Hueco sobre el botón | `docW` |
|---|---|---|---|---|---|
| 360×800 | 320×336 en (52,405)–(372,740) | **NO**: borde derecho 372 > 360 → **12 px recortados** | **14 px (21 %** del textarea de 66 px) | 8 px | 360 ✓ |
| 390×844 | 320×336 en (52,449)–(372,784) | SÍ | **14 px (21 %)** | 8 px | 390 ✓ |
| 430×932 | 320×336 en (52,537)–(372,872) | SÍ | **0** | 8 px | 430 ✓ |
| 1440×900 | 320×336 en (432,505)–(752,840) | SÍ | 0 | 8 px | 1440 ✓ |

- **Scroll interno**: la grilla mide 1136 px de alto útil contra 288 px de ventana visible → scroll interno correcto, panel acotado (`max-h-[min(18rem,45vh)]`).
- **Controles**: 47 botones, tamaño mínimo **73×87** (muy por encima de 44), etiqueta `aria-label="Usar sticker {label}"`.
- **Selección**: clic → `onSelect` + cierre del panel + anuncio `aria-live` (no envía).
- **No altera el layout congelado**: en 1440 medí `thread` (760×836 en 380,64), `scroller` (760×683) y `form` (760×61 en 839) **idénticos antes y después** de abrir el picker; `docH 900` en ambos estados. Es un overlay absoluto, no reflow.

### 5.2 Comparación con la autoridad

Magic abre un panel **en flujo bajo el compositor** (no flotante): su contenedor mide **374×1270** y su borde inferior cae en **y=1862** con viewport de 844 → la mayor parte queda fuera de pantalla; la grilla sí está acotada (`h-[260px]` con scroll). V2 está mejor resuelto en colocación y contiene igual su scroll; sus dos defectos son de anclaje (14 px de solape) y de ancho en 360 (12 px recortados).

---

## 6. Menús de mensaje

### 6.1 Inventario medido (V2, 390, bottom sheet)

**Mensaje propio con texto** (`Les dejo una foto…`), sheet 390×414:

| Fila | Medida |
|---|---|
| `Cerrar` | **36×36** ← por debajo de 44 |
| Tira de reacciones | 6 botones **44×44** (`❤️ 😂 😮 🔥 👏 😈`), primer botón en x=48, último borde 342 (dentro de 370) |
| Preview del mensaje | «Daniel / Les dejo una foto del lugar para que lo ubiquen.» |
| `Copiar mensaje` | 350×48 |
| `Eliminar para todos` | 350×48, color danger |

**Mensaje ajeno** (`buena onda y respeto`), sheet 390×414:

`Cerrar` · reacciones 6×44 · preview · `Copiar mensaje` · `Ver perfil` · `Más` (`aria-expanded=false`) → al desplegar: `Menos` · `Reportar mensaje` · `Bloquear a Diego`.

**Mensaje de sticker** (propio, sin texto), sheet 390×324:

`Cerrar` · reacciones 6×44 · `Copiar mensaje` · `Eliminar para todos` — **ver D-4**.

### 6.2 Paridad con Magic (fuente + DOM)

| Acción | V2 | Magic (`MessageActions.tsx`) | Paridad |
|---|---|---|---|
| Tira de reacciones, orden y emojis | igual | `QUICK_REACTIONS = ['❤️','😂','😮','🔥','👏','😈']` (l.9) | **EXACTA** |
| `Copiar mensaje` | sí | sí, **solo si `m.body`** (l.100) | paridad rota en mensajes sin texto (D-4) |
| `Eliminar para todos` (propio) | sí | sí (l.102) | **SÍ** |
| `Ver perfil` (ajeno) | sí, navega a `/u/$personId` | sí (l.105) | **SÍ** |
| `Más` → `Reportar mensaje`, `Bloquear a {nombre}` | sí, exactos | sí (l.115-116) | **EXACTA** |
| Preview del mensaje | sí, **con nombre también en propios** | sí, nombre **solo en ajenos** (l.94) | delta D-8 |
| `pb-safe` en el sheet | **0 px** | `pb-safe` en la raíz del sheet (l.63) | delta D-5 |
| `Cerrar` visible | 36×36 | no hay botón: el fondo es el botón `Cerrar` (inset 0) | delta D-6 |
| Filas de acción | h-48 | h-12 (48) | **SÍ** |

Ninguno de los dos menús tiene fila `Responder` — coinciden con la autoridad. **La respuesta no vive en el menú: vive en swipe/hover.**

### 6.3 Cierre y avisos

- `Escape` cierra (390 y 1440). Clic fuera cierra (390). Selección de reacción cierra (`onClose` dentro del handler).
- `Copiar` produce el aviso `role="status"`: «Mensaje copiado (review).» — sin tocar el portapapeles si no hay texto (D-4).
- `Reportar`/`Bloquear` producen: «Reportar queda pendiente de backend en esta demo.» / «Bloquear queda pendiente de backend en esta demo.» (no fingen acción).

---

## 7. Tira de reacciones (comportamiento local)

Medido en `buena onda y respeto` (390):

| Acción | Resultado |
|---|---|
| Estado inicial | badge `❤️ 6 👏 2` (reacciones del fixture) |
| Clic `❤️` | sheet **se cierra**; badge `❤️ 7 👏 2`; `docW 390` |
| Reabrir y clic `😂` | `❤️ 7 👏 2 😂 1` |

Coincide con el diseño de Magic (incremento local + `aria-pressed`), y aquí **no se exige** persistencia.

---

## 8. Swipe reply

### 8.1 Umbral (empírico, touch real por CDP)

Sobre `Llegando en diez minutos` (ajeno, centro del scroller):

| Desplazamiento | ¿Respuesta armada? |
|---|---|
| 40 px | no |
| 50 px | no |
| **54 px** | **no** |
| **58 px** | **sí** |
| 64 px | sí |

→ constante efectiva **56 px**, igual a la autoridad (`MessageBubble.tsx:14`, `const SWIPE = 56`). V2 lo fuerza en el hilo de revisión (`MAGIC_SWIPE_THRESHOLD = 56`, `ReviewRoomThread.tsx:17`); el tracker genérico de producción usa 64 (`chat-swipe.ts`), y aquí no aplica.

### 8.2 Feedback y efectos

- Transform visual durante el arrastre: `translateX(±66.67px)` en el `<li>`, transición `transform 150ms ease-out` al soltar.
- Al armar: barra del compositor «Respondiendo a Daniel» + botón «Cancelar respuesta»; el composer crece **83 → 146 px**.
- Dirección: **ajeno → derecha (+)**; **propio → izquierda (−)**. Esto es **exactamente lo que pide el gate**, y es lo que V2 implementa (`useMagicReviewSwipe({ direction: item.isOwn ? -1 : 1 })`).
- **Ojo (ver LOOK HERE #7):** la autoridad **no** invierte la dirección. En `MessageBubble.tsx` el `drag` es siempre `'x'` sobre un único `useMotionValue(0)` y `onDragEnd` dispara con `info.offset.x >= SWIPE` **sin distinguir `mine`** → por fuente, en Magic también los mensajes propios se responden arrastrando **a la derecha**. No pude confirmarlo empíricamente: los eventos táctiles sintéticos por CDP no disparan el `drag` de framer-motion en el prototipo (0 de 2 intentos, 40 y 80 px). Por eso `SWIPE_DIRECTION = YES` se certifica **contra la especificación del gate**, no contra una observación en Magic.
- Swipe corto: cancela sin estado residual.
- **Scroll vertical**: swipe vertical sobre `Confirmado` no arma respuesta y el scroller pasa de `scrollTop 0 → 105`.
- **No activación accidental**: ningún swipe abrió el menú de acciones, y ningún toque abrió respuesta.

### 8.3 Desktop — **NO EXISTE** respuesta en V2

| Vía | V2 | Magic |
|---|---|---|
| Hover de la burbuja (`md:flex`) | **no hay** (no existe en `ReviewMessage`) | dos botones 32×32: `Reaccionar` y **`Responder`** (`MessageBubble.tsx:291-300`) |
| Arrastre con mouse | **no**: los handlers son `onTouch*` (sin puntero) | **sí**: `motion.div drag="x"` (puntero, funciona con mouse) |
| Fila en el menú | no | no |

→ `DESKTOP_REPLY = **NO**` (D-3). En escritorio, hoy, no hay ninguna forma de responder un mensaje en el arnés de revisión.

---

## 9. Long press, context menu y descarte

| Prueba | Resultado |
|---|---|
| Mantener 280 ms y soltar | El menú **no** abre durante la pulsación; abre al soltar (se interpreta como tap) |
| Mantener 620 ms | Abre **durante** la pulsación y permanece abierto tras soltar; **no** se reabre por el clic sintético (`suppressClick`) |
| `contextmenu` (clic derecho) | Abre el menú (400 px, desktop) |
| `Escape` | Cierra en 390 y en 1440 |
| Clic en el fondo | Cierra en 390 |
| Foco | `Modal` monta `inert` en el fondo (medido en Gate anterior, no reabierto) |

---

## 10. Overflow horizontal

`MOBILE_HORIZONTAL_OVERFLOW` medido como `document.documentElement.scrollWidth == innerWidth`:

| Superficie | 360 | 390 | 430 | 1440 |
|---|---|---|---|---|
| Hilo con sticker renderizado | 360 = 360 ✓ | 390 = 390 ✓ | 430 = 430 ✓ | 1440 = 1440 ✓ |
| Picker abierto | 360 = 360 ✓ (panel recortado 12 px, **sin** scroll) | 390 ✓ | 430 ✓ | 1440 ✓ |
| Action sheet abierto | — | 390 ✓ | — | 1440 ✓ |
| Tira de reacciones | — | 342 ≤ 390 ✓ | — | ✓ |
| Transform de swipe | — | ±66.67 px sin desbordar ✓ | — | — |

Elementos que sobresalen del viewport: **0** en el documento. El único recorte es **visual del panel del picker en 360** (no genera scroll porque un ancestro lo recorta).

---

## 11. Regresión de lo congelado

| Elemento congelado | Estado medido | Veredicto |
|---|---|---|
| Shell | `docH == vh` (844), sin scroll de página, altura de nav 69 | INTACTO |
| Salas (lista) | 5 filas, 4 de 64 px + 1 de **78 px** (ver nota) | INTACTO |
| Header del hilo | 57 px; barra «Activa ahora» 12 px; `back` y participantes 44×44 | INTACTO |
| Transcript (geometría) | 390: scroller a ancho completo, `docW 390`; 1440: 760×683 en (380,156) | INTACTO |
| Members | drawer 390×604, 4 personas, 4 enlaces de perfil 44×44 | INTACTO |
| Composer | 390: 83 px pegado al borde inferior (t=761, b=844); 1440: 61 px (b=900); `pb-safe` presente | INTACTO |
| Privados | `/chat/privados` renderiza, `docW 390` | INTACTO |
| Solicitudes | `/chat/solicitudes` renderiza, `docW 390` | INTACTO |
| Ahora | `/ahora` renderiza, `docW 390` | INTACTO |

`FROZEN_REGRESSIONS = **0/9**`.

**Nota obligatoria sobre la fila de 78 px (corrección de un dato del gate anterior).** La fila `r0` mide 78 px porque `ReviewRoomsPane.tsx` pinta una **tercera línea** para esa sala:

```tsx
{room.id === 'r0' && <span className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-success">
  <span className="h-2 w-2 rounded-full bg-success" aria-hidden />Activa ahora</span>}
```

Medido: bloque de texto de 58 px + punto verde 8×8 en `rgb(22,150,74)`; las otras 4 filas sí miden 64 px. El archivo tiene mtime **21:12**, **anterior** a las migraciones de este gate (21:39/21:44), es decir **no fue tocado aquí**. El informe de Gate 13 consignó 64 px para las cinco filas: ese número era incorrecto (la fila enriquecida ya existía). Se corrige aquí; **no** es una regresión de este gate.

---

## 12. Capturas (6, las del set obligatorio)

| # | Requerida | Archivo | Bytes |
|---|---|---|---|
| 1 | V2 mobile sticker | `V2_AHORA_R2_EVIDENCE/stk-v2-390-sticker.png` | 79 237 |
| 2 | Magic mobile sticker | `V2_AHORA_R2_EVIDENCE/stk-magic-390-sticker.png` | 101 947 |
| 3 | V2 mobile message menu | `V2_AHORA_R2_EVIDENCE/stk-v2-390-menu-own.png` | 74 312 |
| 4 | Magic mobile message menu | `V2_AHORA_R2_EVIDENCE/stk-magic-390-menu.png` | 113 573 |
| 5 | V2 desktop interactions | `V2_AHORA_R2_EVIDENCE/stk-v2-1440-menu.png` | 214 662 |
| 6 | Magic desktop interactions | `V2_AHORA_R2_EVIDENCE/stk-magic-1440-menu.png` | 367 671 |

(Existe además `stk-magic-390-picker.png`, generada en la fase de reconocimiento previa; **no** forma parte del set del gate y no se cita como evidencia.)

---

## 13. Deltas accionables (con corrección exacta)

| ID | Seve­ridad | Delta | Archivo / línea | Corrección propuesta |
|---|---|---|---|---|
| **D-1** | **CRÍTICA** (criterio del gate) | El sticker se pinta **dentro** la burbuja azul: `bg rgb(23,98,240)`, radio `18/18/6` | `src/review/ReviewRoomThread.tsx:84,90` | Extraer el bloque del sticker de la burbuja, como la autoridad (`MessageBubble.tsx:194-199`): `{sticker && <div className="relative pb-1 pr-1">…</div>}` fuera del `div` con `rounded-[18px] bg-brand` |
| **D-2** | ALTA | **Dos** timestamps en el mensaje de sticker; el interno usa píldora oscura `bg-navy/60` (desviación de paleta) | `ReviewRoomThread.tsx:90` (píldora) + `:92-95` (pie) | Un solo `<time>`: el del pie; eliminar la píldora |
| **D-3** | ALTA | **Sin respuesta en escritorio**: no hay hover `Responder` ni arrastre con puntero | `ReviewRoomThread.tsx:19-28` (solo `onTouch*`), `ReviewMessage` sin barra `md:flex` | Añadir barra hover `md:flex` con `Reaccionar` y `Responder` (32×32, como Magic) y/o tracker por puntero |
| **D-4** | MEDIA | «Copiar mensaje» aparece en mensajes **sin texto** y el aviso dice «Mensaje copiado (review).» **sin copiar nada** (éxito falso) | `ReviewRoomThread.tsx:113,188` | Renderizar la fila solo si `actionsFor.content` (paridad con `MessageActions.tsx:100`) y mover el `setNotice` dentro del `if` |
| **D-5** | MEDIA | El action sheet no reserva área segura: `padding-bottom 0`, última fila (`Más`) termina a 20 px del borde; en un iPhone con home indicator (34 px) quedaría debajo | `src/components/v2/ui/Modal.tsx:179` (`pb-safe` solo en `footer`); Magic lo aplica en la raíz del sheet (`MessageActions.tsx:63`) | Aplicar `pb-safe` al panel móvil del modal de acciones |
| **D-6** | BAJA | Botón `Cerrar` 36×36 (< 44) | `Modal` (botón de cierre del sheet) | Subir a 44×44 |
| **D-7** | BAJA | Picker: 14 px (21 %) sobre el textarea en 360/390; 12 px recortados por la derecha en 360 | `src/review/stickers.tsx:100` (`bottom-full mb-2`, `left-0`) | Anclar sobre la **cápsula** del composer (`mb-3`), y en < 380 usar `left-auto right-0` o `w-[calc(100vw-3rem)]` |
| **D-8** | BAJA | El preview del menú propio muestra el nombre («Daniel / …»); Magic lo omite en propios | `ReviewRoomThread.tsx:111` | Renderizar el nombre solo si `!item.isOwn` |
| **D-9** | INFO | El picker de V2 no tiene pestaña «Emojis» (Magic sí, panel con tabs) | — | Fuera del gate; decisión de producto |

---

## 14. LOOK HERE

1. **D-1 es la única razón por la que este gate no puede ser READY.** El arte ya es fiel; lo que rompe la lectura es el **contenedor**. Un cambio de una rama de render (≈8 líneas) convierte el criterio en PASS.
2. **Comentario obsoleto** en `src/review/stickers.tsx` («46 entries») sobre un arreglo de **47**: induce a error en próximas revisiones; conviene corregirlo en el mismo commit que D-1.
3. **Límite del arnés, no del producto**: solo existe **un** mensaje con sticker en el fixture, así que no es posible certificar en hilo los «3 stickers adicionales». Recomiendo añadir 3 mensajes de fixture (categorías `fire`, `mint`, `sun`) para que un próximo gate pueda medirlo.
4. **Desktop:** la autoridad usa arrastre **por puntero** (funciona con mouse) y hover `Responder`. V2 quedó **solo con touch**: es la diferencia funcional más grande de este bloque, más que cualquier detalle visual.
5. **El sheet de V2 es más alto que el de Magic** (414 vs 277 px en ajenos) por el botón `Cerrar` y el espaciado; las **acciones** son idénticas. No es defecto, pero explica la diferencia visual en las capturas 3-6.
6. **`REACTION_LIST_EXACT` es exacto por fuente**, no solo por DOM: el arreglo de los 6 emojis es idéntico, en el mismo orden, en `ReviewRoomThread.tsx:16` y `Magic MessageActions.tsx:9`.
7. **Contradicción gate ↔ autoridad en la dirección del swipe propio.** El gate dice «own → left»; V2 lo cumple. Magic, por fuente, responde al swipe **derecho** también en propios (`onDragEnd` sin condición sobre `mine`, `dragConstraints` con elastic solo a la derecha). No observado en vivo (framer-motion no reacciona a touch sintético por CDP). Decisión pendiente del owner: (a) mantener la regla del gate, (b) igualar a la autoridad — un swipe derecho en propios, que se siente extraño en la UI — o (c) corregir el brief y dejar que este punto no bloquee. Hoy **no** bloquea; se registra para que no se descubra después.

---

## 15. Instrumentos

| Comprobación | Resultado |
|---|---|
| `tsgo --noEmit` (canónica) | **PASS** (exit 0) |
| `vite build` | **SKIPPED_LOW_DISK** (no se ejecuta build en este gate; disco bajo) |
| `V2_CHAT_REVIEW_URL` | `http://127.0.0.1:4390/__review?embed=1&path=%2Fchat%2Fsalas%2Fr0&audit=full&theme=light` → **HTTP 200** (alias: `/revision-visual`) |
| Servidor Magic | `127.0.0.1:4395` (vite) sirviendo el espejo del ZIP de autoridad |
| Trampas del instrumento encontradas | (a) herdoc de Python en este shell corrompe `á` → U+FFFD y rompía `textContent === 'Más'`; se evita con selección por atributo (`aria-expanded`). (b) Un long-press previo activa `suppressClick` y se come el primer clic programático → hay que pulsar dos veces. (c) `navigator.clipboard.readText()` no es legible en headless («Document is not focused») → la evaluación de D-4 se apoya en la rama de código, que es concluyente. |

---

## 16. Mutaciones

```
CODE_CHANGED       = NO
PRODUCTION_CHANGED = NO
DEPLOY             = NO EJECUTADO
GIT                = sin cambios (solo se escribió este .md y scripts/PNG en V2_AHORA_R2_EVIDENCE/)
```

Mtimes de los archivos en alcance, sin cambios durante el gate:
`stickers.tsx 21:39:13` · `ReviewRoomThread.tsx 21:44:34` · `ChatParts.tsx 21:39:21` · `fixtures.ts 21:39:17` · `ReviewRoomsPane.tsx 21:12:59` · `chat-swipe.ts 2026-10-27 22:55:09` · `Modal.tsx 2026-10-30 13:54:21`.

---

## OUTPUT

```
GATE: V2_MAGIC_CIAN_CHAT_STICKERS_AND_MESSAGE_INTERACTIONS_FINAL_CERT_R1
AGENTE: AGENTE 1 CIAN

STICKER_CATALOG_COUNT = 47
VAMOS_NATIVE_STICKER = NO          (dentro de burbuja bg rgb(23,98,240) radio 18/18/6; dos timestamps; uno en píldora navy)
STICKER_PICKER = YES               (390/430/1440 dentro del viewport; 360 recorta 12 px; 14 px de solape con el textarea en 360/390)
STICKER_RENDERING = PARTIAL        (arte EXACTO vs Magic 124x124/30%/border-white/tilt; contenedor NO: burbuja + timestamp duplicado)
STICKER_MOBILE = PARTIAL
OWN_MESSAGE_MENU = YES             (reacciones + Copiar mensaje + Eliminar para todos; Cerrar 36x36)
OTHER_MESSAGE_MENU = YES           (reacciones + Copiar + Ver perfil + Más)
QUICK_REACTIONS = YES
REACTION_LIST_EXACT = YES          (❤️ 😂 😮 🔥 👏 😈 — idéntico, mismo orden que MessageActions.tsx:9)
DESKTOP_REPLY = NO                 (sin hover Responder y sin arrastre por puntero; Magic sí tiene ambos)
MOBILE_SWIPE_REPLY = YES
SWIPE_DIRECTION = YES              (recibido → derecha, propio → izquierda; conforme al gate. Magic, por fuente, no invierte: ver LOOK HERE #7)
SWIPE_THRESHOLD = 56 px            (54 = no, 58 = sí; igual a `SWIPE = 56` de Magic)
VIEW_PROFILE = YES                 (/u/$personId)
MORE_MENU = YES
MORE_MENU_EXACT = YES              (Menos · Reportar mensaje · Bloquear a Diego)
MOBILE_TOUCH_TARGETS = PASS con 1 excepción (reacciones 44, filas 48, celdas 73x87, sticker 44, perfil 44; Cerrar 36x36)
MOBILE_HORIZONTAL_OVERFLOW = 0     (360/390/430/1440; el único recorte es visual en el picker a 360)
FROZEN_ELEMENTS_PRESERVED = YES
FROZEN_REGRESSIONS = 0/9
STICKER_FRONTEND_FREEZE_RECOMMENDATION = HOLD_PENDING_FIX   (D-1, D-2, D-7)
MESSAGE_INTERACTIONS_FREEZE_RECOMMENDATION = HOLD_PENDING_FIX (D-3, D-4, D-5, D-6, D-8)
CHAT_FRONTEND_FREEZE_RECOMMENDATION = HOLD_PENDING_FIX
CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO EJECUTADO
```

**VEREDICTO: V2_MAGIC_CIAN_CHAT_STICKERS_AND_MESSAGE_INTERACTIONS_FINAL_CERT_PARTIAL**

Razón única y suficiente: `VAMOS_NATIVE_STICKER = NO` frente al criterio explícito del gate («NO dentro de burbuja rectangular convencional», «timestamp correcto»). Todo lo demás —catálogo 47, picker, menús propios/ajenos con `Más` exacto, tira de reacciones exacta, swipe con umbral 56 px y dirección correcta, overflow 0, congelados 0/9— está en PASS. Los cuatro puntos `BLOCKED_BY_CONTRACT` no cuentan como fallo y V2 no finge ninguno.

STOP.
