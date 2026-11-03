# V2 · HANDOFF DE FRONTEND — TAXONOMÍA CANÓNICA DE NOTIFICACIONES (R1)

**Gate:** `V2_NOTIFICATIONS_CANONICAL_TAXONOMY_MASTER_RECONCILIATION_R1`
**Destinatario:** CIAN — frontend / copy / estados / accesibilidad
**Modo:** `DOCUMENTATION ONLY`
**Fuente de producto:** `V2_NOTIFICATIONS_CANONICAL_TAXONOMY_MASTER_R1.md`
**Copy congelado:** `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R2.md`
**Frontend canónico:** `v2-integration/approved`
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1`

```
CODIGO_MODIFICADO      = NO
CONTRATOS_MODIFICADOS  = NO
CAPACIDADES_ACTIVADAS  = 0
RUTAS_NUEVAS           = 0
DEPLOY                 = NO
```

> Este documento describe **qué debe quedar** y **cómo se acepta**. No contiene cambios de código y no enciende nada.

---

# §0 · Punto de partida medido

| Objeto | Estado real | Evidencia |
|---|---|---|
| Centro de notificaciones | **Stub de 36 líneas**: pinta `title` y `body` de una lista plana. Sin agrupación, sin contador, sin destino | `src/routes/_app/notificaciones.tsx:18-24` |
| Uso de `category` en la UI | **Ninguno**: el centro no lee `category` ni `intent` | grep sobre `src/routes` y `src/components` |
| Uso de `intent` en la UI | **Ninguno**: una fila no es un enlace | ídem |
| Manejo de `body: ""` | Se pinta `<p>{n.body}</p>`; hoy **no** ocupa línea (sin margen base y sin contenido no hay caja de línea) | `notificaciones.tsx:21` |
| Tolerancia a eventos desconocidos (`AC-N-11`) | **No implementada**: el cliente pinta toda fila que el servidor entregue | `notificaciones.tsx:20` |
| Pantalla de preferencias | **No existe**; sólo una lista estática de etiquetas | `NotificationOptIn.tsx:177-228` |
| `NOTIFICATION_CATEGORIES` | **No son categorías**: 13 etiquetas por **evento**, con 2 ids inexistentes | `NotificationOptIn.tsx:177-191` |
| Prueba del contrato | Fija **15 eventos** y **7 categorías exactas** | `src/test/design2-contract.test.ts:110-119` |

**Lectura en una línea.** El centro es un stub correcto y honesto: no promete nada que no pueda cumplir. El trabajo real no se hace en este gate; lo que este documento fija es **lo que tiene que ser verdad cuando se haga**, y los tres defectos que ya existen y no dependen de backend.

---

# §1 · Los tres defectos que ya existen

## `N-FE-01` · `NOTIFICATION_CATEGORIES` enseña granularidad por evento

`NotificationOptIn.tsx:177-191` declara una lista llamada **categorías** con 13 entradas que en realidad son **eventos**:

| Problema | Detalle |
|---|---|
| Nombre falso | Se llama `NOTIFICATION_CATEGORIES`; el contrato tiene 8 categorías |
| 2 ids que no existen | `private_request` y `request_accepted` no son eventos; nombran mal `private_request_received` y `private_request_accepted` |
| 2 eventos del contrato sin ninguna etiqueta | `private_request_rejected`, `album_access_changed` |
| 6 eventos canónicos sin etiqueta | los 3 de soporte, `report_status_changed` y los 2 de moderación: la lista no los conoce |
| Contradice una regla aprobada | «Las preferencias se expresan **por categoría**, nunca por evento» (`V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_R1.md:241`) |

**Hoy no es un control muerto** —es una lista estática de etiquetas, y el párrafo de `:219` explica honestamente que todavía no se puede ajustar—, pero **enseña el modelo equivocado**: cuando llegue la pantalla de preferencias, lo natural será cablear esta lista y producir 13 interruptores donde el producto define 8.

**Qué debe quedar.** La lista se sustituye por las **8 categorías canónicas** cuando existan preferencias reales. Mientras no existan, la sección puede seguir siendo informativa, pero nombrando categorías, no eventos.

## `N-FE-02` · La prueba del contrato se pondrá en rojo con el delta

`design2-contract.test.ts:110-119` fija `toHaveLength(15)` y las 7 categorías exactas. Al aplicarse el delta de contrato (21 eventos, 8 categorías) **esa prueba falla por diseño**.

**Regla:** se actualiza **en el mismo commit** que el delta de tipos. Nunca antes (sería una prueba que miente) y nunca después (sería un build roto). Este gate no la toca.

## `N-FE-03` · `AC-N-11` no está implementado

El requisito dice: un `event` desconocido **no** debe producir fila huérfana ni incrementar el contador. Hoy el cliente pinta lo que el servidor entrega (`notificaciones.tsx:20`).

**Qué debe quedar** cuando el centro sea real: una lista de eventos conocidos en el cliente; lo que no esté, se descarta **antes** de pintar y **antes** de contar. Es lo que permitirá que el backend legacy emita `private_contact_*` sin romper nada.

**Aviso de diseño:** descartar no es lo mismo que ocultar. Un evento desconocido no se pinta *y* no cuenta. Si se pinta en gris, ya está contando.

---

# §2 · Lo que cambia en el modelo (sólo cuando el contrato cambie)

| Pieza | Hoy | Después | Efecto en UI |
|---|---|---|---|
| `NotificationEventName` | 15 | **21** | La lista de conocidos de `N-FE-03`; nada más |
| `NotificationCategory` | 7 | **8** (`+support`) | `NotificationPreferencesVM.categories` gana una clave; **no** hay migración de forma |
| `NotificationIntent` | 7 | **10** (`+support`, `+report`, `+moderation`) | 3 destinos nuevos, **2 sin superficie** (`report`, `moderation`) |

---

# §3 · Destinos: tres `intent` sin pantalla

| Intent | Superficie | Estado | Qué hace la UI |
|---|---|---|---|
| `support` | `/soporte/{ticketId}` | existe, sirve `SupportUnavailable` | Fila **no navegable** hasta que la pantalla esté montada |
| `report` | ninguna | `BLOCKED_FRONTEND` | Fila **no navegable**; sin enlace, sin «ver detalle» |
| `moderation` | ninguna (no hay superficie de apelación) | `BLOCKED_FRONTEND` | Fila **no navegable** |

**`N-FE-04` — una fila sin destino no es un enlace roto.** Se pinta como texto y **no** se envuelve en `<a>` ni en un botón. Un enlace que lleva a 404 o a una ruta desactivada es peor que un texto.

**`N-FE-05` — nunca un fallback de destino.** Si un `intent` no está reconocido, la fila se pinta como texto. **No** se navega a `/`, ni a `/notificaciones`, ni se abre un modal genérico: son destinos inventados.

**`N-FE-05b` — `category` puede ser `null`.** El contrato lo permite (`models.ts:130`: `category: NotificationCategory | null`). Si el centro agrupa por categoría y el valor es nulo, la fila va a un grupo neutro («Otros» o sin grupo), **nunca** a una categoría adivinada ni a una novena categoría nueva.

---

# §4 · Destinos que envejecen

`N-FE-04` cubre el caso estático. Este cubre el dinámico, que es el que se olvida:

| Caso | Estado del recurso al pulsar | Qué se pinta |
|---|---|---|
| `photo_reveal_granted` de un reveal **revocado después** de notificar | el reveal ya no es legible | «Esta foto ya no está disponible». **No** un panel de error |
| `photo_reveal_request` de una solicitud ya resuelta | `granted` / `rejected` / `invalidated` | La pantalla del reveal, en su estado actual |
| `support` cuyo ticket se cerró | `cerrado` | «Esta solicitud está cerrada» + «Abrir una nueva» |
| `opin` / `essence` de contenido borrado | inexistente | Estado de no disponible, no de error |

**Regla:** un destino que ya no aplica es un **estado**, no un fallo. El centro nunca debe convertir un hecho pasado en un error presente.

---

# §5 · Copy: lo que el frontend no puede reintroducir

El texto literal está en R2. Aquí, las cuatro prohibiciones que el código puede violar sin darse cuenta:

| Prohibición | Ejemplo prohibido | Por qué |
|---|---|---|
| Mandar a una superficie no activada | «Consulta el detalle en Ayuda y soporte.» | Es el defecto `C-1` del paquete de moderación: superficie inexistente, inalcanzable y sin autoridad |
| Cualquier plazo | «24 horas», «en breve», «pronto» | Regla global 2 de R2 |
| Alias en push | `{alias} te escribió` en el texto de push | Regla global 5: el alias es sólo in-app |
| URL libre | navegar `notification.link` | Vector de phishing heredado del legado; el `intent` es cerrado |

**`N-FE-07`** — el cuerpo del aviso de sanción es **vacío** por diseño. La UI no debe rellenarlo, ni con «más información», ni con «contacta con soporte», ni con un enlace a `/faq`. Un cuerpo vacío es una decisión de producto, no un hueco que rellenar.

---

# §6 · Estados exigidos del centro (cuando se construya)

| Estado | Condición | Copy | Salida |
|---|---|---|---|
| `LOADING` | lectura en curso | esqueletos, título dibujado | — |
| `EMPTY` | respondió, cero filas | «Estás al día» + «No tienes notificaciones.» | — |
| `ERROR` | fallo reintentable | mensaje del puerto | «Reintentar» |
| `BACKEND_NOT_READY` | capacidad no certificada | estado honesto, **sin datos de ejemplo** | — |
| `SIN SESIÓN` | no hay sesión | `StatePanel kind="permission"` | entrada |

**Invariante vigente:** `EMPTY ≠ BACKEND_NOT_READY`. «No tienes notificaciones» es un hecho; «no puedo saberlo» es otro.

**`N-FE-08`** — cuerpo vacío sin línea fantasma. Hoy se cumple por accidente (`p` sin margen base y sin contenido no genera caja de línea). Debe fijarse con una prueba, o el primer ajuste de estilos lo romperá en 14 de los 21 eventos.

---

# §7 · Preferencias: la pantalla que aún no existe

Cuando exista (`notifications.preferences`), estas son las reglas ya decididas:

| Regla | Detalle |
|---|---|
| Granularidad **por categoría** | 8 interruptores, nunca por evento (`ACCEPTANCE_R1.md:241`) |
| Canales por separado | `inApp` y `push` independientes por categoría |
| `globalInApp` | **No** se expone: no es mutable en el patch del contrato |
| Nada de interruptor muerto | Si una categoría no puede producir ningún evento con `PRODUCER_CERTIFIED`, no se muestra su interruptor (`OPEN_UX_RULE N-3`, fuente maestra `§F.3`) |
| Transaccionales | Los avisos de moderación se emiten con independencia de la preferencia; la UI **no** debe ofrecer un interruptor que sugiera lo contrario |

La regla de `N-3` deja fuera, hoy, `opin`, `essences` y `support`. Es una recomendación de UX, no una decisión cerrada: no bloquea nada porque la pantalla no existe.

---

# §8 · Accesibilidad

| Aspecto | Regla |
|---|---|
| No leída | Nunca sólo color: `aria-label` o texto («Sin leer») |
| Contador de la campana | Ya existe y usa `aria-label` con el número (`NotificationOptIn.tsx:170-174`); conservarlo |
| Filas no navegables | Si no son enlaces, **no** reciben rol de enlace ni `tabindex`; un `li` con foco que no hace nada es peor que texto |
| Estados | Texto siempre; el color nunca es la única señal |
| Contraste | Tokens de `src/styles.css`; `fg-subtle` no es texto legible |
| Responsive | 390 px sin scroll horizontal |

---

# §9 · Prohibiciones de este gate

| Prohibido | Por qué |
|---|---|
| Crear una superficie de moderación o de apelación | No hay contrato, ni operaciones, ni decisión de producto |
| Montar un centro de notificaciones «de verdad» con fixtures en producción | El arnés `/__review` es el único sitio con datos ficticios, y es dev-only |
| Rellenar el cuerpo vacío de la sanción | `N-FE-07` |
| Convertir un `intent` sin superficie en un enlace | `N-FE-04` |
| Tocar `src/test/design2-contract.test.ts` ahora | Se actualiza con el delta de contrato, no antes (`N-FE-02`) |
| Activar `push` de moderación | `PUSH_ALLOWED = NO` en R2 §3.9.3 |

---

# §10 · Criterios de aceptación

| ID | Caso | Esperado | Falla si |
|---|---|---|---|
| `N-FE-01` | La lista de etiquetas de ajustes con el modelo final | Nombra **8 categorías** | nombra eventos, o contiene `private_request` / `request_accepted` |
| `N-FE-02` | Delta de contrato aplicado | La prueba de contrato se actualiza en el mismo commit | la prueba queda en rojo o se borra |
| `N-FE-03` | Fila con `event` desconocido | 0 filas pintadas, 0 en el contador | se pinta en gris o cuenta |
| `N-FE-04` | Fila con `intent` `report` / `moderation` | Texto sin enlace | hay `<a>` o botón |
| `N-FE-05` | `intent` no reconocido | Texto sin enlace | navega a un destino por defecto |
| `N-FE-06` | Reveal revocado después de notificar | «Esta foto ya no está disponible» | panel de error |
| `N-FE-07` | Aviso de sanción | Cuerpo vacío, sin añadidos | aparece «más información», `/faq` o similar |
| `N-FE-08` | `body: ""` en los 14 eventos que lo usan | Sin línea fantasma | hay espacio reservado |
| `N-FE-09` | Cuerpo de texto | Cero plazos, cero URLs, alias sólo in-app | grep encuentra «24», «breve», «pronto», `http` |
| `N-FE-10` | Preferencias (cuando existan) | 8 interruptores por categoría × 2 canales | un interruptor por evento |
| `N-FE-11` | Categoría sin eventos producibles | No se muestra su interruptor | se muestra y no hace nada |
| `N-FE-12` | Fila no leída | Señal no cromática | sólo color |
| `N-FE-13` | `EMPTY` vs `BACKEND_NOT_READY` | Dos estados distintos | «Estás al día» con backend caído |
| `N-FE-14` | 390 px | Sin scroll horizontal | desbordamiento |

`N-FE-01`, `N-FE-04` y `N-FE-07` son los que un impulso de «dejarlo presentable» rompería primero.

---

# §11 · Qué es ejecutable hoy

| Trabajo | ¿Hoy? | Por qué |
|---|---|---|
| `N-FE-03` (tolerancia a eventos desconocidos) | **SÍ, cuando el centro sea real** | No depende de backend; hoy el stub no tiene lista de conocidos que descartar |
| `N-FE-01` (lista de ajustes con categorías) | **SÍ** | Es copy y estructura de una lista estática; no depende de backend |
| `N-FE-08` (prueba de cuerpo vacío) | **SÍ** | Es una prueba sobre el render actual |
| `N-FE-02` (prueba de contrato) | **NO** | Espera al delta de contrato |
| `N-FE-04`…`N-FE-07`, `N-FE-10`, `N-FE-11` | **NO** | Exigen centro real, preferencias o superficies que no existen |
| Cualquier superficie de moderación | **NO** | No hay contrato ni decisión |

**Lo que no se hace aunque sea tentador:** pintar categorías con iconos nuevos, añadir «ver todo» a un centro sin destinos, o cablear `system_notification` a un panel de avisos que no existe.

---

# §12 · Lo que este handoff no hace

No modifica código. No cambia `capabilities.json`. No toca `src/contracts/`. No crea rutas. No activa el centro ni el push. No crea superficie de moderación. No reabre ninguna decisión de producto.

**STOP. NO SQL. NO Production. NO deploy.**
