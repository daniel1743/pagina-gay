# V2_SUPPORT_TICKETS_FRONTEND_HANDOFF_R1

**Gate:** `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1`
**Destinatario:** CIAN — frontend / copy / estados / accesibilidad
**Regla de este documento:** describe **qué debe quedar** y **cómo se acepta**. No contiene código, no modifica código, no activa nada.
**Contrato de producto que aplica:** `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1.md`
**Frontend canónico:** `v2-integration/approved`
**Fecha:** 2026-10-29 · Contrato `2.0.0-design.2`

```
CANAL_ACTIVADO   = NO
RUTAS_CABLEADAS  = 0
DEPLOY           = NO
```

---

## §0 · Punto de partida medido

| Objeto | Estado real | Evidencia |
|---|---|---|
| `/soporte` | Ruta real → `SupportUnavailable` (título de estado, sin formulario, salidas `/faq` y `/legal/normas`) | `src/routes/_app/soporte/index.tsx` (9 líneas) |
| `/soporte/nuevo` | Ruta real → mismo componente; `validateSearch` acepta sólo `relacion` | `…/soporte/nuevo.tsx` (13 líneas) |
| `/soporte/$ticketId` | Ruta real → mismo componente | `…/soporte/$ticketId.tsx` (9 líneas) |
| `SupportHome` | **Construido y sin cablear**: único importador es `src/test/support-tickets.test.tsx` | `src/components/v2/Support.tsx`, grep de importadores |
| `SupportNew`, `SupportTicketDetail` | Ídem | `SupportNew.tsx`, `SupportThread.tsx` |
| Puertos | `supportPorts` = `createUnavailableSupportPorts()`; las seis responden `BACKEND_NOT_READY` | `src/proposals/support.ts` |
| Capacidad | **No existe el grupo `support`** en `capabilities.json`; `gatePorts` no tiene nada que habilitar | `V2_SUPPORT_TICKETS_CAPABILITY_DEPENDENCY_MAP_R1.md` |
| Consola de staff | **No existe ninguna superficie** | `…ADMIN_HIDDEN_FRONTEND_RECONCILIATION_R1.md:56,117` |
| Alcanzabilidad sin elegibilidad | **Bloqueada**: `_app` sólo pinta hijos con `eligible` o `bootstrap` | `src/routes/_app.tsx:4`, `EligibilityGate.tsx:61` |

**Lectura en una línea.** Las pantallas están escritas y **deliberadamente desconectadas**. Eso es correcto y se mantiene: un formulario que termina en `BACKEND_NOT_READY` después de que la persona haya escrito su caso es peor que un estado honesto.

---

## §1 · Lo único ejecutable hoy

### `F-S-01` · Salida de ayuda en el gate de elegibilidad

**Defecto medido.** Quien está atascado en la incorporación —el caso que más necesita ayuda— no alcanza `/soporte`: `EligibilityGate` lo redirige a `/incorporacion` antes de montar `_app` (`s5` del gate de reconciliación). `D-SUP-01` es una decisión **cerrada**: el soporte informativo es accesible antes de la elegibilidad.

**Qué debe quedar.** En el panel del gate, un enlace de ayuda visible que lleve a contenido **publicado**:

| Aspecto | Regla |
|---|---|
| Texto | «¿Necesitas ayuda para terminar?» + enlace a `/faq` |
| Destino | Una ruta que **publique texto real**: `/faq` o `/legal/normas` |
| Prohibido | Enlazar a `/legal/seguridad` (documento vacío) o a `/soporte` (inalcanzable: es justo el bucle que se rompe) |
| No cambia | El gate sigue sin dejar pasar a `_app`; no se relaja ninguna condición |

**Por qué aquí y no con una ruta nueva.** Sacar lo informativo a `/ayuda` rompería la URL que ya está en el menú de cuenta, en los enlaces y en las pruebas. Una salida desde donde está el problema cuesta menos y resuelve el caso exacto.

**Aceptación.** Con `stage = photo`: el panel del gate muestra el enlace; al pulsarlo aparece texto publicado; ninguna ruta de `_app` se monta.

### `F-S-02` · Corrección de la salida actual

`SupportUnavailable` ya ofrece `/faq` y `/legal/normas` y ya no promete «Centro de seguridad». **Verificado, sin cambios.** Se conserva como está — incluido el hecho de que las tres rutas compartan componente para que no vuelvan a divergir.

---

## §2 · Rutas: la forma canónica no cambia

| Superficie | Ruta | Acción |
|---|---|---|
| Lista | `/soporte` | Cuando haya canal, montar `SupportHome` aquí |
| Nueva | `/soporte/nuevo` | Montar `SupportNew` |
| Detalle | `/soporte/$ticketId` | Montar `SupportTicketDetail` |

### §2.1 `NO_CREAR /soporte/tickets`

Tres razones, medidas:

1. **`/soporte` ya es la lista.** Una segunda URL para lo mismo obliga a decidir cuál es canónica y a mantener dos.
2. **Colisión con `$ticketId`.** `/soporte/tickets` sería hermana estática de `/soporte/$ticketId`: mientras no exista como ruta, cualquier enlace a `/soporte/tickets` cargaría **la ficha de un ticket con id `tickets`**; si existe, `/soporte/tickets/<algo>` deja de ser un id.
3. **El destino de los tres eventos ya está fijado**: `/soporte/{ticketId}` (`AC-N-09`).

---

## §3 · Regla de cableado

```
PANTALLA_MONTADA = capacidad support.* declarada AND certification con evidencia
```

Mientras falte cualquiera de las dos:

- Las tres rutas siguen sirviendo `SupportUnavailable`.
- **No** se monta `SupportHome` / `SupportNew` / `SupportTicketDetail` detrás de una bandera.
- **No** se muestran datos de ejemplo. Ni un ticket ficticio, ni un hilo de demostración.
- **No** se ofrece un botón de creación que termine en error de backend.

**Lo que sí se puede hacer sin backend:** las pantallas pueden seguir recibiendo fixtures **en el arnés de revisión** (`/__review`, dev-only) — ya lo hacen, y ahí es donde se revisan visualmente. El harness no es una ruta de producción y no lo será.

**Cuidado con el patrón `F-P-01` de presencia:** no encender la lista con una sola capacidad. La lista necesita `listOwnTickets` **y** el estado del canal (`getRules.canCreate`) para saber qué ofrecer. Con una sola, el índice pinta «No tienes solicitudes» cuando en realidad no puede saberlo.

---

## §4 · Estados exigidos

### §4.1 Lista (`/soporte`)

| Estado | Condición | Copy | Salida |
|---|---|---|---|
| `LOADING` | lectura en curso | Tres `SkeletonRow`, título dibujado | — |
| `EMPTY` | respondió, cero tickets | «No tienes solicitudes» + «Cuando escribas al equipo de soporte, verás aquí el estado y las respuestas.» | «Nueva solicitud» |
| `ERROR` | fallo reintentable | mensaje del puerto | «Reintentar» que vuelve a pedir |
| `BACKEND_NOT_READY` | capacidad no certificada | «Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.» | **sin** botón de creación |
| `SIN SESIÓN` | no hay sesión | `StatePanel kind="permission"` | entrada |

**Invariante: `EMPTY ≠ BACKEND_NOT_READY`.** «No tienes solicitudes» es un hecho; «no puedo saberlo» es otro. Confundirlos es el falso vacío.

### §4.2 Nueva (`/soporte/nuevo`)

| Estado | Qué se pinta |
|---|---|
| `TRIAGE` | Cuatro puertas. **A no crea ticket**: lleva a denuncia. B/C/D derivan la categoría; sólo D pregunta subtema |
| `FORM` | Asunto, descripción, urgencia, aviso de seguridad persistente. Botón deshabilitado hasta válido, con longitudes de `getRules` |
| `SUBMITTED` | Recibo: referencia corta, estado «Recibido». **Sin confeti, sin plazo, sin promesa** |
| `ERROR` | `FormAlert`; **el texto se conserva íntegro**; reintento con el mismo `clientMutationId` |
| `OFFLINE` | `StatePanel kind="offline"`; el borrador no se pierde |
| `SESSION_CHANGED` | El borrador se descarta; **nunca** se muestra a otra cuenta |
| `BACKEND_NOT_READY` | Estado honesto; **sin** formulario |

### §4.3 Detalle (`/soporte/$ticketId`)

| Estado | Qué se pinta |
|---|---|
| `recibido` / `en_revision` | Hilo + compositor |
| `esperando_usuario` | Estado «Esperando tu respuesta»; **el mensaje que lo explica siempre existe** |
| `resuelto` | Compositor disponible; responder reabre a `en_revision` |
| `cerrado` | «Esta solicitud está cerrada» + «Abrir una nueva». **Sin compositor** |
| `NOT_FOUND` | Ticket ajeno o inexistente: el mismo estado, sin distinguir |
| `LOADING` | Esqueletos del hilo |

**Indicadores:** `unreadForUser` (punto en la fila) es **distinto** del contador global de la campana. Abrir el hilo limpia ambos **para ese ticket**; `markAllRead` limpia sólo el global.

---

## §5 · Copy

### §5.1 Permitido

Declarar estado y hechos: «Recibido» · «En revisión» · «Esperando tu respuesta» · «Resuelto» · «Cerrado» · «Última actividad: hace 2 h» · «El equipo todavía no ha respondido» · **«No podemos prometer un tiempo de respuesta.»**

### §5.2 Prohibido, sin excepciones

| Prohibición | Ejemplo de lo que no se escribe |
|---|---|
| Cualquier plazo | «24 horas», «en breve», «respuesta inmediata», «normalmente tardamos» |
| Promesa de resultado | «lo solucionaremos», «vamos a eliminar esa cuenta» |
| Pedir credenciales o documentos | contraseña, códigos, DNI, datos de pago |
| Confirmar sanciones a terceros | «hemos sancionado a esa persona» |
| Revelar quién denunció | cualquier forma |
| Marketing en el recibo | confeti, «¡gracias por confiar!», ilustraciones celebratorias |

### §5.3 Obligatorio

| Texto | Dónde |
|---|---|
| «No compartas contraseñas ni códigos. El equipo nunca te los pedirá.» | Arriba del formulario, persistente |
| «Marcamos el motivo; el equipo decide la prioridad. No podemos prometer un tiempo de respuesta.» | Bajo el selector de urgencia |
| «El servicio de soporte todavía no está habilitado, así que esta solicitud no se enviará. Tu texto se queda en esta pantalla.» | Con `canCreate = false` |
| «Las respuestas todavía no están habilitadas. Cuando lo estén, podrás contestar aquí.» | Con respuestas no habilitadas |

### §5.4 El nombre del equipo

«Equipo de soporte». **Nunca** un nombre propio, un correo, un avatar de persona ni una disponibilidad.

---

## §6 · Accesibilidad y responsive

| Aspecto | Regla |
|---|---|
| Estados | **Texto siempre**; el color nunca es la única señal (los cinco estados llevan etiqueta) |
| Hilo | `aria-live="polite"` para mensajes nuevos; sin robar foco al llegar una respuesta |
| Compositor | Etiqueta asociada; `Enter` no envía solo (evita envíos accidentales en móvil) |
| Confirmación de cierre | `ConfirmDialog` con foco atrapado y foco devuelto al disparador |
| Errores | Asociados al campo (`aria-describedby`), no sólo un resumen arriba |
| Responsive | 390 px sin scroll horizontal; compositor sticky en móvil, al final de la tarjeta en escritorio |
| Contraste | Tokens de `src/styles.css`; `fg-subtle` no es texto legible (regla ya fijada) |
| Navegación | Sin tabla, sin selección múltiple, sin scroll infinito: «Ver más» al final |

---

## §7 · Errores → copy

| Código | Qué ve la persona | Reintentable |
|---|---|---|
| `AUTH_REQUIRED` | `StatePanel kind="permission"`; nunca un formulario vacío | No |
| `NOT_FOUND` | «Esta solicitud no está disponible.» (idéntico si es ajena) | No |
| `LIMIT_REACHED` | «Ya tienes solicitudes abiertas» + enlace a la lista | No |
| `COOLDOWN` | «Espera un momento antes de abrir otra.» Sin cifra si el servidor no la da | No |
| `INVALID_INPUT` | Error por campo, con el mensaje del servidor | No |
| `BACKEND_NOT_READY` | Estado honesto de §4 | No |
| Fallo de red | Mensaje + «Reintentar», **texto conservado** | Sí |

**Regla:** el mensaje sale del puerto. **No se inventa un texto de error.** Un puerto que falla no se convierte en un énfasis de producto.

---

## §8 · Superficie de staff: no se construye

| Aspecto | Decisión |
|---|---|
| Nombre | **«Centro de soporte»** — nunca «Admin», «Panel de administración», «Backoffice» |
| Ruta | `/equipo/soporte` y `/equipo/soporte/{ticketId}` — namespace propio, **fuera de `_app`** |
| Estado | **No existe, no se crea en este gate** |
| Por qué fuera de `_app` | `EligibilityGate` razona sobre elegibilidad de producto, no sobre membresías de staff |
| Guarda | `staff_memberships` + capacidad, resuelta en servidor; el cliente sólo decide si dibuja el enlace |
| Prohibido | Crear `/admin`, revivir `adminPrototype` (`NOT_NEEDED_V2`), montar la cola dentro de `_app`, o dibujar el enlace a partir de `profiles.role` |

**Nada de esto se implementa hoy:** no hay operaciones, ni membresías, ni una sola fila.

---

## §9 · Aceptación

| ID | Caso | Esperado | Falla si |
|---|---|---|---|
| `SUP-FE-01` | capacidades a `false` | Las tres rutas sirven `SupportUnavailable`; ningún formulario | aparece un campo de texto o un botón de envío |
| `SUP-FE-02` | `listOwnTickets` no certificada | Índice en `BACKEND_NOT_READY`, **sin** CTA de creación | se pinta «No tienes solicitudes» (falso vacío) |
| `SUP-FE-03` | `canCreate = false` | Botón deshabilitado con el literal de §5.3 | el botón envía y termina en error |
| `SUP-FE-04` | Puerta A del triage | **No** crea ticket; manda a denuncia | aparece el formulario |
| `SUP-FE-05` | Puerta D | Pregunta subtema; sin subtema no se puede enviar | envía con `topic` nulo |
| `SUP-FE-06` | Doble clic en enviar | Un solo ticket | dos tickets |
| `SUP-FE-07` | Fallo de envío | Texto íntegro + «Reintentar»; mismo `clientMutationId` | se pierde el texto |
| `SUP-FE-08` | Cambio de sesión con borrador | Se descarta; no aparece en otra cuenta | el borrador sobrevive |
| `SUP-FE-09` | Ticket `cerrado` | Sin compositor; «Abrir una nueva» | hay caja de texto |
| `SUP-FE-10` | Ticket `esperando_usuario` | Existe un mensaje del equipo que lo explica | el estado aparece sin mensaje |
| `SUP-FE-11` | Ticket `resuelto`, usuario responde | Vuelve a `en_revision` | el compositor está deshabilitado |
| `SUP-FE-12` | Ticket ajeno | `NOT_FOUND` idéntico al inexistente | se distingue «sin permiso» de «no existe» |
| `SUP-FE-13` | Los cinco estados | Etiqueta de texto en todos | alguno sólo con color |
| `SUP-FE-14` | Copy | Cero plazos, cero promesas de resultado | grep encuentra «24», «breve», «pronto», «inmediat» |
| `SUP-FE-15` | Formulario | Aviso de credenciales visible y persistente | desaparece al hacer scroll |
| `SUP-FE-16` | Recibo | Referencia + estado; sin confeti ni plazo | hay animación o promesa |
| `SUP-FE-17` | 390 px | Sin scroll horizontal; compositor usable | desbordamiento |
| `SUP-FE-18` | `stage = photo` | El gate ofrece salida a texto publicado | no hay salida, o lleva a documento vacío |
| `SUP-FE-19` | Enlace a `/soporte/tickets` | **No existe esa ruta**; no se crea | se implementa una segunda lista |
| `SUP-FE-20` | Navegación de staff | Ninguna superficie de staff en `_app`; `/admin` sigue en 404 | aparece cualquier enlace «Admin» |

`SUP-FE-01`, `SUP-FE-02` y `SUP-FE-19` son los que un impulso de «dejarlo listo» rompería primero.

---

## §10 · Qué es ejecutable hoy

| Trabajo | ¿Hoy? | Por qué |
|---|---|---|
| `SUP-FE-18` — salida de ayuda en el gate (`F-S-01`) | **SÍ** | Lógica de UI; no depende de backend ni de decisión |
| `SUP-FE-01`, `SUP-FE-03` | **SÍ** | El estado honesto ya existe; se conserva |
| `SUP-FE-13`, `SUP-FE-14`, `SUP-FE-15` (sólo si se montan pantallas) | **Parcial** | Literales revisables, pero sin canal no hay pantalla donde vivan |
| Cablear `SupportHome` / `SupportNew` / `SupportTicketDetail` | **NO** | Sin capacidad ni backend; montarlas convertiría un placeholder honesto en un callejón |
| `SUP-FE-04` … `SUP-FE-12` | **NO** | Exigen operaciones reales |
| Consola de staff | **NO** | Exige `staff_memberships`, que no existe |

**Lo que no se hace aunque sea tentador:** filtrar en cliente, simular un ticket, enlazar a `/soporte` desde el gate de elegibilidad (sería un bucle), o crear `/soporte/tickets` «por si acaso».

---

## §11 · Lo que este handoff no hace

No modifica código. No cambia `capabilities.json` (contrato de ingeniería; el frontend no puede poner `available: true` sin evidencia). No activa el canal. No crea la superficie de staff. No toca los contratos de `src/contracts/`. No reabre ninguna decisión de producto.

**STOP. NO SQL. NO Production. NO deploy.**
