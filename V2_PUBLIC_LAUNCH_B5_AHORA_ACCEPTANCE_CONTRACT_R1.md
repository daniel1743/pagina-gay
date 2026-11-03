# V2 · CONTRATO DE ACEPTACIÓN DE B5 · `/ahora`

**Registro:** `V2_PUBLIC_LAUNCH_B5_AHORA_ACCEPTANCE_CONTRACT_R1`
**Fecha:** 2026-10-28
**Modo:** `PRODUCT_ACCEPTANCE / READ_ONLY / NO_IMPLEMENTATION`
**Veredicto:** `V2_PUBLIC_LAUNCH_B5_AHORA_ACCEPTANCE_CONTRACT_READY`

**Fuentes:** `V2_PUBLIC_LAUNCH_EXECUTION_ROADMAP_R1.md` (B5) · `V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_R1.md` (`ACC-13`, `ACC-14`, `F-14`) · `V2_PUBLIC_LAUNCH_AGENT1_IMPLEMENTATION_HANDOFF_R1.md` (`T-B-03`) · lectura de `v2-integration/approved`.

**Decisiones que este contrato aplica, no discute:** `POST_LOGIN_DESTINATION = /ahora` · `B5_AHORA_CERTIFICATION = REQUIRED_BEFORE_PUBLIC_SWITCH` · Esencias `HIDE_UNTIL_READY` · OPIN `HIDE_UNTIL_READY` · `D-LAUNCH-04`.

---

# 0 · Cómo leer

## 0.1 La corrección de partida

El roadmap describe B5 como **una operación**: `ahora.getSummary`, `NOT_IMPLEMENTED_YET`. Medido en el código, `/ahora` no puede renderizar con una operación. Necesita:

| Qué | Dónde |
|---|---|
| `app.getRules` | `WithRules` envuelve **la ruta entera**: `src/routes/_app/ahora.tsx:316` → `src/components/v2/views.tsx:38-44` |
| `profile.getOwn` | saludo con nombre: `ahora.tsx:267, 272` |
| `ahora.getSummary` | paneles Personas, OPIN y Salas: `ahora.tsx:268, 279` |
| `requests.list` | «Continuar donde ibas»: `ahora.tsx:269` |
| `privateChat.list` | «Continuar donde ibas»: `ahora.tsx:270` |
| `presence.*` | el filtro `presence === 'online'` de Personas: `ahora.tsx:139` |
| `essencesPorts.listEssences` | franja de Esencias: `ahora.tsx:166` (puerto de propuesta, no del contrato) |

**B5 son cinco operaciones del contrato canónico, más presencia, más un puerto de propuesta que debe desaparecer.** No una.

## 0.2 Por qué `app.getRules` cambia el problema

```tsx
export function WithRules({ children }) {
  const rules = useOp('app.getRules', undefined as never);
  return <ResourceView resource={rules} …>{(r) => children(r)}</ResourceView>;
}
```

Si `app.getRules` no responde, **no se monta ningún panel**. No es que una tarjeta muestre «muy pronto»: la ruta completa se convierte en un único estado de indisponibilidad. Hoy `app.getRules` es `NOT_IMPLEMENTED_YET`, así que `/ahora` es, literalmente, una pantalla de error con barra de navegación.

Consecuencia: `app.getRules` es condición de existencia de B5, no un requisito de calidad.

## 0.3 Convención

| Campo | Significado |
|---|---|
| `B5-ACC-nn` | Ítem de aceptación de `/ahora` |
| `P0_REQUIRED` | Sin esto no hay B5 |
| `OPTIONAL_POST_LAUNCH` | Puede faltar y `/ahora` sigue siendo válido |
| `MUST_HIDE_IF_UNCERTIFIED` | No se pide: se retira de la superficie |
| `AGENT1_FRONTEND` / `AGENT2_BACKEND` / `CROSS_AGENT` | Quién debe actuar para que el ítem pase |

Un ítem pasa sólo si la UI esperada aparece, el dato esperado es real y la acción esperada se completa. Copy correcto con acción rota **falla**.

---

# 1 · Anatomía real de `/ahora`

Siete bloques, en orden de render. Ninguno es opcional en el código actual.

| # | Bloque | Líneas | De dónde salen los datos | Estado hoy |
|---|---|---|---|---|
| 1 | **Gate de reglas** (invisible) | `316` → `views.tsx:38` | `app.getRules` | `NOT_IMPLEMENTED_YET` ⇒ toda la ruta cae |
| 2 | **Saludo** «Hola, {nombre}» + recuento | `286-291` | `profile.getOwn`, `requests.list`, `privateChat.list` | depende de 3 operaciones |
| 3 | **Continuar donde ibas** | `88-131` | `requests.list` + `privateChat.list` | panel con estados propios |
| 4 | **Disponibles ahora** | `133-162` | `summary.people` filtrado por `presence==='online'` | doble dependencia: B5 + presencia |
| 5 | **Esencias** (franja) | `164-204` | `essencesPorts.listEssences` (propuesta) | **debe desaparecer** |
| 6 | **OPIN para ti** | `300-308` | `summary.opin` | **debe desaparecer** |
| 7 | **Salas con conversación** | `235-263` | `summary.rooms` | depende de B5, enlaza a B6 |

**Lo que ya está bien y no hay que tocar:** `SummarySection` (`64-83`) da a cada panel su propio estado sin compartir el summary, con reintento propio y sin heredar el vacío de otro panel. Es exactamente lo que el roadmap pedía a Agent 1 en B5, y ya está implementado y verificado por el gate de integridad de estado. **B5 no necesita rehacerlo.**

---

# 2 · Definición de B5

## 2.1 Qué ve un usuario recién incorporado

Un usuario que acaba de completar `T-B-03` (`/incorporacion` → CTA «Entrar a Chactivo») llega a `/ahora` y debe encontrar:

1. **Su nombre.** «Hola, Marta», no «Hola».
2. **Un recuento honesto.** «No tienes conversaciones esperándote» o «Tienes 2 conversaciones esperándote». Nunca un número inventado.
3. **Dos rutas reales**: hacia Chat y hacia Personas, ambas funcionando.
4. **Al menos un panel con datos reales**: solicitudes pendientes, conversaciones, o salas abiertas. Una de las tres.
5. **Cero anuncios de superficies ocultas.** Ni OPIN, ni Esencias, ni contadores, ni teasers, ni CTAs hacia ellas.
6. **Cero estados de indisponibilidad global.** Ningún «muy pronto», ningún vacío permanente, ningún esqueleto que no termina.

## 2.2 El mínimo útil, en una frase

> Un usuario recién incorporado debe poder llegar de `/ahora` a una superficie P0 real (Chat o Personas) **y** ver al menos un dato suyo verdadero sin haber escrito ninguna URL.

## 2.3 Lo que no se acepta como B5

| Anti-patrón | Por qué falla |
|---|---|
| Dashboard vacío con todos los paneles en «sin datos» | No hay a dónde ir; el usuario cree que la app está rota |
| Skeleton permanente | Indistinguible de una caída |
| `BACKEND_NOT_READY` como experiencia normal | Es un error presentado como producto |
| Cards o métricas de ejemplo | Viola el contrato: nada de fixtures |
| Enlaces a superficies ocultas | Reintroduce `D-LAUNCH-04` por la puerta de atrás |
| Panel de Personas que promete «ahora» sin presencia | Promesa que el sistema no puede cumplir |

## 2.4 La consecuencia de la decisión del owner

Con `POST_LOGIN_DESTINATION = /ahora` cerrado **y sin destino alternativo**, B5 deja de tener red: si `/ahora` no cumple §2.2, el switch público no ocurre. No hay «lanzamos con el panel en construcción» porque ese panel es la primera pantalla después del registro.

---

# 3 · Capacidades

Estado real, leído de `src/contracts/capabilities.json` (102 capacidades, `available: true`: **0**, `remoteCertification: false`, `catalogGate: CLOSED_AF2_OWNER_CAPTURE_2026-10-20T21:39:55.328950Z`).

| `CAPABILITY` | `REQUIRED_FOR_B5` | `CURRENT_STATUS` | `USER_VISIBLE_IMPACT_IF_MISSING` | `OWNER_AGENT` | Clasificación |
|---|---|---|---|---|---|
| `app.getRules` | **SÍ — bloqueante de ruta** | `NOT_IMPLEMENTED_YET` · `available false` · fase `R3/R5/R7` · «Publish versioned rules and evidence per operation» | La ruta entera muestra un solo estado de indisponibilidad. Ningún panel se monta. No hay página | `AGENT2_BACKEND` | `P0_REQUIRED` |
| `ahora.getSummary` | **SÍ** | `NOT_IMPLEMENTED_YET` · `available false` · fase `R7` · «Per-section Result summary absent» · sustrato: «varias tablas existentes, ninguna agregación certificada» | Desaparecen Personas, Salas y OPIN. Quedan sólo el saludo y «Continuar donde ibas» | `AGENT2_BACKEND` | `P0_REQUIRED` |
| `profile.getOwn` | **SÍ** (degradable) | `AVAILABLE_AFTER_BOUNDED_FIX` · `available false` · «Safe projection, column allowlist, profile_visible, blocks, photo and eligibility» | El saludo queda en «Hola» sin nombre. El código ya degrada; `ACC-14` espera el nombre | `AGENT2_BACKEND` | `P0_REQUIRED` |
| `requests.list` | **SÍ** | `AVAILABLE_AFTER_BOUNDED_FIX` · `available false` · «Reject CHECK mismatch, 300/500 limits, transitions, prefs, pair races, direct DML and cancel/list contract» | Sin solicitudes pendientes: se pierde el primer motivo real para volver. El recuento del saludo tampoco puede ser honesto | `AGENT2_BACKEND` | `P0_REQUIRED` |
| `privateChat.list` | **SÍ** | `AVAILABLE_AFTER_BOUNDED_FIX` · `available false` · «B01 plus consent bypass/left_at, author_id, ON CONFLICT predicate, payload idempotency/reply/media/receipts» | Sin conversaciones ni no leídos. «Ver chat» lleva a una superficie sin datos | `AGENT2_BACKEND` | `P0_REQUIRED` |
| `presence.join` · `presence.heartbeat` · `presence.leave` | **Condicional al panel 4** | `NOT_IMPLEMENTED_YET` · las tres · `available false` | `PersonVM.presence` nunca será `online` ⇒ «Disponibles ahora» vacío **para siempre**, y el punto verde nunca aparece. El código no infiere presencia: el filtro es estricto | `AGENT2_BACKEND` + decisión `CROSS_AGENT` | `P0_REQUIRED` **o** se cambia el panel (ver §3.2) |
| `rooms.list` | **SÍ** (destino de las entradas) | `AVAILABLE_AFTER_BOUNDED_FIX` · `available false` · pertenece a B6 | Los enlaces de Salas y «Ver salas» llevan a una superficie no certificada: enlace muerto | `AGENT2_BACKEND` | `P0_REQUIRED` |
| `summary.opin` (OPIN) | **NO** | `opinLive.*` sin certificar | Debe retirarse: anuncia una superficie oculta | — | `MUST_HIDE_IF_UNCERTIFIED` |
| `essencesPorts.listEssences` (Esencias) | **NO** | **No existe en el catálogo.** Es un puerto de `src/proposals/` con adaptador de producción que falla cerrado | Debe retirarse: es una franja publicitaria hacia una superficie que no existe | — | `MUST_HIDE_IF_UNCERTIFIED` |

## 3.1 Lo que no se usa

`app.getAvailability` **no** lo consume `/ahora`. No entra en B5. `photo.*`, `safety.*`, `onboarding.*` y `notifications.*` tampoco aparecen en la ruta.

## 3.2 La decisión de presencia, planteada en una línea

`presence.*` son tres operaciones `NOT_IMPLEMENTED_YET`. Sin ellas, «Disponibles ahora» no puede poblarse nunca — no por un fallo, sino porque el código **se niega a inferir presencia**.

Sólo hay dos salidas:

- **A** · certificar `presence.*` antes del switch → el panel queda como está;
- **B** · no certificarlas → el panel **no puede llamarse «Disponibles ahora»**. Se retira, o pasa a ser una entrada a Personas sin afirmar nada sobre tiempo real.

Lo que no se puede hacer es dejar la A sin certificar y la B sin ejecutar: eso es un panel permanentemente vacío con un título que promete lo contrario.

---

# 4 · OPIN y Esencias: todo lo que depende de ellas

Inventario completo dentro de `/ahora`.

| Elemento | Líneas | Qué es | Acción |
|---|---|---|---|
| `EssencesStrip` | `164-204` | Sección entera de Esencias | **Eliminar del render** |
| Card «Tu esencia» | `175-182` | CTA de creación hacia `/esencias` | Eliminar con la sección |
| «Ver Esencias» | `172` | Enlace a superficie oculta | Eliminar |
| `essencesPorts.listEssences` | `166` | Lectura de una propuesta inexistente en el contrato | Eliminar la llamada: hoy hace una petición que siempre falla |
| Cards de esencia | `186-197` | Enlaces a `/esencias/$essenceId` | Eliminar |
| Sección «OPIN para ti» | `300-308` | Sección entera | **Eliminar del render** |
| «Ver todos» → `/opin` | `303` | Enlace a superficie oculta | Eliminar |
| `OpinSocialCard` | `206-233` | Card con likes, comentarios y «Escribir en privado» | Eliminar si sólo la usa esta sección (lo es) |
| «Escribir en privado» desde OPIN | `225-229` | CTA de contacto | Se pierde; la ruta real es `/u/$id` desde Personas |
| `summary.opin` | `305` | Payload de OPIN pedido en el summary | Debe dejar de pedirse o de renderizarse |

**Lo que sobrevive intacto:** «Continuar donde ibas», «Disponibles ahora» y «Salas con conversación». Las tres son P0.

**Fallo si se ignora:** un usuario que llega por primera vez ve seis tarjetas de Esencias y un feed de OPIN, pulsa, y aterriza en una pantalla que dice que la función no está lista. Eso es peor que no anunciarla.

---

# 5 · Estados

Los que el código ya distingue, y los que necesita.

## 5.1 Existentes y correctos

| Estado | Dónde | Texto actual |
|---|---|---|
| Carga de página | `WithRules` → `ResourceView` | genérico del `ResourceView` |
| Carga de panel | `SummarySection` + `SECTION_LOADING` | `ResourceView compact` |
| Error de panel | `SummarySection` → `ResourceView` con `retry` | `failureView` + «Reintentar» si `retryable` |
| Summary no disponible | `SummarySection:74-82` | «Aún no disponible · Esta sección depende de Ahora. Cuando responda, aparecerá aquí.» |
| Vacío de Personas | `136` | «Nadie disponible ahora» |
| Vacío de Salas | `243` | «No hay salas abiertas» |
| Vacío de OPIN | `305` | «Aún no hay OPIN» (desaparece con la sección) |
| Vacío de Continuar | `100` | «No tienes conversaciones ni solicitudes pendientes.» |
| Saludo sin recuento | `289` | «Lo que está pasando en Chactivo en este momento.» |
| Vacío vs error | `SummarySection` y `useProposalResource` | **distintos por diseño**: un payload vacío es `empty`, nunca `populated` con lista vacía |

## 5.2 Tres defectos de estado que B5 arrastra

1. **El reintento de los paneles casi nunca aparece.** `sectionCanRetry = summary.error?.retryable ?? false` (`ahora.tsx:282`). Con el gate actual `retryable` es `false` en todas las operaciones, así que el botón existe pero no se dibuja. Es el mismo `F-13` medido en el contrato UX, aquí en su forma silenciosa.
2. **El texto del panel caído habla de la arquitectura:** «Esta sección depende de Ahora. Cuando responda, aparecerá aquí.» El usuario no sabe qué es «Ahora» como dependencia, y no se le ofrece salida. Necesita literal nuevo — **el paquete de copy P0 no lo cubre**.
3. **No hay estado de «reglas ausentes» legible.** `withRules` pasa por `ResourceView` con `empty: 'Sin reglas publicadas'`, y el fallo cae en el texto técnico de `F-06`. Como hoy las reglas *sí* faltan, este es el único estado de `/ahora` que se puede ver y medir en producción hoy.

## 5.3 Lo que debe ocurrir al recargar

`EligibilityGate` monta a los hijos con `key={scopeRevision}` y `sessionDestination('eligible')` es `/ahora`. Al recargar con sesión activa:

- no se debe pasar por `/entrar` ni un instante visible;
- no se debe ver «Sesión no disponible» mientras se resuelve la sesión;
- el estado de cada panel se reconstruye desde cero: no se conserva nada del render anterior;
- un cambio de `scopeRevision` debe descartar los datos del actor anterior (registro de recursos con ref-count).

---

# 6 · Aceptación

## `B5-ACC-01` · Llegada tras completar la incorporación

| | |
|---|---|
| `PRECONDITION` | Usuario con incorporación completa; acaba de pulsar «Entrar a Chactivo» |
| `EXPECTED_UI` | `/ahora` con saludo, paneles P0 y **ninguna** mención de OPIN ni Esencias |
| `EXPECTED_DATA` | Al menos un dato propio real (solicitud, conversación o sala) |
| `EXPECTED_ACTION` | Ninguna URL escrita a mano; el usuario puede ir a Chat o a Personas en un clic |
| `FAIL_IF` | Se queda en `/incorporacion` · cae en un estado de indisponibilidad global · no hay ninguna sección con datos · aparece OPIN o Esencias |
| `OWNER` | `CROSS_AGENT` |

## `B5-ACC-02` · Recarga autenticada

| | |
|---|---|
| `PRECONDITION` | Sesión activa, en `/ahora` |
| `EXPECTED_UI` | La misma pantalla tras F5 |
| `EXPECTED_DATA` | Los mismos paneles con los mismos datos |
| `EXPECTED_ACTION` | Sin redirección a `/entrar` |
| `FAIL_IF` | Parpadeo de estado deslogueado · «Sesión no disponible» · el panel se queda cargando |
| `OWNER` | `CROSS_AGENT` |

## `B5-ACC-03` · Continuidad de sesión

| | |
|---|---|
| `PRECONDITION` | Sesión que pasa de `bootstrap` a `eligible` (p. ej. al terminar la foto en otra pestaña) |
| `EXPECTED_UI` | `/ahora` se puebla sin recargar |
| `EXPECTED_DATA` | Datos del actor actual, no del anterior |
| `EXPECTED_ACTION` | `scopeRevision` cambia y los paneles se reconstruyen |
| `FAIL_IF` | Se mezclan datos de dos actores · hay que recargar a mano para ver los datos |
| `OWNER` | `CROSS_AGENT` |

## `B5-ACC-04` · Carga

| | |
|---|---|
| `PRECONDITION` | Entrada a `/ahora` con latencia normal |
| `EXPECTED_UI` | Cada panel muestra su propio estado de carga; la cabecera se dibuja de inmediato |
| `EXPECTED_DATA` | Ninguno todavía; ningún dato inventado |
| `EXPECTED_ACTION` | Todas las cargas terminan en menos de 10 s |
| `FAIL_IF` | Esqueleto permanente · un panel cargando bloquea a los demás · aparece un número antes de tener datos |
| `OWNER` | `AGENT1_FRONTEND` |

## `B5-ACC-05` · Vacío honesto

| | |
|---|---|
| `PRECONDITION` | Usuario elegible sin solicitudes, sin conversaciones y sin salas abiertas |
| `EXPECTED_UI` | «No tienes conversaciones ni solicitudes pendientes» + «No hay salas abiertas» + saludo con recuento «No tienes conversaciones esperándote» |
| `EXPECTED_DATA` | Ceros reales, no placeholders |
| `EXPECTED_ACTION` | Sigue habiendo camino a Chat y a Personas |
| `FAIL_IF` | El vacío se muestra como error · no hay ninguna salida · un panel queda cargando indefinidamente |
| `OWNER` | `AGENT1_FRONTEND` |

## `B5-ACC-06` · Error de sección con reintento real

| | |
|---|---|
| `PRECONDITION` | Una sección falla (p. ej. `ahora.getSummary` devuelve error) |
| `EXPECTED_UI` | El panel dice qué pasó y ofrece «Reintentar» |
| `EXPECTED_DATA` | Los otros paneles conservan sus datos |
| `EXPECTED_ACTION` | «Reintentar» vuelve a pedir y el estado cambia |
| `FAIL_IF` | El panel muestra «Aún no disponible» sin botón · el reintento no hace nada · el error dice «servicio» o «datos de ejemplo» |
| `OWNER` | `CROSS_AGENT` |

## `B5-ACC-07` · Una sección caída no tumba las demás

| | |
|---|---|
| `PRECONDITION` | `ahora.getSummary` falla; `requests.list` y `privateChat.list` responden |
| `EXPECTED_UI` | Personas, Salas y OPIN muestran su error; «Continuar donde ibas» sigue poblado |
| `EXPECTED_DATA` | Datos de las fuentes sanas |
| `EXPECTED_ACTION` | La página sigue siendo usable |
| `FAIL_IF` | Un fallo deja toda la página en blanco · un panel hereda el vacío de otro |
| `OWNER` | `AGENT1_FRONTEND` (ya implementado: `SummarySection`; se verifica como regresión) |

## `B5-ACC-08` · Saludo con nombre

| | |
|---|---|
| `PRECONDITION` | `profile.getOwn` poblado |
| `EXPECTED_UI` | «Hola, {nombre}» |
| `EXPECTED_DATA` | El nombre visible real, no el correo ni el identificador |
| `EXPECTED_ACTION` | — |
| `FAIL_IF` | Saludo genérico con perfil disponible · el nombre se queda cargando sin fin |
| `OWNER` | `AGENT2_BACKEND` |

## `B5-ACC-09` · «Continuar donde ibas» con una solicitud pendiente

| | |
|---|---|
| `PRECONDITION` | Una solicitud privada entrante en estado `pending` |
| `EXPECTED_UI` | Tile con la foto desenfocada, el nombre, «quiere conversar», el tiempo relativo y la etiqueta «Solicitud» |
| `EXPECTED_DATA` | La solicitud real, con su `createdAt` real |
| `EXPECTED_ACTION` | El tile lleva a `/chat/solicitudes` |
| `FAIL_IF` | No aparece · el enlace no lleva a ninguna parte · se muestra la solicitud como conversación |
| `OWNER` | `AGENT2_BACKEND` |

## `B5-ACC-10` · Entrada a Chat

| | |
|---|---|
| `PRECONDITION` | Sesión elegible |
| `EXPECTED_UI` | «Ver chat» en el panel de continuar y al menos una sala en «Salas con conversación» |
| `EXPECTED_DATA` | Conversaciones y salas reales |
| `EXPECTED_ACTION` | «Ver chat» → `/chat/privados`; una sala → `/chat/salas/$id`; ambas responden |
| `FAIL_IF` | El enlace lleva a una superficie no certificada · la sala mostrada no existe al abrirla |
| `OWNER` | `CROSS_AGENT` |

## `B5-ACC-11` · Entrada a Personas

| | |
|---|---|
| `PRECONDITION` | Sesión elegible |
| `EXPECTED_UI` | «Personas» en el encabezado del panel |
| `EXPECTED_DATA` | — |
| `EXPECTED_ACTION` | Lleva a `/personas`, que responde con datos reales |
| `FAIL_IF` | `/personas` cae en un estado de indisponibilidad · el enlace no navega |
| `OWNER` | `CROSS_AGENT` |

## `B5-ACC-12` · Presencia honesta

| | |
|---|---|
| `PRECONDITION` | `presence.*` sin certificar |
| `EXPECTED_UI` | Ningún título que afirme tiempo real. O el panel no existe, o no dice «ahora» |
| `EXPECTED_DATA` | Ninguna persona marcada como en línea sin evidencia real |
| `EXPECTED_ACTION` | Si el panel existe sin presencia, sigue habiendo entrada a Personas |
| `FAIL_IF` | «Disponibles ahora» permanentemente vacío · un punto verde sobre presencia inferida |
| `OWNER` | `CROSS_AGENT` |

## `B5-ACC-13` · Salas con conversación

| | |
|---|---|
| `PRECONDITION` | Salas abiertas reales |
| `EXPECTED_UI` | Título, descripción y entrada por sala |
| `EXPECTED_DATA` | Salas reales del summary |
| `EXPECTED_ACTION` | Abrir una sala lleva a la sala real |
| `FAIL_IF` | La lista es de ejemplo · la sala no abre |
| `OWNER` | `AGENT2_BACKEND` |

## `B5-ACC-14` · OPIN oculta

| | |
|---|---|
| `PRECONDITION` | OPIN sin certificar |
| `EXPECTED_UI` | No existe el título «OPIN para ti», ni «Ver todos», ni cards de OPIN, ni contador de likes |
| `EXPECTED_DATA` | `summary.opin` no se renderiza |
| `EXPECTED_ACTION` | — |
| `FAIL_IF` | Aparece cualquier elemento de OPIN · el DOM contiene `/opin` |
| `OWNER` | `AGENT1_FRONTEND` |

## `B5-ACC-15` · Esencias ocultas

| | |
|---|---|
| `PRECONDITION` | Esencias `HIDE_UNTIL_READY` |
| `EXPECTED_UI` | No existe la franja, ni «Tu esencia», ni «Ver Esencias» |
| `EXPECTED_DATA` | No se llama a `essencesPorts.listEssences` |
| `EXPECTED_ACTION` | — |
| `FAIL_IF` | El DOM contiene `/esencias` · se sigue pidiendo la lista de esencias |
| `OWNER` | `AGENT1_FRONTEND` |

## `B5-ACC-16` · Reglas ausentes sin jerga

| | |
|---|---|
| `PRECONDITION` | `app.getRules` no disponible (estado actual real) |
| `EXPECTED_UI` | Un estado que explica qué pasa, por qué y qué puede hacer el usuario |
| `EXPECTED_DATA` | — |
| `EXPECTED_ACTION` | Al menos una salida accionable (volver al inicio, reintentar) |
| `FAIL_IF` | «Servicio», «datos de ejemplo», «no certificado» · estado sin acción · página en blanco |
| `OWNER` | `AGENT1_FRONTEND` |

> `B5-ACC-16` es el **único** ítem de este contrato que se puede ejecutar hoy: las reglas ya faltan. Los demás requieren backend certificado o identidad real.

---

# 7 · Dependencias

## 7.1 Agent 1 · puede empezar ya

| Trabajo | Ítems |
|---|---|
| Retirar la franja de Esencias y su llamada al puerto de propuesta | `B5-ACC-15` |
| Retirar la sección de OPIN y dejar de renderizar `summary.opin` | `B5-ACC-14` |
| Estado honesto cuando faltan las reglas (literal nuevo) | `B5-ACC-16` |
| Verificar que los estados de carga y vacío no se degradan al retirar secciones | `B5-ACC-04`, `B5-ACC-05` |
| Confirmar `SummarySection` como regresión | `B5-ACC-07` |

Nada de esto necesita una capacidad nueva. Retirar secciones **reduce** dependencias: después de `B5-ACC-14` y `B5-ACC-15`, `/ahora` deja de usar un puerto de propuesta que en producción siempre falla.

## 7.2 Agent 2 · todo el resto del peso

`app.getRules` · `ahora.getSummary` · `profile.getOwn` · `requests.list` · `privateChat.list` · `presence.*` · `rooms.list`. **Siete filas, nueve operaciones.** Dos de ellas (`getRules`, `getSummary`) no son arreglos acotados: están sin implementar, con sustrato declarado y fase asignada.

## 7.3 Cross-agent

- **Presencia**: certificar o cambiar el panel (§3.2). Ninguna de las dos la puede decidir un solo agente.
- **Entradas a Chat y Personas**: los enlaces existen; los destinos no están certificados.
- **Llegada y recarga**: dependen de `EligibilityGate` (frontend) y del bootstrap de sesión (backend).

## 7.4 Orden recomendado

1. `B5-ACC-14` y `B5-ACC-15` — retirar. No dependen de nadie y reducen superficie.
2. `B5-ACC-16` — el único estado medible hoy.
3. Decisión de presencia (§3.2) — bloquea el diseño del panel 4.
4. Agent 2: `app.getRules` → `ahora.getSummary` → `profile.getOwn` → `requests.list` → `privateChat.list`.
5. `B5-ACC-01` … `B5-ACC-13` con identidad real.

**No invertir 1 y 4.** Implementar el summary con la franja de Esencias dentro obliga a rehacer el layout después.

---

# 8 · Certificación B5

Tres compuertas. Ninguna implica a la siguiente.

## 8.1 `B5_AHORA_FRONTEND_READY`

- [ ] `B5-ACC-14`: no queda ningún elemento ni enlace de OPIN.
- [ ] `B5-ACC-15`: no queda la franja de Esencias ni la llamada a `essencesPorts`.
- [ ] `B5-ACC-16`: las reglas ausentes producen un estado con las tres respuestas y una salida.
- [ ] `B5-ACC-04` y `B5-ACC-05`: carga y vacío siguen siendo distinguibles y terminan.
- [ ] `B5-ACC-07`: se conserva `SummarySection` sin regresión.
- [ ] El copy del panel caído («depende de Ahora») está sustituido o declarado pendiente con `COPY_ID` nuevo.
- [ ] Decisión de presencia tomada y aplicada al título del panel 4.

## 8.2 `B5_AHORA_BACKEND_READY`

- [ ] `app.getRules` `CERTIFIED_AVAILABLE` con evidencia.
- [ ] `ahora.getSummary` `CERTIFIED_AVAILABLE` con `Result` independiente por sección.
- [ ] `profile.getOwn` `CERTIFIED_AVAILABLE` dentro del gate actual de elegibilidad.
- [ ] `requests.list` `CERTIFIED_AVAILABLE`.
- [ ] `privateChat.list` `CERTIFIED_AVAILABLE`.
- [ ] `rooms.list` `CERTIFIED_AVAILABLE` (B6), o los enlaces a Salas retirados.
- [ ] `presence.*` `CERTIFIED_AVAILABLE`, **o** panel 4 sin afirmación de tiempo real.
- [ ] `retryable` refleja la realidad de cada operación, para que «Reintentar» exista cuando sirve.

## 8.3 `B5_AHORA_E2E_PASS`

- [ ] Los 16 ítems `B5-ACC-*` ejecutados con identidad real, nunca con `VITE_LOCAL_VISUAL_QA`.
- [ ] Cero `FAIL_IF` observados.
- [ ] Evidencia: `results.json` + capturas por ítem.
- [ ] Combinaciones de estado verificadas: todo poblado · uno caído · todo vacío · reglas ausentes.

## 8.4 La certificación

`B5_AHORA_CERTIFIED_FOR_PUBLIC_SWITCH` **sólo** cuando las tres compuertas estén completas y firmadas. Dos de tres no es «casi»: con `POST_LOGIN_DESTINATION = /ahora` cerrado, dos de tres significa que el switch no ocurre.

---

# 9 · Recuento y veredicto

```
TOTAL_B5_ACCEPTANCE_ITEMS  = 16
P0_REQUIRED_CAPABILITIES   = 7 filas / 9 operaciones
POST_LAUNCH_CAPABILITIES   = 0
AGENT1_ITEMS               = 6
AGENT2_ITEMS               = 10
CROSS_AGENT_ITEMS          = 8
UNOWNED_ITEMS              = 0
```

**Desglose de los 24 ítems con dueño:** 16 de aceptación (6 Agent 1 · 3 Agent 2 · 7 cross) y 7 filas de capacidad (todas de Agent 2, una con decisión cross) más 1 decisión cross de presencia. `6 + 10 + 8 = 24`.

**`POST_LAUNCH_CAPABILITIES = 0` no es un error de medición.** `/ahora` no tiene una sola capacidad que pueda esperar: todo lo que usa es o bloqueante o debe retirarse. Es una superficie de composición, y por eso es la más frágil del lanzamiento.

**Tres cosas que este contrato mide y que no estaban dichas:**

1. **B5 no es una operación, son cinco más presencia más un puerto de propuesta.** El roadmap la dimensiona como `ahora.getSummary` y eso subestima el trabajo de Agent 2.
2. **`app.getRules` es condición de existencia**, no de calidad: sin ella no se monta ningún panel de `/ahora`. Es la única capacidad cuya ausencia hace que la página no exista.
3. **«Disponibles ahora» no puede poblarse nunca sin `presence.*`**, y el código se niega —correctamente— a inferir presencia. El panel promete algo que sólo es cierto si esas tres operaciones se implementan.

`V2_PUBLIC_LAUNCH_B5_AHORA_ACCEPTANCE_CONTRACT_READY`

**Límites:** no se modificó código, ni frontend, ni backend, ni SQL, ni Supabase, ni Vercel, ni Production. No hay commit, push ni deploy. Los estados de capacidad provienen de `src/contracts/capabilities.json` leído el 2026-10-28; 0 de 102 capacidades están `available: true`. Los textos citados son los del código actual, no propuestas: las propuestas de copy viven en `V2_PUBLIC_LAUNCH_P0_COPY_PACK_R1.md`, y dos de los estados de `/ahora` no están cubiertos allí.
