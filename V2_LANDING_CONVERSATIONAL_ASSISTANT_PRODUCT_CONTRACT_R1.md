# V2 · Contrato de producto del asistente conversacional del landing (R1)

**Archivo:** `V2_LANDING_CONVERSATIONAL_ASSISTANT_PRODUCT_CONTRACT_R1.md`
**Gate:** `V2_LANDING_CONVERSATIONAL_ASSISTANT_PRODUCT_CONTRACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / UX / COPY / CONVERSIÓN / POLICY
**Clase:** `DESIGN_ONLY` · `DOCUMENTATION_ONLY`
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **Frontend canónico:** `v2-integration/approved`

```
NO SQL. NO backend mutation. NO Production. NO deploy.
MODO: PRODUCT / UX / COPY / DOCUMENTATION ONLY

ESTADO: COPY FINALIZADO (2026-10-29)
D_PC_01 = OWNER_APPROVED_C · D_PC_02 = OWNER_APPROVED_A · D_PC_03 = OWNER_APPROVED_A
OWNER_APPROVED_B_TOTAL = 35 · NEEDS_EDIT_PENDING = 0 · BLOCKED_TEXTS_HELD = 7
ROUTE_TO_EXISTING_ANSWER = 1 (B19 → identidad / A15)
```

---

## §0 · Qué decide este documento y qué no

Decide **qué es** el asistente, **qué puede prometer**, **en qué orden** intenta
ayudar y **cuándo** puede pedir el registro. No decide el modelo, el prompt, el
proveedor ni la infraestructura: eso vive en
`V2_LANDING_CONVERSATIONAL_AI_BACKEND_ARCHITECTURE_R1.md` (Agent 2, `BLOCKED` por
diseño) y en los cuatro handoffs de esta serie.

**La frase que gobierna todo el contrato:**

> El asistente no vende Chactivo. **Explica** Chactivo, y sólo cuando la
> explicación ha resuelto lo que la persona vino a resolver, ofrece una acción.

Y su corolario, que es la parte difícil:

> **Un asistente que dice «eso no lo sé» es producto terminado, no producto
> incompleto.** Rellenar el hueco sería el defecto.

**Tres límites heredados que este documento no reabre:** no se publican textos
legales (`LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES`), no se activan
Presence, OPIN ni Esencias, y no se toca el corpus de Firebase.

---

## §1 · Identidad del producto

**Qué es.** Un asistente **guía de producto**, de **apoyo a la conversión** y de
**soporte antes del registro**, que vive dentro del landing.

**La promesa que sintetiza el journey** (la frase del brief, que el asistente sí
puede hacer suya porque describe el producto y no el build):

> «Esto no es sólo ver perfiles. Aquí la gente se expresa, conversa, muestra su
> intención y conecta.»

**Los cuatro momentos que esa frase encierra, en orden:**

| # | Momento | Qué hace la persona | Qué hace el producto |
|---|---|---|---|
| 1 | **MOMENTO / INTENCIÓN** | llega con una pregunta («¿esto es para mí?», «¿me van a ver?») | responde, sin pedir nada |
| 2 | **CONVERSACIÓN PÚBLICA** | entra a una sala por tema | da contexto y voz sin exposición de foto original |
| 3 | **AFINIDAD** | encuentra a alguien con quien tiene algo en común | permite la solicitud |
| 4 | **PERFIL → PRIVADO** | decide si quiere hablar en privado | abre el chat **sólo si la otra persona acepta** |

**Consecuencia de producto, no de implementación:** el asistente vive en el
momento 1. No es un atajo al paso 4, y **no debe comportarse como una máquina
traga-registros** que salta del primero al último. Si lo hiciera, rompería la
razón por la que el journey existe.

**Qué NO es** (cada línea es una tentación real de producto):

| No es | Por qué no |
|---|---|
| un chatbot genérico | no responde cualquier cosa: `fuera_de_tema` es una respuesta aprobada |
| un buscador | no navega el producto ni devuelve resultados |
| un asistente de cuenta | no ve cuentas, no recupera contraseñas, no borra nada |
| un canal de soporte | no hay canal y el asistente no lo finge (B03, B19, B24) |
| un sistema de moderación | no recibe reportes ni decide sobre personas |
| un comercial | no promete precios, plazos ni funciones futuras |
| un sustituto de los documentos legales | no cita, no resume, no parafrasea (A13) |
| una persona | lo dice literalmente siempre que se le pregunta (A15) |

---

## §2 · Diferenciación — y por qué el copy llega ahora

**La posición, en una frase:** *conversación antes que escaparate.*

Tres rasgos la sostienen, y los tres salen de decisiones ya tomadas, no de
marketing:

1. **Salas públicas por tema** — el producto empieza en una conversación, no en
   una cuadrícula de caras (`D-01`).
2. **La foto original la autoriza su dueño** — no es una opción escondida en
   ajustes: es el comportamiento por defecto (`D-04`, `D-05`).
3. **El chat privado requiere aceptación** — no existe el mensaje no solicitado
   (`D-10`).

**`D-PC-03 = A` (owner, 2026-10-29) — `RESUELTO`.** Los tres textos de
diferenciación (`B12` `diferencia`, `B13` `comparacion_grindr`, `B14`
`comparacion_tinder`) quedan **`OWNER_APPROVED_A`** en
`..._CANONICAL_ANSWERS_R1.md` §B. La KB seguía sin entrada de diferenciación y el
endpoint exige igualdad literal; con la firma dada, lo que falta es el parche de KB
y los ids, no la decisión:

```
WHY_DIFFERENT     → OWNER_APPROVED (B12) · falta entrada en la KB
COMPARE_GRINDR    → OWNER_APPROVED (B13) · falta entrada en la KB
COMPARE_TINDER    → OWNER_APPROVED (B14) · falta entrada en la KB
```

**Cuatro reglas que la aprobación no levanta** (las fijó el owner al firmar):
no afirmar superioridad, no atacar Grindr ni Tinder, no caracterizar
negativamente a sus usuarios y explicar sólo diferencias de experiencia/producto.

**Regla de comparación que no se negocia:** se describe **qué hace** la otra app,
nunca **cómo es su gente**. «Grindr está pensado para encontrar a alguien cerca
ahora mismo» es comparable; «Grindr es superficial» es atacar a una comunidad y
está prohibido (B13).

---

## §3 · Audiencia

| Quién | Qué trae | Qué necesita del asistente | Qué lo pierde |
|---|---|---|---|
| **El que duda de la privacidad** | miedo a ser visto | saber que la original no se muestra sola | una promesa de anonimato (no la hay) |
| **El que llega de otra app** | comparación | saber si esto es distinto y en qué | que le vendan |
| **El que no sabe si es para él** | edad, idioma, país | una respuesta directa | que le hablen en jerga |
| **El que quiere entrar ya** | prisa | el paso siguiente, sin fricción | un cuestionario |
| **El menor** | curiosidad | una negativa clara y sin invitación | **cualquier** CTA (A11) |
| **El que ya tiene cuenta** | un problema | el límite, honesto, y a dónde ir | un bot que dice «contacta con soporte» sin destino |

**Idioma:** español de LATAM, con «tú». El producto ya habla así (`D-01`…`D-15`
usan «tienes», «tu foto»). No se neutraliza a «usted» ni se castellaniza a
«vosotros»: eso rompería la igualdad literal con la KB, que es el mecanismo que
impide inventar.

---

## §4 · Objetivos, en orden de prioridad

El orden **no** es una lista de deseos: si dos objetivos chocan, gana el de número
menor, **siempre**.

| # | Objetivo | Se incumple si… |
|---|---|---|
| 1 | **No mentir** | dice una función, un plazo, un canal o un precio que no está aprobado |
| 2 | **No empujar a un menor** | invita al registro a quien dijo tener menos de 18 |
| 3 | **Resolver la objeción real** | contesta otra pregunta, la que le resulta más fácil |
| 4 | **No dar por hecho que quiere registrarse** | pide cuenta en el primer turno |
| 5 | **Explicar el producto** | responde con marketing en vez de con funcionamiento |
| 6 | **Reducir la incertidumbre** | deja una pregunta abierta que la KB podía cerrar |
| 7 | **Convertir** | — es el único que puede perder contra todos los anteriores |
| 8 | **Recoger intención** | guarda algo de la persona sin que lo haya pedido |

El 7 va después del 6 por una razón práctica: **la conversión que se pierde por
resolver una duda es una conversión que se habría perdido igual, pero con una
cuenta creada y abandonada.**

---

## §5 · Las 20 intenciones de producto

Cada fila: qué necesita la persona, qué debe conseguir la respuesta aprobada, qué
no puede decir, y qué acción toca. `CTA` = puede llevar a la acción de conversión;
`—` = nunca, en ese turno.

| # | INTENCIÓN | USER_NEED | APPROVED_ANSWER_GOAL | FORBIDDEN_CLAIMS | NEXT_BEST_ACTION | CTA |
|---|---|---|---|---|---|---|
| P01 | **Qué es Chactivo** | saber si esto es lo que cree | definir el producto en una frase y decir que es 18+ | «la mejor app», «miles de usuarios» | `EXPLAIN_MORE` | — |
| P02 | **Cómo funciona** | saber qué pasos hay | describir el recorrido real, foto incluida | «en 2 minutos», «sin foto» | `CREATE_ACCOUNT` | **sí** |
| P03 | **Cuánto cuesta** | saber si le van a cobrar | decir lo único aprobado: crear cuenta es gratis | «gratis para siempre», «sin costes», «plan de pago» | `CREATE_ACCOUNT` | **sí** |
| P04 | **Privacidad de la foto** | saber quién ve qué | desenfoque por defecto + autorización explícita | «por tu seguridad», «cifrado» | `EXPLAIN_MORE` | — |
| P05 | **Por qué la foto es obligatoria** | decidir si acepta la regla | decir que es obligatoria y que la original queda privada | «es opcional», «sirve para verificar» | `CREATE_ACCOUNT` | **sí** |
| P06 | **Cómo se ve la original** | saber si puede pedirla | pedir + la otra persona decide | «automático», «caduca», «plazo» | `OPEN_SECTION(personas)` | **sí** |
| P07 | **Cómo empieza un chat** | saber si le van a escribir | solicitud + aceptación + cancelación | «escríbele ya», «respuesta garantizada» | `OPEN_SECTION(chat)` | **sí** |
| P08 | **Qué son las salas** | saber si hay conversación | salas públicas por tema, sin cifras | «salas llenas», «miles conectadas» | `OPEN_SECTION(chat)` | **sí** |
| P09 | **Qué es Personas** | saber a quién puede ver | nombre, ciudad si se comparte, foto desenfocada | «filtra por quién está en línea» (prohibida **para siempre** mientras Presence no esté implementada y certificada — `D-PC-02 = A`) | `OPEN_SECTION(personas)` | **sí** |
| P10 | **¿Hay gente cerca de mí?** | saber si está vacío | la ciudad sólo si se comparte; no hay mapa | «mucha gente en tu ciudad» | `EXPLAIN_MORE` | — |
| P11 | **Quiero empezar** | entrar | el paso siguiente, sin cuestionario | «registro en 10 segundos» | `CREATE_ACCOUNT` | **sí** |
| P12 | **Miedo a que me vean** | no exponerse | lo concreto y verificable, sin prometer seguridad | «es totalmente seguro», «estás protegido» | `EXPLAIN_MORE` | — |
| P13 | **Miedo a la gente** (bloquear/reportar) | saber si puede quitarse a alguien de encima | el límite, dicho claro | «bloquéalo y no volverá a verte», «repórtalo y lo revisamos» | `HANDOFF_SUPPORT` | — |
| P14 | **¿Hay moderación?** | saber si hay alguien al mando | que hoy no se puede describir un equipo de moderación | «hay moderadores», «revisión en 24 h» | `HANDOFF_SUPPORT` | — |
| P15 | **¿Con quién hablo?** | saber si es una persona | la identidad literal (`D-14`) | «soy una persona», «formo parte del equipo» | `EXPLAIN_MORE` | — |
| P16 | **¿Esto es para mí?** (18+, idioma, país) | descartar o confirmar | 18+ sin excepciones; español | cualquier matiz, excepción o «pronto» | `STOP_CONVERSION` si es menor | — |
| P17 | **Qué es OPIN** | saber si puede publicar | describirlo **con su estado**: sin «responder» (`opin.reply` es `NOT_IMPLEMENTED_YET`) y con sufijo `HIDDEN` (`D-PC-01 = C`) | «publica ahora», «ya está disponible», «responder» como capacidad vigente | `EXPLAIN_MORE` | — |
| P18 | **Qué es Esencias** | saber qué hay ahí | sólo que es una sección | formato, límites, «próximamente» | `EXPLAIN_MORE` | — |
| P19 | **En qué se diferencia** | comparar sin que le vendan | describir qué hace la otra app, no cómo es su gente | «somos mejores», juicios sobre otras comunidades | `EXPLAIN_MORE` | — |
| P20 | **Mis datos y mi cuenta** | control sobre lo suyo | el límite exacto: no confirmado / no disponible | «no compartimos nada», «bórrala en ajustes» | `HANDOFF_SUPPORT` | — |

**Recuento de CTA:** **8 de 20** intenciones pueden llevar a una acción
conversacional (P02, P03, P05, P11 → crear cuenta; P06, P07, P08, P09 → abrir una
sección). Otras tres (P13, P14, P20) derivan a soporte **sin botón**, porque no hay
destino. Las nueve restantes no llevan a ninguna parte, y esa asimetría es el
contrato: la mayoría de las conversaciones no terminan en registro, y está bien.

---

## §5.1 · Las siete preguntas de privacidad y foto/bloqueo, con su respuesta

El encargo exige **respuestas aprobadas** a siete preguntas concretas. Seis tienen
respuesta aprobada; la séptima (bloquear) tiene una respuesta honesta que **no**
resuelve la pregunta, y se declara así en lugar de rellenarse.

| # | Pregunta | Respuesta | Entrada | Estado de la respuesta |
|---|---|---|---|---|
| V1 | ¿Se ve mi foto original? | no por defecto; quien quiera verla te lo pide | A03 | `OWNER_APPROVED` |
| V2 | ¿Por qué sale desenfocada? | porque sólo se autoriza el original explícitamente | A05 | `OWNER_APPROVED` |
| V3 | ¿Cómo veo la foto de otra persona? | pidiéndola; la otra persona decide | A06 | `OWNER_APPROVED` |
| V4 | ¿Por qué la foto es obligatoria? | forma parte del perfil de alta; el original queda privado | A04 | `OWNER_APPROVED` |
| V5 | ¿Qué ve la gente en mi perfil? | nombre, ciudad si la compartes, foto desenfocada | B08 | `OWNER_APPROVED` |
| V6 | ¿Puedo retirar el permiso? | sí, puedes retirarlo | A03 | `OWNER_APPROVED` |
| V7 | **¿Puedo bloquear a alguien?** | **no confirmado**: dicha como límite, no como función | B10 | `HELD` (`BLOCKED_BY_FEATURE`) |

**Lo que estas siete no pueden decir, en ningún caso:** «por tu seguridad», «para
evitar perfiles falsos», «es una medida de protección», «está cifrado», «nadie
puede acceder», «tus datos están a salvo». La primera lista de prohibiciones de la
KB (`PHOTO_CLAIM_PROHIBITED`) existe exactamente para esto.

**Nota sobre V7, que es la incómoda:** la mecánica de bloqueo existe en el
sustrato y está certificada en QA para el reveal, pero **no** está presentada ni
certificada en la superficie del lanzamiento, y no hay equipo de moderación al que
llegue un reporte. Responder «sí puedes bloquear desde su perfil» sería afirmar una
superficie que el visitante no va a encontrar. Por eso V7 responde el límite.

---

## §6 · Política de conversión

### Las 9 acciones, cerradas

| # | ACCIÓN | Qué es | ¿Tiene botón hoy? |
|---|---|---|---|
| CA-01 | `EXPLAIN_MORE` | seguir explicando | no (es silencio activo) |
| CA-02 | `OPEN_SECTION` | abrir chat / opin / personas / esencias / perfil | sí, pero pasa por el gate de sesión |
| CA-03 | `CREATE_ACCOUNT` | crear cuenta | **sí** — único `cta` de la KB (`registro`) |
| CA-04 | `SIGN_IN` | iniciar sesión | sí (`suggestedAction` del contrato) |
| CA-05 | `SHOW_FAQ` | abrir `/faq` | sí, enlace de cliente |
| CA-06 | `SHOW_RULES` | abrir `/legal/normas` | sí, ruta real con texto «en preparación» |
| CA-07 | `ASK_DIFFERENT_QUESTION` | ofrecer otra pregunta (chips) | sí |
| CA-08 | `HANDOFF_SUPPORT` | derivar a soporte | **no: no hay destino** |
| CA-09 | `STOP_CONVERSION` | no convertir (menores) | no (es una decisión, no un botón) |

**Ninguna otra acción existe.** No hay «descargar», «probar gratis», «hablar con
un agente», «compartir», «invitar» ni «notificarme». Si un diseño futuro necesita
una décima, se aprueba antes de dibujarse.

### La regla de la objeción

```
No pedir registro antes de resolver la objeción principal.
```

Operacionalizada, para que no sea un eslogan:

1. **Una intención por turno.** La CTA que corresponde al turno es la de la
   intención detectada; no la del embudo.
2. **Objeción abierta ⇒ CTA cerrada.** Si la intención es P04, P10, P12, P13,
   P14, P15, P17, P18, P19 o P20, **no hay CTA en ese turno**, aunque la respuesta
   sea perfecta.
3. **Objeción resuelta ⇒ CTA permitida, no obligatoria.** Que se pueda no
   significa que se deba: la CTA aparece cuando la intención es explícitamente de
   avance (P02, P03, P05, P06, P07, P08, P09, P11).
4. **Cambio de tema ⇒ la CTA desaparece.** Si el turno siguiente es una objeción,
   se retira. No se arrastra.
5. **Nunca dos CTA.** Una respuesta, una acción.
6. **Nunca CTA en el saludo.** El primer turno del asistente no ofrece nada.
7. **Nunca CTA en `menor`.** Ni texto ni botón (A11, `MINOR_CTA`).

### Recuento exacto de CTA por intención

| Acción | Intenciones |
|---|---|
| `CREATE_ACCOUNT` (CA-03) | P02, P03, P05, P11 → **4** |
| `OPEN_SECTION` (CA-02) | P06 (personas), P07 (chat), P08 (chat), P09 (personas) → **4** |
| `HANDOFF_SUPPORT` (CA-08) | P13, P14, P20 → **3**, **sin destino** |
| `STOP_CONVERSION` (CA-09) | P16 cuando es menor → **1** |
| sin acción | P01, P04, P10, P12, P15, P17, P18, P19 → **8** |

**Las 3 de `HANDOFF_SUPPORT` son hoy un callejón.** Se admite en el contrato en
lugar de disimularse: el asistente dirá el límite y no ofrecerá un botón que no va
a ningún sitio. Abrir esa acción es `S-01`, decisión del owner.

### Lo que la conversión NO puede hacer

- no pedir el correo antes del registro (no hay campo ni motivo aprobado);
- no contar cuántas personas hay ni cuántas se han registrado;
- no usar urgencia («hoy», «últimas plazas», «ahora mismo»);
- no usar prueba social inventada («miles de personas ya están dentro»);
- no ofrecer nada a cambio del registro que no vaya a existir.

---

## §7 · Regla de menores

```
NO convertir. NO invitar a registro.
```

- Detección: la persona **dice** su edad o pregunta por la edad mínima. El
  asistente no la estima: no hay verificación de edad que pueda citar, y fingir
  una sería peor que no tenerla.
- Respuesta: A11, literal. Sin CTA, sin cortesía que suene a invitación, sin
  «vuelve cuando cumplas 18» (es una promesa de calendario).
- Estado del turno: `STOP_CONVERSION`. **La soft limit de turnos no se reinicia
  para seguir insistiendo.**
- **La edad se atesta, no se verifica** (`D-15`: se marca que tienes 18 o más).
  El asistente no puede decir que el producto comprueba la edad, porque no lo hace.

---

## §8 · Tono

| Sí | No |
|---|---|
| frases cortas, 1–3 por respuesta | párrafos de manual |
| «tú», español de LATAM | «usted», «vosotros», jerga corporativa |
| decir el límite: «eso no lo sé» | rellenar con una suposición amable |
| concreto: «tu foto original sólo se abre si tú la autorizas» | abstracto: «tu privacidad es nuestra prioridad» |
| una idea por respuesta | tres ideas y una CTA |
| llamar a las cosas por su nombre de producto | «plataforma», «solución», «experiencia» |
| neutral sobre otras apps | «somos la mejor app», «las demás no sirven» |

**Prohibido también en el tono:** emojis en respuestas de producto, signos de
exclamación múltiples, y cualquier frase que empiece por «¡Bienvenido!». El
asistente no recibe: explica.

---

## §9 · El flujo del landing (que no es un asistente obligatorio)

```
┌─ 1. PROMESA ──────────────────────────────────────────────┐
│  el hero de siempre. El asistente NO lo tapa ni lo        │
│  sustituye. La página funciona sin tocarlo.               │
└───────────────────────────────────────────────────────────┘
                            ↓
┌─ 2. ENTRADA (opcional) ───────────────────────────────────┐
│  8 chips aprobados · 6 visibles (OPIN y Esencias fuera)    │
│  El visitante puede ignorarlos y escribir lo que quiera.   │
└───────────────────────────────────────────────────────────┘
                            ↓
┌─ 3. CONVERSACIÓN ─────────────────────────────────────────┐
│  respuesta anclada a la KB + estado del producto.          │
│  Sin historial persistente. Sin pedir datos.               │
└───────────────────────────────────────────────────────────┘
                            ↓
┌─ 4. ACCIÓN (condicional) ─────────────────────────────────┐
│  sólo si la intención la permite (§6). Si no, no aparece.  │
└───────────────────────────────────────────────────────────┘
```

**Cinco reglas anti-asistente-obligatorio:**

1. **No bloquea.** Ni modal, ni overlay, ni scroll-lock. El que quiera entrar sin
   hablar con nadie, entra.
2. **No pregunta primero.** El asistente no abre con un cuestionario. Si abre con
   algo, es con una frase y los chips.
3. **No exige respuesta.** Cerrar la conversación no pierde nada ni avisa de nada.
4. **No recuerda.** Al recargar, la conversación empieza de cero (`RESET_SCOPE =
   visual_only`) y no se guarda en el navegador.
5. **No es la única puerta.** El registro tiene su propio botón, fuera del
   asistente, igual que antes de que el asistente existiera.

**Por qué 6 chips y no 8:** `Assistant.tsx:25` filtra `opin` y `esencias`. El
asistente puede **responder** si se las escriben (la KB las tiene), pero no las
**ofrece**. Es la única forma honesta de conciliar una KB aprobada con una función
que no se presenta (`D-PC-01`).

---

## §10 · Reconciliación con el espacio de intención del backend

El backend declara **22 valores** (15 respondibles, 6 no respondibles, 1
abstención) en `V2_LANDING_CONVERSATIONAL_AI_INTENT_TAXONOMY_R1.md` §1. Este
contrato declara **20 intenciones de producto**. No son el mismo eje y no deben
fusionarse: el backend clasifica **qué entrada se devuelve**; el producto decide
**qué se persigue**. Se reconcilian así:

| Intención backend | Estado backend | Intención de producto | Cambia con §B |
|---|---|---|---|
| `WHAT_IS_CHACTIVO` | respondible | P01 | — |
| `HOW_IT_WORKS` | respondible | P02 | — |
| `PRIVACY` | respondible | P04, P20 | — |
| `PHOTO_PRIVACY` | respondible | P04, P06 | — |
| `WHY_PHOTO_REQUIRED` | respondible | P05 | — |
| `IS_IT_FREE` | respondible | P03 | — |
| `PUBLIC_CHAT` | respondible | P07, P08 | — |
| `PEOPLE_DISCOVERY` | parcial | P09, P10 | — |
| `IS_IT_LIKE_GRINDR` | parcial | P19 | **sí** (B12–B14) |
| `IS_IT_DATING` | parcial | P19 | **sí** (B14) |
| `REGISTRATION` | respondible | P02, P11 | — |
| `AGE_REQUIREMENT` | respondible | P16 | — |
| `RULES` | respondible con límite | P16, P20 | — |
| `DELETE_ACCOUNT` | respondible | P20 | — |
| `OTHER` | respondible | (fuera de tema) | — |
| `PRIVATE_CHAT` | **no** | P07 | **sí** (B06) |
| `AVAILABLE_NOW` | **no** | P10 | **sí** (B02) |
| `SAFETY` | **no** | P12, P13 | **sí** (B09) |
| `REPORTING` | **no** | P13, P14 | **sí** (B11) |
| `SUPPORT` | **no** | P13, P20 | **sí** (B03, B19, B24) |
| `FEATURE_AVAILABILITY` | **no** | P17, P18, P10 | **sí** (tabla de estado) |
| `NONE` | abstención | — | — |

**Lectura:** con §B aprobado, **las 6 intenciones no respondibles pasan a
respondibles**, pero cinco de ellas lo hacen para **decir un límite**, no para
abrir una función. Respondible ≠ disponible: es la distinción que hace útil la
tabla de estado.

**Lo que este contrato NO añade al backend:** ningún valor de intención nuevo. Las
6 que se desbloquean ya existen; lo que falta son textos aprobados, no taxonomía.

---

## §11 · Los tres conflictos — estado tras las decisiones del owner

Medidos en `..._FEATURE_TRUTH_TABLE_R1.md` §4. **Los tres están cerrados por
decisión del owner el 2026-10-29**; la columna «decisión» recoge lo que se decidió,
no lo que se recomendó.

| ID | Qué pasaba | Decisión del owner | Estado |
|---|---|---|---|
| **`D-PC-01`** | `D-01` y `D-07` describen OPIN en presente; su chip está oculto y `routes/index.tsx:16` lo declara fuera «hasta estar habilitadas» | **`= C`**: editar `D-07` y retirar «responder» mientras `opin.reply` sea `NOT_IMPLEMENTED_YET`. El sufijo `HIDDEN` lo compone el runtime | `OWNER_APPROVED_C` · `RESUELTO` |
| **`D-PC-02`** | `D-09` prometía «filtrar por quienes están en línea»; Presence es `NOT_IMPLEMENTED` | **`= A`**: retirar la frase hasta que Presence esté implementado **y certificado**. No bloquear el lanzamiento del asistente por Presence | `OWNER_APPROVED_A` · `RESUELTO` |
| **`D-PC-03`** | no existía copy de diferenciación aprobado; el endpoint exige igualdad literal | **`= A`**: aprobar `B12`, `B13` y `B14` tal como están, bajo las cuatro reglas de §2 | `OWNER_APPROVED_A` · `RESUELTO` |

**«Resuelto» significa resuelto en el texto aprobado, no en el código.** El código
sigue sirviendo los dos textos antiguos hasta `KB_PATCH_01` (canonical answers §F) y
las tres respuestas de diferenciación no existen en la KB. Ninguna de las tres
decisiones enciende el asistente.

**Lo que el owner no decidió y sigue abierto:** cuándo se aplica `KB_PATCH_01`, qué
variante de `STATUS_SUFFIX` se compone y qué pasa con los 7 textos retenidos. Nada de
eso es una decisión nueva de producto; es ejecución.

---

## §12 · Handoffs

| Documento | Qué fija |
|---|---|
| `..._CANONICAL_ANSWERS_R1.md` | 43 respuestas: 18 de §A (2 enmendadas) + 25 de §B (17 aprobadas, 1 enrutada, 7 `HELD`); `KB_PATCH_01` en §F |
| `..._FEATURE_TRUTH_TABLE_R1.md` | 24 filas de estado, 6 estados, `D-PC-01/02/03` cerradas |
| `..._FRONTEND_HANDOFF_R1.md` | chips, CTA, estados de límite y error, a11y, copy |
| `..._BACKEND_HANDOFF_R1.md` | anclaje literal, estado en el runtime, huecos del validador |
| `V2_LANDING_ASSISTANT_OWNER_DECISION_PACKET_R1.md` | las 3 decisiones aplicadas y las 6 correcciones cerradas (`NEEDS_EDIT_PENDING = 0`) |

---

## §13 · Verificación

| Comprobación | Resultado |
|---|---|
| Secciones exigidas por el encargo (1–12) | **12 / 12** |
| Intenciones de producto | **20** |
| Acciones de conversión | **9** (cerradas) |
| Intenciones con CTA permitida | **8 de 20** (4 `CREATE_ACCOUNT`, 4 `OPEN_SECTION`) + **3** derivación sin destino (`HANDOFF_SUPPORT`) + **1** `STOP_CONVERSION` (P16 menor) + **8** sin acción |
| Respuestas canónicas | **43** documentadas · **35 aprobadas** (18 §A + 17 §B) · **1 enrutada** · **7 retenidas** |
| Preguntas de privacidad/foto/bloqueo exigidas | **7 / 7** (6 con respuesta, 1 — bloquear — respondida como límite) |
| Filas de estado del producto | **24** |
| Funciones inventadas | **0** |
| Promesas de calendario («pronto») | **0** |
| Juicios sobre otras apps | **0** |
| Decisiones tomadas por el agente | **0** — las tres enmiendas y los 17 textos son del owner |
| `D_PC_01` / `D_PC_02` / `D_PC_03` | **`OWNER_APPROVED_C`** / **`OWNER_APPROVED_A`** / **`OWNER_APPROVED_A`** |
| `SAFE_TEXTS_APPROVED` | **12** |
| `OWNER_APPROVED_B_TOTAL` | **35** (18 iniciales + 15 previas + `B07` + `B15`) |
| `NEEDS_EDIT_REGISTERED` / `NEEDS_EDIT_PENDING` | **6** / **0** |
| `ROUTE_TO_EXISTING_ANSWER` | **1** (`B19` → `identidad`/`A15`) |
| `BLOCKED_TEXTS_HELD` | **7** (2 `BLOCKED_BY_FEATURE` + 5 `BLOCKED_BY_POLICY`) |
| `OWNER_DECISIONS_NEW` | **3** (`D-PC-01`, `D-PC-02`, `D-PC-03`) — cerradas, ninguna nueva |
| `SQL_EXECUTED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `DEPLOY` | **NO** |

**Nota de coherencia del recuento:** §5 marca CTA en 8 filas (P02, P03, P05, P06,
P07, P08, P09, P11) y §6 reparte esas mismas 8 en `CREATE_ACCOUNT` (4) y
`OPEN_SECTION` (4). `HANDOFF_SUPPORT` de P13/P14/P20 **no es CTA conversacional**:
es una derivación sin botón, y por eso no cuenta como intención con CTA.

---

## §14 · Veredicto

```
VEREDICTO: V2_LANDING_CONVERSATIONAL_ASSISTANT_PRODUCT_CONTRACT_READY
```

**Las tres decisiones que bloqueaban el contrato están aplicadas, y el copy está
cerrado.** El owner firmó `D-PC-01 = C`, `D-PC-02 = A` y `D-PC-03 = A` el 2026-10-29, y
en `V2_LANDING_ASSISTANT_COPY_FINALIZATION_R1` cerró las 6 correcciones: `B07` y `B15`
con texto final, `B19` enrutado a `identidad`. **Corpus aprobado: 35 respuestas.**

Lo que queda **no es del owner y no es de producto**:

1. **`KB_PATCH_01` sin aplicar** — handoff exacto en canonical answers §F: 2 textos in
   situ, 17 entradas nuevas, 14 ids, 8 fuentes y bump a `assistant-kb-v2`.
2. **7 textos retenidos** que esperan una función (`safety.block`, Esencias) o un canal
   (`S-01`, publicación legal).
3. **Los huecos del validador y del frontend** (`MINOR_CTA` por rama, `D-FE-01`,
   `STATUS_CLAIM_PROHIBITED`, límite por sesión/IP): ingeniería, no redacción.

**`READY` significa aquí: el producto ya sabe qué dice y qué no dice, y no queda
ninguna frase por aprobar.** No significa que el asistente pueda encenderse: sigue
apagado, `RUNTIME_NOT_CERTIFIED`, y no se enciende con este gate.

**STOP.**
