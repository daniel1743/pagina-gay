# V2 · Esquema de conocimiento del asistente del landing

**Archivo:** `V2_LANDING_CONVERSATIONAL_AI_KNOWLEDGE_SCHEMA_R1.md`
**Gate:** `V2_LANDING_CONVERSATIONAL_AI_BACKEND_ARCHITECTURE_R1`
**Clase:** `DESIGN_ONLY` · **no implementado**
**Fecha:** 2026-10-29

> **NO Production. NO deploy. NO remote SQL.**

---

## §0 · Dos fuentes, no una

El asistente necesita responder dos preguntas distintas y hoy sólo tiene una
fuente:

| Pregunta | Fuente | Estado |
|---|---|---|
| **¿Qué es Chactivo?** | `assistantKb.ts` — 18 entradas aprobadas | **existe** |
| **¿Esto funciona?** | no hay | **falta** |

Este documento no reescribe la primera. Define la segunda y la une a la primera,
porque un asistente que sabe qué es algo pero no si funciona es exactamente el
que inventa.

---

## §1 · La fuente de la segunda pregunta ya existe

`src/contracts/capabilities.json` — 102 funciones, cada una con `operation`,
`classification`, `available`, `evidence`, `reasonCode`, `physicalSubstrate`,
`missing`, `phase`. Es el manifiesto que gobierna `src/v2/capability.ts` y por
tanto lo que la UI deja hacer.

**El registro de disponibilidad se DERIVA del manifiesto.** No se escribe a mano.
Una segunda lista escrita a mano diverge en semanas, y cuando diverge el
asistente empieza a mentir sin que nadie lo note.

Distribución medida:

| `classification` | Cuenta | Lectura pública |
|---|---|---|
| `CERTIFIED_AVAILABLE` | **2** | se puede afirmar que funciona |
| `AVAILABLE_AFTER_BOUNDED_FIX` | **53** | sustrato existe, arreglo acotado pendiente. **No es una promesa** |
| `NOT_IMPLEMENTED_YET` | **32** | no existe |
| `NOT_NEEDED_V2` | **15** | no se ofrece en V2 |
| **total** | **102** | |

Dos de 102. Esa cifra es la que impide que un asistente generado suene bien y
mienta: el producto real está al principio de su construcción, y el asistente
tiene que sonar como el producto, no como el folleto.

---

## §2 · Esquema

```ts
type FeatureStatus =
  | 'ACTIVE'           // funciona y se puede afirmar
  | 'CERTIFIED'        // certificado, no expuesto en el landing
  | 'HIDDEN'           // existe, se decidió no promocionar
  | 'COMING_SOON'      // se decidió prometerlo; con decisión explícita
  | 'NOT_IMPLEMENTED'  // no existe
  | 'BLOCKED';         // depende de algo que no está resuelto

type FeatureAvailability = Readonly<{
  /** Exactamente el `operation` del manifiesto. Sin alias, sin prefijos nuevos. */
  id: string;

  /** Nombre público aprobado. `null` = no se nombra en público. */
  name: string | null;

  status: FeatureStatus;

  /** Sólo si `name !== null`. Texto aprobado, no generado. */
  publicDescription: string | null;

  /** Frases literales que SÍ se pueden decir de esta función. */
  allowedClaims: readonly string[];

  /** Frases literales que NUNCA se pueden decir. Nunca vacío para HIDDEN/BLOCKED. */
  forbiddenClaims: readonly string[];

  /** Sólo `ACTIVE` puede llevar CTA de sección. */
  cta: AssistantSuggestedAction | null;

  /** Operaciones del manifiesto que bloquean ésta. */
  dependencies: readonly string[];

  /** Copiado del manifiesto. `null` si el manifiesto no lo trae. */
  evidence: string | null;

  /** Decisión del owner que fija el estado público. Obligatorio salvo NOT_IMPLEMENTED. */
  decisionRef: string | null;

  /** Versión del registro, no de la función. */
  revision: string;
}>;
```

### 2.1 · Por qué cada campo existe

| Campo | Sin él… |
|---|---|
| `id` = `operation` | aparecen alias («opin», «Opin», `opin.post`) y el cruce con el manifiesto se rompe |
| `evidence` copiado | alguien escribirá una evidencia plausible en lugar de una medida |
| `decisionRef` | `COMING_SOON` se convierte en una promesa que nadie hizo |
| `forbiddenClaims` | se prohíbe lo que se le ocurrió al redactor, no lo que importa |
| `dependencies` | al encender algo se olvida lo que lo bloqueaba |
| `revision` | no se puede detectar que el registro envejeció |

---

## §3 · Validador

El mismo patrón de `validateAssistantKb`: devuelve `{ ok, issues[] }`, y si hay un
solo issue el registro **no es utilizable** — no se degrada a «parcialmente
válido».

```ts
function validateFeatureRegistry(registry): { ok: boolean; issues: Issue[] }
```

| Regla | Código | Efecto |
|---|---|---|
| `id` existe en `capabilities.json` | `UNKNOWN_FEATURE` | invalida |
| `ACTIVE` ⇒ manifiesto `CERTIFIED_AVAILABLE` | `ACTIVE_WITHOUT_CERTIFICATION` | invalida |
| `ACTIVE` ⇒ `evidence !== null` | `ACTIVE_WITHOUT_EVIDENCE` | invalida |
| `COMING_SOON` ⇒ `decisionRef !== null` | `PROMISE_WITHOUT_DECISION` | invalida |
| `HIDDEN` ⇒ `publicDescription === null` y `cta === null` | `HIDDEN_IS_ADVERTISED` | invalida |
| `HIDDEN` o `BLOCKED` ⇒ `forbiddenClaims.length > 0` | `NO_FORBIDDEN_CLAIMS` | invalida |
| `name === null` ⇒ `publicDescription === null` | `DESCRIBES_UNNAMED` | invalida |
| ninguna `allowedClaim` contiene una frase de `ASSISTANT_PROHIBITED_CLAIMS` | `ALLOWED_CLAIM_PROHIBITED` | invalida |
| `cta !== null` ⇒ `status === 'ACTIVE'` | `CTA_ON_UNFINISHED` | invalida |
| `dependencies` sólo contiene ids del manifiesto | `UNKNOWN_DEPENDENCY` | invalida |
| `revision` no vacía | `REVISION_MISSING` | invalida |

Las dos que más van a saltar en la práctica son `ACTIVE_WITHOUT_EVIDENCE` —porque
es tentador marcar activo lo que «casi está»— y `PROMISE_WITHOUT_DECISION`.

---

## §4 · Derivación desde el manifiesto

```
                     capabilities.json
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
CERTIFIED_AVAILABLE   AVAILABLE_AFTER_       NOT_IMPLEMENTED_YET
      + evidence         BOUNDED_FIX
        │                   │                   │
        ▼                   ▼                   ▼
      ACTIVE          (decisión owner)     NOT_IMPLEMENTED
                    ┌────┴────┐
                    ▼         ▼
               COMING_SOON  NOT_IMPLEMENTED
                            (por defecto)
                            
        NOT_NEEDED_V2 ──────────────► BLOCKED
```

**`AVAILABLE_AFTER_BOUNDED_FIX` no se promociona nunca solo.** Es información de
ingeniería («el sustrato existe y hay un arreglo acotado»), no una promesa de
producto. Sin `decisionRef`, el estado público es `NOT_IMPLEMENTED`, y esa es la
posición conservadora correcta: el fallo caro es prometer y no entregar.

`HIDDEN` no se deriva de nada: es una decisión pura del owner, y por eso exige
`decisionRef` incluso cuando la función está certificada.

---

## §5 · Las funciones del brief, con su estado real

| Función | Manifiesto | Estado público | Se puede decir |
|---|---|---|---|
| **OPIN** | `opin.*` — 16 ops: 14 `AVAILABLE_AFTER_BOUNDED_FIX`, 2 `NOT_IMPLEMENTED_YET` | `NOT_IMPLEMENTED` (pendiente `decisionRef`) | que es una sección de Chactivo, si la KB lo aprueba; **no** que funciona |
| **Esencias** | **no está en el manifiesto** — propuesta en `src/proposals/essences.ts` | `NOT_IMPLEMENTED` | lo que dice la KB: «todavía no puedo contarte cómo funciona» |
| **Presence** | `presence.*` — 3× `NOT_IMPLEMENTED_YET` | `NOT_IMPLEMENTED` | nada sobre gente conectada |
| **Soporte** | **no hay dominio `support` en el contrato** | `BLOCKED` | no se menciona |
| **Admin** | `adminPrototype` — `NOT_NEEDED_V2` | `BLOCKED` | no se menciona |
| **Premium** | **no existe** | `BLOCKED` | no se menciona; además `FREE_CLAIM_PROHIBITED` impide la promesa inversa |
| **Foto borrosa** | `photo.readBlurred` — `CERTIFIED_AVAILABLE` | **`ACTIVE`** | **sí**: existe versión borrosa |
| **Foto original** | `photo.readOriginal` — `CERTIFIED_AVAILABLE` | **`ACTIVE`** | **sí**: existe lectura autorizada del original |

Las dos últimas son, literalmente, las únicas dos funciones del producto que el
asistente puede afirmar. Todo lo demás es «no confirmado» o silencio.

### 5.1 · Récord de ejemplo

```json
{
  "id": "photo.readBlurred",
  "name": "Foto borrosa",
  "status": "ACTIVE",
  "publicDescription": "Todo el mundo ve una versión borrosa de tu foto.",
  "allowedClaims": [
    "Todo el mundo ve una versión borrosa.",
    "El original no se muestra salvo que tú lo autorices."
  ],
  "forbiddenClaims": [
    "Se revela automáticamente.",
    "Caduca o expira.",
    "Puedes ocultar tu foto."
  ],
  "cta": null,
  "dependencies": ["photo.readOriginal"],
  "evidence": "CERTIFIED_AVAILABLE — 107/107 endpoint+adapter",
  "decisionRef": "D-PHOTO-SELF-01",
  "revision": "feature-registry-v1"
}
```

Nota del último `forbiddenClaims`: **«Puedes ocultar tu foto» es una frase que el
usuario invitará a decir** y que es falsa. Prohibirla como texto es más fiable
que esperar a que nadie la escriba.

---

## §6 · Cómo se une con la KB existente

Dos registros, dos propósitos, un solo texto al final:

```
intención ──► tema KB ──► respuesta literal       (qué es)
     │
     └──────► featureId ──► estado ──► allowed/forbidden  (¿funciona?)
```

Regla de composición:

1. La **respuesta** siempre es el texto de la KB. El registro de funciones **no**
   produce texto de respuesta.
2. El registro de funciones **puede vetar** una respuesta: si la entrada de la KB
   afirma algo que contradice el `status` (por ejemplo, una entrada de OPIN que
   dijera «ya puedes publicar»), se sustituye por el cierre neutro.
3. Un tema KB **puede** declarar `featureId`. Si no lo declara, no hay control de
   disponibilidad para él — y eso se detecta en validación: todo tema que nombre
   una función debe tener `featureId`.

### 6.1 · El vínculo que hoy falta

`AssistantKbEntry` no tiene `featureId`. Sin él, una entrada puede describir una
función que cambió de estado sin que nada lo detecte. Es un campo aditivo, sin
romper nada:

```ts
type AssistantKbEntry = {
  // …existente
  featureId: string | null;   // ← nuevo, aditivo
};
```

Y una regla de validación: `featureId !== null` ⇒ debe existir en el registro y
su `status` no puede ser `BLOCKED`.

---

## §7 · Versionado y caducidad

### 7.1 · Tres versiones que no son la misma

| Versión | Qué cambia | Quién la mueve |
|---|---|---|
| `assistant-kb-v1` | texto aprobado de las respuestas | owner, por decisión |
| `feature-registry-v<n>` | estado público de las funciones | derivación del manifiesto |
| `assistant-api-v1` | forma del wire | ingeniería, con versión nueva |

Hoy va todo dentro de `kbVersion` y `rulesetVersion`. El registro necesita la
suya porque cambia por una razón distinta: **el manifiesto cambia cada vez que se
certifica algo**, y eso no debe obligar a re-aprobar texto.

### 7.2 · La verdad que caduca

El ejemplo ya está en el repo:

```ts
{ id: 'cuenta_eliminar',
  answer: 'Esa opción todavía no está disponible y no puedo confirmarte cómo se hará.',
  label: 'NOT_AVAILABLE' }
```

Correcto hoy. Falso el día que se active el borrado. Y **nada lo detectaría**.

Con el registro: `cuenta_eliminar` declara `featureId: 'account.delete'`; el día
que esa operación pase a `CERTIFIED_AVAILABLE`, el validador emite
`KB_ENTRY_STALE` y el texto deja de servirse hasta que se re-apruebe. Eso es todo
el mecanismo: un cruce de dos campos.

### 7.3 · Regla de revisión

```
cada vez que cambia capabilities.json
  → se revalida el registro
  → toda entrada con featureId cuyo status cambió = STALE
  → las entradas STALE se sirven con el cierre neutro, no con el texto viejo
```

Servir el cierre neutro es peor UX y mejor producto que servir una frase que era
verdadera el mes pasado.

---

## §8 · Datos prohibidos en el registro

El registro es contenido público. No puede contener:

- `indications` internas (`"missing"`, `"physicalSubstrate"`, `"phase"`) — son
  vocabulario de ingeniería y en público se leerían como excusas;
- nombres de decisiones internas en `publicDescription`;
- cifras de usuarios, disponibilidad, tiempos de respuesta o cercanía;
- nada que dependa de un dato que no exista (la regla de §D de la arquitectura).

`decisionRef` sí vive en el registro, pero se usa para **validar**, no se envía
nunca al cliente.

---

## §9 · Estado y huecos

| Pieza | Estado |
|---|---|
| KB de producto (18 entradas) | **existe** |
| Registro de disponibilidad | **no existe** — este documento lo define |
| Campo `featureId` en la KB | **no existe** — aditivo |
| Validador del registro | **no existe** — 11 reglas definidas |
| Detección de entrada caduca | **no existe** — definida en §7.2 |
| Cruce con `capabilities.json` | **no existe** — la derivación está en §4 |

```
KNOWLEDGE_SOURCE              = GAP
FEATURE_REGISTRY              = DESIGN_ONLY
KB_STALENESS_DETECTION       = DESIGN_ONLY
EXECUTED                     = NO
```
