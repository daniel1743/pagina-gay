# V2 · MATRIZ DE ACEPTACIÓN DE OPERACIONES DE SOPORTE (STAFF) — R1

**Modo:** `PRODUCT / OPERATIONS / DESIGN_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`
**Hermano:** `V2_SUPPORT_STAFF_OPERATIONS_SPEC_R1.md`

> Criterios verificables. **No ejecuta nada**: dice qué debe cumplirse y con qué se comprueba. Sin frontend, sin backend, sin SQL, sin Supabase, sin deploy.
>
> **AUTORIDAD CERRADA:** `STAFF_AUTHORITY_DECISIONS_CLOSED` — `AUTH-1`, `AUTH-2`, `AUTH-3`. Las comprobaciones A-06…A-10, I-04…I-06 y D-07…D-08 son su verificación.

---

# 0 · Resumen

| | |
|---|---|
| Comprobaciones | **70** |
| `P0_REQUIRED` | **66** |
| `P1_LATER` | **4** |
| Áreas cubiertas | **11** (las pedidas) |
| Ejecutables hoy | **0** |

**Lectura en una línea:** no hay consola, no hay operaciones y no hay superficie de staff en V2 — la única capacidad administrativa está marcada `NOT_NEEDED_V2` (`capabilities.json:1119-1129`). Ningún criterio pasa hoy, y ninguno puede pasar hasta que exista la primera operación.

**Convención:** prioridad (`P0_REQUIRED`/`P1_LATER`) y bloqueo (`BLOCKED_BACKEND`/`BLOCKED_FRONTEND`/`NONE`) son ejes distintos y se muestran por separado. Casi todo es `P0_REQUIRED · BLOCKED_BACKEND`.

---

# 1 · Acceso autorizado

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| A-01 | Sin capacidad no hay consola | Un usuario sin `SUPPORT_VIEW` no ve la cola ni por navegación directa | `P0_REQUIRED · BLOCKED_BACKEND` |
| A-02 | `VIEW` no escribe | Con sólo `SUPPORT_VIEW`, todos los intentos de escribir devuelven `FORBIDDEN` | `P0_REQUIRED · BLOCKED_BACKEND` |
| A-03 | `HANDLE` no cierra | Con `SUPPORT_HANDLE` sin `SUPPORT_CLOSE`, resolver/cerrar/disponer devuelve `FORBIDDEN` | `P0_REQUIRED · BLOCKED_BACKEND` |
| A-04 | Fail-closed sin rol | Sin fila vigente o sin rol, la capacidad es `false`; **no existe rol por defecto** | `P0_REQUIRED · BLOCKED_BACKEND` |
| A-05 | Revocación efectiva | Al revocar, la siguiente petición falla; no hay sesión con permisos «de antes» | `P0_REQUIRED · BLOCKED_BACKEND` |
| A-06 | Sin sistema paralelo | Quien concede capacidad no es la propia consola de soporte | `P0_REQUIRED · BLOCKED_BACKEND` |
| A-07 | Grant sólo por máxima autoridad | Ninguna concesión proviene de un miembro de soporte ni de un moderador (AUTH-2) | `P0_REQUIRED · BLOCKED_BACKEND` |
| A-08 | Sin autopromoción | Un miembro de soporte no puede concederse ni ampliarse nada a sí mismo | `P0_REQUIRED · BLOCKED_BACKEND` |
| A-09 | `HANDLE` sin `CLOSE` es válido | Un miembro con `SUPPORT_HANDLE` y sin `SUPPORT_CLOSE` trabaja el caso y recibe `FORBIDDEN` al cerrar | `P0_REQUIRED · BLOCKED_BACKEND` |
| A-10 | La capacidad no sale del rol legacy | En el estado final, `profiles.role` no concede `SUPPORT_*` por sí solo (AUTH-1) | `P0_REQUIRED · BLOCKED_BACKEND` |

---

# 2 · Aislamiento

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| I-01 | El usuario sigue aislado | El autor de un ticket ve **sólo** el suyo, aunque exista staff en el sistema | `P0_REQUIRED · BLOCKED_BACKEND` |
| I-02 | Nada de otros usuarios | La cola nunca devuelve tickets de un usuario a otro usuario | `P0_REQUIRED · BLOCKED_BACKEND` |
| I-03 | `NOT_FOUND` al cliente | Un ticket ajeno desde el cliente sigue siendo `NOT_FOUND`, no `FORBIDDEN` | `P0_REQUIRED · BLOCKED_BACKEND` |
| I-04 | Ámbito de staff | Quien puede ver soporte **no** obtiene por ello acceso a moderación ni a contenido privado | `P0_REQUIRED · BLOCKED_BACKEND` |
| I-05 | Aislamiento de otras facultades | `SUPPORT_*` no concede rewards, eventos ni administración (AUTH-3) | `P0_REQUIRED · BLOCKED_BACKEND` |
| I-06 | Dos pertenencias, no una llave | Quien tenga soporte **y** moderación lo tiene por dos pertenencias distintas, revocables por separado | `P0_REQUIRED · BLOCKED_BACKEND` |

> **I-04…I-06 son los criterios que hoy fallan por diseño:** `is_admin_user()` es una sola llave para todo. AUTH-3 cierra el requisito, pero el sustrato actual no puede cumplirlo — es exactamente lo que `staff_memberships` tiene que resolver.

---

# 3 · Cola

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| Q-01 | Campos exactos | Se muestran los 15 campos de §1.1 y **ninguno** de los 3 excluidos | `P0_REQUIRED · BLOCKED_BACKEND` |
| Q-02 | `email` y `usernameSnapshot` ausentes | Ni en la cola ni en su serialización, aunque existan en el sustrato | `P0_REQUIRED · BLOCKED_BACKEND` |
| Q-03 | Orden por defecto | Ordena por `lastActivityAt DESC`, con desempate estable por `id` | `P0_REQUIRED · BLOCKED_BACKEND` |
| Q-04 | Filtros mínimos | `status`, `category`, `urgency`, `assignedTo` (`mío`/`sin asignar`/`cualquiera`) | `P0_REQUIRED · BLOCKED_BACKEND` |
| Q-05 | `awaitingStaff` correcto | `true` si `status='recibido'` o el último mensaje externo es del usuario | `P0_REQUIRED · BLOCKED_BACKEND` |
| Q-06 | Sin unread por persona | No existe contador de no leídos por miembro; nada en la cola depende de «quién lo ha abierto» | `P0_REQUIRED · NONE` *(verificable por diseño)* |
| Q-07 | Paginación estable | Recorrer con `limit=1` no repite ni salta filas | `P1_LATER · BLOCKED_BACKEND` |

---

# 4 · Asignación

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| S-01 | `claim` asigna a uno mismo | `assignedTo` = actor | `P0_REQUIRED · BLOCKED_BACKEND` |
| S-02 | `assign` a otro staff | Sólo a staff vigente; a un id desconocido, `INVALID_INPUT` | `P0_REQUIRED · BLOCKED_BACKEND` |
| S-03 | `unassign` deja `null` | Y no cambia el estado | `P0_REQUIRED · BLOCKED_BACKEND` |
| S-04 | Asignar no notifica | Ni el usuario ni nadie recibe aviso | `P0_REQUIRED · BLOCKED_BACKEND` |
| S-05 | Asignar no cambia estado | El estado antes y después es idéntico | `P0_REQUIRED · BLOCKED_BACKEND` |

---

# 5 · Respuesta

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| R-01 | Una respuesta, una notificación | `staffReply` emite exactamente `support_ticket_reply` | `P0_REQUIRED · BLOCKED_BACKEND` |
| R-02 | `expectsUserReply` manda | `true` → `esperando_usuario`; `false` → `en_revision`; **ningún otro estado cambia** | `P0_REQUIRED · BLOCKED_BACKEND` |
| R-03 | Alias, no persona | El mensaje llega con alias del equipo; el nombre del miembro no aparece nunca | `P0_REQUIRED · BLOCKED_BACKEND` |
| R-04 | Reintento no duplica | El mismo envío reintentado produce un mensaje y una notificación | `P0_REQUIRED · BLOCKED_BACKEND` |
| R-05 | Ticket cerrado rechaza | Responder un `cerrado` devuelve `CONFLICT` | `P0_REQUIRED · BLOCKED_BACKEND` |

---

# 6 · Estados

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| E-01 | Transiciones cerradas | Sólo las de §1.4 del documento de requisitos; el resto `CONFLICT` | `P0_REQUIRED · BLOCKED_BACKEND` |
| E-02 | Sin cambio de estado suelto | No existe operación que cambie estado sin mensaje | `P0_REQUIRED · BLOCKED_BACKEND` |
| E-03 | `esperando_usuario` sólo con mensaje | Es imposible llegar a ese estado sin que el usuario reciba un mensaje | `P0_REQUIRED · BLOCKED_BACKEND` |
| E-04 | `cerrado` terminal | Ninguna operación de staff sale de `cerrado` (OD-S4) | `P0_REQUIRED · BLOCKED_BACKEND` |
| E-05 | Resolver conserva salida | Un `resuelto` acepta respuesta del usuario y vuelve a `en_revision` | `P0_REQUIRED · BLOCKED_BACKEND` |
| E-06 | `resolvedBy`/`resolvedAt` | Se rellenan en la misma acción, no en otra | `P1_LATER · BLOCKED_BACKEND` |

---

# 7 · Nota interna

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| N-01 | Invisible al usuario | `support.getTicket` no devuelve la nota, ni su texto, ni su existencia | `P0_REQUIRED · BLOCKED_BACKEND` |
| N-02 | No notifica | Crear una nota no emite ningún evento | `P0_REQUIRED · BLOCKED_BACKEND` |
| N-03 | No cambia estado | Estado antes y después idénticos | `P0_REQUIRED · BLOCKED_BACKEND` |
| N-04 | Sin conversión | No existe atajo nota→respuesta ni respuesta→nota | `P0_REQUIRED · BLOCKED_BACKEND` |
| N-05 | Visible para staff con `VIEW` | Otro miembro con `SUPPORT_VIEW` sí la ve | `P0_REQUIRED · BLOCKED_BACKEND` |
| N-06 | Fuera de exportaciones | Ninguna exportación incluye notas | `P1_LATER · BLOCKED_BACKEND` |

---

# 8 · Privacidad

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| P-01 | Disposición oculta | El usuario ve `cerrado`; nunca `spam`, `duplicate`, `no_response` ni `redirected_report` | `P0_REQUIRED · BLOCKED_BACKEND` |
| P-02 | Copy de cierre uniforme | El texto de cierre no varía según la disposición | `P0_REQUIRED · NONE` *(copy)* |
| P-03 | Denuncia sin copia | Cerrar con `redirected_report` no copia texto del ticket a ningún sitio | `P0_REQUIRED · BLOCKED_BACKEND` |
| P-04 | Sin creación automática | Ninguna acción de staff crea una denuncia | `P0_REQUIRED · BLOCKED_BACKEND` |
| P-05 | Sin PII en notificación | Ni email, ni alias snapshot, ni disposición en `title`/`body` | `P0_REQUIRED · BLOCKED_BACKEND` |
| P-06 | Sin plazos | Ninguna pantalla ni texto de staff promete tiempos (OD-S1) | `P0_REQUIRED · NONE` *(copy)* |
| P-07 | Adjuntos ausentes | No hay campo ni botón de adjunto en la consola (OD-S3) | `P0_REQUIRED · BLOCKED_FRONTEND` |

---

# 9 · Notificación al usuario

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| U-01 | Precedencia respetada | Responder+resolver en la misma acción = **una** notificación (`support_ticket_reply`) | `P0_REQUIRED · BLOCKED_BACKEND` |
| U-02 | Acciones separadas, avisos separados | Responder y luego resolver en acciones distintas = dos notificaciones | `P0_REQUIRED · BLOCKED_BACKEND` |
| U-03 | Ancla correcta | `support_ticket_reply` lleva `messageId` que existe en el hilo | `P0_REQUIRED · BLOCKED_BACKEND` |
| U-04 | Destino real | El intent abre `/soporte/{ticketId}` — ruta que **hoy no existe** | `P0_REQUIRED · BLOCKED_FRONTEND` |
| U-05 | Silenciada no rompe el hilo | Con `support.inApp=false` no hay fila, pero el mensaje sigue en el hilo | `P1_LATER · BLOCKED_BACKEND` |
| U-06 | Sin push | Ninguna acción de staff emite push (OD-S7) | `P0_REQUIRED · NONE` |

---

# 10 · Auditoría

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| D-01 | Toda acción deja fila | Las 7 acciones escriben su registro | `P0_REQUIRED · BLOCKED_BACKEND` |
| D-02 | Actor siempre presente | Ningún registro con actor nulo | `P0_REQUIRED · BLOCKED_BACKEND` |
| D-03 | Antes y después | Cambios de estado y disposición guardan ambos valores | `P0_REQUIRED · BLOCKED_BACKEND` |
| D-04 | Sin cuerpos | Ni nota ni respuesta guardan su texto en la auditoría | `P0_REQUIRED · BLOCKED_BACKEND` |
| D-05 | Append-only | No hay ruta que actualice o borre un registro | `P0_REQUIRED · BLOCKED_BACKEND` |
| D-06 | No es timeline del usuario | El cliente no recibe el historial, ni resumido | `P0_REQUIRED · BLOCKED_BACKEND` |
| D-07 | Grant/revoke auditado | Toda concesión y revocación de membresía deja rastro server-side con actor, destinatario y ámbito (AUTH-2) | `P0_REQUIRED · BLOCKED_BACKEND` |
| D-08 | Intento denegado registrado | Un intento de concesión por quien no tiene máxima autoridad queda registrado como denegado | `P0_REQUIRED · BLOCKED_BACKEND` |

---

# 11 · Fail-closed

| # | Criterio | Qué debe pasar exactamente | Clasificación |
|---|---|---|---|
| F-01 | Sin capacidad declarada, no hay consola | `capabilities.json` no tiene grupo `support`: la consola muestra estado pendiente, **sin datos de ejemplo** | `P0_REQUIRED · BLOCKED_BACKEND` |
| F-02 | Sin certificación, no hay mutación | Ninguna de las 7 acciones se ejecuta sobre puertos no disponibles | `P0_REQUIRED · BLOCKED_BACKEND` |
| F-03 | Error nunca vacío | Toda lectura fallida renderiza `ResourceView`, no una tabla vacía | `P0_REQUIRED · BLOCKED_FRONTEND` |
| F-04 | Sin fixture silencioso | Ningún ticket de prueba aparece en una consola real | `P0_REQUIRED · BLOCKED_BACKEND` |

---

# 12 · Lo que hoy no se puede comprobar

| Hecho | Consecuencia |
|---|---|
| No existe grupo `support` en `capabilities.json` | Ninguna operación es ejercitable |
| No existe superficie de staff en V2 | No hay dónde aplicar A-01…F-04 |
| `adminPrototype` = `NOT_NEEDED_V2` | La consola no está «a medias»: está excluida del MVP actual |
| `staff_memberships` **decidida** como autoridad canónica (AUTH-1) pero **no existe físicamente** | A-04, A-05, A-07…A-10, I-04…I-06, D-07 y D-08 no tienen sustrato todavía |
| `/soporte/*` no existe | U-04 no puede pasar |

**Ningún criterio de esta matriz pasa hoy.** Los únicos verificables sin backend son Q-06, P-02, P-06 y U-06, y lo son porque son reglas de diseño o de copy, no de sistema.

---

# 13 · Criterio de salida

Las operaciones de staff están terminadas cuando:

1. Los **66 criterios `P0_REQUIRED`** pasan con backend real y consola real.
2. **Ninguna acción de staff** cambia lo que ve el usuario sin dejarle un mensaje o un estado terminal.
3. **Una acción = como máximo una notificación**, siempre.
4. **Ningún dato interno** —asignación, prioridad, disposición, nota— cruza al cliente, ni por la API ni por el copy.
5. **Toda acción deja rastro** con actor, antes y después, sin cuerpos.
6. La autoridad de soporte **no arrastra** acceso a moderación, rewards ni eventos (I-04…I-06), y **sólo la máxima autoridad** concede membresías, con rastro (A-07, D-07).

**Nada de esto se cumple hoy.** El documento lo hace medible.

---

# 14 · Veredicto

`V2_SUPPORT_STAFF_OPERATIONS_SPEC_READY`

70 comprobaciones en las 11 áreas pedidas: 66 `P0_REQUIRED`, 4 `P1_LATER`. Cero ejecutables hoy. **Sin implementación, sin SQL, sin Supabase, sin deploy y sin reabrir ninguna decisión anterior.**

`STAFF_AUTHORITY_DECISIONS_CLOSED` — A-07…A-10, I-04…I-06 y D-07…D-08 son la verificación de `AUTH-1`, `AUTH-2` y `AUTH-3`.
