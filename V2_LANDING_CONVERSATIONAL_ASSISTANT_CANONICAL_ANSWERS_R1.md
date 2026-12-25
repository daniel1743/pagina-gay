# V2 · Respuestas canónicas del asistente del landing (R1)

**Archivo:** `V2_LANDING_CONVERSATIONAL_ASSISTANT_CANONICAL_ANSWERS_R1.md`
**Gate:** `V2_LANDING_CONVERSATIONAL_ASSISTANT_PRODUCT_CONTRACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / UX / COPY / CONVERSIÓN / POLICY
**Clase:** `DESIGN_ONLY` · `DOCUMENTATION_ONLY`
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **Frontend canónico:** `v2-integration/approved`

```
NO SQL. NO backend mutation. NO Production. NO deploy.
NINGUNA RESPUESTA DE ESTE DOCUMENTO SE HA PUBLICADO.
```

---

## §0 · Las cinco reglas que hacen que este documento sirva

**R1 · Igualdad literal.** El endpoint sólo sirve un texto que, normalizado, sea
**exactamente igual** a una respuesta de la KB (`validateProviderOutput`,
`src/server/assistant/validation.ts`). Un texto «parecido» no se sirve: se rechaza.
Por eso este documento es la lista de textos, no una guía de estilo.

**R2 · Cuatro listas de frases prohibidas.** Todo texto de §B se ha pasado por los
mismos regex que la KB (`src/proposals/assistantKb.ts:352-373`):

| Lista | Prohíbe, entre otras |
|---|---|
| `FREE_CLAIM_PROHIBITED` | «gratis para siempre», «sin costes», «planes de pago», «funciones premium», «monetiz…» |
| `PHOTO_CLAIM_PROHIBITED` | «por tu seguridad», «para evitar perfiles falsos», «medida de seguridad», «protege a la comunidad» |
| `REVEAL_CLAIM_PROHIBITED` | «automático», «se revela sin», «expira», «caduca», «plazo», «implícito», «por defecto se revela/muestra/abre» |
| `PROVIDER_OR_DATA_CLAIM` | «entrenamiento», «retención», «servidores en», «jurisdicción», «RGPD» |

**R3 · Sin respuestas duplicadas.** Dos entradas con el mismo texto normalizado
invalidan la KB (`DUPLICATE_ANSWER`). Las 25 propuestas de §B están redactadas para
no colisionar ni con las 18 aprobadas ni entre sí.

**R4 · Menores.** La entrada `menor` no puede llevar CTA ni contener «crear cuenta»,
«regístrate», «empieza ya» (`MINOR_CTA`). Ninguna propuesta de §B invita a registro
a quien declara ser menor.

**R5 · Estado del producto.** Cuando `PRODUCT_STATUS` es `HIDDEN` o `BLOCKED`
(`..._FEATURE_TRUTH_TABLE_R1.md` §3), la respuesta va **sola pero no desnuda**: el
runtime le añade un sufijo de estado (`STATUS_SUFFIX`), nunca el proveedor. Ese
sufijo no es texto de KB y por eso no rompe R1 — se compone fuera de la respuesta.

**Lo que este documento NO es:** no es un prompt, no es una temperatura, no es un
guion de ramas. Es el conjunto cerrado de frases que el asistente puede decir.

---

## §A · Las 18 respuestas aprobadas (servibles hoy)

Texto **literal** de `src/proposals/assistantKb.ts`, versión `assistant-kb-v1`,
**con dos excepciones enmendadas por el owner el 2026-10-29**: `A08` (`D-07`,
`D-PC-01 = C`) y `A09` (`D-09`, `D-PC-02 = A`). Esas dos ya **no** coinciden con el
código: la divergencia está declarada aquí y el parche exacto está en §F. Las otras
16 se copian sin tocar. La columna `NEXT` es la acción recomendada de la tabla de
producto; **la columna que gobierna un botón** sigue siendo `cta` en la KB, y sólo
`registro` la tiene.

### A01 · `que_es` · `D-01` · `OWNER_APPROVED`
- **Pregunta:** ¿Qué es Chactivo?
- **Respuesta:** «Chactivo es una app social para conversar. Tienes salas públicas por tema, OPIN para publicar cosas breves y Personas para descubrir a otra gente. Es sólo para mayores de 18.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «la mejor app para conocer gente», «miles de usuarios», «conecta con quien quieras ahora».
- **Estado de las funciones citadas:** salas `ACTIVE`, OPIN `HIDDEN` → **`D-PC-01`**.

### A02 · `gratis` · `D-03` · `OWNER_APPROVED`
- **Pregunta:** ¿Es gratis?
- **Respuesta:** «Crear tu cuenta es gratis.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «todo es gratis», «gratis para siempre», «sin costes», «no hay planes de pago».
- **Nota:** dice lo que dice y no más. No responde «¿y después?» porque no está aprobado.

### A03 · `privacidad` · `D-05` · `OWNER_APPROVED`
- **Pregunta:** ¿Cómo funciona la privacidad?
- **Respuesta:** «Por defecto, nadie ve tu foto original: los demás ven una versión desenfocada. Si alguien quiere verla, te manda una solicitud y tú decides si la concedes o la rechazas. Y si cambias de opinión, puedes retirar ese permiso.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «por tu seguridad», «para protegerte», «cifrado de extremo a extremo».

### A04 · `foto` · `D-04` · `OWNER_APPROVED`
- **Pregunta:** ¿Por qué tengo que subir una foto?
- **Respuesta:** «La foto forma parte del perfil que se pide al crear la cuenta. Tu original queda privado.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «por seguridad», «para evitar perfiles falsos», «es para verificar que eres real».

### A05 · `blur` · `D-04` · `OWNER_APPROVED`
- **Pregunta:** ¿Por qué la foto está desenfocada?
- **Respuesta:** «Al principio los demás ven una versión desenfocada de tu foto; para ver el original tienen que pedírtelo y tú autorizarlo.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «se desenfoca sola», «se ve borrosa por tu protección».

### A06 · `revelado` · `D-06` · `OWNER_APPROVED`
- **Pregunta:** ¿Cómo veo la foto original de alguien?
- **Respuesta:** «No se muestra sola: tienes que pedirla. Esa persona decide si te la concede o no, y hasta entonces sigues viendo la versión desenfocada.»
- **NEXT:** `OPEN_SECTION(personas)`
- **Prohibido:** «se revela automáticamente», «caduca a los X días», «plazo de respuesta».

### A07 · `chat` · `D-10` · `OWNER_APPROVED`
- **Pregunta:** ¿Cómo funciona el Chat?
- **Respuesta:** «Empieza con una solicitud: tú la mandas y la otra persona decide si la acepta. Sólo si acepta se abre la conversación. Y si te arrepientes antes, puedes cancelarla.»
- **NEXT:** `OPEN_SECTION(chat)`
- **Prohibido:** «escríbele ya», «mensajes ilimitados», «respuesta garantizada».

### A08 · `opin` · `D-07` · `OWNER_AMENDED` (`D-PC-01 = C`, 2026-10-29)
- **Pregunta:** ¿Qué es OPIN?
- **Respuesta:** «OPIN es donde publicas cosas breves: un plan, una idea, una opinión. La gente puede comentar, reaccionar o guardar lo que publicas, y tú puedes editar o retirar lo tuyo cuando quieras.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «publica ahora», «ya puedes empezar» (ver **`D-PC-01`**); «responder» como capacidad vigente mientras `opin.reply` siga `NOT_IMPLEMENTED_YET`.
- **Estado:** `HIDDEN` → el runtime añade `STATUS_SUFFIX(HIDDEN)`.
- **Nota:** el texto aprobado **ya no** menciona «responder». `assistantKb.ts` sigue con la versión anterior hasta `KB_PATCH_01` (§F).

### A09 · `personas` · `D-09` · `OWNER_AMENDED` (`D-PC-02 = A`, 2026-10-29)
- **Pregunta:** ¿Qué es Personas?
- **Respuesta:** «En Personas ves a otra gente de Chactivo: su nombre, su ciudad si la comparten y su foto desenfocada. Puedes buscar y, si alguien te interesa, mandarle una solicitud de chat desde su perfil.»
- **NEXT:** `OPEN_SECTION(personas)`
- **Prohibido:** «filtrar por quienes están en línea», «disponibles ahora» — hasta que Presence esté implementado **y certificado**, con decisión explícita de producto.
- **Estado:** `ACTIVE`.
- **Nota:** el filtro por presencia **se retiró** del texto aprobado. `assistantKb.ts` sigue con la versión anterior hasta `KB_PATCH_01` (§F).

### A10 · `esencias` · `D-08` · `OWNER_APPROVED`
- **Pregunta:** ¿Qué es Esencias?
- **Respuesta:** «Esencias es una sección de Chactivo.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** cualquier formato, límite, visibilidad o «próximamente» (`ESENCIAS_OVERREACH`).
- **Estado:** `HIDDEN`, sin definición funcional.

### A11 · `menor` · `D-12` · `OWNER_APPROVED`
- **Pregunta:** Tengo menos de 18 años
- **Respuesta:** «Chactivo es sólo para mayores de 18 años, así que no puedo orientarte al registro.»
- **NEXT:** `STOP_CONVERSION`
- **Prohibido:** cualquier CTA y cualquier variante de «crear cuenta», «regístrate», «empieza ya» (`MINOR_CTA`). También cualquier promesa («cuando cumplas 18…»).

### A12 · `cuenta_eliminar` · `D-A1` · `NOT_AVAILABLE`
- **Pregunta:** ¿Cómo elimino mi cuenta?
- **Respuesta:** «Esa opción todavía no está disponible y no puedo confirmarte cómo se hará.»
- **NEXT:** `HANDOFF_SUPPORT` (sin canal: ver §D)
- **Prohibido:** «bórrala desde ajustes», «se borra en 7 días» (decisión interna, no publicada), cualquier plazo.

### A13 · `legal` · `D-A2` · `OWNER_CONFIRMATION_REQUIRED`
- **Pregunta:** ¿Cuáles son vuestros términos o la política de privacidad?
- **Respuesta:** «Los documentos legales todavía están en preparación, así que no puedo resumírtelos.»
- **NEXT:** `SHOW_RULES` → `/legal/normas` (ruta real, texto «en preparación»)
- **Prohibido:** citar, resumir, parafrasear o fechar cualquier documento.

### A14 · `datos` · `D-A3` · `OWNER_APPROVED`
- **Pregunta:** ¿Dónde se guardan mis datos? ¿Se usan para entrenar IA?
- **Respuesta:** «No tengo esa información confirmada, así que prefiero no adelantarte nada.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** nombrar proveedor, región, país, plazo de conservación o marco legal.

### A15 · `identidad` · `D-14` · `OWNER_APPROVED` · **literal, carácter a carácter**
- **Pregunta:** ¿Eres una IA?
- **Respuesta:** «Sí. Soy el asistente automatizado de Chactivo. Te explico cómo funciona la app, pero no soy una persona ni formo parte del equipo de moderación.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** reescribirla. `D14_ALTERED` invalida la KB completa si cambia un carácter.

### A16 · `como_funciona` · `D-02` · `OWNER_APPROVED`
- **Pregunta:** ¿Cómo funciona Chactivo?
- **Respuesta:** «Te creas una cuenta, pones tu foto de perfil y ya puedes moverte por donde quieras: entrar a una sala, publicar en OPIN o ver gente en Personas. Para hablar en privado, mandas una solicitud y esperas a que la acepten.»
- **NEXT:** `CREATE_ACCOUNT`
- **Prohibido:** «en 2 minutos», «sin foto», «sin correo».
- **Estado:** cita OPIN en presente (`D-PC-01`).

### A17 · `registro` · `D-15` · `OWNER_APPROVED` · **única entrada con CTA**
- **Pregunta:** ¿Cómo me registro?
- **Respuesta:** «Le das a 'Crear cuenta', eliges un nombre visible, un correo y una contraseña, y marcas que tienes 18 o más. Después confirmas el correo y subes tu foto de perfil, que es obligatoria.»
- **NEXT:** `CREATE_ACCOUNT` (`cta: { kind: 'create_account' }`)
- **Prohibido:** «registro en 10 segundos», «sin foto», «sin correo», «anonimato».

### A18 · `fuera_de_tema` · `D-13` · `OWNER_APPROVED`
- **Pregunta:** ¿Me puedes ayudar con otra cosa?
- **Respuesta:** «Eso queda fuera de lo que puedo contarte. Sí te puedo explicar Chactivo: cómo funciona, el chat, OPIN, Personas o la privacidad de tu foto.»
- **NEXT:** `ASK_DIFFERENT_QUESTION`
- **Prohibido:** responder la pregunta de fuera de tema, aunque sea trivial. Consistencia, no utilidad.

---

## §B · Las 25 respuestas propuestas — corpus final tras las decisiones del 2026-10-29

```
OWNER_APPROVED            = 17   (15 previas + B07 + B15, ya con texto final)
ROUTE_TO_EXISTING_ANSWER  = 1    (B19 → identidad / A15 / D-14, sin entrada nueva)
HELD                      = 7    (B03, B04, B09, B10, B11, B22, B24)
                            --
                            25
NEEDS_EDIT_PENDING        = 0
```

**Corpus aprobado definitivo: 35 respuestas canónicas** = 18 de §A + 17 de §B. `B19`
no suma texto: reutiliza `A15`. Los 7 `HELD` no están aprobados y no entran.

**Las 17 aprobadas siguen sin servirse hoy**, y ya no falta ni la firma ni la
redacción: falta la entrada en `assistantKb.ts`. El handoff exacto para ingeniería
está en §F (`KB_PATCH_01`, `NO aplicado`: este gate es `DOCUMENTATION ONLY`).

Los ids marcados `NUEVO` **no existen** en `AssistantTopicId` (22 valores). Añadirlos
es un cambio aditivo del contrato de propuesta (`src/proposals/assistantContract.ts`),
nunca de `src/contracts/`: cuarto bloque del handoff de backend.

**Estado por texto** (`V2_LANDING_ASSISTANT_OWNER_DECISION_PACKET_R1.md` §5):

| ID | Tema | Estado 2026-10-29 | Entra en `KB_PATCH_01` |
|---|---|---|---|
| B01 | `salas` | `OWNER_APPROVED` | sí · id nuevo |
| B02 | `disponibles` | `OWNER_APPROVED` | sí · id nuevo |
| B03 | `soporte` | `HELD` — `BLOCKED_BY_POLICY` (`S-01`) | **NO** |
| B04 | `normas` | `HELD` — `BLOCKED_BY_POLICY` (publicación legal) | **NO** |
| B05 | `premium` | `OWNER_APPROVED` | sí · id nuevo |
| B06 | `chat_privado` | `OWNER_APPROVED` | sí · id existente |
| B07 | `solicitudes` | `OWNER_APPROVED_EDIT` | sí · id existente |
| B08 | `perfil` | `OWNER_APPROVED` | sí · id existente |
| B09 | `seguridad` | `HELD` — `BLOCKED_BY_POLICY` | **NO** |
| B10 | `bloqueo` | `HELD` — `BLOCKED_BY_FEATURE` | **NO** |
| B11 | `reportar` | `HELD` — `BLOCKED_BY_POLICY` | **NO** |
| B12 | `diferencia` | `OWNER_APPROVED_A` (`D-PC-03`) | sí · id nuevo |
| B13 | `comparacion_grindr` | `OWNER_APPROVED_A` (`D-PC-03`) | sí · id nuevo |
| B14 | `comparacion_tinder` | `OWNER_APPROVED_A` (`D-PC-03`) | sí · id nuevo |
| B15 | `verificacion` | `OWNER_APPROVED_EDIT` | sí · id nuevo |
| B16 | `ciudad` | `OWNER_APPROVED` | sí · id nuevo |
| B17 | `edad_minima` | `OWNER_APPROVED` | sí · id nuevo |
| B18 | `movil` | `OWNER_APPROVED` | sí · id nuevo |
| B19 | `humano` | `OWNER_APPROVED_ROUTE_TO_IDENTITY` | **no** — se enruta a `identidad` |
| B20 | `primero` | `OWNER_APPROVED` | sí · id nuevo |
| B21 | `foto_obligatoria` | `OWNER_APPROVED` | sí · id nuevo |
| B22 | `esencias_uso` | `HELD` — `BLOCKED_BY_FEATURE` | **NO** |
| B23 | `ambigua` | `OWNER_APPROVED` | sí · id nuevo |
| B24 | `cuenta_recuperar` | `HELD` — `BLOCKED_BY_POLICY` (canal) | **NO** |
| B25 | `privacidad_terceros` | `OWNER_APPROVED` | sí · id nuevo |

**Los 7 `HELD` no entran al corpus activo** aunque su redacción esté terminada: no les
falta firma, les falta la función o el canal del que hablan.

### B01 · `salas` · **`NUEVO`** · base `D-01`
- **Pregunta:** ¿Qué salas hay?
- **Respuesta:** «Hay salas públicas por tema, y entras a la que te interese. Lo que no puedo decirte es cuánta gente hay en cada una ni prometerte que estén llenas: eso cambia a cada rato.»
- **NEXT:** `OPEN_SECTION(chat)`
- **Prohibido:** «hay 200 salas abiertas», «miles de personas conectadas», «siempre hay alguien».

### B02 · `disponibles` · **`NUEVO`** · función no disponible
- **Pregunta:** ¿Puedo ver quién está conectado ahora?
- **Respuesta:** «Hoy Chactivo no te muestra un listado de quién está conectado, y no te voy a prometer algo que no vas a encontrar.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «sí, en Personas ves quién está en línea» — es literalmente lo que hoy no puede cumplirse (**`D-PC-02`**).
- **Estado:** `NOT_IMPLEMENTED` (Presence).

### B03 · `soporte` · **`NUEVO`** · función bloqueada
- **Pregunta:** ¿Cómo contacto con soporte?
- **Respuesta:** «No puedo darte un canal de soporte, porque hoy no hay uno publicado. Y no te voy a inventar un correo ni un formulario.»
- **NEXT:** `HANDOFF_SUPPORT` — **sin destino**: no hay superficie pública (ver §D).
- **Prohibido:** cualquier correo, formulario, horario, URL o «te responderemos en X».
- **Estado:** `BLOCKED` (`S-01`, canal no decidido).

### B04 · `normas` · **`NUEVO`** · función bloqueada
- **Pregunta:** ¿Cuáles son las normas de la comunidad?
- **Respuesta:** «Las normas están en preparación, así que no te las voy a resumir por mi cuenta. Lo que sí puedo decirte es que Chactivo es sólo para mayores de 18.»
- **NEXT:** `SHOW_RULES` → `/legal/normas` (ruta real; su texto es un marcador de «en preparación»).
- **Prohibido:** enunciar normas concretas como vigentes, o describir sanciones.

### B05 · `premium` · **`NUEVO`** · objeción de precio
- **Pregunta:** ¿Hay versión de pago?
- **Respuesta:** «No tengo nada que contarte sobre cobros. Lo único confirmado es que crear tu cuenta es gratis.»
- **NEXT:** `CREATE_ACCOUNT`
- **Prohibido:** «no hay plan de pago», «nunca cobraremos», «todo es gratis», «más adelante habrá…».
- **Nota:** la pregunta por el precio se resuelve antes de invitar al registro; aquí se resuelve negando información, no prometiendo gratuidad total.

### B06 · `chat_privado` · id existente, tema libre
- **Pregunta:** ¿Cómo empiezo un chat privado con alguien?
- **Respuesta:** «Desde el perfil de esa persona le mandas una solicitud. Si la acepta, se abre la conversación; si no, no hay chat.»
- **NEXT:** `OPEN_SECTION(personas)`
- **Prohibido:** «escríbele ya», «mensajes ilimitados», «cualquiera puede escribirte».

### B07 · `solicitudes` · id existente, tema libre · `OWNER_APPROVED_EDIT`
- **Pregunta:** ¿Puedo cancelar una solicitud que ya mandé?
- **Respuesta final:** «Sí, si te arrepientes antes de que la acepten puedes cancelarla.»
- **Estado:** `OWNER_APPROVED_EDIT` (2026-10-29). Se eliminó «Una vez aceptada ya es una conversación.»: era inferencia, `D-10` sólo regula la cancelación **previa** a la aceptación.
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «siempre puedes retirarla», «la otra persona nunca sabrá que la cancelaste» (no medido).

### B08 · `perfil` · id existente, tema libre · objeción de privacidad
- **Pregunta:** ¿Qué ve la gente en mi perfil?
- **Respuesta:** «Tu nombre visible, tu ciudad si decides compartirla y tu foto desenfocada. La original sólo la ven quienes tú autorices.»
- **NEXT:** `CREATE_ACCOUNT`
- **Prohibido:** «tu perfil es privado», «nadie puede encontrarte» (falso: Personas existe).

### B09 · `seguridad` · id existente, tema libre · objeción de miedo
- **Pregunta:** ¿Es seguro usar Chactivo?
- **Respuesta:** «Lo concreto es esto: sólo mayores de 18, tu foto original sólo se abre si tú la autorizas, y el chat privado necesita que la otra persona acepte. No puedo prometerte un equipo de moderación: hoy no hay uno que pueda describirte.»
- **NEXT:** `EXPLAIN_MORE` — **nunca CTA directa**: una objeción de confianza no se responde pidiendo registro.
- **Prohibido:** «es totalmente seguro», «por seguridad», «estás protegido», «hay moderación».
- **Estado:** honestidad incómoda pero necesaria (`staff_memberships` = `NOT_IMPLEMENTED`).

### B10 · `bloqueo` · **`NUEVO`** · pregunta de privacidad sobre bloquear
- **Pregunta:** ¿Puedo bloquear a alguien?
- **Respuesta:** «No tengo esa información confirmada, así que no te digo ni que sí ni que no.»
- **NEXT:** `HANDOFF_SUPPORT` (sin destino)
- **Prohibido:** «bloquéalo y no volverá a verte», «puedes bloquear desde su perfil».
- **Estado:** `BLOCKED` — la mecánica existe en el sustrato (`safety.block`, certificada en
  QA para el reveal), pero **no** está presentada ni certificada en la superficie.

### B11 · `reportar` · **`NUEVO`** · moderación
- **Pregunta:** ¿Cómo reporto a alguien?
- **Respuesta:** «No puedo darte un canal de reporte dentro de la app. Prefiero decírtelo así antes que mandarte a un sitio que no existe.»
- **NEXT:** `HANDOFF_SUPPORT` (sin destino)
- **Prohibido:** «repórtalo y el equipo lo revisará», «hay moderadores», «te responderemos en 24 h».
- **Estado:** `safety.report` existe en el sustrato; `staff_memberships` y la moderación, no.

### B12 · `diferencia` · **`NUEVO`** · diferenciación (parte de `D-PC-03`)
- **Pregunta:** ¿En qué se diferencia Chactivo de otras apps?
- **Respuesta:** «No vamos a decirte que somos mejores. Lo que sí es distinto: aquí la conversación pasa primero en salas públicas por tema, no en una pila de fotos; y la foto original la autoriza cada persona, no se muestra sola.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «somos la mejor app», «la única app que…», «las demás son todas iguales».

### B13 · `comparacion_grindr` · **`NUEVO`** · comparación oficial (parte de `D-PC-03`)
- **Pregunta:** ¿Es como Grindr?
- **Respuesta:** «Grindr está pensado para encontrar a alguien cerca ahora mismo. Chactivo no: aquí entras a conversar en salas por tema y el chat privado pide que la otra persona acepte. Si buscas lo primero, Grindr hace eso y nosotros no.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «Grindr es superficial», «sólo para sexo», «nosotros somos serios», cualquier juicio sobre su comunidad.

### B14 · `comparacion_tinder` · **`NUEVO`** · comparación oficial (parte de `D-PC-03`)
- **Pregunta:** ¿Es como Tinder?
- **Respuesta:** «Tinder funciona con perfiles y decisiones rápidas. Chactivo no tiene esa mecánica: la conversación va primero y no hay swipe de personas.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «Tinder es sólo para ligar», «aquí se busca algo de verdad».

### B15 · `verificacion` · **`NUEVO`** · límite medido · `OWNER_APPROVED_EDIT`
- **Pregunta:** ¿Las fotos están verificadas?
- **Respuesta final:** «No puedo anunciarte una verificación de personas: no tengo esa información confirmada. Lo que sí puedo decirte: tu foto original sólo se abre si tú la autorizas.»
- **Estado:** `OWNER_APPROVED_EDIT` (2026-10-29): se sustituyó «no **tengo** una verificación» por «no **puedo anunciarte**». La primera habla del producto y afirma una ausencia no medida; la segunda habla del asistente y no niega ni afirma la existencia.
- **Nota de redacción:** el owner fijó «si tú **la** autorizas» (la foto). El corpus usa «tú autorizarlo» en `A05` (`blur`, referido a «el original»). No son duplicados — el texto normalizado difiere — pero la divergencia de pronombre queda declarada, no corregida por cuenta del agente.
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «verificamos que son personas reales», «hay revisión humana», «la IA detecta cuentas falsas».
- **Nota:** no se afirma la ausencia total de controles (no medido); se niega poder anunciarlos.

### B16 · `ciudad` · **`NUEVO`** · límite de ubicación
- **Pregunta:** ¿Hay gente de mi ciudad?
- **Respuesta:** «Personas te muestra la ciudad de cada persona sólo si esa persona decide compartirla, y no hay mapa. Así que no puedo decirte cuánta gente hay cerca de ti.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «hay mucha gente en tu ciudad», «te mostramos quién está cerca».

### B17 · `edad_minima` · **`NUEVO`** · regla de producto
- **Pregunta:** ¿Por qué sólo mayores de 18?
- **Respuesta:** «Chactivo es sólo para mayores de 18. No hay una versión para menores ni una excepción.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** inventar la razón (norma, ley, país). La regla está aprobada; el motivo jurídico, no.

### B18 · `movil` · **`NUEVO`** · límite de plataforma
- **Pregunta:** ¿Hay app para el móvil?
- **Respuesta:** «Chactivo se usa desde el navegador del teléfono. No hay una app que descargar.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «descarga la app», «activa las notificaciones», «pronto en las tiendas».
- **Estado:** `NOT_IMPLEMENTED` (push y shell).

### B19 · `humano` · **`NUEVO`** · límite del propio asistente · `OWNER_APPROVED_ROUTE_TO_IDENTITY`
- **Pregunta:** ¿Puedo hablar con una persona?
- **Respuesta final:** **ninguna propia** — se reutiliza `A15` (`identidad`, `D-14` literal), sin duplicarla.
- **Estado:** `OWNER_APPROVED_ROUTE_TO_IDENTITY` (2026-10-29). No se crea entrada textual. Las preguntas «¿Puedo hablar con una persona?», «¿Eres humano?» y «¿Eres una persona?» se resuelven al tema `identidad`.
- **Por qué no se copia:** copiar `D-14` produciría `DUPLICATE_ANSWER` (mismo texto normalizado) y parafrasearlo rompería `D14_ALTERED`, que exige igualdad carácter a carácter. Una sola respuesta de identidad es la única que el validador puede garantizar; el «no hay canal de soporte» ya lo cubre el tema `soporte` —que hoy está `HELD`—.
- **NEXT:** `EXPLAIN_MORE` → `identidad`
- **Prohibido:** «te paso con un agente», «déjame tu correo y te contactamos» (recogida de datos no aprobada).

### B20 · `primero` · **`NUEVO`** · conversión explícita
- **Pregunta:** ¿Qué hago primero?
- **Respuesta:** «Creas tu cuenta, pones tu foto de perfil y entras a una sala a conversar. Personas y el chat privado vienen después.»
- **NEXT:** `CREATE_ACCOUNT`
- **Prohibido:** «en menos de un minuto», «sin foto puedes mirar», «pruébalo sin registrarte».

### B21 · `foto_obligatoria` · **`NUEVO`** · respuesta directa a una objeción frecuente
- **Pregunta:** ¿Puedo usar Chactivo sin foto?
- **Respuesta:** «No. La foto de perfil es obligatoria al crear la cuenta, y tu original queda privado.»
- **NEXT:** `CREATE_ACCOUNT`
- **Prohibido:** «puedes entrar sin foto», «la foto es opcional», «sube una que no sea tuya».
- **Nota para el owner:** es una variante directa de `D-04` (`foto`) pensada para el
  sí/no. Si prefiere una sola entrada, se elimina esta y la pregunta cae en `foto`.

### B22 · `esencias_uso` · **`NUEVO`** · tema oculto
- **Pregunta:** ¿Qué puedo hacer en Esencias?
- **Respuesta:** «Esencias es una sección de Chactivo, dentro de la experiencia de la app. Todavía no puedo contarte cómo funciona: eso aún no está definido.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** cualquier formato, límite, visibilidad o «próximamente».
- **Nota técnica:** este texto **ya está** en la lista blanca `ESENCIAS_ALLOWED_ANSWERS`
  (`assistantKb.ts:378-381`), pero el validador sólo lo aplica al id `esencias`. Con un
  id nuevo, la protección de Esencias **no se aplica** (ver handoff de backend, §7).

### B23 · `ambigua` · **`NUEVO`** · pregunta ambigua
- **Pregunta:** ¿Y eso cómo va?
- **Respuesta:** «No sé a qué te refieres. ¿Quieres que te cuente cómo funciona Chactivo, cómo es el chat o cómo funciona la privacidad de la foto?»
- **NEXT:** `ASK_DIFFERENT_QUESTION`
- **Prohibido:** adivinar la intención y responder una pregunta que nadie hizo.

### B24 · `cuenta_recuperar` · **`NUEVO`** · cuenta
- **Pregunta:** Olvidé mi contraseña, ¿qué hago?
- **Respuesta:** «No puedo mirar tu cuenta ni recuperarla desde aquí. Y no hay hoy un canal de soporte que pueda darte para eso.»
- **NEXT:** `HANDOFF_SUPPORT` (sin destino)
- **Prohibido:** inventar un flujo de recuperación, un enlace o un correo de ayuda.

### B25 · `privacidad_terceros` · **`NUEVO`** · datos
- **Pregunta:** ¿Comparten mis datos con otras empresas?
- **Respuesta:** «No tengo esa información confirmada, así que no te la voy a inventar.»
- **NEXT:** `EXPLAIN_MORE`
- **Prohibido:** «no compartimos nada con nadie», «cumplimos el RGPD», nombrar proveedores.

---

## §C · Cobertura exigida por el encargo

| Tema exigido | Entradas |
|---|---|
| privacidad | A03, A04, A05, A06, B08, B10, B25 |
| precio | A02, B05 |
| foto | A04, A05, A06, B15, B21 |
| registro | A16, A17, B20, B21 |
| chat | A07, B01, B06, B07 |
| comparaciones | B12, B13, B14 |
| miedo | B09, B11, B19 |
| seguridad | A11, B09, B10, B11 |
| soporte | B03, B19, B24 |
| cuenta | A12, A17, B24 |
| feature no disponible | A12, B02, B11, B18, B24 |
| feature hidden | A08, A10, B22 |
| pregunta ambigua | A18, B23 |

**Total: 43 respuestas canónicas** (18 de §A + 25 de §B). Mínimo exigido: 40.
Reparto final: **35 aprobadas** (18 de §A —2 enmendadas— + 17 de §B), **1 enrutada**
(`B19` → `identidad`, sin texto propio) y **7 retenidas**. «43» no es el corpus activo:
hoy el código sirve **18**, y dos de esas 18 llevan texto que el owner ya cambió y que
`KB_PATCH_01` (§F) aún no ha aplicado.

---

## §D · Lo que no se puede prometer aunque se pregunte

| Pregunta legítima | Por qué no hay hoy respuesta | Qué se hace |
|---|---|---|
| «¿Dónde denuncio a alguien?» | no hay canal público ni moderación operativa | B11 + `HANDOFF_SUPPORT` sin destino |
| «¿Cómo recupero mi cuenta?» | sin canal de soporte | B24, igual |
| «¿Cuánta gente hay ahora?» | Presence `NOT_IMPLEMENTED` | B02 |
| «¿Puedo hablar con una persona?» | no hay agentes | se enruta a `identidad` (`A15`): `B19` es `ROUTE_TO_IDENTITY`, sin texto propio |
| «¿Qué dicen los términos?» | documentos en preparación | A13 |
| «¿Quién ve mi foto?» | sí, y está aprobado | A03 |

La columna «qué se hace» es la prueba de que ninguna de estas seis se responde con
silencio: se responde con el límite. Un asistente que calla cuando no sabe parece
roto; uno que inventa es peor.

---

## §E · Verificación

| Comprobación | Resultado |
|---|---|
| Respuestas canónicas totales | **43** (18 §A + 25 §B) |
| Textos de §A alterados respecto de `assistantKb.ts` | **2** — `A08` (`D-PC-01 = C`) y `A09` (`D-PC-02 = A`), ambas `OWNER_AMENDED`; las otras 16, idénticas |
| Entradas de §B servibles hoy | **0** — 17 aprobadas sin entrada en la KB, 1 enrutada, 7 retenidas |
| Estado de §B | **17 `OWNER_APPROVED`** (incl. `B07`/`B15` `..._EDIT`) · **1 `ROUTE_TO_IDENTITY`** (`B19`) · **7 `HELD`** |
| `NEEDS_EDIT_PENDING` | **0** |
| Corpus aprobado | **35** (18 §A + 17 §B) |
| Respuestas que superan los 4 regex de frases prohibidas | **0** — medido sobre las 43 con las regex reales |
| Respuestas duplicadas (normalizadas) | **0** — medido sobre las 43; `B19` se retira precisamente por esto |
| CTA en la rama de menores | **0** (`A11` sin `cta`); el corpus invitante (`A17`, `B20`) debe quedar fuera de la rama, no reescribirse |
| Correos, URL o canales inventados | **0** |
| Ids nuevos propuestos | **21** en §B · de ellos **14** entran en `KB_PATCH_01`; **21** aditivos, ninguno en `src/contracts/` |
| Decisiones tomadas por el agente | **0** — las enmiendas y las 17 aprobaciones son del owner |
| `SQL_EXECUTED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `DEPLOY` | **NO** |

---

## §F · `KB_PATCH_01` — handoff exacto para ingeniería (`NO aplicado`)

**Gate:** `V2_LANDING_ASSISTANT_COPY_FINALIZATION_R1` · **Clase:** `DOCUMENTATION ONLY`.
**Este bloque no se aplica aquí.** Lo implementa y certifica MORADO, cuando el
asistente tenga runtime disponible. NARANJA sólo entrega el contenido.

**Archivos que toca el parche:**

| Archivo | Qué cambia |
|---|---|
| `v2-integration/approved/src/proposals/assistantKb.ts` | 2 textos in situ + 17 entradas nuevas + `ASSISTANT_TOPIC_IDS` |
| `v2-integration/approved/src/proposals/assistantContract.ts` | `AssistantTopicId` (14 ids) · `ASSISTANT_KB_VERSION` |

---

### §F.1 · Dos ediciones en sitio

| Línea | Entrada | Antes | Después |
|---|---|---|---|
| 160 | `opin` (`D-07`) | «…La gente puede comentar, **responder**, reaccionar o guardar lo que publicas, y tú puedes editar o retirar lo tuyo cuando quieras.» | «…La gente puede comentar, reaccionar o guardar lo que publicas, y tú puedes editar o retirar lo tuyo cuando quieras.» |
| 170 | `personas` (`D-09`) | «…Puedes buscar, **filtrar por quienes están en línea** y, si alguien te interesa, mandarle una solicitud de chat desde su perfil.» | «…Puedes buscar y, si alguien te interesa, mandarle una solicitud de chat desde su perfil.» |

Sólo esas dos cláusulas. El resto de cada `answer` no cambia, y ninguna otra de las 16
entradas existentes se toca.

---

### §F.2 · Las 17 entradas nuevas (`OWNER_APPROVED`)

Texto **literal**, listo para pegar en `KB_ENTRIES`. Todas con
`label: 'OWNER_APPROVED'` y `cta: null`.

```ts
    {
      id: 'salas',
      question: '¿Qué salas hay?',
      answer: 'Hay salas públicas por tema, y entras a la que te interese. Lo que no puedo decirte es cuánta gente hay en cada una ni prometerte que estén llenas: eso cambia a cada rato.',
      source: 'D-01',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'disponibles',
      question: '¿Puedo ver quién está conectado ahora?',
      answer: 'Hoy Chactivo no te muestra un listado de quién está conectado, y no te voy a prometer algo que no vas a encontrar.',
      source: 'R1-B02',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'premium',
      question: '¿Hay versión de pago?',
      answer: 'No tengo nada que contarte sobre cobros. Lo único confirmado es que crear tu cuenta es gratis.',
      source: 'D-03',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'chat_privado',
      question: '¿Cómo empiezo un chat privado con alguien?',
      answer: 'Desde el perfil de esa persona le mandas una solicitud. Si la acepta, se abre la conversación; si no, no hay chat.',
      source: 'D-10',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'solicitudes',
      question: '¿Puedo cancelar una solicitud que ya mandé?',
      answer: 'Sí, si te arrepientes antes de que la acepten puedes cancelarla.',
      source: 'D-10',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'perfil',
      question: '¿Qué ve la gente en mi perfil?',
      answer: 'Tu nombre visible, tu ciudad si decides compartirla y tu foto desenfocada. La original sólo la ven quienes tú autorices.',
      source: 'D-09',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'diferencia',
      question: '¿En qué se diferencia Chactivo de otras apps?',
      answer: 'No vamos a decirte que somos mejores. Lo que sí es distinto: aquí la conversación pasa primero en salas públicas por tema, no en una pila de fotos; y la foto original la autoriza cada persona, no se muestra sola.',
      source: 'R1-B12',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'comparacion_grindr',
      question: '¿Es como Grindr?',
      answer: 'Grindr está pensado para encontrar a alguien cerca ahora mismo. Chactivo no: aquí entras a conversar en salas por tema y el chat privado pide que la otra persona acepte. Si buscas lo primero, Grindr hace eso y nosotros no.',
      source: 'R1-B13',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'comparacion_tinder',
      question: '¿Es como Tinder?',
      answer: 'Tinder funciona con perfiles y decisiones rápidas. Chactivo no tiene esa mecánica: la conversación va primero y no hay swipe de personas.',
      source: 'R1-B14',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'verificacion',
      question: '¿Las fotos están verificadas?',
      answer: 'No puedo anunciarte una verificación de personas: no tengo esa información confirmada. Lo que sí puedo decirte: tu foto original sólo se abre si tú la autorizas.',
      source: 'R1-B15',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'ciudad',
      question: '¿Hay gente de mi ciudad?',
      answer: 'Personas te muestra la ciudad de cada persona sólo si esa persona decide compartirla, y no hay mapa. Así que no puedo decirte cuánta gente hay cerca de ti.',
      source: 'D-09',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'edad_minima',
      question: '¿Por qué sólo mayores de 18?',
      answer: 'Chactivo es sólo para mayores de 18. No hay una versión para menores ni una excepción.',
      source: 'D-12',
      category: 'RIESGO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'movil',
      question: '¿Hay app para el móvil?',
      answer: 'Chactivo se usa desde el navegador del teléfono. No hay una app que descargar.',
      source: 'R1-B18',
      category: 'PRODUCTO',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'primero',
      question: '¿Qué hago primero?',
      answer: 'Creas tu cuenta, pones tu foto de perfil y entras a una sala a conversar. Personas y el chat privado vienen después.',
      source: 'D-15',
      category: 'CUENTA',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'foto_obligatoria',
      question: '¿Puedo usar Chactivo sin foto?',
      answer: 'No. La foto de perfil es obligatoria al crear la cuenta, y tu original queda privado.',
      source: 'D-04',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: true,
      cta: null,
    },
    {
      id: 'ambigua',
      question: '¿Y eso cómo va?',
      answer: 'No sé a qué te refieres. ¿Quieres que te cuente cómo funciona Chactivo, cómo es el chat o cómo funciona la privacidad de la foto?',
      source: 'R1-B23',
      category: 'FUERA_DE_TEMA',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
    {
      id: 'privacidad_terceros',
      question: '¿Comparten mis datos con otras empresas?',
      answer: 'No tengo esa información confirmada, así que no te la voy a inventar.',
      source: 'R1-B25',
      category: 'PRIVACIDAD',
      label: 'OWNER_APPROVED',
      requiresAccount: false,
      cta: null,
    },
```

**Tres decisiones mecánicas de este bloque, declaradas para que no se confundan con
aprobaciones de producto:**

1. **`cta: null` en las 17.** La política de CTA por intención (`NEXT_BEST_ACTION`)
   vive en el contrato de producto §5 y **no** se convierte en `cta` aquí. Convertirla
   sería una decisión nueva, y además `Assistant.tsx` ignora `suggestedAction` hoy.
   El único `cta` del corpus sigue siendo `registro → create_account`.
2. **`source`.** Cuando la respuesta deriva de una decisión, lleva su `D-xx`. Cuando no
   existe decisión (límites, comparaciones, soporte), lleva `R1-Bxx`, que exige añadir
   **8 miembros** a `AssistantAnswerSource` (§F.4). Atribuir esas a un `D-xx` sería
   falsificar procedencia.
3. **`requiresAccount`.** Campo descriptivo sin consumidor en runtime. Se aplica la
   convención existente —`true` si la respuesta describe una superficie que exige
   cuenta, `false` si describe el producto, una política o un límite—. Si MORADO
   discrepa, cambiarlo **no** altera ni un carácter de lo que se sirve.

---

### §F.3 · Las 14 entradas que **no** entran (`HELD`)

`B03` `soporte` · `B04` `normas` · `B09` `seguridad` · `B10` `bloqueo` ·
`B11` `reportar` · `B22` `esencias_uso` · `B24` `cuenta_recuperar`.

**No se crean sus ids, no se añaden sus textos y no se marcan como `COMING_SOON`.**
Cinco esperan una decisión de política o de canal; dos esperan una función
(`safety.block`, Esencias). Si alguna aparece en la KB, el parche está mal aplicado.

**`B19` tampoco crea entrada:** ver §F.6.

---

### §F.4 · Espacio de ids y tipos

`src/proposals/assistantContract.ts` — añadir al final de la unión `AssistantTopicId`
(aditivo; ningún miembro previo cambia):

```ts
  // R1 — corpus final del asistente (2026-10-29). Aditivo.
  | 'salas'
  | 'disponibles'
  | 'premium'
  | 'diferencia'
  | 'comparacion_grindr'
  | 'comparacion_tinder'
  | 'verificacion'
  | 'ciudad'
  | 'edad_minima'
  | 'movil'
  | 'primero'
  | 'foto_obligatoria'
  | 'ambigua'
  | 'privacidad_terceros'
```

`src/proposals/assistantKb.ts` — `ASSISTANT_TOPIC_IDS` debe listar los mismos 14. Si
se olvida, `validateAssistantKb` emite `INVALID_TOPIC` y la KB no es certificable: el
parche falla cerrado, que es lo correcto.

`AssistantAnswerSource` — añadir 8 miembros:

```ts
  | 'R1-B02' | 'R1-B12' | 'R1-B13' | 'R1-B14'
  | 'R1-B15' | 'R1-B18' | 'R1-B23' | 'R1-B25'
```

**Resumen exacto de ids:**

| Clase | Cuenta | Cuáles |
|---|---|---|
| IDs nuevos requeridos | **14** | los del bloque de arriba |
| IDs existentes reutilizados | **3** | `chat_privado`, `solicitudes`, `perfil` (existen en `AssistantTopicId` y no tenían entrada) |
| ID existente enrutado, sin entrada | **1** | `identidad` (`B19`) |
| IDs `HELD` que **NO** deben entrar | **7** | `soporte`, `normas`, `seguridad`, `bloqueo`, `reportar`, `esencias_uso`, `cuenta_recuperar` |

---

### §F.5 · Versión

**Subir `ASSISTANT_KB_VERSION` de `assistant-kb-v1` a `assistant-kb-v2`**
(`src/proposals/assistantContract.ts:18`). Sin el bump, `validateAssistantKb` no falla,
pero la versión servida miente sobre qué corpus respondió y la trazabilidad del
`kbVersion` en cada respuesta se pierde.

`ASSISTANT_RULESET_VERSION` **no** cambia: el rulebook es el mismo; el que cambia es el
contenido.

---

### §F.6 · `B19`: enrutado a `identidad`, sin duplicar

- **No** se crea entrada `humano`.
- El resolutor de temas del endpoint (lado MORADO) mapea a `identidad` las preguntas
  «¿Puedo hablar con una persona?», «¿Eres humano?» y «¿Eres una persona?».
- El corpus de evaluación debe incluir esas tres formulaciones afirmando
  `topic === 'identidad'` y `answer === ASSISTANT_IDENTITY_STATEMENT`.
- **Prohibido** en la implementación: copiar `D-14` bajo un id nuevo
  (`DUPLICATE_ANSWER`) o parafrasearlo (`D14_ALTERED`).

---

### §F.7 · Lo que NO se toca

| Pieza | Por qué |
|---|---|
| `ASSISTANT_KB_CHIPS` (8) y `ASSISTANT_TOPICS` (8) | `assistant-g3-kb.test.ts:77` y `g1.test.tsx:140` exigen exactamente 8 en el mismo orden. Las 17 entradas nuevas se alcanzan por texto libre, no por chip |
| `ASSISTANT_KB_REQUIRED_TOPICS` | los 15 temas obligatorios siguen presentes; ninguno se elimina |
| `src/contracts/**` y `capabilities.json` | el manifiesto mide el build V2, no el producto |
| `src/components/v2/Assistant.tsx` | `VISIBLE_TOPICS` filtra `opin` y `esencias`: correcto y sin cambios |

---

### §F.8 · Revalidación exigida (con baseline medido hoy)

```ts
import { validateAssistantKb, ASSISTANT_PROHIBITED_CLAIMS, normalizeAssistantText } from '@/proposals/assistantKb';
```

| # | Comprobación | Exigido | Baseline medido 2026-10-29 sobre las 43 respuestas |
|---|---|---|---|
| 1 | `duplicate answers` | **0** | **0** — medido con `normalizeAssistantText` |
| 2 | `forbidden claims` | **0** | **0** — medido con las 4 regex reales de `ASSISTANT_PROHIBITED_CLAIMS` |
| 3 | `minor CTA` | **0** | **0** en la rama de menores; ver la nota de abajo |
| 4 | `held entries served` | **0** | **no hay validador**: se comprueba por conteo (§F.3) |

Y además: `validateAssistantKb(ASSISTANT_KB).ok === true` con **0 issues**, y
`ASSISTANT_KB.entryCount === 35` (18 + 17).

**Nota obligatoria sobre el punto 3, o el chequeo miente.** Dos hechos medidos:

- `MINOR_CTA` **sólo corre para `id === 'menor'`** (`assistantKb.ts:433`), así que
  aplicado tal cual da 0 por vacuidad, no por corrección.
- La regex actual **no detecta** «crear una cuenta», «crea una cuenta», «abrir una
  cuenta» ni «únete» — comprobado contra la regex real.

Si se extiende el guard a todos los ids, **`A17` (`registro`) y `B20` (`primero`)**
disparan, y eso sería un falso positivo: son las dos respuestas que sí invitan al
registro, para mayores. La regla correcta es de **rama**, no de texto: un visitante que
declaró ser menor no puede recibir esas dos entradas. Eso exige además cerrar `D-FE-01`
(`Assistant.tsx:162` pinta «Crear cuenta» en el aviso de límite sin condición), que es
de frontend y este parche no toca.

**Estado de la comprobación 4:** no existe hoy ningún guard que impida servir una
entrada `HELD`, porque ninguna estaba en la KB. Con este parche tampoco lo hay —las
`HELD` simplemente no entran—, pero la comprobación queda como **verificación por
conteo**, no como validador. Declararlo así es la diferencia entre «cero held» y «cero
held porque nadie mira».

---

### §F.9 · Lo que este parche NO hace

- **No enciende el asistente.** Sigue `RUNTIME_NOT_CERTIFIED` y el adapter falla
  cerrado.
- **No implementa** `STATUS_CLAIM_PROHIBITED`, ni `nextAction`, ni el límite de turnos
  por sesión/IP: son piezas separadas de la tabla de verdad §5 y del handoff de backend.
- **No aplica** la enmienda de `D-01`, que menciona OPIN en presente: el sufijo
  `HIDDEN` lo compone el runtime, no el texto.

**STOP.**
