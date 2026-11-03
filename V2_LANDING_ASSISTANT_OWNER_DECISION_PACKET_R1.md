# V2 · Paquete de decisiones del owner — asistente del landing (R1)

**Archivo:** `V2_LANDING_ASSISTANT_OWNER_DECISION_PACKET_R1.md`
**Gate:** `V2_LANDING_ASSISTANT_OWNER_DECISION_PACKET_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / OWNER DECISION PACKET
**Clase:** `DOCUMENTATION_ONLY` · **Fecha:** 2026-10-29

```
NO SQL. NO backend. NO Production. NO deploy.
3 decisiones · 25 textos · 0 decisiones tomadas por el agente.

ESTADO: COPY FINALIZADO (2026-10-29, `V2_LANDING_ASSISTANT_COPY_FINALIZATION_R1`)
D_PC_01 = OWNER_APPROVED_C
D_PC_02 = OWNER_APPROVED_A
D_PC_03 = OWNER_APPROVED_A
SAFE_TEXTS_APPROVED       = 12
NEEDS_EDIT_REGISTERED     = 6   (3 por D-PC-03 + B07 + B15 + B19)
NEEDS_EDIT_PENDING        = 0
OWNER_APPROVED_B_TOTAL    = 18 iniciales + 15 previas + B07 + B15 = 35
ROUTE_TO_EXISTING_ANSWER  = 1   (B19 → identidad / A15)
BLOCKED_TEXTS_HELD        = 7
```

Fuente: `V2_LANDING_CONVERSATIONAL_ASSISTANT_{PRODUCT_CONTRACT,CANONICAL_ANSWERS,FEATURE_TRUTH_TABLE,FRONTEND_HANDOFF,BACKEND_HANDOFF}_R1.md`.
No se crea ninguna decisión nueva ni se reabre ninguna cerrada.

---

## §1 · `D-PC-01` — OPIN se describe en presente, pero no se presenta

```
DECISION      C — OWNER_APPROVED (2026-10-29): editar «D-07».
```

```
QUESTION      ¿Qué se sirve cuando alguien pregunta por OPIN, que se describe en presente y no se presenta?
OPTION A      Mantener el texto y añadir una línea de estado compuesta por la UI.
OPTION B      No responder OPIN mientras esté oculto: la pregunta cae en fuera_de_tema (D-13).
OPTION C      Editar «D-07»: retirar la capacidad no implementada. *(Aplicada así; el «no se presenta» lo compone la UI con el sufijo `HIDDEN`.)*
RECOMMENDATION  A — describe y sitúa sin reescribir un texto aprobado; B oculta algo que existe; C toca el corpus.
WHY           El estado es dato del producto, no texto de la KB: se compone fuera del anclaje y caduca solo.
WHAT IT BLOCKS  P17 (contrato de producto §5) y el chip de OPIN en el handoff de frontend.
DEFAULT IF NOT DECIDED  Se sirve el sufijo A de facto; si no se implementa, OPIN no se sirve.
```

**Aplicado — texto nuevo de `D-07` (retira la única capacidad no implementada):**

```
ANTES    OPIN es donde publicas cosas breves: un plan, una idea, una opinión. La gente
         puede comentar, responder, reaccionar o guardar lo que publicas, y tú puedes
         editar o retirar lo tuyo cuando quieras.
DESPUÉS  OPIN es donde publicas cosas breves: un plan, una idea, una opinión. La gente
         puede comentar, reaccionar o guardar lo que publicas, y tú puedes editar o
         retirar lo tuyo cuando quieras.
MOTIVO   «responder» corresponde a `opin.reply`, NOT_IMPLEMENTED_YET. «comentar»,
         «reaccionar» y «guardar» se conservan porque `addComment`, `setReaction` y
         `setFavorite` están implementadas en el producto
         (AVAILABLE_AFTER_BOUNDED_FIX); OPIN en sí sigue HIDDEN y no presentada.
         El «no presentada» no se escribe dentro de la respuesta: lo compone la UI
         con el sufijo `STATUS_SUFFIX(HIDDEN)` (frontend handoff §4).
```

Hallazgo adicional, fuera de las ocho líneas: la palabra «responder» de `D-07`
corresponde a `opin.reply`, que es `NOT_IMPLEMENTED_YET`. La decisión C lo retira de
la respuesta; el resto del texto se queda.

---

## §2 · `D-PC-02` — la respuesta aprobada que hoy no puede cumplirse

**El texto vigente, literal (`src/proposals/assistantKb.ts:168-176`, `D-09`, `OWNER_APPROVED`):**

> «En Personas ves a otra gente de Chactivo: su nombre, su ciudad si la comparten y
> su foto desenfocada. **Puedes buscar, filtrar por quienes están en línea** y, si
> alguien te interesa, mandarle una solicitud de chat desde su perfil.»

**El contraste, medido:**

| Afirmación del texto | Estado real | Evidencia |
|---|---|---|
| «filtrar por quienes están en línea» | **no existe** | `presence.join` · `presence.heartbeat` · `presence.leave` = `NOT_IMPLEMENTED_YET` |
| el panel de Presence | **apagado**, con 3 decisiones abiertas | `P-01`, `P-02`, `P-03` |
| «su ciudad si la comparten» | ✔ correcto | `D-09` |
| «mandarle una solicitud desde su perfil» | ✔ correcto | `D-10` |

```
DECISION      A — OWNER_APPROVED (2026-10-29): retirar la frase hasta que Presence exista certificada.
```

```
QUESTION      ¿Qué hacemos con esa frase, que está en un texto OWNER_APPROVED y describe lo que el producto no tiene?
OPTION A      Retirar la frase de «D-09» hasta que Presence exista.
OPTION B      Mantenerla y no encender el asistente hasta que Presence esté implementado.
OPTION C      (sólo si ya existe en el contrato) No hay tercera: Presence no tiene estado «próximamente» ni fecha.
RECOMMENDATION  A — un texto aprobado lo es para un estado del producto; cuando el estado cambia, caduca.
WHY           Con B se bloquea el asistente entero por una frase de una función que además tiene 3 decisiones abiertas.
WHAT IT BLOCKS  La intención P09 y la respuesta `personas` (única entrada de la KB que promete algo inexistente).
DEFAULT IF NOT DECIDED  Se sirve tal cual y promete un filtro que no existe: el peor de los tres estados posibles.
```

**Aplicado — texto nuevo de `D-09` y condición de reversión:**

```
ANTES    En Personas ves a otra gente de Chactivo: su nombre, su ciudad si la comparten
         y su foto desenfocada. Puedes buscar, filtrar por quienes están en línea y, si
         alguien te interesa, mandarle una solicitud de chat desde su perfil.
DESPUÉS  En Personas ves a otra gente de Chactivo: su nombre, su ciudad si la comparten
         y su foto desenfocada. Puedes buscar y, si alguien te interesa, mandarle una
         solicitud de chat desde su perfil.
MOTIVO   `presence.join` · `presence.heartbeat` · `presence.leave` = NOT_IMPLEMENTED_YET.
         La reversión no es automática: la frase vuelve sólo con Presence implementado
         y certificado, y con una decisión explícita de producto, no al cerrar P-01..P-03.
```

**Lo que NO se retira:** «Puedes buscar» y la solicitud desde el perfil siguen; cambia
**una** cláusula y el `source` sigue siendo `D-09`. Con esta decisión **Presence deja de
bloquear el lanzamiento del asistente**.

---

## §3 · `D-PC-03` — no hay copy de diferenciación aprobado

```
DECISION      A — OWNER_APPROVED (2026-10-29): B12, B13 y B14 aprobados tal como están.
```

```
QUESTION      ¿Se aprueba copy de comparación? El endpoint exige igualdad literal con la KB: sin entrada, no hay respuesta.
OPTION A      Aprobar B12, B13 y B14 tal como están redactados en §4.
OPTION B      Aprobar con el tono cambiado por el owner (misma estructura, otras palabras).
OPTION C      Declarar la comparación fuera de alcance: cae en fuera_de_tema (D-13) y no se opina de otras apps.
RECOMMENDATION  A — describen qué hace la otra app, nunca cómo es su gente, y no afirman superioridad.
WHY           C es barata pero deja al visitante comparando solo, que es el momento en que se va.
WHAT IT BLOCKS  P19 y las dos intenciones que el backend declara parciales (IS_IT_LIKE_GRINDR, IS_IT_DATING).
DEFAULT IF NOT DECIDED  P19 queda UNANSWERABLE: el asistente responde D-13 y no hay comparación.
```

**Verificación contra las cuatro reglas de la decisión** (se aplican como condición de
servicio, no como reescritura):

| Regla | B12 | B13 | B14 |
|---|---|---|---|
| No afirmar superioridad | «No vamos a decirte que somos mejores» | describe y declara el límite | describe y declara el límite |
| No atacar Grindr/Tinder | — no las menciona | «está pensado para encontrar a alguien cerca ahora mismo» | «funciona con perfiles y decisiones rápidas» |
| No caracterizar a sus usuarios | — | ninguna referencia a personas | ninguna referencia a personas |
| Sólo diferencias de experiencia/producto | salas por tema, foto autorizada | salas por tema, aceptación | sin swipe de personas |

**Ningún texto necesita cambio para cumplir las reglas.** Con `D-PC-03 = A`, los tres
salen de `NEEDS_EDIT` a `OWNER_APPROVED`.

---

## §4 · Los 25 textos y su estado

`STATUS` = estado **vigente después de las decisiones del 2026-10-29**. `RISK` mide
el daño si se aprueba y el producto cambia después. `REC` es la recomendación
original del packet, se conserva para que la diferencia con lo decidido sea auditable.

| ID | INTENT | PROPOSED_TEXT | STATUS | RISK | REC |
|---|---|---|---|---|---|
| B01 | `salas` | Hay salas públicas por tema, y entras a la que te interese. Lo que no puedo decirte es cuánta gente hay en cada una ni prometerte que estén llenas: eso cambia a cada rato. | `OWNER_APPROVED` | LOW | `APPROVE_AS_IS` |
| B02 | `disponibles` | Hoy Chactivo no te muestra un listado de quién está conectado, y no te voy a prometer algo que no vas a encontrar. | `OWNER_APPROVED` | MEDIUM (caduca si Presence llega) | `APPROVE_AS_IS` |
| B03 | `soporte` | No puedo darte un canal de soporte, porque hoy no hay uno publicado. Y no te voy a inventar un correo ni un formulario. | `HELD` | HIGH (caduca con `S-01`) | `APPROVE_AS_IS` |
| B04 | `normas` | Las normas están en preparación, así que no te las voy a resumir por mi cuenta. Lo que sí puedo decirte es que Chactivo es sólo para mayores de 18. | `HELD` | MEDIUM (caduca al publicar) | `APPROVE_AS_IS` |
| B05 | `premium` | No tengo nada que contarte sobre cobros. Lo único confirmado es que crear tu cuenta es gratis. | `OWNER_APPROVED` | LOW | `APPROVE_AS_IS` |
| B06 | `chat_privado` | Desde el perfil de esa persona le mandas una solicitud. Si la acepta, se abre la conversación; si no, no hay chat. | `OWNER_APPROVED` | LOW | `APPROVE_AS_IS` |
| B07 | `solicitudes` | Sí, si te arrepientes antes de que la acepten puedes cancelarla. | `OWNER_APPROVED_EDIT` | MEDIUM *(corregida)* | `APPROVE_WITH_EDIT` |
| B08 | `perfil` | Tu nombre visible, tu ciudad si decides compartirla y tu foto desenfocada. La original sólo la ven quienes tú autorices. | `OWNER_APPROVED` | LOW | `APPROVE_AS_IS` |
| B09 | `seguridad` | Lo concreto es esto: sólo mayores de 18, tu foto original sólo se abre si tú la autorizas, y el chat privado necesita que la otra persona acepte. No puedo prometerte un equipo de moderación: hoy no hay uno que pueda describirte. | `HELD` | HIGH (admite ausencia de moderación) | `APPROVE_WITH_EDIT` |
| B10 | `bloqueo` | No tengo esa información confirmada, así que no te digo ni que sí ni que no. | `HELD` | HIGH (mecánica existe, superficie no) | `APPROVE_AS_IS` |
| B11 | `reportar` | No puedo darte un canal de reporte dentro de la app. Prefiero decírtelo así antes que mandarte a un sitio que no existe. | `HELD` | HIGH (admite ausencia de canal) | `APPROVE_AS_IS` |
| B12 | `diferencia` | No vamos a decirte que somos mejores. Lo que sí es distinto: aquí la conversación pasa primero en salas públicas por tema, no en una pila de fotos; y la foto original la autoriza cada persona, no se muestra sola. | `OWNER_APPROVED_A` | MEDIUM (es `D-PC-03`) | `APPROVE_AS_IS` |
| B13 | `comparacion_grindr` | Grindr está pensado para encontrar a alguien cerca ahora mismo. Chactivo no: aquí entras a conversar en salas por tema y el chat privado pide que la otra persona acepte. Si buscas lo primero, Grindr hace eso y nosotros no. | `OWNER_APPROVED_A` | MEDIUM (nombra otra app) | `APPROVE_AS_IS` |
| B14 | `comparacion_tinder` | Tinder funciona con perfiles y decisiones rápidas. Chactivo no tiene esa mecánica: la conversación va primero y no hay swipe de personas. | `OWNER_APPROVED_A` | MEDIUM (nombra otra app) | `APPROVE_AS_IS` |
| B15 | `verificacion` | No puedo anunciarte una verificación de personas: no tengo esa información confirmada. Lo que sí puedo decirte: tu foto original sólo se abre si tú la autorizas. | `OWNER_APPROVED_EDIT` | MEDIUM *(corregida)* | `APPROVE_WITH_EDIT` |
| B16 | `ciudad` | Personas te muestra la ciudad de cada persona sólo si esa persona decide compartirla, y no hay mapa. Así que no puedo decirte cuánta gente hay cerca de ti. | `OWNER_APPROVED` | LOW | `APPROVE_AS_IS` |
| B17 | `edad_minima` | Chactivo es sólo para mayores de 18. No hay una versión para menores ni una excepción. | `OWNER_APPROVED` | LOW | `APPROVE_AS_IS` |
| B18 | `movil` | Chactivo se usa desde el navegador del teléfono. No hay una app que descargar. | `OWNER_APPROVED` | LOW | `APPROVE_AS_IS` |
| B19 | `humano` | *(sin texto propio)* → se reutiliza `A15` / `identidad` / `D-14` literal | `OWNER_APPROVED_ROUTE_TO_IDENTITY` | LOW | `ROUTE_TO_EXISTING_ANSWER` |
| B20 | `primero` | Creas tu cuenta, pones tu foto de perfil y entras a una sala a conversar. Personas y el chat privado vienen después. | `OWNER_APPROVED` | LOW | `APPROVE_AS_IS` |
| B21 | `foto_obligatoria` | No. La foto de perfil es obligatoria al crear la cuenta, y tu original queda privado. | `OWNER_APPROVED` | LOW (duplica `D-04`) | `APPROVE_WITH_EDIT` (o fusionar con `foto`) |
| B22 | `esencias_uso` | Esencias es una sección de Chactivo, dentro de la experiencia de la app. Todavía no puedo contarte cómo funciona: eso aún no está definido. | `HELD` | MEDIUM (guarda `D-BE-02`) | `APPROVE_AS_IS` |
| B23 | `ambigua` | No sé a qué te refieres. ¿Quieres que te cuente cómo funciona Chactivo, cómo es el chat o cómo funciona la privacidad de la foto? | `OWNER_APPROVED` | LOW | `APPROVE_AS_IS` |
| B24 | `cuenta_recuperar` | No puedo mirar tu cuenta ni recuperarla desde aquí. Y no hay hoy un canal de soporte que pueda darte para eso. | `HELD` | MEDIUM (caduca con `S-01`) | `APPROVE_AS_IS` |
| B25 | `privacidad_terceros` | No tengo esa información confirmada, así que no te la voy a inventar. | `OWNER_APPROVED` | LOW | `APPROVE_AS_IS` |

**B21 se aprueba tal cual, aunque la recomendación era fusionarla con `D-04`:** el
owner aprobó los 12 y esa recomendación queda como nota de mantenimiento, no como
pendiente.

**No se aprueba nada más.** Ya no queda ningún texto en `NEEDS_EDIT`: los 6 están
resueltos (§4.1) y los 7 `HELD` no entran en el corpus activo.

---

## §4.1 · Las 6 correcciones `NEEDS_EDIT` — cerradas todas

**Cuadre histórico de la cifra, porque el encargo anterior contenía dos instrucciones
que se cruzaban:** se registraron **6** y, de esos 6, **3 quedaron cerrados por
`D-PC-03 = A`** (B12, B13, B14 se aprobaron «tal como están»). Las **3 restantes
quedaron pendientes** en `R1` y el owner las resolvió en
`V2_LANDING_ASSISTANT_COPY_FINALIZATION_R1` (2026-10-29):

```
NEEDS_EDIT_REGISTERED = 6
NEEDS_EDIT_CLOSED     = 6   (3 por D-PC-03 · B07 · B15 · B19)
NEEDS_EDIT_PENDING    = 0
```

### B07 · `solicitudes` · **`OWNER_APPROVED_EDIT`**
- **ID:** `solicitudes`
- **ANTES:** «Sí, si te arrepientes antes de que la acepten puedes cancelarla. Una vez aceptada ya es una conversación.»
- **DESPUÉS:** «Sí, si te arrepientes antes de que la acepten puedes cancelarla.»
- **MOTIVO:** la segunda frase era una inferencia sobre lo que ocurre tras aceptar; `D-10` sólo regula la cancelación **previa**. Quitarla no retira información aprobada.

### B12 · `diferencia` · **`OWNER_APPROVED_A`**
- **ID:** `diferencia`
- **ANTES:** «No vamos a decirte que somos mejores. Lo que sí es distinto: aquí la conversación pasa primero en salas públicas por tema, no en una pila de fotos; y la foto original la autoriza cada persona, no se muestra sola.»
- **DESPUÉS:** idéntico — **sin cambio**.
- **MOTIVO:** cumple las cuatro reglas de `D-PC-03` sin edición (verificación en §3) y la decisión A lo aprueba tal como está.

### B13 · `comparacion_grindr` · **`OWNER_APPROVED_A`**
- **ID:** `comparacion_grindr`
- **ANTES:** «Grindr está pensado para encontrar a alguien cerca ahora mismo. Chactivo no: aquí entras a conversar en salas por tema y el chat privado pide que la otra persona acepte. Si buscas lo primero, Grindr hace eso y nosotros no.»
- **DESPUÉS:** idéntico — **sin cambio**.
- **MOTIVO:** describe qué hace la otra app, no cómo es su gente; no hay superioridad ni ataque. Aprobado por `D-PC-03 = A`.

### B14 · `comparacion_tinder` · **`OWNER_APPROVED_A`**
- **ID:** `comparacion_tinder`
- **ANTES:** «Tinder funciona con perfiles y decisiones rápidas. Chactivo no tiene esa mecánica: la conversación va primero y no hay swipe de personas.»
- **DESPUÉS:** idéntico — **sin cambio**.
- **MOTIVO:** diferencia de mecánica, sin juicio sobre la app ni sobre sus usuarios. Aprobado por `D-PC-03 = A`.

### B15 · `verificacion` · **`OWNER_APPROVED_EDIT`**
- **ID:** `verificacion`
- **ANTES:** «No tengo una verificación de personas que pueda anunciarte. Lo que sí puedo decirte: tu foto original sólo se abre si tú lo autorizas.»
- **DESPUÉS:** «No puedo anunciarte una verificación de personas: no tengo esa información confirmada. Lo que sí puedo decirte: tu foto original sólo se abre si tú la autorizas.»
- **MOTIVO:** «no **tengo** una verificación» habla del producto y puede leerse como «no existe» —una afirmación negativa no medida—; «no **puedo anunciarte**» habla del asistente y no niega ni afirma la existencia.
- **Nota de una palabra:** el owner fijó «si tú **la** autorizas» (la foto). El corpus usa «tú autorizarlo» en `A05` (referido a «el original»). No es duplicado —el normalizado difiere—, pero la divergencia de pronombre queda declarada: la redacción la decidió el owner y no se corrige por cuenta del agente.

### B19 · `humano` · **`OWNER_APPROVED_ROUTE_TO_IDENTITY`**
- **ID:** `humano` — **no se crea**
- **ANTES:** «No soy una persona: soy el asistente automatizado de Chactivo. No formo parte de moderación y no hay hoy un canal de soporte que pueda darte.»
- **DESPUÉS:** **sin texto nuevo** — «¿Puedo hablar con una persona?», «¿Eres humano?» y «¿Eres una persona?» se resuelven al tema `identidad` (`A15`, `D-14` literal).
- **MOTIVO:** copiar `D-14` produciría `DUPLICATE_ANSWER` (mismo texto normalizado) y parafrasearlo rompería `D14_ALTERED`. Una sola respuesta de identidad es la única que el validador puede garantizar; el «no hay canal de soporte» ya lo cubre el tema `soporte` —hoy `HELD`—.

---

## §5 · Agrupación (estado final del copy)

**Definición operativa de los cuatro grupos:**

| Grupo | Qué significa | Estado 2026-10-29 |
|---|---|---|
| `SAFE_TO_APPROVE` | verdadero hoy y sin depender de una decisión abierta | **aprobados** (12) |
| `NEEDS_EDIT` | el enfoque sirve, pero hay una cláusula que debe decidir el owner | 6 registrados → **0 pendientes** |
| `BLOCKED_BY_FEATURE` | el texto describe una función que el producto no presenta | **held** (2) |
| `BLOCKED_BY_POLICY` | el texto depende de una decisión de política o de canal | **held** (5) |

### `SAFE_TO_APPROVE` → `OWNER_APPROVED` (12)
`B01` salas · `B02` disponibles · `B05` premium · `B06` chat_privado ·
`B08` perfil · `B16` ciudad · `B17` edad_minima · `B18` movil · `B20` primero ·
`B21` foto_obligatoria · `B23` ambigua · `B25` privacidad_terceros

### `NEEDS_EDIT` → resueltos (6 registrados → **0 pendientes**)
- **Cerrados sin edición por `D-PC-03 = A`:** `B12` diferencia · `B13` grindr · `B14` tinder.
- **Cerrados con edición:** `B07` solicitudes y `B15` verificacion → `OWNER_APPROVED_EDIT`.
- **Cerrado por enrutado:** `B19` humano → `OWNER_APPROVED_ROUTE_TO_IDENTITY`, sin texto propio.

### Corpus aprobado: `OWNER_APPROVED_B_TOTAL = 35`
`18` iniciales de §A (2 enmendadas) + `15` previas + `B07` + `B15`. `B19` no suma
texto: reutiliza `A15`.

### `BLOCKED_BY_FEATURE` → `HELD` (2)
`B10` bloqueo — `safety.block` existe en el sustrato y está certificada en QA para
el reveal, pero **no** hay superficie presentada ni certificada.
`B22` esencias_uso — Esencias es `HIDDEN` **y** la guarda `ESENCIAS_OVERREACH`
está atada al id `esencias` (`D-BE-02`), así que bajo un id nuevo el texto no
tendría protección.

### `BLOCKED_BY_POLICY` → `HELD` (5)
`B03` soporte (`S-01`) · `B04` normas (publicación) · `B09` seguridad (¿se admite
que no hay moderación?) · `B11` reportar (idem) · `B24` cuenta_recuperar (canal).

**Lo que la agrupación revela:** de 25 textos, **18 quedan decididos** (12 + 3 + B07 +
B15 + B19 enrutado) y **7 esperan la función o el canal**, no una firma. El gate no
estaba bloqueado por falta de material, sino por falta de firma; firmado todo, queda
sólo lo que depende de funciones y canales que no existen.

---

## §6 · Contradicciones reales (sólo las medidas)

### `OWNER_APPROVED_BUT_FALSE_TODAY` — 2 · **ambas CERRADAS**

| # | Texto | Qué afirmaba | Estado |
|---|---|---|---|
| 1 | `D-09` → `personas` | «filtrar por quienes están en línea» | **CERRADA** — `D-PC-02 = A`, frase retirada |
| 2 | `D-07` → `opin` | «la gente puede comentar, **responder**, reaccionar o guardar» | **CERRADA** — `D-PC-01 = C`, «responder» retirado |

**Lo que esto significa y lo que no:** la contradicción está resuelta **en el texto
aprobado**, no en el código. `src/proposals/assistantKb.ts` sigue conteniendo las dos
frases antiguas hasta que se aplique `KB_PATCH_01` (canonical answers §F). Mientras
tanto el asistente sigue apagado y no sirve ninguna de las dos.

### `PROPOSED_BUT_FEATURE_BLOCKED` — 2 · **held**
`B10` bloqueo · `B22` esencias_uso. *(Además, `B02`, `B03`, `B04` y `B24` son
verdaderas hoy y caducan cuando llegue la función o el canal: no son
contradicciones, son textos con fecha de revisión.)*

### `CTA_WITHOUT_DESTINATION` — 3 · **sin cambios**
- `HANDOFF_SUPPORT` aparece en **3 intenciones** (P13, P14, P20) y tiene **0
  destinos**: `/soporte` vive bajo `_app`, exige sesión y no está en
  `src/v2/public-routes.json`.
- `open_section('opin')` y `open_section('esencias')`: el contrato las permite, el
  producto las prohíbe mientras sean `HIDDEN`.
- `SHOW_RULES` → `/legal/normas` existe como ruta, pero su texto es un marcador
  «en preparación»: destino real, contenido vacío.

### `MINOR_CONVERSION_RISK` — 3 · **sin cambios, ninguno cerrado por estas decisiones**
1. **`D-FE-01` (latente):** `Assistant.tsx:162` pinta «Crear cuenta» en el aviso de
   límite sin condición. Quien declare ser menor y agote 4 turnos la recibe.
   Invisible hoy porque el adapter falla cerrado y `userTurns` nunca sube de 0;
   **activo el día que el asistente se encienda**.
2. **`MINOR_CTA` no reconoce sus variantes:** probado contra la regex real,
   «crear una cuenta», «crea una cuenta», «abrir una cuenta» y «únete» **no**
   se detectan.
3. **`MINOR_CTA` sólo corre para `id === 'menor'`:** con `B17` (`edad_minima`) ya
   **aprobado**, una invitación al registro ahí no se detectaría (**`D-BE-03`**).

**Ninguna de las tres decisiones del owner toca estos tres riesgos.** Siguen abiertos
y son de ingeniería, no de producto.

---

## §7 · Salida

```
D_PC_01 = OWNER_APPROVED_C
D_PC_02 = OWNER_APPROVED_A
D_PC_03 = OWNER_APPROVED_A

SAFE_TEXTS_APPROVED       = 12
NEEDS_EDIT_REGISTERED     = 6      (3 por D-PC-03 = A · B07 · B15 · B19)
NEEDS_EDIT_PENDING        = 0
OWNER_APPROVED_B_TOTAL    = 35     (18 iniciales + 15 previas + B07 + B15)
ROUTE_TO_EXISTING_ANSWER  = 1      (B19 → identidad / A15)
BLOCKED_TEXTS_HELD        = 7      (2 BLOCKED_BY_FEATURE + 5 BLOCKED_BY_POLICY)

OWNER_ACTION_REQUIRED = NO         (copy finalizado)
KB_PATCH_01_HANDOFF   = READY      (canonical answers §F; NO aplicado)
```

**Lo que queda pedido al owner, exactamente: nada.** Las 6 correcciones están
cerradas: 3 no necesitaban edición, 2 se aprobaron con texto final y 1 se resolvió
por enrutado. Los 7 `HELD` no piden firma: piden que primero exista la función o el
canal.

**Lo que queda pedido a ingeniería:** aplicar `KB_PATCH_01`
(`V2_LANDING_CONVERSATIONAL_ASSISTANT_CANONICAL_ANSWERS_R1.md` §F) — 2 textos in
situ, 17 entradas nuevas, 14 ids, 8 fuentes, bump a `assistant-kb-v2` y revalidación.
**No se aplica en este gate.**

```
VEREDICTO: V2_LANDING_ASSISTANT_COPY_FINALIZED_R1
```

**STOP.**
