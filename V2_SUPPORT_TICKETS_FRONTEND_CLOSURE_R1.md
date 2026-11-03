# V2_SUPPORT_TICKETS_FRONTEND_CLOSURE_R1

**Modo:** `FRONTEND_IMPLEMENTATION / SAFE_CLOSURE_ONLY`
**Workspace:** `v2-integration/approved` (frontend V2 canónico, contrato `2.0.0-design.2`)
**Precedente:** `V2_SUPPORT_TICKETS_FRONTEND_PHASE1_READY` — **ACEPTADO**
**Fecha:** 2026-10-28
**Alcance:** cerrar las tres decisiones del owner sobre la superficie ya entregada. No se añadió ninguna capacidad, ninguna ruta y ninguna operación.

> Sin backend. Sin SQL. Sin Supabase. Sin Production. Sin contratos nuevos.

---

## 1. Veredicto

**`V2_SUPPORT_TICKETS_FRONTEND_CLOSURE_READY`**

Las tres decisiones quedan cerradas y verificadas en el router real: `/soporte` tiene entrada discoverable en el menú de cuenta (escritorio y móvil), `pagos` no existe en el vocabulario de soporte, y el envío nace **deshabilitado con explicación visible y accesible** cuando el servidor no declara el alta como habilitada — sin llamar al puerto, sin simular éxito. Las tres rutas siguen intactas y el árbol sigue en **31 rutas**.

Typecheck, 474 tests (46 archivos), lint sobre los archivos tocados y build pasan.

---

## 2. Las tres decisiones del owner, cerradas

### 2.1 `/soporte` debe tener entrada visible en la navegación

| Dónde | Qué se añadió |
| --- | --- |
| `src/components/v2/layout/AppShell.tsx` | Fila **«Ayuda y soporte»** con `LifeBuoyIcon` en el menú de cuenta, entre «Centro de seguridad» y el separador de cierre de sesión |

El menú de cuenta es el mismo elemento (`<Menu label="Menú de cuenta">`) que ya usa la cabecera de escritorio (`md:flex`) y la de móvil (`md:hidden`), así que **una sola entrada sirve a ambos** sin tocar la barra de navegación principal ni la barra inferior de seis pestañas. Orden final del menú:

```
Mi perfil · Ajustes y privacidad · Centro de seguridad · Ayuda y soporte ─── Cerrar sesión
```

Esto **sustituye** la decisión 1 abierta en `§11` del informe de fase 1 («no está en la navegación global»).

### 2.2 `pagos` no es categoría P0

`pagos` se eliminó **del vocabulario**, no se dejó como etiqueta muerta:

| Archivo | Cambio |
| --- | --- |
| `src/proposals/support.ts` | `SupportTopic` ya no incluye `'pagos'`; `SUPPORT_TOPIC_LABEL` ya no tiene la entrada; el copy de la puerta D pasa a «Privacidad, moderación o mi contenido.» |
| `src/review/shims/support.ts` | `rules.topics` = `['privacidad','moderacion','mi_contenido','otro_mas']` |
| `src/test/support-tickets.test.tsx` | Dos casos nuevos (§5) |

Los temas que ofrece el selector, medidos en el navegador:

```
topicOptions: ["","privacidad","moderacion","mi_contenido","otro_mas"]   mentionsPagos: false
```

El test va más allá del selector: comprueba `document.body.textContent` completo, de modo que una mención en copy, ayuda o triage también falla.

### 2.3 Ningún envío que termine en `BACKEND_NOT_READY` tras interactuar

El principio elegido: **la UI sólo ofrece una mutación que el servidor ya declaró posible**. Se añadió un único campo booleano a las reglas del proposal (no al contrato):

```ts
// src/proposals/support.ts
export interface SupportRules {
  …
  /**
   * El servidor dice si el alta está habilitada. Es la única fuente: el botón de
   * envío nunca se ofrece para terminar en `BACKEND_NOT_READY` tras interactuar.
   */
  canCreate: boolean;
}
```

Consecuencias, todas verificadas:

- **Botón deshabilitado** desde el primer render: `disabled={!valid || !canCreate}`. Aunque el formulario esté completo y válido, con `canCreate: false` el botón está `disabled: true`.
- **Nunca llama al puerto**: `submit()` sale antes con `if (!valid || !canCreate || create.pending) return;`. El test lo prueba con un espía que falla si se invoca.
- **Explicación visible y accesible**: `FormAlert tone="info"` con el texto fijo `SUPPORT_CREATE_BLOCKED_COPY`, enlazado por `aria-describedby="support-create-blocked"` desde el propio botón; la pista bajo el botón dice «El envío está deshabilitado.».
- **Nada se pierde**: el borrador y los campos quedan donde estaban.
- **No hay éxito simulado**: no existe recibo, ni toast, ni cambio de estado; el componente sólo renderiza el aviso preventivo.

El mismo criterio se aplica al hilo, donde el dueño no lo pidió expresamente pero el fallo era idéntico: **sin `canReply` no hay compositor**. En su lugar aparece un panel `pending` («Responder todavía no está disponible») con `SUPPORT_REPLY_BLOCKED_COPY`. Y `canClose` ya ocultaba el botón de cierre.

> Alcance del cambio: `SupportRules` y `SupportTicketVM` son tipos **del proposal** (`src/proposals/support.ts`), no de `src/contracts/`. No se añadió operación, endpoint ni código de error: `canCreate` viaja en la misma lectura `getRules` que ya existía. Dicho de otro modo: no hay contrato nuevo, sólo un campo más en la respuesta que el servidor tendrá que dar cuando exista.

---

## 3. Archivos

### Modificados en esta clausura

| Archivo | Cambio |
| --- | --- |
| `src/proposals/support.ts` | `pagos` fuera de tipos y etiquetas; `canCreate` en `SupportRules`; copy de la puerta D; `SUPPORT_CREATE_BLOCKED_COPY` y `SUPPORT_REPLY_BLOCKED_COPY` |
| `src/components/v2/SupportNew.tsx` | `canCreate` gobierna el submit; alerta informativa + `aria-describedby` + pista deshabilitada |
| `src/components/v2/SupportThread.tsx` | Sin `canReply` ⇒ panel pendiente con explicación, en vez de compositor |
| `src/components/v2/layout/AppShell.tsx` | Entrada «Ayuda y soporte» en el menú de cuenta (+ `LifeBuoyIcon`) |
| `src/review/shims/support.ts` | Reglas sin `pagos` y con `canCreate: false`; `canReply`/`canClose` en `false` para todos los estados |
| `src/test/support-tickets.test.tsx` | 27 → 31 casos |
| `evidence/support-closure/capture.mjs` | Nuevo script de evidencia (8 capturas) |

### Sin tocar

`src/contracts/**` (incluido `capabilities.json`), `src/v2/**`, `src/styles.css`, `src/routes/**`, `src/routeTree.gen.ts`, `package.json`, cualquier `.sql`, cualquier cosa de Production.

**Rutas: 31, sin cambios.** El test de cobertura sigue pasando, así que no se añadió ni se perdió ninguna.

---

## 4. Validación ejecutada

> `bun` no está en el PATH de esta máquina: se ejecutaron los binarios de `node_modules` con Node. `package.json` no se modificó.

| Gate | Comando | Resultado |
| --- | --- | --- |
| Typecheck | `node node_modules/@typescript/native-preview/bin/tsgo --noEmit` | **exit 0** |
| Tests | `node node_modules/vitest/vitest.mjs run` | **46 archivos, 474 tests, 0 fallos** (antes 470: +4) |
| Lint | `eslint --rule '{"prettier/prettier":"off"}'` sobre los 6 archivos de la clausura (+ `Support.tsx` y `review/screens.ts` por vecindad) | **exit 0** |
| Build | `node scripts/prepare-public-sitemap.mjs && vite build` | **exit 0** |
| Route coverage | incluido en la suite (`treeIds.length === 31`) | **31, pasa** |
| Evidencia | `node evidence/support-closure/capture.mjs http://localhost:4174` | 8 capturas (§6) |

---

## 5. Casos nuevos

| Test | Qué asegura |
| --- | --- |
| `pagos_no_es_una_categoria_p0` | `SUPPORT_TOPIC_LABEL` no contiene `pagos` y las cuatro puertas del triage no lo mencionan |
| `la_lista_de_temas_no_ofrece_pagos` | Con «Otra consulta», las `option` del selector son exactamente los cuatro temas P0 y el DOM entero no menciona `pagos` |
| `sin_alta_habilitada_el_envio_nace_deshabilitado_y_no_llama_al_puerto` | Con formulario **completo y válido** y `canCreate: false`: el botón está `disabled`, `aria-describedby="support-create-blocked"`, la alerta lleva título y copy, la pista dice «El envío está deshabilitado.», el espía de `createTicket` **no se llamó** y el borrador sigue intacto |
| `sin_respuestas_habilitadas_el_hilo_no_ofrece_compositor` | Con `canReply: false`: no hay campo «Escribe una respuesta», el panel lo explica y no hay botón de cierre cuando `canClose` también es falso |

Los tests del harness siguen devolviendo `SERVICE_ERROR` en las mutaciones (no `BACKEND_NOT_READY`): un backend certificado puede fallar, lo que nunca ocurre es ofrecer un envío que el servidor ya dijo que no existe.

---

## 6. Evidencia (router real, harness `/__review`, CDP)

Servidor `vite --port 4174`, detenido al terminar. Valores medidos, transcritos literalmente del transcript.

```
1280 · menú de cuenta
  {"open":true,"items":["Mi perfil","Ajustes y privacidad","Centro de seguridad","Ayuda y soporte","Cerrar sesión"],"focusInside":true,"docWidth":1280,"viewport":1280}
1280 · destino
  {"h1":"Ayuda y soporte","hasList":true,"menuClosed":true,"docWidth":1280,"viewport":1280}
390 · menú de cuenta
  {"open":true,"items":["Mi perfil","Ajustes y privacidad","Centro de seguridad","Ayuda y soporte","Cerrar sesión"],"focusInside":true,"docWidth":390,"viewport":390}
390 · destino
  {"h1":"Ayuda y soporte","hasList":true,"menuClosed":true,"docWidth":390,"viewport":390}
390 · envío bloqueado (formulario completo)
  {"submit":{"disabled":true,"describedBy":"support-create-blocked"},"hint":"El envío está deshabilitado.",
   "alert":"El servicio de soporte todavía no está habilitado, así que esta solicitud no se enviará. Tu texto se queda en esta pantalla.",
   "alertTitle":"El envío todavía no está disponible","topicOptions":[],"mentionsPagos":false,"errorAlert":false,
   "docWidth":390,"viewport":390}
390 · temas ofrecidos
  {"submit":{"disabled":true,"describedBy":"support-create-blocked"},"hint":"El envío está deshabilitado.",
   "alert":"El servicio de soporte todavía no está habilitado, así que esta solicitud no se enviará. Tu texto se queda en esta pantalla.",
   "alertTitle":"El envío todavía no está disponible",
   "topicOptions":["","privacidad","moderacion","mi_contenido","otro_mas"],"mentionsPagos":false,"errorAlert":false,
   "docWidth":390,"viewport":390}
390 · detalle
  {"h1":"No puedo entrar a mi cuenta","composer":false,"replyPending":true,"closeButton":false,
   "roles":["Responder todavía no está disponibleLas respuestas todavía no están habilitadas. Cuando lo estén, podrás contestar aquí."],
   "docWidth":390,"viewport":390}
390 · oscuro
  {"submit":{"disabled":true,"describedBy":"support-create-blocked"},"hint":"El envío está deshabilitado.",
   "alert":"El servicio de soporte todavía no está habilitado, así que esta solicitud no se enviará. Tu texto se queda en esta pantalla.",
   "alertTitle":"El envío todavía no está disponible","topicOptions":[],"mentionsPagos":false,"errorAlert":false,
   "docWidth":390,"viewport":390}
```

Tres lecturas de esas medidas:

1. `focusInside: true` en ambos menús: al abrirse, el foco entra en el menú (patrón `Menu` existente, sin cambios).
2. `menuClosed: true` y `h1: "Ayuda y soporte"` tras hacer clic: la entrada navega de verdad a la ruta real, no a un ancla.
3. `errorAlert: false` con `submit.disabled: true`: **el único aviso es informativo**. No hay `role="alert"` porque no hubo intento fallido — no hay interacción que termina en error.

`docWidth === viewport` en todas las mediciones: sin desbordamiento horizontal.

| Captura | Viewport | Qué prueba |
| --- | --- | --- |
| `nav-1280-menu.png` | 1280×900 | Escritorio: «Ayuda y soporte» en el menú de cuenta |
| `nav-1280-soporte.png` | 1280×900 | El clic aterriza en `/soporte` |
| `nav-390-menu.png` | 390×844 | Móvil: la misma entrada, mismo orden |
| `nav-390-soporte.png` | 390×844 | El clic aterriza en `/soporte` |
| `nuevo-390-envio-bloqueado.png` | 390×844 | Formulario **completo**: botón deshabilitado + alerta informativa + pista |
| `nuevo-390-temas.png` | 390×844 | «Otra consulta»: cuatro temas, sin `pagos` |
| `detalle-390-respuestas-bloqueadas.png` | 390×844 | Hilo legible sin compositor, panel «Responder todavía no está disponible» |
| `nuevo-390-dark-bloqueado.png` | 390×844 | El bloqueo se lee igual en oscuro |

Reproducible con `node evidence/support-closure/capture.mjs http://localhost:4174`; el transcript crudo queda en `evidence/support-closure/capture-output.txt`.

---

## 7. Límites de este paquete (sin inventar PASS)

1. **`canCreate` es autoridad del servidor, no del frontend.** Hoy la composición de producción responde `BACKEND_NOT_READY` en `getRules`, así que lo que se ve en producción es el mismo panel pendiente de la fase 1, no el formulario con el botón bloqueado. La pantalla «envío bloqueado» sólo es alcanzable cuando el servidor responde reglas con `canCreate: false` — en la evidencia, a través del shim del harness.
2. **El harness sigue sin fingir éxito.** `canCreate: false` en la fixture mantiene la garantía: ninguna captura muestra un recibo.
3. **Los fixtures no son backend.** Los temas y el estado del formulario que aparecen en las capturas existen sólo en `/__review`.
4. **No hay E2E.** Sin backend no puede haberlo; se certifica presentación, accesibilidad del bloqueo y comportamiento de fallo.
5. **No se probó con teclado esta vez.** La fase 1 ya certificó el orden de foco y el recorrido del formulario; esta clausura sólo cambia el estado del botón, que sigue siendo un `<button type="submit">` nativo con `disabled`, y el panel informativo se anuncia por `role="status"`. No se re-ejecutó el recorrido de Tab.
6. **`aria-describedby` apunta a un solo nodo** (`support-create-blocked`) cuando el envío está bloqueado; la pista visible bajo el botón queda redundante a propósito, no doblemente referenciada.

---

## 8. Lo que NO se hizo

Backend, SQL, Supabase, Production, contratos nuevos, operaciones nuevas, rutas nuevas, consola de staff, adjuntos, SLA, reapertura, notificaciones de soporte. Tampoco se tocó la navegación principal ni la barra inferior: la entrada vive sólo en el menú de cuenta.

---

## 9. Lo que queda abierto (para el owner, no para este paquete)

1. **Cuándo se enciende el alta.** El día que el backend responda `canCreate: true` no hay cambio de frontend: el botón pasa a habilitarse solo con el formulario válido. Conviene decidir si, mientras tanto, la entrada del menú debe seguir visible llevando a un `/soporte` pendiente (hoy es lo que ocurre) o si prefiere que quede oculta hasta que exista backend.
2. **`pagos`, si vuelve.** Sería una fila en `rules.topics` y un miembro del tipo: dos líneas, sin cambio de componente.
3. **Notificación al crear una solicitud.** «Una acción = una notificación» sigue sin productor de eventos; es trabajo del paquete de backend.

---

## 10. Siguiente paso sugerido (no ejecutado)

Revisión visual de `evidence/support-closure/`. Con esto, el frontend de soporte está agotado: lo siguiente es el paquete de backend que defina las seis operaciones (reglas —incluido `canCreate`—, lista, detalle, alta, respuesta, cierre) y su política de permisos.

**`V2_SUPPORT_TICKETS_FRONTEND_CLOSURE_READY`**
