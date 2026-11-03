# V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL UX / POLICY CONTRACT
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29 · Rama `integrar-cambios` · HEAD `f2d9d7d1`
**Contrato de referencia:** `2.0.0-design.2` · `capabilitiesRevision = r7-design2-20261022.1`
**Frontend canónico:** `v2-integration/approved`

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
PRODUCT_POLICY_APPROVED   = lo decidido por el owner y por los gates ya cerrados
LEGAL_LANGUAGE_DRAFT      = toda la redacción de los cuatro drafts; ninguna es asesoría jurídica
LEGAL_TEXT_PUBLISHED      = NO
SQL_EXECUTED              = NO
BACKEND_CHANGED           = NO
PRODUCTION_CHANGED        = NO
DEPLOY                    = NO
OPIN                      = HIDDEN
ESENCIAS                  = HIDDEN
```

---

## §0. Qué es este documento

Es el **contrato de producto** que gobierna los cuatro documentos legales de Chactivo V2 y los dos cuerpos operativos que los acompañan. Fija **qué debe decir cada uno**, **con qué hecho medido se sostiene cada frase**, **qué no puede decir nunca**, **cómo se acepta** y **qué falta decidir**.

**No es** asesoría jurídica, ni términos, ni una declaración de cumplimiento. No publica nada. No ejecuta SQL. No toca backend ni Producción. Ningún texto de los drafts se considera aprobado y ninguno sale de este gate.

**Por qué existe.** Hasta hoy el producto pide aceptar documentos vacíos (`/legal/*` sirven «Texto vigente en preparación»), conserva en producción una página de normas escrita para V1 (`/normas-comunidad`, versión `2026-04-12`) y no registra en ningún sitio que alguien haya aceptado los términos. Eso no es un problema de redacción: es un **vacío de consentimiento**. Este contrato lo delimita y fija las condiciones para cerrarlo.

### §0.1. Método

Cada afirmación de producto de este documento sale de una fuente con archivo y línea, de `capabilities.json`, o de un informe medido del propio repositorio. Ninguna sale de la memoria del agente ni de lo que el producto «debería» hacer.

Cuando no hay fuente, se escribe `NO_CONFIRMADO` y la frase no se redacta como hecho. Cuando la frase depende de una decisión abierta, se marca `[PPD D-xx]`.

---

## §1. Los seis cuerpos, separados

| ID | CUERPO | QUÉ ES | A QUIÉN OBLIGA | ACEPTACIÓN | VERSIÓN | DÓNDE VIVE |
|---|---|---|---|---|---|---|
| `B1` | **Términos y Condiciones** | Contrato de uso del servicio | Usuario y Chactivo | Explícita, con recibo | `termsVersion` | `/legal/terminos` |
| `B2` | **Política de Privacidad** | Información sobre tratamiento + consentimiento donde lo haya | Chactivo (transparencia y deber de información) | Explícita, con recibo | `privacyVersion` | `/legal/privacidad` |
| `B3` | **Normas de Comunidad** | Anexo de conducta del contrato: qué se prohíbe y qué ocurre | Usuario | Explícita, **separada** de B1 y B2 | `normsVersion` | Ruta pendiente `D-02` |
| `B4` | **Seguridad / encuentros fuera de Chactivo** | Recomendaciones y guía. **No es contrato** | Nadie: no crea obligaciones ni exime de ellas | No se acepta | Sin versión propia | `/legal/seguridad` |
| `B5` | **Retención y eliminación** | Anexo operativo de `B2`: qué se conserva, cuánto y qué se borra | Chactivo (compromiso operativo) | No se acepta por separado | Ligado a `privacyVersion` | Anexo de `B2` |
| `B6` | **Consentimientos de onboarding** | Mecánica de aceptación: dónde, cuándo y qué se registra | — | **Es** la aceptación | Cuatro versiones | `/incorporacion` |

**Por qué seis y no uno.** Mezclarlos produce exactamente el defecto que hoy existe: un rótulo que dice «acepto las normas» sobre un payload que sólo envía `policyVersion` y `ageRuleVersion` (`incorporacion/index.tsx:90`). El usuario acepta algo que el sistema no registra. Separar los cuerpos permite que cada uno tenga su versión, su recibo y su ruta, que es la condición para que la aceptación signifique algo.

---

## §2. Precedencia entre los seis

Reglas de conflicto, en orden. Ninguna es negociable por redacción.

1. **La ley imperativa prevalece sobre los seis.** Ningún documento puede limitar un derecho que la norma conceda.
2. **`B1` fija derechos y obligaciones.** `B3` es anexo de conducta de `B1`: puede añadir prohibiciones, **no** puede reducir derechos ni eximir de responsabilidad.
3. **`B2` no limita derechos.** Si `B1` y `B2` discrepan sobre el tratamiento de datos, se aplica la lectura **más favorable al usuario** y se corrige el documento.
4. **`B4` no es contrato.** No crea obligaciones para el usuario ni **exime a Chactivo de responsabilidad**. Esta regla existe para impedir que la guía de seguridad se convierta en una cláusula de inmunidad por la puerta de atrás.
5. **`B5` es anexo de `B2`.** Un plazo de `B5` que contradiga `B2` se corrige en `B2`, nunca al revés.
6. **`B6` no crea derechos: sólo registra.** Si un paso de `B6` no deja recibo en servidor, la aceptación **no existe**, aunque la casilla esté marcada.
7. **Ningún documento declara exención total, inmunidad ni garantía absoluta.** Ni `B1`, ni `B3`, ni `B4`. Ver §9.

---

## §3. Principios cerrados que estos documentos heredan

No se reabren. Cada fila dice de dónde viene y dónde aparece.

| PRINCIPIO | ORIGEN | DÓNDE APARECE |
|---|---|---|
| Sólo mayores de 18 años | Requisito del gate; `AuthForms.tsx:193`; `incorporacion/index.tsx:88` | `B1` §2 · `B3` §1 |
| Registro obligatorio, sin invitados | `NO_GUEST_PARTICIPATION_IN_V2`; `guest = NOT_NEEDED_V2` | `B1` §2 · `B3` §1 |
| Foto obligatoria para participar | Paso `photo` de incorporación; `onboarding.complete` exige `photoVersion` | `B1` §4 · `B2` §3 |
| Foto real ≠ visibilidad pública | Original vs derivado; `revealState = none/pending/granted/rejected` | `B1` §4 · `B2` §3 · `B3` §4 |
| Moderación humana, automatización limitada | `D-MOD-05 = A`: sólo `allow`/`review`/`block` **pre-publicación** | `B1` §11 · `B3` §7 |
| Denuncia y bloqueo |

| `safety.report`, `safety.block`, `safety.listOwnReports` | `B1` §12 · `B3` §10 |
| Apelaciones con revisor de nivel superior | `D-MOD-03 = B`: 14 días, revisor estrictamente superior, `owner` final | `B1` §11 · `B3` §9 |
| Baja de cuenta self-service | `D-ACCDEL-01 = A` | `B1` §16 · `B2` §7 |
| Ventana de cancelación de 7 días | `D-ACCDEL-02 = 7 DÍAS`, 7×24 h, calculada en servidor | `B1` §16 · `B2` §7 |
| Retención de moderación 24 / 12 meses | `D-MOD-06 = B` | `B2` §6 · `B5` |
| `legal_hold` separado y prevalente | `D-MOD-06` + contrato de moderación §10 | `B2` §6 · `B3` §11 |
| Histórico OPIN separado del live | `ARCHIVAL_HIDE ≠ REMOVE`; archivo inmutable | `B2` §3 · `B3` §11 |
| Cookies `ESSENTIAL_ONLY` | Medido: 0 cookies, 0 `localStorage`, `sessionStorage` efímero | `B2` §9 |
| Sin publicidad ni tracking de marketing en P0 | Medido: 0 SDK de analítica o publicidad | `B2` §2 y §9 |
| Inter servida desde Chactivo | `D-PRIV-01 = APPROVED` y aplicado: 0 peticiones a Google | `B2` §10 |
| Sin compraventa, pagos ni suscripciones | 15 operaciones `NOT_NEEDED_V2`, entre ellas `paidVerification` | `B1` §9 |

---

## §4. Contrato de temas de los Términos (`B1`)

Los diez bloques `A`–`J` pedidos por el gate, cada uno con el hecho que lo sostiene y el límite que no puede cruzar.

| BLOQUE | TEMA | HECHO MEDIDO QUE LO SOSTIENE | LO QUE **NO** PUEDE DECIR |
|---|---|---|---|
| `A` | Elegibilidad, capacidad, datos de cuenta, no suplantación | 18+ por atestación; cuenta con nombre visible, correo y contraseña; no hay verificación de identidad (`selfieDocument` y `paidVerification` = `NOT_NEEDED_V2`) | «Verificamos tu edad» · «Verificamos tu identidad» · «Una cuenta por persona» como garantía técnica (no hay detección de multicuenta) |
| `B` | Contenido y conducta | `safety.report` con `category` y `details`; normas V1 como fuente parcial | Que el filtro impide publicar la conducta · Que toda conducta prohibida se detecta |
| `C` | Datos de contacto y **evasión** | `details` libre; prohibiciones de la normas V1 §«Cero tolerancia» punto 3; no hay control técnico de contacto externo en el contrato | Que Chactivo impide compartir un teléfono · Que detecta toda evasión · Que la imposibilidad técnica de detectar equivale a permiso |
| `D` | Encuentros fuera de Chactivo | No existe ninguna operación de organización de encuentros ni de geolocalización (`people.list` filtra por ciudad declarada) | Inmunidad · «No nos hacemos responsables de nada» · Que Chactivo supervisa o verifica a quienes se encuentran |
| `E` | Transferencia de datos a terceros | Chat privado, requests, revelación de foto: todo ocurre en servidor | «Una vez que lo compartes, ya no es nuestro problema» (fórmula que borra obligaciones) · Que Chactivo controla lo que el tercero hace |
| `F` | Dinero y comercio | No hay marketplace, banco, pasarela ni intermediación: 0 operaciones de pago | «Somos una plataforma de pagos» o cualquier intermediación financiera · Garantizar la devolución de un dinero enviado |
| `G` | Drogas y actividad ilegal | `safety.report` permite denunciar; el contrato de moderación fija protocolo de `legal_hold` y escalado | Que se persigue penalmente · Que el sistema avisa a autoridades por sí solo |
| `H` | Moderación | 5 roles, 14 acciones, escalón por rol, apelación 14 días, `owner` final, sin SLA | Panel de moderación visible · Plazos de respuesta · «Shadow ban» · Silenciar como acción (no existe `MUTE` en las 14) |
| `I` | Limitaciones del servicio | Filtros que pueden fallar; foto ≠ verificación; disponibilidad variable | Garantía de seguridad · Garantía de compatibilidad o de intenciones · «100 % de detección» |
| `J` | Licencia de contenido | Se necesita alojar, procesar, mostrar, adaptar técnicamente y distribuir dentro del servicio | Cesión de derechos · Explotación comercial · Uso del contenido en publicidad (no hay publicidad) |

### §4.1. El párrafo de evasión (`C`), literal en el contrato

Cuatro condiciones que la redacción debe cumplir simultáneamente:

1. Chactivo **puede restringir la publicación** de teléfono, WhatsApp, Telegram, correo, redes externas, otras vías de contacto y otros datos personales.
2. La prohibición cubre **la evasión deliberada en cualquier formato**: números escritos con letras, espacios, símbolos, emojis, imágenes, códigos, sustituciones de caracteres y cualquier patrón diseñado para eludir los controles.
3. **La imposibilidad técnica de detectar una evasión no significa que esté permitida.**
4. **No se promete detección perfecta.** Ningún filtro detecta todo y el documento lo dice.

### §4.2. El bloque de encuentros (`D`), y su límite

Debe decir: Chactivo **no organiza** encuentros presenciales, **no los supervisa**, **no garantiza** identidad, conducta, intenciones ni seguridad de terceros, y **la decisión de encontrarse es voluntaria del usuario**. Debe incluir recomendaciones de seguridad y animar a denunciar conductas relacionadas con un contacto iniciado en Chactivo.

**No puede formularse como inmunidad.** La regla operativa es §2.4: `B4` y este bloque no eximen de las obligaciones que legalmente correspondan a Chactivo. Toda fórmula del tipo «no asumimos ninguna responsabilidad» queda prohibida por este contrato.

---

## §5. Inventario de datos (`B2`)

Cada categoría con los ocho campos que exige el gate. `RETENCIÓN` dice `PENDIENTE D-07` donde no hay plazo decidido: **no se inventa ninguno**.

| ID | DATA | PURPOSE | VISIBILIDAD | RETENCIÓN | ELIMINACIÓN | LEGAL_HOLD | TERCEROS | CONTROL DEL USUARIO |
|---|---|---|---|---|---|---|---|---|
| `C-01` | Cuenta y autenticación: correo, hash de contraseña, estado de sesión | Acceso, confirmación, recuperación | Sólo la persona; nunca pública (no está en `ProfileVM`) | `PENDIENTE D-07` | Vía baja self-service (7 días) | Sí, si hay caso | Backend de autenticación (ver §10) | Cambiar contraseña; cerrar sesión; baja |
| `C-02` | Perfil: nombre visible, bio, ciudad, preferencias de visibilidad | Identidad en la comunidad | `ProfileVM` = nombre, bio, ciudad, foto. **No** correo ni edad | `PENDIENTE D-07` | Con la baja; sin borrado de campo individual en el contrato | Sí | Ninguno | `profile.updateOwn`; `hiddenFromDiscovery` |
| `C-03` | Foto original | Identidad visual | Sólo visible tras concesión; entrega firmada en servidor | `PENDIENTE D-07` | **Requiere borrado de objeto** (hueco §9.3) | Sí | Almacenamiento del backend | Cambiar foto; revocar concesión |
| `C-04` | Derivados de la foto (difuminado, handle de presentación) | Mostrar sin entregar el original | Visible para la comunidad (`photo.readBlurred`) | `PENDIENTE D-07` | Igual que `C-03` | Sí | Almacenamiento del backend | Cambiar foto |
| `C-05` | Solicitudes y concesiones de revelación | Consentimiento por espectador | El dueño ve su lista; el solicitante ve su estado | `PENDIENTE D-07` | Con la baja | Sí | Ninguno | `cancelReveal`, `revokeReveal` |
| `C-06` | Chat público (salas) | Conversación abierta | Visible a quien está en la sala | `PENDIENTE D-07` | Con la baja; no hay borrado por mensaje en el contrato | Sí | Ninguno | No editar; el bloqueo filtra |
| `C-07` | Chat privado | Función principal | Sólo los dos participantes; staff **no** lo lee salvo contexto de denuncia | `PENDIENTE D-07` | Con la baja | Sí | Ninguno | Sin borrado de conversación en el contrato |
| `C-08` | Solicitudes de chat | Controlar quién escribe | Remitente y destinatario | `PENDIENTE D-07` | Con la baja | Sí | Ninguno | `requests.cancel`; `allowPrivateRequests` |
| `C-09` | Bloqueos | Seguridad personal | Sólo el usuario (y el filtrado que produce) | `PENDIENTE D-07` | Con la baja | Sí | Ninguno | `safety.block/unblock` |
| `C-10` | Denuncias, incluido el texto libre `details` | Moderación | Función de moderación; el denunciante ve su acuse; **nunca** la identidad del denunciante | **24 meses** (caso) — `D-MOD-06`; el texto libre hereda la clase del caso, `PENDIENTE` de confirmar | Con la baja, salvo `legal_hold` y salvo plazo de moderación | Sí, prevalente | Ninguno | `safety.listOwnReports` |
| `C-11` | Moderación y auditoría: casos, acciones, sanciones, apelaciones, lecturas de contexto, `audit_events` | Moderación y prueba | Staff por rol; `owner` para el original histórico | **24 m** acciones/apelaciones/sanciones/membresías · **12 m** lecturas de contexto · `legal_hold` indefinido | Purga por clase al vencer; nunca bajo hold | Sí, prevalece | Ninguno | Recibe aviso de la acción (21 eventos) y puede apelar |
| `C-12` | Aceptaciones: documento, versión, instante, origen | Prueba de consentimiento | Usuario (si `D-LEG-03` lo habilita); backend | `PENDIENTE D-07` | Con la baja, salvo deber de prueba | Sí | Ninguno | Consulta pendiente `D-LEG-03` |
| `C-13` | Notificaciones y preferencias | Avisos del producto | Sólo el usuario | `PENDIENTE D-07` | Con la baja; `markRead` no borra | Sí | Ninguno | `notificationPreferences.update` |
| `C-14` | Suscripción push | Avisos en el navegador | Sólo el usuario y el servicio de push | `PENDIENTE D-07` | No implementado (`push.*` = `NOT_IMPLEMENTED_YET`) | — | Servicio de push del navegador | `push.unsubscribe` |
| `C-15` | Presencia | «Disponibles ahora» | Oculto en el lanzamiento (`PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED`) | **No se recoge** si el panel no se muestra | N/A | — | Ninguno | N/A |
| `C-16` | OPIN live | Publicación y comentarios | Público | `PENDIENTE D-07`; OPIN `HIDDEN` al lanzar | `opin.remove` retira el contenido, **no** la huella de autoría | Sí | Ninguno | Retirar contenido |
| `C-17` | OPIN histórico (archivo) | Conservación de archivo | Público salvo `ARCHIVAL_HIDE` | `PENDIENTE D-07`; **separado** del live | **No hay borrado histórico en P0**; sólo overlay | Sí | Ninguno | Ninguno: el autor legacy no apela |
| `C-18` | Esencias | Fuera del contrato (`src/proposals/essences.ts`) | — | No hay datos | — | — | Ninguno | — |
| `C-19` | Registros del asistente | Responde dudas | Endpoint implementado y **apagado** (`G4 fail-closed`) | `PENDIENTE D-07` si se enciende | — | — | Ninguno | — |
| `C-20` | Logs técnicos | Seguridad y abuso | Staff técnico | `PENDIENTE D-07` | — | Sí | Infraestructura (ver §10) | Ninguno |
| `C-21` | Cookies y almacenamiento local | Funcionamiento de la interfaz | Sólo el navegador de la persona | Efímero: `sessionStorage` | Muere con la pestaña | — | **Ninguno** | — |
| `C-22` | «Intenciones / Momentos» | — | — | — | — | — | — | — |

### §5.1. `C-22` no existe, y decirlo es parte del contrato

El gate pidió inventariar «intenciones/Momentos». **No hay ningún dominio de intenciones ni de momentos en el contrato `2.0.0-design.2`**: no hay operación, no hay tipo, no hay campo. Lo único parecido es `intent_type` / `intent_text` / `intent_expires_at` del `baul_cards` **legacy de V1**, y la decisión registrada es que BAÚL no vuelve como producto (`D-MIG-05`), con tres preguntas residuales abiertas en aquel gate que **no** forman parte de este.

**Consecuencia:** no hay datos que inventariar ni retención que decidir. Si el producto recupera «intenciones», será **una categoría nueva** (`C-23`) con su propio plazo y su propia decisión — no una fila heredada.

### §5.2. Categorías que no se inventan

| NO EXISTE | PRUEBA | CONSECUENCIA |
|---|---|---|
| Geolocalización precisa | No hay operación de ubicación; `city` es texto libre | La privacidad no describe ubicación; la guía de seguridad advierte del riesgo de compartirla |
| Fecha de nacimiento | `models.ts` no tiene campo de edad | No se puede decir «conservamos tu fecha de nacimiento» ni «tu edad» |
| Verificación de identidad, selfie o documento | `selfieDocument`, `paidVerification` = `NOT_NEEDED_V2` | La foto **no** verifica identidad y el documento lo dice |
| Datos de pago | 0 operaciones de facturación | No hay pasarela, no hay datos de tarjeta, no hay facturas |
| Analítica, publicidad, perfilado | 0 SDK medidos | No hay categoría de datos publicitarios |
| Transferencia a Google Fonts | `D-PRIV-01` aplicado: 0 peticiones | Desaparece el único tercero identificado en el frontend |

---

## §6. Flujo de consentimiento (`B6`)

### §6.1. Secuencia canónica

```
AUTH_CONFIRMATION → AGE_ATTESTATION → TERMS_ACCEPTANCE → PRIVACY_ACCEPTANCE
→ COMMUNITY_NORMS_ACCEPTANCE → MANDATORY_PHOTO → ONBOARDING_COMPLETE → /ahora
```

| PASO | QUÉ VE LA PERSONA | QUÉ HACE | QUÉ SE REGISTRA | BLOQUEA EL SIGUIENTE |
|---|---|---|---|---|
| `AUTH_CONFIRMATION` | «Confirma tu correo» | Confirma el enlace | Estado de cuenta confirmada | Sí |
| `AGE_ATTESTATION` | «Chactivo es sólo para mayores de 18 años» + declaración | Marca la casilla de 18+ | `document_type = AGE_POLICY`, `document_version = ageRuleVersion`, `accepted_at` del servidor | Sí |
| `TERMS_ACCEPTANCE` | Enlace a `B1` **antes** de aceptar; versión visible | Marca y acepta | `TERMS` + `termsVersion` | Sí |
| `PRIVACY_ACCEPTANCE` | Enlace a `B2`; versión visible | Marca y acepta | `PRIVACY` + `privacyVersion` | Sí |
| `COMMUNITY_NORMS_ACCEPTANCE` | Enlace a `B3`; versión visible | Marca y acepta | `NORMS` + `normsVersion` | Sí |
| `MANDATORY_PHOTO` | Requisito de foto | Sube, procesa y activa | `photoVersion` | Sí |
| `ONBOARDING_COMPLETE` | «Completar incorporación» | Completa | `stage = complete` | — |

### §6.2. Reglas del flujo

1. **Sin casilla premarcada.** Ningún paso arranca marcado. El paso `AGE_ATTESTATION` de hoy ya cumple esto (`Checkbox checked={attested}` con `attested = false`).
2. **Enlace accesible antes de aceptar, y con la versión visible.** El enlace no puede llevar a un placeholder: si el documento no está publicado, **el paso no ofrece «Aceptar»** — se muestra el aviso honesto que hoy existe en `LS-08` («Las condiciones vigentes aún no están disponibles»). Aceptar sobre un placeholder es aceptar nada (`AR-04`).
3. **La versión mostrada es la versión enviada.** Hoy se incumple: el enlace dice «Revisar términos · `{policyVersion}`» y viaja también `ageRuleVersion`, que no aparece en pantalla.
4. **`accepted_at` lo genera el servidor**, no el cliente. Hoy el instante se genera en servidor pero **condicionado a un booleano del cliente**; ese matiz debe desaparecer.
5. **El servidor rechaza una versión que no sea la vigente.** Hoy no compara: guarda lo que llega (§9.5).
6. **Una aceptación deja recibo o no existe.** Si el paso no produce recibo, el paso no se marca cumplido — es lo que el frontend ya hace a propósito con las normas (`NORMS_RECORDABLE = false`, `incorporacion/index.tsx:27`).
7. **La aceptación no es implícita.** «Al continuar aceptas» queda **prohibido** como mecanismo de aceptación (ver §8, sección «Responsabilidad del usuario»).

### §6.3. Campos mínimos del recibo

Obligatorios en backend, para **cada** documento aceptado:

| CAMPO | TIPO | REGLA |
|---|---|---|
| `user_id` | identidad | De la sesión, nunca del cuerpo de la petición |
| `document_type` | enumerado | `TERMS` · `PRIVACY` · `NORMS` · `AGE_POLICY` |
| `document_version` | texto | La versión exacta mostrada **y** la vigente; si difieren, se rechaza |
| `accepted_at` | instante | Generado en servidor, hora UTC |
| `acceptance_source` | enumerado | `ONBOARDING_AGE_STEP` · `ONBOARDING_TERMS_STEP` · `ONBOARDING_PRIVACY_STEP` · `ONBOARDING_NORMS_STEP` · `REACCEPTANCE` · `SIGNUP_FORM` (este último **sólo** si lleva versión; hoy no la lleva) |

**Hallazgo que condiciona el diseño:** la casilla de `/crear-cuenta` («Tengo 18 años o más y acepto los términos y la privacidad», `AuthForms.tsx:193-197`) **no viaja al backend**. `auth.signUp` recibe sólo `{ email, password, displayName }` (`ports.ts:19`; envío en `AuthForms.tsx:159`). Es una barrera de interfaz, no una aceptación registrada. Por tanto:

- El recibo **sólo** puede emitirse en `B6`.
- La casilla de alta debe dejar de presentarse como aceptación de los términos o pasar a llevar versión. Lo resuelve el handoff de backend (`R-01`), no este documento.

---

## §7. Modelo de versiones y reaceptación

### §7.1. Versiones

| CLAVE | CUBRE | EXISTE HOY |
|---|---|---|
| `termsVersion` | `B1` | No. Hoy sólo existen `policyVersion` y `ageRuleVersion` |
| `privacyVersion` | `B2` + anexo `B5` | No, como clave propia |
| `normsVersion` | `B3` | No. **No hay clave `norms`** en `requirements`, y el código lo deja escrito: *«no invented combined key»* |
| `ageRuleVersion` | Regla de edad | Sí, viaja en `onboarding.acceptPolicyAge` |
| `acceptedAt` | Instante por documento | No, por documento |

**Decisión de modelo (fijada por este gate):** tres versiones de documento más la versión de la regla de edad. Esto **cierra** el antiguo `D-03` del packet legal, cuya recomendación era agrupar normas dentro de `policy`: el requisito actual exige que las normas tengan versión propia y recibo propio. Se registra el cambio y no se reabre.

### §7.2. Cuándo un cambio es material

Un cambio es **material** y exige nueva versión si:

1. Añade o amplía una **categoría de datos** recogidos.
2. Cambia una **finalidad** del tratamiento.
3. Añade un **destinatario o proveedor** nuevo.
4. **Amplía un plazo de conservación** o cambia el criterio de borrado.
5. **Reduce un derecho** del usuario o el alcance de una garantía del servicio.
6. Cambia el **régimen de sanciones o de apelación** en perjuicio del usuario.
7. Cambia el **requisito de edad**.

No es material: corrección de erratas, formato, maquetación, enlaces internos, o un cambio de contacto que no altere derechos ni tratamiento. Un cambio no material se registra en el historial de versiones, pero no obliga a reaceptar.

### §7.3. Efecto de un cambio material

| DOCUMENTO | EFECTO |
|---|---|
| `B1` Términos | **Reaceptación obligatoria** antes de seguir usando el servicio |
| `B3` Normas | **Reaceptación obligatoria** |
| `B2` Privacidad | Notificación destacada; reaceptación **sólo** cuando el consentimiento sea la base del tratamiento afectado o el cambio altere un derecho |
| `B4` Seguridad | Actualización sin reaceptación; se indica la fecha |
| `B5` Retención | Ligado a `B2`: se notifica con la política |

**Reglas de efecto:**

1. **Nada es retroactivo.** La versión nueva rige desde su fecha de entrada en vigor; lo hecho bajo la anterior se juzga por la anterior, salvo que la nueva sea más favorable.
2. **Preaviso antes de la entrada en vigor.** El plazo exacto de preaviso es una decisión jurídica `[[LEGAL_REVIEW: plazo de preaviso]]`; lo que este contrato fija es que **el aviso precede al efecto**.
3. **La versión anterior se archiva** y sigue siendo consultable.
4. **Una reaceptación no se puede simular:** mismo recibo, misma validación de versión vigente, misma prohibición de casilla premarcada.
5. **No se implementa en este gate.**

---

## §8. Auditoría del texto heredado «Blindaje de comunidad Chactivo» (2026-04-12)

Fuente: `v2-integration/approved/src/v2/preserved-content.ts:531-591`, servido hoy en `/normas-comunidad`. **No es el texto vigente.** Es un documento escrito para V1, con un número de versión propio y sin recibo asociado, y sigue publicado en el frontend canónico: quien busque las normas encuentra a la vez una ruta vacía (`/legal/normas`) y este texto.

| # | SECCIÓN / FRAGMENTO | TEXTO HEREDADO (resumen) | CLASIFICACIÓN | MOTIVO |
|---|---|---|---|---|
| `LN-00` | `intro` | «Este documento establece el blindaje base de comunidad…» | **REWRITE** | «Blindaje» promete una protección que el producto no puede garantizar. Se sustituye por una descripción de lo que el documento sí hace |
| `LN-01` | `policy.summary` | «Chactivo es solo para mayores de 18 años. Protegemos a la comunidad frente a…» | **REWRITE** | Se conserva el 18+; «protegemos» se reescribe como obligaciones concretas, no como resultado garantizado |
| `LN-02` | `privacyNotice` | «Solo la usamos para verificar mayoría de edad…» | **REMOVE** | **Es falso en V2**: no se verifica nada, se atesta (§3.1 del brief legal). No puede sobrevivir ni como aviso |
| `LN-03` | «Acceso solo para adultos» · punto 1 | «reservado exclusivamente para personas de 18 años o más» | **REUSABLE** | Coincide con el requisito cerrado |
| `LN-04` | «Acceso solo para adultos» · punto 2 | «Cualquier declaración de minoría de edad, grooming o facilitación… activa remoción inmediata y escalamiento interno» | **REWRITE** | Promete «remoción inmediata» automática; `D-MOD-05 = A` prohíbe actuar automáticamente sobre contenido publicado y no hay proceso de menores cerrado (`D-LEG-04`) |
| `LN-05` | «Cero tolerancia» · punto 1 | odio, amenazas, acoso, coerción, extorsión, violencia | **REUSABLE** | Prohibiciones correctas y compatibles con las 14 acciones aprobadas |
| `LN-06` | «Cero tolerancia» · punto 2 | «Se prohíbe promocionar, coordinar o facilitar drogas… o actividad delictiva» | **REWRITE** | Hay que separar la conversación sobre experiencias o salud de la promoción y comercialización, tal como exige el gate |
| `LN-07` | «Cero tolerancia» · punto 3 | «Se prohíbe compartir datos personales o empujar a otros a canales externos con fines abusivos» | **REWRITE** | El núcleo sirve, pero falta el párrafo de evasión (§4.1), que es el que hace la norma aplicable a los formatos disfrazados |
| `LN-08` | «Moderación y medidas» · punto 1 | «puede eliminar contenido, **silenciar**, suspender o cerrar cuentas» | **REWRITE** | «Silenciar» (mute) **no existe** entre las 14 acciones aprobadas. Se sustituye por `HIDE`, `REMOVE`, `RESTRICT`, `SUSPEND`, `BAN` con su escalón por rol |
| `LN-09` | «Moderación y medidas» · punto 2 | «puede preservar evidencia… colaborar con autoridades cuando corresponda conforme a la ley» | **REUSABLE** | El hedge «puede» + «conforme a la ley» es correcto y coherente con `legal_hold`. Se le añade el nombre del mecanismo |
| `LN-10` | «Responsabilidad del usuario» · punto 1 | «Cada usuario es responsable de la veracidad de la información…» | **REUSABLE** | Obligación razonable y verdadera |
| `LN-11` | «Responsabilidad del usuario» · punto 2 | «**Al continuar en Chactivo, aceptas** estas normas…» | **REMOVE** | Aceptación implícita por uso: prohibida por `AR-06` y por §6.2.7. Se sustituye por aceptación explícita con recibo |
| `LN-12` | «Resumen operativo» · categorías de alto riesgo | menores, grooming, odio, amenazas, coerción, extorsión, drogas, ilegal | **REUSABLE** | Sirve como lista de priorización; coincide con `P0_CRITICAL` del contrato de moderación |
| `LN-13` | «Resumen operativo» · remoción | «puede remover contenido, limitar funciones, silenciar, suspender o cerrar» | **REWRITE** | Misma corrección que `LN-08`; además «limitar funciones» debe nombrarse como `RESTRICT` con su alcance |
| `LN-14` | «Resumen operativo» · cierre | «La seguridad de la comunidad no es negociable. Al continuar… aceptas» | **REMOVE** | Eslogan sin contenido operativo **y** segunda aceptación implícita |
| `LN-15` | Cabecera de versión `2026-04-12` | — | **REMOVE** | No puede presentarse como versión vigente de `B3`; la versión de `B3` empieza en su propia serie |

**Recuento de la auditoría:** 15 fragmentos → **4 `REUSABLE`**, **6 `REWRITE`**, **4 `REMOVE`**, **1 `LEGAL_REVIEW_REQUIRED`** (el 18+ y su consecuencia ante un menor detectado, que depende de `D-LEG-04`).

**Riesgo vivo que este gate no resuelve:** `/normas-comunidad` sigue sirviendo el texto V1 en el frontend canónico mientras `/legal/normas` está vacía. La decisión de autoridad de ruta (`D-02`) está abierta y **hasta entonces el usuario puede leer como vigente un documento que no lo es**. Se eleva; no se publica ni se retira nada desde aquí.

---

## §9. Fronteras de honestidad: lo que ningún documento puede afirmar

Cada fila es una frase prohibida y el hecho medido que la contradice. Es la parte del contrato que impide que la primera redacción herede una mentira.

| # | FRASE PROHIBIDA | HECHO QUE LA CONTRADICE |
|---|---|---|
| `9.1` | «Verificamos tu edad» / «comprobamos que eres mayor de edad» | Sólo hay atestación (`ageAttestation: boolean`). No hay verificación en ninguna capa |
| `9.2` | «Verificamos tu identidad» / «cuentas verificadas» | `selfieDocument` y `paidVerification` = `NOT_NEEDED_V2`. La foto es de perfil, no un documento |
| `9.3` | «Al borrar tu cuenta se elimina tu foto» | **Hoy sería falso**: no hay trigger ni procedimiento que borre objetos de almacenamiento al eliminar la cuenta; la fila desaparece y la imagen sobrevive. Sólo se podrá escribir cuando `R-09` esté implementado y medido |
| `9.4` | «No guardamos tu edad» | El contrato V2 no la guarda, pero el sustrato vivo de QA tiene edad numérica. La frase exige que el backend confirme qué se conserva (`D-01` abierta) |
| `9.5` | «La aceptación corresponde a la versión vigente» | Hoy no hay comparación de versión; se guarda lo que envía el cliente, truncado |
| `9.6` | «Ningún contenido prohibido llega a publicarse» / «detectamos todo» | El clasificador sólo actúa pre-publicación y puede fallar; el documento debe decir que un filtro puede no detectar |
| `9.7` | «Tu foto original nunca sale del servidor» / «nadie puede guardarla» | Se puede afirmar que **no se entrega sin concesión** (certificado en QA). No se puede afirmar nada sobre una copia ya descargada |
| `9.8` | «Revocar impide que la vea» | Revocar impide el acceso **futuro**; no recupera lo ya descargado ni lo ya visto |
| `9.9` | «No nos hacemos responsables de nada» / «inmunidad» | Prohibido por §2.4 y §4.2 |
| `9.10` | «Respondemos en 24 h» o cualquier SLA | El contrato de moderación no fija SLA y ninguna pantalla lo promete |
| `9.11` | «Usamos analítica» o «usamos cookies de terceros» | 0 cookies, 0 `localStorage`, 0 SDK. Declararlo sería declarar un tratamiento inexistente |
| `9.12` | «Puedes descargar todos tus datos» | No existe operación de exportación (`deviceSessions`, exportación y portabilidad no están en el contrato) |
| `9.13` | «Al continuar aceptas» | Aceptación implícita prohibida (§6.2.7) |
| `9.14` | «Histórico eliminado» | `ARCHIVAL_HIDE` oculta y conserva; no existe borrado histórico en P0 |

---

## §10. Frontera de la revisión jurídica

`LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES`. Este contrato **no** sustituye a un abogado. Lo que exige revisión profesional explícita:

| `LR-xx` | MATERIA | POR QUÉ |
|---|---|---|
| `LR-01` | Sujeto responsable, forma jurídica y contacto | Sin sujeto no hay documento (`OI-01`) |
| `LR-02` | Base jurídica de cada tratamiento | Es una calificación jurídica, no una decisión de producto |
| `LR-03` | Plazos de conservación | El plazo es el núcleo de la minimización y tiene consecuencias fiscales y probatorias (`D-07`) |
| `LR-04` | Cláusula de encuentros fuera de plataforma | Es donde una redacción mal hecha se convierte en exención de responsabilidad (§4.2) |
| `LR-05` | Licencia de contenido | Amplitud de derechos sobre contenido del usuario (`D-LEG-01`) |
| `LR-06` | Ley aplicable y resolución de conflictos | `D-LEG-02`; depende de la jurisdicción del responsable |
| `LR-07` | Menores: detección y tratamiento de la cuenta | `D-LEG-04`; materia especialmente sensible |
| `LR-08` | Ejercicio de derechos y canal de contacto | Sin buzón operativo no hay derecho ejercitable (`OI-03`) |
| `LR-09` | Encargados y transferencias internacionales | Sólo con la lista real y la región (`OI-02`). **No se inventa ningún proveedor** |
| `LR-10` | Preaviso de cambios materiales | Plazo no fijado aquí (§7.3) |
| `LR-11` | Comunicación a autoridades | El contrato de moderación prohíbe que el sistema lo haga por iniciativa propia; la política legal la decide el responsable |

---

## §11. Trazabilidad: qué está cerrado y qué no

| FUENTE | QUÉ APORTA | ESTADO EN ESTE GATE |
|---|---|---|
| `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1` | 16 temas `LT-*`, 11 excluidos `LX-*`, 23 categorías `DM-*` | Absorbido; sus excluidos siguen excluidos |
| `V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1` | `D-01…D-10`, `OI-01…OI-03`, `BC-01…BC-12` | `D-03`, `D-04`, `D-05`, `D-06`, `D-09`, `D-10` **cerradas** por decisiones posteriores o por este gate; `D-01`, `D-02`, `D-07` siguen abiertas |
| `V2_PUBLIC_LAUNCH_LEGAL_BACKEND_CONFIRMATION_HANDOFF_R1` | Correcciones 01–03 (edad numérica, escalera, bucket público) | Superadas por la medición viva: `avatars` **no existe** en ningún backend; la escalera quedó sustituida por el contrato de moderación |
| `V2_MODERATION_SUPERVISOR_STAFF_*` | 5 roles, 14 acciones, apelación, retención 24/12 | Integrado en `B1` §11 y `B3` §7–§9. **No se inventa ninguna facultad nueva** |
| `V2_COOKIES_RETENTION_ACCOUNT_DELETION_*` | `ESSENTIAL_ONLY`, matriz de 13 clases, `D-ACCDEL-01/02` | Integrado en `B2` §6, §7, §9 |
| `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1` | 7 días, 4 operaciones, `D-PRIV-01` | Integrado; el frontend sigue fail-closed |
| `V2_P0_PHOTO_PRIVACY_REVEAL_QA_*` | Original privado, entrega firmada en servidor, 53/53 | Sostiene `B1` §4 y `B2` §3 |
| `V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1` | Producción sin sustrato V2; Storage sobrevive al borrado | Sostiene §9.3 y el handoff |

---

## §12. Recuento

```
CUERPOS_SEPARADOS                        = 6
REGLAS_DE_PRECEDENCIA                    = 7
PRINCIPIOS_CERRADOS_HEREDADOS            = 17
BLOQUES_DE_TERMINOS_A_J                  = 10
CATEGORIAS_DE_DATOS_INVENTARIADAS        = 22   (C-01..C-22)
  · con plazo decidido                   = 1    (C-10/C-11, D-MOD-06)
  · pendientes de D-07                   = 17
  · no recogidas / inexistentes          = 4    (C-15, C-18, C-19, C-22)
CATEGORIAS_QUE_SE_DECLARAN_INEXISTENTES  = 6    (§5.2)
PASOS_DEL_FLUJO_DE_CONSENTIMIENTO        = 8
CAMPOS_MINIMOS_DEL_RECIBO                = 5
VERSIONES_DE_DOCUMENTO                   = 3    (terms, privacy, norms) + ageRuleVersion
DISPARADORES_DE_CAMBIO_MATERIAL          = 7
FRAGMENTOS_HEREDADOS_AUDITADOS           = 15
  · REUSABLE                             = 4
  · REWRITE                              = 6
  · REMOVE                               = 4
  · LEGAL_REVIEW_REQUIRED                = 1
FRASES_PROHIBIDAS_ENUMERADAS             = 14   (§9)
MATERIAS_DE_REVISION_JURIDICA            = 11   (LR-01..LR-11)

DECISIONES_CERRADAS_EN_ESTE_GATE         = 1    (D-03: tres versiones propias)
DECISIONES_ABIERTAS_ELEVADAS             = 7    (ver packet)
OWNER_INPUTS_PENDIENTES                  = 3    (OI-01, OI-02, OI-03)

SQL_EXECUTED        = NO
BACKEND_CHANGED     = NO
PRODUCTION_CHANGED  = NO
DEPLOY              = NO
LEGAL_TEXT_PUBLISHED = NO
OPIN / ESENCIAS     = HIDDEN
```

---

## Veredicto

`V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_READY_FOR_OWNER_REVIEW`

Los seis cuerpos quedan separados, con precedencia explícita, con un inventario de 22 categorías del que se declaran inexistentes seis que el producto no tiene, con un flujo de consentimiento de ocho pasos que no puede emitir recibo sobre un placeholder, con un modelo de tres versiones y siete disparadores de cambio material, con la auditoría de los 15 fragmentos heredados —cuatro reutilizables, seis a reescribir, cuatro a eliminar y uno que exige revisión jurídica— y con catorce frases prohibidas que hoy serían falsas si alguien las copiara del texto de V1.

**Sin SQL, sin mutación de backend, sin Producción, sin deploy y sin publicar ningún texto legal.** Ningún draft es asesoría jurídica final.

**Después: detenerse.**
