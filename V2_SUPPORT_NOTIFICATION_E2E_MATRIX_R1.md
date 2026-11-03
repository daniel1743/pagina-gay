# V2 · MATRIZ E2E DE SOPORTE Y NOTIFICACIONES (R1)

**Modo:** `PRODUCT / ACCEPTANCE / DESIGN_ONLY`
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`
**Parte de:** `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_READY`
**Hermano:** `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md`

> Matriz de aceptación esperada. **No ejecuta nada**: describe qué debe pasar, con qué se prueba y qué falta para poder probarlo. Ningún productor, ninguna ruta y ninguna operación se crean aquí.

---

# 0 · Resumen

| | |
|---|---|
| Comprobaciones E2E definidas | **13** |
| `P0_REQUIRED` | **11** |
| `P1_LATER` | **2** |
| Con bloqueo de backend hoy | **12 de 13** |
| Con bloqueo de frontend hoy | **2 de 13** (una de ellas además de backend) |
| Comprobaciones ejecutables **hoy**, sin backend | **3** (§5) |
| Eventos P0 cubiertos | **7** |

**Lectura en una línea:** de las 13 comprobaciones, ninguna pasa hoy de punta a punta. Tres pueden escribirse y pasar ya porque son de contrato o de copy; el resto espera backend, y dos esperan además frontend.

---

# 1 · Convención de clasificación

La clasificación pedida mezcla dos ejes distintos, y colapsarlos escondería uno:

- **Prioridad** — ¿hace falta para P0? → `P0_REQUIRED` · `P1_LATER`
- **Bloqueo** — ¿qué impide que pase hoy? → `BLOCKED_BACKEND` · `BLOCKED_FRONTEND` · `NONE`

Una comprobación **puede ser a la vez `P0_REQUIRED` y `BLOCKED_BACKEND`**; de hecho casi todas lo son. Por eso la matriz lleva las dos columnas. Una sola columna obligaría a elegir entre decir «es obligatorio» o decir «está bloqueado», y ambas cosas son ciertas.

En las tablas se usa la forma `P0_REQUIRED · BLOCKED_BACKEND`.

---

# 2 · Matriz A — las 13 comprobaciones

| # | Check | Qué debe pasar exactamente | Clasificación | Qué lo desbloquea |
|---|---|---|---|---|
| 1 | **Evento ocurre** | La acción de producto existe en V2: crear ticket, enviar mensaje privado, comentar OPIN, responder Esencia | `P0_REQUIRED · BLOCKED_BACKEND` | Grupo `support.*`; operaciones de escritura de chat, OPIN y Esencias |
| 2 | **Productor existe** | Al ocurrir, se inserta exactamente una fila de notificación para el destinatario correcto | `P0_REQUIRED · BLOCKED_BACKEND` | Productor por evento. Hoy: **ninguno para OPIN ni Esencias**; los privados sólo existen en el sustrato legacy; soporte no existe |
| 3 | **Persistencia** | La fila sobrevive a la recarga y se lee por el mismo id | `P0_REQUIRED · BLOCKED_BACKEND` | Proyección canónica de lectura sobre el sustrato |
| 4 | **Unread incrementa** | El contador global sube en 1 al ocurrir, y sólo en 1 | `P0_REQUIRED · BLOCKED_BACKEND` | Operación de conteo autoritativa, o `ahora.getSummary.unreadNotifications` renderizado |
| 5 | **Centro lo muestra** | Aparece en `/notificaciones` con título, cuerpo, fecha y categoría | `P0_REQUIRED · BLOCKED_BACKEND` | Proyección de lista. Para filas de soporte, además `BLOCKED_FRONTEND`: el renderizador debe entender el intent nuevo |
| 6 | **Click abre destino** | Tocar la fila navega al objeto correcto y deja la notificación leída | `P0_REQUIRED · BLOCKED_FRONTEND` | Consumo de `intent` en el centro (hoy cero consumidores) + rutas `/soporte/*` que no existen |
| 7 | **markRead** | Marcar una la deja leída y baja el contador en 1 | `P0_REQUIRED · BLOCKED_BACKEND` | `notifications.markRead` certificado |
| 8 | **markAllRead** | Marca todo lo visible, baja el contador a 0 y **no** modifica hilos ni `unreadForUser` | `P1_LATER · BLOCKED_BACKEND` | `notifications.markAllRead` certificado + botón en el centro (la operación existe y no tiene consumidor) |
| 9 | **Realtime refresh** | Otra pestaña/dispositivo recibe la fila sin recargar | `P1_LATER · BLOCKED_BACKEND` | `realtime.notifications` con proyección propia. En P0 basta refetch al abrir o al recuperar foco |
| 10 | **Preferencia `inApp=false`** | Con la categoría silenciada, **no se crea fila, no sube el contador y no hay push** | `P0_REQUIRED · BLOCKED_BACKEND` | Tabla de preferencias + **enforcement en el productor o en la entrega** |
| 11 | **Dedupe** | El mismo hecho repetido no produce dos filas; un hecho equivalente en ventana se agrega | `P0_REQUIRED · BLOCKED_BACKEND` | Clave de idempotencia por productor (§4.2) |
| 12 | **Bloqueo** | Un actor bloqueado no genera fila **ni** incrementa el contador | `P0_REQUIRED · BLOCKED_BACKEND` | Filtro de bloqueo en productor o en proyección de lectura y conteo |
| 13 | **Privacidad** | Ningún título ni cuerpo contiene contenido privado, alias en push, ni URL | `P0_REQUIRED · NONE` *(copy)* / `BLOCKED_BACKEND` *(runtime)* | Nada para la capa de copy: se puede escribir hoy (§5). En runtime, productores reales con centinelas |

> **Sobre el check 10:** filtrar en el cliente **no cuenta como pasar**. Si la fila se crea y la UI la oculta, el contador sigue subiendo en otras superficies y la preferencia es una mentira. La comprobación es sobre el productor/entrega, no sobre el render.

---

# 3 · Matriz B — cadena por evento P0

Leyenda: `✓` existe y sirve · `◐` existe sólo en el sustrato legacy o de forma parcial · `✗` no existe · `—` no aplica

| Evento | Productor | Persistencia | Unread | Centro | Destino | markRead | Pref. inApp | Dedupe | Bloqueo | **Estado** |
|---|---|---|---|---|---|---|---|---|---|---|
| `support_ticket_reply` | ✗ | ✗ | ✗ | ◐ | ✗ | ✗ | ✗ | ✗ | — | `BLOCKED_BACKEND` + `BLOCKED_FRONTEND` |
| `private_message` | ◐ | ◐ | ✗ | ◐ | ✓ | ✗ | ✗ | ✗ | ✗ | `BLOCKED_BACKEND` |
| `private_request_received` | ◐ | ◐ | ✗ | ◐ | ✓ | ✗ | ✗ | ✗ | ✗ | `BLOCKED_BACKEND` |
| `private_request_accepted` | ◐ | ◐ | ✗ | ◐ | ✓ | ✗ | ✗ | ✗ | ✗ | `BLOCKED_BACKEND` |
| `opin_comment` | ✗ | ✗ | ✗ | ◐ | ✓ | ✗ | ✗ | ✗ | ✗ | `BLOCKED_BACKEND` |
| `opin_reply` | ✗ | ✗ | ✗ | ◐ | ✓ | ✗ | ✗ | ✗ | ✗ | `BLOCKED_BACKEND` |
| `essence_reply` | ✗ | ✗ | ✗ | ◐ | ✓ | ✗ | ✗ | ✗ | ✗ | `BLOCKED_BACKEND` |

**Lo que la tabla dice de un vistazo:** la columna de destino es la única con `✓`. Todas las rutas a las que una notificación debería llevar **ya existen** (`/opin/$opinId`, `/chat/privados/$threadId`, `/chat/solicitudes`, `/esencias/$essenceId`). Lo que falta no es a dónde ir, sino quién lo diga y quién lo lea.

**El único `✗` de destino es soporte**, porque `/soporte` no existe todavía. Es el único evento P0 que necesita frontend además de backend.

**`◐` en Centro no es una virtud:** hay un renderizador genérico, pero ignora `intent`, `createdAt` y `category`. Sirve para pintar filas; no sirve para que una notificación haga su trabajo.

---

# 4 · Pruebas transversales

## 4.1 Bloqueo

```
Dado A y B con A habiendo bloqueado a B
Cuando B comenta una publicación de A
Entonces no se crea fila para A
  y el contador de A no cambia
  y no se emite push para A
```

Variantes obligatorias: reacción, solicitud privada, mensaje privado, respuesta a Esencia. **No debe existir** ningún estado intermedio en el que la fila se cree y se oculte: el contador subiría y bajaría al abrir.

## 4.2 Deduplicación

| Escenario | Esperado |
|---|---|
| El mismo mensaje reintentado (`clientMutationId` repetido) | Una fila |
| Tres mensajes seguidos en la misma conversación, sin leer | Una fila (se actualiza) |
| Leer la conversación y recibir otro mensaje | Fila nueva |
| Cinco reacciones a la misma publicación en 15 min | Una fila, `count=5` |
| Soporte responde y resuelve en la **misma** acción | Una fila: `support_ticket_reply` |
| Soporte responde y resuelve en acciones **distintas** | Dos filas, una por acción |
| Soporte edita permisos de un álbum tres veces en 2 min | Una fila |

## 4.3 Preferencia silenciada

```
Dada la categoría 'support' con inApp=false
Cuando soporte responde un ticket
Entonces no se crea fila
  y el contador no cambia
  y el hilo de soporte sigue mostrando el mensaje al abrirlo
```

**El centro in-app no se puede desactivar por completo** (`globalInApp` sólo lo decide el servidor); lo que se silencia es por categoría. Silenciar una categoría no puede romper el hilo: el contenido sigue ahí, sólo no avisa.

## 4.4 Privacidad

Protocolo de centinela: los productores de prueba escriben cadenas únicas en el contenido de origen.

| Origen | Centinela | Dónde NO puede aparecer |
|---|---|---|
| Mensaje privado | `CENTINELA_MENSAJE` | `title`, `body`, copy de push |
| Respuesta de soporte | `CENTINELA_SOPORTE` | `title`, `body`, copy de push |
| Descripción de ticket | `CENTINELA_TICKET` | `title`, `body`, copy de push |
| Motivo de denuncia | `CENTINELA_DENUNCIA` | `title`, `body`, copy de push |
| Nombre del álbum | `CENTINELA_ALBUM` | `title`, `body`, copy de push |

Además, sobre los 19 textos canónicos: prohibidas las cadenas `http://`, `https://`, `24 h`, `breve`, `pronto`, `inmediat`, `contraseña`, `código`. Y ningún `PUSH_COPY` puede contener `{alias}`.

---

# 5 · Qué se puede ejecutar hoy, sin backend

| Prueba | Por qué puede correr | Resultado esperado hoy |
|---|---|---|
| **Ausencia de eventos descartados** | Sólo depende de la unión tipada | `ticket_created`, `ticket_updated`, `support_ticket_needs_info`, `support_ticket_reopened` no están en `NotificationEventName` → **pasa** |
| **Cierre de intents** | `NotificationIntent` es una unión cerrada | Ningún intent acepta URL ni string libre → **pasa** |
| **Scan de copy prohibido** | Se aplica a esta matriz, no al código | Los 19 textos no contienen plazo, URL ni alias en push → **pasa** |
| Presentar los 4 eventos nuevos | Requiere cambiar el contrato | **No ejecutable** (y no se hace aquí) |
| Estado vacío honesto del centro | Ya existe | `BACKEND_NOT_READY` → «Muy pronto disponible» → **pasa** |
| Cualquier comprobación de la matriz A | Requiere productor o proyección | **No ejecutable** |

**Nota honesta:** las tres pruebas que pasan hoy son pruebas de *forma*. Certifican que el vocabulario es cerrado y el copy no filtra; no certifican que se entregue nada.

---

# 6 · Criterio de salida

La función «soporte con notificaciones» está terminada cuando:

1. Las 11 comprobaciones `P0_REQUIRED` de la matriz A pasan de punta a punta con backend real.
2. Los 7 eventos P0 de la matriz B tienen `✓` en todas las columnas salvo `Bloqueo` cuando no aplique.
3. Las cuatro pruebas transversales de §4 pasan.
4. Las tres pruebas de §5 siguen pasando (no se rompió el vocabulario cerrado al añadir eventos).
5. Un ticket creado desde una denuncia no contiene texto de la denuncia.
6. Ninguna pantalla de soporte promete un plazo.

**Nada de esto se cumple hoy.** Este documento no cambia ese hecho: lo hace medible.

---

# 7 · Veredicto

`V2_SUPPORT_NOTIFICATION_E2E_MATRIX_READY`

13 comprobaciones E2E, 7 eventos P0 con su cadena, 4 pruebas transversales y 3 pruebas ejecutables hoy. **Sin implementación, sin ejecución, sin backend, sin SQL, sin deploy.**
