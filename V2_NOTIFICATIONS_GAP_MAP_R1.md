# CHACTIVO V2 — MAPA DE HUECOS DE NOTIFICACIONES (R1)

**Estado:** `READ_ONLY / AUDIT ONLY` · Fecha 2026-10-27 · HEAD `f2d9d7d1`.
**Documentos hermanos:** `V2_NOTIFICATIONS_END_TO_END_AUDIT_R1.md` (análisis) · `V2_NOTIFICATIONS_EVENT_MATRIX_R1.md` (21 eventos).
**Regla:** este documento **no implementa nada**. Cada hueco lleva dueño, evidencia y condición de cierre.

---

# 0 · Resumen

- **34 registros**: 14 huecos de backend (Agent 2), 10 de frontend, 10 decisiones de producto/owner.
- **11 son P0**: 8 de backend (B-01, B-02, B-04, B-05, B-07, B-08, B-11, B-14) y 3 de frontend (F-01, F-05, F-07). Uno de ellos, B-05, sólo es P0 si el owner decide que push entra en el lanzamiento (O-07).
- **0 eventos funcionan de punta a punta.**
- **1 discrepancia de fuentes sin resolver** (B-14): el estado real del sustrato no es verificable desde este repositorio.

Severidad: **P0** = impide la promesa central del producto · **P1** = degrada gravemente · **P2** = mejora.

---

# 1 · Huecos de backend (Agent 2)

| ID | Hueco | Sev. | Evidencia | Condición de cierre |
|---|---|---|---|---|
| **B-01** | **No existe proyección de lectura de notificaciones para V2** (listado, paginación ordenada, `markRead`, `markAllRead`) | **P0** | `capabilities.json`: `notifications.list/markRead/markAllRead` = `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false`, `evidence:null`; `P0_SERVER_AUTHORITY_CONSOLIDATION_R1.md:110` = «NOT_IMPLEMENTED_P0 (sin tablas)» | Una operación `notifications.list` devolviendo `NotificationVM` con `evidence` no nula en el manifiesto |
| **B-02** | **La tabla está atada al modelo legacy y su productor es público** | **P0** | `capabilities.json` (`missing`: «FK to legacy users, public producer and column-wide UPDATE») | FK a `profiles`, productor por `SECURITY DEFINER`/edge, sin DML directo desde cliente |
| **B-03** | **Estado de lectura en UPDATE de columna completa** | P1 | `202608270040:821-823` — `notifications_owner_update` sin restricción de columnas | UPDATE acotado a `is_read` (y `read_at` si se adopta) o RPC dedicado |
| **B-04** | **Sin tabla de preferencias por categoría** | **P0** | `capabilities.json` — `notificationPreferences.read/update`: `physicalSubstrate` = «profile_private_settings.push_notifications (global switch only)», `missing` = «per-category preference table, writer and read projection» / «patch allowlist and server-side enforcement at delivery». Esa tabla existe (`documentacion_md/07-firebase-supabase-db/SQL_SUPABASE_CONSOLIDADO_ORDENADO_2026.sql:41`), pero sólo guarda un interruptor global | Tabla + proyección + patch allowlist + **enforcement en entrega** |
| **B-05** | **Sin infraestructura push**: `push_subscriptions`, outbox, VAPID, worker, limpieza 404/410 | **P0** (si el owner decide que push entra en el lanzamiento) | `capabilities.json` (`push.*` = `NOT_IMPLEMENTED_YET`); no hay service worker en `public/` | Tabla con hash de endpoint, RPC de alta/baja, emisor Web Push, secreto VAPID en servidor |
| **B-06** | **`realtime.notifications` sin proyección propia ni certificación de scope** | P1 | `capabilities.json`: «Own-only projection/FK/producer/scope certification» | SQL de realtime acotado al dueño + certificación independiente de `notifications.list` |
| **B-07** | **Sin productor para OPIN** (`opin_comment`, `opin_reply`, `opin_reaction`) | **P0** | Ninguna migración inserta notificaciones de OPIN; en V1 la llamada existe pero la lista blanca la omite (`userNotificationDispatchService.js:5-11`) | Trigger/RPC que inserte al comentar o reaccionar, con destinatario ≠ actor |
| **B-08** | **Sin productor para Esencias** (`essence_reply`, `essence_like`, `essence_repost`) | **P0** | Cero literales `essence_*` en servicios de notificación (V1 ni V2) | Productor por evento, con contadores ya existentes en el proposal |
| **B-09** | **`private_request_rejected` prometido y no producido** | P1 | Contrato `models.ts:105`; `202608270006:383` actualiza estado sin notificar | Insertar notificación en la rama de rechazo |
| **B-10** | **Sin dominio de tickets ni de notificación de sala** | P2 | No hay rutas ni tablas de tickets en V2; sin eventos de mención | Depende de decisión de producto (O-01, §3) |
| **B-11** | **El contenido del mensaje privado se copia en la notificación** | **P0** (privacidad) | `202608270040:563-568` — `left(normalized_content, 500)` | Cuerpo genérico + `intent` a la conversación; nunca el texto |
| **B-12** | **Productores sin clave de idempotencia** | P2 | Ningún `insert into notifications` usa `on conflict` ni clave de evento | Clave derivada (`entity_id`, `recipient`, `type`) con `on conflict do nothing` |
| **B-13** | **Vocabulario de eventos desalineado**: el backend emite `private_contact_request`, `private_contact_accepted`, `report_update`; el contrato no los conoce | P1 | `202608270008:93,129`; `202608270013:28`; `models.ts:101-116` | O se añaden al contrato (cambio de Agent 2/contrato, no de este agente) o el backend los colapsa en `system_notification` |
| **B-14** | **Discrepancia de sustrato sin resolver** | **P0** (bloquea planificación) | Manifiesto: «notifications; Realtime publication» con FK a legacy; Agent 2: «sin tablas»; `systemNotificationsService.js:33-47`: esquema desplegado = `message`/`is_read` | Una consulta de solo lectura a QA/Producción que fije el esquema real (la ejecuta el owner o Agent 2 con canal) |

## 1.1 · Nota sobre B-14

No es un hueco técnico: es una **contradicción documental**. Tres fuentes describen el mismo objeto de tres formas incompatibles. Cualquier estimación de trabajo depende de cuál sea cierta:

- Si **existe** la tabla legacy → el trabajo es de proyección y endurecimiento (menor).
- Si **no existe** → el trabajo es de diseño y creación completos (mayor).

Este agente no ha ejecutado SQL ni ha consultado la base de datos. **No se resuelve aquí.**

---

# 2 · Huecos de frontend

| ID | Hueco | Sev. | Evidencia | Condición de cierre |
|---|---|---|---|---|
| **F-01** | **`intent` no se consume en ningún componente ⇒ no hay deep-links** | **P0** | `grep -rln NotificationIntent src/` devuelve exactamente 4 archivos: `contracts/models.ts` (definición), `qa/fixtures.ts`, `review/fixtures.ts` y `test/design2-contract.test.ts`. **Cero consumidores** en `src/components`, `src/routes` ni `src/v2`; `notificaciones.tsx:20-23` no es enlace | Cada `intent.kind` mapeado a su ruta; navegación al tocar la fila; cubierto por test |
| **F-02** | **La fila no muestra fecha, categoría ni icono** | P1 | `notificaciones.tsx:21` pinta sólo `title` y `body`; `createdAt`, `category` e `intent` llegan en el VM | Render de `createdAt` (formato relativo) + icono por categoría |
| **F-03** | **No hay «marcar todas como leídas»** | P1 | `notifications.markAllRead` existe (`ports.ts:64`) y **no tiene consumidor** | Botón con `OperationalButton` + refresco |
| **F-04** | **Sin paginación** | P2 | `notificaciones.tsx:15` — una sola página; no hay `nextCursor` | Patrón ya existente en `personas.tsx:180-196` |
| **F-05** | **Contador de no leídas derivado de una página** | **P0** | `NotificationOptIn.tsx:163` — `items.filter(!isRead).length` sobre la página cargada | Operación de conteo autoritativa, o render de `ahora.getSummary.unreadNotifications` (`models.ts:191`, hoy **sin consumidores**) |
| **F-06** | **Dos taxonomías de categorías** | P1 | UI: 13 ids de evento (`NotificationOptIn.tsx:177-191`); contrato: 7 categorías (`models.ts:117-119`) | Un solo vocabulario, el del contrato, con etiquetas de presentación |
| **F-07** | **Preferencias no operables** | **P0** | `NotificationOptIn.tsx:217-226` — tarjetas con `aria-disabled` y copy «se podrán ajustar cuando…» | Controles reales (canal in-app / push por categoría) sobre `notificationPreferences.update` |
| **F-08** | **Sin badge de no leídas en OPIN ni Esencias** | P2 | No hay contador por categoría en navegación | Depende de F-05 |
| **F-09** | **`canRemove` sin usar: no se puede borrar una notificación** | P2 | `models.ts:131`; ninguna UI de borrado | Botón con confirmación o retirada del campo del VM |
| **F-10** | **`markRead` no se sincroniza entre pestañas** | P2 | No hay evento de lectura en el contrato; `bumpScope` sólo reacciona a cambio de identidad (`runtime.tsx:61-75`) | Refresco por stream o realtime de lectura |

## 2.1 · Lo que el frontend **sí** tiene bien

No todo es hueco. Conviene no romperlo al arreglar lo demás:

1. **El permiso nunca se pide al montar** (`NotificationOptIn.tsx:27-41`), sólo tras acción explícita, y hay test que lo fija.
2. **Los cuatro estados del permiso son reales**, incluido `unsupported`, sin prometer entrega.
3. **El badge nunca inventa un número**: `null` o `0` ⇒ no se pinta (`:168-175`).
4. **Fail-closed honesto**: sin certificación, la pantalla dice «Muy pronto disponible» en lugar de mostrar vacío (`ResourceView.tsx:9-11`).
5. **`NotificationIntent` cerrado**: elimina por diseño las URLs libres del legado.

---

# 3 · Huecos de producto (owner)

| ID | Decisión pendiente | Impacto | Recomendación del agente (no vinculante) |
|---|---|---|---|
| **O-01** | **¿Qué eventos notifican?** Conjunto P0 y qué entra después | Define B-07, B-08, B-10, F-01 | Empezar por: mensaje privado, solicitud, respuesta a OPIN, respuesta a Esencia. Reacciones y likes, **agrupados**, y sólo si se decide |
| **O-02** | **¿Qué viaja en el push?** Contenido o sólo «tienes actividad» | Define B-11 y el diseño de entrega | Sólo señal + intent. El cuerpo nunca. En pantalla de bloqueo se lee todo |
| **O-03** | **¿El rechazo de una solicitud notifica?** | B-09 | Sí, pero sin motivo detallado: «Tu solicitud no fue aceptada» |
| **O-04** | **¿Entran al contrato los eventos de contacto y de moderación?** | B-13 | Sí: hoy el backend ya los emite y el cliente no sabría interpretarlos |
| **O-05** | **¿Retención de notificaciones?** | Diseño de tabla | 90 días, o caducidad por categoría. La columna `expires_at` existe (`202608270011:7`) y se proyecta al VM legacy (`systemNotificationsService.js:49`), pero **nadie caduca ni borra**; el `NotificationVM` de V2 no la transporta |
| **O-06** | **¿Correo alguna vez?** | `emailChannel: 'not_implemented'` | Mantener fuera hasta que exista proveedor y consentimiento propio |
| **O-07** | **¿El chat privado requiere push para abrirse?** | Determina si B-05 es P0 de lanzamiento | No: el centro in-app basta para abrir; push es retención, no función |
| **O-08** | **¿Badge del sistema operativo?** | Recuperable sin push (Web Badging API) | Sí, es la señal más barata y no depende de backend |
| **O-09** | **¿Se agrupan reacciones y likes?** | Evita que el centro sea ilegible | Sí, agrupación por entidad y ventana |
| **O-10** | **¿La preferencia se expresa por categoría, por canal o por ambos?** El contrato ya modela la matriz (`inApp` + `push` por categoría); hay que fijar cuáles de las 7 categorías son configurables y con qué valor por defecto | Define la forma de B-04 y la UI de F-07 | Matriz por categoría con ambos canales, y sólo las 7 del contrato. **No** ofrecer un interruptor por evento: son 15 y crecerán |

---

# 4 · Grafo de dependencias

```
B-14 (¿qué sustrato existe?)  ──► B-01, B-02, B-03          [bloquea toda estimación]
        │
        ├──► B-01 (proyección de lectura) ──► F-01, F-02, F-03, F-04, F-05, F-10
        │
        ├──► B-04 (preferencias) ──► F-07 ──► B-05 (enforcement en entrega)
        │
        └──► B-05 (push) ──► O-02 (privacidad del cuerpo) ──► B-11

B-07 (productor OPIN) ──► O-01 ──► F-01 (deep-link a /opin/$id)
B-08 (productor Esencias) ──► O-01 ──► ruta de Esencia individual (hoy no existe)
B-09 (rechazo) ──► O-03
B-13 (vocabulario) ──► O-04 ──► cambio de contrato (fuera del alcance de este agente)
```

**Lectura:** casi todo el frontend P0 depende de B-01. Arreglar la UI antes que la proyección produciría pantallas bonitas que siguen sin datos — exactamente el estado actual, sólo con más código.

**Excepción útil:** F-01 (deep-links) y F-05 (conteo autoritativo) se pueden **diseñar y probar con fixtures** sin backend, y quedan listos para el día que B-01 cierre. Es el único trabajo de frontend que no se desperdicia.

---

# 5 · Qué puede certificarse hoy (sin backend)

| Capacidad | Cómo | Estado |
|---|---|---|
| Permiso no solicitado al montar | `notifications.test.tsx` (5 tests) | ✅ Certificado |
| Cuatro estados de permiso honestos | ídem | ✅ Certificado |
| Badge oculto con `null`/`0` | `revision4.test.tsx:46-56` | ✅ Certificado |
| Fail-closed de todas las operaciones | `gatePorts` + manifiesto; suite completa 393/394 | ✅ Certificado por construcción |
| Contrato tipado de 8 operaciones | `design2-contract.test.ts` | ✅ Certificado como *tipo*, no como servicio |
| Mapeo intent→categoría | Fixtures (`design2-contract.test.ts:204-221`) | ⚠️ Certifica la fixture, no el productor |
| Deep-link real | — | ❌ No certificable: no hay implementación |
| Entrega de cualquier notificación | — | ❌ No certificable: no hay backend |

**Fallo ajeno detectado en la suite completa:** `src/test/esencias-composer.test.tsx` (1 test, doble envío / `clientMutationId`). No es de notificaciones y no se ha tocado.

---

# 6 · Condiciones para declarar el sistema READY

Ninguna de estas condiciones se cumple hoy. Se escriben para que el cierre sea verificable, no opinable.

1. **B-14 resuelto** con evidencia de esquema real.
2. **Al menos los 4 eventos P0 del owner** con productor certificado y `evidence` en el manifiesto: mensaje privado, solicitud recibida, respuesta a OPIN, respuesta a Esencia.
3. **`notifications.list`, `markRead`, `markAllRead`** en `CERTIFIED_AVAILABLE` con `available:true` y `evidence:null → valor`.
4. **Contador autoritativo** renderizado (operación propia o `unreadNotifications`), sin derivación de página.
5. **Deep-link por `intent`** cubriendo los destinos de los eventos P0.
6. **Preferencias** persistidas y **aplicadas en la entrega**, no en la pintura.
7. **Privacidad del cuerpo** decidida (O-02) e implementada.
8. **Push**: si entra en el lanzamiento, service worker + suscripciones + VAPID + limpieza; si no, la UI no debe insinuar entrega (ya lo hace bien).
9. **Un test de extremo a extremo con backend de prueba** que pruebe productor→fila→lectura→marcado. Hoy no existe ninguno.

---

# 7 · Riesgo de hacerlo en el orden equivocado

| Orden | Consecuencia |
|---|---|
| Frontend primero | Se construyen enlaces, badges y preferencias sobre datos que no existen. El usuario ve controles que no hacen nada — peor que el estado actual, que al menos es honesto |
| Backend sin contrato reconciliado | El backend emite tipos que el cliente no conoce (B-13) y el cliente espera eventos que nadie produce |
| Push antes que proyección | Se entrega al sistema operativo una notificación que, al abrirse, no tiene centro donde leerse |
| Push antes que O-02 | El contenido de un mensaje privado aparece en una pantalla de bloqueo |

**El orden correcto** es el del §6: resolver la incógnita del sustrato, cerrar la proyección, cerrar los dos productores P0, y sólo entonces el centro, los deep-links y el push.

---

# 8 · Veredicto

`V2_NOTIFICATIONS_GAP_MAP_READY`

34 registros con dueño, evidencia y condición de cierre: 14 backend, 10 frontend, 10 decisiones de producto. Ninguno implementado. Ningún contrato modificado. Ningún SQL ejecutado. Ninguna notificación real emitida. Sin Production, sin deploy, sin commit.

**El sistema no es READY.** La auditoría se detiene aquí y espera instrucción del owner.
