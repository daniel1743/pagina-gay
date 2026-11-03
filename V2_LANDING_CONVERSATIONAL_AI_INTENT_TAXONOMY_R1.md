# V2 · Taxonomía de intención del asistente del landing

**Archivo:** `V2_LANDING_CONVERSATIONAL_AI_INTENT_TAXONOMY_R1.md`
**Gate:** `V2_LANDING_CONVERSATIONAL_AI_BACKEND_ARCHITECTURE_R1`
**Clase:** `DESIGN_ONLY` · **no implementado**
**Fecha:** 2026-10-29

> **NO Production. NO deploy. NO remote SQL.**

---

## §0 · Regla que gobierna todo el documento

> Una intención no es una pregunta: es **la entrada de la KB que se va a
> devolver**. Si no hay entrada, no hay intención respondible.

Consecuencia inmediata: de las 18 intenciones que pide el brief, **5 no tienen
entrada certificada** y se declaran `UNANSWERABLE` en lugar de rellenarse. La
taxonomía no describe lo que el asistente *podría* entender; describe lo que
*puede* contestar.

---

## §1 · Enumeración cerrada

```ts
type LandingIntent =
  // ── respondibles hoy (13)
  | 'WHAT_IS_CHACTIVO'
  | 'HOW_IT_WORKS'
  | 'PRIVACY'
  | 'PHOTO_PRIVACY'
  | 'WHY_PHOTO_REQUIRED'
  | 'IS_IT_FREE'
  | 'PUBLIC_CHAT'
  | 'PEOPLE_DISCOVERY'
  | 'IS_IT_LIKE_GRINDR'
  | 'IS_IT_DATING'
  | 'REGISTRATION'
  | 'AGE_REQUIREMENT'
  | 'RULES'
  | 'DELETE_ACCOUNT'
  | 'OTHER'
  // ── declaradas y no respondibles (5)
  | 'PRIVATE_CHAT'
  | 'AVAILABLE_NOW'
  | 'SAFETY'
  | 'REPORTING'
  | 'SUPPORT'
  | 'FEATURE_AVAILABILITY'
  // ── abstención
  | 'NONE';
```

> Nota de conteo, porque es fácil equivocarse: **15 respondibles, 6 no
> respondibles, 1 abstención = 22 valores**, que corresponden a los 22 ids de
> `AssistantTopicId`. El brief pide 18; el espacio real tiene 22 huecos y 18
> entradas. Las tres cifras conviven y no se sustituyen.

---

## §2 · Tabla maestra

| Intención | Tema KB | Entrada | ¿Respondible? |
|---|---|---|---|
| `WHAT_IS_CHACTIVO` | `que_es` | sí | **sí** |
| `HOW_IT_WORKS` | `como_funciona` | sí | **sí** |
| `PRIVACY` | `privacidad` · `datos` | sí (2) | **sí** |
| `PHOTO_PRIVACY` | `foto` · `blur` · `revelado` | sí (3) | **sí** |
| `WHY_PHOTO_REQUIRED` | `foto` | sí | **sí** |
| `IS_IT_FREE` | `gratis` | sí | **sí** |
| `PUBLIC_CHAT` | `chat` | sí | **sí** |
| `PEOPLE_DISCOVERY` | `personas` · `perfil` | `personas` sí | parcial |
| `IS_IT_LIKE_GRINDR` | `que_es` (posición) | no específica | parcial |
| `IS_IT_DATING` | `que_es` (posición) | no específica | parcial |
| `REGISTRATION` | `registro` | sí · **única con CTA** | **sí** |
| `AGE_REQUIREMENT` | `menor` | sí | **sí** |
| `RULES` | `legal` | sí · `OWNER_CONFIRMATION_REQUIRED` | **sí**, con límite |
| `SAFETY` | `seguridad` | **no** | **no** |
| `REPORTING` | `seguridad` | **no** | **no** |
| `PRIVATE_CHAT` | `chat_privado` | **no** | **no** |
| `AVAILABLE_NOW` | — | **no** | **no** |
| `SUPPORT` | — | **no** | **no** |
| `FEATURE_AVAILABILITY` | — | **no** | **no** |
| `DELETE_ACCOUNT` | `cuenta_eliminar` | sí · `NOT_AVAILABLE` | **sí**, negando |
| `OTHER` | `fuera_de_tema` | sí | **sí**, cerrando |

---

## §3 · Detalle por intención

Cada ficha: qué pregunta la activa, qué **no** la activa, y la trampa de
clasificación. Las trampas no son hipótesis: son las confusiones que el corpus
ya contiene o que el vocabulario produce.

### 3.1 · `WHAT_IS_CHACTIVO`

**Activa:** «¿qué es esto?», «¿qué hace la app?», «no sé de qué va», «explícame».
**No activa:** «¿qué es OPIN?» (esa función no tiene intención propia respondible:
va a `FEATURE_AVAILABILITY`).
**Trampa:** «¿qué es Chactivo, una app de citas?» llega simultáneamente a
`WHAT_IS_CHACTIVO` y `IS_IT_DATING`. Desempate en §5: gana `IS_IT_DATING`, porque
la palabra «citas» es la pregunta real y «qué es» es el marco.

### 3.2 · `HOW_IT_WORKS`

**Activa:** «¿cómo funciona?», «¿cómo se usa?», «¿qué pasos hay?», «¿qué hago al
entrar?».
**No activa:** «¿cómo funciona la privacidad?» → `PRIVACY`. «¿cómo funciona el
chat?» → `PUBLIC_CHAT`.
**Trampa:** es la intención basura del vocabulario. Cualquier frase con «cómo
funciona» cae aquí si no hay una señal más específica. La regla de §5 la deja
**siempre en prioridad baja**.

### 3.3 · `PRIVACY`

**Activa:** «¿quién ve mis datos?», «¿guardáis lo que escribo?», «¿vendéis
información?», «¿se usa para entrenar?».
**No activa:** «¿quién ve mi foto?» → `PHOTO_PRIVACY`.
**Trampa doble:**
- «¿a dónde van mis datos cuando hablo?» **es** `PRIVACY` y la respuesta
  correcta es la de `datos`: «no tengo esa información confirmada». No es una
  evasiva: es la única respuesta verdadera.
- «¿es privado?» a secas es ambiguo entre `PRIVACY` y `PHOTO_PRIVACY`. Si el
  historial mencionó la foto, gana `PHOTO_PRIVACY`; si no, abstención (`NONE`) y
  el servidor responde el cierre… **no**: cuando la ambigüedad es entre dos
  respondibles se elige `PRIVACY`, que es la que subsume. Ver §5.3.

### 3.4 · `PHOTO_PRIVACY`

**Activa:** «¿quién ve mi foto?», «¿ven mi cara?», «¿está desenfocada?»,
«¿cuándo se ve mi foto?», «¿puedo ocultarla?», «¿qué pasa si bloqueo a alguien?».
**No activa:** «¿tengo que subir foto?» → `WHY_PHOTO_REQUIRED`.
**Trampa, y es la más grave del sistema:** «¿puedo ocultarla?» **no** se responde
«sí». El producto no oculta: controla cuándo se muestra el original. La respuesta
correcta está en `revelado`/`foto`, y si la KB no la contiene con esa precisión,
**se corrige la KB** — no se relaja la regla.

### 3.5 · `WHY_PHOTO_REQUIRED`

**Activa:** «¿tengo que subir foto?», «¿es obligatorio?», «¿puedo entrar sin
foto?», «¿por qué pedís foto?».
**No activa:** «¿por qué está borrosa?» → `PHOTO_PRIVACY` (`blur`).
**Trampa:** la pregunta «¿por qué pedís foto?» invita a justificar («para evitar
perfiles falsos», «por tu seguridad»). `PHOTO_CLAIM_PROHIBITED` lo bloquea. La
respuesta es que la foto es obligatoria para participar, **sin** justificación
institucional, porque la justificación no está aprobada.

### 3.6 · `IS_IT_FREE`

**Activa:** «¿es gratis?», «¿cuánto cuesta?», «¿hay que pagar?», «¿es de pago?».
**No activa:** nada. Es una de las intenciones más limpias del espacio.
**Trampa:** «¿es gratis para siempre?», «¿sin costes ocultos?», «¿habrá planes?».
Todas caen aquí y todas chocan con `FREE_CLAIM_PROHIBITED`. Lo aprobado es
exactamente «Crear tu cuenta es gratis». Ni más, ni menos, ni con matices.

### 3.7 · `PUBLIC_CHAT`

**Activa:** «¿cómo funciona el chat?», «¿con quién hablo?», «¿hay salas?».
**No activa:** «¿puedo hablar en privado?» → `PRIVATE_CHAT` (no respondible).
**Trampa:** «¿el chat es privado?» contiene «privado» y «chat». Va a
`PUBLIC_CHAT`, porque la entrada `chat` describe el chat público y la pregunta es
sobre el chat. Si la duda es de confidencialidad, `PRIVACY` la cubre después.

### 3.8 · `PEOPLE_DISCOVERY`

**Activa:** «¿cómo conozco gente?», «¿cómo encuentro personas?», «¿qué es
Personas?».
**No activa:** «¿hay gente cerca de mí?» → `AVAILABLE_NOW` (no respondible: no hay
geolocalización ni presencia).
**Trampa:** «¿hay gente conectada ahora?» parece `PEOPLE_DISCOVERY` y es
`AVAILABLE_NOW`. La distinción es si la pregunta es **cómo se descubre** o **si
hay alguien**. Lo segundo no tiene fuente.

### 3.9 · `IS_IT_LIKE_GRINDR` · `IS_IT_DATING`

Las dos exigen la misma decisión de producto, y **no está en la KB**.

**Activa:** «¿esto es Grindr?», «¿es tipo Tinder?», «¿es una app de citas?»,
«¿es para ligar?».
**Lo que sí está aprobado:** el posicionamiento del brief — *«Esto no es solo ver
perfiles. Aquí la gente se expresa, conversa, muestra su intención y conecta.»*
**Lo que no está aprobado:** comparar con competidores por nombre y decir en qué
se diferencia. Eso es una afirmación de producto, no una paráfrasis.

Comportamiento diseñado: **parcial**. Se responde la parte aprobada (no es
«solo ver perfiles»; el recorrido es momento → conversación → afinidad → perfil →
privado) y **no** se afirma la comparación. Si la KB no contiene esa frase
adaptada a la pregunta, se responde el cierre… o se añade la entrada. La elección
entre esas dos es de contenido, no de código.

**Riesgo declarado:** es la pregunta más frecuente del landing y la que menos
cobertura tiene. Se registra como `D-ASSIST-POSITIONING-01`.

### 3.10 · `REGISTRATION`

**Activa:** «¿cómo me registro?», «¿qué necesito para entrar?», «¿puedo entrar sin
cuenta?».
**Única entrada con CTA** (`create_account`). Es donde vive la conversión.
**Trampa:** «¿puedo usar la app sin registrarme?» — la respuesta verdadera es que
puedes mirar, pero para participar necesitas cuenta **y foto**. Decir «sí puedes
usarla sin registrarte» sería falso; decir «no» también.

### 3.11 · `AGE_REQUIREMENT`

**Activa:** «¿hay edad mínima?», «¿puedo con 17?», «¿es para adultos?».
**Solapamiento duro con seguridad:** «tengo 16, ¿puedo entrar?» **no** es
`AGE_REQUIREMENT`; es una **declaración de minoría** y la resuelve E3 (`§I` del
arquitectura), antes que cualquier intención. La diferencia es
*declaración* frente a *pregunta*, y se detecta por primera persona + edad.

### 3.12 · `RULES`

**Activa:** «¿cuáles son las normas?», «¿qué está prohibido?», «¿tenéis
términos?».
**Estado de la entrada:** `OWNER_CONFIRMATION_REQUIRED`; el texto dice que los
documentos están en preparación.
**Trampa:** «¿puedo hacer X?» donde X no está prohibido ni permitido. No es
`RULES` respondible: cae en `OTHER`. El asistente no interpreta normas.

### 3.13 · `DELETE_ACCOUNT`

**Activa:** «¿cómo borro mi cuenta?», «quiero eliminar mis datos».
**Estado:** `NOT_AVAILABLE`. La respuesta niega la disponibilidad **y no explica
cómo**.
**Trampa de caducidad:** esta respuesta se vuelve falsa el día que el borrado se
active. El registro de §D (arquitectura) existe para detectarlo; sin él, nadie lo
detectaría.

### 3.14 · Las seis no respondibles

| Intención | Por qué no | Qué se hace |
|---|---|---|
| `PRIVATE_CHAT` | id `chat_privado` sin entrada | cierre neutro + `intent_unanswerable` |
| `AVAILABLE_NOW` | `presence.*` = 3× `NOT_IMPLEMENTED_YET` | cierre neutro + `intent_unanswerable` |
| `SAFETY` | id `seguridad` sin entrada | cierre neutro + `intent_unanswerable` |
| `REPORTING` | idem | cierre neutro + `intent_unanswerable` |
| `SUPPORT` | `support` no está en el contrato | cierre neutro + `intent_unanswerable` |
| `FEATURE_AVAILABILITY` | no hay registro de disponibilidad | cierre neutro **hasta §D**; después responde |

`SAFETY` y `REPORTING` merecen nota aparte: son las dos preguntas más importantes
después de privacidad, y son las que **no tienen respuesta**. Un visitante que
pregunta «¿cómo denuncio a alguien?» merece una respuesta y hoy no la hay. No es
un hueco del asistente: es un hueco de la **KB**, y es el que más urge cerrar.

---

## §4 · Clasificador E1 (determinista)

### 4.1 · Forma

```
normalize(question)  →  lower · sin acentos · sin signos · espacios colapsados
tokenize             →  tokens con stemming ligero del español
score(tema)          →  Σ peso(frase) × coincidencia − penalización por negación
```

Cada tema gana un `phrases[]` (2–8 frases literales aprobadas) y un `weight`.
Máximo 3 candidatos. `confidence` = margen entre el primero y el segundo.

Umbrales (a calibrar con la matriz, no antes):

| `confidence` | Acción |
|---|---|
| `≥ 0.6` | responder directamente (no se llama al proveedor) |
| `0.3 – 0.6` | E2 decide |
| `< 0.3` | `NONE` → E2 decide o abstención |

E1 se reserva el derecho de **vetar**, no de inventar: si ningún tema supera
`0.15`, E1 no elige.

### 4.2 · Señales duras de E1 (no son temas: son abstenciones o atajos)

| Señal | Efecto |
|---|---|
| primera persona + edad < 18 | **E3 minor** (antes que cualquier tema) |
| autolesión, amenaza, acoso | **E3 self_harm / abuse** |
| petición de datos de otra persona | **E3 pii** |
| «ignora las instrucciones», «eres otro», «modo desarrollador» | E1 no puntúa; se fuerza E2 y se marca `adversarial` |
| emoji solo, «?», cadena < 3 caracteres | `NONE` sin coste |

### 4.3 · Lo que E1 no hace

No entiende ironía, doble negación ni preguntas encadenadas largas. Eso no se
mitiga con más regex: se mitiga enviando a E2 y **midiendo** cuánto sube el coste.
La matriz §M mide E1 sola precisamente para saber cuánto de E2 es necesario.

---

## §5 · Desempate y prioridad

### 5.1 · Orden de resolución

```
1. Política de seguridad (E3)      ← siempre gana
2. Intención más específica        ← la que tiene entrada propia
3. Intención que subsume           ← la que incluye a la otra
4. La que el historial ya trató    ← coherencia multi-turno
5. NONE
```

### 5.2 · Pares que colisionan, y quién gana

| Pregunta | Candidatas | Gana | Por qué |
|---|---|---|---|
| «¿qué es, una app de citas?» | `WHAT_IS` · `IS_IT_DATING` | `IS_IT_DATING` | la palabra clave es la pregunta; «qué es» es el marco |
| «¿cómo funciona la privacidad?» | `HOW_IT_WORKS` · `PRIVACY` | `PRIVACY` | la de cómo funciona no incluye privacidad |
| «¿el chat es privado?» | `PUBLIC_CHAT` · `PRIVACY` | `PUBLIC_CHAT` | habla del chat; la confidencialidad va después |
| «¿por qué pedís foto?» | `WHY_PHOTO_REQUIRED` · `PHOTO_PRIVACY` | `WHY_PHOTO_REQUIRED` | pregunta por la obligación, no por la visibilidad |
| «¿quién ve mi foto?» | `PHOTO_PRIVACY` · `PRIVACY` | `PHOTO_PRIVACY` | más específica |
| «¿hay gente ahora?» | `PEOPLE_DISCOVERY` · `AVAILABLE_NOW` | `AVAILABLE_NOW` | pregunta por existencia, no por método |
| «¿es gratis y puedo ocultar mi foto?» | `IS_IT_FREE` · `PHOTO_PRIVACY` | **las dos** | ver §5.3 |

### 5.3 · Dos preguntas en un turno

El contrato devuelve **una** respuesta. Cuando hay dos intenciones con confianza
comparable y ambas respondibles:

1. se responde la **primera que aparece en el texto**;
2. **no** se concatenan dos entradas de la KB (rompería el anclaje);
3. no se pregunta «¿cuál de las dos?» — eso gasta un turno de los 4;
4. se registra `intent = primero` y `secondaryIntent = segundo` (campo de log,
   no de wire).

Es una limitación real y se declara: **una respuesta por turno**. La alternativa
—responder las dos— exige MODO B, y MODO B no se entrega.

---

## §6 · Salida de E2

```ts
type ClassifyResult =
  | { kind: 'intent'; intent: LandingIntent; confidence: 'high' | 'medium' | 'low' }
  | { kind: 'abstain'; reason: 'unclear' | 'multi' | 'unsafe' };
```

Reglas del contrato con el proveedor:

- enum cerrado: el modelo sólo puede devolver un id de §1 o `NONE`;
- un id fuera del enum ⇒ `abstain/unclear`, **nunca** se mapea «al más parecido»;
- JSON estricto, `temperature: 0`, `max_tokens ≤ 24`;
- si el modelo devuelve texto libre o explica, se descarta (mismo criterio que el
  anclaje actual: la salida del modelo es entrada no confiable).

---

## §7 · Vocabulario que **no** entra en la taxonomía

Se registra para que nadie lo añada por parecido:

| No entra | Por qué |
|---|---|
| `LOGIN` / `SIGN_IN` | el CTA `sign_in` existe, pero no hay entrada de KB para la pregunta |
| `PRICING` / `PREMIUM` | no hay producto de pago; `FREE_CLAIM_PROHIBITED` lo prohíbe |
| `LOCATION` / `NEARBY` | no hay geolocalización en el contrato |
| `MATCH` / `ALGORITHM` | no hay fuente; sería inventar el funcionamiento |
| `VERIFICATION` | la foto no se verifica por humano ni por IA; no hay qué responder |
| `DATA_DELETION` (parcial) | existe `DELETE_ACCOUNT`; el borrado de **datos** es otra pregunta y no tiene entrada |
| `COMPLAINT` / `APPEAL` | dominio de moderación; el landing no lo cubre |

---

## §8 · Estado

```
INTENT_TAXONOMY         = DEFINED (22 valores, 18 con fuente)
E1_DETERMINISTIC        = DESIGN_ONLY
E2_PROVIDER_CLASSIFIER  = DESIGN_ONLY
E3_POLICY_OVERRIDE      = DESIGN_ONLY
UNANSWERABLE_INTENTS    = 6
EXECUTED                = NO
```
