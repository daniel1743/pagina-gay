# V2_LEGAL_PACKAGE_CONSOLIDATED_R1

**Consolidado de los siete entregables del gate `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`.**

**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1`
**Contrato de referencia:** `2.0.0-design.2` · `r7-design2-20261022.1`

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
TODO EL TEXTO DE LOS CUATRO DRAFTS ES LEGAL_LANGUAGE_DRAFT
NO ES ASESORÍA JURÍDICA · NO SE PUBLICA
SQL_EXECUTED = 0 · BACKEND_CHANGED = 0 · PRODUCTION_CHANGED = 0 · DEPLOY = 0
```

---

## Índice de los siete documentos

| # | Documento | Cuerpo |
|---|---|---|
| 1 | `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1.md` | Contrato de producto (gobierna todo) |
| 2 | `V2_TERMS_OF_USE_DRAFT_R1.md` | `B1` Términos y Condiciones |
| 3 | `V2_PRIVACY_POLICY_DRAFT_R1.md` | `B2` Privacidad + `B5` Retención |
| 4 | `V2_COMMUNITY_NORMS_DRAFT_R1.md` | `B3` Normas de Comunidad |
| 5 | `V2_SAFETY_OFF_PLATFORM_DRAFT_R1.md` | `B4` Seguridad (no es contrato) |
| 6 | `V2_LEGAL_OWNER_DECISION_PACKET_R1.md` | 7 decisiones abiertas |
| 7 | `V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R1.md` | 16 requisitos de backend |

---



<!-- ===== DOCUMENTO 1 de 7: V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1.md ===== -->

---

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


<!-- ===== DOCUMENTO 2 de 7: V2_TERMS_OF_USE_DRAFT_R1.md ===== -->

---

# V2_TERMS_OF_USE_DRAFT_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Cuerpo:** `B1` — Términos y Condiciones
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Versión de este draft:** `terms-draft-0.1` (no publicable)

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
TODO EL TEXTO DE ESTE DOCUMENTO ES LEGAL_LANGUAGE_DRAFT
NO ES ASESORÍA JURÍDICA
NO SE PUBLICA
```

## Cómo leer este draft

Cada sección lleva dos etiquetas:

- **`PRODUCT_POLICY_APPROVED`** — la decisión de producto está cerrada y este draft la refleja.
- **`PRODUCT_POLICY_PENDING`** — la decisión de producto está abierta; el texto es provisional y **puede cambiar**.
- **`LEGAL_LANGUAGE_DRAFT`** — la redacción es un borrador. **Aplica a todo el documento.**

Los marcadores `[[LEGAL_REVIEW: …]]` señalan lo que un profesional del derecho debe revisar o escribir. Los marcadores `[[PPD D-xx]]` señalan una decisión de producto pendiente.

**Nada de este texto está publicado.** `/legal/terminos` sigue sirviendo «Texto vigente en preparación».

---

## §1. Quiénes somos y qué es Chactivo

`PRODUCT_POLICY_PENDING` · `LEGAL_LANGUAGE_DRAFT`

Chactivo es un servicio en línea para que personas adultas conversen, se conozcan y compartan espacios de conversación.

**Este apartado no puede redactarse todavía.** Falta el sujeto responsable: denominación, forma jurídica, domicilio, identificación fiscal y canal de contacto operativo. `[[PPD OI-01]]` `[[PPD OI-03]]` `[[LEGAL_REVIEW: identificación completa del prestador de servicios]]`

> `[[PENDIENTE OI-01]]` Sujeto responsable, no aportado.
> `[[PENDIENTE OI-03]]` Canal de contacto publicable, bloqueado por `D-SUP-02` (no se publica un correo hasta verificar el buzón).
>
> Sin estas dos, el documento no puede publicarse aunque todo lo demás esté aprobado. Unos términos sin sujeto identificado no identifican a nadie.

---

## §2. Requisitos para usar Chactivo

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

Para usar Chactivo necesitas:

**2.1. Tener 18 años o más.** El servicio está reservado exclusivamente a personas mayores de edad. Al registrarte declaras que cumples este requisito.

**2.2. Tener capacidad para obligarte** por estas condiciones. `[[LEGAL_REVIEW: capacidad y representación legal]]`

**2.3. Crear una cuenta con datos veraces.** Necesitamos un nombre visible, un correo electrónico al que tengas acceso y una contraseña. Respondes de la exactitud de esos datos y de mantenerlos al día.

**2.4. No suplantar a nadie.** No puedes hacerte pasar por otra persona, usar su nombre, su foto o su identidad, ni hacerte pasar por Chactivo o por su personal.

**2.5. Aceptar estos términos, la política de privacidad y las normas de comunidad**, cada uno por separado, con constancia registrada de la versión que aceptaste.

**2.6. Tener una foto de perfil.** Es obligatoria para participar. `[[LEGAL_REVIEW: obligatoriedad de la imagen y base jurídica de su tratamiento]]`

**2.7. No hay acceso como invitado.** No existe uso del servicio sin cuenta: no hay chat para visitantes ni participación anónima.

**Lo que estas condiciones no hacen.** Declarar tu edad **no** es un mecanismo de verificación: Chactivo no comprueba documentación, no verifica identidad y no dispone de un sistema de verificación por selfie o documento. La foto de perfil es una imagen de presentación, no una acreditación de identidad.

**Lo que Chactivo no garantiza.** Chactivo no garantiza que ninguna persona declare su edad con exactitud, ni que la información de un perfil sea verdadera, ni que no existan cuentas múltiples.

---

## §3. Tu cuenta

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**3.1. Eres responsable de tu cuenta y de tu contraseña.** No compartas tus credenciales y avísanos si crees que alguien ha accedido a tu cuenta. `[[PPD OI-03]]` `[[LEGAL_REVIEW: canal de notificación de incidentes de cuenta]]`

**3.2. Cada cuenta es personal.** `[[LEGAL_REVIEW: prohibición de cesión de cuenta y consecuencias]]`

**3.3. Podemos pedirte que confirmes tu correo.** La cuenta no está plenamente activa hasta que confirmes la dirección.

**3.4. Podemos suspender o cerrar cuentas** en los supuestos y con los límites del §11 y de las Normas de Comunidad.

---

## §4. Tu foto y quién puede verla

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**4.1. La foto es obligatoria y real.** Debe ser una imagen tuya y actual. No puedes usar imágenes de otras personas, imágenes generadas para simular ser otra persona, ni imágenes que infrinjan derechos de terceros. `[[LEGAL_REVIEW: exigencia de imagen real y consecuencias de su incumplimiento]]`

**4.2. Que subas una foto no significa que sea pública en su versión original.** Chactivo guarda la imagen original de forma privada y genera una versión difuminada para mostrar en la comunidad.

**4.3. La imagen original sólo se muestra a quien tú autorices.** Otra persona solicita verla; tú decides si concedes, y puedes retirar la autorización cuando quieras. La entrega de la imagen original se hace desde nuestros servidores y sólo cuando existe autorización.

**4.4. Lo que la autorización no puede hacer.** Una vez que alguien ha visto tu imagen, o si ha podido guardar una copia mientras estaba autorizada, Chactivo no puede recuperar lo que esa persona ya tiene. Retirar la autorización impide el acceso **posterior**; no borra lo que ya ocurrió. `[[LEGAL_REVIEW: alcance de la eficacia de la revocación frente a terceros]]`

**4.5. No podemos garantizar que nadie haga capturas de pantalla.** Ninguna plataforma puede impedirlo y no prometemos lo contrario.

**4.6. La foto no verifica tu identidad.** Es una imagen de perfil. Chactivo no comprueba que corresponda a una persona real mediante documento ni reconocimiento.

---

## §5. Tu contenido

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**5.1. El contenido que publicas es tuyo.** Conservas la titularidad de lo que escribes y de las imágenes que subes.

**5.2. Nos autorizas a usarlo para que el servicio funcione.** Al publicar contenido concedes a Chactivo una autorización **no exclusiva**, **gratuita**, **limitada a lo necesario para operar el servicio** y por el tiempo en que el contenido esté publicado o sea necesario para las finalidades descritas en la política de privacidad. Esta autorización permite: alojar el contenido, procesarlo técnicamente, mostrarlo a las personas que corresponda, adaptarlo técnicamente (por ejemplo, generar la versión difuminada de una imagen o adaptar el formato) y distribuirlo **dentro** del servicio.

**5.3. Lo que esta autorización no permite.** No permite vender tu contenido, usarlo en publicidad, cederlo a terceros con fines propios ni explotarlo comercialmente. `[[PPD D-LEG-01]]` La amplitud exacta de esta autorización es una decisión abierta. `[[LEGAL_REVIEW: licencia de contenido, su alcance y su duración]]`

**5.4. Respondes de lo que publicas.** Garantizas que tienes derecho a publicarlo y que no infringe derechos de terceros.

**5.5. Podemos retirar contenido** en los supuestos del §11 y de las Normas de Comunidad. Retirar contenido no elimina automáticamente la constancia de la moderación correspondiente.

---

## §6. Conducta prohibida

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

Está prohibido, con carácter general:

**6.1. Acoso, amenazas y coacción.** Incluye intimidación, hostigamiento persistente, extorsión, chantaje y cualquier presión para obtener algo de otra persona.

**6.2. Odio y discriminación.** Incluye atacar a personas o grupos por su orientación sexual, identidad o expresión de género, sexo, origen, etnia, religión, discapacidad, edad o cualquier otra condición protegida.

**6.3. Violencia.** Incluye amenazar con violencia, celebrarla, incitarla o compartir contenido que la muestre con esa finalidad.

**6.4. Exposición de datos personales de otras personas (doxxing).** Incluye publicar, sin autorización, el nombre real, la dirección, el teléfono, el lugar de trabajo, las redes sociales, imágenes íntimas o cualquier dato que permita localizar o identificar a alguien.

**6.5. Suplantación de identidad.** Incluye hacerse pasar por otra persona o por el personal de Chactivo.

**6.6. Fraude y estafa.** Incluye engañar para obtener dinero, datos, imágenes o cualquier beneficio.

**6.7. Spam y manipulación.** Incluye publicidad no solicitada, envío masivo, creación de cuentas para eludir una sanción, y automatización para inflar la actividad.

**6.8. Contenido ilegal.** Incluye cualquier contenido cuya difusión sea ilícita.

**6.9. Explotación y abuso de personas.** Incluye cualquier conducta que sexualice, cosifique o exponga a menores, y cualquier forma de trata o explotación.

**6.10. Las conductas detalladas en las Normas de Comunidad**, que forman parte de estas condiciones.

Estas prohibiciones no son una lista cerrada. Las Normas de Comunidad desarrollan cada una.

---

## §7. Datos de contacto y evasión de controles

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**7.1. Podemos restringir la publicación de datos de contacto.** Chactivo puede limitar o impedir la publicación de números de teléfono, cuentas de WhatsApp, Telegram u otras aplicaciones de mensajería, direcciones de correo electrónico, enlaces a redes sociales externas, otras vías de contacto y otros datos personales, propios o de terceros.

**7.2. La prohibición cubre la evasión deliberada.** No está permitido escribir datos de contacto de forma que intente eludir estos controles. Eso incluye, sin limitarse a: números escritos con letras en lugar de cifras, con espacios, puntos, guiones o símbolos intercalados, con emojis, mediante imágenes o capturas que contengan el dato, mediante códigos o referencias que remitan a él, mediante sustituciones de caracteres, y **en cualquier otro formato diseñado para evadir los controles del servicio**.

**7.3. Que no lo detectemos no lo convierte en permitido.** La imposibilidad técnica de detectar una evasión **no significa que esté permitida**. La obligación existe aunque ningún control la detecte.

**7.4. No prometemos detección perfecta.** Chactivo no garantiza que sus controles detecten todas las formas de evasión, ni en el momento de publicar ni después. Que un contenido permanezca visible no significa que esté autorizado.

**7.5. Puedes denunciarlo.** Si alguien intenta llevarte a un canal externo de forma abusiva, fraudulenta o insistente, puedes denunciarlo desde el propio servicio.

---

## §8. Encuentros fuera de Chactivo

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**8.1. Chactivo no organiza ni supervisa encuentros presenciales.** El servicio permite conversar; no convoca, no planifica, no coordina, no acompaña ni supervisa encuentros entre personas.

**8.2. Chactivo no garantiza la identidad, la conducta, las intenciones ni la seguridad de ninguna persona.** No verificamos identidad, no comprobamos antecedentes, no evaluamos intenciones y no podemos saber cómo se comportará alguien.

**8.3. La decisión de encontrarte con alguien es tuya y es voluntaria.** Nadie de Chactivo te pedirá que lo hagas. Si decides hacerlo, lo haces por tu propia decisión.

**8.4. Recomendaciones.** Recomendamos quedar en lugares públicos, avisar a alguien de confianza de dónde estarás, no depender de la otra persona para el transporte, mantener tu propio medio de volver, no compartir tu dirección ni tu ubicación exacta antes de conocer a alguien, y desconfiar de quien presione para cambiar el plan, aislarte o ir a un lugar privado. Consulta la guía de seguridad del servicio.

**8.5. Denuncia.** Si una persona que conociste en Chactivo te presiona, te amenaza o se comporta de forma abusiva, puedes denunciarlo en el servicio, incluso si la conducta ocurrió fuera de la plataforma.

**8.6. Lo que este apartado es y lo que no es.** Este apartado describe cómo funciona el servicio y qué recomendamos. **No es una exención de las obligaciones que legalmente correspondan a Chactivo**, ni una renuncia a derechos que te correspondan. `[[LEGAL_REVIEW: redacción de la cláusula de encuentros fuera de plataforma y su eficacia]]` Este punto es la materia más sensible de todo el documento: es donde una redacción descuidada se convierte en una exención de responsabilidad. `[[PPD D-LEG-02]]`

---

## §9. Dinero, compras y servicios de terceros

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**9.1. Chactivo no es un mercado, ni un banco, ni una entidad de pago, ni un servicio financiero, ni un intermediario financiero, ni un servicio de compraventa.** No se realizan pagos a través del servicio, no se procesan datos de tarjeta y no se ofrecen productos ni servicios a la venta dentro de Chactivo.

**9.2. No envíes dinero a alguien que sólo conociste en Chactivo.** Chactivo no puede recuperar un dinero que hayas enviado por otro medio, no puede intervenir en una transferencia y no puede garantizar la devolución.

**9.3. Prohibido.** No puedes usar Chactivo para solicitar dinero de forma fraudulenta, para estafar, para proponer inversiones engañosas, para vender productos o servicios ilícitos, ni para cualquier operación comercial o financiera entre personas.

**9.4. Si alguien te pide dinero**, desconfía aunque la conversación parezca prolongada y de confianza: es un patrón habitual de fraude. Denúncialo.

**9.5. Servicios de terceros.** Si otra persona te remite a un servicio externo, ese servicio se rige por sus propias condiciones. Chactivo no responde de su funcionamiento. `[[LEGAL_REVIEW: responsabilidad por servicios de terceros a los que remite un usuario]]`

---

## §10. Drogas y actividad ilegal

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**10.1. Prohibido.** No puedes promocionar, ofrecer, solicitar, comprar, vender, distribuir ni facilitar drogas ilegales, sustancias prohibidas, armas, documentos falsificados ni ninguna otra actividad delictiva.

**10.2. Lo que sí está permitido.** Puedes conversar sobre experiencias personales, sobre salud, sobre reducción de riesgos o sobre información pública relacionada con estos temas. La diferencia es concreta: **hablar de un tema no es ofrecer, vender, facilitar ni promocionar**. `[[LEGAL_REVIEW: distinción entre conversación y promoción en materia de sustancias]]`

**10.3. Cuando la conversación se convierte en oferta.** Si una conversación pasa de hablar del tema a ofrecer, coordinar o facilitar el acceso a una sustancia o actividad ilegal, deja de estar permitida.

**10.4. Moderación.** Chactivo puede actuar sobre el contenido en los términos del §11, con las medidas disponibles.

**10.5. Lo que Chactivo no hace por sí solo.** El servicio no presenta denuncias ni comunica hechos a autoridades de forma automática. Cuando exista una obligación legal de hacerlo, corresponde al responsable del servicio, no al sistema, y se rige por la política aplicable. `[[LEGAL_REVIEW: régimen de comunicación a autoridades y su alcance]]` `[[PPD LR-11]]`

---

## §11. Moderación: qué podemos hacer y cómo

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

Esta sección refleja el contrato de moderación aprobado. **No añade facultades que el producto no tenga y no debe ampliarse sin una decisión nueva.**

**11.1. Quién modera.** La moderación la realiza el equipo humano con distintos niveles de responsabilidad. Existe un reparto de funciones entre quien atiende, quien revisa y quien decide en última instancia. El sistema puede clasificar contenido de forma automática **antes de que se publique**, y únicamente puede permitir, marcar para revisión o impedir la publicación. `[[LEGAL_REVIEW: descripción del sistema de moderación y de las garantías del usuario]]`

**11.2. Medidas disponibles.** Según la gravedad y la reincidencia, Chactivo puede:

| MEDIDA | QUÉ HACE |
|---|---|
| Avisar | Notificar a la persona que su conducta infringe las normas |
| Ocultar contenido | Dejar de mostrarlo al público sin eliminarlo |
| Retirar contenido | Eliminarlo de la vista del servicio |
| Cerrar una discusión | Impedir nuevas respuestas en un hilo |
| Restringir | Limitar el uso de determinadas funciones durante un periodo |
| Suspender la cuenta | Impedir el acceso temporalmente |
| Cerrar la cuenta | Impedir el acceso de forma definitiva |
| Ocultar contenido de archivo | Dejar de mostrar contenido histórico sin alterarlo |

**11.3. Lo que no hacemos.** No aplicamos medidas ocultas que la persona afectada no pueda conocer. No existe una modalidad de silenciamiento invisible: si limitamos tu cuenta, lo sabes y puedes reclamarlo. `[[LEGAL_REVIEW: transparencia de las medidas de moderación]]`

**11.4. No hay plazos de respuesta garantizados.** Chactivo no promete un tiempo máximo de respuesta a una denuncia ni a una reclamación. Procuramos atender con la mayor diligencia posible, pero no ofrecemos un compromiso de plazo. `[[LEGAL_REVIEW: ausencia de compromiso de plazo y su efecto]]`

**11.5. Cómo se decide.** Las medidas se adoptan por quien tiene competencia para ellas según su gravedad, y las más graves requieren un nivel superior. `[[LEGAL_REVIEW: descripción del escalonamiento sin revelar la estructura interna]]`

**11.6. Preservación de evidencia.** Cuando sea necesario para atender una denuncia, una reclamación o un requerimiento legal, Chactivo puede conservar el contenido y la información asociada más allá de los plazos ordinarios. Esta conservación se documenta y se limita a lo necesario para esa finalidad. `[[LEGAL_REVIEW: conservación por deber legal y probatorio]]`

**11.7. Denuncias.** Puedes denunciar perfiles, publicaciones, comentarios y mensajes desde el propio servicio. Tu identidad como denunciante no se muestra a la persona denunciada. Puedes consultar el estado de tus propias denuncias.

**11.8. Acoso entre personas.** Puedes bloquear a cualquier persona. El bloqueo impide que esa persona te contacte por las vías del servicio.

---

## §12. Reclamaciones contra una medida de moderación

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**12.1. Puedes reclamar** una medida de moderación que te afecte.

**12.2. Plazo.** Dispones de **14 días** desde que se te comunica la medida para presentar la reclamación.

**12.3. Quién revisa.** La revisa una persona con un nivel de responsabilidad **estrictamente superior** a quien adoptó la medida. Nadie revisa su propia decisión.

**12.4. Decisión final.** La reclamación se resuelve con una decisión que puede confirmar, revocar o modificar la medida. El nivel máximo de decisión del servicio resuelve en última instancia y su decisión no admite otra reclamación interna. `[[LEGAL_REVIEW: carácter definitivo de la decisión interna y vías externas de reclamación]]`

**12.5. Notificación.** Se te comunica el resultado de la reclamación.

**12.6. Reclamación fuera del servicio.** Esta vía no te impide acudir a las autoridades o a los mecanismos de resolución que la ley ponga a tu disposición. `[[LEGAL_REVIEW: derechos del usuario frente a la decisión interna]]`

---

## §13. Limitaciones del servicio

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**13.1. Los filtros pueden fallar.** Los sistemas automáticos de clasificación de contenido pueden no detectar una conducta prohibida, pueden marcarla por error y pueden comportarse de forma distinta según el idioma, el formato o el contexto. Publicar contenido que pase un filtro no significa que esté permitido.

**13.2. La moderación no detecta todo.** Ninguna moderación, humana o automática, detecta toda conducta prohibida. Chactivo no puede garantizar que no exista contenido o conducta contraria a las normas.

**13.3. La foto obligatoria no es una verificación de identidad.** Explicado en el §4.6.

**13.4. No garantizamos compatibilidad, intenciones ni comportamiento.** Chactivo no garantiza que encuentres a nadie, que una conversación resulte como esperas, ni que las intenciones de otra persona coincidan con lo que declara.

**13.5. La disponibilidad puede variar.** El servicio puede interrumpirse, cambiar o dejar de ofrecer determinadas funciones. `[[LEGAL_REVIEW: alcance de las obligaciones de disponibilidad y su modificación]]`

**13.6. Ninguna cláusula de este documento es una garantía de seguridad absoluta.** `[[LEGAL_REVIEW: límites de las limitaciones de responsabilidad admisibles]]`

**13.7. Lo que este apartado no hace.** No excluye ni limita la responsabilidad de Chactivo en los supuestos en que la ley no lo permita, ni priva al usuario de derechos que le correspondan. Las limitaciones anteriores describen el funcionamiento real del servicio; no son una renuncia a obligaciones legales. `[[LEGAL_REVIEW: validez de las limitaciones de responsabilidad conforme a la norma aplicable]]`

---

## §14. Cambios en estas condiciones

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**14.1.** Cada documento tiene su propia versión.

**14.2. Cambios que exigen que aceptes de nuevo.** Si el cambio afecta a las categorías de datos tratados, a las finalidades, a los destinatarios, a los plazos de conservación, a tus derechos, al régimen de medidas y reclamaciones, o al requisito de edad, se te pedirá que aceptes la nueva versión antes de seguir usando el servicio.

**14.3. Cambios que no lo exigen.** Las correcciones de erratas, de formato o de enlaces no obligan a una nueva aceptación; se registran en el historial de versiones.

**14.4. Aviso previo.** Te informaremos antes de que la nueva versión entre en vigor. `[[LEGAL_REVIEW: plazo de preaviso y su forma]]` `[[PPD LR-10]]`

**14.5. Nunca con efecto retroactivo.** La versión nueva rige desde su entrada en vigor. Lo ocurrido bajo una versión anterior se rige por ella, salvo que la nueva sea más favorable.

**14.6. Las versiones anteriores quedan consultables.**

---

## §15. Baja y cierre de cuenta

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**15.1. Puedes cerrar tu cuenta tú mismo**, desde el propio servicio, sin tener que pedirlo a una persona ni justificar el motivo.

**15.2. La cuenta no se cierra de inmediato.** Al solicitarlo, la cuenta queda marcada y se elimina **7 días** después de la solicitud. La fecha exacta se te muestra al pedirlo.

**15.3. Puedes cancelar la baja** durante esos 7 días, y la cuenta vuelve a su estado normal.

**15.4. Cuándo no se aplica la espera.** Si existe una conservación obligatoria por una obligación legal o por la atención de una reclamación o un procedimiento, la eliminación se pospone respecto de lo conservado obligatoriamente, y se te informa. `[[LEGAL_REVIEW: excepciones a la baja y su comunicación]]`

**15.5. Qué se elimina.** Los datos de tu cuenta, tu perfil, tu foto y sus versiones derivadas, tus conversaciones y tus solicitudes, salvo lo que deba conservarse por las razones anteriores.

**15.6. Qué ocurre con el contenido que publicaste.** `[[LEGAL_REVIEW: tratamiento del contenido publicado tras la baja]]` El tratamiento concreto del contenido público tras la baja de la cuenta depende de la política de conservación, que es una decisión abierta. `[[PPD D-07]]`

**15.7. También podemos cerrar tu cuenta** en los supuestos del §11.

**15.8. La baja no es un derecho absoluto frente a obligaciones legales.** Lo conservado por obligación legal no se conserva por decisión de Chactivo. `[[LEGAL_REVIEW: articulación entre baja y conservación obligatoria]]`

---

## §16. Ley aplicable y resolución de conflictos

`PRODUCT_POLICY_PENDING` · `LEGAL_LANGUAGE_DRAFT`

**Este apartado no puede redactarse todavía.** Depende del domicilio del responsable, que no se ha aportado. `[[PPD OI-01]]` `[[PPD D-LEG-02]]`

Lo que hay que escribir: la ley aplicable, la jurisdicción competente y qué vías de resolución existen. Debe respetar imperativamente los derechos del consumidor que la norma aplicable reconozca, incluida la posibilidad de acudir a los tribunales de su domicilio cuando proceda. `[[LEGAL_REVIEW: ley aplicable, sumisión y derechos del consumidor]]`

**Ninguna cláusula de este documento puede excluir la competencia de los tribunales que la ley determine.**

---

## §17. Disposiciones generales

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**17.1. Nulidad parcial.** Si una cláusula resultara inválida, el resto sigue vigente y la cláusula inválida se sustituye por lo que mejor se ajuste a su finalidad dentro de la ley. `[[LEGAL_REVIEW: cláusula de salvaguarda]]`

**17.2. Cesión.** `[[LEGAL_REVIEW: cesión de la posición contractual]]`

**17.3. Integridad.** Estos términos, junto con la política de privacidad y las normas de comunidad —cada uno con su versión aceptada—, forman el acuerdo entre tú y Chactivo.

**17.4. Idioma.** `[[LEGAL_REVIEW: idioma prevalente y traducciones]]`

---

## §18. Contacto

`PRODUCT_POLICY_PENDING` · `LEGAL_LANGUAGE_DRAFT`

`[[PPD OI-03]]` No se publica un canal de contacto hasta que exista un buzón verificado y operativo. Este apartado **no puede** contener un correo provisional, una dirección de ejemplo ni un formulario que no entregue a una persona.

`[[LEGAL_REVIEW: canal para el ejercicio de derechos y para consultas sobre las condiciones]]`

---

## Anexo: límites explícitos de este draft

| FRASE QUE NO APARECE Y NO PUEDE APARECER | MOTIVO |
|---|---|
| «Verificamos tu edad» | Sólo hay atestación |
| «Verificamos tu identidad» | No existe verificación |
| «Tu foto original nunca sale del servidor» / «nadie puede verla sin ti» | Sólo se puede afirmar que no se entrega sin autorización |
| «Al borrar tu cuenta se elimina todo» | El borrado de objetos de almacenamiento no está implementado |
| «Respondemos en 24 horas» | No hay ningún plazo comprometido |
| «No nos hacemos responsables de nada» | Prohibido por el contrato, §2.4 |
| «Al continuar aceptas» | Aceptación implícita prohibida |
| «Detectamos todo el contenido prohibido» | Filtros que pueden fallar |
| «Puedes descargar todos tus datos» | No existe exportación |

```
SECCIONES                 = 18
PRODUCT_POLICY_APPROVED   = 15
PRODUCT_POLICY_PENDING    = 3   (§1, §16, §18)
LEGAL_LANGUAGE_DRAFT      = 18/18
MARCADORES_LEGAL_REVIEW   = 38
DECISIONES_PRODUCTO_ABIERTAS_REFERIDAS = 3  (OI-01, OI-03, D-07) + 2 (D-LEG-01, D-LEG-02)
PUBLICADO                 = NO
```


<!-- ===== DOCUMENTO 3 de 7: V2_PRIVACY_POLICY_DRAFT_R1.md ===== -->

---

# V2_PRIVACY_POLICY_DRAFT_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Cuerpo:** `B2` — Política de Privacidad (con anexo `B5` — Retención y eliminación)
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Versión de este draft:** `privacy-draft-0.1` (no publicable)

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
TODO EL TEXTO DE ESTE DOCUMENTO ES LEGAL_LANGUAGE_DRAFT
NO ES ASESORÍA JURÍDICA
NO SE PUBLICA
```

## Cómo leer este draft

- **`PRODUCT_POLICY_APPROVED`** — la decisión de producto está cerrada.
- **`PRODUCT_POLICY_PENDING`** — decisión abierta; el texto es provisional.
- **`LEGAL_LANGUAGE_DRAFT`** — **aplica a todo el documento.**
- `[[LEGAL_REVIEW: …]]` — revisión profesional necesaria.
- `[[PPD D-xx · OI-xx]]` — decisión pendiente.

**Regla que gobierna este documento: no se describe ningún tratamiento que no exista.** Tampoco se omite ninguno que sí exista. Las 22 categorías del contrato se recorren una a una, incluidas las que resultan inexistentes.

---

## §1. Quién trata tus datos

`PRODUCT_POLICY_PENDING` · `LEGAL_LANGUAGE_DRAFT`

**Este apartado no puede redactarse todavía.** Faltan el responsable del tratamiento con su identificación completa, su domicilio, su identificación fiscal y un canal de contacto operativo. `[[PPD OI-01]]` `[[PPD OI-03]]` `[[LEGAL_REVIEW: identificación del responsable del tratamiento]]`

> Sin sujeto identificado no hay política de privacidad: no hay a quién dirigir un derecho.

---

## §2. Resumen: qué tratamos y qué no

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**Lo que sí.** Tratamos los datos necesarios para crear tu cuenta, mostrarte una foto de perfil, permitirte conversar, moderar la comunidad, atender denuncias y reclamaciones, y cumplir obligaciones legales.

**Lo que no hacemos, y no hace falta que aceptes porque no ocurre:**

| NO HACEMOS | COMPROBACIÓN |
|---|---|
| Publicidad | No hay ningún SDK ni integración publicitaria |
| Perfilado con fines publicitarios | No existe |
| Venta de datos a terceros | No existe ningún destinatario comercial |
| Analítica de terceros | No hay ninguna herramienta de analítica instalada |
| Rastreo entre sitios | No hay píxeles ni etiquetas de seguimiento |
| Uso de tu ubicación precisa | No se recoge ubicación; la ciudad del perfil es un texto que tú escribes |
| Reconocimiento facial | No existe verificación biométrica |
| Lectura del contenido de tus chats privados por parte del personal | No ocurre, salvo lo estrictamente necesario para atender una denuncia o una obligación legal |

**Lo que no sabemos y por eso no afirmamos.** No afirmamos una base jurídica concreta para cada tratamiento en este borrador: es una calificación jurídica que corresponde revisar y decidir. `[[LEGAL_REVIEW: base jurídica de cada tratamiento]]` `[[PPD LR-02]]`

---

## §3. Tus datos, categoría por categoría

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

Cada categoría con los ocho campos del contrato. **Los plazos marcados `PENDIENTE` no se inventan**: aparecerán cuando la decisión esté tomada.

### `C-01` Cuenta y autenticación

| Campo | Contenido |
|---|---|
| **DATA** | Dirección de correo electrónico, contraseña almacenada de forma protegida, estado de la sesión |
| **PURPOSE** | Crear y proteger tu cuenta, confirmar tu correo, permitirte entrar y recuperar el acceso |
| **VISIBILITY** | Sólo tú. El correo **no** se muestra en tu perfil público |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Se elimina con la baja de la cuenta |
| **LEGAL_HOLD** | Se conserva si existe una conservación obligatoria |
| **THIRD_PARTIES** | El proveedor de infraestructura del servicio. `[[PENDIENTE OI-02]]` `[[LEGAL_REVIEW: encargados del tratamiento]]` |
| **USER_CONTROL** | Cambiar contraseña, cerrar sesión, dar de baja la cuenta |

### `C-02` Perfil

| Campo | Contenido |
|---|---|
| **DATA** | Nombre visible, descripción, ciudad, preferencias de visibilidad |
| **PURPOSE** | Que otras personas sepan quién eres dentro de la comunidad |
| **VISIBILITY** | Público: nombre, descripción, ciudad y foto difuminada. **El correo y la edad nunca.** |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Con la baja. No existe borrado de un campo aislado: se edita o se da de baja |
| **LEGAL_HOLD** | Se conserva si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Editar el perfil; ocultarte de la búsqueda |

### `C-03` Foto original

| Campo | Contenido |
|---|---|
| **DATA** | La imagen que subes |
| **PURPOSE** | Identificación visual dentro de la comunidad y, si lo autorizas, mostrarla sin difuminar a una persona concreta |
| **VISIBILITY** | **Privada.** No se muestra a nadie hasta que tú autorizas a una persona concreta. La entrega se hace desde nuestros servidores · [[LEGAL_REVIEW: prueba de entrega y registro de accesos]] |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Con la baja, **incluida la eliminación del archivo de imagen** |
| **LEGAL_HOLD** | Se conserva si existe una conservación obligatoria |
| **THIRD_PARTIES** | El almacenamiento de nuestro proveedor de infraestructura |
| **USER_CONTROL** | Cambiar la foto; revocar una autorización |

> **Compromiso que exige implementación.** «Con la baja, incluida la eliminación del archivo de imagen» **hoy no se cumple**: no existe ningún mecanismo que borre el objeto de almacenamiento al eliminar la cuenta. Este párrafo no puede publicarse hasta que ese mecanismo exista y esté verificado. `[[BLOQUEANTE R-09]]`

### `C-04` Versión difuminada de la foto

| Campo | Contenido |
|---|---|
| **DATA** | La versión difuminada y la referencia técnica que permite mostrarla |
| **PURPOSE** | Mostrar tu presencia sin entregar la imagen original |
| **VISIBILITY** | Visible para la comunidad |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Con la baja, junto con la original |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Almacenamiento del proveedor de infraestructura |
| **USER_CONTROL** | Cambiar la foto |

### `C-05` Solicitudes de ver tu foto y autorizaciones

| Campo | Contenido |
|---|---|
| **DATA** | Quién pidió verla, cuándo, si concediste, si rechazaste, si retiraste la autorización |
| **PURPOSE** | Que tú decidas quién ve tu imagen y que el sistema pueda impedir el acceso de los demás |
| **VISIBILITY** | Tú ves quién lo ha pedido y a quién has autorizado. La otra persona sólo ve el estado de su propia solicitud |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Con la baja |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Conceder, rechazar, retirar la autorización |

### `C-06` Conversaciones en salas públicas

| Campo | Contenido |
|---|---|
| **DATA** | Los mensajes que escribes en salas abiertas |
| **PURPOSE** | Conversación pública dentro de la comunidad |
| **VISIBILITY** | Visible a quien participa en la sala |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Con la baja de la cuenta. **No existe borrado de un mensaje concreto** |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | No puedes editar ni borrar mensajes individuales una vez enviados |

### `C-07` Conversaciones privadas

| Campo | Contenido |
|---|---|
| **DATA** | Los mensajes de tus conversaciones privadas |
| **PURPOSE** | La función principal del servicio |
| **VISIBILITY** | Sólo las dos personas que conversan. **El personal no lee tus chats privados**; puede acceder a un fragmento concreto únicamente cuando resuelve una denuncia que lo señala o ante un requerimiento legal, y ese acceso queda registrado |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Con la baja de la cuenta. **No existe borrado de una conversación concreta** |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | No puedes borrar una conversación |

### `C-08` Solicitudes de conversación privada

| Campo | Contenido |
|---|---|
| **DATA** | Quién solicita hablar contigo, cuándo y el estado de la solicitud |
| **PURPOSE** | Que tú controles quién puede escribirte |
| **VISIBILITY** | Remitente y destinatario |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Con la baja |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Cancelar una solicitud; dejar de aceptar solicitudes |

### `C-09` Bloqueos

| Campo | Contenido |
|---|---|
| **DATA** | A quién has bloqueado y cuándo |
| **PURPOSE** | Tu seguridad personal |
| **VISIBILITY** | Sólo tú. El efecto del bloqueo es que esa persona no puede contactarte |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Con la baja |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Bloquear y desbloquear |

### `C-10` Denuncias

| Campo | Contenido |
|---|---|
| **DATA** | Qué denuncias, la categoría, el texto que escribas libremente, el contenido señalado y el estado del caso |
| **PURPOSE** | Moderación y seguridad de la comunidad |
| **VISIBILITY** | El equipo de moderación. **Tu identidad como denunciante no se muestra a la persona denunciada.** Tú ves el estado de tus propias denuncias |
| **RETENTION** | **24 meses** desde el cierre del caso `[[PPD D-MOD-06]]`. El periodo del texto libre que escribas está `PENDIENTE` de confirmación `[[LEGAL_REVIEW: texto libre del denunciante y su plazo]]` |
| **DELETION** | Con la baja de la cuenta, salvo que el caso esté sujeto a conservación |
| **LEGAL_HOLD** | Sí, y prevalece |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Denunciar; consultar el estado de tus denuncias |

> **Textos libres.** El campo de detalle de una denuncia es escritura libre. Puede contener datos personales, incluidos datos de salud o de carácter especialmente sensible, porque la persona denunciante los escriba. No pedimos esos datos; si los escribes, se tratan con la finalidad de atender la denuncia. `[[LEGAL_REVIEW: datos sensibles aportados de forma espontánea]]`

### `C-11` Moderación, auditoría y registros de acceso

| Campo | Contenido |
|---|---|
| **DATA** | Casos, medidas adoptadas, reclamaciones, quién revisó qué, cuándo se consultó un contenido, y el registro de acciones sobre cuentas |
| **PURPOSE** | Moderar, resolver reclamaciones, demostrar que la moderación existió y atender requerimientos |
| **VISIBILITY** | Personal por nivel de responsabilidad. **Nadie por debajo del nivel que la apertura del archivo histórico requiera** |
| **RETENTION** | **24 meses**: medidas, reclamaciones, sanciones y estados de pertenencia al equipo. **12 meses**: consultas de contexto. Conservación obligatoria: **indefinida** mientras subsista |
| **DELETION** | Se suprime por plazos al vencer; **nunca** mientras exista conservación obligatoria |
| **LEGAL_HOLD** | Sí, y prevalece sobre todo |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Recibes aviso cuando se adopta una medida sobre tu cuenta y puedes reclamar |

### `C-12` Constancias de aceptación

| Campo | Contenido |
|---|---|
| **DATA** | Qué documento aceptaste, qué versión, en qué instante y desde qué paso del registro |
| **PURPOSE** | Demostrar que aceptaste cada documento y qué versión |
| **VISIBILITY** | Tú (si se habilita la consulta) y el servicio `[[PPD D-LEG-03]]` |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Con la baja, salvo deber de prueba |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Consulta pendiente de decisión |

### `C-13` Notificaciones y preferencias

| Campo | Contenido |
|---|---|
| **DATA** | Las notificaciones que recibes y las preferencias que marcas |
| **PURPOSE** | Avisarte de lo que ocurre con tu cuenta y tu actividad |
| **VISIBILITY** | Sólo tú |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Con la baja. Marcar como leída no borra |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Elegir qué notificaciones recibes |

### `C-14` Avisos en el navegador

| Campo | Contenido |
|---|---|
| **DATA** | La suscripción técnica para enviarte avisos al navegador |
| **PURPOSE** | Avisarte cuando no tienes la página abierta |
| **VISIBILITY** | Sólo tú y el servicio de avisos de tu navegador |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Al desactivarlo |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | El servicio de avisos del navegador que uses |
| **USER_CONTROL** | Activar y desactivar |

> **Estado real: este tratamiento no está implementado.** La función de avisos al navegador no existe todavía. La política sólo puede describirla cuando exista. `[[BLOQUEANTE]]`

### `C-15` Indicador de disponibilidad

| Campo | Contenido |
|---|---|
| **DATA** | Si estás conectado o no |
| **PURPOSE** | Mostrar quién está disponible |
| **VISIBILITY** | Actualmente **oculto en el lanzamiento**: el panel de disponibles no se muestra |
| **RETENTION** | **No se recoge** mientras el panel no se muestre |
| **DELETION** | N/A |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | N/A mientras no exista |

> **Decisión de este borrador:** no se describe como tratamiento activo porque no lo está. Si el panel se activa, entra aquí con su propio plazo y su propia decisión.

### `C-16` OPIN publicaciones

| Campo | Contenido |
|---|---|
| **DATA** | Tus publicaciones y comentarios en OPIN y su relación con tu cuenta |
| **PURPOSE** | La función de opiniones |
| **VISIBILITY** | Público |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Retirar una publicación la quita de la vista; **no** elimina la huella de autoría asociada |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Retirar contenido |

> **Estado real: OPIN no está activo en el lanzamiento.** Está oculto. Esta fila existe porque la función está construida y puede activarse.

### `C-17` OPIN histórico

| Campo | Contenido |
|---|---|
| **DATA** | El archivo histórico de publicaciones de la etapa anterior del servicio |
| **PURPOSE** | Conservación de archivo |
| **VISIBILITY** | Público, salvo el contenido marcado como oculto por moderación |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]`. Es un archivo **separado** del contenido activo |
| **DELETION** | **No existe eliminación del archivo histórico.** Sólo puede ocultarse de la vista |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | **Ninguno** |

> **Este apartado es especialmente delicado** y debe redactarse con precisión: hay contenido histórico publicado por personas que puede corresponder a cuentas ya inexistentes, y el servicio no ofrece un mecanismo para retirarlo más allá de ocultarlo. `[[LEGAL_REVIEW: archivo histórico, derechos de las personas concernidas y ausencia de mecanismo de supresión]]` `[[PPD D-07]]`

### `C-18` Esencias

**No aplica.** La función no existe en el producto ni tiene datos asociados. No se describe. `[[BLOQUEANTE]]` Sólo entrará si el producto la incorpora, con su propia decisión.

### `C-19` Asistente

| Campo | Contenido |
|---|---|
| **DATA** | Tus consultas al asistente y sus respuestas |
| **PURPOSE** | Resolver dudas sobre el funcionamiento del servicio |
| **VISIBILITY** | Sólo tú |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]`, aplicable **sólo si se enciende** |
| **DELETION** | — |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | `[[PENDIENTE OI-02]]` depende del proveedor que se use |
| **USER_CONTROL** | — |

> **Estado real: implementado y apagado.** El asistente tiene un interruptor cerrado y no responde. La política no lo describe como activo.

### `C-20` Registros técnicos

| Campo | Contenido |
|---|---|
| **DATA** | Registros de acceso y de errores del servicio |
| **PURPOSE** | Seguridad, prevención de abuso y diagnóstico de fallos |
| **VISIBILITY** | Personal técnico |
| **RETENTION** | `PENDIENTE` `[[PPD D-07]]` |
| **DELETION** | Por plazo |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | El proveedor de infraestructura |
| **USER_CONTROL** | Ninguno |

### `C-21` Cookies y almacenamiento local

| Campo | Contenido |
|---|---|
| **DATA** | Nada persistente. Un dato efímero de estado de la interfaz que desaparece al cerrar la pestaña |
| **PURPOSE** | Que la interfaz recuerde cosas durante la sesión, como que ya viste un aviso |
| **VISIBILITY** | Sólo tu navegador |
| **RETENTION** | Efímera: muere al cerrar la pestaña |
| **DELETION** | Al cerrar la pestaña |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | **Ninguno** |
| **USER_CONTROL** | Configuración de tu navegador |

### `C-22` «Intenciones» y «Momentos»

**No aplica. No existe esta categoría.** El producto no recoge intenciones, ni etiquetas de intención, ni caducidades de intención, ni «Momentos». No hay ningún campo, ninguna pantalla y ninguna operación.

> Se deja escrito aquí explícitamente **para que nadie lo añada por inercia desde la etapa anterior del servicio**: si el producto recupera esa función, será una categoría nueva con su propio plazo y su propia decisión, y esta política tendrá que actualizarse antes de que exista.

---

## §4. Quién más puede ver tus datos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**4.1. Otras personas usuarias.** Ven lo que el §3 marca como público. **Nunca tu correo. Nunca tu edad.**

**4.2. El equipo del servicio.** Accede a datos personales sólo en la medida necesaria para moderar, atender una reclamación, resolver una incidencia técnica o cumplir una obligación legal. El acceso a contextos concretos queda registrado.

**4.3. Proveedores de infraestructura.** El servicio se apoya en proveedores tecnológicos que tratan datos por cuenta de Chactivo. **La lista concreta de proveedores y su ubicación no se ha aportado**, y por tanto este documento no la puede detallar.

> `[[PENDIENTE OI-02]]` **No se inventa ningún proveedor.** No se nombra a ninguno, ni se afirma ni se niega una transferencia internacional, hasta que exista la lista real y la ubicación de cada uno. `[[LEGAL_REVIEW: encargados, subencargados y transferencias internacionales]]`

**4.4. Autoridades.** Cuando exista una obligación legal de comunicar información, se comunica lo estrictamente requerido. El sistema no comunica nada por iniciativa propia.

**4.5. Nadie más.** No cedemos datos a anunciantes, a intermediarios de datos, a redes sociales ni a terceros con fines comerciales, porque ese tratamiento no existe en el servicio.

---

## §5. Lo que no hacemos con tus datos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**5.1.** No vendemos tus datos.

**5.2.** No los usamos para publicidad.

**5.3.** No los usamos para crear un perfil comercial tuyo.

**5.4.** No los usamos para rastrear tu actividad fuera de Chactivo.

**5.5.** No usamos reconocimiento facial ni análisis biométrico.

**5.6.** No leemos tus conversaciones privadas por rutina.

---

## §6. Anexo `B5` — Cuánto tiempo conservamos cada cosa

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**6.1. Regla general.** Conservamos cada dato mientras exista una finalidad para él y, cuando el plazo está fijado, **sólo** hasta ese plazo.

**6.2. Plazos ya decididos.** Sólo hay uno aprobado en su totalidad:

| CLASE | PLAZO | ORIGEN |
|---|---|---|
| Medidas de moderación, reclamaciones, sanciones y estados de pertenencia al equipo | **24 meses** | Decisión de producto aprobada |
| Consultas de contexto de moderación | **12 meses** | Decisión de producto aprobada |
| Datos sujetos a conservación obligatoria | **Mientras subsista** la obligación | Prevalecen sobre cualquier plazo |

**6.3. Plazos pendientes.** El resto de categorías **no tienen plazo decidido**. Este documento no los publica hasta que lo tengan.

> `[[PPD D-07]]` **No se inventa ningún plazo.** Los campos marcados `PENDIENTE` en el §3 no pueden rellenarse con un número plausible. Un plazo publicado es un compromiso ejecutable: si no se cumple, la política es falsa y, además, no hay ningún mecanismo que purgue por plazo en la actualidad. `[[LEGAL_REVIEW: plazos de conservación por categoría]]`

**6.4. Ventana de 7 días de la baja.** No es un plazo de conservación: es el tiempo durante el cual puedes **cancelar** la baja. `[[BLOQUEANTE: no confundir ambos conceptos en la redacción]]` `[[LEGAL_REVIEW: distinción entre ventana de cancelación y plazo de conservación]]`

**6.5. Lo que no está implementado y no puede prometerse.** Hoy **no existe** un mecanismo automático que elimine datos al vencer un plazo. Mientras no exista, ninguna frase del tipo «eliminamos tus datos a los X meses» puede publicarse. `[[BLOQUEANTE R-11]]`

---

## §7. Dar de baja tu cuenta

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**7.1. Puedes darte de baja tú mismo**, desde el propio servicio.

**7.2. La baja no es inmediata.** Se ejecuta **7 días** después de que la solicites. La fecha exacta se muestra al pedirlo y se calcula en el servidor.

**7.3. Puedes cancelar la baja** durante ese plazo, y tu cuenta vuelve a estar activa con normalidad.

**7.4. Qué desaparece.** Tu cuenta, tu perfil, tu foto original y su versión difuminada, tus autorizaciones, tus conversaciones, tus solicitudes, tus bloqueos y tus datos de notificación.

**7.5. Qué puede conservarse.** El contenido y los datos sujetos a una obligación legal de conservación, y los relacionados con una reclamación o un procedimiento abierto. Se conserva lo necesario para esa finalidad y no para otras.

**7.6. Una advertencia honesta sobre el contenido publicado.** `[[LEGAL_REVIEW: contenido publicado y baja de la cuenta]]` Qué ocurre con el contenido público tras la baja depende de la política de conservación, que está abierta. `[[PPD D-07]]`

**7.7. Derechos que no se pierden por dar de baja.** Puedes ejercer tus derechos antes de darte de baja, y algunos pueden ejercerse después en los términos de la ley.

---

## §8. Tus derechos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**8.1. Qué puedes pedir.** Acceder a tus datos, corregirlos, eliminarlos, limitar su tratamiento, oponerte a un tratamiento, y recibir los que hayas aportado en un formato utilizable.

**8.2. Cómo se ejerce.** `[[LEGAL_REVIEW: procedimiento de ejercicio de derechos, plazos de respuesta y verificación de identidad del solicitante]]` **El canal está pendiente de existir** `[[PPD OI-03]]`. Sin un canal operativo, un derecho no es ejercitable.

**8.3. Reclamación ante la autoridad.** Puedes reclamar ante la autoridad de protección de datos competente. `[[LEGAL_REVIEW: identificación de la autoridad competente, que depende del responsable]]`

**8.4. Lo que hoy no es posible.** `[[BLOQUEANTE]]` **No existe ningún mecanismo de descarga o exportación de tus datos**. Este apartado no puede prometer una descarga mientras no exista. El texto puede describir el derecho y el procedimiento por el que se atiende, pero no puede ofrecer un botón que no existe ni un plazo que nadie cumple.

---

## §9. Cookies y almacenamiento del navegador

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**9.1. No usamos cookies.** El servicio no instala cookies en tu navegador.

**9.2. No usamos almacenamiento local persistente.** No guardamos información en tu navegador que sobreviva al cierre de la pestaña.

**9.3. Usamos almacenamiento de sesión efímero.** Para que la interfaz recuerde, mientras tienes la pestaña abierta, cosas como la posición de desplazamiento o que ya viste un aviso. Desaparece al cerrar la pestaña.

**9.4. No hay cookies de terceros, ni analítica, ni publicidad, ni seguimiento.** Comprobado: cero cookies, cero almacenamiento local persistente, cero herramientas de terceros.

**9.5. No hay banner de cookies porque no hay cookies que consentir.** Mostrar un aviso de cookies declararía un tratamiento que no existe.

**9.6. Puedes borrar el almacenamiento de sesión** cerrando la pestaña o limpiando los datos del sitio en tu navegador.

---

## §10. Tipografía y peticiones a terceros

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**10.1.** La tipografía que usa Chactivo se sirve **desde nuestros propios servidores**.

**10.2.** Cuando abres el servicio, tu navegador **no** realiza peticiones a un proveedor externo de tipografías. No se comunica tu dirección IP a un tercero por este motivo.

**10.3.** Los archivos de tipografía son Inter, bajo licencia SIL Open Font License 1.1, y se distribuyen junto con el servicio.

**10.4.** Esta es una decisión deliberada: se eliminó la dependencia externa para no tener que informarte de un tratamiento que no aporta valor.

---

## §11. Seguridad de tus datos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**11.1. Medidas.** El acceso a la imagen original requiere autorización y se sirve desde el servidor; el acceso a datos de moderación está limitado por nivel de responsabilidad; las contraseñas se almacenan protegidas. `[[LEGAL_REVIEW: descripción de medidas de seguridad sin comprometerse a un catálogo cerrado]]`

**11.2. Ninguna medida es absoluta.** Ningún sistema es invulnerable y no afirmamos lo contrario.

**11.3. Incidentes.** Si se produce un incidente que afecte a tus datos, se te informará cuando corresponda. `[[LEGAL_REVIEW: régimen de notificación de brechas]]`

---

## §12. Menores de edad

`PRODUCT_POLICY_PENDING` · `LEGAL_LANGUAGE_DRAFT`

**12.1.** El servicio está reservado a personas mayores de edad. Al registrarte declaras tener 18 años o más.

**12.2. No verificamos la edad.** Chactivo no comprueba documentación ni verifica la edad. La declaración es una atestación.

**12.3. Si detectamos que una cuenta corresponde a un menor**, actuamos para cerrarla. `[[PPD D-LEG-04]]` **Qué ocurre exactamente con los datos de esa cuenta —qué se conserva, durante cuánto tiempo y con qué finalidad— es una decisión abierta.** Este apartado no puede redactarse en firme hasta que se decida. `[[LEGAL_REVIEW: tratamiento de datos de menores detectados, especialmente sensible]]`

**12.4. Por qué esto importa.** Un menor en el servicio es un riesgo grave, y los datos de un menor tienen una protección reforzada. La respuesta no puede ser «se cierra la cuenta» sin decir qué pasa con lo que ya existe.

---

## §13. Cambios en esta política

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**13.1.** Esta política tiene versión propia, independiente de los términos y de las normas.

**13.2. Cambios que exigen aceptación.** Cuando el cambio afecte a las categorías de datos, a las finalidades, a los destinatarios o a los plazos, o altere tus derechos, se te pedirá aceptar la versión nueva cuando el consentimiento sea la base del tratamiento afectado.

**13.3. Cambios que no.** Las correcciones de erratas o de formato no obligan a aceptar de nuevo; se registran en el historial.

**13.4. Aviso previo.** Te informaremos antes de que la nueva versión entre en vigor. `[[LEGAL_REVIEW: forma y plazo del aviso]]`

**13.5. Nunca con efecto retroactivo.**

**13.6. Historial consultable.**

---

## §14. Contacto

`PRODUCT_POLICY_PENDING` · `LEGAL_LANGUAGE_DRAFT`

`[[PPD OI-03]]` Sin canal verificado no hay apartado de contacto. **No se escribe un correo provisional.**

---

## Anexo: frases prohibidas en este documento

| FRASE | POR QUÉ NO PUEDE APARECER |
|---|---|
| «Guardamos tu edad para verificar que eres mayor de edad» | No se verifica; se atesta. Además el sustrato vivo conserva un dato de edad numérico que hay que aclarar antes de redactar `[[PPD D-01]]` |
| «Al borrar tu cuenta eliminamos tu foto» | **Hoy sería falso**: no se borra el objeto de almacenamiento |
| «Eliminamos tus datos a los X meses» para cualquier X no aprobado | Sólo hay plazos decididos para moderación; no existe purga automática |
| «Usamos cookies analíticas» o «cookies de terceros» | Cero cookies |
| «Colaboramos con Google Fonts» | La tipografía es propia |
| «Puedes descargar todos tus datos» | No existe exportación |
| «Nuestros proveedores son…» | No se inventa ningún proveedor `[[PPD OI-02]]` |
| «Tus chats son privados, nadie los lee» sin matiz | El personal accede en casos concretos de denuncia o requerimiento legal |
| «Cifrado de extremo a extremo» | No está demostrado y no se afirma |

```
CATEGORIAS               = 22   (C-01 … C-22)
  · ACTIVAS              = 16
  · NO IMPLEMENTADAS     = 2    (C-14, C-19)
  · NO RECOGIDAS         = 1    (C-15)
  · INEXISTENTES         = 2    (C-18, C-22)
  · ARCHIVO/LATENTE      = 2    (C-16, C-17) — OPIN oculto al lanzar
PLAZOS_DECIDIDOS         = 2 clases (D-MOD-06) + conservación obligatoria
PLAZOS_PENDIENTES        = 17 categorías (D-07)
SECCIONES                = 14
PRODUCT_POLICY_APPROVED  = 11
PRODUCT_POLICY_PENDING   = 3   (§1, §12, §14)
MARCADORES_LEGAL_REVIEW  = 21
BLOQUEANTES_DE_REDACCION = 6   (R-09, R-11, C-14, C-18, C-22, exportación)
PUBLICADO                = NO
```


<!-- ===== DOCUMENTO 4 de 7: V2_COMMUNITY_NORMS_DRAFT_R1.md ===== -->

---

# V2_COMMUNITY_NORMS_DRAFT_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Cuerpo:** `B3` — Normas de Comunidad
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Versión de este draft:** `norms-draft-0.1` (no publicable)

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
TODO EL TEXTO DE ESTE DOCUMENTO ES LEGAL_LANGUAGE_DRAFT
NO ES ASESORÍA JURÍDICA
NO SE PUBLICA
NORMS_ROUTE_AUTHORITY = PENDING (D-02)
```

## Cómo leer este draft

- **`PRODUCT_POLICY_APPROVED`** — decisión cerrada.
- **`PRODUCT_POLICY_PENDING`** — decisión abierta.
- **`LEGAL_LANGUAGE_DRAFT`** — **aplica a todo el documento.**
- `[[LEGAL_REVIEW: …]]` / `[[PPD D-xx]]`

**Este documento sustituye** al texto «Blindaje de comunidad Chactivo» versión `2026-04-12`, que hoy se sirve en `/normas-comunidad`. La auditoría de aquel texto está en `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1.md` §8: 4 fragmentos se conservan, 6 se reescriben, 4 se eliminan y 1 exige revisión jurídica.

**Lo que se ha eliminado del texto anterior y por qué:**

| ELIMINADO | MOTIVO |
|---|---|
| «Solo la usamos para verificar mayoría de edad» | Falso: no se verifica nada |
| «Al continuar en Chactivo aceptas estas normas» | Aceptación implícita prohibida |
| «Silenciar» como medida | Esa medida no existe en el contrato de moderación |
| «Activación de remoción inmediata» ante un caso de menores | Promete automatismo que el producto no tiene |
| «La seguridad de la comunidad no es negociable» (como eslogan de cierre) | No dice nada operativo y arrastraba una aceptación implícita |
| Cabecera de versión `2026-04-12` | No es la versión vigente de este documento |

**Lo que se conserva del texto anterior:** el requisito de 18+, la lista de conductas de alto riesgo, la prohibición de odio, amenazas, acoso, coerción, extorsión y violencia, la preservación de evidencia con colaboración con autoridades, y la responsabilidad sobre la veracidad de los datos.

---

## §1. Quién puede estar en Chactivo

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**1.1. Sólo personas mayores de 18 años.** Sin excepciones.

**1.2. Sólo personas con cuenta.** No hay acceso como invitado, no hay chat para visitantes, no hay participación anónima.

**1.3. Sólo personas con foto.** La foto de perfil es obligatoria para participar.

**1.4. La foto debe ser tuya y actual.** No valen fotos de otras personas, ni imágenes generadas para aparentar ser otra persona, ni imágenes que no tengas derecho a usar.

**1.5. Declarar tu edad no es verificarla.** Chactivo no comprueba documentación. La declaración es tuya y la responsabilidad de hacerla con verdad también.

---

## §2. Cómo tratamos a las demás personas

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**2.1. Respeto.** Trata a las personas como querrías que te trataran. El desacuerdo y la crítica son bienvenidos; el ataque a la persona, no.

**2.2. Consentimiento.** No insistas cuando alguien no quiere hablar, no quiere compartir algo o no quiere quedar. Un «no» es una respuesta completa.

**2.3. No eres portavoz de nadie.** No generalices sobre lo que «todos» los de un grupo piensan, ni uses tu experiencia para descalificar la de otra persona.

---

## §3. Prohibido: violencia, odio y acoso

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**Estas conductas son de atención prioritaria. Se actúa sobre ellas con la máxima diligencia que el servicio permite.**

**3.1. Amenazas y violencia.** Amenazar con hacer daño, incitar a la violencia, celebrarla, o compartir contenido que la muestre con esa finalidad.

**3.2. Acoso.** Hostigamiento persistente, insultos reiterados, persecución, contacto insistente después de un «no», o coordinación de varias personas contra una.

**3.3. Coacción y extorsión.** Presionar, chantajear o amenazar con revelar algo para obtener dinero, imágenes, encuentros o cualquier otra cosa.

**3.4. Odio y discriminación.** Atacar a personas o grupos por su orientación sexual, su identidad o expresión de género, su sexo, su origen, su etnia, su religión, su discapacidad, su edad, su situación de salud o cualquier otra condición protegida.

**3.5. Menores.** Cualquier contenido que sexualice a menores, cualquier intento de contactar con un menor con esa finalidad, y cualquier facilitación de acceso a menores. `[[LEGAL_REVIEW: protocolo ante indicios de menor de edad y régimen de comunicación]]` `[[PPD D-LEG-04]]`

> **Sobre «detección».** El servicio **no** tiene un sistema que detecte automáticamente un caso de menores y actúe por sí solo. Lo que hace es: recibir denuncias, revisarlas con personas que tienen competencia para ello y adoptar las medidas disponibles. **No prometemos que una situación así se detecte automáticamente.** Lo que sí prometemos es que una denuncia de este tipo se atiende con prioridad.

**3.6. Contenido sexual no consentido.** Compartir imágenes íntimas de alguien sin su consentimiento, o amenazar con hacerlo.

---

## §4. Prohibido: exponer datos de otras personas

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**4.1. No publiques datos de otras personas sin su permiso.** Nombre real, dirección, teléfono, lugar de trabajo, centro de estudios, redes sociales, matrícula, o cualquier dato que permita localizarlas o identificarlas.

**4.2. No publiques imágenes de otras personas sin su permiso**, especialmente imágenes íntimas.

**4.3. No publiques capturas de conversaciones privadas** identificando a la otra persona sin su consentimiento.

**4.4. No reveles la foto de alguien.** La imagen original de una persona sólo puede verse con su autorización. Si la has visto porque te la autorizó, no puedes difundirla, mostrarla a terceros ni hacerla pública. **Hacerlo es una de las infracciones más graves que existen en este servicio.** `[[LEGAL_REVIEW: difusión de imagen autorizada y consecuencias]]`

---

## §5. Prohibido: contactos externos y evasión

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**5.1. Podemos restringir la publicación de datos de contacto.** Chactivo puede limitar o impedir la publicación de teléfonos, cuentas de WhatsApp, Telegram u otras aplicaciones de mensajería, correos electrónicos, enlaces a redes externas, otras vías de contacto y otros datos personales.

**5.2. No está permitido disfrazar un dato de contacto para saltarte los controles.** Da igual el formato: números escritos con letras, espacios, puntos, guiones, símbolos, emojis intercalados, imágenes que contengan el dato, códigos que remitan a él, sustituciones de caracteres, o **cualquier otra forma pensada para que el control no lo detecte**.

**5.3. Que no lo detectemos no lo hace permitido.** La imposibilidad técnica de detectar una evasión **no significa que esté permitida**. La norma existe aunque ningún control la vea.

**5.4. No prometemos detección perfecta.** No detectamos todas las formas de evasión, ni al publicar ni después. Que algo siga visible no significa que esté autorizado.

**5.5. Insistir para sacar a alguien del servicio es una infracción.** Si alguien te pide reiteradamente que sigas la conversación por otro canal, o te presiona para ello, puedes denunciarlo.

**5.6. Cuando el contacto externo es legítimo.** Compartir tus propios datos con alguien **si tú quieres** es tu decisión. Lo que está prohibido es usarlo para acosar, estafar, presionar, o insistir después de un «no». `[[LEGAL_REVIEW: distinción entre decisión propia y conducta abusiva]]`

---

## §6. Prohibido: fraude y dinero

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**6.1. No pidas dinero a nadie.** Chactivo no es un mercado ni una plataforma de pagos. No se vende, no se compra y no se transfiere dinero a través del servicio.

**6.2. Esto es estafa y está prohibido:** pedir dinero con una historia falsa, proponer inversiones, prometer rentabilidad, pedir datos bancarios, pedir criptomonedas, ofrecer un préstamo, o cualquier variante.

**6.3. Aunque lleves semanas hablando con alguien, desconfía si te pide dinero.** Es un patrón habitual de fraude y la confianza previa forma parte del método. Denúncialo.

**6.4. No puedes recuperar un dinero enviado.** Chactivo no interviene en transferencias y no puede devolverte nada.

---

## §7. Prohibido: drogas y actividad ilegal

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**7.1. Prohibido:** promocionar, ofrecer, solicitar, comprar, vender, distribuir o facilitar drogas ilegales, sustancias prohibidas, armas, documentos falsificados o cualquier otra actividad delictiva.

**7.2. Hablar de un tema no es ofrecerlo.** Puedes conversar sobre experiencias personales, sobre salud, sobre reducción de riesgos o sobre información pública. **La diferencia es concreta: hablar no es ofrecer, vender ni facilitar.**

**7.3. Cuándo deja de estar permitido.** Cuando la conversación pasa a ofrecer, coordinar o facilitar el acceso a una sustancia o una actividad ilegal.

**7.4. Lo que el servicio no hace.** Chactivo no denuncia ni comunica hechos a las autoridades por iniciativa propia. Cuando exista una obligación legal, corresponde al responsable del servicio decidir cómo cumplirla. `[[LEGAL_REVIEW: comunicación a autoridades]]`

---

## §8. Prohibido: suplantación, spam y manipulación

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**8.1. No te hagas pasar por otra persona**, ni por el personal de Chactivo, ni por una figura pública.

**8.2. No uses fotos de otras personas.**

**8.3. No hagas spam.** Publicidad no solicitada, envío masivo de mensajes, cadenas, enlaces promocionales.

**8.4. No crees cuentas nuevas para eludir una medida.** Si tu cuenta está restringida, suspendida o cerrada, crear otra para seguir entrando es una infracción independiente.

**8.5. No automatices** la actividad para simular conversación o inflar la actividad.

---

## §9. Cómo moderamos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**9.1. Personas con competencia.** La moderación la realizan personas del equipo con distintos niveles de responsabilidad. Las medidas más graves no las puede adoptar cualquier persona del equipo.

**9.2. Automatización limitada.** El sistema puede clasificar contenido automáticamente **antes** de que se publique. Sólo puede permitir la publicación, marcarla para revisión humana o impedirla. **El sistema no decide sanciones por su cuenta.**

**9.3. Medidas disponibles.**

| MEDIDA | QUÉ SIGNIFICA |
|---|---|
| Aviso | Se te comunica que tu conducta infringe las normas |
| Ocultar | Tu contenido deja de mostrarse, sin eliminarse |
| Retirar | Tu contenido se elimina de la vista del servicio |
| Cerrar una discusión | No se admiten más respuestas en un hilo |
| Restringir | Algunas funciones quedan limitadas durante un periodo |
| Suspender | Tu cuenta queda inaccesible temporalmente |
| Cerrar la cuenta | Tu cuenta queda inaccesible de forma definitiva |
| Ocultar contenido de archivo | Contenido histórico deja de mostrarse sin alterarse |

**9.4. Según la gravedad y la reincidencia.** Una infracción leve puede recibir un aviso; una grave, una suspensión; una muy grave o reiterada, el cierre.

**9.5. No hacemos medidas ocultas.** No existe silenciamiento invisible. Si se limita tu cuenta, lo sabes.

**9.6. Sin plazos de respuesta garantizados.** No prometemos un tiempo máximo para atender una denuncia. Procuramos la mayor diligencia, pero no damos un plazo que no podamos cumplir.

**9.7. Preservación de evidencia.** Podemos conservar contenido e información asociada cuando sea necesario para atender una denuncia, una reclamación o un requerimiento legal. Esa conservación se limita a esa finalidad.

---

## §10. Denunciar y bloquear

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**10.1. Puedes denunciar** perfiles, publicaciones, comentarios y mensajes desde el propio servicio.

**10.2. Puedes denunciar aunque la conducta haya ocurrido fuera de Chactivo**, si la persona la conociste aquí.

**10.3. Tu identidad como denunciante no se muestra a la persona denunciada.**

**10.4. Puedes consultar el estado de tus denuncias.**

**10.5. Puedes bloquear a cualquiera.** El bloqueo impide que esa persona te contacte por las vías del servicio.

**10.6. Si estás en peligro inmediato**, acude a los servicios de emergencia de tu país. Chactivo no es un servicio de emergencia y no puede responder a una urgencia en tiempo real. `[[LEGAL_REVIEW: advertencia sobre servicios de emergencia]]`

---

## §11. Reclamar una medida

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**11.1. Puedes reclamar** cualquier medida de moderación que te afecte.

**11.2. Plazo: 14 días** desde que se te comunica.

**11.3. La revisa alguien con un nivel de responsabilidad estrictamente superior** a quien adoptó la medida. Nadie revisa su propia decisión.

**11.4. El resultado puede confirmar, revocar o modificar la medida.** El nivel máximo de decisión resuelve en última instancia dentro del servicio.

**11.5. Se te comunica el resultado.**

**11.6. Esta vía no te impide acudir a las autoridades** ni a los mecanismos que la ley ponga a tu disposición.

---

## §12. Qué no prometemos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**12.1.** No detectamos toda conducta contraria a estas normas. Ninguna moderación lo consigue.

**12.2.** Que una conducta pase un filtro no significa que esté permitida.

**12.3.** No verificamos identidades ni edades.

**12.4.** No garantizamos las intenciones ni el comportamiento de nadie.

**12.5.** No podemos impedir que alguien haga una captura de pantalla.

**12.6. Lo que sí prometemos.** Que cuando denuncies, una persona con competencia lo revisará; que si se adopta una medida contra ti, lo sabrás; que podrás reclamarla; y que el resto de estas normas se aplicará sin excepciones inventadas sobre la marcha.

---

## §13. Aceptación y cambios

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**13.1. Estas normas se aceptan de forma explícita y separada** de los términos y de la política de privacidad, al registrarte, y queda constancia de la versión aceptada.

**13.2. No hay aceptación por uso.** Que sigas usando el servicio no equivale a aceptar una versión nueva.

**13.3. Los cambios que afecten a tus derechos, al régimen de medidas o al de reclamaciones exigen que aceptes la versión nueva** antes de seguir usando el servicio.

**13.4. El resto de cambios** se registran en el historial y no obligan a nueva aceptación.

**13.5. Las versiones anteriores quedan consultables.**

---

## Anexo: correspondencia con el texto anterior

| ESTE § | FRAGMENTO HEREDADO | TRATAMIENTO |
|---|---|---|
| §1 | «Acceso solo para adultos» punto 1 | `REUSABLE` → `LN-03` |
| §3.5 | «Acceso solo para adultos» punto 2 | `REWRITE` → `LN-04` (sin prometer automatismo) |
| §3.1–3.4 | «Cero tolerancia» punto 1 | `REUSABLE` → `LN-05` |
| §7 | «Cero tolerancia» punto 2 | `REWRITE` → `LN-06` (se separa hablar de ofrecer) |
| §5 | «Cero tolerancia» punto 3 | `REWRITE` → `LN-07` (se añade la evasión) |
| §9.3 | «Moderación y medidas» punto 1 | `REWRITE` → `LN-08` (sin «silenciar») |
| §9.7 | «Moderación y medidas» punto 2 | `REUSABLE` → `LN-09` |
| §2, §8.1–8.2 | «Responsabilidad del usuario» punto 1 | `REUSABLE` → `LN-10` |
| §13 | «Responsabilidad del usuario» punto 2 | `REMOVE` → `LN-11` (aceptación implícita) |
| §3 | «Resumen operativo» categorías de riesgo | `REUSABLE` → `LN-12` |
| §9.3 | «Resumen operativo» remoción | `REWRITE` → `LN-13` |
| §13 | «Resumen operativo» cierre | `REMOVE` → `LN-14` |
| — | Cabecera `2026-04-12` | `REMOVE` → `LN-15` |
| §3.5 | Menores | `LEGAL_REVIEW_REQUIRED` (pendiente `D-LEG-04`) |

```
SECCIONES                       = 13
PRODUCT_POLICY_APPROVED         = 13
PRODUCT_POLICY_PENDING          = 0
LEGAL_LANGUAGE_DRAFT            = 13/13
FRAGMENTOS_HEREDADOS_ABSORBIDOS = 14 de 15 (uno depende de D-LEG-04)
MARCADORES_LEGAL_REVIEW         = 9
RUTA_DE_PUBLICACION             = PENDING (D-02)
PUBLICADO                       = NO
```


<!-- ===== DOCUMENTO 5 de 7: V2_SAFETY_OFF_PLATFORM_DRAFT_R1.md ===== -->

---

# V2_SAFETY_OFF_PLATFORM_DRAFT_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Cuerpo:** `B4` — Seguridad / encuentros fuera de Chactivo
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Versión de este draft:** `safety-draft-0.1` (no publicable)

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
TODO EL TEXTO DE ESTE DOCUMENTO ES LEGAL_LANGUAGE_DRAFT
NO ES ASESORÍA JURÍDICA
NO SE PUBLICA
ESTE DOCUMENTO NO ES UN CONTRATO
```

## Naturaleza de este documento

**Este texto no es un contrato y no se acepta.** No crea obligaciones para quien lo lee y **no exime a Chactivo de ninguna obligación legal**. Su función es informar y recomendar.

La regla de precedencia del contrato de producto (§2.4) lo dice así: *«`B4` no es contrato. No crea obligaciones para el usuario ni exime a Chactivo de responsabilidad.»* Existe precisamente para impedir que una guía de seguridad se convierta en una cláusula de inmunidad.

**Lo que este documento puede decir:** cómo funciona el servicio, qué riesgos existen, qué recomendamos, qué hacemos cuando alguien denuncia.
**Lo que este documento no puede decir:** «no somos responsables de nada», «el riesgo es tuyo y sólo tuyo», «si te pasa algo es porque decidiste quedar».

---

## §1. Qué hace Chactivo y qué no

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**1.1. Chactivo te permite conversar** con otras personas adultas, en salas abiertas y en conversaciones privadas, y decidir quién puede ver tu foto sin difuminar.

**1.2. Chactivo no organiza encuentros presenciales.** No convoca, no planifica, no coordina, no acompaña, no supervisa y no está presente en ningún encuentro.

**1.3. Chactivo no verifica identidades.** No comprobamos documentos, no verificamos la edad, no comprobamos antecedentes y no evaluamos a las personas.

**1.4. Chactivo no puede saber qué intenciones tiene alguien** ni cómo se comportará cuando os encontréis.

**1.5. Esto no significa que no nos importe.** Significa que describimos con exactitud lo que el servicio puede y no puede hacer. Prometer una seguridad que no existe sería el peor servicio posible: te daría una falsa tranquilidad.

---

## §2. Antes de encontrarte con alguien

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**Estas recomendaciones no son condiciones. Son lo que haríamos nosotros.**

**2.1. Habla el tiempo que necesites.** No hay ninguna prisa. Si alguien tiene prisa por quedar, pregúntate por qué.

**2.2. Busca coherencia.** ¿Lo que cuenta encaja? ¿La foto coincide con lo que dice de sí? Un perfil coherente no garantiza nada, pero una incoherencia es un motivo para parar.

**2.3. Una videollamada antes ayuda.** Confirma que la persona es quien dice ser. No es una garantía, pero descarta suplantaciones evidentes.

**2.4. Dile a alguien dónde vas.** Nombre de la persona, lugar, hora. Comparte tu ubicación en directo con alguien de confianza si puedes.

**2.5. No dependas de la otra persona.** Llega por tu cuenta, vete por tu cuenta, y ten tu propio medio de volver.

**2.6. Queda en un lugar público** la primera vez. Un bar, una cafetería, un sitio con gente y con salida fácil.

**2.7. No compartas tu dirección** ni tu ubicación exacta antes de conocer a alguien. Tampoco tu lugar de trabajo ni tu rutina.

**2.8. Desconfía si te presionan para cambiar el plan.** Cambiar a un lugar privado, a una hora intempestiva, o que alguien insista en recogerte en tu casa: son señales de alarma.

**2.9. Ten tu propio transporte y tu propio dinero.** No dependas de nadie para volver.

**2.10. Puedes irte cuando quieras.** No tienes que dar explicaciones, ni terminar la cita, ni quedarte por educación.

---

## §3. Señales de alarma

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**Para detectarlas en la conversación, antes de quedar:**

- Te pide dinero, sea cual sea el motivo. **Siempre es estafa.**
- Te propone una inversión.
- Te pide datos bancarios, de tarjeta o una transferencia.
- Quiere que te mudes la conversación a otro canal **y se molesta si dices que no**.
- Te pide fotos íntimas muy pronto, o te envía las suyas sin que las pidas.
- Insiste después de un «no».
- Quiere saber tu dirección exacta muy pronto.
- Dice ser de otro país y tener una urgencia económica.
- Su historia cambia entre conversaciones.
- Te pide que no cuentes a nadie que habéis hablado.

**Para detectarlas en el encuentro:**

- Cambia el plan a un lugar privado sin motivo.
- Insiste en llevarte o recogerte.
- No respeta un «no».
- Te ofrece algo para beber o comer que no has pedido y no has visto servir.
- Te hace sentir incómoda o incómodo y resta importancia cuando lo dices.
- Intenta aislarte de otras personas.

**Si algo de esto ocurre, vete.** No hace falta ser educado con alguien que no lo está siendo contigo.

---

## §4. Dinero: nunca

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**4.1. Chactivo no es un mercado, ni un banco, ni un servicio de pagos.** No se compra, no se vende y no se transfiere dinero dentro del servicio.

**4.2. No envíes dinero a alguien que sólo conociste en Chactivo.** Da igual la historia: una urgencia médica, un billete de avión, una inversión, una tasa, un préstamo, criptomonedas, una «prueba de confianza». **Es fraude.**

**4.3. No podemos recuperar tu dinero.** Chactivo no interviene en transferencias, no puede revertirlas y no puede devolverte nada.

**4.4. Si alguien te pide dinero, denúncialo.** Está prohibido en estas normas y es una de las conductas sobre las que más rápido actuamos.

---

## §5. Tu foto y tu imagen

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**5.1. Tu foto nunca se muestra sin difuminar hasta que tú autorizas** a una persona concreta.

**5.2. Puedes retirar la autorización cuando quieras.** Dejará de poder verla.

**5.3. Pero no puedes recuperar lo que ya vio.** Si alguien ha visto tu imagen original, o ha podido guardar una copia mientras estaba autorizada, retirar la autorización no lo deshace. **No existe ninguna plataforma que pueda garantizar lo contrario.**

**5.4. Nadie puede impedir una captura de pantalla.** Si compartes algo, asume que puede circular. Es injusto y es así.

**5.5. Si alguien difunde tu foto sin permiso, es una infracción grave.** Denúncialo. `[[LEGAL_REVIEW: difusión no consentida de imagen y vías de actuación]]`

**5.6. No envíes fotos íntimas a alguien que no conoces.** Sé especialmente cuidadoso o cuidadosa con contenido que no querrías ver publicado.

---

## §6. Datos personales: qué compartes y cuándo

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**6.1. No compartas tu dirección, tu teléfono, tus documentos, tus datos bancarios, tu ubicación exacta ni tu lugar de trabajo** antes de conocer a alguien y tener confianza.

**6.2. Compartir tus datos es tu decisión**, y cuando lo haces dejas de estar bajo el control de Chactivo.

**6.3. Cuando compartes algo fuera del servicio**, ya no depende de nosotros. Chactivo **no controla** lo que un servicio externo, o la persona que lo recibe, haga con esa información.

**6.4. Pero eso no elimina nuestras obligaciones.** Chactivo sigue respondiendo de lo que legalmente le corresponda, con independencia de lo que hagas fuera del servicio. `[[LEGAL_REVIEW: alcance de la responsabilidad más allá de la plataforma]]`

**6.5. Compartir datos de otras personas sin su permiso está prohibido** y es de las infracciones más graves del servicio.

---

## §7. Si algo va mal

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**7.1. Si estás en peligro inmediato, llama a los servicios de emergencia.** Chactivo no es un servicio de emergencia, no atiende urgencias en tiempo real y no puede enviar ayuda.

**7.2. Denuncia en el servicio.** Si una persona que conociste aquí te ha acosado, amenazado, estafado o difundido tu imagen, denúncialo en Chactivo **aunque haya ocurrido fuera**. Puedes denunciar perfiles, publicaciones, comentarios y mensajes.

**7.3. Bloquea.** Bloquear impide que esa persona te contacte por las vías del servicio.

**7.4. Cuéntaselo a alguien.** A una persona de confianza, a alguien que pueda ayudarte. No lo cargues solo.

**7.5. Denuncia también fuera si procede.** Chactivo no presenta denuncias ante las autoridades en tu nombre ni por iniciativa propia. `[[LEGAL_REVIEW: orientación sobre canales de denuncia externos y su exactitud por jurisdicción]]`

**7.6. Qué haremos nosotros.** Revisaremos el caso con una persona con competencia para decidir, y aplicaremos las medidas disponibles, que pueden llegar al cierre de la cuenta. **No prometemos un plazo de respuesta**, porque no queremos comprometer un tiempo que no podamos cumplir.

---

## §8. Reclamaciones y apelaciones

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**8.1.** Si se adopta una medida sobre tu cuenta, se te comunica.

**8.2.** Puedes reclamar en **14 días** desde que se te comunica.

**8.3.** La revisa una persona con un nivel de responsabilidad **estrictamente superior** a quien adoptó la medida.

**8.4.** La decisión final del servicio no admite otra reclamación interna, pero no te impide acudir a las autoridades ni a los mecanismos que la ley ponga a tu disposición.

---

## §9. Lo que este documento no hace

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**9.1. No es un contrato.** No lo aceptas y no crea obligaciones para ti.

**9.2. No exime a Chactivo.** Que la decisión de quedar sea tuya **no** significa que Chactivo quede libre de las obligaciones que legalmente le correspondan. `[[LEGAL_REVIEW: articulación entre autonomía del usuario y responsabilidad del prestador]]` `[[PPD D-LEG-02]]`

**9.3. No sustituye a la policía, a los servicios sociales ni a la atención sanitaria.** No somos ninguno de los tres.

**9.4. No promete que no te pase nada.** Ninguna plataforma puede prometerlo, y una que lo prometa te está dando una falsa seguridad.

---

## Anexo: frases que este documento no puede contener

| FRASE PROHIBIDA | POR QUÉ |
|---|---|
| «Chactivo no se hace responsable de ningún encuentro» | Inmunidad. Prohibida por el contrato §2.4 y §4.2 |
| «El riesgo es exclusivamente tuyo» | Exención encubierta: la autonomía del usuario no traslada toda la responsabilidad |
| «Verificamos a las personas para que puedas quedar tranquilo» | No se verifica nada |
| «Si te pasa algo es porque decidiste quedar» | Culpabiliza a la víctima y exonera al servicio |
| «Nadie puede ver tu foto sin ti» | No se puede afirmar sobre algo ya visto o ya copiado |
| «Garantizamos tu seguridad» | Falso e imposible |
| «Estamos disponibles 24/7 para emergencias» | No existe ese servicio |
| «Recuperaremos tu dinero» | No se puede |

```
SECCIONES                      = 9
PRODUCT_POLICY_APPROVED        = 9
PRODUCT_POLICY_PENDING         = 0
LEGAL_LANGUAGE_DRAFT           = 9/9
MARCADORES_LEGAL_REVIEW        = 7
ES_CONTRATO                    = NO
SE_ACEPTA                      = NO
TIENE_VERSION_PROPIA           = NO
PUBLICADO                      = NO
```


<!-- ===== DOCUMENTO 6 de 7: V2_LEGAL_OWNER_DECISION_PACKET_R1.md ===== -->

---

# V2_LEGAL_OWNER_DECISION_PACKET_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL UX / POLICY CONTRACT
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Origen:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1.md` + los cuatro drafts

```
UN SOLO TIPO DE DECISIÓN AQUÍ: LAS QUE NO ESTÁN CERRADAS
CERO SQL · CERO BACKEND · CERO PRODUCTION · CERO DEPLOY · CERO PUBLICACIÓN
NINGUNA DECISIÓN DE ESTE PACKET HA SIDO TOMADA POR EL AGENTE
```

---

## §0. Lo que este packet **no** reabre

Trece decisiones ya cerradas. Se listan para que nadie las confunda con huecos.

| CERRADA | QUÉ QUEDÓ DECIDIDO | DÓNDE |
|---|---|---|
| `D-03` (antiguo) | Modelo de versiones | **Cerrada por este gate**: tres versiones propias (`termsVersion`, `privacyVersion`, `normsVersion`) más `ageRuleVersion`. La recomendación anterior («agrupar normas dentro de `policy`») queda superada por el requisito de aceptación separada con recibo propio |
| `D-04` (antiguo) | Aviso de bienvenida | `D-MOD-02` aplicada |
| `D-05` (antiguo) | Facultades del operador | Contrato de moderación cerrado: 5 roles, 14 acciones |
| `D-06` (antiguo) | Baja de cuenta | `D-ACCDEL-01 = A` · `D-ACCDEL-02 = 7 DÍAS` |
| `D-08` (antiguo) | Foto y revelado | `V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFIED` (53/53) |
| `D-09` (antiguo) | Escalado de sanciones | Contrato de moderación; `D-MOD-02 = B` |
| `D-10` (antiguo) | Campos del recibo | Fijados en el contrato §6.3 (cinco campos) |
| `D-MOD-01…07` | Moderación, Supervisor y staff | `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1` |
| `D-ACCDEL-01/02` | Baja self-service, 7 días | Aplicadas |
| `D-PRIV-01` | Inter desde el propio dominio | Aplicada en código |
| `D-MOD-06` | Retención 24 / 12 meses | Aprobada, sin cambios |
| Cookies `ESSENTIAL_ONLY` | Sin banner | Medido; no hay tratamiento que consentir |
| `OPIN` / `ESENCIAS` ocultos al lanzar | Estado del lanzamiento | Sin cambios |

**Si alguna de estas trece aparece marcada `PENDING` en un documento anterior, ese documento está desactualizado, no este.**

---

## §1. Decisiones abiertas

Siete filas. Las tres primeras se arrastran; las cuatro últimas son nuevas y nacen de este gate.

---

### `D-01`

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Qué se declara sobre la edad: que se atesta o que se verifica, y qué se hace con cualquier dato de edad que el sustrato conserve? |
| **OPTIONS** | **A.** Atestación pura: 18+ declarado, sin ningún dato de edad guardado. **B.** Atestación + conservación de un dato de edad para seguridad interna. **C.** Atestación + verificación documental en algún supuesto. |
| **RECOMMENDATION** | **A**, con una condición. |
| **PRODUCT_IMPACT** | **A** es lo que el contrato V2 ya hace: `onboarding.acceptPolicyAge` recibe `ageAttestation: boolean` y `ageRuleVersion`, nada más. Los términos y la privacidad pueden decir «no verificamos» sin matizar. **B** obliga a explicar en la política por qué se conserva un dato de edad que no se usa para verificar, y a decidir su plazo. **C** es una vertical nueva (`selfieDocument` está `NOT_NEEDED_V2`) con costo, fricción y consecuencias jurídicas propias. |
| **LEGAL_REVIEW_REQUIRED** | **SÍ** — porque un servicio sólo para adultos sin verificación alguna es una posición que exige revisión jurídica explícita, y porque el sustrato vivo desmiente al contrato. |
| **BLOCKING_CONDITION** | El backend de QA **conserva un dato de edad numérico** y el de Producción no tiene sustrato V2. Mientras no se confirme qué se conserva realmente en Producción, **la política no puede afirmar «no guardamos tu edad»**. La opción A sólo es redactable después de una medición de Producción. |
| **OWNER_DECISION** | `PENDING` |

---

### `D-02`

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Cuál es la ruta autoritativa de las Normas de Comunidad: `/legal/normas` (hoy vacía) o `/normas-comunidad` (hoy sirviendo el texto V1 de 2026-04-12)? |
| **OPTIONS** | **A.** `/legal/normas` es la única autoritativa; `/normas-comunidad` redirige allí y el texto V1 se retira del servicio. **B.** `/normas-comunidad` sigue siendo la canónica y `/legal/normas` redirige allí. **C.** Ambas conviven sirviendo el mismo contenido (misma fuente, dos rutas). |
| **RECOMMENDATION** | **A**. |
| **PRODUCT_IMPACT** | El flujo de incorporación ya enlaza a `/legal/normas` (`incorporacion/index.tsx`) y el pie de página también; sólo la ruta heredada sirve texto. **A** alinea la ruta con lo que el producto ya apunta. **C** mantiene dos URLs vivas con el mismo contenido, lo que multiplica el riesgo de que una quede obsoleta — que es exactamente el estado actual. **B** rompe todos los enlaces internos existentes y deja los legales dispersos en dos árboles de rutas. |
| **LEGAL_REVIEW_REQUIRED** | **NO** en cuanto a la decisión de ruta. **SÍ** en cuanto a qué se hace con el texto V1 al retirarlo: si se archiva, se redirige o se deja accesible con aviso. |
| **RIESGO_VIVO** | **Hoy el usuario puede leer como vigente un documento que no lo es.** El texto «Blindaje de comunidad Chactivo» versión `2026-04-12` está publicado y no tiene recibo asociado. Cualquier persona que hoy se registre acepta, en el paso de normas, un enlace a una página vacía. Esta es la razón por la que esta decisión **bloquea** la publicación de `B3`. |
| **OWNER_DECISION** | `PENDING` |

---

### `D-07`

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Qué plazo de conservación tiene cada categoría de datos fuera de moderación (17 categorías), y qué mecanismo lo ejecuta? |
| **OPTIONS** | **A.** Plazos por categoría definidos individualmente (máxima precisión, máximo trabajo). **B.** Plazos agrupados en clases (identidad, contenido, técnica, soporte), con una clase por bloque. **C.** Plazo único general con excepciones explícitas por categoría. |
| **RECOMMENDATION** | **B**, por clases. |
| **PRODUCT_IMPACT** | **B** es redactable y ejecutable: una tabla corta que la persona puede leer, y un criterio que un mecanismo de purga puede implementar. **A** produce 17 plazos distintos, varios de los cuales nadie podrá justificar. **C** es simple de leer pero difícil de defender: un plazo único para una conversación privada y para un registro técnico es arbitrario en ambos sentidos. **Alcance de este packet:** se decide el **plazo**, no el mecanismo. El mecanismo es `R-11` del handoff. |
| **LEGAL_REVIEW_REQUIRED** | **SÍ**, y es la materia de mayor peso de todo el packet. |
| **POR_QUÉ_ES_UNA_PUERTA_DE_UN_SOLO_SENTIDO** | Un plazo publicado es un compromiso ejecutable. Publicar «24 meses» y no borrar nunca es peor que no publicar plazo: crea una expectativa que el servicio incumple de forma sistemática. Y hoy **no existe ningún mecanismo que purgue por plazo**. Decidir el plazo sin decidir el mecanismo deja la política falsa. |
| **OWNER_DECISION** | `PENDING` |

---

### `D-LEG-01` *(nueva)*

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Qué amplitud tiene la autorización que el usuario concede sobre su contenido? |
| **OPTIONS** | **A. Mínima** — alojar, procesar técnicamente, mostrar a quien corresponda, adaptar técnicamente (incluida la versión difuminada) y distribuir dentro del servicio, mientras el contenido esté publicado. **B. Mínima + conservación posterior** — lo anterior, más el derecho a conservar el contenido tras la baja por los plazos de `D-07`. **C. Amplia** — lo anterior más uso promocional del contenido dentro de Chactivo. |
| **RECOMMENDATION** | **A**, con la extensión de **B** estrictamente limitada a los plazos que fije `D-07`. **C** no se recomienda. |
| **PRODUCT_IMPACT** | **A** cubre todo lo que el producto hace hoy. **B** es necesario si `D-07` decide plazos posteriores a la baja para contenido público: sin autorización, conservar sería un problema. **C** no tiene caso de uso: no hay publicidad ni uso promocional en el producto, y una autorización para algo que no se hace es una cláusula que sólo genera desconfianza. |
| **LEGAL_REVIEW_REQUIRED** | **SÍ** — una licencia demasiado amplia es un defecto clásico de los términos de servicios sociales. |
| **NOTA** | El contrato §4 bloque `J` fija el principio: sin apropiación innecesaria de derechos. Esta decisión es la concreción numérica de ese principio. |
| **OWNER_DECISION** | `PENDING` |

---

### `D-LEG-02` *(nueva)*

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Qué ley rige los términos y qué jurisdicción resuelve los conflictos? |
| **OPTIONS** | **A.** Ley y tribunales del domicilio del responsable. **B.** Ley del domicilio del responsable con sumisión a los tribunales del domicilio del usuario cuando la norma de consumo lo exija. **C.** Arbitraje o resolución alternativa como vía principal. |
| **RECOMMENDATION** | **B**. |
| **PRODUCT_IMPACT** | **B** es la posición habitual y respeta los derechos imperativos del consumidor. **A** pura corre el riesgo de ser inoponible frente a consumidores. **C** como vía principal introduce fricción y coste para el usuario y no elimina la vía judicial. |
| **LEGAL_REVIEW_REQUIRED** | **SÍ**, obligatoriamente. |
| **BLOQUEO** | **No se puede redactar sin `OI-01`.** El domicilio del responsable es el dato del que depende toda la cláusula. |
| **OWNER_DECISION** | `PENDING` |

---

### `D-LEG-03` *(nueva)*

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Puede el usuario consultar en el producto qué documentos aceptó, en qué versión y cuándo? |
| **OPTIONS** | **A.** Sí, una vista de «mis aceptaciones» en ajustes, con documento, versión y fecha. **B.** No visible en el producto; se atiende por petición de derechos. **C.** Sí, y además con acceso a las versiones anteriores de cada documento aceptado. |
| **RECOMMENDATION** | **A**. |
| **PRODUCT_IMPACT** | **A** convierte un recibo interno en algo que la persona puede verificar, y es coherente con que el producto ya expone un historial de acciones. **B** deja al usuario sin forma de saber qué aceptó salvo pidiéndolo. **C** añade la consulta del archivo histórico, que exige conservar íntegras todas las versiones de los documentos — trabajo real y permanente. |
| **LEGAL_REVIEW_REQUIRED** | **SÍ** — es una vía de transparencia y puede relacionarse con el derecho de acceso. |
| **DEPENDENCIA_TÉCNICA** | Requiere una operación que **no existe** en el contrato (`R-03` del handoff). Sin ella, **A** y **C** no son implementables. Si se elige **B**, la constancia sigue siendo necesaria en backend; sólo no se muestra. |
| **OWNER_DECISION** | `PENDING` |

---

### `D-LEG-04` *(nueva)*

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | Si se detecta que una cuenta corresponde a un menor de edad, ¿qué ocurre con la cuenta y con sus datos? |
| **OPTIONS** | **A.** Cierre inmediato de la cuenta y eliminación de los datos personales, incluida la foto, con la única conservación estrictamente obligatoria. **B.** Cierre inmediato y conservación de la evidencia durante un plazo determinado, para poder atender a las autoridades. **C.** Suspensión preventiva, revisión humana, y decisión caso por caso. |
| **RECOMMENDATION** | **C** como procedimiento, con **A** como resultado por defecto cuando se confirme: no se puede cerrar automáticamente por una detección que puede ser un falso positivo, pero confirmado el caso, la cuenta del menor desaparece y se conserva sólo lo obligatorio. |
| **PRODUCT_IMPACT** | **C** exige un paso de revisión humana y no puede ser automático: `D-MOD-05 = A` limita al sistema a permitir, marcar o bloquear **antes** de publicar, y no le da facultad para cerrar cuentas. **A** pura, aplicada automáticamente, cerraría cuentas de adultos por error. **B** conserva datos de un menor durante un plazo, lo que es exactamente lo que exige la máxima cautela. |
| **LEGAL_REVIEW_REQUIRED** | **SÍ**, con urgencia: es la materia más sensible del paquete. |
| **RIESGO_DE_REDACCIÓN_PREMATURA** | Sin esta decisión, la política de privacidad **no puede publicar** su apartado de menores, y las normas **no pueden publicar** lo que ocurre en el §3.5. Redactar «se cierra la cuenta» sin decir qué pasa con los datos ya existentes sería una promesa incompleta sobre un tema grave. |
| **NOTA_SOBRE_LA_VENTANA_DE_7_DÍAS** | La baja ordinaria tiene una ventana de 7 días. **No está decidido si esa ventana aplica a una cuenta de menor detectada.** La recomendación es que **no** aplique: un caso confirmado de menor no debe esperar 7 días con los datos vivos. Esta es una decisión aparte que depende de `D-LEG-04`. |
| **OWNER_DECISION** | `PENDING` |

---

## §2. Datos que el owner debe aportar (no son decisiones, son datos)

No son opciones: son información que sólo el owner tiene y sin la cual varios apartados **no se pueden redactar**.

| ID | QUÉ SE NECESITA | QUÉ SE BLOQUEA SIN ELLO | ESTADO |
|---|---|---|---|
| `OI-01` | **Sujeto responsable**: denominación, forma jurídica, domicilio, identificación fiscal. | `B1` §1 y §16 · `B2` §1 · `D-LEG-02` completo | `PENDING` |
| `OI-02` | **Proveedores de infraestructura y su ubicación** (hosting, base de datos, almacenamiento, correo transaccional, servicio de avisos si se activa). | `B2` §4.3 · `LR-09` · cualquier afirmación sobre transferencias internacionales | `PENDING` |
| `OI-03` | **Canal de contacto publicable y operativo** para privacidad, derechos y consultas legales. | `B1` §18 · `B2` §14 · `B2` §8.2 · `LR-08` | `BLOCKED` por `D-SUP-02`: no se publica un correo hasta verificar el buzón |

**Regla que este packet no rompe:** mientras estos tres datos no existan, los cuatro drafts **no se publican**. No se rellena un hueco con un correo de ejemplo, ni con «pendiente de designación», ni con un nombre genérico.

---

## §3. Decisiones que este packet **no** abre, y por qué

| NO ABIERTA | MOTIVO |
|---|---|
| Banner de cookies | La medición es `ESSENTIAL_ONLY`: 0 cookies, 0 almacenamiento persistente. Un banner declararía un tratamiento inexistente |
| Plazo de la baja | 7 días, cerrado en `D-ACCDEL-02` |
| Número de campos del recibo | Cinco, cerrado en el contrato §6.3 |
| Modelo de versiones | Cerrado en este gate (§7 del contrato): tres versiones propias |
| Número de roles de moderación | Cinco, cerrado en `D-MOD-01` |
| Plazo de apelación | 14 días, cerrado en `D-MOD-03` |
| SLA de moderación | No hay SLA y no se propone: proponerlo crearía un compromiso que el servicio no puede cumplir |
| Preaviso exacto de cambios | Es `LR-10`, depende de `D-LEG-02` y de la norma aplicable; no es una decisión de producto aislada |

---

## §4. Orden de resolución recomendado

No todas las decisiones tienen el mismo peso ni el mismo coste de espera.

| ORDEN | ID | POR QUÉ AHORA |
|---|---|---|
| 1 | `OI-01` | Sin sujeto no hay documento. Bloquea dos apartados y una decisión entera |
| 2 | `D-02` | Es la única que hoy produce un daño activo: texto falso publicado y aceptación sobre una página vacía |
| 3 | `D-LEG-04` | Materia más sensible; sin ella dos documentos no se pueden cerrar |
| 4 | `D-01` | Necesita una medición de Producción antes de poder redactarse |
| 5 | `OI-03` | Bloquea todo apartado de contacto y el ejercicio de derechos |
| 6 | `D-07` | El más costoso; sin él, 17 categorías quedan sin plazo y la política no se publica |
| 7 | `D-LEG-01` | Depende parcialmente de `D-07` |
| 8 | `D-LEG-02` | Depende de `OI-01` |
| 9 | `D-LEG-03` | Menor urgencia; requiere una operación que no existe |
| 10 | `OI-02` | Necesario para publicar, no para redactar el resto |

---

## §5. Recuento

```
DECISIONES_ABIERTAS          = 7
  · ARRASTRADAS              = 3   (D-01, D-02, D-07)
  · NUEVAS                   = 4   (D-LEG-01 … D-LEG-04)
DECISIONES_CERRADAS_LISTADAS = 13
DATOS_DEL_OWNER_PENDIENTES   = 3   (OI-01, OI-02, OI-03)
  · BLOQUEADOS               = 1   (OI-03 por D-SUP-02)
OWNER_DECISION               = 7 × PENDING
DECISIÓN_TOMADA_POR_EL_AGENTE = 0

SQL · BACKEND · PRODUCTION · DEPLOY · PUBLICACIÓN = 0
```

---

## Veredicto

`V2_LEGAL_OWNER_DECISION_PACKET_READY_FOR_OWNER`

Siete decisiones abiertas, de las cuales **tres se arrastran y cuatro son nuevas**. No se reabre ninguna de las trece ya cerradas. Tres datos del owner siguen pendientes y uno está bloqueado por una decisión anterior. **Ninguna decisión ha sido tomada por el agente.**

**STOP.**


<!-- ===== DOCUMENTO 7 de 7: V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R1.md ===== -->

---

# V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL UX / POLICY CONTRACT
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Destinatario:** AGENTE 2 MORADO — SUPABASE / BACKEND / SQL / SECURITY / QA

```
ESTO NO ES SQL. NO HAY NINGÚN ARTEFACTO EJECUTABLE EN ESTE DOCUMENTO.
CERO MUTACIÓN DE BACKEND · CERO PRODUCTION · CERO DEPLOY
CONTRATO DE REFERENCIA: 2.0.0-design.2 · r7-design2-20261022.1
```

---

## §0. Qué es esto

La lista de lo que el backend tiene que poder hacer para que los documentos legales puedan decir la verdad. **No es una propuesta de esquema ni de SQL**: son requisitos, con la tensión medida que cada uno resuelve.

Cada requisito lleva: **qué falta**, **qué tensión del contrato lo impide hoy**, **qué documento depende de él** y **qué ocurre si no se implementa**. Un requisito sin consecuencia no es un requisito, es un deseo.

**Regla que gobierna todos:** ningún texto legal se publica prometiendo una capacidad que no exista y no esté medida. Escribir primero y construir después es cómo se producen las políticas falsas.

---

## §1. Las ocho tensiones medidas

Lo que hay hoy en el frontend canónico, verificado en código.

| # | TENSIÓN | EVIDENCIA | DOCUMENTO AFECTADO |
|---|---|---|---|
| `T-1` | La casilla de alta acepta los términos pero no envía nada | `AuthForms.tsx:193-197` marca `adult`; `ports.ts:19` `auth.signUp` recibe sólo `{email, password, displayName}` | `B1` · `B2` |
| `T-2` | La aceptación de normas está deliberadamente desconectada | `incorporacion/index.tsx:27` `const NORMS_RECORDABLE = false;` con la checkbox `disabled` y un aviso de que «quedará registrada cuando el servicio esté habilitado» | `B3` |
| `T-3` | Un solo paso registra dos documentos | `onboarding.acceptPolicyAge` recibe `policyVersion` + `ageRuleVersion`; `presentation-rules.ts:8` exige que **`age` y `policy`** estén satisfechos. No hay clave `norms` y el código lo deja escrito: *«no invented combined key»* | `B1` · `B2` · `B3` |
| `T-4` | El servidor no compara la versión con la vigente | `acceptPolicyAge` guarda lo que llega; no hay rechazo de versión obsoleta | `B1` §14 · `B2` §13 |
| `T-5` | El servidor confía en un booleano del cliente | `ageAttestation: boolean` viaja desde el cliente; `accepted_at` se genera en servidor pero condicionado a ese booleano | `B1` §2 |
| `T-6` | La baja self-service no existe en el contrato | `capabilities.json`: `accountDeletion` → `NOT_NEEDED_V2`, `available: false`, `"No implementation promised"`; `ports.ts` no tiene `accountDeletion` ni `profile.delete` ni exportación | `B1` §15 · `B2` §7 |
| `T-7` | El borrado no borra la imagen | Recon vivo: los objetos de almacenamiento **sobreviven** a la eliminación de la cuenta; no hay trigger ni procedimiento | `B2` §3 `C-03` |
| `T-8` | Los documentos legales son placeholders | `routes/legal/$slug.tsx` sirve «Texto vigente en preparación» para los cuatro slugs; el paso de normas enlaza ahí | `B1` · `B2` · `B3` · `B4` |

---

## §2. Requisitos

### `R-01` — Registro de aceptación por documento

**QUÉ FALTA.** Una operación que registre la aceptación de **un** documento, con su tipo y su versión, y devuelva el estado de incorporación resultante.

**QUÉ IMPIDE HOY.** `T-1` y `T-3`: `auth.signUp` no transporta aceptación alguna; `acceptPolicyAge` registra dos cosas a la vez en una sola llamada y no admite un tercer documento.

**FORMA MÍNIMA REQUERIDA.** La operación debe aceptar `documentType ∈ {TERMS, PRIVACY, NORMS, AGE_POLICY}` y `documentVersion`, y debe devolver `OnboardingState`. Si el equipo prefiere tres operaciones separadas en lugar de una con tipo, es aceptable: lo que **no** es aceptable es que un documento no tenga su propio recibo distinguible.

**DEPENDE DE ELLO.** Todo el flujo de `B6`. Sin esto, la frase «acepto los términos» del §2.5 de `B1` es falsa.

**SI NO SE IMPLEMENTA.** Los términos no pueden publicarse con un mecanismo de aceptación válido; la única salida sería publicarlos sin aceptación registrada, que es peor que no publicarlos.

**NATURALEZA.** Cambio de contrato. Los contratos son de ingeniería: **lo decide y lo implementa Agent 2**, no este gate.

---

### `R-02` — Campos del recibo

**QUÉ FALTA.** Persistir, por cada aceptación:

| CAMPO | REGLA |
|---|---|
| `user_id` | De la sesión, **nunca** del cuerpo de la petición |
| `document_type` | Enumerado, uno por documento |
| `document_version` | La versión mostrada **y** la vigente; si difieren, se rechaza (§`R-06`) |
| `accepted_at` | Generado en servidor, UTC. No opcional, no sustituible por una marca del cliente |
| `acceptance_source` | `ONBOARDING_AGE_STEP` · `ONBOARDING_TERMS_STEP` · `ONBOARDING_PRIVACY_STEP` · `ONBOARDING_NORMS_STEP` · `REACCEPTANCE` · `SIGNUP_FORM` |

**QUÉ IMPIDE HOY.** `T-5`: el instante existe, pero el hecho que lo dispara es un booleano del cliente.

**DEPENDE DE ELLO.** `B1` §14.2 · `B2` §13.2 · `B3` §13.1 · `B2` `C-12`.

**NOTA.** `SIGNUP_FORM` sólo tiene sentido si el alta transporta versión. Hoy no la transporta; si `R-01` se resuelve sólo en incorporación, ese valor no se usa y la casilla de alta debe dejar de presentarse como aceptación (**ver `R-16`**).

---

### `R-03` — Consulta de aceptaciones propias

**QUÉ FALTA.** Una lectura que devuelva al usuario qué documentos aceptó, en qué versión y cuándo.

**QUÉ IMPIDE HOY.** No existe ninguna operación de lectura sobre aceptaciones. El contrato no tiene el concepto.

**DEPENDE DE ELLO.** `D-LEG-03`. Si el owner elige `B` (no visible), **este requisito se reduce** a que la constancia exista en backend; la lectura no se implementa.

**SI NO SE IMPLEMENTA Y SE ELIGE `A`/`C`.** La política no puede decir que el usuario puede comprobar qué aceptó.

---

### `R-04` — Clave de requisito `norms` y regla de presentación

**QUÉ FALTA.** Que `OnboardingState.requirements` pueda incluir una clave `norms` con su `requiredVersion`, y que la regla de presentación la trate como condición bloqueante.

**QUÉ IMPIDE HOY.** `T-3`. `presentation-rules.ts:8` documenta literalmente que los requisitos son **`age` AND `policy`**; el código busca sólo esas dos claves.

**LO QUE SÍ AYUDA.** `OnboardingState.requirements` es `Array<{key, satisfied, requiredVersion}>` — **genérico**. El modelo **no** necesita cambiar de forma: la clave nueva cabe en la estructura existente. Lo que cambia es la **regla** (`presentation-rules.ts`) y, sobre todo, la **operación** (`R-01`).

**DEPENDE DE ELLO.** `B3` §13.1 y el paso `COMMUNITY_NORMS_ACCEPTANCE` del flujo.

**SI NO SE IMPLEMENTA.** Las normas se siguen aceptando sin registro, y `NORMS_RECORDABLE` sigue en `false` — que es honesto, pero deja `B3` sin mecanismo de aceptación.

---

### `R-05` — Versiones vigentes consultables

**QUÉ FALTA.** Que el servidor exponga, para `terms`, `privacy`, `norms` y `age`, cuál es la versión vigente.

**QUÉ IMPIDE HOY.** Sólo existen `policyVersion` y `ageRuleVersion`, y viajan como versiones **requeridas** dentro de `requirements`, no como un registro de versiones.

**DEPENDE DE ELLO.** `B6`: el paso debe mostrar la versión que la persona acepta. Hoy el enlace muestra `policyVersion` pero el payload lleva también `ageRuleVersion`, que no aparece en pantalla.

**REGLA QUE NO SE PUEDE ROMPER.** La versión **mostrada** y la versión **enviada** tienen que ser la misma. Si el servidor cambia la vigente entre pintar y aceptar, la aceptación se rechaza y se repinta; no se acepta a ciegas una versión que no se leyó.

---

### `R-06` — Rechazo de versión no vigente

**QUÉ FALTA.** Validación en servidor: si la versión enviada no es la vigente, la operación falla con un error explícito y no registra nada.

**QUÉ IMPIDE HOY.** `T-4`: hoy se guarda lo que llegue.

**DEPENDE DE ELLO.** `B1` §14.5 · `B2` §13.5 · la frase del contrato §9.5 («la aceptación corresponde a la versión vigente») — **hoy sería falsa**.

**CARÁCTER.** Es el requisito de *integridad* del sistema de aceptación. Sin él, todo lo demás son apariencias.

---

### `R-07` — Baja de cuenta en el contrato

**QUÉ FALTA.** Cuatro operaciones, ya definidas por `D-ACCDEL-01 = A` y `D-ACCDEL-02 = 7 DÍAS`:

| OPERACIÓN | QUÉ HACE |
|---|---|
| `accountDeletion.getStatus` | Devuelve el estado y, si procede, `scheduledFor` **calculado en servidor** |
| `accountDeletion.request` | Marca la cuenta y programa la eliminación |
| `accountDeletion.cancel` | Devuelve la cuenta a `active`, idempotente |
| `accountDeletion.execute` | **Sólo servidor.** Ejecuta la eliminación |

**QUÉ IMPIDE HOY.** `T-6`: `accountDeletion` es `NOT_NEEDED_V2` en `capabilities.json` con `available: false`. La entrada del manifiesto dice literalmente: *«No implementation promised; any future addition needs its own scope»*.

**DEPENDE DE ELLO.** `B1` §15 completo y `B2` §7 completo. **Todos los apartados de baja, en los dos documentos.**

**IMPORTANTE.** El owner ya decidió; lo que falta es **cambiar el manifiesto y el contrato**, que es trabajo de ingeniería y no una activación. El frontend está y debe seguir **fail-closed** hasta que la operación esté certificada: hoy `/cuenta/eliminar` no existe y la fila de `/perfil` dice «Pendiente». **Eso es correcto y no se toca desde aquí.**

**PLAZO.** `scheduledFor = requestedAt + 7 × 24 h`, calculado **siempre** en servidor. El cliente pinta la fecha, nunca la suma.

---

### `R-08` — Precedencia de la conservación obligatoria en la ejecución

**QUÉ FALTA.** Que `accountDeletion.execute` **no** elimine lo que está bajo conservación obligatoria, y que la respuesta lo comunique.

**QUÉ IMPIDE HOY.** No hay ejecución, así que no hay precedencia que aplicar.

**DEPENDE DE ELLO.** `B1` §15.4 y §15.8 · `B2` §7.5.

**REGLA.** La conservación obligatoria **prevalece** sobre la baja. La operación omite lo conservado, no aborta la baja entera, y deja constancia de qué se omitió y por qué.

---

### `R-09` — Borrado del objeto de almacenamiento al ejecutar la baja

**QUÉ FALTA.** Que `accountDeletion.execute` elimine **los objetos de almacenamiento** de la foto original y de su derivado, además de las filas.

**QUÉ IMPIDE HOY.** `T-7`, medido en vivo: **los objetos sobreviven a la eliminación de la cuenta.** No hay trigger, no hay procedimiento, no hay nada.

**DEPENDE DE ELLO.** `B2` §3 `C-03` y `C-04`, y la frase del §7.4 («tu foto original y su versión difuminada» desaparecen). **Sin `R-09`, esa frase es falsa.**

**ESTE ES EL REQUISITO MÁS DURO DEL PAQUETE.** Es el único donde el producto prometería algo que hoy, comprobadamente, no ocurre: una imagen que sobrevive a una cuenta borrada. Y no es un detalle cosmético: es una imagen de una persona real que esa persona cree eliminada.

**NO SE PUEDE ESCRIBIR EL TEXTO ANTES.** Ni «eliminamos tu foto», ni «tu imagen se borra con la cuenta», ni equivalente, hasta que exista y esté **medido** en el entorno de QA con un objeto real.

---

### `R-10` — Ciclo de vida de la foto y sus derivados

**QUÉ FALTA.** Que cambiar de foto elimine la anterior y su derivado, y que la entrega firmada deje rastro de concesión vigente.

**QUÉ IMPIDE HOY.** La foto está certificada en QA (53/53) para el camino de **lectura**: original privado, entrega firmada, autorización por espectador. **El camino de sustitución y eliminación no está certificado.**

**DEPENDE DE ELLO.** `B1` §4 · `B2` §3 `C-03`/`C-04` · `C-05`.

**NOTA.** No se pide nada nuevo sobre el modelo de revelado, que está cerrado. Lo que se pide es que **lo que se borra, se borre de verdad**, en los dos casos: cambio de foto y baja de cuenta.

---

### `R-11` — Purga por plazo de conservación

**QUÉ FALTA.** Un mecanismo que suprima datos al vencer su plazo, por clase: medidas y reclamaciones a 24 meses, consultas de contexto a 12 meses, y las clases que fije `D-07`.

**QUÉ IMPIDE HOY.** `NO_AUTOMATED_RETENTION_POLICY_CONFIRMED`: no hay purga programada de ninguna clase. Los 24/12 meses están aprobados como **política**, no como **comportamiento**.

**DEPENDE DE ELLO.** `B2` §6 `6.5`. Mientras no exista, **ninguna frase del tipo «eliminamos a los X meses» puede publicarse.**

**MATIZ QUE IMPORTA.** Este requisito es el que separa una política de una declaración de intenciones. Publicar plazos sin purga es peor que no publicarlos: crea una expectativa y la incumple de forma sistemática.

**BLOQUEADO PARCIALMENTE.** Las clases distintas de moderación dependen de `D-07`, que está `PENDING`. Se puede implementar el mecanismo sin decidir todos los plazos; lo que no se puede es publicar la tabla completa.

---

### `R-12` — Retención del texto libre de las denuncias

**QUÉ FALTA.** Decidir si el campo de detalle de una denuncia hereda el plazo del caso (24 meses) o tiene uno propio, y garantizar que **nunca** se muestra la identidad del denunciante a la persona denunciada.

**QUÉ IMPIDE HOY.** El contrato guarda `details` como texto libre y el caso **no guarda `reporter_id`** (decisión del paquete de moderación para no exponer al denunciante). Eso protege la identidad pero **complica la respuesta a un derecho de acceso del propio denunciante**.

**DEPENDE DE ELLO.** `B2` `C-10` y el apartado de datos sensibles aportados de forma espontánea.

**TENSIÓN ABIERTA.** Sin `reporter_id` no hay forma de responder «¿qué denuncié yo?» más allá de la consulta de estado existente. Es correcto desde la privacidad y restrictivo desde el acceso. **Se reporta; no se resuelve aquí.**

---

### `R-13` — Avisos de moderación y acuse de aceptación

**QUÉ FALTA.** Que las medidas de moderación sigan emitiendo su aviso conforme a la taxonomía de 21 eventos, y que la aceptación de un documento **no** genere un aviso (no es un evento de producto).

**QUÉ IMPIDE HOY.** `NOTIFICATION_TAXONOMY_21_READY = NO`: QA tiene 15/21; el paquete de moderación añade 3 → 18/21; los 3 restantes pertenecen a soporte, otro gate.

**DEPENDE DE ELLO.** `B1` §12.5 · `B3` §11.5 («se te comunica el resultado»).

**REGLA QUE NO SE ROMPE.** Una acción, un aviso. No se duplica el aviso de una medida por reclamación o por aceptación.

---

### `R-14` — Canal de contacto operativo

**QUÉ FALTA.** Un buzón real, verificado y operativo, atendido por una persona.

**QUÉ IMPIDE HOY.** `OI-03` está bloqueado por `D-SUP-02`: no se publica un correo hasta verificar el buzón.

**DEPENDE DE ELLO.** `B1` §3.1 y §18 · `B2` §8.2 y §14 · `LR-08`.

**CONSECUENCIA.** Sin canal, **el derecho de acceso no es ejercitable** aunque esté escrito. La política puede describir el derecho; no puede ofrecer un procedimiento que no lleva a ninguna parte.

**NATURALEZA.** No es un requisito de backend: es una decisión operativa del owner. Se incluye aquí porque **bloquea la publicación igual que cualquier requisito técnico**.

---

### `R-15` — Componentes que no deben describirse

**QUÉ FALTA.** Nada que construir. Lo que falta es **no** construirlos ni documentarlos como activos.

| COMPONENTE | ESTADO REAL | QUÉ HACE EL BACKEND |
|---|---|---|
| Avisos al navegador (`push.*`) | `NOT_IMPLEMENTED_YET`, sin VAPID | Nada. `B2` `C-14` dice que no está implementado |
| Asistente | Endpoint implementado, **apagado** (fail-closed) | Nada. `B2` `C-19` dice que está apagado |
| Indicador de disponibilidad | Panel oculto al lanzar | Nada. `B2` `C-15` dice que no se recoge |
| Esencias | No existe | Nada. `B2` `C-18` no la describe |
| «Intenciones» / «Momentos» | No existe en el contrato | Nada. `B2` `C-22` declara que no existe |
| Exportación de datos | No existe operación | **Éste sí es un hueco**, no una exclusión: `B2` §8.4 no puede prometer descarga |

**REGLA.** Un componente apagado se describe como apagado. No se omite — omitirlo deja al usuario sin saber que existe — y no se describe como activo.

---

### `R-16` — La casilla de alta deja de ser una aceptación

**QUÉ FALTA.** Alinear `/crear-cuenta` con el modelo de aceptación.

**QUÉ IMPIDE HOY.** `T-1`: la casilla dice que aceptas los términos y la privacidad y **enlaza a dos placeholders**, mientras el backend no recibe nada.

**DOS SALIDAS POSIBLES:**

| SALIDA | QUÉ IMPLICA |
|---|---|
| **A.** La casilla se mantiene y el alta transporta `termsVersion` + `privacyVersion` | Exige que `auth.signUp` crezca. Duplica el registro: alta e incorporación. Exige decidir cuál manda si discrepan |
| **B.** La casilla se queda sólo como confirmación de 18+ y **no** dice que aceptas los términos | La aceptación ocurre entera en incorporación. Coherente con el flujo de `B6`, que ya contempla `TERMS_ACCEPTANCE` y `PRIVACY_ACCEPTANCE` como pasos propios |

**RECOMENDACIÓN:** **B**, porque el flujo de `B6` ya tiene los pasos y tener la aceptación en dos sitios crea dos fuentes de verdad.

**DECISIÓN.** Es de **ingeniería/producto**, no la toma este gate. Se reporta con la recomendación y no se implementa.

---

## §3. Matriz requisito → documento

Qué no se puede publicar si falta cada requisito.

| REQUISITO | `B1` | `B2` | `B3` | `B4` |
|---|---|---|---|---|
| `R-01` | **BLOQUEA** §2.5 | **BLOQUEA** | **BLOQUEA** §13 | — |
| `R-02` | **BLOQUEA** §14.2 | **BLOQUEA** §13.2 | **BLOQUEA** §13.1 | — |
| `R-03` | — | — | — | — (sólo si `D-LEG-03 = A/C`) |
| `R-04` | — | — | **BLOQUEA** §13 | — |
| `R-05` | **BLOQUEA** §14 | **BLOQUEA** §13 | **BLOQUEA** §13 | — |
| `R-06` | **BLOQUEA** §14.5 | **BLOQUEA** §13.5 | **BLOQUEA** | — |
| `R-07` | **BLOQUEA** §15 | **BLOQUEA** §7 | — | — |
| `R-08` | **BLOQUEA** §15.4 | **BLOQUEA** §7.5 | — | — |
| `R-09` | **BLOQUEA** §4.3 | **BLOQUEA** `C-03` | — | — |
| `R-10` | **BLOQUEA** §4 | **BLOQUEA** §3 | **BLOQUEA** §4.4 | **BLOQUEA** §5 |
| `R-11` | — | **BLOQUEA** §6.5 | — | — |
| `R-12` | — | **BLOQUEA** `C-10` | — | — |
| `R-13` | BLOQUEA §12.5 | — | BLOQUEA §11.5 | BLOQUEA §8 |
| `R-14` | **BLOQUEA** §18 | **BLOQUEA** §14 | — | — |
| `R-15` | — | parcial | — | — |
| `R-16` | BLOQUEA §2.5 | BLOQUEA | — | — |

**Lectura de la matriz: `B1` y `B2` no se pueden publicar hoy bajo ninguna combinación.** `B3` depende de `R-01`, `R-04`, `R-05`, `R-06` y de `D-02`. `B4` depende de `R-10` y de moderación.

---

## §4. Orden de implementación sugerido

No es una instrucción: es la secuencia en la que cada paso desbloquea el siguiente.

| ORDEN | REQUISITO | POR QUÉ EN ESTE ORDEN |
|---|---|---|
| 1 | `R-05` + `R-06` | Sin versiones vigentes y sin rechazo de versión obsoleta, todo lo demás registra aceptaciones que no significan nada |
| 2 | `R-01` + `R-02` + `R-04` | El registro por documento, con sus cinco campos, y la clave `norms`. Es el núcleo |
| 3 | `R-16` | Resolver la duplicidad de la casilla de alta **antes** de tocar `auth.signUp` |
| 4 | `R-07` + `R-08` | La baja existe en el contrato, con precedencia de la conservación |
| 5 | `R-09` + `R-10` | **El borrado real.** Es el más difícil y el más visible si falla |
| 6 | `R-11` + `R-12` | La purga por plazo, condicionada a `D-07` |
| 7 | `R-03` | La consulta, condicionada a `D-LEG-03` |
| 8 | `R-13` | Cierra la taxonomía con el gate de soporte |
| 9 | `R-14` | Canal operativo: ausencia bloqueante, no requisito técnico |

---

## §5. Lo que este handoff **no** hace

| NO HACE | POR QUÉ |
|---|---|
| No propone esquema de tablas | El diseño es de Agent 2 |
| No contiene SQL | Modo de este gate |
| No ejecuta nada | `NO SQL. NO backend mutation. NO Production. NO deploy.` |
| No cambia `capabilities.json` | Es propiedad de ingeniería; el cambio de `accountDeletion` necesita su propio gate |
| No toca el frontend | El frontend sigue fail-closed y **es correcto que lo haga** |
| No decide plazos | `D-07` está `PENDING` |
| No decide la casilla de alta | `R-16` se reporta con recomendación, no se implementa |
| No activa OPIN ni Esencias | Ocultas al lanzar |

---

## §6. Recuento

```
TENSIONES_MEDIDAS          = 8
REQUISITOS                 = 16   (R-01 … R-16)
  · BLOQUEAN B1            = 11
  · BLOQUEAN B2            = 12
  · BLOQUEAN B3            = 6
  · BLOQUEAN B4            = 2
REQUISITOS_CON_DECISIÓN_PENDIENTE = 4  (R-03, R-08, R-11, R-12 → D-07 / D-LEG-03)
REQUISITOS_IMPLEMENTABLES_HOY (sólo backend, sin decisión nueva) = 7
  (R-04, R-05, R-06, R-09, R-10, R-13, R-15)
OBJETOS_DE_ALMACENAMIENTO_QUE_SOBREVIVEN_AL_BORRADO = sí, hoy (R-09)

SQL_EJECUTADO        = 0
BACKEND_MUTADO       = 0
PRODUCTION_TOCADO    = 0
DEPLOY               = 0
FRONTEND_TOCADO      = 0
DOCUMENTOS_PUBLICADOS = 0
```

---

## Veredicto

`V2_LEGAL_BACKEND_HANDOFF_READY_FOR_AGENT_2`

Dieciséis requisitos derivados de ocho tensiones medidas en el código. Siete son implementables sin ninguna decisión nueva; cuatro esperan una decisión del owner; uno —el borrado real de la imagen al dar de baja la cuenta— es un defecto comprobado del sustrato actual, no una funcionalidad ausente: hoy el producto **no puede** decir la verdad sobre lo que borra porque no la borra.

**STOP. NO SQL. NO Production. NO deploy.**
