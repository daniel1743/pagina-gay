# V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PREP_R2

**Modo:** `FRONTEND_PREP_ONLY / NO_BACKEND / NO_SQL / NO_PRODUCTION`
**Fecha:** 2026-10-27
**Entradas:** `MAGIC_CHAT_PROTOTYPE_APPROVED_WITH_ADJUSTMENTS` · `V2_CHAT_MAGIC_TO_V2_CAPABILITY_VERIFICATION_READY`
**Referencia:** ZIP `153402f9-…`, extraído **solo** en `%TEMP%\magic-chat-r2-audit` (fuera del repo, eliminado al cerrar).
**Par de documentos:** `V2_CHAT_MAGIC_COMPONENT_PORT_MAP_R2.md` · `V2_CHAT_FRONTEND_BACKEND_DEPENDENCY_MAP_R2.md`

**No se implementó nada. No se tocó `v2-integration/approved`. No hay backend, SQL ni Producción.**

---

## 0. Resumen

El prototipo está aprobado con ajustes y la verificación de capacidades ya separó lo real de lo simulado. Esta ronda responde una sola pregunta: **¿qué parte del prototipo se puede llevar al frontend V2 sin mentir?**

Respuesta, pieza por pieza:

| Clase | Piezas |
|---|---:|
| `PORT_DIRECT` | 5 |
| `ADAPT` | 12 |
| `WAIT_BACKEND` | 2 |
| `DROP` | 0 en las 20 piezas mapeadas · 7 en la lista de descartes |
| `OWNER_DECISION` | 1 |

**17 de 20 piezas se pueden preparar ya.** Dos esperan backend (participantes e imagen/lightbox) y una espera decisión del owner (stickers). En paralelo, siete comportamientos internos del prototipo se descartan de forma permanente y no entran en ninguna fase.

La regla que ordena todo: **la UI puede existir antes que el dato, pero no puede fingir que el dato existe.** Un panel vacío con copy honesto es aceptable; un contador inventado no.

---

## 1. Mapeo componente a componente

Detalle de archivos, qué se conserva, qué se descarta y destino exacto en `V2_CHAT_MAGIC_COMPONENT_PORT_MAP_R2.md`. Aquí, la decisión y su razón en una línea.

| # | Pieza | Magic | Clase | Razón |
|---|---|---|---|---|
| 1 | Salas | `RoomList.tsx` | `ADAPT` | La fila y el ritmo sirven; el preview de último mensaje y el icono no existen en `RoomVM`. |
| 2 | Privados | `ConversationList.tsx` | `ADAPT` | `ConversationVM` sostiene nombre, último mensaje y no leídos; faltan favoritos y el avatar es por handle. |
| 3 | Solicitudes | `RequestsList.tsx` | `ADAPT` | `PrivateRequestVM` cubre estados y expiración; `origin` y reenvío no existen. |
| 4 | Room thread | `RoomThread.tsx` | `ADAPT` | Estructura y estados vacíos portables; la línea de presencia y el respondedor son mock. |
| 5 | Private thread | `PrivateThread.tsx` | `ADAPT` | Intro y cabecera portables sin edad ni badges; la contraparte eliminada no está modelada. |
| 6 | Headers | `RoomThread`/`PrivateThread` headers | `ADAPT` | V2 tiene `ThreadHeader` mínimo: hay que añadir slot de subtítulo y acciones, no rehacerlo. |
| 7 | Message bubble | `MessageBubble.tsx` | `ADAPT` | Radios, agrupación y meta son portables; reacciones, media, sticker y contacto no. |
| 8 | Grouping | `MessageList.tsx:60-64` | `PORT_DIRECT` | Algoritmo puro de cortes por autor/día/moderación; se extrae a helper testeable. |
| 9 | Reply preview | `MessageBubble.tsx:135-149` + composer strip | `PORT_DIRECT` | `MessageVM.reply` ya trae autor, preview y `unavailable`. |
| 10 | Swipe-to-reply | `MessageBubble.tsx:252-270` | `PORT_DIRECT` | El gesto no toca datos; se reimplementa sin `framer-motion`. |
| 11 | Composer | `ChatComposer.tsx` | `ADAPT` | Se conserva el layout; se injerta en el `Composer` real de V2 con sus ids estables. |
| 12 | Emoji | `EmojiPanel.tsx` | `PORT_DIRECT` | Inserta texto en el contenido; no depende de contrato. |
| 13 | Stickers Chactivo | `Sticker.tsx` + `data/stickers.ts` | `OWNER_DECISION` | No hay representación contractual; el picker puede existir, el envío no. |
| 14 | Menus | `MessageActions.tsx` | `ADAPT` | Estructura del sheet portable; acciones recortadas a las que existen. |
| 15 | Profile / report / block | `ReportWizard.tsx`, `BlockDialogs.tsx` | `ADAPT` | Reusar `safety.report`/`safety.block`; portar copy y flujo, no el simulador. |
| 16 | Participants panel | `ParticipantsList.tsx`, `ThreadInfoPanel.tsx` | `WAIT_BACKEND` | No hay operación de participantes y presencia no puede sustituirla. |
| 17 | System notices | `ChatNotice.tsx` | `PORT_DIRECT` | Componente puro; útil para normas, presencia no disponible y offline. |
| 18 | Image shell / lightbox | `ImageLightbox.tsx` + image bubble | `WAIT_BACKEND` | Sin puertos de media, cualquier imagen es un placeholder. |
| 19 | Empty/loading/error/offline | `StatePanel`, `Skeleton`, `usePageData` | `ADAPT` | Los paneles sirven; el interruptor de prototipo se sustituye por `ResourceView`. Offline queda pendiente de D7. |
| 20 | Mobile/desktop shell | `pages/Chat.tsx:77-103`, `AppShell.tsx` | `ADAPT` | El multi-panel es portable; exige reestructurar rutas y **no** copiar `role="tablist"` en navegación. |

### 1.1 Descartes permanentes (no entran en ninguna fase)

| Pieza | Archivo | Por qué |
|---|---|---|
| Temporizadores de entrega/lectura | `useChatStore.ts:45-48` | Recibos falsos. |
| Respondedor automático | `useChatStore.ts:51` | Conversaciones falsas. |
| Autoridad de identidad | `data/chatIdentity.ts` | Rol/disponibilidad/`photoShared` inventados. |
| Desenfoque por CSS | `ChatAvatar.tsx:20,41` | El original sigue en el DOM. |
| Subida simulada | `useMediaUpload.ts:58-79` | Contador + object URL, no hay subida. |
| Indicador de escritura | `MessageBubble.tsx:355-364` | El `Stream` de V2 no tiene evento de typing. |
| Edad junto al nombre | `PrivateThread.tsx:41` y 3 sitios más | `NEEDS_ADJUSTMENT`; el chat no depende de edad numérica. |

---

## 2. Implementable ya sin mentir

### 2.1 Entra en la preparación

- **Shell y layout:** multi-panel de escritorio, hilo a pantalla completa en móvil, safe-area, alturas `100dvh`.
- **Responsive:** 320 / 390 / 430 / 1280 / 1440 con las mismas reglas.
- **Agrupación visual:** cortes por autor y por día, radios por posición en el grupo.
- **Reply UI:** cita en burbuja + tira en el compositor + cancelar.
- **Swipe:** gesto horizontal con `touch-action: pan-y`, umbral, cancelación vertical, reduced motion.
- **Composer:** campo único autoajustable, envío deshabilitado, Enter solo con puntero fino, `enterKeyHint`.
- **Emoji:** panel de 48, inserción en el caret.
- **Menús:** sheet de acciones con las acciones que existen, `Esc`, foco devuelto, `inert` de fondo.
- **Notices:** aviso de una línea expandible y descartable.
- **Participants drawer:** **solo el cajón** y su estado vacío honesto. Sin datos, sin invitar.
- **A11y:** foco, `aria-current` en navegación, nombres accesibles, contraste, `role="status"` para avisos.
- **Teclado:** Enter/Shift+Enter, `Esc` cierra sheets, tabulador no escapa del modal.
- **Reduced motion:** sin `animate-bounce`, sin desplazamientos inerciales, sin `layoutId`.
- **Estados:** `loading` → esqueleto, `error` → `StatePanel` con reintento, `empty` → copy propio, fail-closed → control inoperable con motivo.

### 2.2 No entra

| Capacidad | Qué se hace en su lugar |
|---|---|
| Reacciones reales | No se renderiza la fila. El botón de reaccionar no aparece hasta B2. |
| Media real | No hay botón de imagen ni de cámara. La burbuja nunca muestra un placeholder que parezca foto. |
| Rol / disponibilidad reales | No se renderizan badges. |
| `photoShared` local | Prohibido. Solo `PhotoPresentation`. |
| Compartir contacto | No se renderiza la opción. |
| Edad | No se renderiza en ninguna superficie. |
| Stickers (envío) | Picker visible solo si el owner aprueba; enviar deshabilitado con copy honesto. |
| Participantes (datos) | El cajón existe; contenido = estado vacío honesto; invitar deshabilitado. |

### 2.3 Reglas de "no mocks nuevos"

1. **Ningún fixture nuevo fuera de `src/review/`.** Si una pantalla necesita datos para verse, va al harness `/__review`, no al árbol de producción.
2. **Ningún `setTimeout` que fabrique un estado de dominio.** Los timeouts solo pueden cerrar un menú o animar una transición.
3. **Ningún contador, badge o recibo calculado desde el cliente** salvo que derive de un campo real del VM.
4. **Ningún control que "funcione" en local.** Si la operación está `available: false`, el control se deshabilita y dice por qué.
5. **Ningún texto que prometa lo que no hay.** "Enviar aún no está habilitado" es correcto; "Enviando…" sobre un mock no lo es.
6. **Ningún `TODO` silencioso.** Lo pendiente se marca con la clase y el bloqueo (`WAIT_BACKEND:B2`), no con un comentario optimista.

---

## 3. Touchpoints de contrato

La tabla completa `UI_SURFACE | CURRENT_V2_SOURCE | REQUIRED_FIELD/OP | READY? | BLOCKED_BY` está en `V2_CHAT_FRONTEND_BACKEND_DEPENDENCY_MAP_R2.md` (36 superficies).

Resumen por entidad:

| Entidad | Superficies que dependen de ella | Estado |
|---|---|---|
| `MessageVM` | burbuja, cita, recibos, acciones, agrupación, timestamps | `READY` para lo visual; `PARTIAL` por reacciones/moderation/media |
| `ProfileVM` / `PersonVM` | cabeceras, intro de privado, fila de solicitud, panel de contexto | `PARTIAL`: sin edad, rol ni disponibilidad |
| `AuthorVM` | nombre y avatar de cada burbuja, "ver perfil", "invitar a privado" | `PARTIAL`: avatar por handle; sin rol |
| `replyToMessageId` | cita + compositor | `READY` |
| `mediaObjectId` | botón de imagen del compositor | `NO`: no hay op de media |
| `PhotoPresentation` | todo avatar de persona | `READY` como contrato; `PARTIAL` como adherencia (V2 ya lo usa en `PhotoAvatar`) |
| Puertos de sala | lista, hilo, composer, participantes, normas | `PARTIAL`: sin participantes, normas ni preview |
| Puertos de privado | bandeja, hilo, recibos | `PARTIAL`: sin favoritos ni lectura agregada |

---

## 4. Plan de integración

Cinco fases. Cada una tiene criterio de entrada, alcance cerrado y criterio de salida. **Ninguna fase modifica `src/contracts/`, `src/v2/*`, `capabilities.json`, SQL ni Producción.**

### FASE 1 — Shell, layout, móvil, responsive

**Entrada:** aprobación del owner (ya declarada) + respuestas a D7 y D9.
**Alcance:** piezas 1, 2, 3, 4, 5, 6, 19, 20.
**Trabajo:**
- Multi-panel de escritorio: lista `340–380 px` + hilo + slot de contexto vacío.
- Hilo full-screen en móvil con `100dvh` y safe-area.
- Cabeceras con subtítulo y acciones; título real de sala.
- Estados `loading` / `error` / `empty` sobre `ResourceView`.
- Filas de salas, privados y solicitudes con el ritmo del prototipo.
- Navegación con `nav` + `aria-current` (nunca `tablist`).

**Salida:** las tres secciones y sus hilos se ven como el prototipo en los cinco anchos, con datos reales o fail-closed. Ninguna acción nueva habilitada.

### FASE 2 — Agrupación, reply, swipe, menús, composer

**Entrada:** FASE 1 cerrada.
**Alcance:** piezas 7, 8, 9, 10, 11, 14, 15, 17.
**Trabajo:**
- Helper puro `groupMessages()` + tests.
- Burbuja con radios por grupo, hora dentro (sala) / meta debajo (privado).
- Cita en burbuja y en compositor; `unavailable` con copy.
- Swipe con pointer events, umbral 52–56 (D9), `touch-action: pan-y`, reduced motion.
- Sheet de acciones con: responder, copiar, ver perfil, reportar, bloquear. Sin reacciones ni eliminar.
- Composer V2 con el layout del prototipo, conservando `clientId`/`clientMutationId` y draft.
- Aviso de normas **solo si** existe el dato; si no, no se muestra el aviso.

**Salida:** paridad de interacción en móvil y escritorio; `a11y-primitives` y `chat-reply` verdes.

### FASE 3 — Emoji, stickers, notices, participantes

**Entrada:** FASE 2 cerrada + D1 y D4 resueltas.
**Alcance:** piezas 12, 13, 16, 17.
**Trabajo:**
- Panel de emojis con inserción en caret.
- Picker de stickers **solo si D4 = sí**. Si no, no se construye. Con D4 = sí pero sin contrato, el picker se muestra y el envío queda deshabilitado con copy honesto.
- Cajón de participantes: estructura, foco, `Esc`, estado vacío honesto, acción de invitar deshabilitada.
- Notices reutilizables: presencia no disponible, normas (si hay dato), offline (si D7).

**Salida:** nada de esta fase envía datos que no existan. El cajón abre y cierra correctamente con contenido vacío.

### FASE 4 — Hooks pendientes de backend

**Entrada:** B1–B7 con certificación, según lo que el owner haya aprobado.
**Alcance:** piezas 16 y 18 completas; reacciones, media, participantes reales, recibos reales.
**Trabajo:** conectar lo que el manifiesto marque `CERTIFIED_AVAILABLE`. Lo que no, se queda inoperable.
**Salida:** cada capacidad integrada tiene evidencia; ninguna queda a medias.

### FASE 5 — Certificación completa

**Entrada:** FASE 4 cerrada.
**Trabajo:** matriz de anchos, gates J1–J5, estados reales, evidencia archivada, `bun run test` sin filtros, revisión de que no entró ningún archivo del prototipo.
**Salida:** chat V2 certificado, con fail-closed intacto en todo lo no certificado.

### 4.1 Dependencias entre fases

```
FASE 1 ──► FASE 2 ──► FASE 3 ──► FASE 5
                         │
                         └──► FASE 4 ──► FASE 5
```

FASE 3 no bloquea a FASE 4, pero FASE 4 sí puede invalidar parte de FASE 3 (si D4 se rechaza, el picker se retira). Por eso D4 se responde antes de FASE 3.

---

## 5. Guardarraíles

| Regla | Verificación |
|---|---|
| Nada de `framer-motion` | `grep -r framer-motion src/` vacío |
| Nada de `sonner` | `grep -r sonner src/` vacío |
| Nada de `react-router-dom` | `grep -r react-router-dom src/` vacío |
| Nada de fixtures | ningún import desde `src/review/` en `src/routes` o `src/components` |
| Nada de contratos tocados | `git diff --stat src/contracts src/v2` vacío |
| Nada de hardcode de límites | límites desde `app.getRules` |
| Nada de avatar por URL | ninguna `<img src>` con dato de persona |
| Nada de `filter: blur` | `grep -r "filter:.*blur" src/` vacío |

---

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| El multi-panel obliga a reestructurar rutas y puede romper `route-coverage` | FASE 1 incluye actualizar el test en el mismo cambio |
| El swipe compite con el scroll vertical | `touch-action: pan-y` + `dragDirectionLock` equivalente + prueba en dispositivo |
| El sheet de acciones puede romper el foco como el de Magic | Usar `Modal` de V2 con `inert` y retorno; probar con teclado |
| El picker de stickers puede parecer habilitado | Envío deshabilitado + copy; si D4 = no, no se construye |
| El cajón de participantes vacío puede leerse como error | Copy explícito: "La lista de personas no está disponible todavía" |
| La tentación de "rellenar" con datos locales | Regla §2.3 y revisión de imports |

---

## 7. Veredicto

```
V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PREP_R2_READY
```

- 20 piezas mapeadas con una de las cinco clases.
- 5 `PORT_DIRECT`, 12 `ADAPT`, 2 `WAIT_BACKEND`, 1 `OWNER_DECISION`, 0 `DROP` en el mapa; 7 descartes permanentes documentados aparte.
- 36 superficies con su touchpoint de contrato.
- Plan de 5 fases con entrada, alcance y salida.
- Sin implementación, sin backend, sin SQL, sin Producción.

**Me detengo aquí.** La FASE 1 no empieza hasta que el owner lo pida explícitamente.
