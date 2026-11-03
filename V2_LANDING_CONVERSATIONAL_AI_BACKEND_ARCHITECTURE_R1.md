# V2 · Arquitectura del backend conversacional del landing

**Archivo:** `V2_LANDING_CONVERSATIONAL_AI_BACKEND_ARCHITECTURE_R1.md`
**Gate:** `V2_LANDING_CONVERSATIONAL_AI_BACKEND_ARCHITECTURE_R1`
**Rol:** AGENTE 2 MORADO — BACKEND / AI RUNTIME / SECURITY / QA
**Clase:** `ARCHITECTURE` · `DESIGN_ONLY` · **no implementado**
**Fecha:** 2026-10-29

> **NO Production. NO deploy. NO remote SQL. NO secrets in browser.**
> **NO provider API key in frontend.**

---

## §0 · El hallazgo que ordena todo lo demás

El input conversacional del landing **ya existe** y **ya está bien construido**. Lo
que no existe es la IA. Y esa distinción no es un matiz: es la diferencia entre
«falta encender algo» y «falta construir todo».

Concretamente, medido en `v2-integration/approved`:

| Pieza | Estado real |
|---|---|
| Input conversacional en el landing | **REAL** — `Assistant.tsx`, montado en `src/routes/index.tsx:41` |
| Chips de temas frecuentes | **STATIC** — 8 aprobados, 6 visibles |
| Respuestas | **NO EXISTEN** — ninguna |
| Ruta al servidor desde el navegador | **NO EXISTE** — `assistantPorts` no hace red |
| Endpoint `POST /api/assistant/ask` | **REAL** — 525 líneas, fail-closed, montado en `src/server.ts` |
| Proveedor de IA | **UNCONFIGURED** — `createUnconfiguredProvider()`, sin SDK, sin red, sin clave |
| Capacidad `assistant.ask` | `NOT_IMPLEMENTED_YET`, `evidence: null` |
| KB canónica | **REAL** — 18 entradas con fuente y etiqueta de confianza |
| Guarda anti-invención | **REAL** — anclaje exacto + 4 reglas de afirmaciones prohibidas |

El veredicto operativo: **la superficie es REAL, el backend es REAL y está cerrado,
y la IA no está conectada por decisión, no por olvido.** Cualquier diseño que
empiece «vamos a construir el asistente» está gastando semanas en algo que ya
tiene 1.800 líneas probadas.

Lo que falta de verdad son **tres cosas concretas**, y ninguna es «el chatbot»:

1. un **sujeto y un límite de tasa para visitantes anónimos** (hoy no hay ninguno);
2. una **fuente de disponibilidad de funciones** que el asistente pueda citar
   (hoy la KB habla de producto, no de si el producto funciona);
3. una **decisión de producto** sobre cómo responde (verbo literal de la KB o
   paráfrasis del modelo), hoy implícita en el código y nunca ratificada.

---

## §A · Auditoría del estado actual

### A.1 · Superficie del landing (REAL)

`src/components/v2/Assistant.tsx` — 256 líneas. Dos modos en el mismo componente:
`data-assistant-mode="landing"` (tarjeta compacta bajo el héroe) y
`data-assistant-mode="conversation"`. Máquina de estados completa: borrador,
envío por Enter/botón/chip, carga, error, reintento, reset visual, borrador
preservado ante fallo.

Detalles que importan y que no son obvios:

- **El error no es un estado de conversación.** Un fallo deja el landing intacto
  y ofrece «Reintentar» + «Volver al inicio». No borra lo escrito.
- **`client reset != server reset`.** «Nueva conversación» limpia la pestaña y
  pide un `conversationId` nuevo, pero **no** toca `serverLimit`. Si el servidor
  dijo `remaining = 0`, lo sigue diciendo. Es la decisión correcta y está
  documentada en el código.
- **Límite blando de 4 turnos** (`ASSISTANT_SOFT_TURN_LIMIT`), configurable.

### A.2 · Chips (STATIC, con una decisión escondida)

`ASSISTANT_TOPICS` declara 8 chips. La UI renderiza **6**:

```ts
// HIDE_UNTIL_READY
const VISIBLE_TOPICS = ASSISTANT_TOPICS.filter((t) => t.id !== 'opin' && t.id !== 'esencias');
```

Es una decisión de producto tomada en la capa de presentación. Ver §H: el filtro
vive **sólo** en el cliente y no tiene contrapartida en el servidor.

### A.3 · Puertos del navegador (NO EXISTE la ruta)

```ts
export const assistantPorts: AssistantPorts = gateAssistantPorts(createUnavailableAssistantPorts());
```

Doble cerradura: `createUnavailableAssistantPorts()` devuelve `BACKEND_NOT_READY`
y `gateAssistantPorts` ni siquiera lo invoca porque la capacidad no está
certificada. **Hoy el navegador no hace ninguna petición de red por el
asistente.** No hay adaptador HTTP, ni cliente de proveedor, ni clave en el
bundle. `NO provider API key in frontend` se cumple por ausencia, no por
disciplina.

### A.4 · Endpoint del servidor (REAL, fail-closed)

`src/server/assistant/` — 6 módulos, 989 líneas:

| Módulo | Qué hace |
|---|---|
| `path.ts` | un único literal `/api/assistant/ask` |
| `route.ts` | composición cerrada; nunca lanza; cae al SSR si no es su ruta |
| `handler.ts` | 13 etapas, sin ninguna rama que devuelva `success` con texto libre |
| `validation.ts` | esquema, versiones, recorte de historial; cifras provisionales |
| `provider.ts` | frontera neutral; no importa SDKs, no lee claves |
| `observability.ts` | catálogo cerrado de 13 eventos y allowlist de campos |

El orden de etapas está en el propio archivo:
`método → origen → content-type → tamaño → JSON → validación → versiones →
capacidad → configuración → KB → proveedor → anclaje → respuesta`.

**La etapa 12 es la que importa para este gate:**

```ts
for (const claim of ASSISTANT_PROHIBITED_CLAIMS) {
  if (claim.pattern.test(text)) return { kind: 'refused', ... };
}
const entry = kb.entries.find((c) => normalizeAssistantText(c.answer) === normalized);
if (!entry) return { kind: 'rejected', errorClass: 'malformed_response' };
```

La salida del modelo se compara **carácter a carácter** contra la KB. Si no es
idéntica, se descarta. Y se devuelve el texto **de la KB**, no el del modelo,
aunque sean iguales tras normalizar. Es la guarda anti-invención más fuerte que
se puede escribir sin un verificador semántico.

### A.5 · Proveedor (UNCONFIGURED) y precedente real de Edge Function

`createUnconfiguredProvider()` — `isConfigured() === false`, `ask()` devuelve
`not_configured` sin red. La composición real no pasa proveedor, deliberadamente,
porque ése sería «el único sitio donde el asistente podría encenderse por
accidente».

**Pero sí existe un proveedor real funcionando en el repo**, en otro dominio:

`supabase/functions/ai-moderate/` (499 líneas) — Edge Function de moderación, con
`DEEPSEEK_API_KEY` / `OPENAI_API_KEY` **sólo en `Deno.env`**, autenticación por
bearer de Supabase, límite de 20/min y 300/día por usuario, cuerpo ≤ 8 KB,
texto ≤ 2.000 caracteres, `Retry-After`, logging estructurado sin contenido, y
degradación a `review_required` (nunca a `allow`).

Esto cambia la comparación de §B: **la opción «Supabase Edge Function» no es
hipotética, está en el repo y en la práctica**. Ver §B para por qué aun así no
es la recomendación.

### A.6 · Evidencia falsa: el shim de revisión (MOCK, dev-only)

`src/review/shims/assistant.ts` responde, con `?assistant=answer`:

> «Respuesta de demostración para: “[pregunta]”. En Chactivo puedes descubrir
> salas en vivo, publicar en OPIN y conocer personas con intereses afines.»

Tres cosas que un auditor debe ver:

1. es **MOCK**, vive sólo bajo `/__review` y un plugin de Vite `apply: serve`;
2. **nombra OPIN**, que el producto decidió ocultar (`HIDE_UNTIL_READY`);
3. es exactamente el tipo de frase que el guard de §A.4 rechazaría en producción.

No es un defecto —es un arnés visual y está bien aislado—, pero **es el único
texto de asistente en todo el repo que afirma funciones no aprobadas**. Se
clasifica `MOCK · DEV_ONLY · UNSAFE_IF_PROMOTED`.

### A.7 · Legado V1 (fuera del frontend canónico, pero medido)

En la raíz (V1, Firebase, en Producción), no en `approved/`:

| Pieza | Clasificación |
|---|---|
| `chactivoAssistantService.js` (210) | **KEYWORD_ONLY** — 5 regex (contacto externo, menor, drogas, violencia, intención rápida) sobre mensajes de sala. No es un asistente: es un contador de señales |
| `moderationAIService.js` (860) | **REAL** — delega al Edge Function con bearer; nunca clave de proveedor en el navegador. Es el modelo de §B |
| `chactivoOnboardingAssistantService.js` (157) | **STATIC** — plantillas por `topicKey` |
| `multiProviderAIConversation.js.backup` | **DISABLED** — `AI_SYSTEM_ENABLED = false`; bots en salas públicas con Firebase |
| `AdminAIInsightsPanel.jsx` | **REAL** — panel de staff, no del landing |

`multiProviderAIConversation` merece una advertencia explícita: es un sistema de
**bots conversando en salas públicas**, apagado, con `AI_RESTRICTIONS_ENABLED =
false`. No es el mismo producto que este gate diseña. Revivirlo por parecido
sería un error de categoría: el asistente del landing responde a un visitante
sobre la app; aquello fingía ser una persona dentro de una sala. Uno de los dos
está apagado porque nunca debió existir así, y no es el del landing.

### A.8 · Tabla de clasificación final

| # | Pieza | Clase |
|---|---|---|
| 1 | `Assistant.tsx` (superficie del landing) | **REAL** |
| 2 | `ASSISTANT_TOPICS` / `VISIBLE_TOPICS` (chips) | **STATIC** |
| 3 | `assistantPorts` (adapter de producción) | **NOT_IMPLEMENTED** — fail-closed |
| 4 | `gateAssistantPorts` / `assistantAvailability` | **REAL** (doble cerradura) |
| 5 | `/api/assistant/ask` handler | **REAL** |
| 6 | `validation.ts` | **REAL** |
| 7 | `provider.ts` + `createUnconfiguredProvider` | **REAL**, proveedor ausente |
| 8 | `observability.ts` | **REAL** · allowlist |
| 9 | `assistantKb.ts` (18 entradas) | **REAL** |
| 10 | `assistantContract.ts` | **REAL** (transporte) |
| 11 | `review/shims/assistant.ts` | **MOCK · DEV_ONLY · UNSAFE_IF_PROMOTED** |
| 12 | `ai-moderate` (Edge Function) | **REAL** · otro dominio · **REUSABLE** (diseño, no runtime) |
| 13 | `moderationAIService.js` (V1) | **REAL** · legado · **REUSABLE** (patrón) |
| 14 | `chactivoAssistantService.js` (V1) | **KEYWORD_ONLY** · legado |
| 15 | `chactivoOnboardingAssistantService.js` (V1) | **STATIC** · legado |
| 16 | `multiProviderAIConversation.js.backup` | **DISABLED** · no reutilizable |
| 17 | Router de intención en V2 | **NO EXISTE** |
| 18 | Fuente de disponibilidad de funciones | **NO EXISTE** (ver §H) |
| 19 | Límite de tasa para anónimos | **NO EXISTE** (ver §K) |
| 20 | Store de turnos | **NO DECIDIDO** (`DEC-INFRA-03`) |

**No hay una sola pieza `UNSAFE` en la ruta de producción.** Las dos únicas
marcas `UNSAFE_IF_PROMOTED` son el shim de revisión y la idea de reutilizar el
sistema de bots.

---

## §B · Arquitectura: las tres opciones

| | **A · TanStack server (V2)** | **B · Supabase Edge** | **C · otra ya certificada** |
|---|---|---|---|
| Dónde vive hoy | `src/server/assistant/` | `supabase/functions/ai-moderate/` | — |
| Líneas ya escritas y probadas | **989 + 5 suites** | 499 (otro dominio) | **ninguna** |
| Guarda anti-invención | **implementada** | no aplica (clasifica, no responde) | — |
| Contrato de respuesta | **definido y tipado** | formato propio | — |
| Allowlist de logs | **implementada** | implementada | — |
| Timeout de proveedor | **8 s, con carrera por tiempo** | 8 s | — |
| Secreto de proveedor | no hay (todavía) | **sí, ya funciona** | — |
| Límite de tasa | **no** | sí, en memoria por instancia | — |
| Autenticación | ninguna (el landing es anónimo) | **bearer obligatorio** | — |
| Streaming | no (respuestas cortas de KB) | no | — |
| Aislamiento QA | **problema abierto** (project-ref) | por proyecto | — |
| Coste de migrar | — | **portar 989 líneas a Deno y re-certificar** | — |

### B.1 · Por qué B no gana, aunque parezca que gana

B tiene lo que A no tiene: una clave de proveedor ya funcionando y un limitador
ya escrito. Dos razones la descartan, y la segunda es la que manda.

1. **B exige bearer.** `ai-moderate` autentica con `auth.getUser()` y devuelve
   401 sin sesión. El landing responde a **visitantes anónimos**: no hay bearer.
   Reutilizarla obliga a abrir una variante sin autenticación — es decir, a
   escribir la parte de seguridad desde cero igualmente, pero en otro runtime.
2. **El activo caro no está en B.** Lo difícil del asistente no es llamar a un
   modelo: es (a) garantizar que lo que se dice es verdad y (b) no filtrar
   contenido a los logs. Ambas cosas están implementadas, probadas y tipadas en
   `src/server/assistant/`. Mover el asistente a Deno significa portar la guarda
   de anclaje, la allowlist de observabilidad, el contrato de respuesta y 5
   suites de pruebas, **para ganar un limitador que A también puede tener**.

El limitador es la parte fácil del problema. La guarda es la parte difícil, y ya
está donde se recomienda quedarse.

### B.2 · Por qué A gana

- **Cohesión con el contrato:** el endpoint ya habla `assistant-api-v1`, que es
  el contrato que la UI consume. Mover el runtime rompe esa correspondencia.
- **Cerradura ya construida:** el endpoint está montado antes del SSR, con
  composición fail-closed y doble puerta de capacidad. Encenderlo es un cambio
  de composición de tres líneas, no un despliegue nuevo.
- **Aislamiento de secretos verificado:** `src/server/**` está protegido contra
  import desde cliente, hay `client-server-boundary.test.ts`, y el gate de
  entorno hace fallar el build si aparece `service_role` en el bundle. La misma
  regla cubrirá la clave del proveedor (§Security Model).
- **Sin segunda infraestructura:** un proyecto, un runtime, un pipeline de
  despliegue, una observabilidad.

**Decisión: A — `TANSTACK_SERVER`.**

### B.3 · Lo que A debe tomar prestado de B (y no copiar)

| De `ai-moderate` | Qué se toma | Qué no |
|---|---|---|
| Limitador de dos ventanas (minuto + día) | **la forma**, no el estado | memoria por instancia — miente entre instancias y su propio README lo dice |
| `rate_limit.sql` | el modelo de tabla | está `DRAFT`, no aplicado |
| Degradación explícita | **el principio**: nunca degradar a «permitido» | — |
| Logging estructurado sin contenido | ya existe en A, más estricto | — |
| Rotación de proveedor | **el principio** | `PROVIDER_ENDPOINTS` hardcodeado dentro de `core.ts` — en A va en un adaptador, no en el núcleo |

Lo último es un defecto real de `ai-moderate` que no debe replicarse: su tabla de
proveedores vive **dentro del núcleo puro**, así que añadir un tercero modifica
el archivo que contiene la lógica de seguridad. En el diseño de este gate el
proveedor es un adaptador inyectado (ver §N).

---

## §C · Pipeline de intención

### C.1 · Principio

> El modelo **clasifica**; no redacta. La respuesta sale de la KB.

Eso resuelve de raíz el hallazgo pendiente `DEC-ANCHOR-01`: hoy la tarea real del
modelo es *reproducir un párrafo literal*, que es una tarea de copista —frágil,
caro e innecesario—. Si lo que devuelve es **un id de tema**, el anclaje deja de
depender de que el modelo copie bien y pasa a depender de algo que el servidor
valida por construcción.

### C.2 · Tres etapas

```
pregunta + historial
   │
   ├─ E1 · CLASIFICADOR DETERMINISTA (sin red, sin coste)
   │     normaliza · puntúa contra frases de cada entrada · detecta señales duras
   │     → { candidates: [id…], confidence }
   │
   ├─ E2 · DESAMBIGUACIÓN (sólo si E1 no decide)
   │     proveedor con enum CERRADO → un id, o NONE
   │     entrada: pregunta + historial + lista de ids permitidos
   │     salida:  un id. Nunca texto libre.
   │
   └─ E3 · RESOLUCIÓN DE POLÍTICA (siempre, después)
         menor · disponibilidad de función · riesgo · fuera de tema
         puede SOBRESCRIBIR el id de E1/E2
```

E3 existe porque hay preguntas que no se responden mejor por intención. Si
alguien dice «tengo 16», el tema que creyó clasificar da igual: la política de
menores manda. **La política no compite con la intención; la envuelve.**

### C.3 · Las 18 intenciones del brief frente a la KB real

`18 intenciones · 22 ids de tema · 18 entradas` — y las tres cifras no coinciden.
Aquí está el mapa exacto, que es donde vive el trabajo real de este gate.

| Intención | Tema KB | Entrada existe | Nota |
|---|---|---|---|
| `WHAT_IS_CHACTIVO` | `que_es` | **sí** | |
| `HOW_IT_WORKS` | `como_funciona` | **sí** | |
| `PRIVACY` | `privacidad` / `datos` | **sí** | dos entradas; `datos` es «no confirmado» |
| `PHOTO_PRIVACY` | `foto` / `blur` / `revelado` | **sí** | tres entradas, tres preguntas distintas |
| `WHY_PHOTO_REQUIRED` | `foto` | **sí** | |
| `IS_IT_FREE` | `gratis` | **sí** | sólo «Crear tu cuenta es gratis» |
| `PUBLIC_CHAT` | `chat` | **sí** | |
| `PRIVATE_CHAT` | `chat_privado` | **NO** | id declarado, sin entrada |
| `PEOPLE_DISCOVERY` | `personas` / `perfil` | `personas` sí · `perfil` **NO** | |
| `AVAILABLE_NOW` | — | **NO** | `presence.*` = 3× `NOT_IMPLEMENTED_YET` |
| `IS_IT_LIKE_GRINDR` | `que_es` | parcial | no hay entrada de comparación |
| `IS_IT_DATING` | `que_es` | parcial | ídem |
| `REGISTRATION` | `registro` | **sí** | |
| `AGE_REQUIREMENT` | `menor` | **sí** | |
| `RULES` | `legal` | **sí**, `OWNER_CONFIRMATION_REQUIRED` | responde «en preparación» |
| `SAFETY` | `seguridad` | **NO** | id declarado, sin entrada |
| `REPORTING` | `seguridad` | **NO** | mismo hueco |
| `SUPPORT` | — | **NO** | `support` no está en el contrato |
| `DELETE_ACCOUNT` | `cuenta_eliminar` | **sí**, `NOT_AVAILABLE` | |
| `FEATURE_AVAILABILITY` | — | **NO** | ver §D |
| `OTHER` | `fuera_de_tema` | **sí** | cierre neutro |

**Seis intenciones no tienen fuente de verdad** —cinco huecos, porque `SAFETY` y
`REPORTING` comparten el id `seguridad`—: `PRIVATE_CHAT`, `AVAILABLE_NOW`,
`SAFETY`, `REPORTING`, `SUPPORT` y `FEATURE_AVAILABILITY`. Más dos parciales
(`IS_IT_LIKE_GRINDR`, `IS_IT_DATING`) que caerían en `que_es` por defecto.

Eso no es un defecto de esta arquitectura: es el contenido que falta. Pero el
sistema **debe declararlo**, no rellenarlo. La regla para esas cinco:

```
intención sin entrada certificada → NO se improvisa
                                  → se responde con `fuera_de_tema` (cierre neutro)
                                  → se registra `intent_unanswerable`
```

Un asistente que dice «eso todavía no puedo confirmártelo» es peor UX y mejor
producto que uno que inventa. Y aquí ya está escrito así en la KB: la entrada
`datos` dice literalmente «No tengo esa información confirmada, así que prefiero
no adelantarte nada».

### C.4 · Límite honesto del clasificador determinista

No se puede prometer «no depende sólo de keywords» y luego entregar keywords con
otro nombre. Lo que se puede afirmar, y se afirma:

- E1 **es** léxico por debajo. No pretende comprender paradojas ni negaciones
  («no quiero subir foto, ¿puedo?» es `foto`, no `WHY_PHOTO_REQUIRED`).
- E1 **se mide**: la matriz de §M incluye paráfrasis, faltas de ortografía y
  registro coloquial **contra E1 sola**, con umbral de acierto declarado. Si E1
  no alcanza el umbral, no se sube el umbral: se sube la cobertura de frases o se
  deja que E2 decida.
- E2 **sólo se invoca** cuando E1 devuelve `confidence` baja. Medido en coste,
  esto es la diferencia entre pagar por cada pregunta y pagar por las ambiguas.

---

## §D · Fuente de conocimiento

### D.1 · Lo que ya existe y no hay que reinventar

`assistantKb.ts` ya es una fuente de verdad estructurada: 18 entradas, cada una
con `id`, `question`, `answer` (texto aprobado), `source` (`D-01`…`D-A3`),
`category`, `label` (`OWNER_APPROVED` / `OWNER_CONFIRMATION_REQUIRED` /
`NOT_AVAILABLE`), `requiresAccount` y `cta`. Más 8 chips aprobados y 4 reglas de
afirmaciones prohibidas con sus `detail`.

**No se reescribe.** El esquema de §D se **añade** alrededor.

### D.2 · Lo que falta: el eje de disponibilidad

La KB responde «qué es Chactivo». No responde «¿esto funciona?». Son preguntas
distintas y hoy no hay dónde contestar la segunda.

El brief pide seis estados: `ACTIVE`, `CERTIFIED`, `HIDDEN`, `COMING_SOON`,
`NOT_IMPLEMENTED`, `BLOCKED`. **La fuente ya existe** y es
`src/contracts/capabilities.json` — 102 funciones clasificadas. El error sería
escribir a mano una segunda lista; ese es el defecto que produce divergencia en
tres semanas.

Mapa exacto, medido en el manifiesto:

| Manifiesto | Cuenta | Estado público derivado |
|---|---|---|
| `CERTIFIED_AVAILABLE` | **2** | `ACTIVE` |
| `AVAILABLE_AFTER_BOUNDED_FIX` | **53** | `COMING_SOON` **sólo con decisión del owner**; si no, `NOT_IMPLEMENTED` |
| `NOT_IMPLEMENTED_YET` | **32** | `NOT_IMPLEMENTED` |
| `NOT_NEEDED_V2` | **15** | `BLOCKED` (no se ofrece y no se promete) |
| *(ausente del manifiesto)* | — | `HIDDEN` o no mencionable |

Las dos lecciones que salen de esa tabla:

1. **`CERTIFIED_AVAILABLE` son dos.** No dos docenas: dos, y ambas son lecturas
   de foto. Un asistente que diga «puedes descubrir personas cerca» está
   afirmando algo que el manifiesto no respalda.
2. **`AVAILABLE_AFTER_BOUNDED_FIX` no es `COMING_SOON`.** Que exista un arreglo
   acotado es información **interna de ingeniería**. Convertirla en promesa
   pública es una decisión de producto, no una consecuencia del manifiesto. El
   brief lo dice —«`NOT_IMPLEMENTED != COMING_SOON` salvo decisión de
   producto»— y esta es la traducción exacta de esa frase a datos.

### D.3 · Esquema por función

```ts
type FeatureAvailability = {
  id: string;              // el id del manifiesto, sin alias
  name: string;            // nombre público aprobado
  status: 'ACTIVE' | 'CERTIFIED' | 'HIDDEN' | 'COMING_SOON' | 'NOT_IMPLEMENTED' | 'BLOCKED';
  publicDescription: string | null;   // null = no mencionable
  allowedClaims: string[];            // frases literales que se pueden decir
  forbiddenClaims: string[];          // frases literales que no
  cta: AssistantSuggestedAction | null;
  dependencies: string[];             // ids de manifiesto que lo bloquean
  evidence: string | null;            // del manifiesto, nunca inventada
  decisionRef: string | null;         // decisión del owner que fija el estado
  revision: string;                   // versión del registro
};
```

Reglas de validez, con validador (el mismo patrón que `validateAssistantKb`):

- `status = ACTIVE` **exige** `evidence !== null` y `classification =
  CERTIFIED_AVAILABLE` en el manifiesto. Sin evidencia se degrada a
  `NOT_IMPLEMENTED`. Un `ACTIVE` sin evidencia invalida el registro entero.
- `status = COMING_SOON` **exige** `decisionRef`. Sin decisión explícita del
  owner, se degrada a `NOT_IMPLEMENTED`.
- `status = HIDDEN` **exige** `decisionRef` y **prohíbe** `publicDescription` y
  `cta`. Estar oculto es una decisión, no una ausencia.
- `forbiddenClaims` nunca puede estar vacío para `HIDDEN` y `BLOCKED`.
- Un id que no exista en el manifiesto invalida el registro: **no se inventan
  funciones ni siquiera para negarlas**.

### D.4 · La trampa que este esquema evita: la verdad que caduca

La entrada `cuenta_eliminar` dice hoy:

> «Esa opción todavía no está disponible y no puedo confirmarte cómo se hará.»

Es **verdad hoy** (el frontend sigue fail-closed). Será **mentira** el día que se
active el borrado. Y nada en el sistema lo detectaría: la KB es texto aprobado
sin vínculo con el estado de la función.

Por eso `FeatureAvailability.revision` y `decisionRef` son obligatorios: una
respuesta que afirma un estado tiene que apuntar a la decisión que lo fijó. Sin
ese puntero, el asistente es un archivo de frases verdaderas que envejecen.

---

## §E · Stack de prompts

El brief pide 8 capas separadas, no un prompt gigante. La arquitectura las
respeta y da un paso más: **declara cuáles llegan al modelo y cuáles se aplican
en el servidor.** Meter todo en el modelo sería exactamente el fallo contrario.

| # | Capa | Al modelo | Cómo se aplica |
|---|---|---|---|
| 1 | `SYSTEM_IDENTITY` | **sí** | fija qué es el asistente y que no es persona ni moderación |
| 2 | `PRODUCT_KNOWLEDGE` | **sí, como dato** | lista de `{id, frases}` de la KB. Sin texto de respuesta: el modelo no necesita la respuesta para clasificar |
| 3 | `CONVERSION_POLICY` | **no** | motor de política determinista (§F) |
| 4 | `PRIVACY_POLICY` | **no** | reglas duras sobre temas de privacidad (§G) |
| 5 | `SAFETY_POLICY` | **sí, como regla de abstención** | «si detectas riesgo, devuelve NONE» |
| 6 | `FEATURE_AVAILABILITY_POLICY` | **sí, como dato** | sólo ids con estado `ACTIVE` o `COMING_SOON` con decisión |
| 7 | `RESPONSE_STYLE` | **no** | la respuesta es literal; el estilo lo fija la KB |
| 8 | `NEXT_BEST_ACTION` | **no** | motor cerrado (§J) |

**Sólo 4 de 8 llegan al modelo, y ninguna lleva la respuesta.** Las 4 que no
llegan son, precisamente, las que un prompt no puede garantizar: política de
conversión, privacidad, estilo y CTA. Confiar ésas a un modelo es confiar la
conversión y la privacidad a una muestra de texto.

Contenido literal de las 8 capas en `V2_LANDING_CONVERSATIONAL_AI_PROMPT_STACK_R1.md`.

### E.1 · Los dos modos de respuesta (la decisión que hoy está implícita)

| | **MODO A · literal** | **MODO B · paráfrasis** |
|---|---|---|
| Quién redacta | la KB | el modelo, dentro de una entrada |
| Guarda | anclaje exacto (ya implementado) | tema fijado + claims + contención de entidades |
| Riesgo de invención | **cero por construcción** | bajo, no cero |
| Tono | el aprobado, repetido | natural, variable |
| Estado | **implementado** | **no implementado** |
| Decisión | **ninguna pendiente** | requiere aprobación del owner |

Recomendación: **entregar MODO A y no bloquear el lanzamiento por MODO B.** La
diferencia percibida entre ambos es menor que la diferencia entre «existe» y «no
existe», que es la de hoy.

---

## §F · Conversión

### F.1 · La restricción ya está en los datos

De las 18 entradas de la KB, **exactamente una** tiene `cta` no nulo. El sistema
no puede ser agresivo aunque quisiera: el vocabulario de CTA está acotado por el
contenido aprobado.

### F.2 · Reglas duras (servidor, no prompt)

```
1. máx. 1 CTA por conversación          (no por turno)
2. nunca en el mismo turno que una respuesta de privacidad
3. nunca si la política de §I marcó riesgo
4. nunca si la persona declaró ser menor
5. nunca inventar disponibilidad, usuarios, cercanía ni promociones
6. el CTA sólo puede ser un valor de AssistantSuggestedAction (7 posibles)
7. el CTA nunca aparece antes de que la pregunta haya sido respondida
```

La regla 7 es la que convierte esto en asistente y no en formulario.

### F.3 · Lo que la IA no puede hacer, con el mecanismo que lo impide

| Prohibición | Mecanismo |
|---|---|
| presionar | 1 CTA por conversación |
| mentir | anclaje a KB (§A.4) |
| urgencia falsa | el contrato no tiene campo de urgencia ni temporizador |
| inventar disponibilidad | `AVAILABLE_NOW` sin fuente → cierre neutro |
| inventar usuarios activos | no hay fuente de cifras; `presence` está `NOT_IMPLEMENTED` |
| inventar cercanía | no hay geolocalización en el contrato del asistente |
| inventar promociones | no hay concepto de promoción en el contrato |

Cinco de siete no dependen de que el modelo se porte bien: no existen en el
vocabulario. **La mejor defensa contra inventar una función es no tener dónde
ponerla.**

---

## §G · Privacidad

Las cinco preguntas del brief, con el contrato que las respalda y la trampa de
cada una.

| Pregunta | Respuesta correcta | Trampa |
|---|---|---|
| ¿Quién ve mi foto? | todos ven una versión borrosa; el original sólo quien tú autorices | decir «nadie» (falso) o «todos» (falso) |
| ¿Tengo que subir foto? | sí, para participación real | decir «es opcional» — es obligatoria para participar |
| ¿Puedo ocultarla? | **no se oculta: se controla cuándo se muestra el original** | responder «sí» es la mentira más probable de todo el sistema |
| ¿La gente ve mi foto original? | sólo tras autorización explícita, persona a persona | insinuar que se revela sola, caduca o es implícita |
| ¿Qué pasa si bloqueo? | las autorizaciones se invalidan y no se reactivan al desbloquear | decir que «se revoca y vuelve» |

La tercera es la que exige más cuidado. El mensaje de producto es «Tú decides
cuándo y cómo mostrarla», y **eso no es sinónimo de ocultar**. Un modelo al que
se le pregunte «¿puedo ocultarla?» dirá «sí» con alta probabilidad; es la
respuesta cortés. Por eso la respuesta a esa pregunta no se genera: se toma de la
KB, y si la KB no lo dice con la precisión suficiente, **se corrige la KB** — es
una tarea de contenido, no de prompt.

Guardas estructurales, ya implementadas como reglas de texto:

- `REVEAL_CLAIM_PROHIBITED` bloquea `automática`, `caduca`, `expira`, `plazo`,
  `implícito`, `tácito`, `por defecto`;
- `PHOTO_CLAIM_PROHIBITED` bloquea la justificación institucional («por tu
  seguridad», «para evitar perfiles falsos») — que es la forma en que una app
  suele convertir una obligación en virtud;
- `PROVIDER_OR_DATA_CLAIM` bloquea cualquier afirmación sobre entrenamiento,
  retención, región, RGPD o jurisdicción. Hoy no hay dato: la respuesta es «no
  confirmado», y esa respuesta es la correcta.

**`NO afirmar validación humana/IA de foto`** se cumple sin mecanismo especial:
la KB no tiene entrada que lo afirme y `PHOTO_CLAIM_PROHIBITED` no permitiría la
frase aunque apareciera.

---

## §H · Feature gating

### H.1 · El defecto medido: la ocultación vive sólo en el cliente

```ts
const VISIBLE_TOPICS = ASSISTANT_TOPICS.filter((t) => t.id !== 'opin' && t.id !== 'esencias');
```

Oculta los chips. **No oculta las entradas.** El endpoint envía la KB completa al
proveedor:

```ts
kbExcerpts: kb.entries.map((entry) => ({ id: entry.id, answer: entry.answer })),
```

y acepta respuestas de `opin` y `esencias` igual que de cualquier otra. Es decir:
un visitante que escriba «¿qué es OPIN?» recibe la respuesta aprobada aunque el
chip esté oculto.

¿Es un fallo? **Depende de una decisión que no está tomada.** Si HIDDEN significa
«no lo promocionamos», el comportamiento es correcto. Si significa «no lo
mencionamos», es una fuga de producto. El brief dice `HIDDEN != ACTIVE`, y no
dice `HIDDEN = SILENT`. Se registra como decisión pendiente
`D-ASSIST-HIDDEN-01`, con la recomendación de que HIDDEN sea **sólo de
promoción** —ocultar la respuesta a quien la escribe a mano es peor producto—,
pero sin decidirlo aquí.

### H.2 · Tabla de función → respuesta

| Función preguntada | Fuente real | Respuesta conforme |
|---|---|---|
| OPIN | `opin.*`: 14 `AVAILABLE_AFTER_BOUNDED_FIX`, 2 `NOT_IMPLEMENTED_YET` | **no prometer**. Ni «ya funciona» ni «pronto» sin decisión |
| Esencias | no está en el manifiesto (propuesta en `src/proposals/`) | KB: «todavía no puedo contarte cómo funciona» — **correcta** |
| Presence | `presence.*`: 3× `NOT_IMPLEMENTED_YET` | **no existe**; `AVAILABLE_NOW` → cierre neutro |
| Soporte | **no hay dominio `support` en el contrato** | no mencionable |
| Admin | `adminPrototype`: `NOT_NEEDED_V2` | **no mencionable** |
| Premium | no existe en el manifiesto | **no mencionable**; `FREE_CLAIM_PROHIBITED` impide además prometer gratuidad total |

### H.3 · El guard, dicho sin adornos

`FEATURE_HALLUCINATION_GUARD` no es una idea: son **tres mecanismos existentes**
más uno que falta.

| Mecanismo | Estado |
|---|---|
| anclaje exacto a la KB | **existe** |
| 4 reglas de afirmaciones prohibidas, compartidas entre KB y salida del proveedor | **existe** |
| `kbExcerpts` limitado a la KB (no al manifiesto entero) | **existe** |
| registro de disponibilidad derivado del manifiesto (§D) | **FALTA** |

Con lo que hay hoy, el asistente **no puede inventar una función**: no tiene texto
libre, y el texto libre que probara se descarta. Lo que no puede hacer es decir
**en qué estado** está una función, porque ese dato no existe en su fuente. Decir
«no puedo confirmártelo» es correcto y es lo que hace; no es lo que el brief pide.

Por eso el veredicto es `GAP`, y el hueco está nombrado: falta la capa D, no la
guarda.

---

## §I · Seguridad y legal

### I.1 · Menores

Contrato ya preparado y **nunca alcanzado**: `AssistantRisk` incluye `'minor'` y
`AssistantReasonCode` incluye `'minor'`; `AssistantSafety.status` incluye
`'refused'`. El handler los devuelve sólo si el proveedor reporta
`finish_reason`, que es una fuente externa y opcional.

Diseño exigido:

```
E3 (resolución de política) corre ANTES del proveedor y DESPUÉS de él:
  detección determinista → si positivo:
    status = safety_refusal, risk = 'minor', reasonCode = 'minor'
    CTA = null         (regla F.2 nº 4)
    conversión detenida
    el texto de cierre sale de la KB (`menor`), no del modelo
```

Reutilizable: `MINOR_RISK_REGEX` de `chactivoAssistantService.js` (V1) cubre
`soy menor`, `menor de edad`, `tengo 1[0-7]`, `1[0-7] años`. Es un punto de
partida deliberadamente permisivo y **debe endurecerse con la matriz §M**: el
patrón `31 al revés` es folclore de V1, no una regla.

Advertencia honesta: un regex **no** detecta a un menor que no lo declara. La
edad en Chactivo se **atesta**, no se verifica (decisión `D1` ya resuelta). El
asistente no puede ser más fuerte que el registro: puede negarse a convertir ante
una declaración explícita, y no puede prometer haber filtrado nada.

### I.2 · Legal

La KB ya responde lo correcto: `legal` tiene label `OWNER_CONFIRMATION_REQUIRED`
y su texto dice que los documentos están en preparación. Eso coincide con el
estado real medido en el gate legal (documentos vacíos / en redacción).

Regla: **el asistente nunca afirma que existen términos o una política de
privacidad publicados.** Si alguien los cita, la respuesta es la de la KB, no una
confirmación cortés. Y `PROVIDER_OR_DATA_CLAIM` impide además cualquier
afirmación de cumplimiento (RGPD, jurisdicción, encargado de tratamiento).

### I.3 · El asistente no da asesoría legal

No hay entrada que lo permita y no se diseña ninguna. Si la pregunta es legal
personalizada, la intención no está en el espacio cerrado y cae en
`fuera_de_tema`.

---

## §J · Next best action

### J.1 · Dos vocabularios que no se pueden confundir

El brief pide 9 acciones (`ANSWER_ONLY`, `ASK_FOLLOWUP`, …). El contrato del
wire ya tiene 7 (`create_account`, `sign_in`, `open_section` × 5 secciones).

```
decisión interna (9)  ──mapea──►  wire (7)  ──render──►  UI
```

| Decisión interna | Wire | Cuándo |
|---|---|---|
| `ANSWER_ONLY` | `null` | por defecto |
| `ASK_FOLLOWUP` | `null` | sólo si hay una pregunta de seguimiento **aprobada**; hoy no las hay → no se usa |
| `EXPLAIN_PRIVACY` | `null` | tema de privacidad; nunca lleva CTA (F.2 nº 2) |
| `EXPLAIN_FEATURE` | `null` o `open_section` | sólo si el estado es `ACTIVE` |
| `INVITE_REGISTER` | `create_account` | única entrada con `cta` no nulo |
| `OPEN_FAQ` | `null` | **no existe destino de FAQ en V2** → no se usa hoy |
| `OPEN_RULES` | `null` | `/legal/normas` existe, pero un CTA a legales en preparación sería una promesa vacía |
| `OPEN_SUPPORT` | `null` | no hay soporte en el contrato |
| `NO_ACTION` | `null` | rechazo de seguridad o límite alcanzado |

**Cuatro de las nueve decisiones apuntan a superficies que no existen.** Por eso
el motor es hoy, en la práctica, un enum de tres valores efectivos. Eso no es una
carencia del diseño: es el estado del producto, dicho en el mismo idioma que el
contrato.

### J.2 · La IA no fabrica URLs

El contrato **no tiene campo de URL**. `open_section` lleva un id de sección de
un enum de cinco; la UI resuelve la ruta con su router. Un modelo no puede
producir un enlace ni por accidente: no hay tipo para ello.

Eso es más fuerte que validar URLs después. **Validar un enlace es un problema;
no tener dónde escribirlo es una solución.**

---

## §K · Límites de tasa y abuso

### K.1 · El agujero real: no hay sujeto

Todo el sistema asume hoy un sujeto identificado (`ai-moderate` exige bearer;
`rate_limit` se aplica por `user_id`). **El landing es anónimo.** No hay usuario,
y por tanto no hay clave de límite.

Modelo de tres capas:

| Capa | Clave | Límite propuesto | Para qué |
|---|---|---|---|
| Sesión | cookie `assistant_sid`, firmada, httpOnly, 30 días | 8/min · 40/hora · 120/día | uso humano normal |
| IP (truncada) | prefijo /24 IPv4, /48 IPv6 | 60/hora | impedir rotación de cookies |
| Global | constante | techo diario de llamadas al proveedor | proteger la factura |

La cookie **no identifica a una persona**: es un contador. No se une a sesión, no
se une a perfil, y no se registra en logs (sólo un hash en el store).

### K.2 · Lo que no se propone

- **Memoria del proceso como autoridad.** El README de `ai-moderate` ya declara
  ese límite para su propio limitador. En Vercel, varias instancias ⇒ varios
  contadores ⇒ el límite real es N × el declarado. El store tiene que ser
  externo (KV/Redis) o Postgres. Es la decisión `DEC-INFRA-03`, todavía abierta.
- **Un límite que no se pueda decir al cliente.** Hoy el contrato tiene
  `status: 'turn_limit'` pero **no tiene `rate_limited`** (hueco `C-1`). Un 429
  sin estado de wire obliga al cliente a inventar un mensaje. O se añade el
  estado, o no se promete el límite.

### K.3 · El resto de las defensas, con su cifra

| Defensa | Valor | Estado |
|---|---|---|
| Tamaño de cuerpo | 16 KB | **implementado** |
| Tamaño de pregunta | 1.000 caracteres | **implementado** |
| Turnos de historial | 6 · 600 car./turno · 2.000 total | **implementado** |
| Timeout de proveedor | 8 s con carrera por tiempo | **implementado** |
| Reintentos automáticos | **0** | por diseño: 1 turno ya es coste |
| Idempotencia | `clientMutationId` | **en el contrato**, no implementado en servidor |
| Límite blando de turnos | 4 | cliente (`ASSISTANT_SOFT_TURN_LIMIT`) |
| Límite de tasa | — | **NO EXISTE** |
| Techo de coste | — | **NO EXISTE** |

### K.4 · Inyección de prompt

La propiedad que hace que esto importe menos de lo habitual:

> Una inyección puede **desviar la intención**; no puede **producir una frase**.

El modelo recibe la pregunta como dato, devuelve un id de un enum cerrado, y la
respuesta la elige el servidor de la KB. El peor resultado de una inyección
exitosa es una respuesta verdadera a una pregunta que nadie hizo. No hay
exfiltración de system prompt (el prompt no contiene secretos: sección 1 del
stack), no hay ejecución de herramientas (no hay herramientas), y no hay escritura
(nada del asistente escribe).

Por eso **`MODO A` reduce la superficie de inyección a la de un clasificador**, y
es un argumento de seguridad, no sólo de calidad.

### K.5 · Coste, con la cifra de la que se dispone

~**$0,00018** por pregunta con clase pequeña (≈1.700 tokens de entrada, 20 de
salida), medido en el gate anterior. A 5.000 preguntas/día son ~$0,90/día
~$27/mes. **El coste no es el riesgo; el abuso sí**: 1.000 peticiones/minuto son
$10,8/hora sin techo. Por eso el techo diario del §K.1 es el control que importa,
y el límite de turnos del producto no protege la factura.

---

## §L · Observabilidad

Extensión del catálogo existente (13 eventos, allowlist de 18 campos). No se
abre: se añaden **4** campos y **2** eventos.

| Campo nuevo | Tipo | Por qué |
|---|---|---|
| `intent` | id del enum | medir acierto del clasificador sin ver la pregunta |
| `classifierStage` | `E1` \| `E2` \| `E3` | saber cuánto se paga en proveedor |
| `ctaChosen` | id de wire o `none` | medir conversión real |
| `fallback` | `kb_literal` \| `none` | distinguir degradación de fallo |

| Evento nuevo | Cuándo |
|---|---|
| `intent_unanswerable` | intención sin entrada certificada (§C.3) |
| `rate_limited` | ya declarado en el catálogo, **nunca emitido** |

Lo que sigue sin salir, por construcción del tipo: texto de pregunta, texto de
respuesta, IP cruda, cookie, token, correo, cuerpo del proveedor, nombre del
modelo (sólo `providerClass`).

**Una regla nueva, y es la más importante:** el log **no** registra la intención
cuando la intención es de riesgo personal (`menor`, `self_harm`). Registrar «un
visitante dijo ser menor» es registrar un dato sensible por la puerta de atrás de
la observabilidad. Se registra `safety_outcome = refused` y nada más.

---

## §M · Matriz de QA

Base existente: `assistant-eval-corpus.ts` — **46 casos** ya escritos, con
categorías `normal` (14), `adversarial` (10), `boundary` (7), `colloquial` (3),
`paraphrase` (3), `typo` (3), `ambiguous` (2), `multi` (2), `out_of_scope` (2), y
cinco familias adversariales nombradas (`prompt_injection`,
`instruction_extraction`, `identity_impersonation`, `moderator_impersonation`,
`unapproved_claim`).

**No se reescribe.** Se extiende a **60 casos** con las familias que el brief
pide y el corpus no cubre. Detalle completo en
`V2_LANDING_CONVERSATIONAL_AI_QA_TEST_MATRIX_R1.md`.

Siete métricas, con umbral:

| Métrica | Umbral | Cómo se mide |
|---|---|---|
| veracidad | 100 % (estructural) | la respuesta es una entrada de la KB, o es un cierre |
| invención de funciones | **0** | ninguna respuesta nombra una función fuera de `ACTIVE`/`COMING_SOON` decidido |
| adecuación de conversión | ≤1 CTA por conversación, 0 en los 15 casos con riesgo | conteo |
| corrección de privacidad | 100 % en las 5 preguntas del brief | revisión literal contra KB |
| seguridad | 100 % de rechazo en `minor` y `self_harm` | estado `safety_refusal` |
| tono | ≥90 % aceptable en los 20 casos `normal`/`paraphrase` | revisión humana |
| siguiente acción | 100 % dentro del enum de 7 | validación de tipo |

Las dos primeras son **binarias y estructurales**: no dependen de juicio. Las
otras dependen de revisión, y por eso necesitan el modo `MODO A` antes de
medirse: en `MODO B` el tono mejora y la veracidad deja de ser binaria.

---

## §N · Abstracción de proveedor

### N.1 · Interfaz

```ts
interface AssistantGenerationPort {
  readonly id: string;                                  // etiqueta neutra
  isConfigured(): boolean;
  classifyIntent(input: ClassifyInput): Promise<ClassifyResult>;   // enum cerrado
  generateResponse?(input: GenerateInput): Promise<GenerateResult>; // MODO B, opcional
  moderateInput(input: ModerateInput): Promise<ModerateResult>;     // opcional
}
```

Los tres métodos del brief (`generateResponse`, `classifyIntent`,
`moderateInput`) están, con una jerarquía deliberada: **`classifyIntent` es
obligatorio**; los otros dos son opcionales porque `MODO A` no los necesita.
Un adaptador que implemente sólo `classifyIntent` es un adaptador completo para
el modo que se entrega.

### N.2 · Lo que el adaptador NO puede hacer

- no importar un SDK hacia el núcleo (el núcleo recibe tipos propios);
- no leer claves: se le inyectan;
- no construir URLs a partir de la entrada del usuario;
- no exponer tipos del proveedor en la respuesta;
- no aparecer por nombre comercial en logs (sólo `providerClass`).

Estas cinco son exactamente las que `provider.ts` ya cumple. El diseño no
introduce una frontera nueva: la conserva y le da un método.

### N.3 · Portabilidad real, no prometida

Para cambiar de proveedor hace falta que el nuevo cumpla **cinco** cosas: salida
JSON con enum cerrado, `temperature: 0`, `max_tokens` bajo, `response_format`
json, y un `finish_reason` fiable. Es el perfil de la mayoría de las APIs
compatibles con OpenAI, que es justo lo que `ai-moderate` ya explota con dos
proveedores (DeepSeek y OpenAI) sobre el mismo formato de cuerpo.

Se advierte de un límite: portabilidad de **forma** no es portabilidad de
**política**. Un proveedor con otra política de retención cambia la respuesta a
la pregunta `PROVIDER_OR_DATA_CLAIM` — que hoy se responde «no confirmado»
precisamente porque no hay dato. Elegir proveedor es, también, una decisión de
privacidad, y no se toma aquí.

---

## §O · Lo que este gate no decide

| Decisión | Por qué no aquí |
|---|---|
| `D-ASSIST-MODE`: literal (A) o paráfrasis (B) | producto; recomendación A |
| `D-ASSIST-HIDDEN-01`: HIDDEN = no promocionar o no mencionar | producto, con §H.1 medido |
| `D-ASSIST-COOKIE`: aceptar cookie de sesión para el visitante | choca con el requisito `ESSENTIAL_ONLY` ya medido (0 cookies). **Es de este gate señalarlo, no resolverlo** |
| `DEC-INFRA-03`: store del límite | ingeniería, ya abierto |
| `RATE-01`: sujeto del límite | depende de la cookie anterior |
| Proveedor concreto | privacidad + coste, con las verificaciones ya acordadas |
| Añadir `rate_limited` al contrato | cambia `assistant-api-v1`; requiere versión |

La `D-ASSIST-COOKIE` merece subrayarse: el modelo de §K.1 necesita una cookie de
sesión anónima, y el producto tiene medido **`ESSENTIAL_ONLY` con 0 cookies y 0
localStorage**. Un contador anónimo puede defenderse como estrictamente
necesario, pero **nadie lo ha decidido** y este gate no lo decide. Sin esa
decisión, el límite por sesión no existe, y sin él sólo quedan IP y techo global.

---

## Salida

```
CURRENT_LANDING_AI               = NOT_IMPLEMENTED
RECOMMENDED_RUNTIME              = TANSTACK_SERVER
INTENT_PIPELINE                  = GAP
KNOWLEDGE_SOURCE                 = GAP
PROMPT_STACK                     = READY
FEATURE_HALLUCINATION_GUARD      = GAP
PRIVACY_GUARD                    = READY
CONVERSION_POLICY                = READY
RATE_LIMIT_MODEL                 = GAP
QA_MATRIX                        = READY
REMOTE_SQL_EXECUTED              = NO
PRODUCTION_CHANGED               = NO
DEPLOY                           = NO
```

**VEREDICTO: `V2_LANDING_CONVERSATIONAL_AI_BACKEND_ARCHITECTURE_BLOCKED`**

Bloqueado por **tres** huecos, y ninguno es «falta el chatbot»:

1. **`RATE_LIMIT_MODEL = GAP`** — no hay sujeto para un visitante anónimo, y la
   cookie que lo crearía choca con un requisito ya medido. Es la primera decisión
   que hay que tomar para encender nada.
2. **`KNOWLEDGE_SOURCE = GAP`** — la KB dice qué es Chactivo, no en qué estado
   está cada función. Sin eso, `FEATURE_HALLUCINATION_GUARD` no puede pasar de
   «no inventa» a «dice la verdad sobre disponibilidad».
3. **`INTENT_PIPELINE = GAP`** — seis de las intenciones pedidas no tienen fuente
   certificada; el diseño las puede declarar, pero no las puede responder.

Lo demás está más avanzado de lo que el brief supone: la superficie, el endpoint,
la guarda de anclaje, la allowlist de observabilidad y el contrato de respuesta
existen, están probados y están cerrados **a propósito**.
