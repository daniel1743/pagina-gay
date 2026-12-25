# V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1

**Gate:** `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / UX / COPY / ADMIN / NOTIFICACIONES
**Modo:** `PRODUCT / DESIGN CONTRACT ONLY`
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1` · Contrato `2.0.0-design.2` · `capabilitiesRevision r7-design2-20261022.1`
**Frontend canónico:** `v2-integration/approved` (no versionado en Git — ver `chactivo-approved-no-esta-en-git`)

```
SQL_EJECUTADO              = NO
BACKEND_MUTADO             = NO
PRODUCTION_TOCADO          = NO
DEPLOY                     = NO
PANEL_ADMIN_CREADO         = NO
CANAL_DE_SOPORTE_ACTIVADO  = NO
CONTRATO_MODIFICADO        = NO
```

**Qué es esto.** El contrato de producto que cierra soporte **sin fingir que existe backend**. No implementa, no diseña SQL, no toca contratos. Define qué es cada cosa, quién puede hacerla, qué datos cruzan y qué ve la persona.

**Qué NO es esto.** No es una re-especificación. El producto de soporte ya tiene **doce documentos** cerrados en la raíz del repo; este gate los **reconcilia** con su propio encargo y cierra lo que quedaba abierto: la frontera con staff, los subtemas, las cuatro capas de privacidad y el nombre de la superficie interna.

---

## §0 · Base medida (no asumida)

| Objeto | Estado real | Evidencia |
|---|---|---|
| Rutas `/soporte`, `/soporte/nuevo`, `/soporte/$ticketId` | **Existen**, sirven `SupportUnavailable`: título de estado, sin formulario, salidas `/faq` y `/legal/normas` | `src/routes/_app/soporte/{index,nuevo,$ticketId}.tsx` (9/13/9 líneas), `src/components/v2/SupportUnavailable.tsx` |
| Entrada «Ayuda y soporte» | Presente en el menú de cuenta, navega a `/soporte` | `src/components/v2/layout/AppShell.tsx:67` |
| Alcanzabilidad | **Bloqueada sin elegibilidad**: `_app` monta `EligibilityGate` y sólo pinta hijos con `eligible` o `bootstrap`+incorporación | `src/routes/_app.tsx:4`, `EligibilityGate.tsx:61` |
| Puertos de soporte | `src/proposals/support.ts` — 6 operaciones de cliente, adapter `BACKEND_NOT_READY`, **sin importadores fuera de tests** | grep `v2/Support` → sólo `src/test/support-tickets.test.tsx` |
| Grupo `support` en el contrato | **0 operaciones**. Manifiesto: 102 operaciones, 0 `available: true` | `capabilities.json`, `V2_SUPPORT_NOVEDADES_PWA_ADMIN_HIDDEN_FRONTEND_RECONCILIATION_R1.md:19,23` |
| Eventos de notificación | **19 canónicos**, 8 categorías, 9 `intent`; los 3 de soporte **con copy cerrado** | `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md:78-80`, `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_R1.md:263-276` |
| Categorías de ticket | **`cuenta · app · otro`** + 4 subtemas + 3 urgencias | `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_R1.md:1.2`, `src/proposals/support.ts` |
| Estados | **5** (`recibido · en_revision · esperando_usuario · resuelto · cerrado`) | `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_R1.md:80`, `src/proposals/support.ts` |
| Roles de staff | **5** (`owner · admin · supervisor · moderator · support`), `AUTH-1/2/3` cerradas | `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1.md:93-98` |
| Sustrato de staff | **`staff_memberships` no existe físicamente**. Hoy: `profiles.role` binario + `is_admin_user()` compartido | `V2_SUPPORT_STAFF_OPERATIONS_SPEC_R1.md:0.2` |
| Superficie de staff en V2 | **Ninguna**. `/admin` → 404 con salida; `adminPrototype = NOT_NEEDED_V2` | `…ADMIN_HIDDEN_FRONTEND_RECONCILIATION_R1.md:56,117` |
| Retención de soporte | `R-CLASS-SUPPORT` → **`PENDING`**, sin plazo numérico | `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2.md:150` |
| Canal legal (derechos) | `OI-03` — **dato del owner pendiente**, bloqueado además por `D-SUP-02` | `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md:261-265` |

**Lectura en una línea:** soporte está **especificado de punta a punta y construido de ninguna manera**. La UI honesta existe y no miente; el producto está cerrado; lo que falta es sustrato (backend), no decisión.

---

## §0.1 · Tres premisas del encargo que la base desmiente

Se dicen antes de usarlas, porque el resto del documento depende de ellas.

### Corrección 1 — `18/21` no es `21/21`, y dos de los tres «eventos que faltan» están excluidos a propósito

El encargo pide cerrar `support_ticket_created`, `support_ticket_updated` y `support_ticket_closed`, y da la taxonomía como **18/21**.

Medido: el conjunto canónico tiene **19 eventos** y **ya incluye `support_ticket_closed`**. Los otros dos **no faltan: están rechazados por escrito**:

| Nombre del encargo | Estado real | Dónde |
|---|---|---|
| `support_ticket_closed` | **Ya definido**, con copy, `intent`, privacidad y dedupe | matriz de copy `:80` |
| `support_ticket_created` | **Excluido**: «Acción propia y con recibo en pantalla (S5)» | matriz de copy `:177`; aceptación `:223`; criterio **AC-N-02 exige su ausencia** `:318` |
| `support_ticket_updated` | **Excluido**: «El usuario no ve un cambio que no le afecta; un evento genérico obliga a inventar copy vago» | aceptación `:224`; matriz `:181` (todo cambio interno → «Nada») |

Suma real: **19 definidos**. La aritmética `18 + 3 = 21` cuenta como ausente uno que existe y como ausentes dos que se decidió no tener. **`NOTIFICATION_TAXONOMY_CONTRACT = 19/19 READY`** contra el conjunto canónico, y **`19/21`** sólo contra el objetivo hipotético del encargo, donde los 2 ausentes son `EXCLUDED_BY_APPROVED_DECISION`, no `GAP`.

Crearlos al pie de la letra **revertiría una decisión aprobada** y rompería la regla «una acción = una notificación» en el peor sitio: el momento en que alguien crea un caso y la pantalla ya se lo está confirmando. El coste de la reversión está en §H.4, con nombre y precio.

### Corrección 2 — Las siete categorías planas no son siete: son tres con subtemas

El encargo ofrece evaluar `ACCESS_ACCOUNT`, `REGISTRATION`, `PHOTO_PROFILE`, `PRIVACY_DATA`, `TECHNICAL`, `BILLING_FUTURE`, `OTHER`. Ya existe un modelo **decidido** —`cuenta · app · otro` + 4 subtemas + 3 urgencias— servido por `support.getRules`, con la regla dura **«cero categorías en el cliente»** (`AC-S-03`). El mapeo está en §C. **No se adopta la lista plana**; el coste de adoptarla es una enmienda de contrato y una migración de un vocabulario que hoy tiene cero filas.

### Corrección 3 — `/soporte/tickets` no es una ruta nueva: duplica `/soporte` y colisiona con `$ticketId`

El encargo propone cuatro superficies de usuario: `/soporte`, `/soporte/nuevo`, `/soporte/tickets`, `/soporte/tickets/:id`. Las rutas canónicas existentes son **`/soporte` (lista), `/soporte/nuevo`, `/soporte/$ticketId`**. Añadir `/soporte/tickets` crea dos URLs para la misma lista y, peor, introduce un segmento estático hermano de `$ticketId`: cualquier enlace a `/soporte/tickets` sin esa ruta cargaría **la ficha de un ticket con id `tickets`**. Ver §I.1.

---

## §A · Separación de los cuatro canales

Cuatro cosas distintas que el producto tiende a fundir. Fundirlas es el defecto caro: quien denuncia acaba en una cola de ayuda, y quien pide ayuda acaba denunciando sin querer.

| | **Soporte informativo** | **Ticket** | **Denuncia (safety)** | **Canal legal / privacidad** |
|---|---|---|---|---|
| **Qué es** | Preguntas frecuentes, normas, estado del servicio | Un caso propio con un hilo y un estado | Reportar conducta o contenido ajeno | Ejercicio de derechos y consultas legales |
| **Quién atiende** | Nadie: es lectura | Rol `support` (`SUPPORT_*`) | `moderator`/`supervisor` | `owner`/`admin` con asesoría jurídica |
| **Qué produce** | Nada | Ticket con referencia | Caso de moderación con 6 estados | Respuesta fuera de producto cuando exista canal |
| **Notifica** | No | 3 eventos de §H | `report_status_changed` (P1) | No (no hay canal) |
| **Retención** | — | `R-CLASS-SUPPORT` `PENDING` | `R-CLASS-MODERATION` 12/24 m | `R-CLASS-LEGAL_HOLD` |
| **Estado hoy** | **Existe** (`/faq`, `/legal/normas`) | **No existe backend** | **No existe backend** | `OI-03` **pendiente del owner** |

### §A.1 Reglas de frontera (inviolables)

1. **Un ticket nunca se convierte en denuncia.** Ni automática ni por un botón de staff. El equipo responde explicando el flujo y cierra con disposición `redirected_report` (§E.3). Decidir por la víctima la expone a un proceso que no pidió.
2. **Una denuncia nunca se convierte en ticket.** El recibo de denuncia puede ofrecer «necesito contar algo más» → `/soporte/nuevo?relacion=denuncia:<id>`; el ticket guarda **sólo el id opaco**, nunca el texto, el motivo ni las pruebas (`parseSupportRelation`).
3. **El ticket no sustituye al canal legal.** Una petición de acceso, rectificación, supresión u oposición **no se resuelve en un ticket**: se registra, se confirma recepción sin prometer plazo y se escala (§E.3). El canal publicable es `OI-03` y está pendiente; **no se inventa un correo** (`D-SUP-02`).
4. **El soporte informativo no es un ticket a medias.** Es lectura. No recoge datos, no pide sesión, no ofrece formulario.
5. **Seguridad no es una categoría.** Es una urgencia: una cuenta comprometida es `cuenta` + `cuenta_comprometida`; mi seguridad personal es `cuenta` u `otro` + `seguridad`.

### §A.2 `D-SUP-01` — el soporte informativo se alcanza **antes** de la elegibilidad

**Decisión cerrada del gate, y hoy incumplida en código.** `_app` exige `eligible`; quien está atascado en la incorporación —el caso que más necesita leer ayuda— no puede abrir `/soporte` (`s5` del gate de reconciliación).

`D-SUP-01` no es una pregunta abierta: es un requisito. Dos formas aceptables, **una sola se elige** (decisión de diseño de CIAN, no del owner):

| Forma | Qué implica |
|---|---|
| **A** — sacar la superficie informativa fuera de `_app` (p. ej. `/ayuda`, `publicHead`) y dejar `/soporte` como el canal con sesión | Rompe la ruta actual; exige decidir qué ve quien ya tiene sesión |
| **B** — mantener `/soporte` en `_app` y añadir una salida de ayuda en `EligibilityGate` | No rompe URLs; añade una acción al gate |

**Recomendación: B.** Conserva la URL que ya está en el menú y en los enlaces, y resuelve el caso real añadiendo una sola salida donde hoy hay un callejón. A no gana nada que B no dé, y cuesta una ruta nueva con su SEO y sus pruebas.

Lo que **no** cambia: el **ticket** exige sesión y elegibilidad plena. Un usuario a medio onboarding no abre casos: no tiene cuenta que soportar todavía, y permitirlo crea la cola de «no puedo terminar de registrarme» con usuarios que el sistema no sabe identificar.

---

## §B · Quién puede abrir un ticket

| Actor | ¿Puede abrir ticket? | Qué ve | Por qué |
|---|---|---|---|
| **Visitante** (sin sesión) | **No** | Soporte informativo + `/faq`. `AUTH_REQUIRED` si intenta entrar a un ticket | Sin identidad no hay autor ni hilo que proteger; un formulario anónimo es un vector de abuso sin contrapartida |
| **Autenticado, onboarding incompleto** | **No** | Salida de ayuda en el gate (`D-SUP-01`, forma B); **no** formulario | No hay cuenta completa; el estado de incorporación no debe convertirse en cola de soporte |
| **Autenticado, elegible** | **Sí** | Las cuatro superficies de §I | El caso base |
| **No puede iniciar sesión** | **No hay camino en P0** | Recuperación de contraseña; mensaje honesto de que el canal de tickets requiere sesión | **Consecuencia directa de `D-SUP-02`**: sin buzón verificado no hay correo de respaldo. Ver decisión `S-01` en el packet |
| **Cuenta restringida (`access_restricted`)** | **Sí** | Ticket abierto; **el motivo de la restricción no lo ve soporte** | Puede pedir ayuda general. «¿Por qué me restringieron?» es **apelación**, no soporte → §E.3 |
| **Cuenta en gracia de baja** (`D-ACCDEL-01 = A + 7 días`) | **Sí** | Ticket abierto; el equipo **no puede cancelar la baja** | La cancelación es una operación de cuenta, no de soporte. El ticket registra la petición y se escala; nadie debe prometer cancelarla desde el hilo |
| **Cuenta ya eliminada** | **No** | `AUTH_REQUIRED` | No hay sesión ni sujeto de datos. Lo que llegue después es petición legal (`OI-03`), no ticket |

### §B.1 Reglas anti-abuso en la puerta

| Regla | Definición |
|---|---|
| Sin alta anónima | No existe operación sin `auth.uid()`; un ticket hereda la identidad del token |
| Sin identidad en la URL | No se acepta `authorId`, `email` ni `userId` como parámetro. El autor sale del token o no hay ticket |
| Límites del servidor | `maxOpenTickets` y `createCooldownSeconds` desde `support.getRules`; **jamás en cliente** |
| Idempotencia | `clientMutationId` estable por payload: doble clic y reintento producen **un** ticket |
| Error de límite ≠ error genérico | Al llegar al límite: mensaje explicativo con enlace al ticket abierto, no un fallo opaco |
| Sin sesión no hay reintento silencioso | `SESSION_CHANGED` descarta el borrador y nunca lo muestra a otra cuenta |

---

## §C · Categorías: por qué no se adopta la lista plana de siete

### §C.1 El modelo vigente

```
SupportCategory = 'cuenta' | 'app' | 'otro'
SupportTopic    = 'privacidad' | 'moderacion' | 'mi_contenido' | 'otro_mas'   // sólo si category='otro'
SupportUrgency  = 'normal' | 'seguridad' | 'cuenta_comprometida'
```

Servido por `support.getRules`; **una sola fuente**, y el cliente no contiene ni un literal de categoría (`AC-S-03`). `pagos` **ya se retiró** del subtema: no hay checkout, y no se abre un ticket de pago que nadie puede resolver.

### §C.2 Mapeo de la propuesta del encargo

| Categoría propuesta | A qué corresponde ya | Veredicto |
|---|---|---|
| `ACCESS_ACCOUNT` | `cuenta` (+ urgencia `cuenta_comprometida` si hay indicio de compromiso) | **Cubierta** |
| `REGISTRATION` | `cuenta` | **Cubierta** |
| `PHOTO_PROFILE` | `app` (subida, render, visibilidad de foto) | **Cubierta** |
| `PRIVACY_DATA` | `otro` + `privacidad` | **Cubierta** |
| `TECHNICAL` | `app` | **Cubierta** |
| `BILLING_FUTURE` | — | **Futuro declarado**, no categoría. Reabrir `pagos` antes de que exista cobro es prometer un canal que no puede resolverse |
| `OTHER` | `otro` + uno de 4 subtemas | **Cubierta**, y el subtema es lo que la lista plana no tiene |

### §C.3 Veredicto y por qué

**`SUPPORT_CATEGORY_MODEL = 3_CATEGORIES_4_TOPICS_3_URGENCIES`.** No se adopta el vocabulario plano.

Tres razones, en orden de peso:

1. **La urgencia es la que hoy carga `ACCESS_ACCOUNT`.** Meter «acceso» y «cuenta comprometida» en la misma categoría perdería la única señal que hace que un caso se lea primero — y esa señal **no asciende la cola por sí sola**: el usuario declara motivo, el equipo decide prioridad.
2. **Siete puertas planas no reducen la incertidumbre; la mueven.** Con tres categorías y cuatro subtemas, `otro` obliga a elegir de qué se habla; con siete planas, «Otra» y «Técnico» absorben casi todo y el equipo tiene que re-clasificar a mano.
3. **Cambiarlo cuesta contrato, tipos y pruebas para cero filas.** El vocabulario actual está en `src/proposals/support.ts`, en la matriz de aceptación y en `support.getRules`. No hay datos que migrar, pero hay tres artefactos que se reescriben para decir lo mismo de otra forma.

**Lo que sí se adopta del encargo:** la advertencia de no tener treinta categorías, y el rechazo de `BILLING` en P0. Ambos ya estaban.

---

## §D · Ciclo de vida

### §D.1 Equivalencia de nombres

| Encargo | Canónico | Nota |
|---|---|---|
| `OPEN` | `recibido` | El estado que sigue al alta |
| `IN_REVIEW` | `en_revision` | Efecto, no acción suelta |
| `WAITING_USER` | `esperando_usuario` | Sólo existe si **hay un mensaje** que lo explica |
| `RESOLVED` | `resuelto` | Reabrible por respuesta del usuario |
| `CLOSED` | `cerrado` | **Terminal en P0** |

**Se mantiene el vocabulario español.** Está en los tipos, en `support.getRules` y en el copy visible; traducir a inglés obligaría a un mapa en cada frontera para ganar nada. **No hay `spam` como estado de usuario**: es una disposición interna y el autor ve `cerrado`, sin motivo — mostrar «spam» es una acusación sin defensa.

### §D.2 Transiciones

| Desde | Hacia | Quién | Efecto en el hilo | ¿Notifica? |
|---|---|---|---|---|
| — | `recibido` | Usuario crea | Primer mensaje | ❌ recibo en pantalla |
| `recibido` | `en_revision` | Soporte abre | — | ❌ |
| `recibido`/`en_revision` | `esperando_usuario` | Soporte **con mensaje** | Mensaje del equipo | ✅ `support_ticket_reply` |
| `recibido`/`en_revision` | `resuelto` | Soporte resuelve | Aviso de sistema | ✅ `_resolved` si no hay mensaje |
| cualquiera ≠ `cerrado` | `cerrado` | Soporte cierra | Hilo en lectura | ✅ `_closed` si no hay mensaje |
| `esperando_usuario` | `en_revision` | Usuario responde | Su mensaje | ❌ |
| `resuelto` | `en_revision` | Usuario responde | Su mensaje | ❌ |
| `resuelto` | `cerrado` | Usuario cierra | Hilo en lectura | ❌ |

### §D.3 Reapertura y cierre automático

- **Reapertura: fuera de P0** (`OD-S4`). `cerrado` es terminal. La vía es una solicitud nueva, y la UI lo dice sin dramatizar. Sin ventana aprobada, reabrir convierte `cerrado` en una mentira y crea dos caminos para el mismo caso.
- **Auto-cierre: no existe.** No hay política; la UI no insinúa plazo ni cuenta atrás.
- **SLA: no existe.** Ninguna superficie muestra estimación, barra de progreso ni «posición en la cola». El estado y la última actividad son lo único que se declara.

---

## §E · Roles de staff y frontera de `support`

### §E.1 Los cinco roles

| Rol | Qué es | Tocamiento con soporte |
|---|---|---|
| `owner` | Máxima autoridad | Concede `admin`; no opera la cola por defecto |
| `admin` | Administración operativa | **Concede y revoca** `supervisor`/`moderator`/`support` (`D-MOD-01=B`); no ve tickets sin membresía `support` |
| `supervisor` | Moderación senior | **Cero** relación con tickets. Recibe escalados de moderación, no de soporte |
| `moderator` | Moderación | **Cero**. `support` no concede ni recibe nada de aquí |
| `support` | Cola e hilo de soporte | **Sólo** esto. Cero moderación, cero rewards, cero eventos |

**Composición:** una persona puede tener varias membresías; las capacidades se suman, **cada operación exige la suya** (`ST-06`). `AUTH-3` es la regla que lo hace verdad: tener `support` no añade moderación, y tener `moderator` no añade soporte.

### §E.2 Capacidades y acciones

`SUPPORT_VIEW` (leer cola, hilo y notas) · `SUPPORT_HANDLE` (asignar, responder, anotar) · `SUPPORT_CLOSE` (resolver, cerrar, disponer). Siete acciones (`assign`, `unassign`, `internalNote`, `setDisposition`, `staffReply`, `staffResolve`, `staffClose`), **ninguna** de las cuales es «cambiar estado».

**`SUPPORT_VIEW` no se agrupa con escritura; `SUPPORT_HANDLE` no incluye cerrar.** La configuración razonable por defecto es tener `VIEW` + `HANDLE`, y `CLOSE` sólo para quien decide disposiciones.

`staff_memberships` **no existe físicamente**; `profiles.role` y `is_admin_user()` pueden coexistir durante la transición pero **no son la autoridad final** de esta consola (`AUTH-1`).

### §E.3 Escalado — y lo que el escalado **no** es

El encargo pide «ruta de escalado explícita». La hay, y su límite es el mismo que el de todo lo demás: **escalar no transfiere autoridad**.

| Situación en un ticket | Destino | ¿Crea caso de moderación? | Qué ve el usuario |
|---|---|---|---|
| Conducta o acoso de un tercero | Responder + cerrar con `redirected_report`, señalando el flujo de denuncia | **No** | Instrucción de dónde denunciar; nada del contenido copiado |
| Amenaza a una persona del equipo | Escalar a `admin`/`owner` como **alerta interna** | **No** | Nada automático; no se acusa a nadie dentro del hilo |
| Petición legal (acceso, supresión, oposición) | Escalar a `owner`/`admin`; registrar recepción | **No** | Confirmación de recepción **sin plazo**; el canal publicable es `OI-03`, pendiente |
| Indicio de cuenta comprometida | Escalar a `admin`; guiar el cambio de contraseña | **No** | Instrucciones de protección; **nunca** se piden códigos |
| «¿Por qué me restringieron?» | Redirigir a apelación (moderación) | **No** | El nombre exacto de dónde apelar; soporte **no ve** el motivo |
| Solicitud de cancelar una baja en gracia | Escalar a `owner`; la operación no es de soporte | **No** | Confirmación de recepción; **no** prometer la cancelación |
| Error de la app con impacto en seguridad | Escalar a `admin`/`owner` como incidencia técnica | **No** | Confirmación; sin diagnóstico inventado |

**Regla dura: `TICKET_NEVER_BECOMES_MODERATION_CASE_AUTOMATICALLY = TRUE`.** Un ticket escalado no otorga a nadie `moderator`, no abre un caso de los seis estados y no expone a soporte el motivo de una sanción. Lo que viaja es una **referencia** para que alguien con la capacidad correcta decida.

**Lo que soporte no puede hacer nunca:** ver un chat privado, ver denuncias, ver sanciones, ver auditoría de moderación, aplicar una medida, conceder membresías.

---

## §F · Datos mínimos del ticket

| Campo | Obligatorio | Origen | Nota |
|---|---|---|---|
| `subject` | Sí (1–160) | Usuario | **Nunca en notificación ni push** (puede decir «me han hackeado») |
| `description` | Sí | Usuario | Primer mensaje del hilo; nunca en notificación |
| `category` | Sí | Derivada de la puerta B/C/D | Nunca elegida en cliente |
| `topic` | Sólo si `otro` | Usuario | Cuatro valores cerrados |
| `urgency` | Sí | Usuario declara motivo | No asciende la cola |
| `relatedReportRef` | No | `?relacion=denuncia:<id>` | Id opaco; **nunca** el contenido |
| `clientMutationId` | Sí | Cliente | Idempotencia |

### §F.1 Lo que el producto **no pide nunca**

Contraseña · códigos de verificación o MFA · datos bancarios o de tarjeta · documento de identidad · selfie o documento de verificación · capturas de conversaciones privadas con terceros.

Aviso persistente encima del formulario: **«No compartas contraseñas ni códigos. El equipo nunca te los pedirá.»**

### §F.2 Si el usuario los envía igualmente

| Situación | Regla |
|---|---|
| Pega una contraseña | Se le pide cambiarla de inmediato; **el texto no se cita en la respuesta**, no se copia a una nota y no entra en el `metadata` de auditoría |
| Pega un código de un solo uso | Se le pide no reutilizarlo; no se valida, no se prueba |
| Adjunta un documento | Los adjuntos **no existen en P0** (`OD-S3`); si llegara por otro medio, no se almacena en el ticket |

**El `metadata` de auditoría nunca contiene cuerpos.** Ni el de una nota, ni el de una respuesta, ni PII del usuario: el id basta.

---

## §G · Privacidad: cuatro capas y su régimen

El encargo pide cuatro niveles. Se definen, y cada uno responde a cuatro preguntas: **qué es**, **quién lo ve**, **cruza al cliente**, **qué clase de retención le aplica**.

| Capa | Qué contiene | Quién la ve | ¿Cruza al cliente? | Retención |
|---|---|---|---|---|
| **`USER_PROVIDED`** | Asunto, descripción, mensajes del autor, referencia de denuncia (id) | Autor y `SUPPORT_VIEW` | Sí, al autor; nunca a terceros | `R-CLASS-SUPPORT` |
| **`SYSTEM_METADATA`** | Estado, categoría, subtema, urgencia declarada, `createdAt`, `lastActivityAt`, `messageCount` | Autor (los suyos) y staff | Parcial: el autor ve estado, no urgencia interna ni prioridad | `R-CLASS-SUPPORT` |
| **`SENSITIVE_CONTEXT`** | Credenciales, códigos, datos bancarios o documentos que el usuario haya pegado, y cualquier indicio de compromiso | **Nadie en forma íntegra.** Se reconoce la existencia y se pide cambio | **No** | No se almacena como tal: se purga del cuerpo cuando se detecta |
| **`MODERATION_CONTEXT`** | Motivo de una restricción, estado de una denuncia, medidas, identidad de quien denunció | `moderator`+ **con membresía de moderación** | **No** | `R-CLASS-MODERATION` 12/24 m |

### §G.1 Reglas de proyección

1. **La supresión va en servidor, no en la pintura.** El cliente **no recibe** `assignedTo`, `internalPriority`, `disposition`, `authorUserId` ni notas internas. Un campo filtrado en React sigue viajando en el payload y no es una defensa.
2. **Un ticket ajeno es `NOT_FOUND`, no `FORBIDDEN`.** `FORBIDDEN` confirma que existe.
3. **La identidad del equipo es alias y rol** («Equipo de soporte»). Nunca un nombre, nunca un correo personal. Nombrar a una persona crea expectativa de disponibilidad.
4. **`email` y `usernameSnapshot` no están en la cola.** Existen en el sustrato legacy (`tickets.sql:6-7`) y son PII duplicada. Si alguna vez hicieran falta, se piden en el detalle con motivo.
5. **Abrir el hilo no revela quién lo abrió del lado del equipo.** No hay «visto por» visible al usuario.

### §G.2 `SUPPORT_CANNOT_READ_PRIVATE_CHATS = TRUE`

No es una restricción de UI: **no existe una operación** que dé a soporte acceso a conversaciones privadas. No hay excepción por escalado, por urgencia ni por «el usuario dijo que le acosaban en privado»: en ese caso se redirige a denuncia y es moderación quien decide, con sus propias reglas y su propia auditoría.

### §G.3 `MODERATION_CONTEXT` y `AUTH-3`

Soporte **no ve** si una cuenta está restringida, ni por qué. La consecuencia se acepta entera: un usuario puede escribir «no puedo comentar» y soporte no sabe si es un fallo o una sanción. La respuesta correcta es **no adivinar**: guiar a apelación. Un icono que dijera «esta cuenta está sancionada» filtraría, por la puerta de atrás, exactamente lo que `AUTH-3` prohíbe.

---

## §H · Notificaciones: 3 eventos, definidos, sin añadir nombres

### §H.1 Los tres

| Evento | Categoría | Destinatario | Actor | Se emite cuando | Título (semántica) | Cuerpo (semántica) | `intent` | Dedupe |
|---|---|---|---|---|---|---|---|---|
| `support_ticket_reply` | `support` | Autor | Staff | Respuesta externa del equipo, **con o sin** cambio de estado | «Respuesta en tu solicitud {ref}» | «El equipo de soporte respondió.» | `support{ticketId, messageId}` | `(recipient, ticketId, messageId)`; una respuesta no leída del mismo ticket en 15 min **actualiza** la fila |
| `support_ticket_resolved` | `support` | Autor | Staff | Resolución **sin** mensaje | «Solicitud {ref} resuelta» | «Si algo sigue sin funcionar, responde en la solicitud.» | `support{ticketId, null}` | `(recipient, ticketId, 'resolved')` una vez |
| `support_ticket_closed` | `support` | Autor | Staff | Cierre **sin** mensaje | «Solicitud {ref} cerrada» | «Puedes abrir una nueva si lo necesitas.» | `support{ticketId, null}` | `(recipient, ticketId, 'closed')` una vez; **nunca** para cierres del propio usuario |

**Privacidad en los tres:** nunca el asunto, nunca la categoría, nunca la urgencia, nunca el texto de la respuesta, nunca la disposición, nunca el alias de un agente. Push, si existiera, no lleva ni alias ni referencia de contenido.

### §H.2 La regla de precedencia

```
1. Acción de soporte con mensaje externo  → support_ticket_reply   (cualquiera que sea el estado que cambie)
2. Acción de soporte sin mensaje           → el evento del estado   (_resolved | _closed)
3. Acción que no cambia lo que el usuario ve → NINGUNA
```

Sin ella, «respondió» + «resuelto» por una sola acción es el doble aviso más probable de todo el producto. Con ella, un caso con tres respuestas produce **tres** notificaciones, no seis.

### §H.3 Lo que no se notifica, y por qué

| Suceso | Motivo |
|---|---|
| Ticket creado | Acción propia; el recibo está en pantalla |
| Cambio interno (asignar, prioridad, nota, etiqueta) | El usuario no ve un cambio que no le afecta |
| «Estamos revisando» | No aporta nada accionable |
| Recordatorio de inactividad | Presiona y sugiere una urgencia que el equipo no puede cumplir (`OD-S8`) |
| Respuesta o cierre del propio usuario | Acción propia |

### §H.4 El coste exacto de revertir la decisión (si el owner insiste en `_created` / `_updated`)

No se propone. Se deja medido para que la decisión, si se toma, se tome sabiendo:

| Cambio | Qué rompe |
|---|---|
| Añadir `support_ticket_created` | **`AC-N-02` falla por definición** (exige su ausencia). Toda alta produce una notificación de un hecho que la pantalla acaba de confirmar. Además contradice la regla de producto que el propio encargo quiere preservar: «una acción = una notificación» |
| Añadir `support_ticket_updated` | Obliga a inventar copy para un hecho que no se describe: ¿qué cambió? Asignar, priorizar y etiquetar son internos; si el evento existe, el usuario recibe «tu solicitud se actualizó» y no puede hacer nada con ello. Y cada acción interna pasaría a ser externa por la puerta de atrás |
| Consecuencia de ambos | El vocabulario pasa de 19 a 21, se reescriben la matriz de copy, los criterios de aceptación y las pruebas E2E; y la regla «una acción, una notificación» deja de ser verificable porque habría dos eventos para el mismo acto |

**No hay una tercera vía honesta:** o se mantiene el conjunto de 19, o se revierte una decisión aprobada con este coste.

---

## §I · Superficies de usuario

### §I.1 Rutas: la forma canónica es la que existe

| Superficie | Ruta canónica | Estado | P0 / futuro | Depende de |
|---|---|---|---|---|
| Soporte informativo | `/soporte` (estado honesto) | **Existe** | P0 | — |
| Lista de solicitudes | `/soporte` (mismo índice, cuando haya canal) | Existe como placeholder | P0 | `listOwnTickets` |
| Nueva solicitud | `/soporte/nuevo` | **Existe** (placeholder) | P0 | `getRules`, `createTicket` |
| Detalle | `/soporte/$ticketId` | **Existe** (placeholder) | P0 | `getTicket`, `addMessage`, `closeTicket` |
| Adjuntos | — | No | **Futuro** (`OD-S3`) | Storage privado + escaneo |
| Reapertura | — | No | **Futuro** (`OD-S4`) | Ventana aprobada |
| Buscador, filtros, tabla | — | No | **Futuro** | Volumen que no existe |
| Push de soporte | — | No | **Futuro** (`OD-S7`) | Push `NOT_IMPLEMENTED_YET` |

**No se crea `/soporte/tickets` ni `/soporte/tickets/:id`.** Razones, medidas:

1. `/soporte` **ya es** la lista; una segunda URL para lo mismo obliga a decidir cuál es canónica y a mantener dos.
2. `/soporte/tickets` sería hermana estática de `/soporte/$ticketId`. Aunque el router prioriza el segmento estático, **cualquier enlace a `/soporte/tickets` cargaría la ficha con id `tickets`** mientras la ruta no exista — y si existe, `/soporte/tickets/abc` deja de ser un id de ticket.
3. La ruta del `intent` de las tres notificaciones ya está fijada: `/soporte/{ticketId}` (`AC-N-09`).

### §I.2 Estados exigidos por superficie

| Pantalla | Estado | Qué se pinta |
|---|---|---|
| Lista | `LOADING` | Esqueletos de fila, sin salto de layout |
| Lista | `EMPTY` | «No tienes solicitudes» + «Cuando escribas al equipo de soporte, verás aquí el estado y las respuestas.» |
| Lista | `ERROR` | Mensaje del puerto + «Reintentar» si es reintentable |
| Lista | `BACKEND_NOT_READY` | «Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.» **Sin botón de creación** |
| Lista | `SIN SESIÓN` | `StatePanel kind="permission"`; nunca un formulario vacío |
| Nuevo | `SUBMITTED` | Recibo con referencia corta y estado «Recibido». **Sin confeti, sin promesa, sin plazo** |
| Nuevo | `ERROR` | `FormAlert`; **el texto se conserva íntegro**; reintento con el mismo `clientMutationId` |
| Nuevo | `OFFLINE` | `StatePanel kind="offline"`; el borrador no se pierde |
| Detalle | `WAITING_USER` | Estado «Esperando tu respuesta» + el mensaje que lo explica |
| Detalle | `RESOLVED` | Estado «Resuelto» + compositor disponible (responder reabre) |
| Detalle | `CLOSED` | «Esta solicitud está cerrada» + «Abrir una nueva». **Sin compositor** |
| Detalle | ajeno / inexistente | `NOT_FOUND`, no `FORBIDDEN` |

### §I.3 Copy

**Permitido:** declarar estado y hechos. «Recibido», «En revisión», «Esperando tu respuesta», «Resuelto», «Cerrado», «Última actividad: hace 2 h», «El equipo todavía no ha respondido».

**Prohibido sin excepciones:** cualquier plazo («24 horas», «en breve», «respuesta inmediata», «normalmente tardamos») · cualquier promesa de resultado («lo solucionaremos», «vamos a eliminar esa cuenta») · pedir contraseña, códigos, documento o datos de pago · confirmar una sanción a terceros o revelar quién denunció · lenguaje de marketing en el recibo.

**Sí se puede decir lo que es cierto aunque no guste:** «No podemos prometer un tiempo de respuesta.»

### §I.4 Accesibilidad y responsive

Estados con **texto**, nunca sólo color (los cinco estados llevan etiqueta). El hilo usa `aria-live` para mensajes nuevos. Compositor sticky en móvil, al final de la tarjeta en escritorio. Foco devuelto al abrir y cerrar el `ConfirmDialog` de cierre. Sin scroll horizontal a 390 px.

---

## §J · La consola de staff: nombre y forma

### §J.1 El problema del nombre

El encargo lo pide explícitamente y acierta: **no llamarla «Admin»**. Tres razones ya decididas:

1. **`adminPrototype = NOT_NEEDED_V2`** en el manifiesto. `/admin` no existe y da 404 a propósito.
2. **«Admin» es una de las cinco membresías**, no la superficie. Llamar «Admin» a una consola que un `support` sin moderación puede abrir afirma una autoridad que esa persona no tiene.
3. **`AUTH-3`** existe precisamente para que soporte no arrastre moderación. El nombre de la superficie es la primera prueba de si se entendió.

### §J.2 Nombre propuesto

```
STAFF_SURFACE_NAME = «Centro de soporte»
```

Con «Bandeja de soporte» aceptado como nombre de la **sección interna** (la cola), no de la consola. Se descartan: «Admin», «Panel de administración», «Backoffice», «Moderación», «Consola», «Helpdesk».

**Etiqueta en la navegación de staff:** «Soporte». Una palabra, sin adjetivos, al mismo nivel que «Moderación» (que es otra superficie, de otra membresía).

### §J.3 Ruta y aislamiento

```
/equipo/soporte            → cola
/equipo/soporte/{ticketId} → detalle
```

Namespace propio **fuera de `_app`**. Razones: `_app` está gobernado por `EligibilityGate`, que razona sobre elegibilidad de producto y no sobre membresías de staff; y meter staff dentro de `_app` haría que un miembro con `SUPPORT_VIEW` sin cuenta elegible no pudiera trabajar. La guarda de `/equipo/**` es `staff_memberships` + capacidad, **resuelta en servidor**; el cliente sólo decide si dibuja el enlace.

**`/equipo/soporte` no colisiona con `/soporte/$ticketId`** porque vive en otro árbol: es exactamente la razón por la que se elige.

### §J.4 Qué es y qué no es

| Es | No es |
|---|---|
| Cola de casos con `awaitingStaff` | Un panel de administración |
| Detalle con hilo, notas internas y acciones | Un lugar donde se concede permiso |
| Superficie de `support` | Una superficie de moderación |
| Lista de campos de §E/§1.1 del spec de staff | Un CRM, un exportador, un sistema de métricas |

**No hay contador de no leídos por persona.** `awaitingStaff` responde «¿esto espera a alguien de nuestro lado?» sin estado por-persona que se desincroniza cuando dos personas miran el mismo caso.

**No se construye hoy.** No hay operaciones, ni membresías, ni una sola fila. Esta sección fija nombre, ruta y límites para que nadie improvise «un admin» cuando llegue el primer backend.

---

## §K · Seguridad y abuso

| Vector | Regla |
|---|---|
| **Spam masivo** | `maxOpenTickets` + `createCooldownSeconds` desde `support.getRules`; al límite, mensaje con enlace al ticket abierto |
| **Duplicados** | Detección en servidor de ticket casi idéntico reciente → devuelve el existente y la UI dice «Ya recibimos una solicitud muy parecida» con enlace. **No** se crea otro |
| **Ticket como denuncia** | No se acepta: la puerta A del triage manda a `/seguridad` y **no crea ticket**. Si alguien describe contenido ajeno dentro de `mi_contenido`, el copy guía sin detección automática |
| **Denuncia como ticket** | El recibo de denuncia ofrece «necesito contar algo más», que abre un ticket **vacío de contenido**, con sólo el id opaco |
| **Acoso a staff** | No existe mensajería directa: el usuario escribe al «Equipo de soporte», nunca a una persona. Insultos o amenazas: se responde si hay algo que responder, se cierra con disposición, y una **alerta interna** avisa a `admin`/`owner`. Sancionar la cuenta es de moderación, **nunca de soporte** |
| **Amenazas creíbles** | Escalado a `owner` como alerta; no se acusa dentro del hilo; no se copia el contenido a ningún otro sistema |
| **Suplantación** | Sin identidad en la URL ni en el cuerpo; el autor sale del token. No existe «ticket en nombre de» |
| **Enumeración** | Ticket ajeno → `NOT_FOUND`; ids opacos; sin URL compartible (`privateHead`, noindex) |
| **Redirección a otro flujo** | Siempre se redirige **antes** de crear un caso paralelo; una respuesta explica dónde, y se cierra con disposición. Nunca dos casos para un hecho |

---

## §L · Retención

```
SUPPORT_RETENTION_CLASS    = R-CLASS-SUPPORT
RETENTION_DURATION         = PENDING_LEGAL_REVIEW_AND_PURGE
```

| Aspecto | Estado |
|---|---|
| Clase | `R-CLASS-SUPPORT` — «Asistente y soporte», criterio `C-19` |
| Plazo | **`PENDING`**. No se escribe 6, 12 ni 24 meses |
| Precedencia | `R-CLASS-LEGAL_HOLD` > `R-CLASS-MODERATION` > `R-CLASS-SUPPORT` |
| Notas internas | **Heredan la retención del ticket**. No crean una clase propia |
| Auditoría | Sigue a la clase del objeto auditado; no se duplica |
| Purga | Sin automatismo aprobado. No se promete en UI |

**Lo que la UI puede decir sobre borrado: nada.** Ni «se elimina en X», ni «se conserva Y meses», ni «puedes pedir el borrado desde aquí». `OD-S2` recomendaba 12 meses **como recomendación**; el contrato legal lo mantiene `PENDING` y `LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES`. Escribirlo en la UI sería una declaración de privacidad falsa.

---

## §M · Decisiones del owner

| ID | Pregunta | Bloquea | Estado |
|---|---|---|---|
| `S-01` | ¿Hay canal para quien **no puede iniciar sesión**? | El copy de `/soporte` para el caso «no puedo entrar» | **`PENDING`** — es la única nueva |
| `OD-S1` | ¿Quién atiende y en qué horario? | **Lanzar**, no construir | `PENDING` (operativa; no toca este contrato) |
| `OD-S2` | ¿Cuánto se conservan tickets y mensajes? | Pronunciar un plazo en la UI | **Absorbida** por `R-CLASS-SUPPORT = PENDING` |
| `OD-S3` | ¿Adjuntos en P0? | — | **`NO_EN_P0`** (adoptada en las specs de implementación) |
| `OD-S4` | ¿Reapertura? | — | **`NO_EN_P0`** (adoptada) |
| `OD-S5` | ¿Categoría `safety` propia? | — | `PENDING` antes de Production; hoy `system`, sin bloqueo |
| `OD-S6` | ¿`report_status_changed` en P0? | Alcance | Recomendación: **P1** |
| `OD-S7` | ¿Push de soporte en P0? | Alcance | Recomendación: **no** |
| `OD-S8` | ¿Recordatorio de ticket inactivo? | — | **`NO_EN_P0`** (adoptada) |

**No se reabre ninguna.** Las cuatro que el packet anterior ya dio por cerradas por alcance (`OD-S3`, `OD-S4`, `OD-S7`, `OD-S8`) siguen cerradas. Las únicas con consecuencia de producto viva son `S-01` (nueva, §B) y `OD-S1` (operativa).

Detalle completo en **`V2_SUPPORT_TICKETS_OWNER_DECISION_PACKET_R1.md`**.

---

## §N · Handoff de backend

Resumen; el detalle está en **`V2_SUPPORT_TICKETS_BACKEND_HANDOFF_R1.md`**.

- **Grupo `support` ausente del manifiesto** — es el bloqueo raíz: sin él, `gatePorts` responde `BACKEND_NOT_READY`.
- 6 operaciones de cliente + 3 de administración; **3 no cruzan al cliente**.
- 3 eventos, 1 categoría `support`, 1 `intent` `support`.
- Supresión y autorización **en servidor**; `NOT_FOUND` al cliente.
- `staff_memberships` es prerrequisito de la consola y **no existe**.
- 12 casos de QA propuestos; ninguno ejecutado.

## §O · Handoff de frontend

Resumen; el detalle está en **`V2_SUPPORT_TICKETS_FRONTEND_HANDOFF_R1.md`**.

- Tres pantallas **ya escritas** (`SupportHome`, `SupportTicketList`, `SupportNew`, `SupportThread`) y **no cableadas**: cero importadores fuera de tests. Decisión: **no se cablean** hasta que exista canal certificado.
- Lo único ejecutable hoy: la salida de ayuda en `EligibilityGate` (`D-SUP-01`, §A.2) y las correcciones de copy.
- Las tres rutas siguen sirviendo `SupportUnavailable`. Un formulario que termina en `BACKEND_NOT_READY` es peor que no tenerlo.

---

## §P · Verificación

| Comprobación | Resultado |
|---|---|
| Documentos de soporte localizados en la raíz | **12** |
| Premisas del encargo corregidas | **3** (§0.1) |
| Eventos de notificación definidos | **3/3** (`reply`, `resolved`, `closed`) |
| Eventos añadidos al conjunto canónico | **0** |
| Categorías propuestas mapeadas al modelo vigente | **6 de 7** (la séptima es futuro) |
| Roles de staff con frontera explícita | **5/5** |
| Capas de privacidad definidas | **4/4** |
| Decisiones nuevas del owner | **1** (`S-01`) |
| SQL ejecutado · backend mutado · producción tocada · deploy | **NO · NO · NO · NO** |

```
SUPPORT_INFORMATIONAL_CONTRACT   = READY
SUPPORT_TICKET_PRODUCT           = READY
SUPPORT_STAFF_ROLE               = DEFINED
SUPPORT_PRIVACY_MODEL            = DEFINED
SUPPORT_NOTIFICATION_EVENTS      = 3/3 DEFINED
NOTIFICATION_TAXONOMY_CONTRACT   = 19/19 READY (2 EXCLUIDOS POR DECISIÓN APROBADA; 19/21 contra el objetivo del encargo)
SUPPORT_RETENTION_CLASS          = DEFINED (R-CLASS-SUPPORT · PENDING_LEGAL_REVIEW_AND_PURGE)
SUPPORT_OWNER_DECISIONS_PENDING  = 1
```

**Veredicto:** `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_READY_FOR_OWNER_REVIEW`

**Por qué READY y no BLOCKED.** El producto está cerrado: qué es cada canal, quién puede abrir un caso, qué estados existen, qué datos cruzan, qué eventos se emiten, qué ve el usuario y qué nombre tiene la consola. Lo que falta es **sustrato** —grupo `support` en el manifiesto, `staff_memberships`, backend— y eso es un bloqueo de implementación, no un hueco de contrato. El único hueco de producto es `S-01`, y está aislado: no bloquea ni una línea de lo demás.

**Una cosa que no se va a fingir:** el canal de tickets **no existe**. Las tres rutas siguen sirviendo `SupportUnavailable`, y deben seguir así hasta que exista backend certificado.

**STOP. NO SQL. NO Production. NO deploy.**
