# V2 · MAPA DE DEPENDENCIAS DE CAPACIDADES — SOPORTE (R1)

**Modo:** `PRODUCT_CONTRACT_REQUIREMENTS_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1` · contrato `2.0.0-design.2`
**Hermano:** `V2_SUPPORT_TICKETS_IMPLEMENTATION_REQUIREMENTS_R1.md`

> Qué necesita cada pieza para existir, quién la construye y qué la bloquea. **No se implementa nada**: sin frontend, sin backend, sin SQL, sin Supabase, sin deploy, sin tocar contratos.

---

# 0 · Resumen

| | |
|---|---|
| Capacidades de cliente | **6** |
| Capacidades de administración | **3** (fuera del contrato de cliente) |
| Capacidades de notificación implicadas | **6**, de las que **3 son P0** |
| Rutas nuevas | **3** |
| Entradas en `capabilities.json` | **0 hoy** — no existe el grupo `support` |
| Bloqueos reales | **3** |

**Lectura en una línea:** soporte no está a medio construir; **no está empezado**. Ni backend, ni contrato, ni rutas, ni una entrada en `capabilities.json`. Todo lo que sigue es lo que hay que crear, en el orden en que se puede crear.

---

# 1 · Convención

- **FRONTEND** — lo que Agent 1 debe construir en `v2-integration/approved`.
- **BACKEND** — lo que Agent 2 debe diseñar e implementar.
- **CONTRACT** — lo que hay que **solicitar** al dueño del contrato (`src/contracts/`). Ninguna fila de esta columna se ejecuta en este documento.
- **NOTIFICATION** — el evento o la operación de notificación asociada.
- **P0/P1** — si entra en el primer lanzamiento.

Leyenda de estado: `✗ no existe` · `◐ existe parcial o sin certificar` · `✓ existe y sirve`.

---

# 2 · Capacidades de cliente

| CAPABILITY | FRONTEND | BACKEND | CONTRACT | NOTIFICATION | P0/P1 |
|---|---|---|---|---|---|
| `support.getRules` | Consumir en `/soporte/nuevo` y `/soporte/$ticketId`; **cero categorías hardcodeadas** | Servir categorías, temas, urgencias, límites | Tipo `SupportRules` + puerto | — | **P0** |
| `support.createTicket` | Formulario S-2, 4 puertas, `clientMutationId`, borrador preservado | Crear ticket + primer mensaje (`authorKind='user'`); aplicar `maxOpen`/cooldown; detectar duplicado | Operación de mutación | **Ninguna** (acción propia, AC-N-05) | **P0** |
| `support.listOwnTickets` | Lista S-1 con cursor | Proyección filtrada por autor **en servidor**; orden `lastActivityAt DESC` + desempate por `id` | `PageInput → Page<SummaryVM>` | — | **P0** |
| `support.getTicket` | Hilo S-3, estados vacío/cargando/error | Proyección del hilo con `visibility='external'`; `NOT_FOUND` si es ajeno | Operación de lectura | Marca leídas las del ticket | **P0** |
| `support.addMessage` | Compositor S-3, `aria-live` | Insertar mensaje `authorKind='user'`; transición de estado; rechazo en `cerrado` | Operación de mutación | **Ninguna** | **P0** |
| `support.closeTicket` | Botón + `ConfirmDialog` | Transición a `cerrado`; idempotente | Operación de mutación + `Confirmed` | **Ninguna** | **P0** |

**Nada de esto se puede construir hoy.** No hay grupo `support` en `capabilities.json`: la primera tarea de backend no es implementar seis operaciones, es **declarar la capacidad**. Mientras no exista, `gatePorts` responde `BACKEND_NOT_READY` y la UI muestra «Muy pronto disponible» — que es exactamente lo que debe mostrar.

## 2.1 Rutas

| RUTA | ESTADO | DEPENDE DE | P0/P1 |
|---|---|---|---|
| `/soporte` | ✗ | `listOwnTickets` | **P0** |
| `/soporte/nuevo` | ✗ | `getRules`, `createTicket` | **P0** |
| `/soporte/$ticketId` | ✗ | `getTicket`, `addMessage`, `closeTicket` | **P0** |

Las tres cuelgan de `src/routes/_app/`. El layout `_app` ya existe con navegación y guardas de sesión: **no hay que crear infraestructura de ruta, sólo tres archivos**.

Falta además la entrada de navegación. Dónde vive (Ajustes, menú de perfil o pie) es una decisión de diseño de Agent 1, no de producto.

---

# 3 · Capacidades de administración

**No son puertos de cliente.** No aparecen en `ports.ts` y Agent 1 no las consume.

| CAPABILITY | FRONTEND | BACKEND | CONTRACT | NOTIFICATION | P0/P1 |
|---|---|---|---|---|---|
| `staffReply` | Consola de soporte (fuera de la app) | Insertar mensaje `authorKind='support'`; estado según `expectsUserReply` | — (no cruza al cliente) | **`support_ticket_reply`** | **P0** |
| `staffResolve` | Consola de soporte | Estado `resuelto`; `note` opcional como mensaje | — | `note` → `support_ticket_reply` · sin `note` → `support_ticket_resolved` | **P0** |
| `staffClose` | Consola de soporte | Estado `cerrado`; `disposition` server-only | — | **`support_ticket_closed`** | **P0** |

**Nota de alcance:** la consola de soporte es una superficie de administración. Este documento no la especifica — sólo declara que **las tres operaciones deben existir en backend para que los tres eventos sean alcanzables**. Sin ellas, el producto cierra notificaciones que nadie puede emitir.

---

# 4 · Notificaciones implicadas

| CAPABILITY | ESTADO HOY | QUÉ FALTA | P0/P1 |
|---|---|---|---|
| `notifications.list` | ◐ puerto declarado, **sin certificar** | Certificación + proyección de las filas de soporte | **P0** |
| `notifications.markRead` | ◐ puerto declarado, **sin certificar** | Certificación | **P0** |
| `notifications.markAllRead` | ◐ puerto declarado, **sin consumidor** | Botón en el centro | **P1** (E2E check 8) |
| `notificationPreferences.*` | ◐ puertos declarados, sin certificar | Enforcement de `inApp=false` **en el productor**, no en el render | **P0** para el enforcement · **P1** para la UI de la categoría `support` |
| `realtime.notifications` | ✗ | Proyección propia | **P1** |
| `push.*` | ✗ `NOT_IMPLEMENTED_YET` | Todo | **Fuera de P0** (OD-S7) |

## 4.1 Eventos que soporte produce

| EVENTO | CATEGORÍA | INTENT | DESTINO | ¿EXISTE HOY? |
|---|---|---|---|---|
| `support_ticket_reply` | `support` | `{kind:'support', ticketId, messageId}` | `/soporte/$ticketId` | ✗ evento, ✗ categoría, ✗ intent, ✗ ruta |
| `support_ticket_resolved` | `support` | `{kind:'support', ticketId, messageId}` | `/soporte/$ticketId` | ✗ **×4** |
| `support_ticket_closed` | `support` | `{kind:'support', ticketId, messageId}` | `/soporte/$ticketId` | ✗ **×4** |

**Los tres fallan en las cuatro columnas.** Es el único bloque de eventos del producto donde no hay ni una pieza reutilizable: evento, categoría, intent y ruta son nuevos a la vez. Los demás eventos P0 (privados, OPIN, Esencias) al menos tienen su ruta de destino.

---

# 5 · Dependencias transversales

| DEPENDENCIA | AFECTA A | ¿BLOQUEA P0? |
|---|---|---|
| Grupo `support` en `capabilities.json` | Las 6 de cliente | **Sí** — sin él, todo responde `BACKEND_NOT_READY` |
| Tipo `NotificationEventName` +3 valores | Los 3 eventos | **Sí** |
| Tipo `NotificationCategory` +`support` | Los 3 eventos | **Sí** |
| Tipo `NotificationIntent` +`support` | Los 3 eventos y el centro | **Sí** — hoy **cero consumidores** de `intent` |
| Consumidor de `intent` en el centro | Todos los eventos | **Sí** |
| Rutas `/soporte/*` | Los 3 eventos | **Sí** |
| Enforcement de preferencias en productor | Todos | **Sí** (E2E check 10) |
| `safety.report` certificado | Puerta A del triage | **No** — la puerta A va al flujo de denuncia existente, que ya es P0 y sigue sin certificar por su cuenta |

---

# 6 · Los tres bloqueos

**1 · No hay grupo `support`.** Ni en `capabilities.json` ni en `ports.ts`. Es el bloqueo raíz: mientras no exista, ninguna de las 6 operaciones de cliente puede ejercitarse, y el frontend sólo puede mostrar el estado pendiente. *Desbloquea:* Agent 2 declara la capacidad; el contrato la recibe.

**2 · El vocabulario de notificación no tiene soporte.** Faltan 3 eventos, 1 categoría y 1 intent. Son cambios de **tipo**, no de comportamiento, y por sí solos no entregan nada — pero sin ellos los eventos no existen. *Desbloquea:* enmienda del contrato.

**3 · El centro ignora `intent`.** Es el bloqueo más silencioso y el más caro: aunque se construyan backend, eventos y rutas, la notificación seguirá sin llevar a ninguna parte. **Verificado: 4 archivos mencionan `NotificationIntent` y ninguno lo consume.** *Desbloquea:* Agent 1 conecta el renderizador del centro al `intent`.

Los tres son independientes. Se pueden resolver en paralelo y ninguno tapa a otro — pero los tres deben caer para que una sola notificación de soporte funcione de punta a punta.

---

# 7 · Orden de trabajo

| Paso | Quién | Qué | Desbloquea |
|---|---|---|---|
| 1 | Contrato | +3 eventos, +1 categoría, +1 intent, tipo `SupportRules`, 6 puertos | Todo lo demás |
| 2 | Agent 2 | Grupo `support` en `capabilities.json` | Frontend puede consumir |
| 3 | Agent 2 | Las 6 operaciones de cliente + las 3 de administración | Datos reales |
| 4 | Agent 1 | Las 3 rutas + consumo de `intent` en el centro | Producto visible |
| 5 | Agent 2 | Enforcement de `inApp=false` en el productor | Preferencias honestas |

**El paso 4 depende del 2, no del 3.** Agent 1 puede construir las tres pantallas contra capacidades declaradas y no certificadas, y verlas en estado pendiente. Eso es trabajo real y verificable hoy.

---

# 8 · Veredicto

`V2_SUPPORT_TICKETS_IMPLEMENTATION_REQUIREMENTS_READY`

6 capacidades de cliente, 3 de administración, 3 eventos que fallan en las cuatro columnas, 3 rutas inexistentes y 3 bloqueos independientes. **Sin implementación, sin SQL, sin Supabase, sin deploy, sin contratos modificados.**
