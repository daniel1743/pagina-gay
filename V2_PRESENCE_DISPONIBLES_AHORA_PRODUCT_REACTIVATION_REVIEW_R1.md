# V2_PRESENCE_DISPONIBLES_AHORA_PRODUCT_REACTIVATION_REVIEW_R1

**Gate:** `V2_PRESENCE_DISPONIBLES_AHORA_PRODUCT_REACTIVATION_REVIEW_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / UX / COPY / SAFETY CONTRACT
**Modo:** `PRODUCT / DESIGN CONTRACT ONLY` — cero SQL, cero mutación de backend, cero Production, cero deploy, **Presence no se activa**
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1` · **Contrato:** `2.0.0-design.2`

```
PRESENCE_ACTIVATED                  = NO
SQL_EXECUTED                        = NO
PRODUCTION_CHANGED                  = NO
BACKEND_MUTATED                     = NO
FRONTEND_TOUCHED                    = NO
DEPLOY                              = NO
```

**Autoridades de las que sale este contrato, en orden:**
1. `v2-integration/reference/magic-approved.zip` — el prototipo aprobado es la autoridad visual y de copy. `src/pages/Ahora.tsx`, `src/types/social.ts`, `src/utils/presence.ts`.
2. `v2-integration/preserved/p0-canonical-backend-sql-r1/V2_P0_ART04_PRESENCE_R1.sql` y `V2_P0_ART06_PROFILE_PRIVACY_R1.sql` — lo que el backend certificado **puede** decir, leído línea a línea.
3. `v2-integration/approved` — el frontend canónico: qué pinta hoy y con qué etiquetas.
4. `V2_P0_EXISTING_QA_FUNCTIONAL_CERTIFICATION_R1.md` §PRESENCE — `17/17`, `PRESENCE_QA_CERTIFIED = YES`.
5. `V2_PUBLIC_LAUNCH_B5_AHORA_ACCEPTANCE_CONTRACT_R1.md` §3.2 y `B5-ACC-12`.

**Nota de estado, sin adornos:** lo certificado es el **mecanismo de lease** en QA. Lo que **no** está certificado es la **proyección de lista** que este panel necesita (`ahora.getSummary`, `people.list`: las dos `NOT_IMPLEMENTED_YET`, `available: false`). Certificar la presencia no certifica el panel. `PRESENCE_CAN_BE_REACTIVATED_NOW = NO`.

---

# §0 · Resumen en una página

**Qué es «Disponible ahora» en Chactivo.** Estar **en línea y visible ahora mismo**. Nada más. No es «disponible para sexo», no es «disponible para quedar», no es «cerca de ti», no es «disponible para cualquiera».

**Por qué esa y no otra.** Porque es lo único que el sistema puede afirmar con evidencia: existe un lease vivo, con reloj del servidor. Cualquier otra lectura sería una promesa que el backend no respalda.

**Lo que el prototipo sí tenía y V2 no tiene.** El modelo aprobado separa **cuatro** conceptos que V2 ha fundido en uno: `presence` (`online | recent | offline | hidden`), `availability` (texto propio), `lastActive` («Activo hace…» / «Visto hace…») e `intent` (`conversar | amistad | planes | esta-noche | deporte | cultura`, que pertenece a **cada publicación**, no a la persona). V2 sólo conserva `presence` con cuatro estados, y el panel pinta **la ciudad en el lugar donde el prototipo pintaba la disponibilidad**. La consecuencia es involuntaria pero real: el panel perdió el «qué», conservó el «dónde».

**Los cuatro hallazgos que bloquean la reactivación, todos medidos en el artefacto:**

| # | Hallazgo | Dónde | Severidad |
|---|---|---|---|
| 1 | **Un perfil bloqueado sigue apareciendo en línea.** `person_card` calcula `v_blocked` pero **sólo** lo usa para `canRequestPrivateChat` y `canStartPrivateChat`; no suprime `presence`, ni `city`, ni `photo`. | `ART06:134,141-157` | **BLOQUEANTE DE SEGURIDAD** |
| 2 | **Un perfil no elegible sigue apareciendo.** `person_card` no consulta `is_eligible` sobre el **target**; sólo sobre el **viewer**. Y `presence_join` exige sesión y sala activa, **no** elegibilidad. | `ART06:141-157` · `ART04:72-80` | **BLOQUEANTE DE ELEGIBILIDAD** |
| 3 | **`hidden_from_discovery` no oculta la presencia.** Sólo `show_online_status` lo hace. Quien se esconde del descubrimiento sigue con punto verde. | `ART06:119-128` | **BLOQUEANTE DE PRIVACIDAD** |
| 4 | **No existe fuente de lista.** El panel necesita enumerar personas; el paquete certificado tiene `person_card(uuid)` **de a una** y ninguna proyección de descubrimiento. | `ports.ts:41` · `capabilities.json:163-172` | **BLOQUEANTE DE PRODUCTO** |

Ninguno de los cuatro se arregla con copy. Los cuatro son condiciones de reactivación.

---

# §A · Definición de producto: qué significa «Disponible ahora»

## A.1 El contrato, en una línea

> **`DISPONIBLE_AHORA := presence === 'online'`** — la persona tiene un lease de presencia vivo en este instante, según el reloj del servidor, y es visible para quien mira.

Y su complemento, igual de vinculante:

> **`DISPONIBLE_AHORA ≠ disponibilidad declarada`.** El sistema no sabe qué busca nadie. Mientras el contrato no tenga un campo de disponibilidad, ninguna superficie puede insinuarlo.

## A.2 Evaluación de las cinco opciones que el gate pone sobre la mesa

| Opción | ¿Es «disponible ahora»? | Veredicto | Razón |
|---|---|---|---|
| **Conectado recientemente** | **No** | `NOT_THIS` | Es historial, no presente. El `person_card` lo llama `offline` (`tuvo lease, ya expiró`). Puede mostrarse como «Visto hace…», **nunca** en este panel |
| **Activo en este momento** | **Sí** | **`THE_DEFINITION`** | Es exactamente lo que mide `presence_leases.expires_at > now()` |
| **Disponible para conversar** | Sólo si la persona lo declara | `BLOCKED_PENDING_IMPLEMENTATION` | El prototipo tenía `Person.availability` (texto). El `ProfileVM` de V2 **no tiene el campo**. Sin campo no hay afirmación |
| **Intención explícita seleccionada** | **No** — pertenece a otro objeto | `OUT_OF_SCOPE` | En el prototipo, `intent` es propiedad de `Opin` (la publicación), **no** de `Person`. Ver §D |
| **Combinación de estado + intención** | **No** | **`REJECTED`** | Es la mecánica de Tinder/Grindr: filtrar personas por lo que buscan. Contradice el principio de producto |

## A.3 Los cuatro estados que el backend puede devolver, y qué hacemos con cada uno

Medido en `person_card` (`ART06:119-128`) y certificado en QA (`…FUNCTIONAL_CERTIFICATION:173-176`):

| `presence` | Qué significa físicamente | ¿Aparece en «Disponibles ahora»? | Literal visible |
|---|---|---|---|
| `online` | Existe un lease con `expires_at > now()` | **SÍ** | «En línea» |
| `offline` | Tuvo leases; ninguno vigente | **NO** | Ninguno en el panel. En perfil, opcionalmente «Visto recientemente» — **sólo si se certifica `lastActive`** |
| `hidden` | `show_online_status = false` | **NO**, jamás | Ninguno. Ni «oculto», ni «desconectado»: **ausencia** |
| `unknown` | Nunca hubo lease | **NO** | Ninguno |

**Regla dura:** el cliente **nunca infiere** presencia. Un `unknown` no es «offline»; es «no hay señal». El frontend ya lo respeta (`ahora.tsx:136` filtra `=== 'online'`, no `!== 'offline'`). Se conserva así.

## A.4 Lo que el panel NO puede afirmar (y hoy no afirma)

| Afirmación prohibida | Por qué es falsa con el backend actual |
|---|---|
| «Está disponible para conversar» | No existe el campo. El lease prueba conexión, no intención |
| «Está disponible para quedar» | Ni el campo ni la geolocalización existen |
| «Está a X km» / «cerca de ti» | **No hay geolocalización en el producto.** `city` es texto que la persona escribe |
| «Está conectado desde las HH:MM» | El backend no expone `last_seen_at` a terceros, y no debe |
| «Nadie te está esperando» / «N personas disponibles» | Contadores de escasez: §H los prohíbe |

## A.5 El problema del nombre, resuelto sin cambiar el nombre

«Disponibles ahora» es el literal del prototipo aprobado. Se conserva por autoridad visual. Pero **el título sólo se sostiene si el calificador viaja con él**: toda superficie que lo pinte debe llevar el significado medido —«en línea ahora mismo»— en texto accesible y en el estado vacío.

```
TITLE             = «Disponibles ahora»      (sin cambios, fidelidad al prototipo)
MEANING           = personas en línea ahora  (medido, no inferido)
QUALIFIER_REQUIRED = YES
```

Sin el calificador, el título promete disponibilidad y el sistema sólo mide conexión. Eso es exactamente el defecto `B5-ACC-12` del contrato de `/ahora`.

---

# §B · Entrada y salida

## B.1 Lo que el backend hace, medido

| Operación | Contrato | Artefacto | Certificación |
|---|---|---|---|
| `presence.join` | `Op<Mutation & Room, {leaseId, expiresAt}>` — **exige `roomId`** | `presence_join(text, integer)`; TTL por defecto **120 s**, acotado **30–600**; un lease vivo por (usuario, sala); exige sala **activa** | QA `17/17` |
| `presence.heartbeat` | `Op<Mutation & {leaseId}, {expiresAt}>` | `presence_heartbeat(uuid)`; fija `now() + 120 s`; lease ajeno → `NOT_FOUND` | QA |
| `presence.leave` | `Op<Mutation & {leaseId}, Confirmed>` | `presence_leave(uuid)`; borra **sólo lo propio**; idempotente | QA |
| Caducidad | — | **No hay limpieza**: un lease vencido simplemente deja de contar | QA (`online → offline → unknown`) |
| Lectura | `person_card.presence` | El cliente **no** puede leer `presence_leases` (`401`) | QA |

**Consecuencia de producto que hay que decir en voz alta:** `presence.join` exige una sala. **No se puede «estar disponible» sin estar dentro de una sala.** Y el panel que queremos poblar vive en `/ahora`, fuera de cualquier sala. Eso es una tensión de diseño real, no un detalle: hoy, para aparecer en «Disponibles ahora» habría que entrar a una sala primero. Ver `P-02`.

## B.2 Lo que ve la persona, caso por caso

| Escenario | Qué hace el sistema | Qué ve la persona |
|---|---|---|
| **Cierra la pestaña** | No hay `leave` fiable en el cierre. El lease **caduca solo** en ≤120 s | Deja de aparecer en un máximo de 120 s. **No se promete instantaneidad**, y el copy no puede insinuarla |
| **Pierde la conexión** | Igual que cerrar: sin latido, caduca | ≤120 s |
| **Queda idle** | **Nada lo detecta.** No hay temporizador de inactividad, y V2 no tiene el estado «inactivo» del legacy (`connection_status`) | Sigue «En línea» mientras haya latido. **No inventar un estado «ausente»** |
| **Abre dos pestañas** | Dos leases vivos (uno por pestaña) si las dos activan presencia. Al cerrar una, `leave` borra el suyo y la otra sigue | Sigue «En línea». **Es el comportamiento correcto** |
| **Vuelve después del timeout** | Su lease ya no existe; `heartbeat` devuelve `NOT_FOUND` | Debe **volver a activar** presencia. **Nunca reactivar en silencio** |
| **Está en dos salas** | Dos leases (uno por sala) | Sigue siendo **una** persona «En línea». La UI no debe sumar leases ni inventar un contador |

## B.3 El latido: el defecto de producto que nadie ha escrito

`PresenceControls.tsx:31-33` ofrece **«Renovar presencia» como botón manual** y **no hay temporizador**. Con un TTL de 120 s, eso significa que **la persona cae a `offline` dos minutos después de activar la presencia** salvo que pulse un botón cada dos minutos. La honestidad del componente es correcta —no finge un latido— pero el resultado es un panel que nunca tiene a nadie, o que exige una acción absurda.

```
HEARTBEAT_MODE = AUTOMATIC_WHILE_SURFACE_VISIBLE   (sólo cuando presencia esté certificada)
MANUAL_FALLBACK = «Renovar presencia»              (se conserva)
STOP_CONDITIONS = unmount · pestaña oculta · logout · cambio de scope
```

Un latido automático **no** es un latido falso: `presence_heartbeat` existe y responde. Lo que estaba prohibido —y sigue estándolo— es simular presencia sin certificación. Con certificación, el temporizador es la única forma de que la promesa «Disponibles ahora» sea cierta.

**Inconsistencia menor, a resolver en el mismo sitio:** `join` acepta TTL hasta 600 s; `heartbeat` fija 120 s y lo ignora. Un contrato con dos TTL distintos no es un contrato.

---

# §C · Privacidad: quién puede verme

## C.1 La regla

> **Elegibilidad primero.** Nadie aparece en «Disponibles ahora» si no es visible, elegible y no bloqueado — en el servidor, no en el filtro del cliente.

## C.2 Matriz de supresión

| Caso | ¿Puede verme? | Estado en el backend hoy | Veredicto |
|---|---|---|---|
| `show_online_status = false` | **No** (`presence = hidden`) | **Aplicado** (`ART06:119-121`) | `DEFINED` |
| `hidden_from_discovery = true` | **No** | **NO aplicado a presencia.** `person_card` no lo consulta para `presence` | **`GAP`** |
| Bloqueo en cualquier dirección | **No** — ausencia total | **NO aplicado a presencia.** `v_blocked` sólo afecta a los dos `can*PrivateChat` | **`GAP` — bloqueante** |
| Incorporación incompleta (`is_eligible = false`) | **No** | **NO aplicado.** `person_card` no consulta `is_eligible(target)`, y `presence_join` no exige elegibilidad | **`GAP` — bloqueante** |
| Cuenta suspendida (`access_restricted = true`) | **No** | **NO aplicado** por la misma razón | **`GAP` — bloqueante** |
| Perfil con foto no `ready` | **No** (una cuenta elegible siempre tiene foto `ready`; `is_eligible` exige todos los requisitos) | Hoy, si fuera inelegible, devolvería `photo.kind = 'none'` | `DEFINED` **una vez** arreglado el caso anterior |
| Cuenta eliminada / `is_guest` | **No** | `is_eligible` los excluye; no se consulta en el target | **`GAP`** (mismo arreglo) |
| `in_private_with` (V1) | **No se revela** | El lease V2 **no tiene ese campo**. No reintroducirlo | `DEFINED` |
| Staff / moderación | **No identificable** desde el panel: sin insignias, sin roles | `person_card` no devuelve rol | `DEFINED` |

## C.3 «¿Puedo ocultarme?» — sí, y con dos interruptores distintos

| Interruptor | Qué hace | Qué NO hace |
|---|---|---|
| `show_online_status` | Me saca de toda superficie de presencia; devuelvo `hidden` | No me saca de `/personas` ni de la búsqueda de perfiles |
| `hidden_from_discovery` | **Debe** sacarme de toda superficie de descubrimiento, incluida «Disponibles ahora» | No debe impedir que alguien con mi enlace abra mi perfil (`canOpenProfile` sigue dependiendo de `profile_visible`) |

**Regla de composición:** en una superficie de descubrimiento (lista), **`hidden` gana**. Dentro de un perfil concreto, manda `profile_visible`. Son preguntas distintas y no deben confundirse.

## C.4 Lo que el panel no puede hacer con la privacidad ajena

- No puede decir «N personas en línea» si esas N incluyen a alguien bloqueado o inelegible.
- No puede revelar la hora exacta de conexión de nadie.
- No puede distinguir «oculto» de «desconectado»: ambas cosas son **ausencia**.
- No puede usar el orden de la lista para inferir quién acaba de conectarse.

---

# §D · Presencia, intención y momento: la separación

## D.1 Lo que el prototipo aprobado dice, literalmente

`src/types/social.ts`:

```ts
export type Presence = 'online' | 'recent' | 'offline' | 'hidden';
export interface Person { … availability: string; presence: Presence; lastActive: string; … }
export type IntentId = 'conversar' | 'amistad' | 'planes' | 'esta-noche' | 'deporte' | 'cultura';
export interface Opin { … intent: IntentId; … }
```

`src/utils/presence.ts` traduce los estados:
`online → «En línea»` · `recent → «Activo {lastActive}»` · `offline → «Visto {lastActive}»` · `hidden → null`.

**La intención es de la publicación. La disponibilidad es de la persona. La presencia es del sistema.** Tres objetos, tres dueños.

## D.2 Tabla de separación

| Concepto | Dueño | Naturaleza | Duración | Dónde se ve | Estado en V2 |
|---|---|---|---|---|---|
| **Presencia** | Sistema | Hecho medido (lease) | ≤120 s | «En línea», punto verde | `ProfileVM.presence` — **existe** |
| **Disponibilidad declarada** | Persona | Texto propio | Hasta que la cambie | Segunda línea del panel (prototipo) | **No existe** (`availability` no está en `ProfileVM`) |
| **Actividad reciente** | Sistema | Hecho medido (último lease) | Persistente | «Visto hace…» | **No existe** (`lastActive` no está en `ProfileVM`) |
| **Intención** | Persona, **por publicación** | Elección puntual | Lo que dure la publicación | OPIN / Esencias (ocultas) | **No existe** (`OpinPostVM` no tiene `intent`) |
| **Momento** | Persona, **por publicación** | Contexto actual | La publicación | OPIN / Esencias (ocultas) | **No existe** |

## D.3 Auditoría: ¿el producto actual mezcla estos conceptos?

**Veredicto: `PASS` en el modelo, con dos defectos de copy.**

- No hay mezcla de conceptos porque **dos de los tres no existen**: V2 no tiene «qué buscas» ni «momento» en ninguna superficie viva. El riesgo no es la mezcla, es la **absorción**: que Presence se convierta en el sitio donde se cuela la intención porque es la única superficie social que queda.
- **Defecto 1 (copy):** `/personas` promete en el buscador lo que no busca. `personas.tsx:256` — placeholder «Nombre, comuna o interés». El filtro real (`:230-232`) busca `displayName`, `city` y `bio`. **No hay campo «interés»**. Es una promesa falsa en el sitio más visible del descubrimiento.
- **Defecto 2 (copy):** el mismo `presence === 'online'` se llama «Disponibles ahora» en `/ahora` (`ahora.tsx:132`), «En línea» en el chip de `/personas` (`personas.tsx:250`) y «En línea» en la tarjeta (`:55`). Tres nombres para un dato. No es un error de concepto, pero confunde: «disponible» y «en línea» no son sinónimos.

## D.4 La regla que impide la absorción

```
PRESENCE_MUST_NOT_CARRY_INTENT = INVIOLABLE
```

- Ningún filtro de «Disponibles ahora» puede ser una intención.
- Ninguna etiqueta de persona puede describir qué busca.
- Si algún día vuelve la intención, vuelve **en la publicación**, no en la persona — como en el prototipo.

---

# §E · Copy

## E.1 Inventario auditado

| Literal | Dónde | Veredicto | Acción |
|---|---|---|---|
| «Disponibles ahora» | `ahora.tsx:132` | Autoridad del prototipo, pero sobre-afirma sin calificador | **Conservar + calificador obligatorio** (§A.5) |
| «Nadie disponible ahora» | `ahora.tsx:133` | Afirma escasez y usa el mismo verbo ambiguo | **Sustituir** por el del prototipo (abajo) |
| «Nadie visible en línea en este momento. Vuelve más tarde o revisa Personas.» | prototipo `Ahora.tsx:112` | **Es el literal correcto**: dice «visible», dice «en línea», no presiona | **Adoptar** |
| «En línea» | `personas.tsx:55` · `PresenceAvatar` | Único literal con base medida | Conservar |
| «Personas disponibles» (aria-label) | prototipo `:107` | Accesible, correcto | Conservar como nombre accesible de la sección |
| «Activo» / «Activo hace…» | prototipo, **no en V2** | Requiere `lastActive`, que no existe | **No introducir** |
| «Con ganas de conversar» | — | Sugiere intención y disponibilidad sexual | **Prohibido** |
| «Cerca de ti» / «cerca» / «a X km» | — | No hay geolocalización | **Prohibido** |
| «Gente real con la que podrías tener una buena conversación.» | `personas.tsx:244` | Honesto, alineado | Conservar |
| «Sólo mostramos la comuna que cada persona decide compartir. Nunca distancias ni ubicación exacta.» | `personas.tsx:259` | **Ejemplar**: es la frase que hace honesto el panel | **Conservar y replicar** en `/ahora` |
| «Nombre, comuna o interés» | `personas.tsx:256` | Promete un campo inexistente | **Sustituir** por «Nombre, comuna o bio» |
| «La presencia en salas se activará cuando el servicio esté certificado.» | `PresenceControls.tsx:27` | Jerga interna («certificado») expuesta al usuario | **Reescribir**: «Aún no puedes activar tu presencia. Estamos terminando de prepararla.» |

## E.2 Las frases que este panel no puede contener nunca

| FRASE | POR QUÉ |
|---|---|
| «Hay 12 personas disponibles» | Cuenta escasez y afirma intención ajena |
| «Nadie te está esperando» | Manipulación emocional |
| «Actívate y consigue más visitas» | Convierte presencia en métrica de rendimiento |
| «Cerca de ti» | Geolocalización inexistente |
| «Disponible para quedar» | Intención inventada |
| «Última conexión hace 2 min» | Dato que el backend no expone a terceros |
| «Ahora mismo hay gente conectada» | Afirmación global que el sistema no puede sostener si la lista falla |

## E.3 Regla de estados vacíos

```
EMPTY_TONE = NEUTRAL
FORBIDDEN = urgency, scarcity, counters, FOMO, "vuelve más tarde" imperativo repetido
```

Un vacío significa **«no hay nadie en línea ahora»**, no «estás fallando». El literal del prototipo cumple; el actual no.

---

# §F · Orden: cómo se ordena sin ranking

## F.1 Reglas duras

```
PAY_TO_RANK        = FORBIDDEN
PREMIUM_BOOST      = FORBIDDEN
PROXIMITY_ORDER    = FORBIDDEN   (no existe la geolocalización que lo haría posible)
ACTIVITY_ORDER     = FORBIDDEN   (crearía una élite estable de quienes más horas pasan)
INTENT_ORDER       = FORBIDDEN   (no existe el dato, y sería §D.4 violado)
AGE_ORDER          = FORBIDDEN
```

## F.2 La única opción que queda, y por qué

```
ORDERING = STABLE_MIX
```

`STABLE_MIX` = orden determinista derivado de `hash(viewerId, profileId, día)`, distinto por espectador y estable dentro del día.

| Criterio | `STABLE_MIX` |
|---|---|
| ¿Crea un puesto comprable o ganable? | **No** |
| ¿Convierte horas conectado en ventaja? | **No** |
| ¿Insinúa proximidad? | **No** |
| ¿Es verificable por el usuario? | Sí: dos recargas el mismo día dan el mismo orden |
| ¿Da exposición comparable a todos? | Sí, en el plazo de días |

**Por qué no «actividad reciente»:** parece neutra y no lo es. Quien está conectado más horas aparece siempre arriba; la lista se convierte en un ranking de dedicación, y el resto se vuelve invisible. Es exactamente el mecanismo que produce las apps que este producto no quiere ser.

## F.3 Parámetros

| Parámetro | Valor | Fuente |
|---|---|---|
| Filtro | `presence === 'online'` **y** elegible **y** visible **y** no bloqueado | §C |
| Excluir | yo mismo | — |
| Tamaño del panel | 4 (como hoy, `ahora.tsx:136`) — **del manifiesto**, no hardcodeado | `pageLimitMax` |
| Lista completa | `/personas`, cursor keyset, `Page<PersonVM>` | `ports.ts:41` |
| Orden en `/personas` | el mismo `STABLE_MIX` | coherencia entre superficies |

**Nota de contrato:** `pageLimitMax` es hoy el único límite publicado en `ProductRules`. Si el panel necesita un límite propio, **se publica en reglas**, no se escribe en el componente (AGENTS.md).

---

# §G · Safety

## G.1 Reglas de supresión, todas en servidor

| Regla | Estado hoy | Veredicto |
|---|---|---|
| Bloqueo (cualquier dirección) → ausencia | **No aplicado a presencia** | **`GAP`** |
| `access_restricted` / suspensión → ausencia | **No aplicado** | **`GAP`** |
| Restricción de moderación activa → ausencia | **No aplicado** (no hay estado expuesto en `person_card`) | **`GAP`** |
| `hidden_from_discovery` → ausencia | **No aplicado** | **`GAP`** |
| Sin fuga de staff | `person_card` no devuelve rol ni insignia | `DEFINED` |
| Sin autores legacy de OPIN | La presencia sale **sólo** de `presence_leases` | `DEFINED` — y se documenta como invariante |
| Sin perfiles históricos | `is_eligible` excluye `is_guest`; cuentas borradas sin lease | `DEFINED` tras el arreglo de elegibilidad |
| Sin `in_private_with` | V2 no tiene el campo | `DEFINED` — **no reintroducirlo** |
| `realtime.presence` acotado al scope | Suscripción por sala (`$threadId.tsx:76`) | `DEFINED`; el manifest pide «Privacy flags, TTL, in_private_with suppression and cleanup» |

## G.2 El invariante de la ausencia

> **Una persona suprimida no aparece «en gris» ni «como desconectada». No aparece.**

Mostrar a un bloqueado como «desconectado» ya es una fuga: confirma que la cuenta existe. La única representación segura de la supresión es la ausencia.

## G.3 Lo que ya dice el artefacto y hay que respetar

`ART04:26-30` lo declara como vínculo duro: *«`presence_leases` NO autoriza participación en una sala, NO otorga elegibilidad y NO clasifica a nadie como “disponible para conversar”. Es una señal de PRESENCIA para pintar `PersonVM.presence`. Quien la convierta en permiso rompe el modelo.»*

Este contrato lo asume entero. **«Disponibles ahora» es una señal, no un permiso** — y por eso `canRequestPrivateChat` sigue dependiendo de `allow_private_requests`, bloqueo y elegibilidad del **viewer**.

---

# §H · Estados: carga, vacío, caído, error, no elegible

## H.1 Estados de producto

| Estado | Cuándo | Qué se ve | Regla |
|---|---|---|---|
| `LOADING` | Lectura en curso | Esqueleto del panel, con el título ya dibujado | Nunca un contador antes de tener datos |
| `EMPTY` | Respondió y no hay nadie `online` visible | «Nadie visible en línea en este momento. Vuelve más tarde o revisa Personas.» | **Neutral**, con salida a Personas |
| `UNAVAILABLE` | La fuente de lista no está certificada o no responde | «Aún no podemos mostrarte quién está en línea.» + «Reintentar» si es reintentable | **Nunca** «Nadie disponible» — un falso vacío es una mentira |
| `ERROR` | Fallo reintentable | Mensaje + «Reintentar» | No jerga técnica |
| `NOT_ELIGIBLE` | La sesión no es elegible | No se llega: `EligibilityGate` corta antes | Si ocurre, estado honesto, sin lista |
| `SELF_HIDDEN` | Yo tengo `show_online_status = false` | Sin aviso en el panel | Se informa en ajustes, no aquí |

## H.2 La distinción que más importa

```
EMPTY        ≠ UNAVAILABLE
```

Un payload vacío es `empty`, nunca `populated` con lista vacía. El frontend ya lo respeta (`SummarySection` + `ResourceView`, regresión del gate de integridad de estado). **El defecto a evitar es el falso vacío:** si `presence.join` está certificada pero la lista no, el panel no puede decir «Nadie disponible ahora» — tiene que decir que aún no puede mostrarlo.

## H.3 Stream

`realtime.presence` **no es necesario** para este panel: la lista es una lectura. El stream sólo sirve dentro de la sala. Si el stream cae, `/ahora` no se degrada; la sala muestra «Presencia no disponible» (ya implementado).

---

# §I · Relación con el chat

## I.1 El recorrido, y lo que ninguna atajo puede saltarse

```
Momento  →  conversación pública (sala)  →  afinidad  →  perfil  →  privado
```

## I.2 CTA por superficie

| Superficie | Elemento | Acción permitida | Acción prohibida |
|---|---|---|---|
| «Disponibles ahora» (fila) | avatar + nombre | Abrir perfil `/u/$id` si `canOpenProfile` | **Enviar solicitud desde la lista** · abrir chat privado |
| «Disponibles ahora» (encabezado) | «Personas» | `/personas` | «Ver todos en línea» como contador |
| Tarjeta de persona | tarjeta | Vista rápida → perfil | Botón de DM |
| Sala | `PresenceControls` | Activar/renovar/salir de **mi** presencia | Escribir a alguien por estar «en línea» |
| Perfil | — | «Solicitar conversación» si `canRequestPrivateChat` | Cualquier CTA que ignore esa bandera |

## I.3 La regla

```
PRESENCE_IS_NOT_A_DM_SHORTCUT = TRUE
```

Un punto verde **no** autoriza a nadie a escribirme directo. La entrada al privado sigue siendo la solicitud, que exige bloqueo resuelto, preferencia y elegibilidad. Si el panel llevara un botón de mensaje, convertiría «estoy conectado» en «acepto privados», y eso es una decisión que sólo yo puedo tomar en mi perfil.

---

# §J · Decisiones del owner

Tres, y ninguna es cosmética. Detalle completo en `V2_PRESENCE_OWNER_DECISION_PACKET_R1.md`.

| ID | Pregunta | Recomendación |
|---|---|---|
| `P-01` | ¿Se recupera la **disponibilidad declarada** (`availability`) del prototipo? | **A — no** en esta reactivación; requiere campo nuevo y reabre el riesgo de «disponible» con sentido sexual |
| `P-02` | **Alcance** de la presencia: global o por sala | **A — global**, sin SQL nuevo (`person_card` ya agrega), con la lista nueva de §K |
| `P-03` | ¿La **ciudad** se sigue mostrando en el panel de `/ahora`? | **B — quitarla** del panel; conservarla en `/personas` con su nota de honestidad |

```
PRESENCE_OWNER_DECISIONS_PENDING = 3
```

---

# §K · Qué falta exactamente para reactivar

## K.1 Backend (MORADO) — cuatro condiciones

1. **`people_list`** (o el `people` de `ahora.getSummary`): enumeración paginada de `PersonVM` con **toda** la supresión aplicada en servidor y `STABLE_MIX` (§F). Hoy no existe ninguna fuente de lista.
2. **`person_card` debe suprimir de verdad:** bloqueo bilateral → ausencia; `hidden_from_discovery` → ausencia; `is_eligible(target)` falso → ausencia.
3. **`presence_join` debe exigir elegibilidad**, no sólo sesión y sala activa. Si no, una cuenta a medio onboarding puede tener lease.
4. **Un TTL, no dos:** `join` acota 30–600 y `heartbeat` fija 120. Debe haber una sola verdad.

## K.2 Frontend (CIAN) — tres condiciones

1. **La compuerta del panel está mal:** `ahora.tsx:196` lo pinta con `useCapability('presence.join')` a secas. Debe exigir **también** la fuente de lista. Con presencia certificada y `ahora.getSummary` no, el panel aparece y la sección dice «Aún no disponible» bajo un título que promete gente. Es el falso vacío de §H.2.
2. **Copy:** §E.1, cinco sustituciones.
3. **Latido:** §B.3.

## K.3 Correcciones al registro previo

`V2_P0_PHOTO_PRIVACY_REVEAL_FRONTEND_AND_PRESENCE_REVIEW_R1.md:213` afirma: *«No hay ninguna otra ruta que pinte presencia (`/personas` **no** la usa)»*. **Es falso.** `/personas` pinta presencia en tres sitios (`personas.tsx:55, 73, 130`) y filtra por ella (`:230`). Hay **tres** superficies de presencia (`/ahora`, `/chat/salas/$threadId`, `/personas`), no dos. El contrato de ese gate no se edita aquí; el delta se registra en este documento.

---

# §L · Verificación

```
PRESENCE_PRODUCT_CONTRACT            = READY
PRESENCE_PRIVACY_MODEL               = READY   (modelo definido; enforcement con 3 GAP)
PRESENCE_BLOCK_SUPPRESSION           = GAP
PRESENCE_ELIGIBILITY                 = GAP
PRESENCE_MOMENTO_INTENCION_SEPARATION = PASS   (2 defectos de copy, §D.3)
PRESENCE_OWNER_DECISIONS_PENDING     = 3
PRESENCE_CAN_BE_REACTIVATED_NOW      = NO

SQL_EXECUTED                         = NO
BACKEND_MUTATED                      = NO
PRODUCTION_CHANGED                   = NO
FRONTEND_TOUCHED                     = NO
DEPLOY                               = NO
PRESENCE_ACTIVATED                   = NO
```

**Por qué `NO`, en una frase:** reactivar hoy mostraría a personas bloqueadas, a cuentas suspendidas y a gente a medio onboarding como «disponibles», sobre una lista que además no existe.

`V2_PRESENCE_PRODUCT_REACTIVATION_READY_FOR_OWNER_REVIEW`

**STOP. NO activar Presence. NO SQL. NO Production. NO deploy.**
