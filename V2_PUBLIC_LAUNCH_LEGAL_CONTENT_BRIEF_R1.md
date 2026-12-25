# V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1

**Gate:** `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1`
**Modo:** `PRODUCT_LEGAL_CONTENT_REQUIREMENTS / READ_ONLY / NO_LEGAL_DRAFTING`
**Fecha:** 2026-10-28
**Fuentes:** `V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_V2`, `V2_PUBLIC_LAUNCH_P0_COPY_PACK_R1`, `V2_PUBLIC_LAUNCH_AGENT1_IMPLEMENTATION_HANDOFF_R1`, `V2_PUBLIC_LAUNCH_B5_AHORA_ACCEPTANCE_CONTRACT_R1`, `src/contracts/` (`2.0.0-design.2`), `capabilities.json`.

**Decisiones del owner ya cerradas y no reabiertas en este documento:** `RE_REGISTER_IN_V2` · `NO_GUEST_PARTICIPATION_IN_V2` · `SPANISH_GENERAL_FIRST` · `PUBLIC_SWITCH_LAST_STEP` · `POST_LOGIN_DESTINATION = /ahora` · `B5_AHORA_CERTIFICATION = REQUIRED_BEFORE_PUBLIC_SWITCH` · `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED` · `ESENCIAS_IN_AHORA = HIDE_UNTIL_READY` · `OPIN_IN_AHORA = HIDE_UNTIL_READY`.

---

## §0. Qué es y qué no es este documento

**Es:** el brief de **contenido**. Dice qué superficie legal existe hoy, qué ve el usuario, qué documento la respalda, qué hechos del producto tiene que explicar cada documento, qué datos se recogen de verdad y qué preguntas sólo puede contestar el owner antes de que alguien redacte.

**No es:** términos legales, asesoría jurídica, cláusulas, ni una declaración de cumplimiento. No afirma que nada de lo aquí escrito satisfaga ninguna norma. La redacción y la revisión son de quien tenga la responsabilidad legal; este documento sólo le entrega el material del producto y le impide inventar.

**Por qué existe:** hoy la incorporación pide aceptar «edad y normas vigentes» interpolando números de versión **sobre documentos vacíos**. Eso no es un problema de copy: es una aceptación que no se puede dar. El brief sirve para que el owner sepa exactamente qué tiene que entregar y qué decisiones de producto faltan antes de entregarlo.

**Restricciones aplicadas:** no se escribió código, backend, SQL ni deploy. No se modificó ningún documento anterior. Ninguna de las decisiones cerradas del owner se cuestiona.

---

## §1. Inventario de superficies legales

Las nueve superficies donde el usuario se encuentra con un documento, una aceptación o un aviso legal.

| SURFACE_ID | ROUTE | CURRENT_TEXT | ACTION_USER_TAKES | LEGAL_DOCUMENT_DEPENDENCY | VERSION_OR_RECEIPT_DEPENDENCY | LAUNCH_IMPACT |
|---|---|---|---|---|---|---|
| `LS-01` | `/legal/terminos` | `StatePanel kind="pending"` — «Texto vigente en preparación» · «Publicaremos aquí la versión aprobada de este documento. No mostramos textos provisionales.» | Lee (no hay nada que leer) | Términos de uso | Ninguna: la página no muestra versión | `BLOCKER` |
| `LS-02` | `/legal/privacidad` | Idéntico al anterior | Lee (no hay nada que leer) | Política de privacidad | Ninguna | `BLOCKER` |
| `LS-03` | `/legal/normas` | Idéntico al anterior | Lee (no hay nada que leer) | Normas de la comunidad | Ninguna | `BLOCKER` |
| `LS-04` | `/legal/seguridad` | Idéntico al anterior | Lee (no hay nada que leer) | Centro de seguridad | Ninguna | `RECOMMENDED` |
| `LS-05` | `/normas-comunidad` | **Página V1 preservada con contenido real.** Badge «Normas y políticas», h1 «Blindaje de comunidad Chactivo», versión `2026-04-12`, cinco secciones: «Acceso solo para adultos», «Cero tolerancia», «Moderación y medidas», «Responsabilidad del usuario», «Resumen operativo» | Lee | Normas de la comunidad — **en una segunda ubicación** | Declara `version: '2026-04-12'` pero no hay recibo asociado | `BLOCKER` (por conflicto, ver §1.1) |
| `LS-06` | `/crear-cuenta` | Checkbox: «Tengo 18 años o más y acepto los términos y la privacidad.» + enlaces a `/legal/terminos` y `/legal/privacidad` | Marca la casilla y crea la cuenta | Términos + privacidad | Ninguna: no se muestra ni se envía versión | `BLOCKER` |
| `LS-07` | `/incorporacion` (paso `age_policy`) | Checkbox: «Confirmo que cumplo la edad requerida y acepto las condiciones vigentes (`{ageRuleVersion}`).» · Enlace: «Revisar términos · `{policyVersion}`» · Botón «Aceptar y continuar» | Acepta y envía `onboarding.acceptPolicyAge({ policyVersion, ageRuleVersion, ageAttestation })` | Términos + privacidad + normas (por el rótulo «condiciones vigentes») | **Sí**: dos versiones viajan en el payload y el estado devuelve un `requiredVersion` por requisito | `BLOCKER` |
| `LS-08` | `/incorporacion` (sin versiones) | `FormAlert tone="info"` — «Las condiciones vigentes aún no están disponibles» | No puede aceptar: el botón no se habilita | Ninguna | Ninguna | Estado honesto correcto — **conservar** |
| `LS-09` | `/normas-comunidad` (aviso) | `privacyNotice` — «No mostraremos tu edad públicamente. Solo la usamos para verificar mayoría de edad y reforzar medidas de seguridad.» | Lee | Privacidad (afirmación sobre tratamiento de edad) | Declara la versión `2026-04-12` | `BLOCKER` (la afirmación no describe lo que hace V2, ver §3.1) |

### §1.1. El hallazgo estructural del inventario

**Hay dos normas de comunidad y ninguna es la buena.** `LS-03` está vacía; `LS-05` tiene contenido real, con versión `2026-04-12`, escrito para V1. Un usuario que busque las normas encontrará una página vacía o un documento que habla de un producto anterior. Antes de redactar nada hay que decidir cuál de las dos rutas es la canónica y qué pasa con la otra. No es un problema de redacción: es un problema de autoridad del documento.

**La aceptación está partida en dos sitios con contratos distintos.** `LS-06` acepta términos y privacidad sin versión; `LS-07` acepta «condiciones vigentes» con dos versiones y un tercer documento (normas) mencionado en el rótulo pero ausente del payload. Un recibo emitido desde `LS-06` no dice qué versión aceptó el usuario.

**El producto sólo modela dos requisitos de aceptación.** `OnboardingState.requirements` es un array de `{ key, satisfied, requiredVersion }` y hoy sólo se consultan dos claves: `age` y `policy` (`src/v2/presentation-rules.ts`). **No existe una clave `norms`.** Consecuencia: un cambio de versión de las normas no puede disparar una reaceptación, porque no hay dónde registrar que el usuario aceptó esa versión. Ver `LI-07` en §7.

---

## §2. Temas que los términos de uso deben cubrir

Checklist de **temas**, no de cláusulas. Cada fila es un hecho del producto que el documento tiene que explicar para que no sea falso. El orden es el de aparición en el producto, no el de importancia jurídica.

| TOPIC_ID | TEMA | HECHO DEL PRODUCTO QUE LO ORIGINA | POR QUÉ ES OBLIGATORIO |
|---|---|---|---|
| `LT-01` | Quién presta el servicio y cómo contactar | El owner debe aportar identidad del responsable y vía de contacto | Sin esto el documento no tiene sujeto. Es un dato del owner, no una redacción |
| `LT-02` | Requisito de edad y qué ocurre si no se cumple | El alta exige marcar «Tengo 18 años o más»; la incorporación exige atestar edad; el producto **no recoge fecha de nacimiento** | El documento no puede decir «verificamos tu edad»: la atestación es una declaración del usuario. Ver `LI-01` |
| `LT-03` | Creación de cuenta y una cuenta por persona | Alta con nombre visible, correo y contraseña | El usuario tiene que saber que la cuenta es personal y qué identidad representa |
| `LT-04` | Confirmación de correo y recuperación de contraseña | `STEPS[0] = auth_confirmation`; `auth.requestRecovery` / `auth.completeRecovery` | El correo es el canal de seguridad de la cuenta: tiene que estar dicho |
| `LT-05` | Foto de perfil obligatoria | `STEPS[2] = photo`; `onboarding.complete` no se alcanza sin foto | Una obligación de subir una imagen necesita explicación explícita. Es el punto de más fricción y el de más riesgo percibido |
| `LT-06` | La foto original no se muestra por defecto y existe un mecanismo de revelación consentida | `photo.readBlurred` ≠ `photo.readOriginal`; `revealState: none/pending/granted/rejected`; `requestReveal`, `respondReveal`, `revokeReveal` | Es el comportamiento menos intuitivo del producto y el que más consecuencias tiene si se explica mal. Ver §4 |
| `LT-07` | Chat privado: solicitud previa, quién puede escribir | `requests.send` / `requests.respond`; `allowPrivateRequests`; bloqueo | El usuario tiene que saber que no cualquiera le escribe |
| `LT-08` | Salas públicas | `rooms.list`, `rooms.send`, `rooms.listMessages` | Contenido visible para más gente: cambia la expectativa de privacidad |
| `LT-09` | Identidad visible frente a datos que no se muestran | `ProfileVM` expone nombre, bio, ciudad, foto; no expone correo ni edad | La distinción «qué ve otro / qué no ve nadie» es el corazón del documento |
| `LT-10` | Bloqueo y denuncia: qué hace el producto y qué no promete | `safety.block/unblock/report`; `ReportReceipt = { id, createdAt, status: received/reviewing/closed }` | El recibo sólo promete acuse y estados. El documento no puede prometer tiempos de respuesta que el producto no declara |
| `LT-11` | Moderación y sanciones | No hay operación de apelación ni de notificación de sanción en el contrato | El documento no puede describir un proceso de apelación que no existe. Ver `LI-06` |
| `LT-12` | Normas de comunidad y su relación con los términos | Existe un documento separado (`LS-03`/`LS-05`) y un rótulo que las mezcla | Hay que decir cuál prevalece y cómo se acepta |
| `LT-13` | Suspensión y cierre de cuenta por parte del servicio | Existe `blocked` en `OnboardingState.stage`, pero **ninguna operación de baja voluntaria** | Sólo se puede describir el cierre por parte del servicio. El cierre por parte del usuario no existe. Ver `LI-05` |
| `LT-14` | Cambios de los documentos y reaceptación | `requirements[].requiredVersion` permite exigir una versión nueva; `policy` puede hacerlo, `norms` no | Si el producto va a exigir reaceptación, el documento tiene que anunciarlo |
| `LT-15` | Legislación y resolución de conflictos | Nada del producto lo determina | Decisión del owner con su revisor legal |
| `LT-16` | Contacto para cuestiones del documento | No hay canal de soporte operativo en el contrato | El owner debe dar una vía |

### §2.1. Temas que **no** deben aparecer

El documento no puede describir producto que Chactivo V2 no tiene. Añadirlos sería inventar obligaciones y, peor, prometer funciones inexistentes.

| NO_TOPIC_ID | TEMA EXCLUIDO | MOTIVO VERIFICADO |
|---|---|---|
| `LX-01` | Pagos, suscripciones, planes premium, facturación, reembolsos | No existe ninguna operación de facturación en el contrato. Cero `billing.*`, `payment.*`, `subscription.*` |
| `LX-02` | OPIN como publicación, comentarios, reacciones o favoritos | `OPIN_IN_AHORA = HIDE_UNTIL_READY`; la portada ya perdió los chips y el pack P0 prohíbe anunciarlo. No se puede regular lo que no se ofrece |
| `LX-03` | Esencias, afinidades, «intereses afines» | `ESENCIAS_IN_AHORA = HIDE_UNTIL_READY`; los puertos viven en `src/proposals/` con adaptadores de producción no disponibles |
| `LX-04` | Participación sin cuenta, invitados, navegación anónima | `NO_GUEST_PARTICIPATION_IN_V2`. El briefing de marketing no puede contradecirlo |
| `LX-05` | Verificación de identidad documental, selfie, KYC | No existe ninguna operación. La foto es de perfil, no un documento |
| `LX-06` | Geolocalización precisa, «gente cerca de ti» | No existe operación de ubicación; `city` es texto libre que el usuario escribe, no coordenadas |
| `LX-07` | Analítica, publicidad, perfilado, cesión a terceros con fines comerciales | Verificado: **no hay ningún SDK de analítica ni tracker** en `approved/` (`package.json` y `src/` sin `gtag`, `analytics`, `posthog`, `plausible`, `sentry`) |
| `LX-08` | Cookies de terceros y banner de consentimiento de cookies | Las únicas cookies son funcionales: preferencia de barra lateral (`sidebar.tsx:86`) y descarte del aviso de notificaciones en `sessionStorage`. No hay cookies de terceros que consentir |
| `LX-09` | Transferencias internacionales descritas con detalle | Depende de la infraestructura real del owner (Vercel / Supabase y su región). Es un hecho del backend, no del frontend. Ver `LI-03` |
| `LX-10` | Apelación de sanciones, plazos de revisión, segunda instancia | No hay operación ni estado que lo soporte. Escribirlo sería prometer un proceso inexistente |
| `LX-11` | Versión en inglés u otros idiomas | `SPANISH_GENERAL_FIRST` está cerrado. El documento se redacta en español; no se inventa una versión paralela |

---

## §3. Mapa de datos

Qué datos existen realmente en el producto, por qué, y dónde los ve el usuario. La columna de retención es la más importante del documento y la más incómoda: **no hay ninguna política de retención implementada ni declarada en el código**. No se inventa ninguna.

| DATA_CATEGORY | WHY_PRODUCT_USES_IT | USER_VISIBLE_FEATURE | CURRENT_RETENTION_KNOWN | CURRENT_RETENTION_UNKNOWN | OWNER_MUST_DECIDE |
|---|---|---|---|---|---|
| `DM-01` Correo electrónico | Identificador de acceso, confirmación, recuperación | «Correo» en alta, entrar y recuperar | — | Sí | No (es imprescindible); sí debe decidirse quién lo ve internamente |
| `DM-02` Contraseña | Autenticación | Campo «Contraseña» | — (se almacena con hash; algoritmo no publicado) | Sí | Sí: el documento debe poder decir cómo se protege sin detallar el algoritmo |
| `DM-03` Nombre visible | Identidad en la comunidad | Perfil, solicitudes, chats, salas | — | Sí | Sí: ¿es único? ¿se puede cambiar? ¿cuántas veces? |
| `DM-04` Bio | Descripción voluntaria | Perfil | — | Sí | Sí: ¿se modera? ¿tiene límite? (`bio: string \| null`) |
| `DM-05` Ciudad | Contexto auto-declarado | Perfil | — | Sí | Sí: ¿se muestra a todos o sólo con revelación? |
| `DM-06` Atestación de edad | Requisito de acceso | Checkbox del alta y de la incorporación | — (se registra como requisito `age` satisfecho con `ageRuleVersion`; sin plazo) | Sí: ¿se guarda el instante, la IP, el texto exacto mostrado? | Sí: ¿«atestación» basta o hace falta verificación? Ver `LI-01` |
| `DM-07` Aceptación de términos y privacidad | Prueba de consentimiento | Paso `age_policy` | — (se registra como requisito `policy` satisfecho con `policyVersion`; sin plazo) | Sí: **¿dónde y durante cuánto tiempo se conserva el recibo?** | Sí. Ver §6 |
| `DM-08` Aceptación de normas | — | Rótulo «condiciones vigentes» | **No existe**: no hay clave `norms` en `requirements` | Sí | Sí. Ver `LI-07` |
| `DM-09` Foto de perfil — original | Identidad visual | Perfil y tarjetas de personas | — | Sí: ¿se conserva el original, o sólo los derivados? | Sí. Ver §4 |
| `DM-10` Foto de perfil — derivados | Mostrar sin entregar el original | «Disponibles ahora», chats | — (la receta está versionada: `PhotoRules.recipeVersion`; sin plazo) | Sí: cuántas variantes, dónde, por cuánto | Sí |
| `DM-11` Estado de revelación de foto | Consentimiento por espectador | Solicitudes de revelación | — | Sí: ¿queda registro de quién pidió, quién concedió y cuándo? | Sí |
| `DM-12` Mensajes de chat privado | Función principal | Chats | — | Sí | Sí: **plazo de conservación y qué ocurre al bloquear** |
| `DM-13` Mensajes de salas | Función principal | Salas | — | Sí | Sí |
| `DM-14` Solicitudes de chat | Control de contacto | `/ahora`, ajustes | — | Sí | Sí: ¿caducan? ¿se conservan las rechazadas? |
| `DM-15` Bloqueos | Seguridad | Ajustes | — | Sí | Sí: ¿el bloqueado lo sabe? (hoy: no hay operación que lo notifique) |
| `DM-16` Denuncias | Moderación | Botón «Enviar denuncia», motivo y detalle libre | — (el recibo expone `{ id, createdAt, status }`; sin plazo) | Sí: contenido de `details`, plazo, quién lo revisa | Sí: **quién accede al detalle libre y durante cuánto** |
| `DM-17` Presencia | «Disponibles ahora» | Oculto al lanzar (`PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED`) | — | Sí | Sí: decidir si se recoge aunque no se muestre. **Recomendación: no recoger** |
| `DM-18` Preferencias de privacidad | Control del usuario | `hiddenFromDiscovery`, `showOnlineStatus`, `allowPrivateRequests` | — | Sí | No |
| `DM-19` Preferencias de notificación | Control del usuario | `NotificationPreferencesVM` | — | Sí | No |
| `DM-20` Suscripción push | Avisos en el navegador | `push.subscribe` / `unsubscribe` | — | Sí | Sí: el endpoint del navegador es un identificador persistente |
| `DM-21` Notificaciones | Avisos en el producto | Campana | — | Sí | Sí |
| `DM-22` Datos técnicos de sesión y seguridad | Autenticación, abuso | No visibles | — | Sí | Sí |
| `DM-23` Registros del asistente | Responde dudas sobre el producto | `/asistente` | El endpoint está implementado y apagado (`G4 fail-closed`) | Sí | **Sí: si se enciende después del lanzamiento, es una categoría nueva que la privacidad no cubriría** |

### §3.1. La afirmación que hoy es falsa

`LS-09`, en `/normas-comunidad`, dice: «No mostraremos tu edad públicamente. **Solo la usamos para verificar mayoría de edad** y reforzar medidas de seguridad.»

Lo primero es cierto: `ProfileVM` no expone edad y no hay campo de fecha de nacimiento. Lo segundo no describe V2: la única edad que existe es un `boolean` de atestación. **No se verifica nada.** Si el documento hereda esa frase, el responsable está afirmando un tratamiento que no realiza.

Redacción correcta en términos de producto (no jurídicos): *«No pedimos tu fecha de nacimiento. Nos confirmas que cumples la edad mínima y guardamos esa confirmación junto con la versión de la norma vigente en el momento en que la diste.»* — la forma final la decide quien redacte, pero el hecho es éste.

### §3.2. Lo que no existe y por tanto no se puede regular

| GAP_ID | LO QUE NO EXISTE | CONSECUENCIA PARA EL CONTENIDO LEGAL |
|---|---|---|
| `DG-01` | **Baja de cuenta** (no hay operación de eliminación en ningún sitio del árbol) | La privacidad no puede describir un derecho de supresión con un procedimiento, porque el producto no lo tiene. Ver `LI-05` |
| `DG-02` | **Exportación o descarga de datos** | No se puede prometer portabilidad con un mecanismo |
| `DG-03` | **Pantalla «mis aceptaciones»** | El usuario no puede consultar qué versión aceptó. Ver §6 |
| `DG-04` | **Gestión de sesiones o dispositivos** | No se puede describir un control que no existe |
| `DG-05` | **Canal de soporte operativo en el contrato** | El documento no puede remitir a un buzón que el producto no muestra |
| `DG-06` | **Historial de sanciones o avisos al usuario** | La moderación no puede describirse como un proceso con notificación |

---

## §4. Foto y revelación

Separación estricta entre lo que el producto hace y lo que sólo el backend puede confirmar. **No se convierte intención de UX en hecho técnico.**

### §4.1. Comportamiento de producto confirmado

| FACT_ID | HECHO | DÓNDE ESTÁ |
|---|---|---|
| `PF-01` | La foto de perfil es **obligatoria** para completar la incorporación | `STEPS` en `incorporacion/index.tsx`; `onboarding.complete` |
| `PF-02` | El usuario ve una **presentación** derivada, no el original: `PhotoPresentation.presentationHandle` | `models.ts` |
| `PF-03` | Leer en borroso y leer el original son **operaciones distintas** (`photo.readBlurred` / `photo.readOriginal`) | `ports.ts` |
| `PF-04` | La revelación es **por espectador y por solicitud**: `none → pending → granted \| rejected` | `PhotoPresentation.revealState` |
| `PF-05` | El dueño puede **cancelar** una solicitud y **revocar** una concesión | `photo.cancelReveal`, `photo.revokeReveal` |
| `PF-06` | El dueño ve una **lista de solicitudes** y esa lista es lo único que abre un stream | `photo.listRevealRequests`, `streamForOperation` |
| `PF-07` | El original sólo se lee si `canOpenOriginal` es cierto | `PhotoPresentation.canOpenOriginal` |
| `PF-08` | Los límites (tipos MIME, bytes, dimensiones) los **publica el backend**, no están escritos en el cliente | `PhotoRules`, op `photo.getRules` |
| `PF-09` | El tratamiento está **versionado**: `recipeVersion` | `PhotoRules` |
| `PF-10` | El paso de foto **no se salta**: la incorporación no completa sin ella | `STEPS`, `stage` |

### §4.2. Requiere confirmación del backend — no se puede escribir en el documento hasta entonces

Toda la familia `photo.*` (12 operaciones) y `onboarding.*` (3) están `NOT_IMPLEMENTED_YET` en `capabilities.json`. El modelo de contrato existe; el comportamiento real no está certificado. Ninguna de estas frases puede ir a un documento legal como hecho.

| QF_ID | PREGUNTA A CERRAR | POR QUÉ BLOQUEA CONTENIDO |
|---|---|---|
| `QF-01` | ¿Se almacena el **original** o sólo derivados? | Determina si la privacidad habla de «una imagen» o de «la imagen original y sus versiones» |
| `QF-02` | ¿Se **eliminan los metadatos** (EXIF, GPS)? | Si no se eliminan, hay una categoría de datos oculta (ubicación en la foto) que nadie ha mapeado |
| `QF-03` | ¿`readOriginal` está **guardado en servidor** por la concesión, o sólo el cliente respeta `canOpenOriginal`? | Si es sólo cliente, «no se muestra» no es «no se entrega». Cambia por completo el párrafo |
| `QF-04` | ¿La revocación **retira el acceso** a una copia ya descargada? | Técnicamente no puede. El documento tiene que decirlo: revocar impide el acceso futuro, no lo ya descargado |
| `QF-05` | ¿Qué ocurre con la foto **al cambiar de foto** o al cerrar la cuenta? | Sin respuesta no hay frase posible. Se cruza con `DG-01` |
| `QF-06` | ¿La foto es visible para otros **antes** de estar en la incorporación completa? | Determina quién puede verla y desde cuándo |
| `QF-07` | ¿Se registra **quién pidió, quién concedió y cuándo**? | Sin registro no se puede afirmar trazabilidad ni atender una reclamación |
| `QF-08` | ¿Existe un **límite de solicitudes** de revelación por persona y tiempo? | `ProductRules.rates` existe; hay que saber si aplica y con qué valores |

### §4.3. Lo que el documento **no** puede prometer

- Que la foto original «nunca sale del servidor».
- Que revocar una revelación hace que el otro «olvide» la imagen.
- Que la foto es privada: es **obligatoria** y se muestra en la comunidad en forma derivada. La privacidad real es sobre el original, no sobre la foto.
- Que la imagen está verificada como «persona real». El texto de copy `CP-FOT-02` («Pedimos una foto porque aquí cada cuenta es una persona») es una **razón de producto**, no una verificación técnica.

---

## §5. Normas de comunidad

Categorías que el documento de normas debe cubrir. La base existente es `LS-05` (V1, versión `2026-04-12`): «Acceso solo para adultos», «Cero tolerancia», «Moderación y medidas», «Responsabilidad del usuario», «Resumen operativo». V1 cubre cinco de estas categorías; el resto son huecos abiertos por funciones que V2 introduce o por procesos que no existen.

| NC_ID | CATEGORÍA DE CONDUCTA | ¿CUBIERTA EN V1? | PRODUCTO QUE LA SOPORTA | OWNER_POLICY_DECISION_REQUIRED |
|---|---|---|---|---|
| `NC-01` | Mayoría de edad y acceso | Sí — «Acceso solo para adultos» | Atestación en alta e incorporación | ¿Qué ocurre si se descubre una cuenta de un menor? No hay proceso |
| `NC-02` | Odio, acoso, violencia, coerción | Sí — «Cero tolerancia» | `safety.report`, `safety.block` | Gravedad → sanción: no hay escalera definida |
| `NC-03` | Contenido sexual y límites | Parcial | No hay moderación de imágenes en el contrato | **Sí: es el hueco más grande.** La foto es obligatoria y no hay operación de revisión de imagen |
| `NC-04` | Suplantación de identidad | No | `admin/ChangeIdentityModal` es V1; en V2 no hay cambio de identidad | Sí: ¿qué se considera suplantación y cómo se detecta? |
| `NC-05` | **Coacción para revelar la foto original** | **No — no existía en V1** | `photo.requestReveal`, `photo.listRevealRequests` | **Sí, y es nuevo en V2.** Es el abuso específico del mecanismo estrella del producto |
| `NC-06` | Insistencia o spam en solicitudes de chat | No | `requests.send`, `allowPrivateRequests` | Sí: ¿cuántas solicitudes son abuso? |
| `NC-07` | Conducta en salas públicas | Parcial — V1 no tenía salas con este contrato | `rooms.send` | Sí: ¿moderación por sala o global? |
| `NC-08` | Contenido ilegal y colaboración con autoridades | Sí — «conductas ilegales» | `safety.report` | Sí: procedimiento interno de escalado, que hoy no existe |
| `NC-09` | Datos de terceros: publicar conversaciones o fotos de otros | No | Chats y capturas | Sí: regla explícita sobre difundir contenido de otro |
| `NC-10` | Suplantación de edad: darse por mayor siendo menor | Implícito | Sólo atestación (`LI-01`) | Sí: consecuencia y proceso |
| `NC-11` | Conducta fuera de la plataforma derivada de un contacto aquí | No | Chats y revelación | Sí: alcance y límite de responsabilidad |
| `NC-12` | Escalera de sanciones | No — V1 habla de «medidas» sin definir | Ninguna operación de sanción en el contrato | **Sí, y es bloqueante de contenido:** no se puede publicar «aplicamos medidas» sin decir cuáles. Sin esto, el documento es decorativo |
| `NC-13` | Quién modera y con qué criterio | No | No hay rol de moderación en el contrato V2: ninguna operación lo expone | Sí |
| `NC-14` | Cómo se notifica y se recurre una sanción | No — `LX-10` | No existe | Sí: decidir si se crea el proceso o si el documento simplemente no lo menciona |

---

## §6. Requisitos del recibo de aceptación

Contrato de **producto**, no de base de datos. No se diseña SQL. No se afirma cumplimiento legal. Se define qué tiene que ser verdad para que una aceptación signifique algo.

| AR_ID | REQUISITO | ESTADO HOY |
|---|---|---|
| `AR-01` | La aceptación debe registrar **la versión exacta** del documento que el usuario estaba viendo | `policyVersion` y `ageRuleVersion` viajan en el payload de `onboarding.acceptPolicyAge` — el mecanismo existe |
| `AR-02` | La versión aceptada debe ser la **vigente en ese instante**, no una posterior | El backend devuelve `requiredVersion` por requisito; aceptar una versión distinta debe rechazarse. **No verificado** (`onboarding.*` `NOT_IMPLEMENTED_YET`) |
| `AR-03` | El usuario debe poder **consultar qué aceptó y cuándo** | **No existe.** No hay pantalla, ni operación, ni campo en el contrato. `DG-03` |
| `AR-04` | El recibo debe emitirse **sólo si el documento no es un placeholder** | **Se incumple hoy**: `LS-06` y `LS-07` aceptan contra `/legal/terminos` y `/legal/privacidad`, que sirven «Texto vigente en preparación» |
| `AR-05` | Un cambio de versión debe poder **exigir reaceptación** | Soportado para `age` y `policy` mediante `requiredVersion`. **No soportado para normas** (`LI-07`) |
| `AR-06` | La aceptación no debe ser **implícita** | `LS-07` requiere marcar la casilla antes de habilitar el botón. Correcto |
| `AR-07` | Debe haber **una sola** aceptación de referencia | Hoy hay dos superficies de aceptación con contratos distintos (`LS-06` sin versión, `LS-07` con versión). `LS-06` debe dejar de aceptar o empezar a registrar versión |
| `AR-08` | La aceptación debe nombrar **todos** los documentos que cubre | `LS-07` dice «condiciones vigentes» y enlaza sólo términos; el rótulo del paso dice «edad y normas». No hay correspondencia entre lo que se dice aceptar y lo que se registra |
| `AR-09` | La versión mostrada en el enlace debe ser la misma que se envía | El enlace dice «Revisar términos · `{policyVersion}`» y se envían `policyVersion` y `ageRuleVersion`. El segundo no aparece en el texto |
| `AR-10` | Un documento nuevo no debe invalidar aceptaciones anteriores sin avisar | Sin estado de «aceptaciones vigentes» no es comprobable |

**Nota sobre `LI-07` / `AR-05`:** el producto ya tiene el mecanismo para versionar y reexigir, pero sólo para dos claves. Añadir `norms` como tercera clave es una decisión de producto que cuesta poco y evita que las normas sean el único documento que nunca caduca. No se implementa aquí: se registra.

---

## §7. Preguntas para el owner

Sólo las que bloquean contenido. Diez, no cincuenta. Las cinco primeras impiden redactar; las cinco siguientes impiden publicar sin decir algo falso.

| LI_ID | PREGUNTA | BLOQUEA | RESPUESTA ESPERADA |
|---|---|---|---|
| `LI-01` | ¿«Mayoría de edad» se cumple con **atestación** (una casilla) o se exige verificación real? | Redacción del requisito de edad y de `LS-09` | «Atestación» o «verificación» — si es lo segundo, es producto nuevo |
| `LI-02` | ¿Cuál es el **responsable legal** (nombre, forma, contacto) que firma los documentos? | Todos | Datos, no redacción |
| `LI-03` | ¿Qué **proveedores** tratan datos (hosting, base de datos, correo transaccional) y en qué región? | Privacidad §encargados y transferencias | Lista real, no supuesta |
| `LI-04` | ¿Las **normas** son un documento propio con su propia versión y su propio requisito de aceptación? | `LS-03` vs `LS-05`, y `AR-05` | Sí/no + qué ruta es la canónica |
| `LI-05` | ¿Habrá **baja de cuenta** antes del lanzamiento público, o la privacidad se redacta sin ella? | Privacidad, sección de derechos | Sí (y entonces es una tarea de producto) o no (y el documento no lo menciona) |
| `LI-06` | ¿Existe un **proceso de sanción** (quién, cómo, escalera) o las normas se redactan sin él? | `NC-12`, `NC-13`, `LX-10` | Si no existe, no se escribe |
| `LI-07` | ¿La aceptación debe cubrir **normas** como tercera versión registrada? | `AR-05`, `AR-08` | Sí/no |
| `LI-08` | ¿Se recoge **presencia** aunque el panel esté oculto? | `DM-17` | **Recomendación: no recoger lo que no se muestra** |
| `LI-09` | ¿Se **enciende el asistente** después del lanzamiento? | `DM-23` | Si sí, la privacidad tiene que cubrirlo desde el principio |
| `LI-10` | ¿Existe una vía de **contacto** de soporte que el documento pueda citar? | `LT-16`, `DG-05` | Buzón o formulario; hoy no hay ninguno en el contrato |

### §7.1. Lo que ya está decidido y no hay que volver a preguntar

- Idioma: español, versión general (`SPANISH_GENERAL_FIRST`). No se redacta una versión inglesa paralela.
- Sin invitados (`NO_GUEST_PARTICIPATION_IN_V2`): no hay régimen legal para usuarios no registrados.
- Re-registro (`RE_REGISTER_IN_V2`): los documentos nuevos rigen para las cuentas nuevas de V2; no hay que resolver la vigencia sobre cuentas V1 desde el frontend.
- OPIN y Esencias no se ofrecen al lanzar: no se regulan.

---

## §8. Matriz de lanzamiento

| DOCUMENTO | REQUIRED_FOR_SWITCH | CURRENT_STATE | PRODUCT_INPUT_READY | OWNER_DECISIONS_PENDING | EXTERNAL_REVIEW_REQUIRED |
|---|---|---|---|---|---|
| Términos de uso | **SÍ** | Placeholder «Texto vigente en preparación» | **Parcial** — §2 completo; faltan `LT-01`, `LT-15`, `LT-16` | `LI-02`, `LI-03`, `LI-05` | Sí — redacción y revisión por quien tenga la responsabilidad legal |
| Política de privacidad | **SÍ** | Placeholder | **Parcial** — §3 y §4 dan el mapa; **retención desconocida en 23 de 23 categorías** | `LI-02`, `LI-03`, `LI-05`, `LI-08`, `LI-09` | Sí |
| Normas de la comunidad | **SÍ** | Dos superficies: vacía (`LS-03`) y V1 preservada (`LS-05`, v. `2026-04-12`) | **No** — `NC-12` (escalera de sanciones) y `NC-13` (quién modera) no existen | `LI-04`, `LI-06` | Sí |
| Centro de seguridad | NO (recomendado) | Placeholder | **No** — no hay procesos de seguridad que describir más allá de la cuenta | — | No necesariamente |

### §8.1. Por qué la privacidad no puede estar lista aunque el owner responda todo

**Las 23 categorías de datos de §3 no tienen retención conocida.** No es un olvido del brief: **no hay ninguna política de retención implementada**. Un documento de privacidad sin plazos es un documento incompleto, y no se puede inventar los plazos. La decisión de retención es del owner y, en parte, de Agent 2 (qué borra el backend y cuándo). Hasta que exista, la privacidad sólo puede publicarse diciendo explícitamente que se conserva mientras la cuenta exista — lo cual es una afirmación que hay que poder sostener.

---

## §9. Recuento

```
LEGAL_SURFACES_IDENTIFIED        = 9   (LS-01..LS-09)
SURFACES_CURRENTLY_A_BLOCKER     = 7   (LS-01, 02, 03, 05, 06, 07, 09)
SURFACES_RECOMMENDED_NOT_BLOCKING = 1  (LS-04, centro de seguridad)
SURFACES_IN_CORRECT_STATE        = 1   (LS-08, el aviso honesto de condiciones no disponibles)
TERMS_TOPICS_REQUIRED            = 16  (LT-01..LT-16)
TERMS_TOPICS_EXCLUDED            = 11  (LX-01..LX-11)
DATA_CATEGORIES_MAPPED           = 23  (DM-01..DM-23)
DATA_CATEGORIES_WITH_RETENTION   = 0
PRODUCT_GAPS_FOR_LEGAL_CONTENT   = 6   (DG-01..DG-06)
PHOTO_FACTS_CONFIRMED            = 10  (PF-01..PF-10)
PHOTO_QUESTIONS_FOR_BACKEND      = 8   (QF-01..QF-08)
COMMUNITY_NORMS_CATEGORIES       = 14  (NC-01..NC-14)
NORMS_CATEGORIES_REQUIRING_POLICY = 14  (las 14 exigen una decisión de política)
ACCEPTANCE_RECEIPT_REQUIREMENTS  = 10  (AR-01..AR-10)
ACCEPTANCE_REQUIREMENTS_MET      = 2   (AR-06, y AR-01 en mecanismo)
OWNER_QUESTIONS                  = 10  (LI-01..LI-10)

MANDATORY_DOCUMENTS = 3
  · Términos de uso
  · Política de privacidad
  · Normas de la comunidad

RECOMMENDED_DOCUMENTS = 1
  · Centro de seguridad

PRODUCT_FACTS_CONFIRMED = 10
  · La foto es obligatoria y el original no se muestra por defecto (§4.1)
  · La revelación es por espectador, solicitable y revocable (§4.1)
  · Leer borroso y leer original son operaciones distintas (§4.1)
  · Los límites de la foto los publica el backend (§4.1)
  · No se recoge fecha de nacimiento: sólo atestación (§3.1)
  · No hay analítica ni trackers de terceros (§2.1, LX-07)
  · No hay cookies de terceros; sólo funcionales (§2.1, LX-08)
  · No hay pagos, suscripciones ni facturación (§2.1, LX-01)
  · La aceptación viaja versionada en el payload de incorporación (§6, AR-01)
  · El recibo de denuncia sólo promete acuse y estados (§2, LT-10)

PRODUCT_FACTS_REQUIRING_BACKEND_CONFIRMATION = 8
  · QF-01 ¿se guarda el original?
  · QF-02 ¿se eliminan metadatos/EXIF?
  · QF-03 ¿la guarda del original es de servidor?
  · QF-04 alcance real de la revocación
  · QF-05 qué pasa con la foto al cambiarla o al cerrar la cuenta
  · QF-06 visibilidad antes de completar la incorporación
  · QF-07 registro de quién pidió/concedió revelación
  · QF-08 límite de solicitudes de revelación

OWNER_POLICY_DECISIONS_REQUIRED = 10
  · LI-01 atestación o verificación de edad
  · LI-02 responsable legal y contacto
  · LI-03 proveedores y región
  · LI-04 normas: documento propio y requisito propio
  · LI-05 baja de cuenta antes del lanzamiento
  · LI-06 proceso de sanción
  · LI-07 normas como tercera versión aceptada
  · LI-08 recoger presencia aunque no se muestre
  · LI-09 encendido del asistente
  · LI-10 vía de contacto de soporte

UNKNOWN_RETENTION_ITEMS = 23 de 23 categorías de datos
  (ninguna tiene plazo de conservación conocido; no hay política implementada)

LEGAL_PLACEHOLDERS_REMAIN_LAUNCH_BLOCKER = YES
  · Las cuatro rutas /legal/* sirven «Texto vigente en preparación»
  · /crear-cuenta y /incorporacion piden aceptar documentos que no existen
  · No se puede emitir una aceptación válida sobre un placeholder

CODE_CHANGED        = NO
BACKEND_CHANGED     = NO
SQL_CHANGED         = NO
PRODUCTION_CHANGED  = NO
DOCUMENTS_MODIFIED  = NO (los cuatro entregables anteriores quedan intactos)
```

---

## Veredicto

`V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_READY`

El brief entrega al owner todo el material de producto que un redactor necesita y le dice exactamente qué no puede escribir: 16 temas obligatorios, 11 excluidos por no existir en el producto, 23 categorías de datos con su origen real, 10 hechos de la foto confirmados y 8 preguntas que sólo el backend puede contestar. Registra que **ningún** documento está redactado, que **ninguna** categoría tiene retención conocida, que hay **dos** normas de comunidad en conflicto y que la aceptación actual se apoya en un placeholder — motivo por el que `LEGAL_PLACEHOLDERS_REMAIN_LAUNCH_BLOCKER = YES`.

No se redactó ningún documento legal, no se dio asesoría jurídica, no se inventó ninguna cláusula, no se tocó código, backend, SQL ni producción.

**Después: detenerse.**
