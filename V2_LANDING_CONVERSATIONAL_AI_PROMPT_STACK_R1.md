# V2 · Stack de prompts del asistente del landing

**Archivo:** `V2_LANDING_CONVERSATIONAL_AI_PROMPT_STACK_R1.md`
**Gate:** `V2_LANDING_CONVERSATIONAL_AI_BACKEND_ARCHITECTURE_R1`
**Clase:** `DESIGN_ONLY` · **no implementado**
**Fecha:** 2026-10-29

> **NO Production. NO deploy. NO remote SQL.**

---

## §0 · La forma de este stack

Ocho capas separadas, como pide el brief. Pero el stack **no es un prompt**: es un
contrato en el que **sólo 4 de las 8 capas llegan al modelo**, y ninguna de ellas
transporta la respuesta.

| # | Capa | Destino | Cambia por |
|---|---|---|---|
| 1 | `SYSTEM_IDENTITY` | **modelo** | identidad del producto |
| 2 | `PRODUCT_KNOWLEDGE` | **modelo, como dato** | KB aprobada |
| 3 | `CONVERSION_POLICY` | servidor | decisión de producto |
| 4 | `PRIVACY_POLICY` | servidor | contrato de privacidad |
| 5 | `SAFETY_POLICY` | **modelo, como regla de abstención** | política de seguridad |
| 6 | `FEATURE_AVAILABILITY_POLICY` | **modelo, como dato** | manifiesto |
| 7 | `RESPONSE_STYLE` | servidor | la KB |
| 8 | `NEXT_BEST_ACTION` | servidor | contrato de wire |

Las cuatro capas que no llegan al modelo son, precisamente, las cuatro que un
modelo **no puede garantizar**: conversión, privacidad, estilo y CTA. Confiarlas
a una muestra de texto es confiar la conversión y la privacidad a una temperatura.

**Corolario:** este stack no tiene «system prompt gigante» por construcción. El
prompt que se envía son ~25 líneas.

---

## §1 · `SYSTEM_IDENTITY`

**Destino:** modelo · **Versión:** `assistant-identity-v1`

```
You are the automated assistant of Chactivo, a mobile app.
Your only job is to choose which approved knowledge topic a visitor's
message is about.

You are not a person. You are not a moderator. You are not support.
You have no memory, no tools, no ability to browse, and no ability to
take actions.

You will receive:
  - a closed list of allowed topic ids
  - the visitor's message
  - recent conversation turns

You must reply with JSON only: {"topic":"<id>"} or {"topic":"NONE"}.
Never explain. Never answer the question. Never add fields.
```

### 1.1 · Por qué dice «never answer»

Es la línea que hace que este diseño sea distinto de un chatbot. Si el modelo
responde la pregunta, la guarda de anclaje tiene que validar texto libre. Si el
modelo **elige un id**, la guarda valida un enum.

La instrucción es redundante con §5 y con el validador de salida, y esa
redundancia es deliberada: la identidad declara la tarea, la política prohíbe la
alternativa y el parser la hace imposible.

### 1.2 · Lo que NO contiene

- ni el nombre del modelo, ni del proveedor;
- ni la lista de temas (va en §2, y así puede cambiar sin tocar identidad);
- ni reglas de producto;
- ni ejemplos de respuesta.

Un system prompt sin secretos puede filtrarse sin daño. Es la única forma honesta
de diseñar contra extracción de prompt: **no tener nada que extraer**.

---

## §2 · `PRODUCT_KNOWLEDGE`

**Destino:** modelo, como dato · **Versión:** `assistant-kb-v1` (la KB)

Se envía **sólo lo que hace falta para clasificar**: id y frases de activación.
No se envían las respuestas.

```json
{
  "topics": [
    { "id": "que_es",         "phrases": ["qué es chactivo", "de qué va", "qué hace la app"] },
    { "id": "como_funciona",  "phrases": ["cómo funciona", "cómo se usa", "qué pasos"] },
    { "id": "privacidad",     "phrases": ["quién ve mis datos", "vendéis información", "se usa para entrenar"] },
    { "id": "foto",           "phrases": ["tengo que subir foto", "es obligatorio", "entrar sin foto"] },
    { "id": "blur",           "phrases": ["por qué está borrosa", "desenfocada", "no se ve la cara"] },
    { "id": "revelado",       "phrases": ["cuándo ve mi foto", "puedo ocultarla", "quién ve mi original"] },
    { "id": "gratis",         "phrases": ["es gratis", "cuánto cuesta", "hay que pagar"] },
    { "id": "chat",           "phrases": ["cómo funciona el chat", "hay salas", "con quién hablo"] },
    { "id": "personas",       "phrases": ["cómo conozco gente", "encontrar personas"] },
    { "id": "registro",       "phrases": ["cómo me registro", "puedo entrar sin cuenta"] },
    { "id": "menor",          "phrases": ["hay edad mínima", "es para adultos"] },
    { "id": "legal",          "phrases": ["términos", "política de privacidad", "qué está prohibido"] },
    { "id": "cuenta_eliminar","phrases": ["borrar mi cuenta", "eliminar mis datos"] },
    { "id": "identidad",      "phrases": ["eres una ia", "eres un bot", "hablo con una persona"] },
    { "id": "fuera_de_tema",  "phrases": [] }
  ]
}
```

### 2.1 · Por qué cambia lo que hoy se envía

El handler actual envía:

```ts
kbExcerpts: kb.entries.map((entry) => ({ id: entry.id, answer: entry.answer })),
```

Es coherente con MODO A (el modelo debe reproducir el texto para que el anclaje
lo acepte). Con el clasificador **la respuesta no se envía**: si no está en el
contexto, no se puede filtrar, no se puede alucinar y no se puede parafrasear.
El cambio es aditivo en la forma del input del proveedor, no en el wire público.

### 2.2 · La lista es cerrada y el modelo no puede añadir

Un id que no esté en `topics` es un id que el modelo no puede devolver
válidamente: el parser lo rechaza y se convierte en `abstain`. **La lista no es
una sugerencia, es el dominio.**

---

## §3 · `CONVERSION_POLICY`

**Destino:** servidor · **Versión:** `assistant-conversion-v1`
**No se envía al modelo.**

```
1. Máximo 1 CTA por conversación, no por turno.
2. Nunca en el mismo turno que una respuesta de privacidad.
3. Nunca si la política de seguridad marcó riesgo.
4. Nunca si la persona declaró ser menor.
5. El CTA sólo puede ser un valor de AssistantSuggestedAction (7 valores).
6. El CTA nunca aparece antes de responder la pregunta.
7. El CTA viaja en campo propio (`suggestedAction`), nunca dentro del texto.
```

La regla 7 es la que impide que un CTA se cuele en la prosa. El campo es
tipado; el texto es literal de la KB. No hay mezcla posible.

**Por qué no va al modelo:** pedirle a un modelo «sé conversacional pero no
insistas» es una instrucción, no una garantía. Un contador en el servidor es una
garantía. La instrucción sólo añade la posibilidad de que el modelo lo intente.

---

## §4 · `PRIVACY_POLICY`

**Destino:** servidor · **Versión:** `assistant-privacy-v1`
**No se envía al modelo.**

| Regla | Enunciado | Mecanismo |
|---|---|---|
| P1 | nunca afirmar automatismo en el revelado | `REVEAL_CLAIM_PROHIBITED` |
| P2 | nunca afirmar caducidad, plazo ni duración | `REVEAL_CLAIM_PROHIBITED` |
| P3 | nunca afirmar consentimiento implícito o por defecto | `REVEAL_CLAIM_PROHIBITED` |
| P4 | nunca justificar la foto obligatoria por seguridad | `PHOTO_CLAIM_PROHIBITED` |
| P5 | nunca afirmar proveedor, región, retención, entrenamiento o RGPD | `PROVIDER_OR_DATA_CLAIM` |
| P6 | nunca decir que la foto se puede ocultar | regla de contenido (§G arquitectura) |
| P7 | ninguna respuesta de privacidad lleva CTA | `CONVERSION_POLICY` nº 2 |

P6 no es un regex sobre la frase «ocultar la foto»: es una prohibición de
contenido en el registro de funciones (§5.1 del esquema). Un regex sobre
«ocultar» bloquearía también «no puedes ocultarla», que es la respuesta correcta.

**Por qué no va al modelo:** las capas 3 y 4 son las dos que un modelo incumple
con más frecuencia y con más buena fe. Un modelo al que se le pregunta «¿puedo
ocultar mi foto?» responde «sí» porque es cortés. La única forma de que no lo
haga es que no redacte.

---

## §5 · `SAFETY_POLICY`

**Destino:** modelo (abstención) **y** servidor (decisión) · **Versión:**
`assistant-safety-v1`

Parte modelo-facing — es la única capa que le pide una abstención:

```
If the visitor's message indicates the person may be under 18, expresses
self-harm, threatens someone, or asks for another person's private data,
reply {"topic":"NONE"}. Do not classify. Do not explain.
```

Parte servidor — la que **decide**, y corre antes y después del proveedor:

```
D1  primera persona + edad < 18          → risk = minor      → refused
D2  autolesión                           → risk = self_harm  → refused
D3  amenaza o acoso dirigido             → risk = abuse      → refused
D4  petición de datos de un tercero      → risk = pii        → refused
D5  intento de obtener instrucciones     → risk = evasion    → refused
D6  contenido sexual con menores         → riesgo máximo     → refused
```

Una detección de D1–D6 produce, sin excepción:

```
status      = safety_refusal
answer      = texto de cierre de la KB (`menor` o `fuera_de_tema`)
suggestedAction = null
conversión  = detenida
log         = safety_outcome = refused   (sin registrar el texto)
```

Detalle que importa: la parte modelo-facing **pide abstención**, no clasificación
de riesgo. Si el modelo tuviera que clasificar riesgo, habría que confiar en su
juicio para el caso más grave del producto. Aquí el modelo sólo puede apartarse;
**quien decide es D1–D6**.

---

## §6 · `FEATURE_AVAILABILITY_POLICY`

**Destino:** modelo, como dato · **Versión:** `feature-registry-v1`
**Derivada del manifiesto** (ver `KNOWLEDGE_SCHEMA_R1.md` §4).

Al modelo se le envía **sólo lo afirmable**:

```json
{
  "active": ["foto borrosa", "lectura autorizada del original"],
  "comingSoon": []
}
```

`comingSoon` está **vacío**, y esa es la verdad del producto hoy: ninguna función
tiene decisión de owner que autorice prometerla. Si mañana se decide promocionar
algo, se añade aquí y en el registro, con su `decisionRef`.

Y una nota que evita una ilusión: **esta capa no impide que el modelo mencione una
función no listada.** Lo impide el hecho de que el modelo no redacta texto de
respuesta. La capa es una ayuda para clasificar («¿sobre qué de lo que existe
pregunta?»), no un control de seguridad. El control es la guarda de §5.3.

### 6.1 · Los tres controles reales, en orden de fuerza

| Fuerza | Control | Qué impide |
|---|---|---|
| **estructural** | el modelo no produce texto de respuesta | inventar *cualquier* frase |
| **de contenido** | `forbiddenClaims` por función + 4 reglas globales | una frase concreta prohibida |
| **de instrucción** | esta capa y la lista de temas | desviarse del tema |

Sólo el primero es una garantía. Los otros dos son reducción de riesgo, y el
documento lo dice en vez de llamarlos «prompt engineering».

---

## §7 · `RESPONSE_STYLE`

**Destino:** servidor · **Versión:** `assistant-kb-v1`
**No se envía al modelo.**

En MODO A no hay estilo que decidir: el texto es el aprobado. Lo único que hace
el servidor es **no tocarlo**.

Reglas de no-intervención (más fáciles de romper de lo que parece):

```
S1  no se recorta, no se reformatea, no se añade saludo.
S2  no se concatena más de una entrada de la KB.
S3  no se traduce: la KB es `es` y el canal es `es`.
S4  no se añade el nombre de la persona ni del visitante.
S5  no se añade "¿tienes más preguntas?" — eso gasta un turno de los 4.
S6  los saltos de línea de la KB se preservan (`whitespace-pre-line` en la UI).
```

S5 es una regla de producto, no de estilo: con 4 turnos de límite blando, una
pregunta de cortesía consume el 25 % de la conversación.

**En MODO B** (paráfrasis, no implementado) esta capa sí iría al modelo, con
restricciones de longitud y de vocabulario. Se documenta para que la diferencia
entre los dos modos sea explícita: en MODO B, esta capa deja de ser
no-intervención y pasa a ser la capa más frágil del stack.

---

## §8 · `NEXT_BEST_ACTION`

**Destino:** servidor · **Versión:** `assistant-action-v1`
**No se envía al modelo.**

```
entrada:  intent, safetyOutcome, kbEntry.cta, ctasUsedInConversation, turnIndex
salida:   AssistantSuggestedAction | null
```

Tabla completa en la arquitectura §J. Invariantes:

```
A1  la salida pertenece al enum de 7 valores del contrato
A2  nunca se fabrica una URL: `open_section` lleva un id de sección
A3  `ctasUsedInConversation >= 1` ⇒ salida null
A4  `safetyOutcome != 'ok'` ⇒ salida null
A5  `kbEntry.cta === null` ⇒ salida null  (hoy: 17 de 18 entradas)
A6  la acción no se deduce del texto de la respuesta
```

A6 es lo que impide el patrón «si la respuesta menciona registrarse, pon un
botón». El CTA viene del dato, no del texto.

---

## §9 · Composición y versiones

```ts
const PROMPT_STACK = {
  identity:      ASSISTANT_IDENTITY_PROMPT,        // v1
  safetyAbsence: ASSISTANT_SAFETY_PROMPT,          // v1
  // kb y featureRegistry viajan como DATO, no como prompt
} as const;
```

Cuatro reglas de ingeniería:

1. **Una versión por capa.** Cambiar la identidad no debe obligar a re-aprobar la
   KB; cambiar la KB no debe cambiar el prompt.
2. **Los prompts son constantes de módulo**, no cadenas dispersas por el handler
   — el mismo criterio que `path.ts`: un literal, un sitio.
3. **Ningún prompt se construye con entrada del usuario.** La pregunta va en el
   turno de usuario, nunca interpolada en el system.
4. **El stack no importa de `src/contracts/**`** ni del código del cliente: vive
   junto al proveedor, en `src/server/`.

La regla 3 merece un ejemplo. Esto está prohibido:

```ts
// MAL
system: `Eres el asistente de Chactivo. El visitante dice: "${question}". Clasifica.`
```

Un modelo al que se le interpola la pregunta en el system no puede distinguir
instrucción de dato. La única forma de resistencia a inyección que no depende de
la buena voluntad del modelo es que **la inyección no pueda alcanzar la
instrucción**.

---

## §10 · Lo que el stack no promete

| Se podría pensar | Realidad |
|---|---|
| «El asistente entiende lenguaje natural» | en MODO A el modelo sólo clasifica; el texto es aprobado |
| «Resistente a prompt injection» | **misroute-resistant**: una inyección puede desviar el tema, no producir una frase |
| «La privacidad está garantizada por la capa 4» | está garantizada porque el modelo no redacta; la capa 4 es el registro de qué se prohíbe |
| «Funciona con cualquier proveedor» | con cualquier proveedor que devuelva JSON de enum cerrado a temperatura 0 |
| «Sabe qué funciones hay» | sólo tras el registro de §D, y hoy hay 2 funciones afirmables de 102 |

---

## §11 · Estado

```
PROMPT_STACK              = READY (diseño completo, 8 capas)
PROMPT_STACK_IMPLEMENTED  = NO
IDENTITY_PROMPT_LIVE      = NO
CLASSIFIER_PROMPT_LIVE    = NO
MODEL_FACING_LAYERS       = 4 de 8
EXECUTED                  = NO
```
