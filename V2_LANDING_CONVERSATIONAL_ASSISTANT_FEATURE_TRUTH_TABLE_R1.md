# V2 · Tabla maestra de verdad de funciones — asistente del landing (R1)

**Archivo:** `V2_LANDING_CONVERSATIONAL_ASSISTANT_FEATURE_TRUTH_TABLE_R1.md`
**Gate:** `V2_LANDING_CONVERSATIONAL_ASSISTANT_PRODUCT_CONTRACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / UX / COPY / CONVERSIÓN / POLICY
**Clase:** `DESIGN_ONLY` · `DOCUMENTATION_ONLY`
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **Frontend canónico:** `v2-integration/approved`

```
NO SQL. NO backend mutation. NO Production. NO deploy.
NINGUNA RESPUESTA DE ESTE DOCUMENTO SE HA PUBLICADO.

ESTADO: las 3 decisiones de §4 están cerradas por el owner (2026-10-29) y el copy está finalizado.
D_PC_01 = OWNER_APPROVED_C · D_PC_02 = OWNER_APPROVED_A · D_PC_03 = OWNER_APPROVED_A
NEEDS_EDIT_PENDING = 0 · OWNER_APPROVED_B_TOTAL = 35 · BLOCKED_TEXTS_HELD = 7
La tabla refleja los textos aprobados; el código NO está parcheado todavía.
```

---

## §0 · El problema que resuelve esta tabla

Un asistente puede fallar de dos maneras, y la segunda es peor:

1. **Inventa lo que Chactivo hace** — se corrige con una KB.
2. **Dice la verdad sobre lo que Chactivo es y miente sobre lo que está
   disponible** — no se corrige con una KB, porque la KB no sabe en qué estado
   está cada función.

Esta tabla es la segunda fuente. La primera ya existe
(`src/proposals/assistantKb.ts`, 18 entradas `OWNER_APPROVED`); la segunda no
existía en ningún sitio, y por eso el runtime de backend la declaró `GAP`
(`V2_LANDING_CONVERSATIONAL_AI_BACKEND_ARCHITECTURE_R1.md`, `KNOWLEDGE_SOURCE`).

---

## §1 · Las dos preguntas que NO son la misma

| Pregunta | Quién la responde | De dónde sale el dato |
|---|---|---|
| **¿Qué es Chactivo y cómo funciona?** | la KB | texto aprobado por el owner (`D-01`…`D-15`, `D-A1`…`D-A3`) |
| **¿Esto está disponible ahora?** | esta tabla | estado de producto, con evidencia |

**Decisión de diseño, y es la que evita casi todos los errores:** el asistente
**describe el producto, no el build**. El visitante pregunta por la app, no por el
grado de certificación de la superficie V2. Por eso la columna que gobierna las
respuestas es `PRODUCT_STATUS` y no `V2_CONTRACT_CLASS`.

La segunda columna se conserva igualmente, porque sin ella no se puede auditar si
lo que el asistente dice coincide con lo que el código permite. Se documenta, no
se habla.

---

## §2 · Los seis estados, definidos antes de usarlos

| Estado | Significado | ¿Puede el asistente decir «sí existe»? | ¿Puede decir «está disponible»? |
|---|---|---|---|
| `ACTIVE` | En el producto y descrito por una respuesta aprobada | **sí** | **sí** |
| `CERTIFIED` | Certificado en el manifiesto con evidencia; operable o a un paso acotado | **sí** | **sí**, si además es `ACTIVE` |
| `HIDDEN` | Existe en el producto pero **no se presenta** en la superficie del lanzamiento | **sí, describiéndolo** | **NO** |
| `COMING_SOON` | Anunciado por decisión de producto, todavía no disponible | **sí** | **sí**, como «todavía no» |
| `NOT_IMPLEMENTED` | No existe | **NO** | **NO** |
| `BLOCKED` | Existe el diseño o parte del producto, pero algo externo impide usarlo | **sí, con el límite** | **NO** |

**Tres reglas que se derivan y no se negocian:**

```
HIDDEN          ≠ ACTIVE
NOT_IMPLEMENTED ≠ COMING_SOON   (salvo decisión explícita del owner)
BLOCKED         ≠ «pronto»
```

La tercera es la trampa práctica: `BLOCKED` suele convertirse en «pronto» al
redactar. No se convierte. «Pronto» es una promesa de calendario, y esta tabla no
tiene calendario.

**Estado por defecto de todo lo que no esté aquí: `NOT_IMPLEMENTED`.** Es
fail-closed: lo que no se ha medido no se afirma.

---

## §3 · La tabla

`PUBLIC_CLAIM` es la frase máxima permitida. `FORBIDDEN_CLAIM` es lo que **no**
puede decirse aunque suene bien. `CTA` es la única acción que puede sugerirse.

| # | FEATURE | PRODUCT_STATUS | V2_CONTRACT_CLASS | PUBLIC_CLAIM (máximo) | FORBIDDEN_CLAIM | CTA |
|---|---|---|---|---|---|---|
| 1 | **Ahora** | `NOT_IMPLEMENTED` | `ahora.getSummary` `NOT_IMPLEMENTED_YET` | nada; no se menciona | «mira quién está ahora», «gente conectada en tu ciudad» | — |
| 2 | **Chat público / salas** | `ACTIVE` (`D-01`, `D-10`) | `rooms.*` `AVAILABLE_AFTER_BOUNDED_FIX` | «Hay salas públicas por tema.» | «salas llenas», «miles de personas», «X salas abiertas» | invitar a registro |
| 3 | **Personas** | `ACTIVE` (`D-09`, enmendada por `D-PC-02 = A`) | `people.list` `NOT_IMPLEMENTED_YET` | «En Personas ves a otra gente: nombre, ciudad si la comparten y foto desenfocada.» | «filtra por quién está en línea», «disponibles ahora» — **fuera del texto aprobado hasta que Presence esté implementada y certificada** | invitar a registro |
| 4 | **Privacidad de foto (desenfoque)** | `ACTIVE` (`D-04`, `D-05`) | `photo.readBlurred` `CERTIFIED_AVAILABLE` | «Por defecto los demás ven una versión desenfocada.» | «por tu seguridad», «para evitar perfiles falsos» (prohibidas por el validador) | — |
| 5 | **Reveal (ver original)** | `ACTIVE` (`D-06`) | `photo.requestReveal` · `respondReveal` `NOT_IMPLEMENTED_YET` | «Tienes que pedirla y la otra persona decide.» | «se revela solo», «caduca», «expira», «automático» | invitar a registro |
| 6 | **Perfil** | `ACTIVE` (`D-15`) | `profile.*` `AVAILABLE_AFTER_BOUNDED_FIX` | «Al crear la cuenta eliges nombre visible y subes una foto.» | «perfil verificado», «perfil público completo» | invitar a registro |
| 7 | **Chat privado** | `ACTIVE` (`D-10`) | `privateChat.*` `AVAILABLE_AFTER_BOUNDED_FIX` | «Empieza con una solicitud; sólo se abre si la aceptan.» | «escríbele ya», «mensajes ilimitados a cualquiera» | invitar a registro |
| 8 | **Solicitudes** | `ACTIVE` (`D-10`) | `requests.*` `AVAILABLE_AFTER_BOUNDED_FIX` | «Puedes cancelarla si te arrepientes antes.» | «solicita a todos», «respuesta garantizada» | invitar a registro |
| 9 | **OPIN** | `HIDDEN` (`D-07` enmendada por `D-PC-01 = C`; chip oculto) | `opin.*` `AVAILABLE_AFTER_BOUNDED_FIX` (14) + `opin.reply` `NOT_IMPLEMENTED_YET` | «OPIN es donde publicas cosas breves: un plan, una idea, una opinión.» + sufijo `HIDDEN` compuesto por el runtime | «ya puedes publicar», «comenta ahora», «responder» como capacidad vigente | — |
| 10 | **Esencias** | `HIDDEN`, sin definición funcional (`D-08`) | no está en el contrato | «Esencias es una sección de Chactivo.» | cualquier formato, límite, visibilidad o «próximamente» | — |
| 11 | **Presence / «Disponibles ahora»** | `NOT_IMPLEMENTED` | `presence.*` `NOT_IMPLEMENTED_YET` (3) | nada; no se menciona | «cuánta gente hay conectada», «disponibles ahora» | — |
| 12 | **Soporte** | `BLOCKED` (canal no decidido: `S-01`) | no está en el contrato | «todavía no puedo darte un canal de soporte» | inventar correo, formulario, horario o URL | — |
| 13 | **Tickets** | `NOT_IMPLEMENTED` | no está en el contrato | nada | «abre un ticket», «el equipo te responderá en X» | — |
| 14 | **Premium / pagos** | `NOT_IMPLEMENTED` | `paidVerification` `NOT_NEEDED_V2` | nada más allá de «Crear tu cuenta es gratis.» | «hay plan premium», «gratis para siempre», «sin costes» | — |
| 15 | **Admin / panel de staff** | `NOT_NEEDED_V2` | `adminPrototype` `NOT_NEEDED_V2` | nada | «hay panel de administración», «moderadores con acceso» | — |
| 16 | **Asistente (sí mismo)** | `ACTIVE` como función; `RUNTIME_NOT_CERTIFIED` | `assistant.ask` `NOT_IMPLEMENTED_YET` (propuesta) | «Soy el asistente automatizado de Chactivo.» | «soy una persona», «formo parte de moderación», «soy IA de última generación» | — |
| 17 | **Registro** | `ACTIVE` (`D-15`) | `auth.signUp` `AVAILABLE_AFTER_BOUNDED_FIX` | «Crear tu cuenta es gratis» + pasos de `D-15` | «registro en 10 segundos», «sin foto», «sin correo» | **crear cuenta** |
| 18 | **Eliminar cuenta** | `NOT_IMPLEMENTED` (`D-A1`) | `accountDeletion` `NOT_NEEDED_V2` | «Esa opción todavía no está disponible y no puedo confirmarte cómo se hará.» | «bórrala desde ajustes», «se borra en 7 días» (decisión interna, no publicada) | — |
| 19 | **Documentos legales** | `BLOCKED` | rutas `/legal/*` existentes; texto no publicado | «Los documentos legales todavía están en preparación.» | citar, resumir, parafrasear o fechar cualquier documento | — |
| 20 | **Normas de la comunidad** | `BLOCKED` (mismo estado que 19) | `/legal/normas` canónica (`D-02`) | «Todavía están en preparación.» | enunciar normas concretas como vigentes | — |
| 21 | **Notificaciones** | `NOT_IMPLEMENTED` | `notifications.*` mixto | nada | «te avisamos cuando…» | — |
| 22 | **Push / instalación** | `NOT_IMPLEMENTED` | `push.*` `NOT_IMPLEMENTED_YET` | nada | «descarga la app», «activa las notificaciones» | — |
| 23 | **Bloquear a alguien** | `BLOCKED` | `safety.block` `AVAILABLE_AFTER_BOUNDED_FIX` | «No tengo esa información confirmada.» | «bloquéalo y no volverá a verte», «puedes bloquear desde su perfil» | — |
| 24 | **Reportar / moderación** | `BLOCKED` | `safety.report` `AVAILABLE_AFTER_BOUNDED_FIX`; `staff_memberships` `NOT_IMPLEMENTED` | «No puedo darte un canal de reporte dentro de la app.» | «repórtalo y el equipo lo revisará», «hay moderadores», «te responderemos en 24 h» | — |

---

## §4 · Conflictos medidos entre la KB aprobada y el estado del producto

Estos tres no eran errores de esta tabla: eran contradicciones **reales** entre dos
fuentes legítimas. Se reportaron sin resolverlas por cuenta del agente. **El owner
decidió las tres el 2026-10-29** (`V2_LANDING_ASSISTANT_OWNER_DECISION_PACKET_R1.md`);
se conserva el registro de lo que decía cada una porque el historial de una
contradicción es lo que impide reintroducirla.

### `D-PC-01` — `D-01` y `D-07` describen OPIN, que no se presenta · **`RESUELTO` (`= C`)**

- **Hecho:** `que_es` (`D-01`, `OWNER_APPROVED`) dice «Tienes salas públicas por
  tema, OPIN para publicar cosas breves y Personas…». `opin` (`D-07`) describe
  comentarios, reacciones y guardado.
- **Hecho:** los chips de OPIN y Esencias **no se muestran**
  (`Assistant.tsx:25`: `VISIBLE_TOPICS` filtra `opin` y `esencias`), y
  `routes/index.tsx:16` declara que quedan fuera «hasta estar habilitadas».
- **Hallazgo añadido al medir:** `D-07` decía «la gente puede comentar,
  **responder**, reaccionar o guardar», pero `opin.reply` es
  `NOT_IMPLEMENTED_YET` — sólo `addComment` está en `AVAILABLE_AFTER_BOUNDED_FIX`.
  No era un problema de estado: era una capacidad inexistente en un texto aprobado.
- **Decisión del owner:** editar `D-07` y **retirar «responder»**. OPIN se sigue
  describiendo honestamente y el «no se presenta» lo compone la UI con el sufijo
  `HIDDEN`; no se reescribe el corpus más de lo necesario.
- **Efecto:** texto nuevo en canonical answers `A08`; `assistantKb.ts` cambia con
  `KB_PATCH_01` (§F de ese documento), no aquí.

### `D-PC-02` — `D-09` afirma un filtro de presencia que no existe · **`RESUELTO` (`= A`)**

- **Hecho:** `personas` (`D-09`) decía «Puedes buscar, filtrar por quienes están en
  línea…».
- **Hecho:** `presence.join`/`heartbeat`/`leave` son `NOT_IMPLEMENTED_YET`, y el
  panel de Presence está apagado con tres decisiones abiertas (`P-01`, `P-02`,
  `P-03`).
- **Riesgo:** la respuesta prometía una capacidad que hoy no puede existir. Es
  exactamente el fallo que `FEATURE_HALLUCINATION_GUARD` debe impedir, y ocurría
  **en un texto aprobado**.
- **Decisión del owner:** retirar «filtrar por quienes están en línea» hasta que
  Presence esté implementado **y certificado**. **El lanzamiento del asistente no se
  bloquea por Presence.**
- **Efecto:** texto nuevo en canonical answers `A09`; la frase queda prohibida en la
  fila 3 de §3 de forma permanente mientras Presence siga apagada.

### `D-PC-03` — falta el copy de diferenciación · **`RESUELTO` (`= A`)**

- **Hecho:** el brief pide `WHY_DIFFERENT`, `COMPARE_GRINDR` y `COMPARE_TINDER`.
  La KB no tiene ninguna entrada con esa función, y la regla del endpoint exige
  **igualdad literal** con una respuesta de la KB: sin entrada nueva, el asistente
  no puede responder nada que el visitante reconozca como respuesta.
- **Decisión del owner:** aprobar `B12` (`diferencia`), `B13` (`comparacion_grindr`)
  y `B14` (`comparacion_tinder`) **tal como están**, bajo cuatro reglas: no afirmar
  superioridad, no atacar Grindr ni Tinder, no caracterizar negativamente a sus
  usuarios y explicar sólo diferencias de experiencia/producto.
- **Efecto:** `OWNER_APPROVED_A` en canonical answers §B. Siguen sin servirse: falta
  la entrada en la KB y los ids.

**Lo que «resuelto» no significa:** no significa aplicado. Las tres viven en los
documentos; el código no ha cambiado. `assistantKb.ts` sigue con los dos textos
antiguos y no tiene entradas de diferenciación.

---

## §5 · Lo que esta tabla cambia en el runtime (sin implementarlo)

| Pieza | Qué tiene que pasar | Quién |
|---|---|---|
| `assistantKb.ts` | **2 cláusulas + 17 entradas**: `opin` pierde «responder» y `personas` pierde «filtrar por quienes están en línea»; se añaden las 17 respuestas aprobadas. Las otras 16 entradas no se tocan. Handoff exacto en canonical answers §F | ingeniería |
| Espacio de ids | **14 ids nuevos** en `AssistantTopicId` y en `ASSISTANT_TOPIC_IDS`; 3 ids existentes reutilizados (`chat_privado`, `solicitudes`, `perfil`); `B19` enrutado a `identidad` | ingeniería |
| Versión de KB | subir `ASSISTANT_KB_VERSION` a `assistant-kb-v2` y re-validar: sin el bump, la versión servida miente sobre qué corpus respondió | ingeniería |
| Tabla de estado | nueva fuente de datos, versionada, con las 24 filas de §3 | ingeniería (Agent 2) |
| Endpoint | al responder, comprobar `PRODUCT_STATUS` del tema y aplicar §2 | backend |
| Validador | añadir `STATUS_CLAIM_PROHIBITED`: una respuesta `HIDDEN`/`BLOCKED` no puede contener «ya puedes», «disponible» ni «pronto» | backend |
| Validador | `MINOR_CTA` debe medirse **por rama**, no por `id === 'menor'`; sin eso el chequeo da 0 por vacuidad | backend |
| Manifiesto | **no** se toca: el manifiesto mide el build V2, no el producto | — |

**Por qué el manifiesto no se toca:** `capabilities.json` responde «¿puede la
superficie V2 hacer esto?». Esta tabla responde «¿qué promete el producto?». Son
dos preguntas distintas y confundirlas produciría un asistente que niega salas de
chat porque el contrato todavía no las certifica —lo que sería tan falso como
inventarlas.

---

## §6 · Verificación

| Comprobación | Resultado |
|---|---|
| Funciones inventadas en esta tabla | **0** — las 24 filas citan KB, contrato o decisión |
| Estados asignados sin evidencia | **0** — las filas sin evidencia están en `NOT_IMPLEMENTED` |
| `HIDDEN` presentado como `ACTIVE` | **0** |
| `NOT_IMPLEMENTED` presentado como `COMING_SOON` | **0** |
| URLs inventadas | **0** — la tabla no contiene ninguna URL |
| Correos o canales de soporte inventados | **0** |
| Decisiones tomadas por el agente | **0** — las tres de §4 las tomó el owner (`C`/`A`/`A`) |
| Filas actualizadas por esas decisiones | **2** (fila 3 `Personas`, fila 9 `OPIN`) + §5 |
| `NEEDS_EDIT_PENDING` | **0** — el copy está finalizado; `KB_PATCH_01` sigue sin aplicar |
| `SQL_EXECUTED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `DEPLOY` | **NO** |

**STOP.**
