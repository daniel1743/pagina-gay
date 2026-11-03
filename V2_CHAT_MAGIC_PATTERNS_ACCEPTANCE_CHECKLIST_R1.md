# V2 · Checklist de aceptación del prototipo de chat (R1)

**Modo:** `READ_ONLY / DESIGN_ONLY / PREPARATION_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`
**Base:** `v2-integration/approved` · contrato `2.0.0-design.2`
**Documentos hermanos:** `V2_CHAT_MAGIC_PATTERNS_INTEGRATION_PREP_R1.md` ·
`V2_CHAT_COMPONENT_BOUNDARY_MAP_R1.md`

> **Este checklist no aprueba nada todavía.** No hay prototipo. Fija de antemano qué significará
> «aprobado», para que la revisión no dependa de impresiones.
>
> Sin backend, sin contratos, sin SQL, sin Supabase, sin Production, sin deploy, sin commit.

---

## 1 · Cómo se usa

Cada fila se evalúa cuando el owner entregue el prototipo. Se asigna **un veredicto primario**:

| Veredicto | Significado exacto |
|---|---|
| **`APPROVED`** | El elemento es implementable **hoy** con el contrato actual y el adaptador tal como está; se puede montar y verificar en harness o LOCAL VISUAL QA, con datos reales o con el estado honesto de `BACKEND_NOT_READY`. No contradice ninguna decisión del owner. |
| **`NEEDS_ADJUSTMENT`** | Es implementable, pero el prototipo contradice una regla: token, a11y, móvil 390, decisión del owner, invariante de seguridad o copy honesto. Se corrige el prototipo, no la regla. |
| **`NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT`** | Requiere un campo, operación o evento que no existe en `2.0.0-design.2`. No se puede integrar aunque se dibuje. |
| **`BACKEND_DEPENDENCY`** | El contrato lo contempla, pero el adaptador no está certificado (`available: false`) o falta el sustrato físico. Se puede montar el hueco y el estado pendiente; **no** el contenido real. |

**Aclaración importante:** que un dato esté hoy fail-closed **no** convierte en
`BACKEND_DEPENDENCY` una pieza puramente visual que ya está probada con el patrón de estado
pendiente. `BACKEND_DEPENDENCY` se reserva para lo que **no se puede ni montar** sin el servicio
(reacciones, medios, insignias, presencia en sala, conteos).

Un elemento puede llevar una nota secundaria (`+ CONTRATO`, `+ BACKEND`, `+ OWNER`) cuando el
bloqueo real es otro.

---

## 2 · Estado previo (línea base verificada)

| Hecho | Evidencia |
|---|---|
| Seis rutas de chat existen y resuelven | `route-coverage.test.tsx:55-60,101-121` |
| Todos los puertos de chat y presencia están `available: false` | `capabilities.json:394-524` |
| Los streams `conversation`, `room`, `presence` están bloqueados por `realtime.*` | `availability.ts:72-76,87-92` |
| `MessageVM` no tiene reacciones | `models.ts:90-96` |
| `ProfileVM` no tiene rol ni disponibilidad | `models.ts:52-58` |
| No hay lectura de medios de mensaje | `ports.ts:84,90` vs `models.ts:89` |
| El composer conserva borrador e ids | `chat-reply.test.tsx:12-26` |
| No hay avatares, agrupación ni insignias en burbujas | `ChatParts.tsx:43-57` |
| No hay sidebar ni drawer | `AppShell.tsx:20-45,137-180` |

---

## 3 · Checklist por bloque

### 3.1 Shell y navegación

| # | Elemento a evaluar | Veredicto previo | Pasa a `APPROVED` si… | `NEEDS_ADJUSTMENT` si… |
|---|---|---|---|---|
| N-1 | Barra superior de escritorio | `APPROVED` | Conserva 6 destinos y Chat → `/chat/salas` | Cambia rutas o esconde destinos |
| N-2 | Barra inferior móvil | `APPROVED` | 6 columnas, `pb-safe`, `aria-current` | Añade/quita destinos sin owner |
| N-3 | Ocultar chrome en hilo | `APPROVED` | `inThread` sigue ocultando ambas barras | Aparece doble navegación en 390 |
| N-4 | Pestañas Salas/Privados/Solicitudes | `APPROVED` | Tres pestañas, `aria-current`, rutas intactas | Cambia orden/rutas o añade una cuarta sin owner |
| N-5 | Badge de no leídos en nav | `CONTRACT_DEPENDENT` | Existe operación de conteo agregado | Se calcula sumando una página parcial |
| N-6 | Sidebar / drawer de chat | `NEEDS_ADJUSTMENT` (+ OWNER) | Owner lo aprueba y se prueba 320/390/430 | Se asume sin decisión |
| N-7 | Cabecera de hilo con título real | `APPROVED` | Sala muestra su nombre (`rooms.list`); privado mantiene contraparte | Deja «Sala» genérico o inventa nombre |
| N-8 | Botón «Volver» | `APPROVED` | Mantiene `aria-label="Volver"` y destino correcto | Lo elimina o lo hace sólo gesto |

### 3.2 Listas

| # | Elemento | Veredicto previo | `APPROVED` si… | `NEEDS_ADJUSTMENT` si… |
|---|---|---|---|---|
| L-1 | Fila de sala | `APPROVED` | Título + descripción; sin datos inventados | Muestra «N conectados» sin backend |
| L-2 | Fila de privado | `APPROVED` | Avatar, nombre, último mensaje, `unreadCount` del servidor | Inventa hora o estado |
| L-3 | Fila con último mensaje = imagen | `APPROVED` | Copy honesto (imagen / sin texto) | Muestra una miniatura sin lectura de medios |
| L-4 | Estado vacío | `APPROVED` | `ResourceView` empty con copy real | Lo llena con ejemplos |
| L-5 | Estado pendiente | `APPROVED` | «Muy pronto disponible» de `failureView` | Lo disfraza de vacío o de éxito |
| L-6 | Punto de presencia 1:1 | `APPROVED` | Usa `counterparty.presence` y el patrón de `ahora.tsx:33-40` | Usa «Ahora/Más tarde» (no existe) |

### 3.3 Hilo de sala

| # | Elemento | Veredicto previo | `APPROVED` si… | Bloqueo real |
|---|---|---|---|---|
| R-1 | Avatar por autor | `VISUAL_ONLY` + `BACKEND_DEPENDENCY` | Usa `authorAvatarPresentation` vía `PhotoAvatar` | Bytes: `photo.readBlurred` |
| R-2 | Avatar desenfocado | `BACKEND_DEPENDENCY` | Reutiliza `BlurredAvatar`; sin CSS blur | Servicio de foto |
| R-3 | Nombre por autor | `APPROVED` | `authorDisplayName`; sin repetir en consecutivos | — |
| R-4 | Agrupación de consecutivos | `APPROVED` | Agrupa por `authorProfileId`; `null` no agrupa | — |
| R-5 | Insignia de rol | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` | — | Campo inexistente + Agent 2 |
| R-6 | Insignia de disponibilidad | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` | — | Modelo inexistente + backend |
| R-7 | «Máximo 2 insignias» | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` | — | Depende de R-5/R-6 |
| R-8 | Punto de presencia en sala | `CONTRACT_DEPENDENT` + `BACKEND_DEPENDENCY` | Existe lista de participantes | Sin operación |
| R-9 | Controles de presencia | `BACKEND_DEPENDENCY` | Mantiene lease manual y copy pendiente | `presence.*` no certificado |
| R-10 | Cabecera con nombre de sala | `APPROVED` | Usa `rooms.list` ya cargado | — |
| R-11 | Recibo/estado de mensaje | `APPROVED` | Sólo propias; valores del contrato | Inventa «visto» |

### 3.4 Hilo privado

| # | Elemento | Veredicto previo | `APPROVED` si… | Bloqueo real |
|---|---|---|---|---|
| P-1 | Cabecera con contraparte | `APPROVED` | `ConversationVM.counterparty.displayName` | — |
| P-2 | Burbujas limpias | `APPROVED` | Tokens, 78 %, sin datos inventados | — |
| P-3 | Gradiente Chactivo | `NEEDS_ADJUSTMENT` (+ OWNER) | Token declarado en `styles.css`, fiel a paleta | No existe token; color nuevo |
| P-4 | Fotos en el hilo | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` + `BACKEND_DEPENDENCY` | — | Sin lectura ni subida |
| P-5 | Respuestas (cita) | `APPROVED` | `MessageVM.reply` + `replyToMessageId` | — |
| P-6 | Reacciones | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` + `BACKEND_DEPENDENCY` | — | Sin campo ni operación |
| P-7 | Ver perfil | `APPROVED` | `canOpenAuthorProfile` + `authorProfileId` | Enlaza sin permiso |
| P-8 | Denunciar | `APPROVED` (UI) + `BACKEND_DEPENDENCY` | `canReport` + `safety.report`; recibo real | Muestra éxito falso |
| P-9 | Bloquear | `BACKEND_DEPENDENCY` | Deshabilitado con motivo hasta certificación | Operable sin capacidad |
| P-10 | Recibos de entrega/lectura | `BACKEND_DEPENDENCY` | Mantiene 0.75 + documento visible | Marca lectura con pestaña oculta |

### 3.5 Burbuja y menú

| # | Elemento | Veredicto previo | `APPROVED` si… | `NEEDS_ADJUSTMENT` / bloqueo |
|---|---|---|---|---|
| M-1 | Estructura de burbuja | `APPROVED` | Propia/recibida, contraste AA, `whitespace-pre-line` | Texto sólo por color |
| M-2 | Cita dentro de la burbuja | `APPROVED` | Autor + preview; «Mensaje no disponible» si `unavailable` | Muestra contenido completo fuera de contexto |
| M-3 | Menú de dos capas | `NEEDS_ADJUSTMENT` | Capa 1 puede ser reacciones **sólo** si existen; si no, se pospone | Prototipo asume reacciones sin contrato |
| M-4 | Capa 1: reacciones | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` | — | Sin modelo |
| M-5 | Capa 2: Ver perfil | `APPROVED` | Respeta flags | — |
| M-6 | Capa 2: Copiar | `APPROVED` | `navigator.clipboard` con fallback y confirmación accesible | Falla silenciosa |
| M-7 | Capa 2: Reportar | `APPROVED` (UI) + `BACKEND_DEPENDENCY` | Reutiliza `ReportAction` | Duplica el flujo de denuncia |
| M-8 | Capa 2: Bloquear | `BACKEND_DEPENDENCY` | Deshabilitado honesto | — |
| M-9 | Acción primaria «Responder» en móvil | `NEEDS_ADJUSTMENT` | Sólo swipe; el menú/teclado son alternativa | Botón primario: contradice al owner |

### 3.6 Gesto de respuesta

| # | Elemento | Veredicto previo | `APPROVED` si… | `NEEDS_ADJUSTMENT` si… |
|---|---|---|---|---|
| G-1 | Swipe horizontal | `APPROVED` | Sólo recibidas; umbral 52; amortiguación ≤ 78 | Se aplica a propias o al scroll vertical |
| G-2 | Cancelación | `APPROVED` | `dy > 40` y `pointercancel` cancelan | Queda a medias |
| G-3 | Feedback | `APPROVED` | Icono + `aria-live` al superar umbral | Sólo movimiento/color |
| G-4 | Movimiento reducido | `APPROVED` | `prefers-reduced-motion`: sin animación, misma función | Lo desactiva por completo |
| G-5 | Escritorio | `APPROVED` | Menú/teclado equivalente | Exige trackpad |
| G-6 | Teclado | `APPROVED` | Burbuja enfocable; `R` responde; `Escape` cancela | El gesto es la única vía |
| G-7 | Limpieza entre hilos | `APPROVED` | `threadId` + `scopeRevision` limpian la cita | Persiste entre conversaciones |

### 3.7 Composer

| # | Elemento | Veredicto previo | `APPROVED` si… | `NEEDS_ADJUSTMENT` si… |
|---|---|---|---|---|
| C-1 | Texto | `APPROVED` | Mantiene label «Mensaje», `max-h-32`, `min-h-11` | Rompe el foco o el label |
| C-2 | Enviar | `APPROVED` | `aria-label="Enviar"`, deshabilitado con motivo | Envía vacío |
| C-3 | Borrador en fallo | `APPROVED` | Se conserva y el reintento reutiliza ids | Se limpia o se regeneran ids |
| C-4 | Sticky + safe-area | `APPROVED` | `sticky bottom-0` + `pb-safe` | Tapa el último mensaje |
| C-5 | Emoji | `APPROVED` | Inserta texto; sin dependencia de red | Emoji como imagen remota |
| C-6 | Adjuntar / medios | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` + `BACKEND_DEPENDENCY` | — | Se envía a Storage directamente |
| C-7 | Error honesto | `APPROVED` | `BACKEND_NOT_READY` conserva su copy | Muestra error genérico o éxito falso |
| C-8 | Atajo de envío | `NEEDS_ADJUSTMENT` | Se define y se documenta; no rompe saltos de línea | Enter envía y rompe mensajes largos sin aviso |

### 3.8 Reacciones (bloque completo)

| # | Elemento | Veredicto previo | Condición para cambiar |
|---|---|---|---|
| X-1 | Mostrar reacciones en burbuja | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` | `MessageVM` gana reacciones propias + resumen |
| X-2 | Reaccionar | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` | Operación de mensaje con `desired: boolean` |
| X-3 | Contador | `BACKEND_DEPENDENCY` | Servidor lo devuelve; nunca se suma en cliente |
| X-4 | Actualización en vivo | `BACKEND_DEPENDENCY` | Stream de mensajes certificado |
| X-5 | Vocabulario de emojis | `APPROVED` (fuente) | Usa `ProductRules.reactions`; no inventa lista |

### 3.9 Medios (bloque completo)

| # | Elemento | Veredicto previo | Condición para cambiar |
|---|---|---|---|
| F-1 | Enviar foto | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` | Operación de subida de medios de chat |
| F-2 | Ver foto | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` | Operación de lectura de medios |
| F-3 | Miniatura en burbuja | `BACKEND_DEPENDENCY` | Sólo con F-2 |
| F-4 | Miniatura en bandeja | `BACKEND_DEPENDENCY` | Sólo con F-2 |
| F-5 | Desenfoque de medio | `NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT` | `MediaPresentation` con versión/handle revelable |
| F-6 | Placeholder actual | `APPROVED` | Mantener «Imagen no disponible» hasta F-2 |

### 3.10 Estados, a11y y seguridad

| # | Elemento | Veredicto previo | `APPROVED` si… |
|---|---|---|---|
| S-1 | Loading | `APPROVED` | Skeleton de `ResourceView`, `aria-busy` |
| S-2 | Error reintentable | `APPROVED` | «Reintentar» sólo si `retryable` |
| S-3 | `BACKEND_NOT_READY` | `APPROVED` | Copy «Muy pronto disponible», nunca vacío |
| S-4 | Offline | `APPROVED` | Estado `offline` de `StatePanel`; borrador conservado |
| S-5 | Sesión cambiada | `APPROVED` | `expired`, cita y borrador limpios |
| S-6 | Stream caído | `APPROVED` | Aviso «Actualización en vivo no disponible» |
| S-7 | Foco y teclado | `APPROVED` | Orden natural, foco visible, menú devuelve foco |
| S-8 | Lector de pantalla | `APPROVED` | Acciones con nombre; estado en texto; sin gesto único |
| S-9 | Contraste | `APPROVED` | AA con tokens; sin información sólo por color |
| S-10 | 320/390/430 | `APPROVED` | Sin overflow horizontal; composer usable |
| S-11 | 1280/1440 | `APPROVED` | `md:` correcto; sin doble barra |
| S-12 | Sin fuga de original | `APPROVED` | Sólo `PhotoPresentation`; original tras permiso |
| S-13 | Sin Storage nuevo | `APPROVED` | Cero rutas de subida directa |
| S-14 | Sin fixtures en producción | `APPROVED` | Harness sólo en `src/review/**` |

---

## 4 · Puertas de aceptación

El prototipo se acepta en orden. **No se salta una puerta.**

| Puerta | Pregunta | Evidencia exigida | Bloquea si… |
|---|---|---|---|
| **G0 · Existencia** | ¿El prototipo existe y el owner lo declaró aprobado? | Enlace/archivo + declaración explícita | No hay aprobación |
| **G1 · Paleta** | ¿Todo color sale de tokens existentes? | Inventario de clases usadas | Aparece un color nuevo sin token |
| **G2 · Móvil 390** | ¿Funciona a 390 sin overflow y con safe-area? | Capturas 320/390/430 | Overflow, solapamiento, composer tapado |
| **G3 · Contrato** | ¿Cada elemento tiene fuente en `2.0.0-design.2`? | Checklist §3 completo | Un `CONTRACT_DEPENDENT` se trata como implementable |
| **G4 · Backend** | ¿Lo no certificado se muestra honesto? | Revisión de estados | Se muestra operable o con datos falsos |
| **G5 · A11y** | ¿Teclado, lector, foco, contraste? | Pruebas + revisión | Gesto único, color único, foco perdido |
| **G6 · Seguridad** | ¿Avatares, medios, citas, recibos? | SEC-1…SEC-10 del documento de preparación | URL cruda, blur CSS, lectura sin permiso |

---

## 5 · Evidencia que debe acompañar cada `APPROVED`

| Tipo | Qué se entrega |
|---|---|
| Visual | Captura 390 y 1280 del elemento aislado, antes/después |
| Conductual | Prueba en `src/test/` que falle sin el cambio |
| Regresión | Suite completa verde; `chat-reply`, `route-coverage`, `a11y-primitives` incluidos |
| Tokens | Lista de clases usadas, todas existentes |
| Contrato | Referencia al campo/operación que alimenta cada dato |
| Backend | Nombre de la capacidad y su estado (`available: false` si aplica) |

---

## 6 · Aprobaciones prohibidas

No se puede aprobar, aunque el prototipo lo muestre:

- Reacciones sin campo y operación de mensaje.
- Insignias de rol o disponibilidad sin modelo.
- Fotos de chat sin lectura y subida autorizadas.
- Conteo de no leídos agregado sin operación.
- «Escribiendo…» sin evento de stream.
- Participantes o «conectados» en sala sin lista de participantes.
- Bloquear operable sin `safety.block` certificado.
- Cualquier superficie con datos de ejemplo fuera del harness.
- Cualquier entrega que modifique `src/contracts/**` desde la integración.
- Cualquier cambio a Agent 2 o Agent 3.

---

## 7 · Resumen de veredictos previos

| Veredicto | Elementos |
|---|---|
| **`APPROVED`** | Shell, pestañas, listas, cabeceras, burbuja base, cita, agrupación, nombre, menú (perfil/copiar/reportar), swipe con sus reglas, composer texto/emoji/sticky, estados, a11y, seguridad de avatares |
| **`NEEDS_ADJUSTMENT`** | Sidebar/drawer sin owner; gradiente sin token; menú con primera capa de reacciones; botón primario «Responder»; atajo de envío sin definir |
| **`NOT_IMPLEMENTABLE_WITH_CURRENT_CONTRACT`** | Insignias de rol y disponibilidad; reacciones; medios (envío, lectura, desenfoque); contador agregado de no leídos; presencia en sala |
| **`BACKEND_DEPENDENCY`** | Bytes de avatar; presencia (lease); recibos de lectura; bloqueo; denuncia operable; actualización en vivo; fotos una vez exista contrato |

---

## 8 · Veredicto

`V2_CHAT_MAGIC_PATTERNS_INTEGRATION_PREP_READY`

Checklist de aceptación entregado en modo `READ_ONLY / DESIGN_ONLY / PREPARATION_ONLY`.
**Ningún archivo de V1 o V2 modificado; ninguna ruta ni componente creado; sin backend, sin SQL,
sin Supabase, sin contratos, sin Production, sin deploy, sin commit.**

**Se detiene aquí. Se espera el prototipo. No se implementa el nuevo Chat hasta aprobación
explícita del prototipo por el owner.**
