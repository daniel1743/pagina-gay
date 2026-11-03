# V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1

**Gate:** `V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1`
**Modo:** `OWNER_DECISION_PREP / READ_ONLY / NO_LEGAL_DRAFTING`
**Fecha:** 2026-10-28
**Fuente:** `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1` (aceptado), verificado contra `src/contracts/`, `src/routes/`, `src/components/v2/` y `capabilities.json`.

No se redactó ningún término, privacidad ni norma. No se tocó código, backend, SQL, Supabase ni producción. Ninguna decisión cerrada del owner se reabre.

---

## §0. Cómo se responde este paquete

Diez decisiones. Cada una se contesta con **`A`**, **`B`**, **`C`**, o con **`REC`** para aceptar la recomendación. Hay una hoja de respuestas al final (§8): no hace falta leer el razonamiento para responder, pero sí para responder con criterio.

**Tres categorías que no se mezclan en ningún punto de este documento:**

| ETIQUETA | SIGNIFICADO | DÓNDE APARECE |
|---|---|---|
| `CURRENT_PRODUCT_FACT` | Lo que el código de hoy demuestra. Verificado, con archivo y línea | Campo de cada decisión |
| `OWNER_POLICY_DECISION` | Lo que sólo el owner puede elegir. No es deducible del código | Campo `QUESTION` / `OPTION_*` |
| `BACKEND_CONFIRMATION_REQUIRED` | Lo que Agent 2 tiene que confirmar antes de que una frase sea escribible | `BC-01..BC-12`, §5 |

Una opción recomendada nunca afirma que algo existe. Cuando la opción depende de un hecho no verificado, la recomendación lleva **condición explícita** (`D-06`, `D-08`).

### §0.1. Dos reglas duras

**No se inventa retención.** No hay ningún plazo propuesto en este documento — ni 30 días, ni 90, ni un año. No existe ninguna razón de producto documentada para ninguno. Donde hace falta un plazo, la respuesta es `OWNER_POLICY_DECISION_REQUIRED`; lo que este paquete fija es **qué categorías entran en el mínimo**, no cuánto duran.

**No se convierte intención en hecho.** Si una opción describe algo que el producto no tiene, va marcado como producto nuevo con su coste (`PRODUCT_IMPACT`), no como decisión sin consecuencias.

---

## §1. Prioridad: por qué sólo hay dos niveles

La regla para diferir una decisión es una sola: **¿se puede escribir el documento sin ella?** Si la frase queda igual con `A`, con `B` o con `C`, la decisión no bloquea la redacción y baja de nivel.

| NIVEL | CRITERIO | CUENTA |
|---|---|---|
| `MUST_DECIDE_BEFORE_LEGAL_DRAFTING` | Sin la respuesta, el redactor escribiría algo falso o tendría que dejarlo en blanco | **8** |
| `MUST_DECIDE_BEFORE_PUBLIC_SWITCH` | El documento se puede escribir genéricamente, pero el mecanismo tiene que estar decidido antes de que alguien vea la página | **2** |
| `CAN_DECIDE_POST_LAUNCH` | No afecta a ninguna frase del lanzamiento | **0** |

**`CAN_DECIDE_POST_LAUNCH = 0` no es un fallo del paquete: es el resultado.** No hay ninguna decisión de esta lista que pueda esperar, porque las diez tocan o una frase de un documento obligatorio o un mecanismo que el documento promete. El objetivo de «minimizar decisiones que bloqueen innecesariamente» se cumple de otra forma: cada decisión tiene tres opciones cerradas y una recomendación, de modo que responder cuesta leer y marcar, no investigar.

**Las dos que bajan de nivel, y por qué:**

- **`D-03` (reaceptación de normas)** → `BEFORE_PUBLIC_SWITCH`. La cláusula de cambios se puede redactar de forma genérica («te pediremos aceptar la versión nueva cuando cambie») sin saber si hay dos o tres claves de versión. Lo que no puede esperar es el mecanismo, porque el producto no debe prometer una reaceptación que no va a ocurrir.
- **`D-09` (reportes)** → `BEFORE_PUBLIC_SWITCH`. El acuse se puede escribir hoy: `ReportReceipt` ya define `received | reviewing | closed`. Lo que queda pendiente es el trato del campo libre `details`, que pertenece a la política de datos más que a la redacción.

---

## §2. Las diez decisiones

---

### `D-01` — Edad: qué puede afirmar el producto

**PRIORITY** · `MUST_DECIDE_BEFORE_LEGAL_DRAFTING`

**QUESTION** · ¿Basta la declaración del usuario («tengo 18 años o más») o se exige alguna verificación antes del lanzamiento?

**WHY_IT_BLOCKS_LAUNCH** · El requisito de edad aparece en los tres documentos obligatorios y en el aviso de `/normas-comunidad`, que hoy afirma «verificar mayoría de edad». Sin esta decisión se firma una afirmación falsa o se redacta a ciegas el párrafo más sensible del producto.

**CURRENT_PRODUCT_FACT**
- No existe fecha de nacimiento en ningún punto del árbol. Verificado: el único dato de edad es `ageAttestation: boolean` en `onboarding.acceptPolicyAge` (`ports.ts:24`).
- El alta tiene una sola casilla: «Tengo 18 años o más y acepto los términos y la privacidad.» (`AuthForms.tsx:162`).
- No existe ninguna operación de verificación de identidad, documento o selfie en `ports.ts`.
- El aviso `LS-09` («Solo la usamos para verificar mayoría de edad») **no describe lo que hace V2**.

**OPTION_A** · `ATTESTATION_ONLY` — la edad se cumple por declaración. Los documentos dicen literalmente que es una declaración del usuario, no una comprobación del servicio.

**OPTION_B** · `ATTESTATION_PLUS_VERIFICATION_P0` — añadir verificación real antes del switch.

**OPTION_C** · `ATTESTATION_NOW_WITH_RESERVED_VERIFICATION` — declaración en el lanzamiento, con mención de que podrá exigirse comprobación adicional más adelante.

**RECOMMENDED_OPTION** · `A`

**WHY_RECOMMENDED** · Es el único hecho verificable hoy y el único que se puede afirmar sin construir nada. `B` es un subsistema completo —proveedor, flujo nuevo, categoría de datos nueva, retención nueva— que bloquearía el switch por algo que nadie ha dimensionado; además desplazaría del frontend al backend el centro de gravedad del lanzamiento. La reserva de `C` no es una decisión de producto sino una fórmula: si el revisor la pide, se añade a `A` sin cambiar nada de lo aquí decidido.

**PRODUCT_IMPACT** · `A` y `C`: ninguno. `B`: flujo nuevo, pantalla nueva y una categoría de datos que hoy no existe.

**BACKEND_IMPACT** · `A` y `C`: ninguno. `B`: operación nueva, entrada en `capabilities.json` y política de retención para los datos de verificación.

**BACKEND_CONFIRMATION_REQUIRED** · Ninguna para `A`.

**LEGAL_DOCS_AFFECTED** · Términos (`LT-02`), privacidad (`DM-06`), normas (`NC-01`, `NC-10`), aviso `LS-09`.

**CAN_CHANGE_POST_LAUNCH** · `YES` — endurecer después es aditivo. `A` no cierra la puerta a `B`; sí sería un retroceso pasar de verificación a declaración, y por eso `A` es la elección prudente y no la definitiva.

---

### `D-02` — Autoridad de las normas: una ruta, una versión

**PRIORITY** · `MUST_DECIDE_BEFORE_LEGAL_DRAFTING`

**QUESTION** · ¿Cuál es el documento de normas canónico: `/legal/normas` (hoy vacía) o `/normas-comunidad` (contenido V1 preservado, versión `2026-04-12`)?

**WHY_IT_BLOCKS_LAUNCH** · Hoy conviven dos y ninguna sirve. No se puede redactar el documento sin saber dónde vive, con qué versión y qué pasará con la otra ruta.

**CURRENT_PRODUCT_FACT**
- `/legal/normas` sirve `StatePanel kind="pending"` — «Texto vigente en preparación».
- `/normas-comunidad` renderiza `PreservedPage` con contenido V1 real de `preserved-content.ts`, `policy.version = '2026-04-12'`, cinco secciones.
- **Enlaces entrantes a `/legal/normas`: 4 familias** — el pie de la portada (`routes/index.tsx:31-34`, lista `legalLinks`), el menú de soporte (`Support.tsx:123`), la familia `/legal/$slug` y la aceptación (`incorporacion/index.tsx:74`).
- **Enlaces entrantes a `/normas-comunidad`: 2**, y ambos dentro del mismo componente (`PreservedPage.tsx:42` y `:165`).

**OPTION_A** · `/legal/normas` canónica. El contenido V1 se reescribe para V2 y se publica ahí. `/normas-comunidad` se retira o redirige. Hay que repuntar 2 enlaces.

**OPTION_B** · `/normas-comunidad` canónica. `/legal/normas` redirige. Se conserva la etiqueta de versión V1. Hay que repuntar 3+ enlaces y una de las cuatro rutas legales deja de existir como familia.

**OPTION_C** · Las dos siguen vivas en el lanzamiento. Consolidación posterior.

**RECOMMENDED_OPTION** · `A`

**WHY_RECOMMENDED** · Es la única familia que ya comparten los otros tres documentos, la que enlazan la portada, el soporte y la aceptación, y la que permite **un solo esquema de versión**. `B` fragmenta el esquema: un documento con versión propia y tres sin ella, y rompe la familia `/legal/$slug` que la aceptación cita. `C` publica dos normas contradictorias el mismo día del lanzamiento y obliga a decidir esto después, con usuarios ya leyendo ambas. El contenido V1 no se pierde con `A`: es la **fuente** del texto nuevo, no su destino.

**PRODUCT_IMPACT** · `A`: repuntar 2 enlaces y mover contenido. `B`: repuntar 3+ y dejar una redirección. `C`: ninguno, pero el conflicto queda visible.

**BACKEND_IMPACT** · Ninguno en las tres.

**BACKEND_CONFIRMATION_REQUIRED** · Ninguna.

**LEGAL_DOCS_AFFECTED** · Normas, y el aviso `privacyNotice` de `LS-09` (que debe corregirse junto con `D-01`).

**CAN_CHANGE_POST_LAUNCH** · `YES` — pero el coste crece con el tiempo: cada usuario que leyó una versión leyó algo distinto de los demás.

---

### `D-03` — Reaceptación de normas: ¿versión propia o dentro de `policy`?

**PRIORITY** · `MUST_DECIDE_BEFORE_PUBLIC_SWITCH`

**QUESTION** · ¿Las normas tienen su propia versión registrada que pueda exigir reaceptación, o se agrupan con términos y privacidad bajo una sola versión `policy`?

**WHY_IT_BLOCKS_LAUNCH** · No impide redactar, pero sí impide que el producto sea coherente: el rótulo del paso dice «edad y **normas** vigentes» y el payload sólo envía `policyVersion` y `ageRuleVersion`. Sin decidir, el producto promete una reaceptación de normas que nunca va a ocurrir.

**CURRENT_PRODUCT_FACT**
- `OnboardingState.requirements` es un array genérico de `{ key, satisfied, requiredVersion }` (`models.ts`).
- Sólo se leen dos claves: `age` y `policy` (`presentation-rules.ts`).
- **No existe clave `norms`.** El propio código lo deja escrito: *«Missing keys or versions mean pending; no invented combined key.»*
- Consecuencia medida: un cambio de versión de las normas **no puede** disparar reaceptación, porque no hay dónde registrar que el usuario aceptó esa versión.

**OPTION_A** · `NORMS_OWN_VERSION_AND_REQUIREMENT` — clave `norms` propia, con su `requiredVersion`.

**OPTION_B** · `NORMS_FOLDED_INTO_POLICY` — `policy` cubre términos + privacidad + normas con una sola versión. Un cambio en cualquiera de los tres sube `policyVersion` y exige reaceptar el conjunto.

**OPTION_C** · `NO_REACCEPTANCE_FOR_NORMS` — las normas se publican y aplican sin recibo de aceptación.

**RECOMMENDED_OPTION** · `B`

**WHY_RECOMMENDED** · Usa el mecanismo que ya existe y no toca la semántica del contrato, que es de ingeniería. Convierte en verdadero el rótulo actual sin renombrar nada y hace que `AR-05` se cumpla para las normas de inmediato. `A` es más fino pero cuesta una clave y una versión nuevas en el contrato; `C` deja las normas como el único documento que nunca caduca, justo el que más cambia tras un incidente.

**PRODUCT_IMPACT** · `B`: ninguno si `policyVersion` representa el conjunto; el rótulo del paso debe dejar de prometer normas por separado o el recibo debe decir que cubre los tres. `A`: una fila más en el paso. `C`: ninguna.

**BACKEND_IMPACT** · `A`: clave y versión nuevas. `B`: ninguna, siempre que `policyVersion` pueda representar el conjunto.

**BACKEND_CONFIRMATION_REQUIRED** · `BC-11` (¿se registra el instante de la aceptación?) y `BC-12` (¿se rechaza una versión que no es la vigente?).

**LEGAL_DOCS_AFFECTED** · Términos (cláusula de cambios), normas (cabecera de versión), privacidad (fecha de versión).

**CAN_CHANGE_POST_LAUNCH** · `YES` — separar `norms` más adelante es aditivo: quien aceptó el conjunto aceptó las normas dentro de él.

---

### `D-04` — Sanciones: qué se puede afirmar que el producto hace

**PRIORITY** · `MUST_DECIDE_BEFORE_LEGAL_DRAFTING`

**QUESTION** · ¿Qué medidas puede afirmar el documento que se aplican, y qué hay que dejar de prometer?

**WHY_IT_BLOCKS_LAUNCH** · Las normas V1 hablan de «Moderación y medidas» sin decir cuáles. Publicar «aplicamos medidas» sin definirlas es decorativo: no sostiene ninguna decisión frente a un usuario sancionado y no informa a nadie de las consecuencias.

**CURRENT_PRODUCT_FACT**
- `OnboardingState.stage` incluye `'blocked'` → la **suspensión de cuenta existe como estado real** y la UI la muestra: `<FormAlert tone="error" title="Incorporación bloqueada" />`.
- **No existe** operación de retirada de contenido ajeno en el contrato del cliente, ni notificación de sanción, ni historial, ni apelación, ni escalera definida (`DG-06`).

**OPTION_A** · `DESCRIBE_ONLY_WHAT_EXISTS` — retirada de contenido, suspensión y cierre de cuenta. Sin escalera, sin apelación, sin promesa de aviso previo.

**OPTION_B** · `DEFINE_LADDER_AND_NOTIFY` — definir una escalera de sanciones y avisar al usuario de cada una.

**OPTION_C** · `NORMS_WITHOUT_CONSEQUENCES` — las normas enumeran conductas prohibidas sin declarar consecuencias.

**RECOMMENDED_OPTION** · `A`

**WHY_RECOMMENDED** · `blocked` es un estado verificable, así que suspensión y cierre se pueden afirmar sin construir nada. `B` exige dos superficies que no existen (aviso e historial, `DG-06`) y por tanto inventaría producto en el documento. `C` deja las normas sin efecto declarado, lo que es peor que decir poco: una norma sin consecuencia se lee como una sugerencia.

**PRODUCT_IMPACT** · `A` y `C`: ninguno. `B`: dos superficies nuevas y estado nuevo.

**BACKEND_IMPACT** · `A`: ninguna operación nueva, pero sí confirmar que el equipo **puede** retirar contenido ajeno (`BC-10`). Si no puede, la frase «retiramos contenido» también es falsa y `A` queda reducido a suspensión y cierre.

**BACKEND_CONFIRMATION_REQUIRED** · `BC-10`.

**LEGAL_DOCS_AFFECTED** · Normas (`NC-12`, `NC-13`), términos (`LT-11`).

**CAN_CHANGE_POST_LAUNCH** · `YES` — añadir escalera y aviso después es un endurecimiento del régimen, no un retroceso.

---

### `D-05` — Moderación: quién actúa y cómo se describe

**PRIORITY** · `MUST_DECIDE_BEFORE_LEGAL_DRAFTING`

**QUESTION** · ¿Quién revisa y decide, y cómo se describe sin afirmar un panel o un rol que no existe en el producto?

**WHY_IT_BLOCKS_LAUNCH** · La privacidad tiene que decir quién accede a las denuncias y las normas quién decide. Es la frase que más fácilmente inventa producto: «desde tu panel de moderación».

**CURRENT_PRODUCT_FACT**
- Ninguna operación del contrato expone moderación. `safety.*` sólo permite al usuario bloquear, desbloquear, denunciar, ver bloqueados y ver sus propias denuncias.
- **No hay panel, ni rol, ni operación de moderación en V2.**
- Al mismo tiempo, `ReportReceipt.status` incluye `'reviewing'`: alguien tiene que estar revisando por definición del contrato.

**OPTION_A** · `NAME_A_MODERATION_FUNCTION` — el owner nombra quién revisa (aunque sea él mismo). Los documentos describen una **función interna**, nunca un rol o panel dentro de la app.

**OPTION_B** · `DESCRIBE_ONLY_USER_TOOLS` — los documentos sólo describen bloqueo y denuncia y dicen que las denuncias se revisan, sin nombrar a nadie.

**OPTION_C** · `NO_MODERATION_CLAIM` — no se menciona moderación en ningún documento.

**RECOMMENDED_OPTION** · `A`

**WHY_RECOMMENDED** · Es verdadero sin construir nada — alguien revisa, porque `reviewing` existe como estado — y es el único que habilita `D-04` y `D-09`: sin saber quién revisa, no se puede decir quién ve el detalle libre ni cuánto se conserva. `B` es casi lo mismo pero deja la privacidad sin poder responder la pregunta que un usuario haría. `C` hace imposible explicar qué ocurre tras denunciar, que es justo lo que el recibo promete.

**PRODUCT_IMPACT** · Ninguno en las tres. La clave es de redacción: **nunca** describir un panel, un rol visible o un acceso que el producto no tiene.

**BACKEND_IMPACT** · Ninguna operación nueva. Sí confirmar quién tiene acceso operativo al detalle (`BC-10`).

**BACKEND_CONFIRMATION_REQUIRED** · `BC-10`.

**LEGAL_DOCS_AFFECTED** · Normas (`NC-13`), privacidad (`DM-16`).

**CAN_CHANGE_POST_LAUNCH** · `YES`.

---

### `D-06` — Cuenta: qué se dice a quien quiere eliminarla

**PRIORITY** · `MUST_DECIDE_BEFORE_LEGAL_DRAFTING`

**QUESTION** · ¿Qué se le dice a alguien que quiere eliminar su cuenta, sabiendo que no existe ninguna operación de borrado?

**WHY_IT_BLOCKS_LAUNCH** · La privacidad tiene una sección sobre qué puede hacer el usuario con sus datos y hoy no hay camino. Escribir «puedes eliminar tu cuenta» sería falso; omitirlo deja al usuario sin saber qué hacer y es una de las preguntas más frecuentes de cualquier servicio con cuenta.

**CURRENT_PRODUCT_FACT**
- **No existe operación de eliminación en ningún punto del árbol.** Ni `account.delete`, ni borrado de perfil, ni exportación (`DG-01`, `DG-02`).
- `stage: 'blocked'` es el cierre **por parte del servicio**, no por parte del usuario. Son cosas distintas y el documento no las puede confundir.
- No hay vía de contacto publicada en el contrato (`DG-05`), así que hoy no hay ni siquiera un buzón al que remitir.

**OPTION_A** · `SHIP_SELF_SERVICE_DELETION_BEFORE_SWITCH` — operación nueva en el contrato, pantalla y confirmación.

**OPTION_B** · `LAUNCH_WITHOUT_DELETION_AND_STATE_IT` — los documentos dicen que no hay eliminación desde la app.

**OPTION_C** · `MANUAL_DELETION_BEHIND_THE_CONTACT_CHANNEL` — no hay botón; el owner atiende la petición y borra por procedimiento interno. Los documentos describen **una petición**, no una función.

**RECOMMENDED_OPTION** · `C`

**WHY_RECOMMENDED** · Es verdadero sin producto nuevo y no deja al usuario sin salida. `A` añade una operación, un flujo de confirmación y una cascada de borrado que nadie ha dimensionado, y no es imprescindible para el switch. `B` y `C` se parecen, pero `B` deja escrito en el documento que el producto **no permite** eliminar, lo que envejece mal y desalienta al usuario antes de preguntar.

**CONDICIÓN** · `C` sólo es recomendable **si el backend confirma que existe una vía real de borrado** de datos (`BC-09`). Si no existe, la recomendación válida es `B`: decir la verdad es preferible a describir un proceso que nadie puede ejecutar. Y con cualquiera de las dos, hace falta `OI-03`: sin una vía de contacto publicable, `C` no tiene destinatario y `B` no tiene alternativa.

**PRODUCT_IMPACT** · `A`: pantalla nueva y contrato nuevo. `B` y `C`: ninguno.

**BACKEND_IMPACT** · `A`: operación nueva y entrada en `capabilities.json`. `C`: procedimiento operativo, no código.

**BACKEND_CONFIRMATION_REQUIRED** · `BC-09`, más `OI-03`.

**LEGAL_DOCS_AFFECTED** · Privacidad (`DG-01`, `DG-05`), términos (`LT-13`).

**CAN_CHANGE_POST_LAUNCH** · `YES` — añadir borrado después es una mejora. Lo que no se puede hacer es prometerlo antes de tenerlo, y ninguna de las tres opciones lo hace.

---

### `D-07` — Retención: cómo se cierra sin inventar plazos

**PRIORITY** · `MUST_DECIDE_BEFORE_LEGAL_DRAFTING`

**QUESTION** · ¿Cómo se cierra la retención de las 23 categorías de datos, sabiendo que no hay ninguna política implementada y que no se pueden inventar plazos?

**WHY_IT_BLOCKS_LAUNCH** · Es el bloqueo más grande del paquete. Una política de privacidad sin plazos está incompleta, y **`UNKNOWN_RETENTION_ITEMS = 23 de 23`**: no hay ningún plazo conocido en el código ni en un documento.

**CURRENT_PRODUCT_FACT**
- 0 de 23 categorías tienen plazo de conservación conocido. No existe política de retención implementada.
- Cuatro categorías pertenecen a funciones que el owner **ya decidió no mostrar**: presencia (`PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED`), asistente (apagado, `fail-closed`), OPIN y Esencias (`HIDE_UNTIL_READY`).

**OPTION_A** · `DEFINE_MINIMAL_RETENTION_POLICY_FOR_ALL_CATEGORIES` — el owner define una política para las 23 antes de redactar.

**OPTION_B** · `REDUCE_SCOPE_FIRST_THEN_DEFINE_POLICY` — no se recoge lo que no se muestra. Presencia, asistente, OPIN y Esencias quedan fuera del lanzamiento y de la política. Se decide sólo sobre lo que de verdad se recoge.

**OPTION_C** · `LAUNCH_STATING_OPEN_ENDED_RETENTION` — los documentos dicen «mientras exista tu cuenta» y la política se define después.

**RECOMMENDED_OPTION** · `B`

**WHY_RECOMMENDED** · Aplica al dato el mismo principio que el owner ya cerró para `/ahora` —una sección no aparece si su dependencia no está certificada—: **no se recoge lo que no se muestra**. Reduce el número de categorías sobre las que hay que decidir sin inventar un solo plazo, y evita la contradicción absurda de almacenar presencia mientras se oculta el panel de presencia. `A` deja 23 decisiones de plazo sobre la mesa, cuatro de ellas sobre funciones que no se van a ver. `C` crea el pasivo que ninguna política posterior puede deshacer.

**AQUÍ NO HAY NÚMEROS, Y NO ES UN OLVIDO** · Este paquete no propone 30 días, ni 90, ni un año. No hay ninguna razón de producto documentada para ninguno y proponer uno sería exactamente el error que el brief prohíbe. Con `A` o con `B`, **cada plazo sigue siendo `OWNER_POLICY_DECISION_REQUIRED`**; lo que cambia es sólo el conjunto de categorías que hay que decidir.

**CATEGORÍAS QUE EXIGEN DECISIÓN INMEDIATA** · Sólo las que se crean en el registro, sin el cual no hay lanzamiento: `DM-01` correo · `DM-02` contraseña · `DM-06` atestación de edad · `DM-07` aceptación de términos y privacidad · `DM-09` foto original · `DM-12` mensajes de chat privado.

**CATEGORÍAS QUE PUEDEN QUEDAR COMO POLÍTICA OPERATIVA POSTERIOR** · Las que dependen de funciones no certificadas o de procesos que aún no existen: `DM-17` presencia · `DM-23` asistente · `DM-11` estado de revelación · `DM-16` detalle libre de denuncias. No porque importen menos, sino porque no existirán datos que conservar.

**PRODUCT_IMPACT** · `B`: mientras el panel esté oculto, no deben llamarse `presence.heartbeat` / `join` / `leave` (tarea de Agent 1, no de este gate). `A` y `C`: ninguno.

**BACKEND_IMPACT** · `A`: implementar purga por categoría. `B`: ninguna operación nueva, sí un cambio de comportamiento. `C`: ninguna.

**BACKEND_CONFIRMATION_REQUIRED** · `BC-09` (¿existe borrado real?) es condición para que cualquier plazo sea ejecutable. Sin poder borrar, un plazo en un documento es una intención.

**LEGAL_DOCS_AFFECTED** · Privacidad (todas las filas), términos (`LT-13`). Normas: ninguna.

**CAN_CHANGE_POST_LAUNCH** · `NO` — los datos recogidos bajo una política laxa no se pueden «des-recoger», y no se puede mover a los usuarios existentes a un plazo más corto sin reaceptación. **Es una puerta de un solo sentido**, y la única forma de no atravesarla mal es reducir el alcance antes (`B`) o definir la política antes (`A`).

---

### `D-08` — Foto: qué formas existen y quién ve cada una

**PRIORITY** · `MUST_DECIDE_BEFORE_LEGAL_DRAFTING`

**QUESTION** · ¿Qué formas de la foto existen en el lanzamiento (original, derivados, revelación) y qué puede afirmar el documento sobre cada una?

**WHY_IT_BLOCKS_LAUNCH** · Es la sección más delicada de la privacidad y la que más depende de hechos que aún no existen. Además, sin foto no hay incorporación completa: el botón «Completar incorporación» **no se renderiza** sin versión de foto.

**CURRENT_PRODUCT_FACT**
- La foto es obligatoria: `{state.canComplete && state.photoVersion && <OperationalButton … expectedPhotoVersion={state.photoVersion}>Completar incorporación</…>}` (`incorporacion/index.tsx:80`). Sin `photoVersion` no hay botón.
- El original no se muestra por defecto: `photo.readBlurred` y `photo.readOriginal` son operaciones distintas, y `PhotoPresentation.canOpenOriginal` gobierna la segunda.
- La revelación es por espectador y revocable: `revealState: none | pending | granted | rejected`, con `requestReveal` / `respondReveal` / `cancelReveal` / `revokeReveal`.
- Los límites los publica el backend (`photo.getRules`: tipos MIME, bytes, dimensiones), no están escritos en el cliente.
- **Las 12 operaciones `photo.*` y las 3 `onboarding.*` están `NOT_IMPLEMENTED_YET`.** El mecanismo está diseñado, no construido.

**OPTION_A** · `SERVER_ENFORCED_REVEAL_P0` — exigir que la entrega del original esté guardada **en servidor** por la concesión antes del switch. Los documentos pueden decir «no se entrega sin tu permiso».

**OPTION_B** · `DERIVED_ONLY_AT_LAUNCH` — la foto se publica derivada y la revelación no aparece en el lanzamiento. Los documentos describen una sola forma.

**OPTION_C** · `REVEAL_WITH_CLIENT_SIDE_GUARD` — lanzar la revelación con la guarda en el cliente y redactar una afirmación más débil.

**RECOMMENDED_OPTION** · `A`

**WHY_RECOMMENDED** · La foto hay que implementarla de todas formas —es obligatoria para que exista incorporación— y hacerlo con la guarda en servidor no añade una función: añade la condición para poder escribir una frase verdadera y fuerte sobre el original. `C` es la peor de las tres: obliga a redactar la privacidad a la defensiva sobre un mecanismo que se puede reforzar, y deja al producto afirmando menos de lo que podría. `B` es el repliegue honesto si `photo.*` no llega certificado, y es coherente con el principio ya cerrado de no mostrar secciones sin dependencia certificada.

**CONDICIÓN** · `A` sólo se puede sostener una vez confirmados `BC-01..BC-08`. Hasta entonces, **el documento no puede afirmar nada sobre el original**: ni que no se entrega, ni que se guarda, ni que se borra.

**PRODUCT_IMPACT** · `A`: ninguna función nueva, un requisito de implementación. `B`: retira la revelación de la superficie de lanzamiento. `C`: ninguna.

**BACKEND_IMPACT** · `A` y `C` recaen enteros en Agent 2 (12 operaciones). `B` permite lanzar con mucha menos superficie.

**BACKEND_CONFIRMATION_REQUIRED** · `BC-01..BC-08`.

**LEGAL_DOCS_AFFECTED** · Privacidad (foto, original, derivados, revelación), términos (`LT-05`, `LT-06`), normas (`NC-05`, coacción para revelar).

**CAN_CHANGE_POST_LAUNCH** · `YES` — pasar de derivado a revelación es aditivo. Pasar de guarda en servidor a guarda en cliente sería un retroceso y no está contemplado en ninguna opción.

---

### `D-09` — Reportes: quién ve el detalle, cuánto, y qué recibe el usuario

**PRIORITY** · `MUST_DECIDE_BEFORE_PUBLIC_SWITCH`

**QUESTION** · ¿Quién puede acceder al campo libre `details` de una denuncia, durante cuánto tiempo, y qué respuesta recibe quien denuncia?

**WHY_IT_BLOCKS_LAUNCH** · No impide redactar el acuse —`ReportReceipt` ya lo define— pero sí impide publicar una frase completa sobre el texto libre, que es el dato más sensible que el usuario escribe. Baja de nivel porque el documento se puede escribir genéricamente sin ella.

**CURRENT_PRODUCT_FACT**
- `safety.report` recibe `{ targetType, targetId, category, details }`; el recibo expone sólo `{ id, createdAt, status: received | reviewing | closed }`.
- Existe `safety.listOwnReports`: el usuario puede ver sus propias denuncias.
- La UI de denuncia está implementada (`SafetyActions.tsx`): desplegable de motivo con «Selecciona un motivo», botón «Enviar denuncia».
- **`reportCategories` lo publica el backend** (`ProductRules.reportCategories: string[]`). La lista de motivos es configuración, no una decisión de este paquete.

**OPTION_A** · `MINIMAL_REPORT_PROCESS` — acceso limitado a la función de moderación, conservación según `D-07`, y respuesta al usuario = acuse + estado, sin plazos prometidos.

**OPTION_B** · `PROMISE_RESPONSE_TIMES` — comprometer plazos de respuesta al usuario.

**OPTION_C** · `REPORTS_DEFERRED` — no mostrar la denuncia hasta que exista un proceso; sólo bloqueo.

**RECOMMENDED_OPTION** · `A`

**WHY_RECOMMENDED** · Es exactamente lo que el recibo ya soporta y no requiere nada nuevo. `B` promete algo que nadie puede medir ni cumplir sin un proceso con métricas, y una promesa incumplida es peor que la ausencia de promesa. `C` deja al usuario sólo con el bloqueo, que no avisa a nadie de una conducta grave; y `safety.*` está `AVAILABLE_AFTER_BOUNDED_FIX`, es decir, cerca de estar disponible.

**PRODUCT_IMPACT** · `A`: ninguno, la UI existe. `B`: panel de métricas y proceso. `C`: retirar la UI de denuncia.

**BACKEND_IMPACT** · `A`: confirmar acceso al detalle y su purga (`BC-10` + política de `D-07`).

**BACKEND_CONFIRMATION_REQUIRED** · `BC-10`.

**LEGAL_DOCS_AFFECTED** · Normas (`NC-02`), privacidad (`DM-16`), centro de seguridad (recomendado).

**CAN_CHANGE_POST_LAUNCH** · `YES` — comprometer plazos más adelante es una mejora; retirarlos no lo sería.

---

### `D-10` — Aceptaciones: qué recibo se guarda y si el usuario puede verlo

**PRIORITY** · `MUST_DECIDE_BEFORE_LEGAL_DRAFTING`

**QUESTION** · ¿Qué se conserva de cada aceptación (versión, instante, qué se mostró) y puede el usuario consultarlo después?

**WHY_IT_BLOCKS_LAUNCH** · La privacidad describe qué se conserva de una aceptación. Y es **la segunda puerta de un solo sentido** del paquete: lo que no se registre en el momento no se puede reconstruir para quienes aceptaron antes.

**CURRENT_PRODUCT_FACT**
- La aceptación viaja con `policyVersion`, `ageRuleVersion` y `ageAttestation` (`onboarding.acceptPolicyAge`).
- El estado devuelve `satisfied` + `requiredVersion` por clave.
- **No se sabe si se registra el instante** (`BC-11`) y **no existe ninguna pantalla donde el usuario vea qué aceptó** (`DG-03`).
- El alta (`AuthForms.tsx:162`) acepta términos y privacidad **sin versión**: un recibo emitido desde ahí no dice qué versión se aceptó.

**OPTION_A** · `FULL_RECEIPT_P0` — por documento: versión, instante y qué se mostró, más una pantalla donde el usuario lo consulta.

**OPTION_B** · `VERSION_AND_TIMESTAMP_ONLY` — versión e instante, sin consulta por parte del usuario.

**OPTION_C** · `ONBOARDING_STATE_ONLY` — sólo el flag satisfecho, como hoy.

**RECOMMENDED_OPTION** · `A`

**WHY_RECOMMENDED** · Es la única opción que no crea un pasivo irrecuperable. Con `B` y `C`, la primera cohorte no puede verificar nunca qué aceptó y cualquier reclamación posterior carece de prueba. El coste de `A` es pequeño y conocido: una pantalla de consulta que reutiliza el mismo patrón de lista que `/legal` y `safety.listOwnReports`, y persistir tres campos en lugar de uno.

**PRODUCT_IMPACT** · `A`: una pantalla de consulta. `B` y `C`: ninguna.

**BACKEND_IMPACT** · `A` y `B`: persistir instante y versión por documento (`BC-11`). `A` además expone la lectura al usuario.

**BACKEND_CONFIRMATION_REQUIRED** · `BC-11`, `BC-12`.

**LEGAL_DOCS_AFFECTED** · Privacidad (`DM-06`, `DM-07`, `DM-08`), términos (cláusula de aceptación), normas (cabecera de versión).

**CAN_CHANGE_POST_LAUNCH** · **`NO`** — lo no registrado en el momento no se puede reconstruir. Se puede empezar a registrar después, pero la cohorte anterior queda sin recibo para siempre.

---

## §3. Entradas del owner que no son decisiones

Tres cosas que el owner **aporta** en lugar de elegir. No tienen `A/B/C` porque inventar opciones sería inventar el dato.

| INPUT_ID | QUÉ HACE FALTA | POR QUÉ BLOQUEA | DONE_WHEN |
|---|---|---|---|
| `OI-01` | Responsable legal: nombre, forma jurídica, domicilio y contacto | Los tres documentos son nulos sin sujeto. Es `LI-02` | Está escrito y el producto lo puede publicar |
| `OI-02` | Proveedores que tratan datos y su región: hosting, base de datos, correo transaccional y, si procede, procesado de imagen | La privacidad tiene una sección de encargados y transferencias; hoy no hay lista | La lista es real y verificada, no supuesta |
| `OI-03` | Vía de contacto publicable: buzón o formulario | La referencian `D-06` (peticiones de borrado) y `D-09` (dudas sobre denuncias), y hoy no hay ninguna en el contrato (`DG-05`) | Existe una dirección que el producto puede mostrar |

`OI-01` y `OI-02` no son deducibles de nada del repositorio: por eso una parte de la privacidad no se puede redactar aunque las diez decisiones estén tomadas.

---

## §4. Confirmaciones de backend

Lo que Agent 2 tiene que confirmar antes de que una frase sea escribible. Se distingue de una decisión del owner: aquí no se elige, se comprueba.

| BC_ID | CONFIRMACIÓN | DESBLOQUEA |
|---|---|---|
| `BC-01` | ¿Se almacena el original de la foto, o sólo derivados? | `D-08` |
| `BC-02` | ¿Se eliminan los metadatos (EXIF, GPS) de la imagen? | `D-08` — si no, hay una categoría de datos oculta (ubicación en la foto) que nadie ha mapeado |
| `BC-03` | ¿La entrega del original está guardada **en servidor** por la concesión, o sólo el cliente respeta `canOpenOriginal`? | `D-08` — determina la fuerza de la frase |
| `BC-04` | ¿Qué alcance tiene la revocación sobre una copia ya descargada? | `D-08` — el documento tiene que decir que impide el acceso futuro, no lo ya descargado |
| `BC-05` | ¿Qué ocurre con la foto al cambiarla o al cerrar la cuenta? | `D-08`, `D-06` |
| `BC-06` | ¿La foto es visible antes de completar la incorporación? | `D-08` |
| `BC-07` | ¿Se registra quién pidió, quién concedió y cuándo? | `D-08` — sin registro no se puede afirmar trazabilidad |
| `BC-08` | ¿Existe límite de solicitudes de revelación por persona y tiempo? | `D-08`, y `NC-06` |
| `BC-09` | ¿Existe una vía real de borrado de datos de cuenta, aunque sea manual? | `D-06`, `D-07` — sin esto, un plazo es una intención |
| `BC-10` | ¿El equipo puede retirar contenido ajeno, y quién tiene acceso a las denuncias? | `D-04`, `D-05`, `D-09` |
| `BC-11` | ¿Se registra el instante de la aceptación, o sólo el flag `satisfied`? | `D-03`, `D-10` |
| `BC-12` | ¿`onboarding.acceptPolicyAge` rechaza una versión que no es la vigente? | `D-03`, `D-10` |

`BC-01..BC-08` son las ocho preguntas `QF-01..QF-08` del brief legal. **`BC-09..BC-12` son nuevas**: la primera auditoría del brief no las había separado porque todavía no estaba claro qué decisión dependía de ellas.

---

## §5. Trazabilidad con el brief legal

Ninguna de las diez preguntas `LI-01..LI-10` del brief se pierde.

| LI | PREGUNTA DEL BRIEF | DESTINO |
|---|---|---|
| `LI-01` | ¿Atestación o verificación de edad? | `D-01` |
| `LI-02` | ¿Responsable legal y contacto? | `OI-01` |
| `LI-03` | ¿Proveedores y región? | `OI-02` |
| `LI-04` | ¿Normas como documento propio? | `D-02` (autoridad) + `D-03` (versión) |
| `LI-05` | ¿Baja de cuenta antes del lanzamiento? | `D-06` |
| `LI-06` | ¿Existe proceso de sanción? | `D-04` (medidas) + `D-05` (quién actúa) |
| `LI-07` | ¿Normas como tercera versión registrada? | `D-03` |
| `LI-08` | ¿Se recoge presencia aunque esté oculta? | `D-07` (recomendación: no recoger) |
| `LI-09` | ¿Se enciende el asistente después del lanzamiento? | `D-07` (categoría `DM-23`) |
| `LI-10` | ¿Vía de contacto de soporte? | `OI-03` + `D-06` + `D-09` |

`LI-06` se convirtió en dos decisiones porque el brief mezclaba dos cosas distintas: **qué medidas existen** (`D-04`) y **quién puede actuar** (`D-05`). Sin separarlas, «hay un proceso de sanción» podía responderse que sí cuando sólo existía una de las dos mitades.

---

## §6. Lo que no se vuelve a preguntar

| YA CERRADO | CONSECUENCIA EN ESTE PAQUETE |
|---|---|
| `SPANISH_GENERAL_FIRST` | Los documentos se redactan en español. No hay decisión de idioma ni versión paralela |
| `NO_GUEST_PARTICIPATION_IN_V2` | No hay régimen legal para usuarios no registrados |
| `RE_REGISTER_IN_V2` | Los documentos rigen para las cuentas nuevas de V2 |
| `PUBLIC_SWITCH_LAST_STEP` | Nada de este paquete se puede dar por cerrado antes que el resto del switch |
| `OPIN` / `ESENCIAS` `HIDE_UNTIL_READY` | No se regulan: son `LX-02` y `LX-03` del brief |
| `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED` | Se convierte en argumento de `D-07`: no recoger lo que no se muestra |
| `POST_LOGIN_DESTINATION = /ahora` | Sin efecto legal en este paquete |

---

## §7. Hoja de respuestas

Marcar una por fila. `REC` = aceptar la recomendación.

| DECISION_ID | TEMA | A / B / C / REC | NOTA DEL OWNER |
|---|---|---|---|
| `D-01` | Edad: atestación o verificación | `REC → A` | |
| `D-02` | Autoridad de normas | `REC → A` | |
| `D-03` | Reaceptación de normas | `REC → B` | |
| `D-04` | Sanciones: qué se afirma | `REC → A` | |
| `D-05` | Moderación: quién actúa | `REC → A` | |
| `D-06` | Cuenta: eliminación | `REC → C` *(condicionada a `BC-09`)* | |
| `D-07` | Retención: enfoque | `REC → B` | |
| `D-08` | Foto: formas y quién las ve | `REC → A` *(condicionada a `BC-01..08`)* | |
| `D-09` | Reportes: detalle y respuesta | `REC → A` | |
| `D-10` | Aceptaciones: recibos | `REC → A` | |

**Y las tres entradas:**

| INPUT_ID | ESTADO |
|---|---|
| `OI-01` Responsable legal | `PENDIENTE` |
| `OI-02` Proveedores y región | `PENDIENTE` |
| `OI-03` Vía de contacto | `PENDIENTE` |

---

## §8. Recuento

```
TOTAL_OWNER_DECISIONS              = 10   (D-01..D-10)
OPTIONS_PRESENTED                  = 30   (3 por decisión)
DECISIONS_WITH_RECOMMENDATION      = 10
RECOMMENDED_OPTIONS_CONDITIONAL    = 2    (D-06 y D-08, atadas a BC-09 y BC-01..08)

MUST_DECIDE_BEFORE_LEGAL_DRAFTING  = 8    (D-01, D-02, D-04, D-05, D-06, D-07, D-08, D-10)
MUST_DECIDE_BEFORE_PUBLIC_SWITCH   = 2    (D-03, D-09)
CAN_DECIDE_POST_LAUNCH             = 0

BACKEND_CONFIRMATIONS_REQUIRED     = 12   (BC-01..BC-12)
  · BC-01..BC-08 heredadas del brief (QF-01..QF-08)
  · BC-09..BC-12 nuevas en este paquete

OWNER_INPUTS_REQUIRED              = 3    (OI-01..OI-03)
UNRESOLVED_WITHOUT_OWNER           = 13   (10 decisiones + 3 entradas)

DECISIONS_WITH_INVENTED_NUMBERS    = 0
RETENTION_TERMS_PROPOSED           = 0    (ningún plazo; OWNER_POLICY_DECISION_REQUIRED)

ONE_WAY_DOORS_IDENTIFIED           = 2    (D-07 retención · D-10 recibos)
  · son las dos únicas decisiones que no se pueden corregir después
    sin dejar a la primera cohorte de usuarios en una situación distinta

CODE_CHANGED        = NO
BACKEND_CHANGED     = NO
SQL_CHANGED         = NO
PRODUCTION_CHANGED  = NO
LEGAL_TEXT_DRAFTED  = NO
```

---

## Veredicto

`V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_READY`

Diez decisiones con tres opciones cerradas y una recomendación cada una; tres entradas que el owner aporta en lugar de elegir; doce confirmaciones de backend, cuatro de ellas no identificadas en el brief. Ocho decisiones bloquean la redacción y dos el switch; **ninguna puede esperar al post-lanzamiento**, porque todas tocan una frase de un documento obligatorio o un mecanismo que ese documento promete.

Dos puertas de un solo sentido, señaladas para que se decidan con cuidado y no por defecto: la política de retención (`D-07`) y el recibo de aceptación (`D-10`). En ambas, lo que no se decida o no se registre antes del lanzamiento no se puede recuperar después.

No se redactó ningún documento legal, no se dio asesoría jurídica, no se inventó ningún plazo, no se tocó código, backend, SQL ni producción.

**Después: detenerse.**
