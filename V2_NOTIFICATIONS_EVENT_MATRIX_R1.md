# CHACTIVO V2 — MATRIZ DE EVENTOS DE NOTIFICACIÓN (R1)

**Estado:** `READ_ONLY / AUDIT ONLY` · Fecha 2026-10-27 · HEAD `f2d9d7f1` · Documento hermano: `V2_NOTIFICATIONS_END_TO_END_AUDIT_R1.md`.

**Leyenda de columnas**
- **UI**: ¿hay algún componente que renderice esta notificación? (Todos los eventos comparten el mismo renderizador genérico: `notificaciones.tsx:19-23`; «—» significa que el evento no tiene ni siquiera un productor que lo alimente).
- **Contrato**: ¿existe en `NotificationEventName` (`models.ts:101-116`)?
- **Producer**: quién inserta la fila. `V1` = sustrato legacy en `supabase/migrations` (ejecución no verificada). `—` = nadie.
- **Persistencia**: dónde viviría el dato.
- **Realtime**: ¿entra por `realtime.notifications`?
- **Push**: ¿hay entrega push? (No existe en ningún caso: no hay service worker.)
- **Preferencias**: ¿se puede desactivar por categoría? (No existe tabla.)
- **Deep-link**: ¿el `intent` está implementado en UI? (No en ningún caso.)

---

# 1 · Matriz principal

| # | Evento | UI | Contrato | Producer | Persistencia | Realtime | Push | Preferencias | Deep-link | Estado |
|---|---|---|---|---|---|---|---|---|---|---|
| **OPIN** |
| E-01 | `opin_comment` — alguien comentó mi OPIN | Genérica | ✅ `models.ts:106` | ❌ **—** | ❌ V2 | ❌ | ❌ | ❌ | ❌ | **MISSING** |
| E-02 | `opin_reply` — alguien respondió a mi OPIN | Genérica | ✅ `models.ts:107` | ❌ **—** (V1 lo intenta pero lo omite por lista blanca) | ❌ V2 | ❌ | ❌ | ❌ | ❌ | **MISSING** |
| E-03 | `opin_reaction` — reacción en mi OPIN | Genérica | ✅ `models.ts:108` | ❌ **—** | ❌ V2 | ❌ | ❌ | ❌ | ❌ | **MISSING** |
| **ESENCIAS** |
| E-04 | `essence_reply` — respondieron mi Esencia | Genérica | ✅ `models.ts:109` | ❌ **—** | ❌ V2 | ❌ | ❌ | ❌ | ❌ | **MISSING** |
| E-05 | `essence_like` — me gusta en mi Esencia | Genérica | ✅ `models.ts:110` | ❌ **—** | ❌ V2 | ❌ | ❌ | ❌ | ❌ | **MISSING** |
| E-06 | `essence_repost` — republicaron mi Esencia | Genérica | ✅ `models.ts:111` | ❌ **—** | ❌ V2 | ❌ | ❌ | ❌ | ❌ | **MISSING** |
| **PERSONAS / CONTACTO** |
| E-07 | `private_request_received` — solicitud recibida | Genérica | ✅ `models.ts:103` | ✅ V1 `private_request` (`006:166`, `040:631`) | ✅ legacy `public.notifications` | ❌ | ❌ | ❌ | ❌ | **BACKEND_ONLY** |
| E-08 | `private_request_accepted` — solicitud aceptada | Genérica | ✅ `models.ts:104` | ✅ V1 (`006:286`, `040:681`) | ✅ legacy | ❌ | ❌ | ❌ | ❌ | **BACKEND_ONLY** |
| E-09 | `private_request_rejected` — solicitud rechazada | Genérica | ✅ `models.ts:105` | ❌ **—** (`006:383` cambia estado, no notifica) | ❌ | ❌ | ❌ | ❌ | ❌ | **CONTRACT_ONLY** |
| E-10 | `private_contact_request` — quieren mi contacto | Genérica | ❌ **no existe** | ✅ V1 (`008:93`) | ✅ legacy | ❌ | ❌ | ❌ | ❌ | **BACKEND_ONLY** (+ hueco de contrato) |
| E-11 | `private_contact_accepted` — aceptaron mi contacto | Genérica | ❌ **no existe** | ✅ V1 (`008:129`) | ✅ legacy | ❌ | ❌ | ❌ | ❌ | **BACKEND_ONLY** (+ hueco de contrato) |
| **CHAT** |
| E-12 | `private_message` — mensaje privado nuevo | Genérica | ✅ `models.ts:102` | ✅ V1 (`006:396`, `028:132`, `040:563`) | ✅ legacy | ❌ | ❌ | ❌ | ❌ | **BACKEND_ONLY** |
| E-13 | mención / respuesta en sala | ❌ no existe | ❌ **no existe** | ❌ **—** | — | ❌ | ❌ | ❌ | ❌ | **MISSING** |
| E-14 | mensaje/reply relevante en sala | ❌ | ❌ | ❌ | — | ❌ | ❌ | ❌ | ❌ | **MISSING** |
| **CUENTA / SISTEMA** |
| E-15 | `system_notification` — aviso de soporte o sistema | Genérica | ✅ `models.ts:115` | ✅ V1 `create_system_notification` y `admin_broadcast` (`011:14-77`) | ✅ legacy | ❌ | ❌ | ❌ | ❌ | **BACKEND_ONLY** |
| E-16 | `report_update` — acción de moderación | Genérica | ❌ **no existe** | ✅ V1 (`013:28`) | ✅ legacy | ❌ | ❌ | ❌ | ❌ | **BACKEND_ONLY** (+ hueco de contrato) |
| E-17 | ticket actualizado | ❌ | ❌ **no existe** | ❌ **—** (dominio de tickets no existe en V2) | — | ❌ | ❌ | ❌ | ❌ | **MISSING** |
| **FOTO** |
| E-18 | `photo_reveal_request` | Genérica | ✅ `models.ts:112` | ❌ **—** («Reveal domain absent») | ❌ | ❌ | ❌ | ❌ | ❌ | **MISSING** / `BLOCKED_BY_BACKEND` |
| E-19 | `photo_reveal_granted` | Genérica | ✅ `models.ts:113` | ❌ **—** | ❌ | ❌ | ❌ | ❌ | ❌ | **MISSING** / `BLOCKED_BY_BACKEND` |
| E-20 | `photo_reveal_rejected` | Genérica | ✅ `models.ts:114` | ❌ **—** | ❌ | ❌ | ❌ | ❌ | ❌ | **MISSING** / `BLOCKED_BY_BACKEND` |
| **ÁLBUM** |
| E-21 | `album_access_changed` | Genérica | ✅ `models.ts:115` | ❌ **—** (proposal `album.ts`, adaptador no disponible) | ❌ | ❌ | ❌ | ❌ | ❌ | **MISSING** |

**Recuento:** 21 eventos identificados · **0 `END_TO_END_READY`** · 0 `PARTIAL` · **7 `BACKEND_ONLY`** · **1 `CONTRACT_ONLY`** · **13 `MISSING`** · 0 `UI_ONLY` (la UI es genérica y no distingue eventos).

---

# 2 · Ficha por evento (§3 del encargo)

## E-01 · `opin_comment`
| Campo | Valor |
|---|---|
| Origen | Comentario en un OPIN ajeno |
| Actor | Quien comenta |
| Recipient | Autor del OPIN |
| Condición | `commenter != author` |
| Datos mínimos | `postId`, `commentId`, autor visible |
| Evento contractual | Sí |
| Backend lo produce | **No** |
| Persiste | No (V2) |
| Centro | Sí, si existiera |
| Unread | Sí, si existiera |
| Push | No |
| Preferencias | No |
| Deep-link esperado | `/opin/$postId` (con `commentId` para anclar) |
| Semántica de leído | `is_read` por fila |
| Dedup | No definida |
| Estado | **MISSING** |

## E-02 · `opin_reply`
| Campo | Valor |
|---|---|
| Origen | Respuesta editorial o hilo de respuesta |
| Actor | Equipo / autor del comentario padre |
| Recipient | Autor del OPIN |
| Condición | `author != actor` |
| Datos mínimos | `postId`, `commentId` |
| Evento contractual | Sí — **pero se solapa con `opin_comment` sin distinción documentada** |
| Backend lo produce | **No**. En V1 hay llamada (`opinService.js:1210,1626`) que termina en `skipped / disabled_for_cost_control` porque `opin_reply` no está en `ENABLED_NOTIFICATION_ACTIONS` (`userNotificationDispatchService.js:5-11`) |
| Estado | **MISSING** |

> **Hallazgo:** el contrato tiene dos nombres (`opin_comment`, `opin_reply`) para lo que el legado trataba como el mismo suceso. Sin una regla escrita de cuándo se usa cada uno, el productor futuro tendrá que inventarla — y dos productores distintos podrían notificar dos veces la misma acción.

## E-03 · `opin_reaction`
| Campo | Valor |
|---|---|
| Origen | Reacción a un OPIN |
| Recipient | Autor del OPIN |
| Evento contractual | Sí |
| Backend | **No** |
| Estado | **MISSING** |
| Nota de producto | Es el evento con mayor riesgo de ruido: sin agrupación («a 5 personas les gustó») el centro se llena de filas de un solo carácter. Requiere decisión de owner antes de implementar. |

## E-04 … E-06 · Esencias
| Campo | `essence_reply` | `essence_like` | `essence_repost` |
|---|---|---|---|
| Origen | Respuesta a una Esencia | Like | Repost |
| Actor | Quien responde / reacciona / reposta | ídem | ídem |
| Recipient | Autor de la Esencia | ídem | ídem |
| Datos mínimos | `essenceId`, autor visible | `essenceId` | `essenceId` |
| Contrato | ✅ | ✅ | ✅ |
| Backend | ❌ | ❌ | ❌ |
| Deep-link | `/esencias` (no existe ruta a Esencia individual) | ídem | ídem |
| Estado | **MISSING** | **MISSING** | **MISSING** |

> El proposal de Esencias declara `replyEssence`/`repostEssence` y contadores (`src/proposals/essences.ts:45-47,69-71`), así que el evento tiene sentido de producto. Pero **no hay ruta a una Esencia individual**, lo que hace que el deep-link no tenga destino posible aunque el intent exista.

## E-07 / E-08 · Solicitud recibida y aceptada
| Campo | `private_request_received` | `private_request_accepted` |
|---|---|---|
| Origen | RPC `send_private_request` | RPC `respond_private_request(accepted=true)` |
| Actor | Solicitante | Quien acepta |
| Recipient | Destinatario | Solicitante |
| Condición | No existe solicitud pendiente previa (hay manejo de `unique_violation`) | Decisión = aceptar |
| Datos mínimos | `requestId`, mensaje de la solicitud (≤500) | `requestId`, `conversationId` |
| Contrato | ✅ | ✅ |
| Backend | ✅ **V1** | ✅ **V1** |
| Persistencia | `public.notifications` (legacy) | ídem |
| Deep-link | `/chat/solicitudes` | `/chat/privados/$threadId` |
| Leído | `is_read`; además el trigger `sync_private_request_notification_state` marca como leída la notificación cuando cambia el estado de la solicitud (`034:7-26`) — **semántica útil y no replicada en V2** |
| Estado | **BACKEND_ONLY** | **BACKEND_ONLY** |

## E-09 · Solicitud rechazada
- Contrato: `private_request_rejected` ✅.
- Backend: **no la produce**. `respond_private_request(false)` actualiza el estado (`006:383`) y retorna; no inserta notificación.
- **Estado: `CONTRACT_ONLY`.** El contrato promete algo que el backend no hace.

## E-10 / E-11 · Contacto compartido
- Backend V1 produce `private_contact_request` y `private_contact_accepted` (`008:93,129`).
- **El contrato de V2 no tiene esos nombres.** `NotificationEventName` no los incluye.
- Consecuencia: si se conectara el productor tal cual, el cliente recibiría un `event` fuera de la unión tipada. **Estado: `BACKEND_ONLY` + hueco de contrato.**

## E-12 · `private_message`
| Campo | Valor |
|---|---|
| Origen | RPC de envío de mensaje privado |
| Actor | Emisor |
| Recipient | Cada otro miembro de la conversación (`conversation_members … left_at is null`) |
| Condición | Un insert por destinatario distinto del emisor |
| Datos mínimos | `messageId`, `conversationId`, **autor** |
| Contenido actual | ⚠️ `left(normalized_content, 500)` — **el texto del mensaje se copia en la notificación** (`040:563-568`) |
| Contrato | ✅ |
| Backend | ✅ V1 |
| Deep-link | `/chat/privados/$threadId` (intent `conversation`) |
| Leído | `is_read` por fila; **no** se sincroniza con los recibos del mensaje |
| Dedup | Sin clave; el `inserted_now` del RPC protege el mensaje, no la notificación |
| Estado | **BACKEND_ONLY** |

## E-13 / E-14 · Sala
- No hay evento contractual ni productor. `MessageVM.reply` existe (`models.ts:94`) pero no dispara nada.
- **Estado: `MISSING`.** Requiere decisión de producto: notificar menciones en una sala pública puede ser más ruido que valor.

## E-15 · `system_notification`
| Campo | Valor |
|---|---|
| Origen | `create_system_notification` (self o admin) / `admin_broadcast_system_notification` (admin) |
| Actor | El propio usuario o un admin |
| Recipient | El propio usuario, o por audiencia (`all`/`registered`/`guests`) |
| Datos | `title`, `content`, `icon`, `link`, `priority` |
| Contrato | ✅ |
| Backend | ✅ V1, con auditoría en `audit_events` |
| Riesgo | `link` de texto libre (§10.4 del audit) |
| Estado | **BACKEND_ONLY** |

## E-16 · `report_update`
- V1 produce `report_update` (`013:28`) al resolver un reporte.
- **No está en `NotificationEventName`.** Estado: **BACKEND_ONLY + hueco de contrato**.

## E-17 · Tickets
- V2 no tiene dominio de tickets. Sin productor y sin ruta destino.
- **Estado: `MISSING`** (y depende de una decisión de producto mayor: ¿V2 recupera soporte?).

## E-18 … E-20 · Revelado de foto
- Los tres eventos están en el contrato. El backend declara el dominio de reveal **ausente** (`capabilities.json`: «Reveal domain absent»).
- **Estado: `MISSING` / `BLOCKED_BY_BACKEND`.** No es un fallo de notificaciones: es un dominio que aún no existe.

## E-21 · `album_access_changed`
- Contrato ✅; el proposal de álbum define el modelo con permisos y pase (`src/proposals/album.ts`), pero el adaptador de producción es `unavailable()`.
- **Estado: `MISSING`.**

---

# 3 · Eventos futuros (capacidad documentada, no implementada)

| Evento futuro | Qué necesitaría | Qué choca hoy |
|---|---|---|
| **Estado de 24 h** | Intent `{kind:'state', roomId, authorId}` + categoría `states` + política de caducidad. El estado es efímero: la notificación podría sobrevivir al contenido | No hay categoría ni intent; el modelo de `NotificationVM` no tiene `expiresAt` (sólo el sustrato legacy tiene columna) |
| **Foro anónimo** | Intent `{kind:'forum_thread', threadId}`; decidir **qué identidad** aparece en el push | El anonimato del foro es de pantalla, no técnico: un push con el nombre real rompería el producto |
| **Rondas temáticas / eventos** | Aviso programado (no generado por interacción); categoría `events`; origen servidor/cron | El contrato no distingue notificación *de interacción* de *programada*; además no hay scheduler en V2 |

---

# 4 · Observaciones de la matriz

1. **La UI no distingue eventos.** Un único renderizador pinta `title` + `body`; `event` y `category` se reciben y se ignoran. Por eso la columna «UI» dice «genérica» en todas las filas: técnicamente hay una pantalla, pero **no hay una sola diferencia visual entre un mensaje privado y un aviso de moderación**.
2. **El contrato está por delante del backend en 14 de 21 eventos** (los 13 `MISSING`, de los que 8 son OPIN/Esencias/sala/tickets y 5 reveal/álbum, más el `CONTRACT_ONLY` del rechazo) **y por detrás en 3** (`private_contact_request`, `private_contact_accepted`, `report_update`) que el backend ya emite y el contrato desconoce.
3. **Estado `BACKEND_ONLY` no significa «funciona»**: significa que existe un productor en el sustrato legacy, y que la lectura para V2 está cerrada por `capabilities.json`. Nada de esto se ha verificado contra una base de datos real.
4. **Cero eventos con deduplicación.** Ninguno de los productores revisados usa una clave de idempotencia para la notificación.
