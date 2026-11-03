# V2 · Handoff de backend — asistente del landing (R1)

**Archivo:** `V2_LANDING_CONVERSATIONAL_ASSISTANT_BACKEND_HANDOFF_R1.md`
**Gate:** `V2_LANDING_CONVERSATIONAL_ASSISTANT_PRODUCT_CONTRACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / UX / COPY / CONVERSIÓN / POLICY
**Clase:** `DESIGN_ONLY` · `DOCUMENTATION_ONLY`
**Fecha:** 2026-10-29

```
NO SQL. NO backend mutation. NO Production. NO deploy.
```

---

## §0 · Qué pide este handoff y qué no

Pide **seis cosas concretas** al runtime del asistente, y declara **cinco huecos**
en los validadores que hoy existen. No escribe código, no lo diseña y no lo
despliega: el `GAP` del backend sigue abierto y el asistente sigue apagado.

**Punto de partida, medido:**

| Pieza | Archivo | Estado |
|---|---|---|
| KB (18 entradas) | `src/proposals/assistantKb.ts` | `OWNER_APPROVED`, válida |
| Validadores | ídem, `validateAssistantKb` | 16 códigos de issue |
| Contrato de transporte | `src/proposals/assistantContract.ts` | `assistant-api-v1` |
| Endpoint | `src/server/assistant/{route,handler,validation,provider,observability}.ts` | existe, sin proveedor |
| Capacidad | `src/contracts/capabilities.json` → `assistant.ask` | `NOT_IMPLEMENTED_YET`, `available:false` |

---

## §1 · La KB sigue siendo la única fuente de respuestas

**Nada de lo que este gate ha producido entra en la KB por su cuenta.** De las 25
respuestas de `..._CANONICAL_ANSWERS_R1.md` §B, **17 están `OWNER_APPROVED`** (todas
aprobadas el 2026-10-29), **1 se enruta** (`B19` → `identidad`) y **7 siguen `HELD`**.
Ninguna se sirve hasta que se aplique `KB_PATCH_01` (canonical answers §F), que este
handoff **no** implementa.

> *Nota de estado añadida el 2026-10-29:* el resto de este documento se escribió
> cuando las 25 eran propuestas. Sus reglas de anclaje, límites y huecos de validador
> siguen vigentes; sólo cambió el estado de los textos.

**Y el motivo es mecánico, no burocrático:** el endpoint compara el texto del
proveedor con las respuestas de la KB y **rechaza cualquier desviación**
(`validateProviderOutput`). Sin entrada, la respuesta no existe: no hay forma de
servirla «provisionalmente».

**Consecuencia operativa que conviene tener escrita:** cuando el owner apruebe §B,
la única operación es **añadir entradas a `KB_ENTRIES`** con su `source`. No cambia
el handler, no cambia el proveedor, no cambia el endpoint. Si cambiara algo más,
es que se ha convertido un texto aprobado en un cambio de arquitectura.

### El anclaje literal es el control primario

```
respuesta_servida ≡ respuesta_de_KB   (tras normalizeAssistantText)
```

Los cuatro regex de frases prohibidas (`ASSISTANT_PROHIBITED_CLAIMS`) son
**secundarios**: actúan sobre la KB al validar y sobre la salida al servir, pero
una respuesta puede ser literalmente igual a la KB y aun así decir algo que hoy no
es cierto. Contra eso no hay regex: hay estado del producto (§3).

---

## §2 · Los 22 ids y las 25 respuestas nuevas

| Grupo | Cuenta | Ids |
|---|---|---|
| **Existen y tienen entrada** | 18 | los de la KB |
| **Existen y NO tienen entrada** | 4 | `chat_privado`, `solicitudes`, `perfil`, `seguridad` |
| **No existen** (propuestos, aditivos) | 21 | `salas`, `disponibles`, `soporte`, `normas`, `premium`, `bloqueo`, `reportar`, `diferencia`, `comparacion_grindr`, `comparacion_tinder`, `verificacion`, `ciudad`, `edad_minima`, `movil`, `humano`, `primero`, `foto_obligatoria`, `esencias_uso`, `ambigua`, `cuenta_recuperar`, `privacidad_terceros` |

**Cuadre con el documento de respuestas:** 18 + 4 (ids existentes que recuperan
entrada) + 21 nuevos = **43**, exactamente las 43 respuestas de
`..._CANONICAL_ANSWERS_R1.md` (18 §A + 25 §B). El espacio canónico de intención
sigue siendo de **22 valores** (§10): con estas entradas pasa a **43**, y la
ampliación tiene que ser aditiva.

**Dónde se cambia:** `src/proposals/assistantContract.ts` (`AssistantTopicId`),
nunca `src/contracts/**`. La ampliación es aditiva y ningún miembro previo cambia
—igual que se hizo en G3 con `como_funciona`, `cuenta_eliminar`, `legal`, `datos`.

**Qué se rompe si se olvida:** `INVALID_TOPIC`. El validador rechaza cualquier id
fuera del espacio, así que una entrada con id nuevo **invalida la KB entera** y el
gate se cierra solo. Es fail-closed y es correcto.

---

## §3 · El estado del producto en la respuesta (la pieza que falta)

**Hoy:** `AssistantAskSuccess` devuelve `answer`, `topic`, `kbVersion`,
`rulesetVersion`, `safety`, `suggestedAction`, `limit`, `requestId`. **No devuelve
estado del producto**, porque la KB no lo tiene.

**Lo que hace falta:** que el runtime consulte la tabla de estado
(`..._FEATURE_TRUTH_TABLE_R1.md` §3, 24 filas) por `topic` y exponga el resultado.
Propuesta **aditiva**:

```ts
type AssistantProductStatus = 'ACTIVE' | 'CERTIFIED' | 'HIDDEN' | 'COMING_SOON' | 'NOT_IMPLEMENTED' | 'BLOCKED';

// en AssistantAskSuccess
readonly productStatus: AssistantProductStatus | null;   // null = tema sin fila
```

**Cuatro reglas de uso:**

1. **`null` ⇒ `NOT_IMPLEMENTED`.** Default fail-closed: lo que no está en la tabla
   no se afirma.
2. **El estado no se dice, se aplica.** No entra en `answer` ni en ningún texto
   aprobado: el proveedor no lo ve, la KB no lo contiene. Lo usa el servidor para
   decidir `suggestedAction` (§4) y la UI para componer el sufijo de §5.
3. **El estado no cambia la respuesta.** `HIDDEN` no censura la respuesta de OPIN:
   la acompaña.
4. **El estado es del producto, no del build.** `capabilities.json` **no** es esta
   tabla y no se toca (`..._FEATURE_TRUTH_TABLE_R1.md` §5). Un asistente que
   negara las salas porque el contrato V2 no las certifica sería tan falso como
   uno que inventara Presencia.

**Versión:** añadir un campo a la respuesta cambia la forma del contrato. Se
propone `assistant-api-v2` con un solo cambio aditivo, no un parche silencioso.

---

## §4 · `suggestedAction` debe respetar el estado y la política

El contrato de producto fija 9 acciones y 20 intenciones con CTA permitida sólo en
8 (§6 de `..._PRODUCT_CONTRACT_R1.md`). El servidor es la autoridad; la UI obedece.

**Reglas que el runtime debe aplicar, en este orden:**

1. `safety.risk === 'minor'` ⇒ `suggestedAction = null`, **siempre**. Gana a todo.
2. `productStatus ∉ {ACTIVE, CERTIFIED}` ⇒ **no** `open_section` para ese tema.
   `open_section('opin')` y `open_section('esencias')` están prohibidos mientras
   ambos sean `HIDDEN`.
3. `create_account` sólo desde la entrada con `cta: { kind: 'create_account' }`
   (`registro`). **Ninguna otra entrada puede producirla.**
4. Una sola acción por respuesta.

**Hueco medido (`D-BE-01`)**: hoy `suggestedAction` se deriva de `entry.cta`, y
sólo `registro` lo tiene. Eso significa que **las 4 intenciones de
`OPEN_SECTION`** (P06, P07, P08, P09) **no pueden producir acción aunque el
producto la permita**: no hay campo. Hace falta un `nextAction` por entrada, o un
mapa `topic → section`, decidido por producto y no por el proveedor.

---

## §5 · El sufijo de estado no puede venir del proveedor

`validateProviderOutput` exige igualdad literal con una respuesta de la KB. Si el
sufijo de estado («Ahora mismo no está a la vista en la app…») formara parte del
texto que devuelve el proveedor, la respuesta **no se anclaría** y el endpoint la
rechazaría — con razón.

**Por eso el sufijo se compone después del anclaje**, con dos opciones:

| Opción | Dónde vive el texto | Riesgo |
|---|---|---|
| **A (recomendada)** | UI, a partir de `productStatus` | el texto no está en la KB: no se valida contra nada |
| B | servidor, campo `statusSuffix` separado de `answer` | el servidor emite texto no aprobado por la KB |

Con A, el texto del sufijo entra en la **copia cerrada** del handoff de frontend
(§10) y tiene la misma consideración que «Nueva conversación» o el placeholder: es
UI, no producto afirmado. Con B, el servidor ganaría una superficie de texto libre
que hoy no tiene, y eso es exactamente lo que el anclaje evita.

**Recomendación: A**, y `productStatus` como único dato nuevo del servidor.

---

## §6 · Cinco huecos en los validadores (medidos, no supuestos)

Ninguno requiere SQL ni despliegue: son cambios en `assistantKb.ts` y en el
handler. Se reportan porque con la ampliación de §2 el riesgo crece.

### `D-BE-02` · `ESENCIAS_OVERREACH` está atado al **id**, no al contenido

```ts
if (id === 'esencias' && normalized !== '' && !ESENCIAS_ALLOWED_ANSWERS.includes(normalized))
```

La guarda de Esencias sólo se aplica cuando el id es literalmente `esencias`. La
entrada propuesta `esencias_uso` (B22) diría lo mismo bajo otro id y **no pasaría
por la guarda**. Peor: cualquier entrada futura podría definir Esencias sin que
nadie lo impida. **Fix:** aplicar la guarda a toda respuesta que mencione
«esencias», no al id.

### `D-BE-03` · `MINOR_CTA` no reconoce sus propias variantes

Probado contra la regex real:

| Texto | ¿Lo detecta? |
|---|---|
| «crear cuenta» | sí |
| «crea tu cuenta» | sí |
| **«crear una cuenta»** | **no** |
| **«crea una cuenta»** | **no** |
| **«abrir una cuenta»** | **no** |
| **«únete»** | **no** |

Y además la guarda sólo corre para `id === 'menor'`. Con `edad_minima` (B17) en la
KB, una invitación al registro en esa entrada **no se detectaría**. **Fix:** (a)
ampliar la regex; (b) aplicar la guarda a cualquier entrada cuya etiqueta de
riesgo sea `menor`, no al id.

### `D-BE-04` · No existe `STATUS_CLAIM_PROHIBITED`

La tabla de estado (§3) introduce una clase de error que ningún validador cubre:
una respuesta `HIDDEN` o `BLOCKED` que diga «ya puedes», «disponible» o «pronto».
**Fix:** nuevo código de issue, aplicado cuando `productStatus ∉ {ACTIVE,
CERTIFIED}`. Sin él, el anclaje literal no protege: la frase estaría en la KB
aprobada y sería idéntica.

### `D-BE-05` · `safety_refusal.answer` es una ruta de texto **no anclada**

```ts
export type AssistantAskSafetyRefusal = {
  readonly status: 'safety_refusal';
  readonly answer: string;
  readonly safety: AssistantSafety;
  readonly requestId: string;
};
```

`AssistantAskSuccess` lleva `topic`, `kbVersion` y `rulesetVersion`; el rechazo de
seguridad **no lleva ninguno de los tres**. Es decir: existe un camino por el que
el servidor devuelve texto libre al visitante sin poder demostrar de qué entrada
salió. **Fix:** `safety_refusal` sirve `A11` (menor) o `A18` (fuera de tema) y
declara `topic` + `kbVersion`, o no devuelve texto libre en absoluto.

### `D-BE-06` · El limitador se clavea por sesión/IP, y la observabilidad no puede registrarla

`assistantContract.ts:63` y el comentario de reset lo dicen: `conversationId` **no**
es la clave del límite, se clavea por sesión/IP. Es correcto —si se clavara en
`conversationId`, «Nueva conversación» sería un bypass—, pero choca con el
catálogo cerrado de eventos, que **no registra IP**. **Fix:** el limitador guarda
la IP en memoria de vida corta y **no** la emite a observabilidad; el evento sólo
lleva `outcome` y `remaining`.

---

## §7 · Seguridad, menores y el texto de cierre

- **La detección de menores es textual** («tengo 16», «menos de 18»). No hay
  verificación de edad en el producto (`D-15`: la edad **se atesta**). El
  asistente no puede insinuar lo contrario.
- **El tono del cierre no es negociable:** A11, literal. Sin CTA, sin consuelo, sin
  fecha.
- **El límite de turnos no se reinicia para insistir:** si el riesgo es `minor`, el
  servidor mantiene `suggestedAction = null` en todos los turnos siguientes.
- **No hay canal de escalado.** `escalated` existe como estado en el contrato, pero
  no hay a quién escalar (`staff_memberships` es `NOT_IMPLEMENTED`). Si el runtime
  emite `escalated`, debe hacerlo sin prometer respuesta humana.

---

## §8 · Límites: quién es la autoridad

| Límite | Valor | Autoridad |
|---|---|---|
| Cuerpo de la petición | 16 KiB | servidor (`PROVISIONAL_ENDPOINT_LIMITS`) |
| Pregunta | 1 000 caracteres | servidor |
| Historial | 6 turnos · 600 car/turno · 2 000 total | servidor (el cliente recorta y el servidor repite) |
| Turnos suaves en cliente | 4 | cliente (`ASSISTANT_SOFT_TURN_LIMIT`) |
| Turnos por sesión/IP | **no definido** | **servidor, pendiente** |
| Timeout del proveedor | 8 000 ms | servidor |

**El límite por sesión/IP es el hueco más grande de esta lista:** existe el tipo
(`AssistantTurnLimit`) y existe el cálculo de `remaining`, pero **no hay cifra
aprobada**. Es una decisión de producto o de ingeniería —no del owner— y hoy no
está tomada. Mientras no lo esté, el asistente no debe encenderse: sin tope, el
endpoint es un grifo.

---

## §9 · Logging y observabilidad

**Se conserva el catálogo cerrado** (`observability.ts`, 13 eventos) y la
allowlist tipada: sin texto de pregunta, sin texto de respuesta, sin IP, sin
tokens. Lo que este gate añade:

1. Un evento para el sufijo de estado **no** hace falta: no es una decisión del
   servidor si se compone en la UI (§5, opción A).
2. Sí hace falta registrar cuando `suggestedAction` se **suprime** por
   `productStatus`, porque es la prueba de que el contrato se está aplicando.
3. Y cuando se suprime por `minor`, sin registrar el texto que lo delató.

---

## §10 · Versionado

| Versión | Valor | Cambia en este gate |
|---|---|---|
| KB | `assistant-kb-v1` | **no** (18 entradas intactas) |
| Rulebook | `assistant-rulebook-r3` | **no** |
| API | `assistant-api-v1` | **sí, propuesto**: `assistant-api-v2` con `productStatus` aditivo |
| Espacio de temas | 22 valores | **sí, propuesto**: +21 aditivos (→ 43) |
| Tabla de estado | nueva | **sí**: `product-truth-v1`, 24 filas |

**Regla de compatibilidad:** el cliente envía `expectedKbVersion`,
`expectedRulesetVersion` y `clientContractVersion`. Si el servidor cambia de KB y
el cliente no, el servidor **rechaza** en lugar de degradar. Eso ya está en el
contrato y se conserva: un asistente que sirve una KB distinta de la que el
cliente espera es un asistente que responde a otra pregunta.

---

## §11 · Lo que queda bloqueado, y por qué

| Bloqueo | Qué falta | Quién |
|---|---|---|
| Proveedor | `AS-01` (estrategia) y `AS-02` (proveedor) | **owner** |
| Canal de soporte | `S-01` | **owner** |
| Copy de diferenciación | `D-PC-03` | **owner** |
| Texto de OPIN con estado | `D-PC-01` | **owner** |
| Frase de Personas | `D-PC-02` | **owner** |
| Límite por sesión/IP | cifra | ingeniería/producto |
| `productStatus` en la respuesta | `assistant-api-v2` | ingeniería |
| 5 huecos de validadores | `D-BE-02..06` | ingeniería |
| 25 respuestas | aprobación | **owner** |

**Ninguno de estos bloqueos se resuelve escribiendo más documentación.** Los seis
primeros son decisiones; los tres últimos, implementación.

---

## §12 · Verificación

| Comprobación | Resultado |
|---|---|
| Entradas de KB modificadas | **0** |
| Código modificado | **0** |
| Huecos de validador encontrados | **5** (`D-BE-02`…`D-BE-06`) |
| Hueco de producto/API encontrado | **1** (`D-BE-01`: no hay `nextAction` por entrada) |
| Ids nuevos propuestos | **21**, todos aditivos |
| `src/contracts/**` tocado | **NO** |
| SQL ejecutado | **NO** |
| Producción modificada | **NO** |
| Deploy | **NO** |

**STOP.**
