# V2_CHAT_MAGIC_PATTERNS_VISUAL_PORT_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 / UX / ACCESSIBILITY / CHAT UI
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1` · contrato `2.0.0-design.2`
**Modo:** FRONTEND ONLY. Cero SQL, cero mutación de backend, cero Production, cero deploy.
**Frontend canónico:** `v2-integration/approved`
**Referencia visual:** `v2-integration/reference/magic-approved.zip` (aprobado)

---

## 0. Bloque de reporte

| Campo | Valor |
|---|---|
| `MAGIC_VISUAL_PORT` | **DONE** — 12 superficies medidas en 6 rutas × 2 viewports; look aprobado, cero lógica de Magic |
| `V2_BACKEND_PRESERVED` | **YES** — 0 cambios en `src/contracts/`, `capabilities.json`, ports, runtime o adaptadores; toda acción sigue saliendo de `ports` |
| `MOCK_LOGIC_IMPORTED` | **NO** — 0 fixtures, 0 estado local, 0 contadores, 0 presencia, 0 escritura, 0 media, 0 reacciones |
| `PHOTO_PRIVACY_CONTRACT_PRESERVED` | **YES** — sólo `photo.readBlurred`; nunca `photo.readOriginal`; **0** `filter: blur` y **0** clases `blur-*` en la superficie de chat |
| `FAKE_PRESENCE` | **NO** — 0 insignias «Activa», 0 puntos verdes, 0 «En línea»; sin certificar se dice «La presencia en salas se activará cuando el servicio esté certificado.» |
| `FAKE_TYPING` | **NO** — 0 indicadores, 0 `animate-bounce`, 0 texto de escritura |
| `FAKE_MEDIA` | **NO** — el adjunto sigue deshabilitado con su motivo; un mensaje con media pinta el hueco honesto, no un visor |
| `RESPONSIVE` | **PASS** — 390×844 y 1280×800: composer pegado al fondo, 0 px de overflow horizontal, 0 errores de consola |
| `ACCESSIBILITY` | **PASS** — lista con semántica, `h1` único por ruta, foco visible en los 10 saltos de Tab y acciones reveladas en el mismo frame del foco |
| `BUILD` | **PASS** — `node node_modules/vite/bin/vite.js build` (exit 0) |
| `FULL_SUITE` | **738/738 · 59 archivos · 0 FAIL** · `tsgo --noEmit` limpio |

**Veredicto: `V2_CHAT_MAGIC_PATTERNS_VISUAL_PORT_READY`**

---

## A. Auditoría y clasificación de cada pieza de chat

| Pieza | Dónde | Clasificación | Qué se hizo |
|---|---|---|---|
| `ChatTabs` | `ChatParts.tsx` | **RESTYLE_FROM_MAGIC** | Control segmentado (fondo `surface-muted`, pastilla activa `surface` + `shadow-e1`); sigue siendo `<nav>` de enlaces con `aria-current`, sin roles de tab |
| `ThreadHeader` | `ChatParts.tsx` | **RESTYLE_FROM_MAGIC** | Marca de 40 px + título 17 px + subtítulo real + acciones; `h1` enfocado al montar; volver sólo en móvil |
| `SystemNotice` | `ChatParts.tsx` | **RESTYLE_FROM_MAGIC** | Pastilla centrada con icono; sigue precedida por «Aviso del sistema» en `sr-only` |
| `MessageBubble` | `ChatParts.tsx` | **REBUILD_VISUAL_ONLY** | Columna de avatar, autor+hora fuera de la burbuja, esquina de cola, acciones fuera y reveladas, hora+acuse sólo en los propios. Datos y acciones intactos |
| `MessageList` | `ChatParts.tsx` | **RESTYLE_FROM_MAGIC** | Separador de día como pastilla; sigue `<ul aria-label="Mensajes">` |
| `JumpToLatest` | `ChatParts.tsx` | **KEEP_V2** | Sin tocar |
| `Composer` | `ChatParts.tsx` | **RESTYLE_FROM_MAGIC** | Campo redondeado con anillo de foco, enviar circular de 44 px, Enter envía / Mayús+Enter salta línea, tarjeta de respuesta. Envío y adjunto siguen siendo los reales |
| `ChatShell` (lista de salas) | `ChatShell.tsx` | **REBUILD_VISUAL_ONLY** | Filas con marca de sala, título y descripción; activo `brand-soft` |
| `ChatShell` (bandeja privada) | `ChatShell.tsx` | **REBUILD_VISUAL_ONLY** | Antevisión real del último mensaje, «Tú: », hora, no leídos y doble check **sólo** si `receipt === 'read'` |
| `ChatShell` (solicitudes) | `ChatShell.tsx` | **REBUILD_VISUAL_ONLY** | Tarjetas con borde, estado y acciones dentro de la tarjeta |
| `ParticipantsDrawer` | `ParticipantsDrawer.tsx` | **KEEP_V2** | Shell honesto: no hay contrato de participantes |
| `PresenceControls` | `PresenceControls.tsx` | **KEEP_V2** | Controles manuales ya gateados; sin latido falso |
| `MessageReceipts` | `MessageReceipts.tsx` | **KEEP_V2** | Observadores de entrega/lectura reales |
| `PhotoAvatar` dentro del chat | `views.tsx` | **BLOCKED_BACKEND → sustituido** | Su panel de error pintaba un enlace dentro de una fila enlazada (ancla anidada). El chat usa `ChatAvatar`: bytes desenfocados o iniciales |
| Indicador de «escribiendo…» | Magic | **DO_NOT_PORT** | No hay evento de escritura en el contrato |
| Presencia en línea / «Activa» | Magic | **DO_NOT_PORT** | `presence.*` y `realtime.presence` están `available:false` |
| Favoritos, filtros No leídos, caducidad | Magic | **DO_NOT_PORT** | No existen esos campos en `RoomVM` |
| Contadores de sala/participantes | Magic | **DO_NOT_PORT** | Las páginas son limitadas: un contador mentiría |
| Última actividad y «hace X» por sala | Magic | **DO_NOT_PORT** | `RoomVM` no trae último mensaje |
| Banner de normas, contacto temporal | Magic | **DO_NOT_PORT** | Sin operación ni contrato |
| Subida de media, reacciones, stickers | Magic | **DO_NOT_PORT** | Sin capacidad certificada |

**Ninguna pieza `DO_NOT_PORT` dejó rastro en el código**: los tests 1 (textos de Magic), 6 (presencia), 7 (escritura) y 9 (media) fallan si alguna reaparece.

---

## B. Qué se extrajo del prototipo aprobado

Portado (con el contrato como única fuente de datos):

1. **Columna de avatar a la izquierda** y burbuja con el resto del ancho, en lugar del bloque centrado.
2. **Autor y hora fuera de la burbuja**, encima de la primera burbuja del grupo.
3. **Esquina de cola**: `rounded-2xl` con `rounded-br-md` en los propios y `rounded-bl-md` en los ajenos.
4. **Contraste lienzo/superficie**: el hilo vive sobre `bg-canvas` y las burbujas ajenas sobre `bg-surface` con `ring-line`.
5. **Acciones fuera del texto**, alineadas bajo la burbuja, reveladas al pasar el puntero o al recibir foco.
6. **Hora y acuse debajo de la burbuja propia**, con el texto del acuse del contrato.
7. **Separador de día en pastilla centrada**.
8. **Control de secciones segmentado** con pastilla activa.
9. **Encabezado de sala con marca + descripción real** y encabezado privado con la foto desenfocada o iniciales.
10. **Solicitudes como tarjetas** con estado y acciones contenidas.
11. **Composer** con campo redondeado, anillo de foco, enviar circular y Enter para enviar.
12. **Lista con antevisión** del último mensaje real, no leídos y hora.

**Nada de esto trajo datos, estado ni acciones de Magic.** El prototipo sólo aportó forma.

---

## C. Lista de mensajes desde datos reales

- Burbujas desde `MessageVM`: `content`, `createdAt`, `author.authorDisplayName`, `author.authorAvatarPresentation`, `isOwn`, `reply`, `media`, `receipt`.
- **Alineación**: propia a la derecha (`flex-row-reverse`), ajena a la izquierda; medido: propia `rightGap 46`, ajena `leftGap 46` (columna de avatar 36 + hueco 10).
- **Colores medidos**: propia `rgb(23, 98, 240)`; ajena `rgb(255, 255, 255)` sobre lienzo `rgb(246, 247, 251)`.
- **Radios medidos**: propia `16/16/6/16`; ajena `16/16/16/6`.
- **Hora**: `Intl.DateTimeFormat('es-CL')` sobre `createdAt`; propia bajo la burbuja con el acuse; ajena en la línea de autor.
- **Acuse**: `Enviado / Entregado / Leído / Sin confirmación` según `receipt`; `unknown` no se disfraza de «Leído».
- **Respuesta**: cita con autor y antevisión, o «Mensaje no disponible» si el contrato lo marca.
- **Estados del sistema**: las pastillas existentes (`editado`, `eliminado`, `no disponible`, `histórico`) siguen saliendo de `messageNotice`, no de un estado inventado.
- **Sin**: «escribiendo», doble check decorativo, contador de reacciones, miniatura de media, «visto» inventado.

---

## D. Composer: UX del prototipo, operaciones del contrato

- **Escribe y envía** con Enter; **Mayús+Enter** abre línea; no intercepta mientras un IME compone.
- **El envío es una sola llamada** a la operación real del hilo (`ports.invoke('rooms.send' | 'privateChat.send')`), con `clientId`, `clientMutationId` y `replyToMessageId`.
- **Retry** reutiliza los mismos identificadores: comprobado en el test 4.
- **Fallo visible** con `role="alert"` y **borrador conservado**; `BACKEND_NOT_READY` tiene su propio texto.
- **Deshabilitado** sin texto, sólo espacios, con la operación sin certificar o con el hilo cerrado (`canSend` del contrato).
- **Adjuntar imagen** sigue deshabilitado y descrito («Adjuntar imágenes no está disponible todavía.»).
- **Emoji**: Unicode en el caret; el payload no cambia.

---

## E. Privacidad de la foto

- El avatar del chat pide **sólo** `photo.readBlurred` con `presentationHandle` y `photoVersion` del contrato.
- **Nunca** `photo.readOriginal`; **nunca** `filter: blur` sobre una imagen nítida; **nunca** `backdrop-blur` en la superficie de chat.
- Sin bytes (cargando, error, o sin presentación) → **iniciales decorativas**, nunca un panel de error dentro de una burbuja o de una fila navegable.
- El `blob:` local se revoca al desmontar o al cambiar de versión.
- El test 5 verifica las dos cosas: la operación pedida en tiempo de ejecución y la ausencia de blur/original en el código.

**Defecto encontrado y cerrado de paso:** el `PhotoAvatar` genérico, al fallar la lectura, pintaba un panel con un botón‑enlace dentro de la fila enlazada de conversaciones y de solicitudes. Eso producía `<a>` anidados y el error de hidratación «In HTML, <a> cannot be a descendant of <a>». En el chat se sustituyó por `ChatAvatar`; `PersonRow` acepta ahora un `avatar` opcional. El resto de usos de `PhotoAvatar` en la app no cambian.

---

## F. Presencia

- La presencia **no se activa ni se dibuja** para fines visuales.
- Sin certificar, `PresenceControls` muestra el estado pendiente honesto y **no** pinta botón; medido en la ruta con `deny=presence.join,presence.heartbeat,presence.leave,realtime.presence`.
- El aviso de error de stream (`Presencia no disponible`) **sólo** aparece si la presencia está certificada; así no se dicen dos cosas distintas sobre lo mismo (desvío declarado, §Desvíos).
- **Cero** insignias «Activa», puntos verdes o «En línea» en las 12 capturas: `presenceDot=false`, `activa=false`, `enLinea=false`.

---

## G. Contrato real de salas

- Sólo las salas que devuelve `rooms.list`; sin salas, usuarios ni actividad inventados.
- Título y descripción reales; si el contrato no trae descripción, el hueco queda **vacío**, no relleno.
- Sin favoritos, sin orden inventado por «última actividad», sin contadores de participantes.
- Sala vacía: «La sala está tranquila ahora» + «Rompe el hielo: cuenta qué te trae por aquí.» (copy de estado vacío, no dato).
- La lista de solicitudes usa `requests.list` con su `direction`; el estado sale de `status`, no de un color inventado.

---

## H. Responsive (medido, no supuesto)

12 capturas = 6 rutas × {390×844, 1280×800}. Rutas: `/chat/salas`, `/chat/salas/r0`, `/chat/privados/t0`, `/chat/solicitudes`, sala con avisos del sistema, sala con presencia denegada.

| Medición | 390×844 | 1280×800 |
|---|---|---|
| Composer | `775..844` de `844` (pegado al fondo) | `731..800` de `800` |
| Overflow horizontal | **0 px** en las 6 rutas | **0 px** en las 6 rutas |
| Errores de consola | **0** | **0** |
| `h1` por ruta | **1** | **1** |
| Acciones en reposo | **1** (visibles: no hay hover) | **0** → **1** al hover |
| Acciones al recibir foco | visibles | visibles en el mismo frame |
| Overlay de Vite | NO | NO |

- El hilo móvil es una columna `fixed inset-0 h-[100dvh]` con scroller propio; en escritorio comparte marco de dos columnas.
- El composer respeta `pb-safe` y sigue al teclado mediante `visualViewport` (código previo, intacto).
- Sin scroll horizontal en ninguna captura: las burbujas usan `max-w-[78%]`, `break-words` y `whitespace-pre-line`.

---

## I. Accesibilidad

- **Semántica de lista**: `ul[aria-label="Mensajes"]` con `li` por mensaje, `tabIndex=-1` como destino de salto.
- **Encabezados**: un solo `h1` por ruta (título del hilo o `sr-only` en la lista); la lista lateral usa `h2`.
- **Foco visible**: los 10 saltos de Tab de cada ruta midieron `outline` o `box-shadow`; **ninguno** quedó por debajo de opacidad 1 tras el foco.
- **Navegación**: `nav[aria-label="Secciones de chat"]` con enlaces y `aria-current="page"`; **sin** roles de tab falsos.
- **Composer**: `label` «Mensaje», `aria-describedby` con la pista de teclado y, si falla, el error delante; `aria-invalid` al fallar; botón «Enviar» con nombre accesible y deshabilitado cuando corresponde.
- **Avisos**: las notificaciones del sistema llevan «Aviso del sistema:» en `sr-only`; el contador de mensajes nuevos vive en una región `aria-live` aparte, para no convertir el botón «Bajar al final» en un anuncio ruidoso.
- **Acciones reveladas**: con puntero fino se muestran al hover/foco; con puntero grueso (móvil) están visibles siempre, y «Responder» sigue siendo un botón con etiqueta, no sólo un gesto.

---

## J. Honestidad de cada elemento

| Elemento | Clasificación | Nota |
|---|---|---|
| Texto, hora, autoría, respuesta, acuse | **REAL_BACKEND** | Vienen de `MessageVM` vía `ports` |
| Estados del sistema (editado, no disponible) | **REAL_BACKEND** | Derivados de campos del contrato |
| Lista de salas, descripción, activo | **REAL_BACKEND** | `rooms.list` |
| Bandeja privada, antevisión, no leídos, check | **REAL_BACKEND** | `privateChat.list` + `receipt` |
| Solicitudes y su estado | **REAL_BACKEND** | `requests.list` |
| Envío de mensaje | **REAL_BACKEND** | `rooms.send` / `privateChat.send` |
| Enviar / adjuntar deshabilitados | **REAL_FRONTEND** | Estado derivado de capacidad y del texto |
| Botón circular, anillos, esquinas, pastillas | **VISUAL_ONLY** | Forma del prototipo |
| Marca de sala (icono `#`) | **VISUAL_ONLY** | El contrato no tiene icono de sala |
| Avatar: foto desenfocada | **BLOCKED** en el arnés | Sin puente de sesión la lectura devuelve `AUTH_REQUIRED`; se pintan iniciales |
| Avatar: iniciales | **REAL_FRONTEND** | Recurso de respaldo del sistema visual |
| Presencia | **HIDDEN** | Sin certificar; sólo el aviso honesto |
| Participantes | **HIDDEN** | Shell vacío; no hay contrato |
| Media, reacciones, escritura | **HIDDEN** | Sin capacidad; no se ofrecen |

---

## K. Pruebas, build y evidencia

### K.1 Las 13 pruebas

`src/test/chat-magic-visual-port.test.tsx` — **13/13**:

| # | Prueba | Qué fija |
|---|---|---|
| 1 | El hilo se dibuja con datos V2 | texto, autoría y ausencia de textos de Magic |
| 2 | El composer sólo habla con la operación real | una interacción = una llamada con el payload exacto |
| 3 | El envío se apaga según el estado real | vacío, espacios, operación apagada |
| 4 | El fallo real se ve y el borrador sobrevive | `role=alert`, texto conservado, ids reutilizados |
| 5 | Privacidad de la foto | sólo `readBlurred`; sin `readOriginal`; sin `filter: blur` ni `blur-*` |
| 6a | Sin certificar, la presencia se anuncia | aviso honesto, sin botón, sin punto |
| 6b | El avatar del chat no recibe el punto de presencia | sin «En línea» |
| 7 | Nada de «escribiendo…» | ni en el DOM ni en el código |
| 8 | Acuses desde `receipt` | los 4 textos; sin doble check decorativo |
| 9 | Nada de media falsa | hueco honesto, adjunto deshabilitado |
| 10 | Invariantes de layout | columna fija, scroller, composer anclado |
| 11a | Semántica, foco y navegación | lista, `h1` enfocado, `aria-current` |
| 11b | Etiqueta, pista y error del composer | `aria-describedby` en ambos estados |

Los puntos 12 (**build**) y 13 (**suite completa**) se ejecutan como comandos y quedan abajo.

### K.2 Comandos ejecutados

```
./node_modules/.bin/tsgo.exe --noEmit                       → exit 0
node node_modules/vitest/vitest.mjs run src/test/chat-magic-visual-port.test.tsx
                                                            → 13/13
node node_modules/vitest/vitest.mjs run                     → 738/738 · 59 archivos · 0 FAIL
node node_modules/vite/bin/vite.js build                    → exit 0
```

**Nota de alcance de la suite:** al empezar esta puerta la línea base era **688/688 · 57 archivos**. Este gate añade **13 pruebas en 1 archivo** (701/701 · 58 al terminar el port). La corrida final de **738/738 · 59 archivos** incluye además **37 pruebas de otro frente (asistente)** que se estaban escribiendo en paralelo en el mismo árbol entre las 16:59 y las 17:07; se ejecutaron enteras y pasan. `tsgo` también pasó por un estado transitorio con errores en `src/server/assistant/*` mientras ese frente estaba a medias; en la corrida final está limpio y ninguno de esos errores tocaba archivos de este gate.### K.3 Evidencia

`evidence/chat-visual-port-r1/`:

- `port.mjs` — captura CDP contra el **dev server real** sobre el arnés `/__review` (router y componentes reales, sesión `eligible`).
- `port.json` — todas las mediciones de las 12 capturas.
- 12 PNG: `{d1280,m390}-{salas,sala-hilo,privado-hilo,solicitudes,sala-avisos,sala-presencia-off}.png`.

La evidencia se tomó con `Emulation.setTouchEmulationEnabled` sólo en el viewport móvil (para que `hover: none` sea real) y descartando el aviso global de notificaciones, que es del shell y tapaba el composer en la captura.

---

## Desvíos declarados

1. **Avatar de chat = `ChatAvatar`**, no `PhotoAvatar`. Objetivo: que un fallo de lectura de foto no pinte un panel de error (con su propio enlace) dentro de una burbuja o de una fila navegable. Efecto colateral corregido: se elimina el ancla anidada y el aviso de hidratación.
2. **`PersonRow` acepta `avatar` opcional.** Cambio de una línea; por defecto sigue usando `PhotoAvatar`, así que ninguna otra pantalla cambia.
3. **Acciones reveladas con `@media (hover: hover)`.** El prototipo las oculta siempre; aquí se ocultan sólo donde hay puntero fino, para que un tablet táctil no esconda controles que no puede descubrir. **Sin fundido**: con transición, el botón que recibía foco se medía a opacidad 0 durante 150 ms.
4. **Un solo aviso de presencia.** El `FormAlert` «Presencia no disponible» se muestra sólo si `presence.join` está certificada. Sin certificar, la frase honesta de `PresenceControls` es la única.
5. **Copy de sala vacía** («La sala está tranquila ahora…») es copy de estado vacío, no un dato del backend.
6. **El arnés no firma fotos**: `attachPhotoRuntimePorts` no se sustituye y no hay puente de sesión, así que en `/__review` las fotos desenfocadas devuelven `AUTH_REQUIRED` y se ven iniciales. Es una limitación conocida del arnés, no del producto: en sesión real la lectura desenfocada es la primera operación `CERTIFIED_AVAILABLE`.

## Lo que esta puerta NO hizo

- No tocó `src/contracts/`, `capabilities.json`, `src/v2/ports`, `runtime.tsx` ni adaptadores.
- No activó presencia, media, reacciones, participantes ni escritura.
- No usó SQL, no mutó backend, no desplegó nada.

**STOP.**
