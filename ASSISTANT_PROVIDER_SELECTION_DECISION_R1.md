# CHACTIVO V2 — AGENTE 3
## ASSISTANT PROVIDER SELECTION — DECISION PACKAGE (R1)

**Estado:** `DESIGN/RESEARCH ONLY`. **Ningún proveedor conectado**, ningún SDK, ninguna clave, ninguna llamada de red.
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`.
**Impacto esperado:** G5. Nada de este documento bloquea la activación sin IA.

---

# 1 · Qué trabajo haría realmente el modelo

Antes de comparar proveedores hay que fijar la tarea, porque de ella depende todo lo demás. **La tarea la define el código, no la imaginación:**

`src/server/assistant/handler.ts` sólo entrega `success` si el texto del proveedor coincide —tras normalizar— con una respuesta de `assistant-kb-v1`. Si no coincide, `failure / malformed_response`. La respuesta que se envía es **siempre la de la KB**, nunca la del modelo.

Es decir: hoy el modelo **no redacta**. Su trabajo es, como máximo, **elegir cuál de las 18 respuestas aprobadas corresponde a la pregunta**, o decir que ninguna. Es un **clasificador** con 19 salidas posibles, en español, sobre un catálogo fijo y pequeño.

Esto tiene tres consecuencias que ordenan la comparación:

1. **El techo de capacidad del modelo es irrelevante.** No hay razonamiento profundo ni generación larga. Cualquier modelo de la clase pequeña actual resuelve esto.
2. **La latencia y el coste dominan.** Son las dos únicas variables que el usuario y la factura perciben.
3. **La obediencia y el formato importan más que la inteligencia.** El modelo debe devolver una etiqueta, no un ensayo.

> Si el owner elige la estrategia B o C de `ASSISTANT_CANONICAL_ANSWER_STRATEGY_DECISION_R1.md`, esta conclusión cambia. Se dice al principio para que la comparación no se lea como universal.

---

# 2 · Requisitos reales

| Requisito | Origen | Consecuencia para la elección |
|---|---|---|
| Español de España | KB y rulebook `r3` | El modelo debe entender preguntas coloquiales, con faltas y sin tildes. |
| Latencia | El usuario está en un chat del landing | Presupuesto actual `PROVISIONAL_PROVIDER_TIMEOUT_MS = 8 s`: **dimensionado para un modelo grande, no para un clasificador**. Con esta tarea, 2–3 s sobran. |
| Salida estructurada | El endpoint necesita un id, no prosa | Un proveedor que permita **forzar un esquema** elimina la clase de fallo «texto plausible pero no anclado». |
| Determinismo razonable | La misma pregunta debe dar la misma respuesta | Temperatura baja y salida restringida. No se exige determinismo bit a bit. |
| Sin retención de contenido | El contenido es íntimo (app de citas) | **Criterio de primer orden**: hay que preguntarlo, no suponerlo. |
| Servidor-a-servidor desde Vercel | `DEC-INFRA-01` | HTTP puro con clave en variable de entorno del proyecto. Cualquiera cumple. |
| Cancelación | `AbortSignal` en el adaptador neutral | Todos los proveedores mayores lo soportan; hay que verificarlo por SDK. |
| Observabilidad | `providerClass`, `latencyMs`, `errorClass`, `usage` | Todos dan latencia; el uso de tokens depende del proveedor. |
| Sin dependencia de SDK en el endpoint | `ASSISTANT_PROVIDER_ADAPTER_NEUTRAL_SPEC_R1` §2 | El SDK vive **dentro** del adaptador; la frontera no cambia con el proveedor. |

---

# 3 · Opciones comparadas

Se comparan **familias**, no versiones cerradas: el id exacto se fija en G5 y debe quedar congelado en el adaptador. **No se citan precios de terceros** porque cambian y no puedo verificarlos en este gate; se dan bandas relativas y se marcan para confirmación (§6).

## Opción 1 · Anthropic — clase pequeña (`claude-haiku-5-5`)

| Campo | Detalle |
|---|---|
| **Modelo candidato** | `claude-haiku-5-5` (clase pequeña vigente). |
| **Precio publicado** | $0,10 / $0,50 por millón de tokens (entrada/salida) hasta 100 K tokens de prompt; $0,50 / $2,50 por encima. Tarifa de referencia consultada el 2026-10-06. |
| **Ventajas** | Es la clase más barata del proveedor con diferencia; admite **salida estructurada** validada por esquema, que es exactamente lo que este endpoint necesita; admite fijar el esfuerzo al mínimo y desactivar razonamiento en un clasificador; contexto 1 M (irrelevante aquí, pero elimina el riesgo de truncar el prompt); SDK TypeScript tipado. |
| **Riesgos** | El razonamiento **viene activado por defecto** en esta clase: si el adaptador no lo desactiva explícitamente, se paga y se espera por una cadena de pensamiento que no hace falta. Es un riesgo de configuración, no del modelo. |
| **Coste relativo** | **1×** (referencia). |
| **Comportamiento esperado con KB estricta** | Alto: la tarea es elegir entre 18 etiquetas y la salida se puede restringir al esquema `{topic}`. |
| **Fallback posible** | Ninguno por defecto (`DEC-PROVIDER-03`). Si se autoriza, la clase mayor del mismo proveedor comparte adaptador y formato. |
| **Impacto en el adaptador neutral** | Nulo: `AssistantProvider` no cambia. Sólo el constructor del adaptador conoce el id. |

## Opción 2 · OpenAI — clase pequeña

| Campo | Detalle |
|---|---|
| **Modelo candidato** | La clase pequeña/«mini» de la familia vigente. **El id exacto debe fijarse en G5**; no se cita aquí para no congelar un nombre que puede haber cambiado. |
| **Ventajas** | **Precedente operativo en el producto**: `ai-moderate` ya usó OpenAI en servidor (ver `AI_SERVER_ADAPTER_ARCHITECTURE.md`), con lo que el equipo conoce su operación, su facturación y sus fallos; salida JSON forzada; latencia baja en la clase pequeña; ecosistema y herramientas maduras. |
| **Riesgos** | El precedente **no es un argumento** por sí solo: es contexto. La clase pequeña cambia de nombre con frecuencia, lo que obliga a revisar el adaptador en cada actualización; la política de retención depende del plan y hay que verificarla. |
| **Coste relativo** | **≈1× a 5×** el de la opción 1, según clase y longitud de prompt. |
| **Comportamiento esperado con KB estricta** | Alto, con salida JSON forzada. |
| **Fallback posible** | Mismo criterio: ninguno por defecto. |
| **Impacto en el adaptador neutral** | Nulo. |

## Opción 3 · Google — clase «Flash»

| Campo | Detalle |
|---|---|
| **Modelo candidato** | La clase Flash de la familia vigente. Id exacto a fijar en G5. |
| **Ventajas** | Latencia muy baja, precios agresivos en la clase pequeña, salida estructurada, contexto amplio; buena disponibilidad regional. |
| **Riesgos** | La superficie de API difiere más del resto (nombres, cuotas, formato del esquema), lo que hace el adaptador ligeramente más voluminoso; hay que verificar la región de procesamiento y la retención. |
| **Coste relativo** | **≈1× a 3×** el de la opción 1. |
| **Comportamiento esperado con KB estricta** | Alto. |
| **Fallback posible** | Ninguno por defecto. |
| **Impacto en el adaptador neutral** | Nulo en la frontera; mayor en la implementación. |

## Opción 4 · DeepSeek — clase chat

| Campo | Detalle |
|---|---|
| **Modelo candidato** | La clase chat vigente. Id a fijar en G5. |
| **Ventajas** | Muy bajo coste; **precedente real en el producto** (`ai-moderate` operó `DEEPSEEK_API_KEY`); API compatible con el formato OpenAI, lo que reduce el trabajo del adaptador. |
| **Riesgos** | **El procesamiento ocurre fuera de la UE**, y el contenido de este asistente son preguntas sobre privacidad de foto y sobre la propia app en una aplicación de citas. La ubicación del tratamiento y la retención son decisiones de privacidad (`DEC-PRIV-*`), no técnicas. Hoy el proyecto está retirando credenciales de IA del cliente y el historial reciente incluye un incidente de exposición de claves: reintroducir un proveedor exige el mismo rigor, no menos. |
| **Coste relativo** | **≈0,3× a 1×** el de la opción 1. |
| **Comportamiento esperado con KB estricta** | Medio-alto; la salida estructurada existe pero es menos estándar. |
| **Fallback posible** | Ninguno por defecto. |
| **Impacto en el adaptador neutral** | Nulo. |

## Opción 5 · Modelo abierto autoalojado

**Se menciona para descartarlo con motivo, no por completitud.** Exigiría GPU propia, un servicio con disponibilidad y parcheo propios, y un coste **fijo** independiente del tráfico. Para 20 000 preguntas diarias de 20 tokens de salida, el coste fijo supera al variable por un orden de magnitud. Queda fuera.

---

# 4 · ¿Hace falta un modelo grande?

**No.** Y el cálculo lo deja claro.

## 4.1 · Presupuesto de tokens por pregunta

| Componente | Estimación |
|---|---|
| Catálogo de 18 entradas (id + pregunta + respuesta) | ~3.600 caracteres ≈ **900 tokens** |
| Instrucciones del sistema (rulebook `r3`) | ~250 tokens |
| Pregunta del usuario | ~40 tokens |
| Historial (recortado: 6 turnos / 2.000 caracteres) | ≤500 tokens |
| **Entrada** | **≈1.700 tokens** |
| **Salida** (un id de tema, con esquema) | **≈20 tokens** |

## 4.2 · Coste

Con la tarifa de la opción 1:

```
entrada  1.700 × $0,10 / 1.000.000 = $0,00017
salida      20 × $0,50 / 1.000.000 = $0,00001
                              total ≈ $0,00018 por pregunta
```

**≈5.500 preguntas por dólar.** Con 1.000 personas al día agotando un cupo de 10 turnos: ~$1,8 diarios, ~$54 al mes.

Comparación que importa: ese importe es **menor que el coste de una sola hora de ingeniería al mes**. Elegir un modelo grande para esta tarea no es una decisión conservadora; es pagar dos o tres órdenes de magnitud por capacidad que la tarea no consume.

## 4.3 · Dónde sí importaría el tamaño

| Si la estrategia fuese… | Entonces |
|---|---|
| **C · BOUNDED_GENERATION** (el modelo redacta) | El tamaño empieza a importar: naturalidad, obediencia y resistencia a la inyección. Sigue sin exigir el techo de la gama, pero ya no es indiferente. |
| **B · CONTROLLED_TEMPLATE** (elige tema y el servidor compone) | Igual que A: clasificador. |
| **A · EXACT_CANONICAL** (lo de hoy) | Clasificador **y además** copista exacto — la peor combinación (§5). |

---

# 5 · El problema que ningún proveedor resuelve

Con el código actual, el modelo no sólo tiene que acertar el tema: tiene que **reproducir el texto exacto** de la respuesta aprobada, porque el anclaje es textual. Eso es pedirle a un modelo que copie un párrafo carácter a carácter —una tarea en la que **todos** fallan de vez en cuando, con independencia de su tamaño y de su precio.

Ninguna opción de esta tabla arregla eso. Lo arregla cambiar el anclaje de **texto** a **identificador** (`ASSISTANT_CANONICAL_ANSWER_STRATEGY_DECISION_R1.md`, §4), y entonces el proveedor sólo tiene que acertar una etiqueta.

**Consecuencia para esta decisión:** si el anclaje sigue siendo textual, la comparación de proveedores está midiendo la variable equivocada. El proveedor más caro tampoco pasaría.

---

# 6 · Lo que hay que verificar antes de decidir

Ninguna de estas casillas se puede rellenar desde el repositorio. Son preguntas al proveedor, no supuestos.

| # | Pregunta | Por qué bloquea |
|---|---|---|
| V-1 | Precio vigente de la clase elegida | Los números de §4 son de una referencia fechada; cambian. |
| V-2 | **Retención y entrenamiento**: ¿se usa el contenido para entrenar? ¿cuánto se retiene? ¿hay opción de retención cero? | El contenido es íntimo. Decide si el proveedor es admisible, no cuánto cuesta. |
| V-3 | Región de procesamiento y transferencias internacionales | Coherencia con lo que la app promete sobre privacidad. |
| V-4 | Encargado del tratamiento / contrato disponible | Requisito legal, no técnico. |
| V-5 | Límites de tasa del propio proveedor (RPM/TPM) en el plan previsto | Un límite del proveedor más bajo que el nuestro convierte nuestro rate limit en decorativo. |
| V-6 | Soporte de **salida estructurada** con esquema estricto | Es lo que hace viable el anclaje por id. |
| V-7 | Cancelación real (`AbortSignal`) y comportamiento al abortar la facturación | El presupuesto de 8 s no sirve si el proveedor sigue cobrando. |
| V-8 | Estabilidad de los identificadores de modelo | Un id que cambia rompe el adaptador sin avisar. |

**Regla:** ninguna opción se aprueba con V-2 sin responder. Un proveedor barato con retención no declarada es más caro que uno caro con retención cero, y no por dinero.

---

# 7 · Recomendación

> `OWNER_APPROVAL_REQUIRED`

**1.ª elección:** **Opción 1 — clase pequeña de Anthropic (`claude-haiku-5-5`)**, por tres razones concretas medidas contra esta tarea: es la referencia de coste más baja de la comparación, admite fijar el esquema de salida y el esfuerzo al mínimo, y su precio publicado es el único que puedo citar con fuente fechada en lugar de estimar.

**2.ª elección:** **Opción 2 (OpenAI clase pequeña)**, por precedente operativo y conocimiento del equipo.

**3.ª elección:** **Opción 3 (Flash)**.

**Opción 4 (DeepSeek)** queda **condicionada a V-2 y V-3**: técnicamente es la más barata y ya se operó, pero la ubicación del tratamiento es una decisión de privacidad del owner, no una preferencia técnica del agente.

**Lo que haría cambiar el orden:** que V-2 (retención) descarte la primera opción, o que el owner exija un proveedor ya operado en el producto. Ninguna de las dos cosas puede decidirlas este documento.

**Lo que no cambia con ninguna elección:** el endpoint, el contrato, la KB, la UI y el adaptador neutral. Ese es el punto de haberlo construido así.

---

# 8 · Impacto en el adaptador neutral

| Aspecto | Efecto |
|---|---|
| `AssistantProvider` | **Sin cambios.** `id`, `isConfigured()`, `ask(input)`. |
| `AssistantProviderInput` | Sin cambios. Ya lleva `systemMaterial`, `kbExcerpts`, `question`, `history`, `locale`, `requestId`, `timeoutMs`, `signal`. |
| `AssistantProviderResponse` | Sin cambios. `modelClass` sigue siendo `primary`/`secondary`, nunca el nombre comercial. |
| Contrato con el cliente | **Cero** cambios. Ningún campo menciona proveedor (§10 del spec neutral). |
| Configuración | Una variable de entorno server-only por proveedor, en el proyecto de Vercel (`DEC-INFRA-02`). |
| Pruebas | El adaptador se prueba con dobles; el endpoint no distingue implementaciones. |

**Lo único que hay que añadir a la frontera, si el owner acepta el anclaje por id:** que `AssistantProviderInput` pueda declarar el **esquema de salida esperado** (el conjunto de ids válidos). Es un cambio de forma, no de proveedor, y se decidiría en G5 —no en el endpoint actual.

---

# 9 · Veredicto

`ASSISTANT_PROVIDER_SELECTION_DECISION_READY`

Cuatro opciones comparadas con criterios de esta tarea, una quinta descartada con motivo, la pregunta «¿hace falta un modelo grande?» respondida con aritmética (**no**), y ocho verificaciones obligatorias antes de decidir.

Sin SDK, sin clave, sin proveedor conectado, sin red, sin contrato modificado, sin deploy.
