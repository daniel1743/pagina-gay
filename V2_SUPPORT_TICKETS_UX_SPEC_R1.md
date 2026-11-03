# V2 · Especificación UX de soporte humano (R1)

**Modo:** `DESIGN_ONLY / FRONTEND_SPEC_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`
**Base:** `v2-integration/approved` · contrato `2.0.0-design.2`
**Documento hermano:** `V2_SUPPORT_TICKETS_SCREEN_MAP_R1.md`

> **No se implementa nada.** Sin backend, sin SQL, sin Supabase, sin cambios en `src/contracts/**`, sin Production, sin deploy, sin tocar Agent 2 ni Agent 3. Este documento describe superficies, estados y dependencias; los archivos propuestos **no se crean** en este brief.

**Decisiones del owner aplicadas al legado:** BAÚL no se recupera (lo reemplaza Personas); canales destacados son `ADVERTISING_LEGACY`, no una función social; tickets/soporte **deben existir**; notificaciones son `PRODUCT_CRITICAL`. El resto de decisiones (estados 24 h, foro, rondas, salud mental) no afecta a esta especificación.

---

## 0 · Principios de diseño

1. **Dos mecanismos, dos promesas.** Denunciar pide **revisión de una conducta o contenido**; soporte pide **ayuda con mi cuenta o con la app**. No comparten formulario, no comparten cola y no comparten visibilidad.
2. **Nada de éxito falso.** Sin backend certificado, la superficie se muestra como pendiente (`ResourceView` → `BACKEND_NOT_READY`), nunca con tickets de ejemplo ni un “enviado” simulado.
3. **No se prometen tiempos.** No existe SLA aprobado: no aparece “24 horas”, “respuesta inmediata” ni equivalentes. Se muestra **estado** y **última actividad**, no una estimación.
4. **La urgencia la declara el usuario una vez; la prioridad la decide el servidor.** La UI recoge un *motivo de urgencia* acotado y lo presenta como contexto, no como ascenso de cola garantizado.
5. **Móvil primero, 390 px.** Una columna, formulario corto, sin mesa de ayuda corporativa. El hilo es una conversación, no un formulario de empresa.
6. **Privado por defecto.** Un ticket sólo lo ve su autor y el equipo de soporte. Nunca hay URL pública; toda la ruta usa `privateHead` (noindex).
7. **Tokens, no colores nuevos.** Se usan `bg-surface`, `text-fg`, `text-fg-muted`, `border-line`, `bg-brand`, `text-danger`, `rounded-2xl`, `shadow-e1`. Fondo claro con acento azul; sin superficies oscuras propias.
8. **Primitivas existentes.** `PageContainer`, `PageTitle`, `Card`, `StatePanel`, `ResourceView`, `FormAlert`, `OperationalButton`, `Modal`, `Textarea`, `Input`, `SegmentedTabs`, `ConfirmDialog`.

---

## USER FLOWS

### F1 · Descubrir «Ayuda y soporte»

| | |
|---|---|
| **Actor** | Persona con sesión, desde Perfil o Ajustes |
| **Entrada** | Perfil → Ajustes → fila «Ayuda y soporte» (nueva, entre «Personas bloqueadas» y «Seguridad y verificación») |
| **Pasos** | 1) Toca la fila. 2) Llega a `/soporte`. 3) Ve «Mis solicitudes» y el botón primario «Nueva solicitud». |
| **Éxito** | Entiende en una pantalla qué puede pedir y cómo seguir un caso. |
| **Salida** | Crear, abrir un ticket existente o volver. |
| **Fallo** | Backend no certificado → fila con etiqueta «Pendiente» (patrón ya usado en `perfil.tsx:149`) y, al abrir, `StatePanel kind="pending"`. Sin formulario. |

**Nota de integración:** la fila es un `Link` a `/soporte` cuando la capacidad `support.getRules` esté certificada; mientras no lo esté, se comporta como las filas pendientes actuales. No se añade una quinta sección a `ajustes/$section`; el listado y el detalle necesitan rutas propias.

### F2 · Triage: «¿Qué necesitas?»

La primera decisión no es una categoría, son **cuatro puertas**:

| Puerta | Texto de la tarjeta | Destino |
|---|---|---|
| A | **Alguien me está acosando o hay contenido que debe revisarse** | Denuncia (`ReportAction`) |
| B | **No puedo entrar o mi cuenta puede estar en riesgo** | Ticket de soporte, categoría `cuenta` |
| C | **Algo de la app no funciona** | Ticket, categoría `tecnico` |
| D | **Otra consulta: privacidad, moderación, contenido o pagos** | Ticket, subcategoría elegida en el formulario |

- A es la **única** puerta que lleva a denuncia. No crea ticket.
- B, C y D llevan al formulario; la categoría se deriva de la puerta y no se vuelve a preguntar (D sí pregunta).
- El triage es una pantalla, no un modal sobre el perfil: en 390 px el modal se queda sin espacio para explicar la diferencia.
- Si la persona ya tiene un ticket abierto, el triage muestra además «Tienes una solicitud abierta» con enlace, para evitar duplicados.

### F3 · Crear una solicitud

| | |
|---|---|
| **Entrada** | `/soporte/nuevo` (desde listado o triage) |
| **Campos** | Asunto · Descripción · Categoría (sólo D) · Motivo de urgencia · Referencia opcional (persona/publicación/mensaje/sanción) |
| **Validación** | Asunto y descripción con longitudes de `support.getRules`; botón deshabilitado hasta válido; contador visible; sin validación inventada en cliente |
| **Envío** | `OperationalButton operation="support.createTicket"` con `clientMutationId` estable por payload |
| **Éxito** | Pantalla «Solicitud recibida» con referencia corta, estado «Recibido» y dos salidas: «Ver mi solicitud» y «Volver a Ayuda» |
| **Fallo** | `FormAlert` con el mensaje del puerto; **el texto se conserva** íntegro; reintento con el mismo `clientMutationId` |
| **Duplicado** | Si el servidor detecta un ticket idéntico reciente, muestra «Ya recibimos una solicitud muy parecida» con enlace al existente; no crea otro |

**Orden de campos en móvil:** asunto → descripción → urgencia → categoría (sólo D) → referencia. La categoría nunca va antes que la descripción: obliga a leer el problema.

### F4 · Seguimiento de un caso

1. `/soporte` lista las solicitudes del autor, más recientes primero, con **referencia, asunto, estado y última actividad**.
2. Al abrir `/soporte/:ticketId` se ve el hilo completo: mensajes del usuario, del equipo y avisos de sistema.
3. El compositor está al final, fijo sobre el teclado; permite responder mientras el estado sea `recibido`, `en_revision` o `esperando_usuario`.
4. Cada respuesta del usuario vuelve el estado a `en_revision`, salvo que el ticket esté `cerrado`.
5. El usuario puede **cerrar** su propia solicitud (`support.closeTicket`) con confirmación explícita: «Si cierras, el equipo deja de revisarla».

### F5 · «Soporte respondió»

- El hilo muestra el mensaje con alias del equipo y rol («Equipo de soporte»), nunca un correo personal.
- Si el ticket estaba en `esperando_usuario`, responder lo devuelve a `en_revision`.
- La notificación abre directamente el mensaje nuevo (intent de ticket).

### F6 · «Soporte necesita información»

- El estado pasa a `esperando_usuario` y el hilo muestra el aviso de sistema «El equipo necesita más información».
- La UI **no** promete cuándo se revisará la respuesta.
- Si el usuario no responde, el ticket permanece abierto; no se cierra automáticamente en el diseño (la política de auto-cierre es decisión de backend/owner).

### F7 · Resolver y cerrar

- «Resuelto» lo marca soporte. El usuario puede responder, lo que lo reabre a `en_revision`.
- «Cerrado» es final: hilo en lectura, sin compositor, con «Abrir una nueva solicitud».
- La reapertura de un ticket cerrado **no** está en P0: requiere `support.reopenTicket` y una ventana definida por el owner.

### F8 · Desde una denuncia hacia soporte

1. La persona denuncia con `ReportAction` (ya existe para perfil, OPIN y comentario).
2. Tras el recibo (`Denuncia recibida · <id>`), aparece un enlace secundario: **«Necesito contar algo más o seguir mi caso»**.
3. Ese enlace abre `/soporte/nuevo?relacion=denuncia:<id>` con categoría `moderacion` y la referencia prefijada.
4. **Nunca** se crea un ticket automáticamente. La denuncia sigue su cola; el ticket es una decisión explícita de la persona.
5. El ticket no muestra ni copia el contenido de la denuncia; sólo conserva la referencia.

### F9 · Cuenta comprometida (ruta rápida)

1. Puerta B («Mi cuenta puede estar comprometida») abre un aviso previo, no el formulario directo.
2. El aviso ofrece primero **acciones reales ya existentes o previstas**: cerrar sesiones, cambiar contraseña. Si no existen, no se ofrecen como si funcionaran.
3. Después permite crear el ticket con urgencia `cuenta_comprometida`.
4. Copy obligatorio: «No escribas tu contraseña ni códigos de verificación. El equipo nunca te los pedirá.»

### F10 · Sin conexión / fallo de envío

- Si falla la red al enviar: no se pierde el borrador; `StatePanel kind="offline"` compacto arriba del formulario y botón «Reintentar».
- Si falla el servidor: `FormAlert tone="error"`, mismo `clientMutationId` en el reintento.
- Si la sesión cambió: `SESSION_CHANGED` → panel «La sesión cambió» y salida a iniciar sesión; el borrador se descarta al cambiar de actor (nunca se muestra a otra cuenta).

---

## MOBILE SCREENS

Base: **390 × 844**, gutter 16 px, targets ≥ 44 px, sin scroll horizontal. Tipografía y radios del sistema de V2.

### S1 · `/soporte` — Mis solicitudes

```
┌──────────────────────────────────────┐
│ ←  Ayuda y soporte                   │  h1 20/28
│                                      │
│  ¿Necesitas ayuda?                   │
│  Cuéntanos qué pasa. Tu solicitud    │  fg-muted 14
│  es privada.                         │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  +  Nueva solicitud            │  │  botón primario, 48 px
│  └────────────────────────────────┘  │
│                                      │
│  Mis solicitudes                     │  h2 15/22
│                                      │
│  ┌────────────────────────────────┐  │
│  │ #A7K2 · Recibido               │  │  Badge
│  │ No puedo entrar a mi cuenta    │  │  semibold 15
│  │ Última actividad: hace 2 h     │  │  fg-muted 13
│  │                              → │  │
│  └────────────────────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │ #A7J9 · Esperando tu respuesta │  │
│  │ Problema con una foto          │  │
│  │ Última actividad: ayer         │  │
│  └────────────────────────────────┘  │
│                                      │
│  ── Antes de escribir ──             │
│  Normas de la comunidad        →     │
│  Privacidad y datos            →     │  enlaces reales
│  Personas bloqueadas           →     │
└──────────────────────────────────────┘
```

- **Empty:** `StatePanel kind="empty"` — «No tienes solicitudes» / «Cuando escribas al equipo de soporte, verás aquí el estado y las respuestas.» Acción: «Nueva solicitud».
- **Loading:** tres `SkeletonRow` (patrón `ResourceView`).
- **Error:** `failureView` con «Reintentar» si es reintentable.
- **Pendiente de backend:** `StatePanel kind="pending"` — «Muy pronto disponible» / «Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.» Sin botón «Nueva solicitud».
- **Paginación:** cursor + `limit` de `support.getRules`; botón «Ver más» al final. No scroll infinito.
- **Badge de estado:** color por token (`info` para recibido/en revisión, `warning` para esperando usuario, `success` para resuelto, `neutral` para cerrado). Texto siempre presente: el color no es la única señal.

### S2 · `/soporte/nuevo` — triage

```
┌──────────────────────────────────────┐
│ ←  Nueva solicitud                   │
│                                      │
│  ¿Qué necesitas?                     │
│                                      │
│  ┌────────────────────────────────┐  │
│  │ ⚑  Alguien me acosa o hay      │  │
│  │    contenido que revisar       │  │
│  │    Se denuncia, no se abre     │  │
│  │    un ticket             →     │  │
│  └────────────────────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │ 🔒 No puedo entrar o mi cuenta │  │
│  │    puede estar en riesgo       │  │
│  └────────────────────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │ ⚙ Algo de la app no funciona   │  │
│  └────────────────────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │ ✉ Otra consulta                │  │
│  │   Privacidad, moderación,      │  │
│  │   contenido o pagos            │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

- Cada tarjeta es un `button` de ancho completo, mínimo 64 px de alto.
- La tarjeta A navega al flujo de denuncia del contexto si existe; si no hay contexto (por ejemplo, se llegó desde Ajustes), abre una pantalla que explica **cómo** denunciar desde la persona, el mensaje, la OPIN o la Esencia, con enlaces a esas superficies. No se inventa un formulario de denuncia genérico sin objetivo.
- Si ya hay un ticket abierto, aparece un bloque informativo arriba con enlace, no un bloqueo.

### S3 · `/soporte/nuevo` — formulario

```
┌──────────────────────────────────────┐
│ ←  Cuenta y acceso                   │
│                                      │
│  Asunto                              │
│  ┌────────────────────────────────┐  │
│  │ No puedo entrar                │  │
│  └────────────────────────────────┘  │
│                                      │
│  Cuéntanos qué pasa                  │
│  ┌────────────────────────────────┐  │
│  │                                │  │
│  │                                │  │  textarea 5–8 líneas
│  │                                │  │
│  └────────────────────────────────┘  │
│  0/1200                              │  contador desde rules
│                                      │
│  ¿Cómo de urgente es?                │
│  ( ) Puedo esperar                   │
│  (•) Es sobre mi seguridad           │
│  ( ) Mi cuenta puede estar           │
│      comprometida                    │
│  Marcamos el motivo; el equipo       │
│  decide la prioridad.                │
│                                      │
│  [referencia opcional, si aplica]    │
│                                      │
│  No compartas contraseñas ni         │  aviso persistente
│  códigos. El equipo nunca te los     │
│  pedirá.                             │
│                                      │
│  ┌────────────────────────────────┐  │
│  │           Enviar               │  │  sticky bottom
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

- Campos de una columna; `Input` y `Textarea` existentes.
- El selector de urgencia es **radio**, no un switch ni un botón «URGENTE». Etiquetas cerradas; no hay texto libre de prioridad.
- Bajo el selector, copy fijo: «Marcamos el motivo; el equipo decide la prioridad. No podemos prometer un tiempo de respuesta.»
- Categoría: sólo en la puerta D, como `select` con las categorías de `support.getRules`.
- Referencia opcional: chip con la entidad («Persona: @nombre», «OPIN: …»), inmutable, con «Quitar».
- Adjuntos: **no en P0**. Si `rules.allowAttachments === false`, no se muestra clip ni texto de “próximamente” dentro del formulario.
- Teclado: el botón sticky se eleva con `env(safe-area-inset-bottom)`; el textarea crece hasta 8 líneas y luego hace scroll interno.
- Al salir con cambios: `ConfirmDialog` «¿Descartar esta solicitud?».

### S4 · `/soporte/:ticketId` — hilo

```
┌──────────────────────────────────────┐
│ ←  #A7K2                  [Recibido] │
│ No puedo entrar a mi cuenta          │
│                                      │
│  Tú · hace 2 h                       │
│  ┌────────────────────────────────┐  │
│  │ Desde ayer no me deja entrar…  │  │  superficie propia
│  └────────────────────────────────┘  │
│                                      │
│  Equipo de soporte · hace 1 h        │
│  ┌────────────────────────────────┐  │
│  │ Hola, revisamos tu caso…       │  │  superficie distinta
│  └────────────────────────────────┘  │
│                                      │
│  ── El equipo necesita más info ──   │  aviso de sistema
│                                      │
│  ┌────────────────────────────────┐  │
│  │ Escribe una respuesta…         │  │
│  └────────────────────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │           Responder            │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

- Cabecera: referencia, asunto y `Badge` de estado; debajo, «Última actividad: …» con tiempo relativo del servidor.
- Mensajes: usuario alineado a la derecha con `bg-brand-soft`; equipo a la izquierda con `bg-surface-muted`; sistema centrado, sin burbuja.
- Sin avatares de personal; alias y rol.
- Estados terminales: `resuelto` permite responder; `cerrado` oculta compositor y muestra «Esta solicitud está cerrada» + «Abrir una nueva».
- Acción secundaria en menú `⋯`: «Cerrar solicitud» (sólo si `canClose`), con `ConfirmDialog`.
- Nunca se muestran notas internas ni campos de prioridad interna.

### S5 · Recibo de creación

```
┌──────────────────────────────────────┐
│              ✓                       │
│      Solicitud recibida              │
│      #A7K2                           │
│                                      │
│  Ya está en la lista del equipo.     │
│  Puedes seguirla en Mis solicitudes. │
│                                      │
│  [ Ver mi solicitud ]                │
│  [ Volver a Ayuda ]                  │
└──────────────────────────────────────┘
```

Sin promesa de plazo. Sin confeti ni lenguaje de marketing.

### S6 · Aviso previo de cuenta comprometida

Panel con `StatePanel kind="permission"` (icono de candado, tono de marca):
- Título: «Protege tu cuenta primero».
- Acciones reales disponibles; si no existen, sólo texto y el botón «Continuar con la solicitud».
- Copy: no pedir contraseña, códigos ni documentos.

### Accesibilidad móvil

- Un solo `h1` por pantalla; estados como `role="status"`; errores como `role="alert"`.
- El badge de estado no depende del color: siempre lleva texto.
- Focus visible en tarjetas y filas; orden de tabulación = orden visual.
- El hilo anuncia mensajes nuevos con `aria-live="polite"` sin robar foco.
- Contadores de caracteres asociados con `aria-describedby`.
- Contraste mínimo AA con los tokens; no introducir azules propios.

---

## DESKTOP ADAPTATION

**Decisión: una sola columna, `max-w-3xl`, centrada.** No hay bandeja de dos paneles en P0.

| Elemento | Móvil | ≥ 768 px |
|---|---|---|
| Contenedor | 16 px gutter | `PageContainer` `max-w-3xl` |
| Lista | tarjetas apiladas | filas dentro de `Card`, `divide-y divide-line`, hover `bg-surface-muted` |
| Acción primaria | botón full-width | botón alineado a la izquierda, ancho natural |
| Triage | 4 tarjetas apiladas | 2 × 2, mismas tarjetas |
| Formulario | 1 columna | 1 columna; asunto y urgencia pueden compartir fila |
| Hilo | burbujas | burbujas con `max-w-[70%]`; sin cambio de estructura |
| Composer | sticky bottom | al final del `Card`, no sticky |
| Estados | `StatePanel` | mismo componente, `compact={false}` |

- En ≥ 1024 px se puede mostrar a la derecha un aside con «Antes de escribir» (normas, privacidad, bloqueos). Es opcional y no introduce navegación nueva.
- No hay tabla de tickets, ni filtros por estado, ni buscador en P0: el volumen esperado no lo justifica y una mesa de ayuda pesada contradice el brief.
- Atajos: `Esc` cierra modales; `Ctrl/Cmd+Enter` envía respuesta. No se especifican más.

---

## REPORT VS SUPPORT BOUNDARY

### Definición

| | **Denuncia** (`safety.report`) | **Soporte** (`support.*`) |
|---|---|---|
| **Objeto** | Una persona, mensaje, OPIN, comentario o Esencia | Mi cuenta, mi acceso, la app, una política o una sanción |
| **Pregunta** | «¿Esto debe revisarse?» | «Necesito ayuda con esto» |
| **Autor** | Cualquier persona autenticada con sesión | Cualquier persona autenticada con sesión |
| **Visibilidad** | Autor y moderación. El denunciado **nunca** ve quién denunció | Autor y equipo de soporte. Nadie más |
| **Conversación** | No. Hay recibo y, como máximo, un estado | Sí. Hilo con respuestas |
| **Resultado** | Acción de moderación sobre el contenido/persona | Respuesta, arreglo o explicación sobre el caso del autor |
| **Identidad** | El denunciante es anónimo frente al denunciado | El autor es conocido por soporte, no por terceros |
| **UX de éxito** | «Denuncia recibida · id» | «Solicitud recibida · #ref» |

### Tabla de decisión de la UI

| Si la persona dice… | Mecanismo | Por qué |
|---|---|---|
| «Me acosa», «me amenaza», «este perfil es falso» | Denuncia | Requiere acción sobre una persona |
| «Este mensaje/OPIN/Esencia es ofensivo» | Denuncia | Requiere acción sobre contenido |
| «No puedo entrar», «me hackearon», «no me llega el código» | Soporte | Problema de cuenta |
| «La app se cierra», «no carga», «no puedo subir una foto» | Soporte | Problema técnico |
| «Quiero saber por qué me sancionaron» | Soporte (`moderacion`) | Consulta sobre una acción, no una denuncia nueva |
| «Quiero denunciar a la persona que me sancionó» | Denuncia + ticket opcional | Dos mecanismos: conducta y seguimiento |
| «Quiero borrar mis datos» | Soporte (`privacidad`) | Derecho del titular |
| «Quiero pagar Premium» | Futuro | No hay checkout; no crear ticket de pago todavía |

### Reglas de derivación

1. **Nunca** se abre un ticket automáticamente al denunciar.
2. El enlace de derivación aparece **después** del recibo de denuncia, como acción secundaria.
3. El ticket guarda `relatedReportRef` (id opaco), **no** el texto ni las pruebas de la denuncia.
4. Soporte **no** puede usar el hilo para revelar al denunciado la identidad del denunciante.
5. Una sanción se consulta por soporte; una conducta nueva se denuncia. Si hay ambas, se crean dos piezas separadas.
6. La denuncia conserva su estado propio (`safety.listOwnReports`, hoy `BACKEND_NOT_READY`); no se muestra dentro del hilo como si fuera un mensaje.

### Anti-patrones prohibidos

- Un único formulario con «Motivo: denuncia / otro».
- Un botón «Reportar» que en realidad crea un ticket.
- Un ticket que muestre el nombre del denunciante al denunciado.
- Un estado de ticket que se presente como resultado de la denuncia.
- Prometer que denunciar y escribir un ticket «acelera» la revisión.

---

## NOTIFICATION DEPENDENCIES

Dependencia explícita: **`NOTIFICATION_SYSTEM_DEPENDENCY`**. Agent 3 audita el sistema de notificaciones; esta especificación **no** rediseña su centro, sólo declara los eventos que soporte necesitará consumir.

### Eventos esperados

| Evento propuesto | Cuándo | Canal P0 | Contenido permitido |
|---|---|---|---|
| `support_ticket_created` | Ticket creado | **Sólo confirmación en pantalla**; notificación in-app opcional y deduplicada | «Solicitud #A7K2 recibida» |
| `support_reply` | Soporte responde | In-app | «Tienes una respuesta en tu solicitud #A7K2» |
| `support_needs_info` | Soporte pide más información | In-app + prioridad alta | «El equipo necesita más información» |
| `support_resolved` | Soporte marca resuelto | In-app | «Tu solicitud #A7K2 se marcó como resuelta» |

- **Nunca** en el cuerpo de una notificación: descripción del ticket, categoría sensible, nombre de un denunciado, identidad de un denunciante ni datos de cuenta.
- **Nunca** en push (cuando exista): el texto completo del ticket. Sólo referencia y estado.
- El `intent` debe abrir `/soporte/:ticketId` y, si es posible, hacer foco en el último mensaje.

### Brechas de contrato (no se modifican aquí)

| Pieza actual | Brecha |
|---|---|
| `NotificationEventName` (`models.ts:101-116`) | No incluye eventos de soporte |
| `NotificationCategory` (`:117-118`) | No incluye `support` |
| `NotificationIntent` (`:121-127`) | No incluye `{ kind: 'support'; ticketId }` |
| `NotificationPreferencesVM.categories` | Requiere la categoría nueva para poder silenciarla |
| Push | `push.*` sigue sin transporte; P0 es sólo in-app |

**Regla de producto:** si un evento no puede entregarse de forma privada, se muestra sólo en el centro in-app. No se degrada a un toast con contenido.

---

## BACKEND/CONTRACT DEPENDENCIES

Nada de esto se implementa en este brief. El contrato es de ingeniería (`AGENTS.md`): aquí se **propone** la superficie mínima.

### Familia propuesta `support.*`

| Operación | Tipo | Devuelve | Notas |
|---|---|---|---|
| `support.getRules` | read | categorías, longitudes, `maxOpen`, `allowAttachments`, límites de página | Reemplaza cualquier constante en cliente |
| `support.createTicket` | mutation | `{ id, reference, status }` | Idempotente por `clientMutationId`; acepta `relatedReportRef` opcional |
| `support.listOwnTickets` | read paginada | `Page<SupportTicketSummaryVM>` | Sólo del actor; cursor + `limit` |
| `support.getTicket` | read | `SupportTicketVM` + mensajes | Autorización por actor |
| `support.replyTicket` | mutation | `SupportMessageVM` / estado | Sólo si `canReply` |
| `support.closeTicket` | mutation | estado `cerrado` | Sólo si `canClose`; confirmación |
| `support.reopenTicket` | mutation — **futura** | estado `en_revision` | Fuera de P0 |
| `support.uploadAttachment` | mutation — **futura** | handle opaco | Fuera de P0 |

### Modelos propuestos (forma, no contrato definitivo)

```
SupportStatus = 'recibido' | 'en_revision' | 'esperando_usuario' | 'resuelto' | 'cerrado'
SupportCategory = 'cuenta' | 'privacidad' | 'seguridad' | 'tecnico' | 'moderacion' | 'contenido' | 'pagos' | 'otro'
SupportUrgency = 'normal' | 'seguridad' | 'cuenta_comprometida'

SupportTicketSummaryVM = {
  id, reference, subject, status, category null,
  createdAt, updatedAt, lastActivityAt, unreadForUser: boolean
}

SupportTicketVM = Summary + {
  urgencyReason, relatedReportRef null,
  canReply, canClose, messages: SupportMessageVM[]
}

SupportMessageVM = {
  id, author: 'user' | 'support' | 'system',
  authorLabel, body, createdAt, attachments: [] // vacío en P0
}
```

- `authorLabel` es alias/rol («Equipo de soporte»), nunca un correo.
- No existe campo de prioridad interna en el modelo de cliente.
- No existe campo de notas internas en el modelo de cliente: si el backend las guarda, **no** se envían al cliente.

### Clasificación de capacidad

- Grupo nuevo `support` en `capabilities.json`, `available: false`, `reasonCode: BACKEND_NOT_READY`, fase a definir por ingeniería.
- **No** reutilizar `safety.report`: distinta semántica, distinta cola, distinta visibilidad.
- `OperationalButton` deshabilita toda mutación no certificada; `ResourceView` muestra «Muy pronto disponible».
- `support.getRules` debe ser la única fuente de categorías, longitudes, `maxOpen` y límites. **Cero categorías hardcodeadas en el cliente.**
- `app.getRules` puede alojar los límites globales, pero la especificación prefiere una operación propia para no mezclar reglas de producto con reglas de soporte.

### Lo que **no** se usa

- Firebase de V1 (ni colecciones, ni servicios, ni `ticketService`).
- `localStorage` para tickets o borradores persistentes entre sesiones.
- Correo como canal P0.
- Almacenamiento público de adjuntos.

---

## SECURITY/PRIVACY NOTES

1. **Autorización en servidor, no en UI.** `listOwnTickets` y `getTicket` deben verificar que el actor es el autor; ocultar el botón no es una defensa.
2. **Sin superficie pública.** `/soporte/**` vive bajo `_app` y usa `privateHead` (noindex). No hay enlaces compartibles; los ids son opacos.
3. **Identidad del denunciante.** Un ticket derivado de una denuncia nunca expone al denunciado quién denunció. Soporte ve la referencia, no un expediente público.
4. **Contenido del ticket.** Se renderiza como texto plano; no se interpreta HTML ni markdown enriquecido.
5. **Notificaciones.** Sin descripción, categoría sensible ni identidad de terceros en el cuerpo; sólo referencia y estado.
6. **Cuenta comprometida.** El producto **nunca** pide contraseña, código 2FA, documento de identidad ni datos de pago dentro del ticket. Copy visible y persistente.
7. **Adjuntos (futuro).** Handles opacos, URL privada de corta duración, límite y tipo desde `support.getRules`, escaneo antes de servir. Nunca una URL pública predecible.
8. **Borradores.** Se conservan en memoria durante la sesión del actor; se descartan al cerrar sesión o cambiar de cuenta. No se guardan en almacenamiento compartido.
9. **Datos en analítica.** Eventos con `ticketId` seudonimizado y estado; nunca asunto, descripción ni categoría sensible.
10. **Retención.** No se promete plazo de borrado hasta que el owner y legal lo definan. La UI no muestra “se elimina en X días”.
11. **Abuso.** Límites desde reglas: máximo de tickets abiertos, cooldown entre creaciones y detección de duplicados. Sin “urgencia libre” para evitar escalado por texto.
12. **Personal de soporte.** Alias y rol; sin correo personal ni datos internos. La consola de soporte **no** forma parte de esta especificación (es backend/administración).
13. **Invitados.** Sin sesión no hay tickets: la ruta cae en `AUTH_REQUIRED` / `permission`. No se abre un canal anónimo de soporte en P0.
14. **Sanciones.** Consultar una sanción no la revierte; el ticket no es un botón de apelación automática. Si se quiere apelación formal, es un flujo posterior con decisión del owner.

---

## P0 MINIMUM

| # | Pieza | Criterio de aceptación |
|---|---|---|
| 1 | Fila «Ayuda y soporte» en Ajustes | Visible; estado «Pendiente» sin backend; `Link` cuando la capacidad exista |
| 2 | Triage de 4 puertas | La puerta A lleva a denuncia y **no** crea ticket; B/C/D llevan al formulario |
| 3 | Crear ticket | Asunto, descripción, urgencia; validación desde reglas; borrador conservado ante fallo |
| 4 | Mis solicitudes | Lista propia, orden por actividad, estados con texto, paginación por cursor |
| 5 | Detalle e hilo | Mensajes usuario/equipo/sistema; responder; cerrar con confirmación |
| 6 | Estados | Recibido, En revisión, Esperando tu respuesta, Resuelto, Cerrado |
| 7 | Empty/loading/error/offline/pending | `StatePanel` y `ResourceView`, sin datos de ejemplo |
| 8 | Derivación desde denuncia | Enlace posterior al recibo; ticket con referencia; sin copiar contenido |
| 9 | Notificaciones in-app | Cuatro eventos, sin contenido sensible, con intent a `/soporte/:id` |
| 10 | Privacidad | `privateHead`, autorización de servidor, sin URL pública, sin PII en previews |

**Fuera de P0:** adjuntos, correo, SLA, reapertura, buscador/filtros, CSAT, panel de agente, push, pagos.

**Definición de “terminado” en diseño:** cada pantalla tiene estado vacío, de carga, de error, sin conexión y de backend no disponible; cada acción sabe qué muestra cuando el puerto falla; ninguna copia promete plazos.

---

## FUTURE ENHANCEMENTS

| Mejora | Depende de | Nota |
|---|---|---|
| Adjuntos con handles opacos | Almacenamiento privado + escaneo | Mismo patrón que fotos; nunca URL pública |
| Notificaciones push de soporte | `push.*` certificado | Sin contenido sensible en el payload |
| Reapertura de ticket cerrado | `support.reopenTicket` + ventana del owner | Evita duplicados por casos mal cerrados |
| Correo como canal | Decisión de owner + proveedor | La UI indicaría el canal, no lo simularía |
| Centro de ayuda / FAQ | Contenido aprobado | Sólo enlazar contenido real; nada inventado |
| Apelación de sanciones | Flujo de moderación | Distinto de “consultar una sanción” |
| Recuperación de cuenta guiada | `accountDeletion`/sesiones | No prometer recuperación que el backend no hace |
| CSAT / encuesta de cierre | Backend + decisión | Nunca obligatoria, nunca bloqueante |
| Búsqueda y filtros | Volumen real | No antes de que existan muchos tickets |
| Panel de agente | Fuera de esta spec | Agent 2/3 y administración |
| Traducción | i18n del producto | Hoy todo está en español |

---

## Decisiones que siguen en manos del owner

1. **Quién atiende y en qué horario.** Sin esto no se puede escribir ni una línea sobre tiempos; el diseño ya evita prometerlos.
2. **Retención de tickets y mensajes.** Define si se puede hablar de borrado en la UI.
3. **Adjuntos en P0 o después.** El diseño asume después.
4. **Reapertura y auto-cierre.** El diseño no cierra tickets solos.
5. **Apelación formal de sanciones.** Hoy sólo se especifica «consultar».
6. **Canal de correo.** No está en P0.
7. **Evento `support_ticket_created`:** confirmación en pantalla frente a notificación in-app. La recomendación es confirmación en pantalla y no notificar el propio acto.

---

## Veredicto

`V2_SUPPORT_TICKETS_UX_SPEC_READY`

Especificación y mapa de pantallas entregados en modo `DESIGN_ONLY / FRONTEND_SPEC_ONLY`. **Nada implementado; ningún archivo de V1 o V2 modificado; sin backend, sin SQL, sin Supabase, sin contratos, sin Production, sin deploy, sin tocar Agent 2 ni Agent 3.**
