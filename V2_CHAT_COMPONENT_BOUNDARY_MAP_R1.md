# V2 · Mapa de límites por componente del chat (R1)

**Modo:** `READ_ONLY / DESIGN_ONLY / PREPARATION_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`
**Base:** `v2-integration/approved` · contrato `2.0.0-design.2`
**Documento hermano:** `V2_CHAT_MAGIC_PATTERNS_INTEGRATION_PREP_R1.md`

> **Nada de lo aquí descrito está implementado.** El mapa clasifica cada pieza del chat actual y
> cada elemento del objetivo para saber **qué se puede tocar, qué no y quién lo autoriza** cuando
> llegue el prototipo aprobado.
>
> Sin backend, sin contratos, sin SQL, sin Supabase, sin Production, sin deploy, sin commit.

---

## 1 · Reglas de engagement

1. **El contrato no se toca desde una integración visual.** `src/contracts/**` es de ingeniería
   (`AGENTS.md`). Una integración de Magic Patterns no puede añadir campos, operaciones ni eventos.
2. **Los datos no se simulan.** Ninguna pieza puede inventar contadores, participantes, reacciones
   ni fechas. Si el puerto no está, se muestra el estado honesto que ya existe.
3. **Los tokens son únicos.** Sólo `src/styles.css`. Un color nuevo es una decisión, no un detalle.
4. **El fail-closed es intocable.** `gatePorts(createUnavailablePorts())` y las capacidades
   `available: false` no se relajan para que un prototipo «se vea completo».
5. **La identidad va por handle.** Fotos y medios se resuelven por puerto y Blob URL; nunca por URL
   directa.
6. **Una pieza del prototipo se integra contra una superficie, no contra una pantalla entera.**
   Así el cambio es reversible.

---

## 2 · Clases de límite

| Clase | Qué permite | Qué prohíbe | Autoriza |
|---|---|---|---|
| **`VISUAL_ONLY`** | Marcado, clases, tokens, jerarquía, tamaños, iconografía, espaciado | Cambiar datos, puertos, comportamiento, rutas | Frontend |
| **`INTERACTION_LOCAL`** | Estado de cliente, gestos, teclado, portapapeles, agrupación derivada, foco | Añadir operaciones de puerto, persistir en servidor | Frontend, con pruebas |
| **`CONTRACT_DEPENDENT`** | Nada hasta que cambie el contrato | Tocar `src/contracts/**` desde la integración | Ingeniería |
| **`BACKEND_DEPENDENT`** | Renderizar el estado honesto (`pending`, error real) | Mostrar la acción como operable, inventar datos | Backend + capacidad certificada |

**Regla de precedencia:** si una pieza es a la vez `VISUAL_ONLY` y `BACKEND_DEPENDENT`, se puede
integrar el hueco y el estado honesto, **no** el contenido real. La entrega no se declara completa
hasta que el backend certifique.

---

## 3 · Inventario de piezas actuales

| Pieza | Archivo | Exporta / contiene | Clase | Se puede tocar | No se puede tocar | Consumidores | Pruebas |
|---|---|---|---|---|---|---|---|
| Pestañas | `ChatParts.tsx:11-32` | `ChatTabs`, `TABS` | `VISUAL_ONLY` | Estilo, orden, iconos, `aria-current` | Rutas destino, número de pestañas sin owner | 3 rutas de lista | — |
| Cabecera | `ChatParts.tsx:34-41` | `ThreadHeader` | `VISUAL_ONLY` | Altura, tipografía, acciones | Botón «Volver» y su `aria-label`; `pt-safe`/`z-nav` | 2 hilos | — |
| Burbuja | `ChatParts.tsx:43-57` | `MessageBubble` | `VISUAL_ONLY` + `INTERACTION_LOCAL` | Layout, agrupación, avatar, menú, swipe | Datos que no existen (reacciones, insignias), recibo inventado | 2 hilos vía `MessageReceipts`/lista | — |
| Composer | `ChatParts.tsx:60-93` | `Composer` | `INTERACTION_LOCAL` | Layout, emoji, safe-area, atajos | Invariantes de §7 | 2 hilos | `chat-reply` |
| Recibos | `MessageReceipts.tsx:10-40` | `MessageReceipts` | `INTERACTION_LOCAL` + `BACKEND_DEPENDENT` | Presentación del error, reintento | Umbral 0.75, `visibilityState`, ids únicos | 1 hilo | — |
| Avatar | `views.tsx:42-44` | `PhotoAvatar` | `VISUAL_ONLY` + `BACKEND_DEPENDENT` | Tamaño, presencia, fallback | Resolver bytes sin puerto | 4 rutas | `presentation-flows` |
| Desenfoque | `PhotoPresentation.tsx:11-18` | `BlurredAvatar`, `useBlobUrl` | `BACKEND_DEPENDENT` | Nada de datos | Revocación de Blob, identidad con scope | `views`, `ahora`, `perfil`, `personas` | `presentation-flows` |
| Original | `PhotoPresentation.tsx:30-55` | `PhotoControls`, `Original` | `BACKEND_DEPENDENT` | Copy, layout | Condiciones de montaje | Perfil de miembro | `presentation-flows` |
| Presencia | `PresenceControls.tsx:12-37` | `PresenceControls` | `BACKEND_DEPENDENT` | Copy, orden | Heartbeat automático, TTL inventado | Hilo de sala | — |
| Avatar base | `ui/Avatar.tsx:39-70` | `Avatar` | `VISUAL_ONLY` | Estilo, tamaños | Iniciales con `name`, punto de presencia | Shell, avatares | `a11y` indirecto |
| Shell | `layout/AppShell.tsx` | `NAV`, `activeNav`, `inThread` | `VISUAL_ONLY` de shell | Estilo, iconos | Ocultar barra en hilo, rutas de nav | Toda la app | `route-coverage` |
| Estados | `ResourceView.tsx:8-64` | `failureView`, `ResourceView` | `VISUAL_ONLY` | Copy, iconos | Mapeo `BACKEND_NOT_READY` → pending; «error nunca es vacío» | Toda la app | `resource-state-integrity` |
| Lista de salas | `chat/salas/index.tsx` | ruta | `VISUAL_ONLY` | Filas, icono | `rooms.list`, `WithRules` | — | `route-coverage` |
| Hilo de sala | `chat/salas/$threadId.tsx` | ruta | `VISUAL_ONLY` + `INTERACTION_LOCAL` | Burbujas, cabecera | `mediaObjectId: null` hasta contrato; scope de la cita | — | — |
| Bandeja | `chat/privados/index.tsx` | ruta | `VISUAL_ONLY` | Fila, contador | `privateChat.list`, `unreadCount` del servidor | — | — |
| Hilo privado | `chat/privados/$threadId.tsx` | ruta | `VISUAL_ONLY` + `INTERACTION_LOCAL` | Burbujas, cabecera | `privateChat.open` como autorización; `mediaObjectId: null` | — | `chat-reply` |
| Solicitudes | `chat/solicitudes.tsx` | ruta | `VISUAL_ONLY` | Filas, badge | `RequestActions`, estados del contrato | — | `request-actions` |
| Contrato | `contracts/*` | modelos, puertos, capacidades | **`CONTRACT_DEPENDENT`** | Nada desde la integración | Todo: semántica de ingeniería | Toda la app | `contracts`, `design2-contract` |
| Streams | `v2/streams.ts`, `v2/availability.ts` | mapeo y gate | `CONTRACT_DEPENDENT` | Nada sin ingeniería | Gate de `realtime.*` | `useOp`, `useStream` | `streams`, `stream-mapping` |

---

## 4 · Mapa por elemento del objetivo

Leyenda de **bloqueo**: `—` (nada), `CONTRATO`, `BACKEND`, `OWNER`.

| Elemento | Dónde se monta | Clase | Fuente de dato | Bloqueo | Riesgo si se improvisa |
|---|---|---|---|---|---|
| Avatar por autor (salas) | `MessageBubble` | `VISUAL_ONLY` | `MessageVM.author.authorAvatarPresentation` | BACKEND (bytes) | Usar URL cruda: fuga |
| Avatar desenfocado | `BlurredAvatar` | reutilización | `PhotoPresentation` | BACKEND | `filter: blur()`: falso |
| Nombre por autor | `MessageBubble` | `VISUAL_ONLY` | `authorDisplayName` | — | — |
| Agrupar consecutivos | lista del hilo | `INTERACTION_LOCAL` | `authorProfileId`, `createdAt` | — | Agrupar por nombre: fusiona personas |
| No repetir identidad | `MessageBubble` | `INTERACTION_LOCAL` | misma agrupación | — | Ocultar la cita o el recibo |
| Insignia de rol | junto al nombre | `CONTRACT_DEPENDENT` | **no existe** | CONTRATO + Agent 2 | Inventar rol desde la foto |
| Insignia de disponibilidad | junto al nombre | `CONTRACT_DEPENDENT` | **no existe** | CONTRATO + BACKEND | «Ahora» desde `presence` |
| Punto de presencia 1:1 | bandeja | `VISUAL_ONLY` | `counterparty.presence` | — | — |
| Punto de presencia en sala | burbuja | `CONTRACT_DEPENDENT` | sin lista de participantes | CONTRATO | Simular conectados |
| Swipe para responder | burbuja recibida | `INTERACTION_LOCAL` | `replyToMessageId` | — | Botón primario (contra owner) |
| Menú capa 1: reacciones | menú | `CONTRACT_DEPENDENT` | **no existe** | CONTRATO + BACKEND | Reutilizar `opin.setReaction` |
| Menú capa 2: Ver perfil | menú | `INTERACTION_LOCAL` | `canOpenAuthorProfile` + `authorProfileId` | — | Enlazar sin permiso |
| Menú capa 2: Copiar | menú | `INTERACTION_LOCAL` | `content` | — | Copiar contenido ausente |
| Menú capa 2: Reportar | menú | `VISUAL_ONLY` | `canReport` + `safety.report` | BACKEND | Ocultar el recibo real |
| Menú capa 2: Bloquear | menú | `BACKEND_DEPENDENT` | `safety.block` | BACKEND | Mostrarlo operable |
| Reacciones visibles | burbuja | `CONTRACT_DEPENDENT` | **no existe** | CONTRATO + BACKEND | Contadores inventados |
| Enviar foto | composer | `CONTRACT_DEPENDENT` | **sin operación** | CONTRATO + BACKEND | Subida directa a Storage |
| Ver foto | burbuja | `CONTRACT_DEPENDENT` | **sin lectura** | CONTRATO + BACKEND | URL pública |
| Emoji en composer | composer | `INTERACTION_LOCAL` | texto | — | Assets sin licencia |
| Sticky + safe-area | composer | `VISUAL_ONLY` | ya existe | — | Perder `pb-safe` |
| Gradiente Chactivo | hilos privados | `VISUAL_ONLY` con token | `styles.css` | OWNER (nuevo token) | Color fuera de paleta |
| Sidebar / drawer | shell | `VISUAL_ONLY` de shell | — | OWNER | Romper `inThread` |
| Badge de no leídos en nav | shell | `CONTRACT_DEPENDENT` | **sin conteo agregado** | CONTRATO | Sumar páginas parciales |
| Cabecera con nombre de sala | hilo de sala | `VISUAL_ONLY` | `rooms.list` ya cargado | — | Dejar «Sala» genérico |
| «Escribiendo…» | hilo | `CONTRACT_DEPENDENT` | sin evento de stream | CONTRATO + BACKEND | Indicador falso |

---

## 5 · Reglas por archivo

### 5.1 `src/contracts/**` — prohibido

Ninguna integración visual escribe aquí. Si el prototipo necesita un campo, se documenta como
`CONTRACT_DEPENDENT` y se abre una petición a ingeniería. Los cambios de semántica no son
«ajustes de integración».

### 5.2 `src/styles.css` — tokens

- Los tokens existentes (`--brand`, `--brand-soft`, `--surface`, `--canvas`, `--line`, `--fg`,
  `--gradient-scrim`) son el único vocabulario de color.
- Un gradiente de chat **no existe** hoy. Añadirlo es `VISUAL_ONLY` con aprobación del owner y debe
  ser fiel a la paleta (memoria: sin superficies oscuras nuevas, sin colores fuera de paleta).
- `pb-safe` / `pt-safe` / `z-nav` no se redefinen.

### 5.3 `src/components/v2/ChatParts.tsx` — el núcleo

Es el archivo con más superficie de integración y el de mayor riesgo. Reglas:

- `MessageBubble` puede cambiar de forma; **no** puede cambiar qué datos recibe ni inventar campos.
- `Composer` puede ganar emoji, adjuntar (deshabilitado) y atajos; **no** puede perder:
  borrador en fallo, ids estables, `replyToMessageId` como única cita, error `role="alert"`.
- `ThreadHeader` conserva siempre «Volver» y su nombre accesible.
- `ChatTabs` conserva las tres rutas; un badge de conteo requiere contrato (§4).

### 5.4 `src/components/v2/MessageReceipts.tsx`

- El umbral 0.75 y la condición `document.visibilityState === 'visible'` son **seguridad de
  lectura**, no preferencia visual. No se relajan.
- `acknowledged` evita repetir ids; no se elimina.
- Si el prototipo reordena o virtualiza la lista, la observación debe seguir funcionando sobre
  `[data-received-id]`.

### 5.5 `src/components/v2/PhotoPresentation.tsx` y `views.tsx`

- `BlurredAvatar` es el único camino a una foto. No se añade un `<img src>` alternativo.
- `useBlobUrl` revoca por identidad; la identidad incluye `scopeRevision`. No se cachea fuera.
- Corregir el caso `kind: 'none'` (hoy `name=""`) es `VISUAL_ONLY`, pero debe usar nombre o
  iniciales, nunca un `src`.

### 5.6 `src/components/v2/PresenceControls.tsx`

- Es un lease manual. No se convierte en heartbeat automático ni en «conectados» sin backend.
- El TTL viene del servidor (`expiresAt`); no se calcula en cliente.
- El copy de pendiente se conserva mientras `presence.join` no esté certificado.

### 5.7 `src/components/v2/layout/AppShell.tsx`

- `inThread` debe seguir ocultando cabecera y barra inferior en los hilos.
- `main` debe seguir sin padding inferior en hilo.
- Un sidebar/drawer es cambio de shell: exige decisión de owner y prueba en 320/390/430.

### 5.8 `ResourceView` y `StatePanel`

- `BACKEND_NOT_READY` se muestra como «Muy pronto disponible»; no se convierte en vacío.
- `streamError` se anuncia sin bloquear el contenido.
- No se añaden estados nuevos a `StateKind` desde una integración de chat.

### 5.9 Pruebas y harness

- `src/review/**` es evidencia visual dev-only; **nunca** se importa desde producción.
- `src/qa/**` exige doble cerradura `DEV && VITE_LOCAL_VISUAL_QA`.
- Cualquier integración añade pruebas en `src/test/`; no se sustituyen las existentes.

---

## 6 · Secuencia de integración propuesta

> Sólo cuando el owner apruebe el prototipo. Cada fase es mergeable por separado y reversible.

### Fase 0 · Congelación y línea base

- Confirmar HEAD y suite verde.
- Congelar capturas del chat actual (390/1280) como referencia de regresión.
- **No** tocar contrato ni backend.

### Fase 1 · `VISUAL_ONLY` sin datos nuevos

- Tokens, tipografía, espaciado, burbujas, cabecera, pestañas, composer.
- Cabecera de sala con nombre real (dato ya cargado).
- Fallback de avatar `kind:'none'` con iniciales.
- Pruebas: snapshots conductuales + 320/390/430/1280/1440.

**Criterio de salida:** ninguna prueba existente roja; ningún puerto nuevo; ningún campo nuevo.

### Fase 2 · `INTERACTION_LOCAL`

- Agrupación por `authorProfileId` (nunca por nombre).
- Swipe con umbral 52, cancelación, reduced motion, teclado y alternativa de escritorio.
- Menú de mensaje capa 2 con Ver perfil / Copiar / Reportar; «Bloquear» deshabilitado hasta
  certificación.
- Emoji en composer (inserta texto).

**Criterio de salida:** `chat-reply` sigue verde; nuevas pruebas de gesto y agrupación; sin
`CONTRACT_DEPENDENT` metido de contrabando.

### Fase 3 · Dependencias de contrato (ingeniería)

- Reacciones de mensaje, insignias de rol/disponibilidad, conteo agregado de no leídos, medios.
- Esta fase **no la ejecuta la integración visual**.

### Fase 4 · Dependencias de backend

- Certificar `privateChat.*`, `rooms.*`, `presence.*`, `photo.readBlurred`, `realtime.*`.
- Sólo entonces el chat deja de ser fail-closed y las piezas de Fase 3 se vuelven operables.

---

## 7 · Invariantes que no pueden regresar

1. `Composer` conserva el borrador si el envío falla.
2. `Composer` reutiliza `clientId` y `clientMutationId` para el mismo payload.
3. La cita se envía como `replyToMessageId`; nunca como snapshot.
4. Cambiar `scopeRevision` o `threadId` limpia la cita y el composer.
5. `MessageReceipts` sólo marca lectura con documento visible.
6. Las fotos se resuelven por `PhotoPresentation` y Blob URL revocada.
7. El original sólo se monta tras permiso concedido y capacidad.
8. `BACKEND_NOT_READY` nunca se muestra como vacío ni como éxito.
9. Ninguna acción no certificada se muestra operable.
10. `inThread` mantiene el shell sin doble navegación.
11. El harness de revisión y el QA local no entran en producción.
12. Los tokens son los de `styles.css`; sin colores nuevos fuera de paleta.

---

## 8 · Matriz de control de cambios

| Cambio | Clase | Aprueba | Evidencia mínima |
|---|---|---|---|
| Color, radio, sombra, espaciado | `VISUAL_ONLY` | Frontend | Captura 390/1280 + contraste |
| Nueva estructura de burbuja | `VISUAL_ONLY` | Frontend | Pruebas de cita/recibo + a11y |
| Gesto, menú, agrupación | `INTERACTION_LOCAL` | Frontend | Pruebas nuevas + teclado |
| Campo u operación nueva | `CONTRACT_DEPENDENT` | Ingeniería | Cambio de contrato versionado |
| Activar una capacidad | `BACKEND_DEPENDENT` | Backend | Evidencia certificada |
| Sidebar/drawer | `VISUAL_ONLY` de shell | **Owner** | Decisión explícita + pruebas de nav |
| Gradiente nuevo | `VISUAL_ONLY` con token | **Owner** | Fidelidad de paleta |
| Taxonomía de rol | Producto + contrato | **Owner + Agent 2** | Definición cerrada |
| Reacciones | Contrato + backend | Ingeniería | Modelo + operación + stream |
| Medios | Contrato + backend | Ingeniería | Storage privado + autorización |

---

## 9 · Prohibiciones absolutas de la integración

- Modificar `src/contracts/**`.
- Añadir puertos, adaptadores o mocks en producción.
- Mostrar datos de fixture fuera del harness.
- Introducir URLs de imagen o medio en el DOM.
- Desenfocar en cliente.
- Convertir `presence` en disponibilidad declarada.
- Añadir un botón primario «Responder» en móvil.
- Relajar `gatePorts` para que el prototipo «funcione».
- Tocar Agent 2 o Agent 3.

---

## 10 · Veredicto

`V2_CHAT_MAGIC_PATTERNS_INTEGRATION_PREP_READY`

Mapa de límites entregado en modo `READ_ONLY / DESIGN_ONLY / PREPARATION_ONLY`.
**Ningún archivo modificado, ninguna pieza creada, sin backend, sin contratos, sin SQL, sin
Supabase, sin Production, sin deploy, sin commit.**

**Se espera el prototipo aprobado. No se implementa nada.**
