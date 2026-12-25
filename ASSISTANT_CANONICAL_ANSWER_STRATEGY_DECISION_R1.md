# CHACTIVO V2 — AGENTE 3
## ASSISTANT CANONICAL ANSWER STRATEGY — DECISION (R1)

**Estado:** `DESIGN_ONLY`. Revisa una decisión arquitectónica del G4. **No cambia el código actual.**
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`.
**Pregunta del owner:** ¿debe `success` seguir exigiendo coincidencia textual con la KB?

---

# 1 · Qué hace el código hoy, exactamente

`src/server/assistant/handler.ts`, `validateProviderOutput`:

1. Si el texto del proveedor contiene una afirmación prohibida ⇒ `safety_refusal`.
2. Normaliza el texto (minúsculas, espacios, sin puntuación).
3. Busca una entrada de la KB cuya **respuesta**, normalizada, sea **idéntica**.
4. Si hay coincidencia ⇒ `success` con **el texto de la KB**, no el del proveedor.
5. Si no ⇒ `failure / malformed_response`.

La propiedad de seguridad está garantizada y es fuerte: **ninguna respuesta que no exista en la KB puede llegar al usuario**. La propiedad se sostiene con independencia de lo que haga el modelo.

Pero el mecanismo tiene una consecuencia que conviene mirar de frente:

> Al proveedor se le está pidiendo **reproducir carácter a carácter** un párrafo aprobado. No «elegir la respuesta correcta»: copiarla.

Ese es el hallazgo de este gate. No es un defecto de seguridad; es un desajuste entre lo que la tarea pide y lo que el mecanismo comprueba.

---

# 2 · Las tres estrategias

## A · `EXACT_CANONICAL` — el servidor devuelve siempre texto de la KB

El proveedor **selecciona**; el servidor **entrega**. Existen dos formas de comprobar que la selección es la correcta:

| | **A-texto** (implementado hoy) | **A-id** (forma propuesta) |
|---|---|---|
| El proveedor devuelve | El texto de la respuesta | El **id** del tema (`gratis`, `blur`, …) o `unknown` |
| El servidor comprueba | Que el texto normalizado sea idéntico a una respuesta | Que el id pertenezca al espacio canónico de 22 ids y exista en la KB |
| El servidor entrega | El texto de la KB | El texto de la KB |
| Qué falla cuando el modelo duda | Error técnico (`malformed_response`) | Respuesta posiblemente equivocada, **nunca inventada** |

Las dos son la misma política de producto —el usuario sólo lee texto aprobado— y difieren sólo en el **mecanismo de anclaje**.

## B · `CONTROLLED_TEMPLATE` — el servidor compone desde piezas aprobadas

El proveedor elige el tema **y el estado de la conversación**; el servidor arma la respuesta con fragmentos que también son datos aprobados (núcleo + cierre + oferta de siguiente paso), seleccionados por reglas, no por el modelo.

El usuario sigue leyendo sólo texto aprobado, pero ya no lee siempre **el mismo** párrafo. La variedad sale de una tabla de combinaciones autorizadas, no del modelo.

## C · `BOUNDED_GENERATION` — el proveedor redacta, con vallas

El proveedor escribe la respuesta; el servidor impone validadores: afirmaciones prohibidas, D-14 literal, Esencias mínima, menores sin CTA, longitud, idioma, y un anclaje laxo (el texto debe ser compatible con la entrada elegida).

Es lo que hace casi todo el mundo. Es también la única de las tres en la que **un fallo de validación se convierte en una respuesta inventada** en lugar de en un error.

---

# 3 · Comparación

| Criterio | **A-texto** (hoy) | **A-id** | **B** | **C** |
|---|---|---|---|---|
| **Naturalidad** | Baja: 18 párrafos posibles, siempre idénticos | Baja: igual, pero sin errores absurdos | Media: combinatoria acotada | Alta |
| **Seguridad** | **Máxima** | **Máxima** | **Máxima** si toda pieza está aprobada | Depende de que los validadores no tengan huecos |
| **Conversión comercial** | Alta (CTA por tema, ya existe) | Alta | Alta | Media (el CTA debe imponerse fuera del texto) |
| **Latencia** | La peor de las cuatro: el modelo debe generar un párrafo entero | La mejor: un id de 1–2 tokens | Muy buena | Mala: párrafo completo |
| **Coste** | ~3× el de A-id (60 tokens de salida frente a 2) | **Mínimo** | Muy bajo | El más alto |
| **Testabilidad** | Buena en lo determinista, mala en el comportamiento real del modelo | **Excelente**: la salida es una etiqueta y el espacio es finito | Excelente | Difícil: se prueban validadores, no la distribución |
| **Riesgo de hallucination** | **Cero** | **Cero** | **Cero** | **No cero** |
| **Mantenimiento de KB** | Añadir un tema = añadir una respuesta | Igual | Añadir un tema = definir sus piezas y sus combinaciones | Igual + revalidar prompts y validadores |
| **Tono conversacional** | Rígido | Rígido | Algo mejor | Natural |
| **Escalabilidad futura** | Limitada por el número de párrafos | Igual | Limitada por la tabla de piezas | Alta |

## 3.1 · La asimetría que decide

Las tres estrategias son **igual de seguras** si se implementan bien. A y B lo son **por construcción**: no existe un camino por el que entre texto no aprobado. C lo es **por validación**: existe ese camino y se cierra con reglas. La diferencia entre «no existe» y «se cierra» es la diferencia entre una propiedad y una prueba.

## 3.2 · Pero hay una pérdida al pasar de A-texto a A-id

El anclaje textual es, sin querer, un **filtro de confianza**. Si el modelo duda y parafrasea, no coincide, y el sistema falla limpiamente. Con ids, una duda se convierte en un id —y el sistema responde **con seguridad sobre otro tema**.

Ese es el precio real del cambio, y no es pequeño: hoy el asistente puede decir «no lo sé»; con A-id mal hecho, diría «Crear tu cuenta es gratis» cuando le preguntaron por el revelado.

**Mitigación obligatoria si se adopta A-id:** el esquema de salida debe incluir una etiqueta de abstención explícita, y el servidor debe exigirla por debajo de un umbral. El modelo no puede limitarse a elegir «el más parecido» entre 18.

---

# 4 · Qué recomiendo para V1

> `OWNER_APPROVAL_REQUIRED`

**A · `EXACT_CANONICAL`, en su forma A-id, con abstención explícita.**

Tres razones:

1. **Es la única que no cambia lo que el usuario lee.** La KB es producto firmado; la estrategia no puede alterar una coma sin un cambio de versión.
2. **Reduce el trabajo del modelo a lo que el modelo hace bien.** Elegir entre 18 etiquetas, con salida restringida por esquema, es una tarea resoluble por la clase pequeña y con latencia de un dígito de cientos de milisegundos. Copiar un párrafo exacto no lo es.
3. **Hace la suite honesta.** Con A-id se puede escribir un corpus de evaluación con respuesta esperada **exacta** (el id), no una comparación difusa de textos. Eso permite medir acierto, abstención y confusión entre temas con números reales — y con ellos decidir después si B o C merecen la pena.

**Lo que hay que aceptar:** el asistente seguirá sonando a ficha, no a conversación. Es una decisión de producto, no un defecto técnico, y es reversible.

**Lo que hay que arreglar antes de abrir:** la abstención de §3.2. Sin ella, A-id es **peor** que A-texto.

---

# 5 · Evolución posible

| Fase | Estrategia | Condición de entrada | Qué se gana |
|---|---|---|---|
| **V1** | A-id | Abstención + corpus con id esperado | Seguridad máxima, coste mínimo, medibilidad |
| **V1.5** | A-id + variantes | `assistant-kb-v2` con 2–3 redacciones aprobadas por tema | Menos repetición sin salir del texto aprobado |
| **V2** | **B** | Fragmentos aprobados como dato versionado | Conversación con algo de forma, misma garantía |
| **Futuro** | **C** | Corpus medido en V1, umbral de acierto acordado, y decisión explícita de aceptar riesgo de redacción | Naturalidad real |

**Sobre C, sin rodeos:** hoy no hay datos para defenderla ni para descartarla. Con A-id se obtienen en semanas. Adoptarla antes de tenerlos sería una decisión estética disfrazada de decisión técnica.

---

# 6 · Lo que cambiaría (no aplicado)

Se enumera para que el costo del cambio sea visible, **no para ejecutarlo**:

| Pieza | Cambio | Riesgo |
|---|---|---|
| `AssistantProviderResponse` | Añadir `selection: { topic, abstained }` junto a `text` | Cambio de la frontera neutral; toca la spec de G5 |
| `validateProviderOutput` | Anclar por id en lugar de por texto | Debe conservar el anclaje textual como **red de seguridad** si el proveedor devuelve texto |
| `AssistantProviderInput` | Declarar el conjunto de ids válidos (esquema) | Ninguno; es dato |
| Contrato público | **Ninguno** | `topic` ya existe en `AssistantAskSuccess` |
| Pruebas | Corpus pasa de comparar textos a comparar ids | Mejora |
| KB | Sin cambios en V1 | Ninguno |

**Ninguno de estos cambios se ha hecho.** El endpoint sigue anclando por texto y sigue siendo correcto con esa regla.

---

# 7 · Veredicto

`ASSISTANT_CANONICAL_ANSWER_STRATEGY_DECISION_READY`

Tres estrategias comparadas en diez criterios. Hallazgo principal: **el anclaje textual actual pide al modelo una tarea de copia que ningún modelo hace bien de forma fiable**, y desperdicia la única ventaja real de esta arquitectura (que el modelo sólo tiene que clasificar). Recomendación para V1: **A-id con abstención explícita**; evolución medida hacia B y, sólo con datos, hacia C.

Sin cambios de código, sin proveedor, sin contrato modificado, sin deploy.
