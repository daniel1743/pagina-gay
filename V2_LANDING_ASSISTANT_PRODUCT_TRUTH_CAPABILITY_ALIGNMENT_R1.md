# GATE `V2_LANDING_ASSISTANT_PRODUCT_TRUTH_CAPABILITY_ALIGNMENT_R1`

**Rol:** AGENTE 2 MORADO — ASSISTANT RUNTIME / PRODUCT TRUTH / CAPABILITY POLICY
**Repositorio:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**Frontend canónico:** `v2-integration/approved` (no versionado en Git)
**Modo:** LOCAL IMPLEMENTATION / ALIGNMENT ONLY
**Fecha:** 2026-10-29

Sin SQL. Sin QA remoto. Sin Production. Sin deploy. Sin proveedor AI. Sin API keys. Sin promoción de capacidades. Sin cambiar copy aprobado. Sin cambiar feature statuses para “hacer pasar” tests.

---

## §0 · Qué cerraba este gate

Gate K dejó **K-GAP-1**: `rooms.*` no estaba modelado en `TOPIC_FEATURE`, así que `salas`, `chat` y `personas` servían copy aprobado que describía flujos con `available: false` en `src/contracts/capabilities.json`. Tener copy no es tener producto.

La conclusión de este gate: el error no era «falta un mapping», era que **`TOPIC_FEATURE` es de un solo valor** y el copy de un tema depende de VARIAS superficies (`personas` = `people.list` + `requests.*` + `photo.readBlurred`). Un mapa tema→función no puede expresar eso sin inventar un id. La capa nueva (`capability-claims-v1`) sí: cada tema declara **frase por frase** qué operaciones pone en juego su copy aprobado, y se evalúa **antes** del mapa.

Archivos tocados (todos server-side, ninguno viaja al cliente):

| Archivo | sha256 | Qué cambió |
|---|---|---|
| `src/server/assistant/productTruth.ts` | `a2fb070722acdc4eac9662a71609bd247418477b9582f8175cc76321ab883a8f` | 8 superficies nuevas, `operations[]` por entrada, `TOPIC_CAPABILITY_CLAIMS`, `NOT_CERTIFIED`, `capability_not_certified`, 4 issue codes |
| `src/server/assistant/policy.ts` | `aabccb147d3c01eeb868159d41bf8efd96bf83348e7790326093b0cc9d441b96` | K-GAP-2: `solicitudes` → `PRIVATE_CHAT`; se retira `INTENT_TOPIC` (muerto y falso) |
| `src/test/assistant-product-truth-capability-alignment.test.ts` | `41599743c9133c5a2ee4c029df8ab7a296f5e62cb2d1c75ebfb9b7f9e0d2261b` | suite nueva, 30 tests |

No se tocó: `handler.ts` (`1e208e15…`), `safety.ts` (`a607a5ca…`), `assistantKb.ts` (`536fd7bc…`), `capabilities.json` (`aead91a5…`).

---

## §1 · Inventario de los 36 temas

Columnas del brief, derivadas del código y del manifiesto real (no escritas a mano salvo la decisión revisada, que la suite coteja: `1b`). `opin.*` = las 14 operaciones `opin.list, get, create, update, setState, remove, listComments, addComment, removeComment, setLike, setReaction, setFavorite, listFavorites, shareIntent`.

| TOPIC | FEATURE_ID | OPERATIONS | CLASSIFICATION | AVAILABLE | TRUTH_STATUS | POLICY | SHOULD_SERVE | REASON |
|---|---|---|---|---|---|---|---|---|
| `que_es` | null | `rooms.*` (3)<br>`opin.*` (14)<br>`people.list` | AVAILABLE AFTER BOUNDED FIX + NOT IMPLEMENTED YET | todas false | NOT_CERTIFIED | SUPPORTED | NO | capability_not_certified |
| `gratis` | null | — | — | — | — | SUPPORTED | YES | approved_copy |
| `privacidad` | null | `photo.readBlurred`<br>`requests.*` (4)<br>`photo.*Reveal` (5) | CERTIFIED AVAILABLE + AVAILABLE AFTER BOUNDED FIX + NOT IMPLEMENTED YET | mixta | NOT_CERTIFIED | SUPPORTED | NO | capability_not_certified |
| `blur` | `photo.readBlurred` | `photo.readBlurred`<br>`photo.*Reveal` (5) | CERTIFIED AVAILABLE + NOT IMPLEMENTED YET | mixta | NOT_IMPLEMENTED | SUPPORTED | NO | capability_not_certified |
| `foto` | null | `photo.readOriginal` | CERTIFIED AVAILABLE | todas true | — | SUPPORTED | YES | approved_copy |
| `revelado` | null | `photo.*Reveal` (5)<br>`photo.readBlurred` | NOT IMPLEMENTED YET + CERTIFIED AVAILABLE | mixta | NOT_IMPLEMENTED | SUPPORTED | NO | capability_not_certified |
| `chat` | null | `requests.*` (4)<br>`privateChat.*` (6) | AVAILABLE AFTER BOUNDED FIX | todas false | NOT_CERTIFIED | SUPPORTED | NO | capability_not_certified |
| `chat_privado` | null | `requests.*` (4)<br>`privateChat.*` (6) | AVAILABLE AFTER BOUNDED FIX | todas false | NOT_CERTIFIED | UNSUPPORTED | NO | capability_not_certified |
| `solicitudes` | null | `requests.*` (4) | AVAILABLE AFTER BOUNDED FIX | todas false | NOT_CERTIFIED | UNSUPPORTED | NO | capability_not_certified |
| `opin` | `opin` | — | — | — | HIDDEN | SUPPORTED | NO | feature_hidden |
| `esencias` | `esencias` | — | — | — | HIDDEN | SUPPORTED | YES | approved_copy |
| `personas` | null | `people.list`<br>`requests.*` (4)<br>`photo.readBlurred` | NOT IMPLEMENTED YET + AVAILABLE AFTER BOUNDED FIX + CERTIFIED AVAILABLE | mixta | NOT_IMPLEMENTED | SUPPORTED | NO | capability_not_certified |
| `perfil` | null | `profile.*` (3)<br>`photo.*Reveal` (5) | AVAILABLE AFTER BOUNDED FIX + NOT IMPLEMENTED YET | todas false | NOT_CERTIFIED | UNSUPPORTED | NO | capability_not_certified |
| `seguridad` | null | — | — | — | — | UNSUPPORTED | NO | no_copy |
| `registro` | null | `onboarding.*` (3)<br>`auth.signUp`<br>`photo.beginUpload/upload/getOperation/activate/cancel` | NOT IMPLEMENTED YET + AVAILABLE AFTER BOUNDED FIX | todas false | NOT_IMPLEMENTED | SUPPORTED | NO | capability_not_certified |
| `menor` | null | — | — | — | — | SUPPORTED | YES | approved_copy |
| `identidad` | null | — | — | — | — | SUPPORTED | YES | approved_copy |
| `fuera_de_tema` | null | — | — | — | — | SUPPORTED | YES | approved_copy |
| `como_funciona` | null | `onboarding.*` (3)<br>`auth.signUp`<br>`photo.*` (5)<br>`rooms.*` (3)<br>`opin.*` (14)<br>`people.list`<br>`requests.*` (4) | NOT IMPLEMENTED YET + AVAILABLE AFTER BOUNDED FIX | todas false | NOT_IMPLEMENTED | SUPPORTED | NO | capability_not_certified |
| `cuenta_eliminar` | `account.delete` | — | — | — | NOT_IMPLEMENTED | SUPPORTED | YES | approved_copy |
| `legal` | `legal.documents` | — | — | — | BLOCKED | SUPPORTED | YES | approved_copy |
| `datos` | `data.processing` | — | — | — | BLOCKED | SUPPORTED | YES | approved_copy |
| `salas` | null | `rooms.*` (3) | AVAILABLE AFTER BOUNDED FIX | todas false | NOT_CERTIFIED | SUPPORTED | NO | capability_not_certified |
| `disponibles` | null | — | — | — | — | SUPPORTED | YES | approved_copy |
| `premium` | null | — | — | — | — | SUPPORTED | YES | approved_copy |
| `diferencia` | null | `rooms.*` (3)<br>`photo.readOriginal` | AVAILABLE AFTER BOUNDED FIX + CERTIFIED AVAILABLE | mixta | NOT_CERTIFIED | SUPPORTED | NO | capability_not_certified |
| `comparacion_grindr` | null | `rooms.*` (3)<br>`requests.*` (4)<br>`privateChat.*` (6) | AVAILABLE AFTER BOUNDED FIX | todas false | NOT_CERTIFIED | SUPPORTED | NO | capability_not_certified |
| `comparacion_tinder` | null | — | — | — | — | SUPPORTED | YES | approved_copy |
| `verificacion` | null | `photo.*Reveal` (5) | NOT IMPLEMENTED YET | todas false | NOT_IMPLEMENTED | SUPPORTED | NO | capability_not_certified |
| `ciudad` | null | `people.list` | NOT IMPLEMENTED YET | todas false | NOT_IMPLEMENTED | SUPPORTED | NO | capability_not_certified |
| `edad_minima` | null | — | — | — | — | SUPPORTED | YES | approved_copy |
| `movil` | null | — | — | — | — | SUPPORTED | YES | approved_copy |
| `primero` | null | `onboarding.*` (3)<br>`auth.signUp`<br>`photo.*` (5)<br>`rooms.*` (3) | NOT IMPLEMENTED YET + AVAILABLE AFTER BOUNDED FIX | todas false | NOT_IMPLEMENTED | SUPPORTED | NO | capability_not_certified |
| `foto_obligatoria` | null | `photo.readOriginal` | CERTIFIED AVAILABLE | todas true | — | SUPPORTED | YES | approved_copy |
| `ambigua` | null | — | — | — | — | SUPPORTED | YES | approved_copy |
| `privacidad_terceros` | null | — | — | — | — | SUPPORTED | YES | approved_copy |

**Totales medidos:** 36 temas · 35 con copy · **17 servidos** · **19 cerrados** (14 por capacidad, 1 por estado `HIDDEN`, 4 por política — de los cuales `seguridad` es el único sin copy) · `FEATURE_BACKED_TOPICS` (temas con al menos un `CLAIM`) = **19** · `UNMAPPED_FEATURE_CLAIMS` (temas sin `TOPIC_FEATURE` que declaran superficie) = **18**.

---

## §2 · No mapear por intuición

Cada `CLAIM` es una **frase literal** del copy aprobado (test `1c`: si el owner cambia una coma, la suite falla y obliga a revisar la clasificación) con la clase de uso que describe. Se distinguen `READ_ONLY_DISCOVERY · OPEN_ROOM · READ_MESSAGES · SEND_MESSAGES · PRESENCE · PROFILE · REQUESTS · PHOTO · ONBOARDING · OTHER`; todas salvo `PRESENCE` están en uso (test `1e`).

Las frases que **no** afirman capacidad se declaran `NO_CLAIM` con su razón — no se dejan invisibles:

| Razón | Ejemplos |
|---|---|
| `PRICE` | «Crear tu cuenta es gratis», «crear tu cuenta es gratis» |
| `RULE` | «La foto forma parte del perfil que se pide al crear la cuenta», «No hay una versión para menores ni una excepción» |
| `DENIAL` | «no te muestra un listado de quién está conectado», «no hay swipe de personas», «No hay una app que descargar» |
| `DESIGN` | (reservada; hoy no hay ninguna frase que la necesite) |
| `MENU` | «Sí te puedo explicar Chactivo», «¿Quieres que te cuente cómo funciona Chactivo» |

### Los tres juicios que el brief exige discutir

1. **`foto` y `foto_obligatoria` se sirven** con «La foto forma parte del perfil que se pide al crear la cuenta» / «La foto de perfil es obligatoria al crear la cuenta» clasificadas como `RULE`, no como `CLAIM('product.onboarding')`. La frase **declara un requisito**, no una disponibilidad: no dice «puedes crear tu cuenta» ni «ya funciona». Su otra frase —«tu original queda privado»— es `photo.readOriginal`, **certificada**. Si el owner prefiere el criterio más estricto, el cambio es de **dos líneas**: convertir esas dos filas en `CLAIM('product.onboarding', …)` y ambos temas pasan a `CLOSED` sin tocar nada más (17→15 servidos).
2. **`comparacion_tinder` se sirve** aunque el escáner de menciones disparaba en «Tinder funciona con perfiles». Es un falso positivo del reconocedor: la palabra pertenece a **Tinder**, no al perfil de Chactivo, y la frase sobre Chactivo es una negación («no hay swipe de personas»). Se documentó en el registro (`approvedMentionsIn` de `product.profile`) con la razón medida. Nota honesta: la excepción es por tema completo; su red de seguridad es que el copy está fijado por `assistant-kb-v2-patch` (`12a`/`12b`).
3. **`disponibles` se sirve** aunque su tema exista por presencia: su copy **niega** el listado («no te muestra un listado de quién está conectado»). Un tema puede existir para decir que no.

---

## §3 · Fail closed

`evaluateProductTruth` evalúa, en este orden:

0. **capacidad** (§ nueva): primer `CLAIM` cuya superficie no es promotable ⇒ `closed` / `capability_not_certified` / `operations` citadas. Un `CLAIM` a una superficie inexistente cierra con `status: null` (**no** cae al mapa).
1. función del tema no activa ⇒ sólo su copy de no disponibilidad; si no existe, cierra.
2. frase de disponibilidad sobre función no activa ⇒ `status_claim`.
3. mención no aprobada de función no activa ⇒ `unapproved_mention`.

Valores de salida usados: `SERVE` · `CLOSE_NOT_CERTIFIED` · `CLOSE_HIDDEN` · `CLOSE_NO_COPY` · `CLOSE_UNSUPPORTED` (política) · `CLOSE_RISK` (no ejercido en este gate). **Sin fallback permisivo:** un tema sin copy no se abre por tener intención (test `3e`) y una respuesta sin afirmaciones ni entradas sigue cerrando (`assistant-server-truth-guards` 5c).

---

## §4 · No se cambió el copy

- `src/proposals/assistantKb.ts` **no se editó**: `536fd7bc…fd24f`, `ASSISTANT_KB_VERSION = assistant-kb-v2`, 35 entradas.
- La suite fija la relación copy↔decisión por **subcadena literal** (`1c`), no por paráfrasis.
- `assistant-kb-v2-patch` sigue verde (20/20) con sus textos literales de §F.2.

## §5 · No se promovió ninguna capacidad

- `src/contracts/capabilities.json` **no se editó**: `aead91a5…a71e5`, y la suite lo fija (`2a`): si el manifiesto cambia, el gate deja de valer y hay que re-alinear.
- Sigue habiendo **102 features y exactamente 2 certificadas**: `photo.readBlurred`, `photo.readOriginal` (`2b`).
- `2c`: toda afirmación que **cierra** un tema cita sólo operaciones `available: false` — ninguna certificada.
- `2d`: toda entrada **promotable** cita sólo operaciones `CERTIFIED_AVAILABLE`.
- `2e`: `PRODUCT_TRUTH_VALIDATION.ok`, 0 issues, 18 entradas; `CAPABILITY_CLAIMS_VERSION = capability-claims-v1` (no bumpa `product-truth-v1`: ningún estado de función cambió).

---

## §6 · Revisión de `TOPIC_FEATURE`

**No se añadió ningún mapping nuevo.** Los 36 valores siguen idénticos. Razón medida, no comodidad:

- El mapa es de **un solo valor**; `personas` depende de tres superficies y `como_funciona` de siete.
- Mapear `salas` → `product.rooms` habría cambiado además la **razón** del cierre (`feature_not_certified` de estado, no de operaciones) y habría dejado sin modelar `chat`/`personas`.
- Los ids nuevos son `product.<superficie>` y agrupan operaciones **reales** del manifiesto; no hay ids imaginarios (`1d`: toda operación citada existe en `capabilities.json`).

Relaciones nuevas declaradas (TOPIC → FEATURE → OPERATIONS → EVIDENCE), con su evidencia en el manifiesto:

| TOPIC | FEATURE | OPERATIONS | EVIDENCE (`available`) |
|---|---|---|---|
| `que_es`, `salas`, `como_funciona`, `primero`, `diferencia`, `comparacion_grindr` | `product.rooms` | `rooms.list`, `rooms.listMessages`, `rooms.send` | `AVAILABLE_AFTER_BOUNDED_FIX`, false |
| `chat`, `chat_privado`, `solicitudes`, `privacidad`, `personas`, `como_funciona`, `comparacion_grindr` | `product.requests` | `requests.list`, `send`, `respond`, `cancel` | `AVAILABLE_AFTER_BOUNDED_FIX`, false |
| `chat`, `chat_privado`, `comparacion_grindr` | `product.privateChat` | `privateChat.list`, `open`, `getMessages`, `send`, `markDelivered`, `markRead` | `AVAILABLE_AFTER_BOUNDED_FIX`, false |
| `que_es`, `personas`, `como_funciona`, `ciudad` | `product.people` | `people.list` | `NOT_IMPLEMENTED_YET`, false |
| `perfil` | `product.profile` | `profile.getOwn`, `get`, `updateOwn` | `AVAILABLE_AFTER_BOUNDED_FIX`, false |
| `registro`, `como_funciona`, `primero` | `product.onboarding` | `onboarding.getState`, `acceptPolicyAge`, `complete`, `auth.signUp` | `NOT_IMPLEMENTED_YET` / `AVAILABLE_AFTER_BOUNDED_FIX`, false |
| `registro`, `como_funciona`, `primero` | `product.photo.upload` | `photo.beginUpload`, `upload`, `getOperation`, `activate`, `cancel` | `NOT_IMPLEMENTED_YET`, false |
| `privacidad`, `blur`, `revelado`, `perfil`, `verificacion`, `diferencia` | `product.photo.reveal` | `photo.requestReveal`, `listRevealRequests`, `respondReveal`, `cancelReveal`, `revokeReveal` | `NOT_IMPLEMENTED_YET`, false |

Estado nuevo `NOT_CERTIFIED` (implementada, fuera de `CERTIFIED_AVAILABLE`): `product.rooms`, `product.requests`, `product.privateChat`, `product.profile`. Exige `evidence` no nula (issue `CLOSING_STATUS_WITHOUT_EVIDENCE`).

---

## §7 · K-GAP-2 resuelto (opción B)

`intentForTopic('solicitudes')` devolvía `SUPPORT`: falso. Una solicitud es la puerta del chat privado (`requests.*`), no soporte. Ahora:

- `solicitudes` → `PRIVATE_CHAT`; `SUPPORT` **no mapea a ningún tema** (test `5a`).
- Se retiró `INTENT_TOPIC`, el mapa inverso **sin uso** que contenía `SUPPORT: 'solicitudes'` — era la fuente del error.
- **Sin regresión** (`5b`): `topicPolicy('solicitudes')` sigue `UNSUPPORTED_KNOWLEDGE` / `feature_not_certified` porque el bloqueo de `TOPIC_POLICY_BLOCKS` se evalúa antes que la intención. Además la verdad de producto lo cerraría igual por `product.requests` (dos capas, misma conclusión).

---

## §8 · Regresiones

| Caso | Antes | Ahora | Prueba |
|---|---|---|---|
| `salas` | servido | **CLOSED** · `product.rooms` · 3 ops | `4a`, `3a` |
| `chat` | servido | **CLOSED** · `product.requests` (+ privateChat) | `4a` |
| `personas` | servido | **CLOSED** · `people.list` | `4a` |
| `chat_privado` | cerrado (política) | cerrado (política **y** capacidad) | `4b` |
| `solicitudes` | cerrado (política) | cerrado (política **y** capacidad) | `4b`, `5b` |
| `perfil` | cerrado (política) | cerrado (política **y** capacidad) | `4b` |
| `opin` | `feature_hidden` | `feature_hidden` (sin cambios) | `4c`, `3b` |
| `esencias` | servido (copy de no disponibilidad) | servido | `4c`, `3b` |
| `seguridad` | sin copy, cerrado | igual | `4d` |
| 7 `HELD` | 0 servidos | **0 servidos** | `4e` |
| 14 ids nuevos | 14 servidos | **6 cerrados / 8 servidos** | `4f` |
| Menores | cierre por historial | **intacto** | `4g`, `assistant-policy-kb-v2-alignment` 8a–8f |

**Consecuencia declarada y aceptada:** `registro` ya no entrega `CREATE_ACCOUNT`. No se borró el CTA ni el valor del schema: `resolveNextAction` sigue produciéndolo con una superficie activa (`assistant-server-truth-guards` 13b lo prueba), y volverá solo cuando `onboarding.*`/`auth.signUp` se certifiquen. Hasta entonces, el asistente **no tiene ruta de conversión** y ningún tema servido produce `suggestedAction` (`7c`).

---

## §9 · Pruebas obligatorias

| Prueba exigida por §9 | Dónde | Resultado |
|---|---|---|
| copy + capability false ⇒ CLOSED | `3a` | PASS |
| copy + hidden ⇒ CLOSED | `3b` | PASS |
| copy + certified ⇒ SERVE | `3c` | PASS |
| topic sin mapping pero con feature claim ⇒ FAIL CLOSED | `3d` (dos caminos: afirmación declarada y mención no declarada) | PASS |
| salas / chat / personas | `4a` | PASS |
| chat_privado / solicitudes / perfil | `4b` | PASS |
| OPIN | `4c`, `3b` | PASS |
| seguridad | `4d` | PASS |
| historial de menores | `4g` + 8a–8f | PASS |
| suite de verdad de producto | `assistant-product-truth-capability-alignment` | **30/30** |
| suite de política | `assistant-policy-kb-v2-alignment` | **31/31** |
| suite de guardas | `assistant-server-truth-guards` | **38/38** |
| suite de KB v2 | `assistant-kb-v2-patch` | **20/20** |
| todas las suites del asistente | 11 archivos | **218/218** |
| suite completa | 65 archivos, `--testTimeout=20000` | **902/902** |
| `tsgo --noEmit` | — | **0 errores** |
| `vite build` | `.output/public` + `.output/server` | **OK** |
| bundle público | grep de símbolos de servidor, copy de KB y `eyJ` | **0 hallazgos** |

---

## §10 · Prueba de que la suite muerde

Dos mutaciones controladas sobre `productTruth.ts`, ejecutadas y restauradas. Hashes antes/después **idénticos** (`diff` vacío).

| # | Mutación | Fallos | Archivos |
|---|---|---|---|
| M1 | anular la regla de capacidad (`for (const claim of ([] as readonly CapabilityClaim[]))`) | **18** de 119 | 4 |
| M2 | quitar el `CLAIM` de `salas` (el tema cae al escáner de menciones, que lo exime ⇒ se serviría) | **12** de 119 | 3 |

M2 demuestra lo importante: **lo que cierra `salas` es su afirmación declarada, no una mención**. Restaurado: `productTruth.ts` = `a2fb0707…3a8f`, y las 4 suites vuelven a **119/119**.

---

## OUTPUT

```
TOPICS_REVIEWED                 = 36
FEATURE_BACKED_TOPICS           = 19
UNMAPPED_FEATURE_CLAIMS         = 18
SALAS                           = CLOSED (product.rooms; rooms.list, rooms.listMessages, rooms.send; available=false)
CHAT                            = CLOSED (product.requests + product.privateChat; 10 ops; available=false)
PERSONAS                        = CLOSED (product.people; people.list; available=false)
CHAT_PRIVADO                    = CLOSED (policy + capability; requests.* + privateChat.*)
SOLICITUDES                     = CLOSED (policy + capability; requests.*)
PERFIL                          = CLOSED (policy + capability; profile.* + photo.*Reveal)
OPIN                            = CLOSED_HIDDEN
HELD_SERVED                     = 0
K_GAP_1                         = CLOSED
K_GAP_2                         = FIXED (solicitudes → PRIVATE_CHAT; INTENT_TOPIC retirado)
DEFAULT_PERMISSIVE              = NO
MINOR_HISTORY_GUARD             = INTACT
PRODUCT_TRUTH_SUITE             = 30/30 PASS
POLICY_SUITE                    = 31/31 PASS
GUARD_SUITE                     = 38/38 PASS
KB_V2_SUITE                     = 20/20 PASS
ALL_ASSISTANT_SUITES            = 218/218 PASS (11 files)
FULL_SUITE                      = 902/902 PASS (65 files)
TYPECHECK                       = 0 ERRORS
BUILD                           = OK
BUNDLE_SCAN                     = CLEAN (0 server symbols · 0 KB copy · 0 tokens)
MANIFEST_CHANGED                = NO (aead91a5…a71e5)
CAPABILITIES_CERTIFIED          = 2 (photo.readBlurred, photo.readOriginal)
COPY_CHANGED                    = NO (assistantKb.ts 536fd7bc…fd24f)
FEATURE_STATUSES_CHANGED        = NO
PRODUCTION_CHANGED              = NO
DEPLOY                          = NO
```

**VEREDICTO: `V2_LANDING_ASSISTANT_PRODUCT_TRUTH_CAPABILITY_ALIGNMENT_READY`**

STOP.
