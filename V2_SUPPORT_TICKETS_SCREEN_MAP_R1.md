# V2 · Mapa de pantallas de soporte humano (R1)

**Modo:** `DESIGN_ONLY / FRONTEND_SPEC_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · rama `integrar-cambios`
**Base:** `v2-integration/approved` · contrato `2.0.0-design.2`
**Documento hermano:** `V2_SUPPORT_TICKETS_UX_SPEC_R1.md`

> **Nada de lo aquí mapeado está creado.** Las rutas, componentes y operaciones son una propuesta de diseño. Sin backend, sin contratos, sin implementación.

---

## 1 · Mapa de rutas propuesto

Todas las rutas viven bajo el layout pathless `_app`, usan `privateHead` (noindex) y quedan detrás de `EligibilityGate`.

| Ruta | Archivo propuesto | Pantalla | Operación principal | Estados |
|---|---|---|---|---|
| `/soporte` | `src/routes/_app/soporte/index.tsx` | Mis solicitudes | `support.listOwnTickets` | loading, empty, error, offline, pending, listo |
| `/soporte/nuevo` | `src/routes/_app/soporte/nuevo.tsx` | Triage + formulario | `support.getRules` + `support.createTicket` | pending, form, submitting, error, success |
| `/soporte/$ticketId` | `src/routes/_app/soporte/$ticketId.tsx` | Hilo del ticket | `support.getTicket`, `support.replyTicket`, `support.closeTicket` | loading, error, notfound, forbidden, pending, thread, closed |
| `/soporte/denunciar` | `src/routes/_app/soporte/denunciar.tsx` | Guía «cómo denunciar» (sin formulario) | ninguna | estático |

**No se crea** una sección nueva en `ajustes/$section`: esa tira es de preferencias, no de casos. La entrada es una fila de Ajustes que navega a `/soporte`.

### Entradas a la superficie

| Origen | Destino | Condición |
|---|---|---|
| Perfil → Ajustes → «Ayuda y soporte» | `/soporte` | Siempre visible; «Pendiente» sin backend |
| Triage puerta A | flujo de denuncia existente o `/soporte/denunciar` | Sólo denuncia |
| Triage puertas B/C/D | `/soporte/nuevo?categoria=…` | Ticket |
| Recibo de denuncia (`ReportAction`) | `/soporte/nuevo?relacion=denuncia:<id>` | Acción secundaria, nunca automática |
| Notificación de soporte | `/soporte/$ticketId` | `intent.kind = 'support'` |
| Enlace directo (interno) | `/soporte/$ticketId` | Sólo con id opaco; sin PII en URL |

**Prohibido:** parámetros con asunto, descripción, correo o nombre en la URL. La URL sólo transporta ids opacos y categoría.

---

## 2 · Jerarquía de componentes propuesta

Ninguno se implementa en este brief. Se reutilizan primitivas existentes.

```
/soporte
└─ PageContainer max-w-3xl
   ├─ PageTitle "Ayuda y soporte"
   ├─ SupportIntro                 (texto + privacidad)
   ├─ Button "Nueva solicitud"     → /soporte/nuevo
   ├─ ResourceView(support.listOwnTickets)
   │  └─ SupportTicketCard[]       (referencia, asunto, SupportStatusBadge, actividad)
   └─ SupportHelpLinks             (normas, privacidad, bloqueos)

/soporte/nuevo
└─ PageContainer max-w-3xl
   ├─ SupportTriage (paso 0)       → puerta A/B/C/D
   ├─ SupportTicketForm (paso 1)
   │  ├─ Input asunto
   │  ├─ Textarea descripción + contador
   │  ├─ SupportCategorySelect     (sólo puerta D; opciones de rules)
   │  ├─ SupportUrgencyField       (radio: normal / seguridad / cuenta_comprometida)
   │  ├─ SupportReferenceChip      (opcional)
   │  ├─ SafetyNotice              (no compartas contraseñas)
   │  └─ OperationalButton "Enviar" (support.createTicket)
   └─ SupportReceipt (éxito)       (referencia + salidas)

/soporte/$ticketId
└─ PageContainer max-w-3xl
   ├─ SupportTicketHeader          (referencia, asunto, badge, última actividad)
   ├─ SupportThread
   │  ├─ SupportMessage (user)
   │  ├─ SupportMessage (support)
   │  └─ SupportSystemNotice
   ├─ SupportComposer              (si canReply)
   └─ SupportClosedNotice          (si cerrado)
```

| Componente propuesto | Responsabilidad | Primitivas que reutiliza |
|---|---|---|
| `SupportStatusBadge` | Estado con texto y token de color | `Badge` |
| `SupportTicketCard` | Fila/tarjeta de la lista | `Card`, `Link` |
| `SupportTriage` | Cuatro puertas y derivación | `Button`, `Card` |
| `SupportTicketForm` | Formulario corto y validación | `Input`, `Textarea`, `FormAlert` |
| `SupportUrgencyField` | Urgencia acotada, sin texto libre | radios nativos estilizados |
| `SupportReferenceChip` | Referencia opcional a persona/contenido/sanción | `Chip` |
| `SupportThread` | Lista de mensajes y avisos | `Card` |
| `SupportComposer` | Respuesta con `clientMutationId` | `Textarea`, `OperationalButton` |
| `SupportReceipt` | Confirmación sin promesas | `StatePanel kind="success"` |
| `SupportHelpLinks` | Autoservicio real | `Card`, `Link` |
| `ReportToSupportLink` | Derivación desde el recibo de denuncia | enlace, `FormAlert` existente |

**No se crean** componentes de calendario, SLA, temporizador, prioridad editable ni panel de agente.

---

## 3 · Matriz de estados por pantalla

| Estado | `/soporte` | `/soporte/nuevo` | `/soporte/$ticketId` |
|---|---|---|---|
| **Loading** | 3 `SkeletonRow` | reglas: `SkeletonRow` | `SkeletonRow` + cabecera fantasma |
| **Empty** | `StatePanel empty`: «No tienes solicitudes» + CTA | — | — |
| **Error reintentable** | `failureView` + «Reintentar» | `FormAlert` + «Reintentar» | `failureView` + «Reintentar» |
| **Error no reintentable** | `StatePanel error` | `FormAlert` sin reintento | `StatePanel error` |
| **Offline** | `StatePanel offline` | aviso compacto + borrador conservado | `StatePanel offline` |
| **Backend no listo** | `StatePanel pending`: «Muy pronto disponible» | sin formulario; mismo panel | `StatePanel pending` |
| **No encontrado / sin acceso** | — | — | `StatePanel notfound`: «No existe o no tienes acceso» |
| **Sesión cambiada** | `StatePanel expired` | borrador descartado + `expired` | `StatePanel expired` |
| **Éxito** | lista | `SupportReceipt` | hilo actualizado |
| **Cerrado** | badge «Cerrado» | — | compositor oculto + «Abrir una nueva» |
| **Pendiente de usuario** | badge «Esperando tu respuesta» | — | aviso de sistema destacado |

**Regla transversal:** ningún estado inventa contenido. Si el puerto no está, se muestra `pending`; si falla, se muestra el error real; si está vacío, se dice que está vacío.

---

## 4 · Flujo de navegación (diagrama)

```
Perfil/Ajustes
   └─ «Ayuda y soporte» → /soporte
                           ├─ [Nueva solicitud] → /soporte/nuevo
                           │                        ├─ Puerta A → denuncia (ReportAction) o /soporte/denunciar
                           │                        └─ Puerta B/C/D → formulario → recibo
                           └─ ticket → /soporte/:id
                                        ├─ responder → estado en_revision
                                        ├─ cerrar → estado cerrado
                                        └─ notificación → /soporte/:id
Denuncia (ReportAction)
   └─ recibo → [Necesito contar algo más] → /soporte/nuevo?relacion=denuncia:<id>
```

Sin bucles: desde el recibo se puede volver a `/soporte` o abrir el ticket; nunca se vuelve al formulario con los datos ya enviados.

---

## 5 · Dependencias de notificación

| Punto | Tipo | Contrato actual | Qué falta |
|---|---|---|---|
| Ticket recibido | confirmación | — | decisión: pantalla vs. in-app |
| Soporte respondió | evento in-app | `NotificationEventName` sin soporte | evento + categoría `support` |
| Soporte necesita info | evento in-app prioritario | idem | evento + `intent` de ticket |
| Ticket resuelto | evento in-app | idem | evento + `intent` de ticket |

- Deep link: `NotificationIntent = { kind: 'support'; ticketId }` (propuesto).
- Preferencia: categoría `support` en `NotificationPreferencesVM`.
- Sin contenido del ticket en título/cuerpo.
- Push: `push.*` sigue `NOT_IMPLEMENTED_YET`; P0 sólo centro in-app.
- **`NOTIFICATION_SYSTEM_DEPENDENCY`**: Agent 3 es dueño de la auditoría; este mapa sólo declara consumo.

---

## 6 · Dependencias de backend/contrato

| Dependencia | Uso en pantalla | Estado actual |
|---|---|---|
| `support.getRules` | categorías, longitudes, `maxOpen`, `allowAttachments`, `pageLimit` | **No existe** |
| `support.createTicket` | formulario | **No existe** |
| `support.listOwnTickets` | lista | **No existe** |
| `support.getTicket` | hilo | **No existe** |
| `support.replyTicket` | compositor | **No existe** |
| `support.closeTicket` | cierre | **No existe** |
| `safety.report` | puerta A y derivación | Existe, `BACKEND_NOT_READY` |
| `app.getRules` | límites generales | Existe |
| `push.subscribe` | futuro | `available: false` |

**No se toca** `src/contracts/**`. La propuesta de modelos y operaciones está en la especificación §BACKEND/CONTRACT DEPENDENCIES.

---

## 7 · Inventario de copy (sin SLA)

| Contexto | Texto propuesto |
|---|---|
| Entrada Ajustes | «Ayuda y soporte» — «Cuéntanos qué pasa o sigue tu caso» |
| Intro lista | «Cuéntanos qué pasa. Tu solicitud es privada.» |
| CTA | «Nueva solicitud» |
| Lista vacía | «No tienes solicitudes» / «Cuando escribas al equipo de soporte, verás aquí el estado y las respuestas.» |
| Triage A | «Alguien me acosa o hay contenido que revisar» / «Se denuncia, no se abre un ticket» |
| Triage B | «No puedo entrar o mi cuenta puede estar en riesgo» |
| Triage C | «Algo de la app no funciona» |
| Triage D | «Otra consulta» / «Privacidad, moderación, contenido o pagos» |
| Urgencia | «Puedo esperar» · «Es sobre mi seguridad» · «Mi cuenta puede estar comprometida» |
| Aviso de urgencia | «Marcamos el motivo; el equipo decide la prioridad. No podemos prometer un tiempo de respuesta.» |
| Seguridad del formulario | «No compartas contraseñas ni códigos. El equipo nunca te los pedirá.» |
| Envío correcto | «Solicitud recibida» / «Ya está en la lista del equipo. Puedes seguirla en Mis solicitudes.» |
| Fallo de envío | «No se pudo enviar. Tu texto se conserva.» |
| Offline | «Sin conexión» / «Tu texto sigue aquí. Vuelve a intentarlo cuando recuperes la conexión.» |
| Estado | «Recibido» · «En revisión» · «Esperando tu respuesta» · «Resuelto» · «Cerrado» |
| Pending | «Muy pronto disponible» / «Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.» |
| Cerrar | «Si cierras, el equipo deja de revisarla.» |
| Cerrado | «Esta solicitud está cerrada» / «Abrir una nueva» |
| Denuncia → soporte | «Necesito contar algo más o seguir mi caso» |
| Privacidad lista | «Sólo tú y el equipo de soporte pueden ver esta solicitud.» |

**Frases prohibidas:** «Te responderemos en 24 horas», «respuesta inmediata», «tiempo medio de respuesta», «urgente» como opción elegible, «tu caso está siendo priorizado» sin dato del servidor.

---

## 8 · Accesibilidad por pantalla

| Pantalla | Requisitos |
|---|---|
| Lista | `h1` único; cada ticket es un enlace con nombre accesible («#A7K2, Recibido, No puedo entrar»); estado siempre en texto; foco visible |
| Triage | tarjetas como `button`; descripción asociada con `aria-describedby`; orden de tabulación natural |
| Formulario | `label` visible por campo; error junto al campo y en `role="alert"`; contador con `aria-describedby`; radios con `fieldset`/`legend` |
| Hilo | mensajes en lista ordenada; `aria-live="polite"` para el último mensaje; autor y hora en el nombre accesible |
| Composer | `Ctrl/Cmd+Enter` envía; botón deshabilitado con motivo accesible; no robar foco al llegar un mensaje |
| Estados | `StatePanel` ya usa `role="status"`/`alert`; no duplicar anuncios |

Contraste AA con tokens; sin colores nuevos; sin información sólo por color.

---

## 9 · Analítica propuesta (sin PII)

No se instrumenta en este brief. Si existe analítica, los eventos permitidos son:

| Evento | Propiedades permitidas |
|---|---|
| `support_opened` | origen (`perfil`, `ajustes`) |
| `support_triage_selected` | puerta (`A`/`B`/`C`/`D`) |
| `support_ticket_created` | categoría, urgencia, `ticketId` seudonimizado |
| `support_ticket_replied` | `ticketId`, autor (`user`/`support`) |
| `support_ticket_closed` | `ticketId`, quién cerró |
| `support_error_shown` | código de fallo, pantalla |

**Nunca:** asunto, descripción, nombre, correo, contenido de la denuncia, identidad de terceros.

---

## 10 · Trazabilidad especificación → mapa

| Sección de la especificación | Pantallas del mapa |
|---|---|
| USER FLOWS F1 | Entrada de Ajustes → `/soporte` |
| F2 | `SupportTriage` |
| F3 | `SupportTicketForm` → `SupportReceipt` |
| F4 | `/soporte` + `/soporte/$ticketId` |
| F5 / F6 | `SupportThread` + notificaciones |
| F7 | `SupportClosedNotice` |
| F8 | `ReportToSupportLink` + `?relacion=denuncia:<id>` |
| F9 | Aviso previo de cuenta comprometida |
| F10 | Matriz de estados (offline/error/session) |
| REPORT VS SUPPORT BOUNDARY | Triage A vs. B/C/D |
| NOTIFICATION DEPENDENCIES | §5 |
| BACKEND/CONTRACT DEPENDENCIES | §6 |
| SECURITY/PRIVACY | Rutas `_app` + `privateHead` + copy |
| P0 MINIMUM | Rutas 1–4 y estados de §3 |

---

## 11 · P0 mínimo del mapa

1. Ruta `/soporte` con lista, empty, pending y CTA.
2. Ruta `/soporte/nuevo` con triage, formulario, validación desde reglas y recibo.
3. Ruta `/soporte/$ticketId` con hilo, respuesta y cierre.
4. Fila «Ayuda y soporte» en Ajustes.
5. Derivación posterior a denuncia.
6. Estados de §3 completos, sin datos de ejemplo.
7. Sin adjuntos, sin SLA, sin panel de agente, sin push.

---

## 12 · Veredicto

`V2_SUPPORT_TICKETS_UX_SPEC_READY`

Mapa de pantallas entregado en modo `DESIGN_ONLY / FRONTEND_SPEC_ONLY`. **Ninguna ruta, componente ni operación creada; ningún archivo de V1 o V2 modificado; sin backend, sin SQL, sin Supabase, sin contratos, sin Production, sin deploy, sin tocar Agent 2 ni Agent 3.**
