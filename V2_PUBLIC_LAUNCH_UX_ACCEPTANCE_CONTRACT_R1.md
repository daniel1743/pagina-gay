# V2 · CONTRATO DE ACEPTACIÓN UX DEL LANZAMIENTO PÚBLICO

**Registro:** `V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_R1`
**Fecha:** 2026-10-28
**Modo:** `PRODUCT_UX_ACCEPTANCE / READ_ONLY / NO_IMPLEMENTATION`
**Base:** HEAD `f2d9d7d1`, frontend canónico `v2-integration/approved`, contrato `2.0.0-design.2`
**Veredicto:** `V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_READY`

> Este documento **no implementa** nada. No modifica frontend, ni backend, ni SQL, ni Supabase, ni Vercel, ni Production. Convierte decisiones ya cerradas en criterios verificables para Agent 1 y para el smoke E2E final.

---

# 0 · Cómo leer este contrato

## 0.1 Base de evidencia

Todo lo que aquí se afirma sobre el comportamiento actual está medido en código, no inferido. Rutas relativas a `v2-integration/approved/src/`.

| Fuente | Qué aporta |
|---|---|
| `contracts/capabilities.json` | 102 capacidades, **`available === true` = 0**, `remoteCertification: false`, `catalogGate: CLOSED_AF2_OWNER_CAPTURE_2026-10-20` |
| `components/v2/AuthForms.tsx` | alta, login, recuperación, restablecimiento: copy y estados |
| `routes/incorporacion/index.tsx`, `routes/incorporacion/foto.tsx`, `components/v2/PhotoPipeline.tsx` | incorporación, 18+, foto |
| `components/v2/EligibilityGate.tsx`, `v2/presentation-rules.ts` | acceso y destinos por estado de sesión |
| `components/v2/layout/AppShell.tsx` | navegación y logout |
| `routes/index.tsx` | landing pública y promesas |
| `routes/legal/$slug.tsx` | documentos legales |
| `components/v2/ResourceView.tsx` | vocabulario canónico de estados |
| `components/v2/ChatShell.tsx`, `ChatParts.tsx`, `SafetyActions.tsx`, `RequestActions.tsx` | chat, solicitudes, bloqueo, reporte |
| `routes/_app/ahora.tsx` | panel de entrada tras login |
| `v2/availability.ts`, `v2/capability.ts`, `v2/streams.ts`, `v2/runtime.tsx` | fail-closed, gating y limpieza de streams |
| `lib/error-page.ts` | página de error SSR |

## 0.2 Convención de identificadores

- `J01`–`J18` — pasos del journey.
- `NS-01`–`NS-08` — estados de no participación.
- `ACC-01`–`ACC-22` — filas del smoke de aceptación.
- `F-01`–`F-2x` — hallazgos, clasificados `LAUNCH_BLOCKER` / `P1_POST_LAUNCH` / `COSMETIC`.

Cada texto marcado `[EXISTE]` está hoy en el código y se cita literal. Cada texto marcado `[PROPUESTO]` es copy que Agent 1 debe escribir tal cual, sin reinterpretarlo.

## 0.3 Tres verdades que condicionan todo el contrato

**1. Hoy no hay un solo recorrido ejecutable.** `gatePorts(createUnavailablePorts())` hace fallar **toda** operación con `BACKEND_NOT_READY`. El primer fallo es `auth.getState`; por eso `EligibilityGate` no resuelve y **ninguna** superficie de `_app` monta su contenido. El usuario ve, en cualquier URL privada, el mismo panel:

> `[EXISTE]` **Muy pronto disponible** — «Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.» — botón «Ir a Entrar».

Esto es correcto **antes** del switch (`PUBLIC_SWITCH_LAST_STEP`). Deja de serlo en el instante en que el sitio se hace público: entonces es un sitio que promete y no entrega. **Este contrato no se cumple por leerlo; se cumple cuando cada `ACC-*` pasa con backend real.**

**2. «Diseñado» no es «alcanzable».** Existe copy correcto que ningún usuario puede llegar a ver porque el botón que lo dispara está deshabilitado. Ejemplos: `[EXISTE]` «Enviar aún no está habilitado. Tu mensaje no se envió.» (`ChatParts.tsx:429`) y `[EXISTE]` «El acceso aún no está habilitado» (`AuthForms.tsx:20-25`). En este contrato, un texto inalcanzable **no cuenta como estado cubierto**.

**3. El estado por defecto del producto es honesto, pero técnico.** El vocabulario de `ResourceView.failureView` es uniforme y no miente: `ONBOARDING_REQUIRED` → «Completa tu incorporación»; `SESSION_CHANGED` → «La sesión cambió»; error reintentable → botón «Reintentar». La debilidad no es que engañe, es que **habla de servicio, sesión y operación** donde el usuario necesita una razón y una salida.

---

# 1 · Journey completo

## 1.1 Tabla maestra

`ESTADO HOY` usa tres valores: **ALCANZABLE** (el paso se puede completar con backend certificado y el copy ya existe), **INCOMPLETO** (el paso existe pero no cierra: no navega, no confirma, no permite reintentar) y **NO EXISTE** (no hay superficie ni copy).

| ID | Ruta | Qué busca el usuario | UI esperada | Acción primaria | Éxito = | Estado hoy |
|---|---|---|---|---|---|---|
| **J01** | `/` | entender qué es y si puede entrar | H1 «Conecta, conversa y comparte.» · 5 accesos bloqueados (Chat, OPIN, Personas, Salas en vivo, Esencias) · línea 18+ · «Crear cuenta es gratis» | Crear cuenta | pulsar «Crear cuenta» | **INCOMPLETO** — anuncia Esencias (0 capacidades) y OPIN (sin certificar); no explica que la cuenta es nueva |
| **J02** | `/crear-cuenta` | crear su cuenta | «Crear cuenta» · «Gratis. Luego completarás tu perfil con una foto.» · Nombre visible / Correo / Contraseña · casilla 18+ y términos | «Crear cuenta» | ver confirmación de correo | **INCOMPLETO** — sin explicación de cuenta nueva; con `confirmationRequired=false` no ocurre nada visible |
| **J03** | `/auth/callback` | confirmar el correo | «Confirmando acceso» | «Consultar confirmación» | ser llevado a `/incorporacion` | **INCOMPLETO** — sin reenvío, sin dirección mostrada, sin tiempo de espera ni error; si la sesión sigue `signed_out` se queda esperando indefinidamente |
| **J04** | `/entrar` | volver a entrar | «Entrar» · «Bienvenido de vuelta a Chactivo.» · Correo / Contraseña | «Entrar» | `/ahora` si elegible, `/incorporacion` si falta incorporación | **INCOMPLETO** — «Bienvenido de vuelta» afirma una cuenta que el usuario V1 no tiene; el mínimo de 8 caracteres del login convierte una contraseña vieja corta en un error de validación |
| **J05** | `/incorporacion` | saber qué le falta | «Completa tu incorporación» · tres pasos · panel según etapa | «Aceptar y continuar» / «Ir a mi foto» | completar incorporación | **INCOMPLETO** — al completar no navega a ningún sitio |
| **J06** | `/incorporacion/foto` | subir su foto | «Tu foto de perfil» · «Es obligatoria. Los demás verán una versión desenfocada; tú decides a quién mostrarla.» | «Elegir foto» → «Subir foto» → «Activar foto» | foto activa | **INCOMPLETO** — «Procesando foto» no se refresca solo; `failed` sin reintento es un callejón sin salida; activar no confirma ni navega |
| **J07** | `/perfil`, `/personas`, `/u/:id` | entender que otros la ven desenfocada | «Principal» + «Otros la ven desenfocada» · en tarjetas «Foto desenfocada» / «Revelado pendiente» | pedir revelado | ver el original | **INCOMPLETO** — el revelado existe con cinco estados, pero nada en la incorporación explica que el original es privado |
| **J08** | `/incorporacion` (etapa `age_policy`) | aceptar 18+ y condiciones | Casilla «Confirmo que cumplo la edad requerida y acepto las condiciones vigentes ({ageRuleVersion}).» | «Aceptar y continuar» | paso marcado «Completado» | **INCOMPLETO** — interpola un número de versión sobre un documento legal vacío |
| **J09** | — | aceptar las normas de la comunidad | debería existir una aceptación explícita de «Normas de la comunidad» | — | — | **NO EXISTE** — el paso se llama «Edad y normas vigentes» pero **no hay casilla ni enlace de normas**; `/legal/normas` es un placeholder |
| **J10** | `/ahora` | ver su resumen | «Hola, {nombre}» · «Lo que está pasando en Chactivo en este momento.» · continuar donde ibas · salas | abrir sala o solicitud | entrar a una conversación | **ALCANZABLE sólo con B5 certificado**; hoy es el destino post-login y hoy no responde |
| **J11** | `/chat/salas/:id` | conversar en público | «Sala» · «Sé el primero en escribir» · compositor «Escribe un mensaje» | «Enviar» | mensaje visible sin recargar | **INCOMPLETO** — el compositor se deshabilita si `rooms.send` no está certificado, sin explicación |
| **J12** | `/personas` → `/u/:id` | pedir un privado | «Personas» · tarjetas con «Foto desenfocada» · «Interés pendiente de habilitación» | «Escribir en privado» | solicitud enviada | **INCOMPLETO** — filtros «Interés mutuo», «Favoritos», «Siguiendo» son decorativos deshabilitados |
| **J13** | `/chat/solicitudes` | aceptar o rechazar | «Recibidas» / «Enviadas» · badges «Pendiente / Aceptada / Rechazada / Cancelada / No vigente» | «Aceptar» / «Rechazar» | conversación abierta | **ALCANZABLE** con `requests.respond` certificado |
| **J14** | `/chat/privados/:id` | conversar en privado | «Chat privado» · «Aún no hay mensajes» · estados «Enviado / Entregado / Leído / Sin confirmación» | «Enviar» | mensaje entregado | **ALCANZABLE** con `privateChat.*` certificado |
| **J15** | `/u/:id`, `/ajustes/bloqueos` | protegerse | «Bloquear» → modal «Bloquear persona» → «Confirmar» · lista «No has bloqueado a nadie» | «Confirmar» | desaparece del resto de la app | **INCOMPLETO** — no hay confirmación de éxito tras bloquear |
| **J16** | `/u/:id`, menú de mensaje, OPIN | reportar | «Denunciar» → «Denunciar contenido» → motivo + «Detalles» → «Enviar denuncia» | «Enviar denuncia» | «Denuncia recibida · {id}» | **ALCANZABLE** con `safety.report` certificado |
| **J17** | cualquier ruta privada | recargar sin perder la sesión | esqueleto de carga y luego la misma pantalla | — | misma pantalla, misma identidad | **NO EXISTE** persistencia: cada recarga vuelve a leer sesión; hoy cae en «Muy pronto disponible» |
| **J18** | menú de cuenta | salir | «Cerrar sesión» | «Cerrar sesión» | `/entrar` sin canales vivos | **INCOMPLETO** — el ítem está deshabilitado; el camino de fallo **no** limpia streams |

## 1.2 Los cuatro puntos donde el journey se rompe hoy

1. **J02 → J03**: el alta no navega. El usuario queda en la misma pantalla o ante «Revisa tu correo», sin dirección, sin reenvío y sin forma de llegar a `/entrar`.
2. **J06 → J08**: activar la foto no confirma nada, y completar la incorporación deja al usuario en el checklist con todo marcado. **No hay camino a `/ahora` más que escribir la URL.**
3. **J09**: se promete «normas» y no se aceptan.
4. **J17/J18**: ni la recarga ni el logout están garantizados por el contrato de capacidades (`realtime.auth` declara explícitamente que falta «cleanup/result/session change certification»).

---

# 2 · Matriz de estados de no participación

Ocho estados. Ninguno puede parecer un bug, ninguno puede dejar al usuario sin salida, y ninguno puede culpar al usuario.

| ID | `USER_STATE` | `WHAT_USER_SEES` | `PRIMARY_ACTION` | `SECONDARY_ACTION` | `WHAT_MUST_NOT_APPEAR` | HOY |
|---|---|---|---|---|---|---|
| **NS-01** | Sin cuenta | `[PROPUESTO]` «Para entrar en Chactivo necesitas una cuenta. Es gratis y toma un minuto.» + «Crear cuenta» | Crear cuenta | «Ya tengo cuenta» → `/entrar` | Compositor deshabilitado; «No tienes permiso»; cualquier palabra técnica | Parcial: `EligibilityGate` muestra «Muy pronto disponible» + «Ir a Entrar», que es una salida pero no explica por qué |
| **NS-02** | Correo sin confirmar | `[EXISTE]` «Confirma tu correo para continuar.» — **insuficiente**: falta dirección, reenvío y salida | `[PROPUESTO]` «Reenviar correo» | `[PROPUESTO]` «Usé otro correo» → `/entrar` | Silencio; spinner infinito; «Error inesperado» | **Roto**: no hay reenvío, no se muestra la dirección, `/auth/callback` puede esperar para siempre |
| **NS-03** | Sin foto | `[EXISTE]` «Completa tu foto de perfil para acceder a Chactivo.» | «Ir a mi foto» | «Volver al inicio» | Que la falta de foto parezca un error del sistema | Correcto salvo que no se explica **por qué** se pide |
| **NS-04** | Foto procesándose | `[EXISTE]` «Procesando foto» / «Tu foto se está procesando.» | `[PROPUESTO]` refresco automático + «Consultar estado» | `[PROPUESTO]` «Cancelar y elegir otra» | Spinner sin tiempo, sin refresco y sin salida | **Roto**: sin polling ni stream, el estado es indefinido |
| **NS-05** | Falta 18+ | `[EXISTE]` «Confirmo que cumplo la edad requerida…» | «Aceptar y continuar» | «Revisar términos» | Acusación, lenguaje legal hostil, «No autorizado» | Parcial: la casilla no dice 18 y no hay error si se envía sin marcar (el botón queda deshabilitado en silencio) |
| **NS-06** | Faltan normas | `[PROPUESTO]` «Antes de participar, lee y acepta las normas de la comunidad.» + enlace a `/legal/normas` | «Acepto las normas» | «Leerlas» | Que se dé por aceptado algo que el usuario nunca vio | **NO EXISTE** aceptación de normas, y el documento enlazado está vacío |
| **NS-07** | Backend no certificado | `[EXISTE]` «Muy pronto disponible» + «Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.» | `[PROPUESTO]` «Volver al inicio» (y «Reintentar» si la operación es reintentable) | — | «servicio», «datos de ejemplo», «backend», «no certificado» | **Técnico**: habla de servicio y de fixtures; no ofrece reintento (`retryable: false` en todo el gate) |
| **NS-08** | Función todavía no disponible | `[PROPUESTO]` «Esto todavía no está disponible. Estamos terminando de habilitarlo.» | acción alternativa real (p. ej. ir a Salas) | «Volver» | Botón deshabilitado sin explicación; UI decorativa que parece rota | **Roto** por diseño actual: `OperationalButton` deshabilita sin texto, y la nav/landing anuncian funciones que caen aquí |

**Regla transversal NS:** todo estado debe responder tres preguntas en la propia pantalla — **qué pasa**, **por qué**, **qué puedo hacer ahora**. Si una de las tres falta, el estado no está aceptado.

---

# 3 · Contrato de comunicación con usuarios V1

## 3.1 El problema medido

Hoy **no existe ni una sola frase** que explique que Chactivo es nuevo por dentro ni que hay que crear otra cuenta. Al contrario, el producto afirma lo contrario:

- `[EXISTE]` «Bienvenido de vuelta a Chactivo.» (`AuthForms.tsx:108`)
- `[EXISTE]` «¿Ya tienes cuenta? Entrar» (`:170`)
- `[EXISTE]` «Recupera el acceso a tu cuenta de Chactivo.» — meta de `/recuperar`

Y cuando un usuario V1 intenta entrar con su contraseña anterior, el único mensaje posible es:

- `[EXISTE]` «Al menos 8 caracteres» (`AuthForms.tsx:92`)

Eso es un mensaje de validación de formulario. Comunica **«te equivocaste al escribir»** cuando la verdad es **«esta cuenta ya no existe aquí»**. Es el blocker número uno del enunciado, y hoy está garantizado.

## 3.2 Copy canónico `[PROPUESTO]`

Se escribe **exactamente** así. Tres piezas, tres ubicaciones, ninguna dentro de un mensaje de error.

**A · Landing** — banda discreta bajo el H1, antes de los accesos:

> **Chactivo es nuevo.** Si tenías cuenta antes, necesitas crear una nueva: tu correo y tu contraseña anteriores no funcionan aquí.

**B · Alta (`/crear-cuenta`)** — una línea encima de los campos:

> Esta es una cuenta nueva. No recuperamos cuentas anteriores: empiezas de cero, con tu nombre y tu foto.

**C · Login (`/entrar`)** — debajo del botón, junto al enlace de alta:

> ¿Tenías cuenta en la versión anterior de Chactivo? Esa cuenta no continúa. Crea una nueva.

**D · Por qué se pide identidad y foto** — en `/incorporacion`, junto al paso 3:

> Pedimos una foto porque aquí cada cuenta es una persona. Los demás la ven desenfocada y tú decides a quién mostrarla.

## 3.3 Lo prohibido

**Términos que no pueden aparecer en ninguna superficie visible:** `Firebase`, `Supabase`, `Auth`, `migración`, `migrar`, `legacy`, `backend`, `servicio`, `API`, `token`, `sesión expirada`, `provider`, `certificado`, `no certificado`.

Verificado: hoy **ninguno** de los primeros seis aparece renderizado (sólo en comentarios, IDs de operación y metadatos). Los de la segunda mitad sí aparecen: «servicio», «sesión», «operación». Ver `F-06`.

**Promesas que no se pueden hacer:**

- Que la contraseña anterior funcionará.
- Que el perfil, los contactos, los mensajes o el historial se conservan.
- Que «pronto» habrá migración.
- Que el problema es técnico o temporal del usuario.

**Tono:** informativo y en presente. Nunca disculpa («lo sentimos»), nunca culpa («contraseña incorrecta»), nunca futuro incierto («estamos trabajando en ello» cuando no hay trabajo planificado).

## 3.4 Dónde aparece y dónde no

| Superficie | Pieza | Motivo |
|---|---|---|
| `/` | A | Es donde aterriza el tráfico histórico |
| `/crear-cuenta` | B | Es donde se decide crear cuenta |
| `/entrar` | C | Es donde el usuario V1 se estrella |
| `/recuperar` | C (variante) | Si pide recuperar, hay que decirle que no hay nada que recuperar aquí |
| `/incorporacion` | D | Es donde aparece la foto obligatoria |
| Correos transaccionales | A (versión breve) | Fuera del alcance de este gate; se hereda como requisito |
| Mensajes de error | **ninguna** | Nunca presentar esto como error |

---

# 4 · Visibilidad de navegación

## 4.1 Clasificación contractual

| Superficie | Clasificación | Requisito para sostenerla | Dónde vive hoy |
|---|---|---|---|
| **Ahora** | `VISIBLE_AND_FUNCTIONAL` | `ahora.getSummary` + `app.getRules` certificados (B5) | nav principal + destino post-login |
| **Chat** | `VISIBLE_AND_FUNCTIONAL` | `rooms.*` + `privateChat.*` + `requests.*` (B6, B7, B8) | nav principal |
| **Personas** | `VISIBLE_AND_FUNCTIONAL` | `people.*` (B8) | nav principal |
| **Perfil** | `VISIBLE_AND_FUNCTIONAL` | `profile.*` + `photo.*` (B2, B4) | nav principal + menú de cuenta |
| **OPIN** | `HIDDEN_UNTIL_READY` salvo certificación previa al switch | `opin.*` certificado | nav principal + landing + panel de Ahora |
| **Esencias** | `HIDDEN_UNTIL_READY` | **ninguna operación `essence.*` existe en el manifiesto**; vive en `src/proposals/` con adaptador que siempre falla | nav principal + landing + panel de Ahora + chips del asistente |
| **Soporte** | `VISIBLE_INFORMATIONAL_ONLY` | `soporte.*` bloqueado por `canCreate`; el canal se explica, no se promete envío | menú de cuenta |

## 4.2 Lo que hay hoy, medido

- `AppShell.tsx:21-28` declara **seis** ítems — `Ahora`, `OPIN`, `Esencias`, `Chat`, `Personas`, `Perfil` — y los renderiza **sin ninguna condición de capacidad**. No existe un solo `useCapability` en la construcción de la nav: el único chequeo del shell es `canSignOut` (`:48`). `Soporte` **no** está en la nav; vive en el menú de cuenta (`:69`). `CapabilityGate` sabe ocultar superficies, pero **no se usa en ningún sitio**.
- `routes/index.tsx:17-21` anuncia **cinco** funciones en la landing: `Chat`, `OPIN`, `Personas`, `Salas en vivo`, `Esencias`. Todas enlazan a `/crear-cuenta` con candado «Requiere cuenta».
- La misma landing monta el **asistente** (`components/v2/Assistant.tsx:116-131`) con ocho sugerencias, entre ellas «¿Qué es OPIN?» y «¿Qué es Esencias?». `assistant.ask` no existe en el manifiesto canónico: toda pregunta acaba en `BACKEND_NOT_READY`.
- La **meta description** de la portada promete «salas en vivo, OPIN y personas reales con **intereses afines**» (`public-routes.json:8`). «Intereses afines» no está implementado: Personas sólo ofrece `Todos` / `En línea` y búsqueda, con `Interés mutuo`, `Favoritos` y `Siguiendo` deshabilitados.
- `routes/_app/ahora.tsx` mantiene una franja «Esencias» (`:166-183`) y un bloque «OPIN para ti» (`:302-305`).

Es decir: **la regla `D-LAUNCH-04` se incumple hoy en cuatro sitios** — nav, landing, asistente y Ahora — y con dos superficies distintas.

## 4.3 Criterio de retirada

Para cada superficie clasificada `HIDDEN_UNTIL_READY`:

1. Sale de la nav principal.
2. Sale de la landing (incluidos los chips de función).
3. Sale de cualquier panel secundario (franjas de Ahora, menús, atajos).
4. Su ruta responde con `NS-08`, no con un panel técnico ni con contenido vacío.
5. `activeNav` no puede devolverla: si un enlace guardado entra a mano, no debe resaltar nada.

**No vale ocultar sólo la nav** dejando el chip de landing: quien llega por primera vez sólo ve la landing.

---

# 5 · Foto y privacidad

## 5.1 Contrato

| # | Regla | Verificación |
|---|---|---|
| P1 | La foto es **obligatoria** para participar | Sin foto activa no hay `eligible`; `incorporacion` no completa |
| P2 | El **original es privado** por defecto | Ninguna superficie monta el original sin acción permitida explícita |
| P3 | Existe una **versión desenfocada** que es la que ven los demás | `photo.readBlurred` con `presentationHandle` + `photoVersion`; nunca `readOriginal` implícito |
| P4 | **Nunca** se insinúa publicación automática | Copy debe decir «los demás la ven desenfocada» antes de subir, no después |
| P5 | El **reveal** se controla por permisos reales | Cinco estados con etiqueta: «Pendiente / Concedida / Rechazada / Revocada / No vigente» |
| P6 | **Loading, error y reintento explícitos** | Todo estado tiene etiqueta y, si es recuperable, una acción |
| P7 | **Prohibido el estado indefinido** | Ningún estado puede quedarse sin cambio, sin salida y sin explicación |

## 5.2 Cobertura actual por regla

| Regla | Hoy | Veredicto |
|---|---|---|
| P1 | «Es obligatoria» en el subtítulo de `/incorporacion/foto` y «Foto de perfil obligatoria» en el checklist | **Cumple** |
| P2 | El original **no se describe como privado** en la incorporación; sólo el comentario de código lo menciona. `Foto privada` aparece únicamente en controles de perfil | **No cumple** |
| P3 | Implementado con handles opacos; `perfil` muestra «Otros la ven desenfocada», `personas` muestra «Foto desenfocada» / «Revelado pendiente» | **Cumple** |
| P4 | El subtítulo lo dice **antes** de subir: «Los demás verán una versión desenfocada; tú decides a quién mostrarla.» | **Cumple** |
| P5 | `RevealRequests` con Recibidas/Enviadas y los cinco estados | **Cumple** |
| P6 | `failed` sin `canRetry` deja sólo «Consultar estado»: sin reintento y sin cancelar | **No cumple** |
| P7 | `processing` no se refresca solo (ningún stream, ningún polling); «Procesando foto» puede durar siempre | **No cumple** |

## 5.3 Los cinco huecos que Agent 1 debe cerrar

1. **Sin estado final.** `Activar foto` sólo refresca el scope: no hay «Foto lista», no hay navegación, no hay CTA. El usuario queda en «Foto procesada» con el botón todavía visible.
2. **Sin refresco de `processing`.** Debe haber refresco automático acotado (con tope) o una instrucción explícita («puede tardar; puedes salir y volver»), nunca un estado quieto.
3. **`failed` sin salida.** Si no hay reintento posible, debe existir «Elegir otra foto» como acción primaria.
4. **Operación pendiente restaurada.** Al recargar con una subida pendiente el input queda deshabilitado y «Reintentar subida» exige un archivo local que ya no existe: callejón sin salida. Debe permitir elegir archivo de nuevo o cancelar la operación.
5. **Explicación de por qué.** El único motivo declarado es el acceso. Falta la razón de producto: una cuenta, una persona, y la privacidad como contrapartida.

---

# 6 · Matriz del smoke E2E

**Ejecución:** una sola vez, por Agent 3, con **identidad real** (no `VITE_LOCAL_VISUAL_QA`), backend certificado y antes de activar el switch. Formato de evidencia: `e2e-smoke.mjs` + `results.json` + capturas, como en Gate 8.

**Regla de conteo:** un `ACC-*` pasa sólo si la UI esperada aparece **y** la acción esperada se completa **y** ninguna condición de `FAIL_IF` ocurre. Un paso que muestra el copy correcto pero no permite avanzar **falla**.

| `ACCEPTANCE_ID` | `SMOKE_STEP` | `PRECONDITION` | `EXPECTED_UI` | `EXPECTED_ACTION` | `FAIL_IF` |
|---|---|---|---|---|---|
| **ACC-01** | Landing | sin sesión | «Conecta, conversa y comparte.» · copy A de §3.2 visible · chips de función **sin** Esencias (y sin OPIN si no está certificado) · meta description sin «intereses afines» · asistente ausente o sin chip de Esencias | «Crear cuenta» navega a `/crear-cuenta` | El copy A no está · aparece Esencias · un chip lleva a un estado muerto · el asistente responde con «no certificado» |
| **ACC-02** | Registro | sin sesión | «Crear cuenta» · copy B · 3 campos · casilla 18+/términos · botón habilitado | Se crea la cuenta | Botón deshabilitado sin explicación · no existe el copy B · el alta no hace nada visible |
| **ACC-03** | Confirmación | cuenta recién creada, correo sin confirmar | «Revisa tu correo» **con la dirección usada** y acción «Reenviar correo» | Reenvío responde con confirmación visible | No se muestra la dirección · no hay reenvío · la pantalla no cambia nunca |
| **ACC-04** | Confirmación enlazada | enlace del correo abierto | `/auth/callback` pasa a incorporación sin intervención | Redirige a `/incorporacion` | Se queda «Esperando confirmación de acceso» · error sin salida |
| **ACC-05** | Login correcto | cuenta confirmada | «Entrar» · copy C · «Bienvenido de vuelta» reemplazado por copy neutral | Entra a `/incorporacion` | Copy C ausente · «Bienvenido de vuelta» intacto |
| **ACC-06** | Login con credencial V1 | usuario que tuvo cuenta anterior | Aviso de cuenta nueva, **no** error de validación | Lleva a `/crear-cuenta` | Aparece «Al menos 8 caracteres» o «contraseña incorrecta» |
| **ACC-07** | Login fallido real | contraseña incorrecta de una cuenta V2 | «Correo o contraseña no coinciden.» | Permanece en `/entrar` con el correo conservado | Se borra el correo · mensaje técnico · se revela si el correo existe |
| **ACC-08** | Foto: subida | en `/incorporacion/foto` | «Elegir foto» · límites legibles en unidades humanas · vista previa desenfocada | «Subir foto» completa | Límites en bytes crudos · sin vista previa · botón deshabilitado sin razón |
| **ACC-09** | Foto: procesando | subida en curso | «Procesando foto» **con progreso real** y salida | Se actualiza sola hasta «lista» | Estado quieto > 60 s sin cambio ni explicación |
| **ACC-10** | Foto: lista | procesamiento terminado | «Foto lista» + acción primaria «Continuar» | Navega a `/incorporacion` | Sin mensaje de éxito · sin navegación · «Activar foto» sigue ofreciéndose |
| **ACC-11** | Foto desenfocada visible | foto activa | En `/perfil`: «Principal» + «Otros la ven desenfocada» | Carga la versión desenfocada | Se muestra el original · no hay marca de privacidad |
| **ACC-12** | 18+ y normas | en `/incorporacion` | Casilla que dice **18 años** · enlace a normas · aceptación de normas explícita | «Aceptar y continuar» marca el paso | El documento legal está vacío · no hay aceptación de normas · el paso se marca sin recibo |
| **ACC-13** | Primer ingreso | incorporación completa | Redirección a `/ahora` sin intervención | Llega a `/ahora` | Se queda en el checklist · hay que escribir la URL |
| **ACC-14** | Ahora | elegible | «Hola, {nombre}» · copy de resumen · sin franjas de superficies ocultas | Puede abrir una sala o una solicitud | Aparece «Muy pronto disponible» · franjas de Esencias/OPIN visibles |
| **ACC-15** | Sala pública: escribir | en `/chat/salas/:id` | «Sé el primero en escribir» · compositor «Escribe un mensaje» habilitado | «Enviar» muestra el mensaje sin recargar | Compositor deshabilitado · mensaje no aparece · se borra el borrador al fallar |
| **ACC-16** | Solicitud privada | en `/u/:id` | «Escribir en privado» disponible | Solicitud enviada con confirmación | Sin confirmación · botón deshabilitado sin razón |
| **ACC-17** | Aceptación | cuenta B con solicitud recibida | «Pendiente» · «Aceptar» / «Rechazar» | Aceptar abre la conversación | La lista no carga · el estado no cambia tras aceptar |
| **ACC-18** | Mensaje privado | conversación abierta | «Aún no hay mensajes» → mensaje · estado de envío | Mensaje entregado y visible para el otro lado | Mensaje local sin confirmación · no llega al destinatario |
| **ACC-19** | Bloqueo | en `/u/:id` | «Bloquear» → «Bloquear persona» → «Confirmar» | Confirmación de éxito + la persona desaparece | Sin confirmación de éxito · el bloqueo no surte efecto visible |
| **ACC-20** | Reporte | en `/u/:id` o menú de mensaje | «Denunciar contenido» · «Selecciona un motivo» · «Detalles» | «Enviar denuncia» → «Denuncia recibida · {id}» | El motivo no es obligatorio · sin identificador de recibo |
| **ACC-21** | Recarga | sesión activa | Misma pantalla tras recargar, sin parpadeo de logged-out | Sesión restaurada | Redirección a `/entrar` · estado «Muy pronto disponible» |
| **ACC-22** | Logout | sesión activa con un hilo abierto | «Cerrar sesión» habilitado → `/entrar` | **Cero suscripciones vivas** después | Canales `realtime.*` siguen abiertos · mensajes siguen llegando tras salir · logout falla y no limpia |

**Cobertura de los 18 pasos:** `ACC-01`(J01) · `ACC-02`(J02) · `ACC-03`/`ACC-04`(J03) · `ACC-05`–`ACC-07`(J04) · `ACC-08`–`ACC-10`(J06) · `ACC-11`(J07) · `ACC-12`(J08, J09) · `ACC-13`(J05) · `ACC-14`(J10) · `ACC-15`(J11) · `ACC-16`(J12) · `ACC-17`(J13) · `ACC-18`(J14) · `ACC-19`(J15) · `ACC-20`(J16) · `ACC-21`(J17) · `ACC-22`(J18).

---

# 7 · Hallazgos: `LAUNCH_BLOCKER` / `P1_POST_LAUNCH` / `COSMETIC`

## 7.1 `LAUNCH_BLOCKER` — impiden el switch

| ID | Hallazgo | Evidencia | Paso |
|---|---|---|---|
| **F-01** | No existe ninguna explicación de «cuenta nueva»; el producto afirma lo contrario con «Bienvenido de vuelta a Chactivo» | `AuthForms.tsx:108`, `:170`; grep sin coincidencias de «cuenta nueva» | J01–J04 |
| **F-02** | Un usuario V1 con contraseña corta recibe «Al menos 8 caracteres», que parece un error suyo | `AuthForms.tsx:92` | J04 |
| **F-03** | La foto es obligatoria sin explicar el motivo de identidad; el original nunca se describe como privado | `foto.tsx:16`; sólo un comentario de código | J06, J07 |
| **F-04** | El alta no navega: con confirmación requerida queda en «Revisa tu correo» sin dirección ni reenvío; sin confirmación no pasa nada visible | `AuthForms.tsx:147-154` | J02, J03 |
| **F-05** | No hay operación de confirmación de correo en el manifiesto; `/auth/callback` puede esperar indefinidamente sin error ni salida | `capabilities.json` (no existe la operación); `auth/callback.tsx:26-29` | J03 |
| **F-06** | Los estados hablan de «servicio», «operación» y «datos de ejemplo» donde el usuario necesita una razón. El caso más grave es el único mensaje de indisponibilidad que ve un visitante **antes** de registrarse: «El servicio de respuestas aún no está certificado» | `ResourceView.tsx:11`; `PhotoPipeline.tsx:15`; `Assistant.tsx:135-138` | NS-07, NS-08, ACC-01 |
| **F-07** | Se anuncia «Edad y normas vigentes» pero no existe aceptación de normas, y los cuatro documentos legales están vacíos («Texto vigente en preparación») mientras la aceptación interpola números de versión | `incorporacion/index.tsx:23,74-75`; `legal/$slug.tsx:43` | J08, J09 |
| **F-08** | Activar la foto no confirma ni navega; completar la incorporación deja al usuario en el checklist sin camino a `/ahora` | `PhotoPipeline.tsx:70`; `incorporacion/index.tsx:80` | J05, J06 |
| **F-09** | `processing` no se refresca solo: ningún stream, ningún polling | `streams.ts` (foto no abre stream) | NS-04 |
| **F-10** | `failed` sin `canRetry` no ofrece reintento ni cancelar: callejón sin salida | `PhotoPipeline.tsx:68-71` | NS-04 |
| **F-11** | La nav, la landing, el asistente y Ahora anuncian Esencias (sin operación en el manifiesto) y OPIN (sin certificar) — `D-LAUNCH-04` incumplida en **cuatro** sitios. La meta description añade una promesa que no existe: «intereses afines» | `AppShell.tsx:21-28`; `index.tsx:17-21`; `Assistant.tsx:116-131`; `ahora.tsx:166-183,302-305`; `public-routes.json:8` | J01, J10 |
| **F-12** | El logout está deshabilitado y, en su camino de fallo, **no** limpia streams ni resources (`bumpScope` sólo en éxito) | `AppShell.tsx:48,58-62`; `runtime.tsx:61-67` | J18, ACC-22 |
| **F-13** | Los estados de no elegibilidad no ofrecen acción útil: `BACKEND_NOT_READY` no es configurable como reintentable, y los botones deshabilitados no explican nada | `ResourceView.tsx:58`; `availability.ts:97` | NS-01, NS-07, NS-08 |
| **F-14** | `/ahora` es el destino post-login y depende de `ahora.getSummary` + `app.getRules`, ambos sin certificar: si no se certifican, el switch entrega un usuario que aterriza en un panel muerto | `presentation-rules.ts:3-5`; `ahora.tsx:316` | J10, J13 |

## 7.2 `P1_POST_LAUNCH` — no bloquean, pero se ven

| ID | Hallazgo | Evidencia |
|---|---|---|
| **F-15** | La página de error SSR está **en inglés** (`lang="en"`, «This page didn't load», «Try again», «Go home») en un producto sólo en español | `lib/error-page.ts:3,21-25` |
| **F-16** | Se interpola `{policyVersion}` y `{ageRuleVersion}` en el copy de usuario | `incorporacion/index.tsx:74-75` |
| **F-17** | Los límites de imagen se muestran en bytes y píxeles crudos | `PhotoPipeline.tsx:63` |
| **F-18** | Jerga interna visible: «Operación retirada», «Actualización en vivo no disponible», «Sesión no disponible» | `PhotoPipeline.tsx:15`; `ResourceView.tsx:63`; `EligibilityGate.tsx:26` |
| **F-19** | Bloquear no confirma éxito (reportar sí: «Denuncia recibida · {id}») | `SafetyActions.tsx:32-38` |
| **F-20** | Operación de subida pendiente restaurada tras recarga: input deshabilitado y reintento imposible | `PhotoPipeline.tsx:58-68` |
| **F-21** | Afordances decorativas deshabilitadas sin explicación: filtros «Interés mutuo/Favoritos/Siguiendo», pestañas «Comentarios/Mis OPIN/Reacciones», «Agregar foto» | `personas.tsx:21-25,66-67`; `perfil.tsx:21-26,68-75` |
| **F-22** | El login exige mínimo de 8 caracteres (regla de alta aplicada a entrada) | `AuthForms.tsx:92` |

## 7.3 `COSMETIC`

| ID | Hallazgo |
|---|---|
| **F-23** | Ningún campo de auth tiene placeholder (no es defecto; se anota para que nadie lo «arregle» a mitad del switch) |
| **F-24** | La subida no muestra porcentaje; sólo el spinner del botón |
| **F-25** | «Bienvenido de vuelta a Chactivo.» puede quedarse si el copy C deja claro el contexto; no es obligatorio cambiarlo si F-01 se resuelve |

## 7.4 Recuento

**14 bloqueantes · 8 P1 · 3 cosméticos.** De los 14, **siete son de copy y estado** (F-01, F-02, F-03, F-06, F-07, F-11, F-13) y **siete son de flujo** (F-04, F-05, F-08, F-09, F-10, F-12, F-14). Ninguno requiere backend nuevo salvo F-05 (operación de confirmación) y F-14 (certificación de B5).

---

# 8 · Checklist para Agent 1

Ordenado por dependencia. Cada ítem tiene un criterio de cierre verificable; «hecho» sin evidencia no cuenta.

| # | Tarea | DONE cuando | Cubre |
|---|---|---|---|
| **GA-01** | Escribir el copy A/B/C/D de §3.2 en landing, alta, login y recuperación | Los cuatro textos están renderizados y ningún mensaje de error los contiene | F-01 |
| **GA-02** | Quitar el mínimo de 8 caracteres del login (mantenerlo en alta y restablecer) | Una contraseña corta produce «Correo o contraseña no coinciden», no un error de formato | F-02, F-22 |
| **GA-03** | Añadir a la incorporación la explicación de identidad y privacidad | El texto D aparece antes de pedir la foto, y el original se describe como privado | F-03 |
| **GA-04** | Estado de confirmación con dirección, reenvío y salida | Existen los tres elementos y el reenvío responde con confirmación visible | F-04 |
| **GA-05** | Aceptación de normas separada y enlazada | Existe casilla propia, el enlace abre `/legal/normas`, y el paso no se marca sin recibo | F-07 |
| **GA-06** | Reemplazar el copy técnico de `BACKEND_NOT_READY` por `NS-07` | El usuario lee qué pasa, por qué y qué puede hacer; sin «servicio» ni «datos de ejemplo» | F-06, F-13 |
| **GA-07** | Estado final de foto con «Continuar» | Tras activar, hay mensaje de éxito y la acción primaria lleva a `/incorporacion` | F-08 |
| **GA-08** | Refresco acotado de `processing` | El estado cambia solo o muestra instrucción explícita con salida | F-09 |
| **GA-09** | Salida en `failed` y en operación pendiente restaurada | Siempre hay «Elegir otra foto» o «Cancelar» disponible | F-10, F-20 |
| **GA-10** | Navegación tras completar incorporación | Terminar lleva a `/ahora` sin escribir URL | F-08 |
| **GA-11** | Nav honesta: ocultar Esencias y OPIN (si no certificado) en nav, landing y Ahora | Ninguna de las tres superficies menciona una función no certificada | F-11 |
| **GA-12** | Logout: limpieza también en el camino de fallo | `bumpScope()` corre antes o independientemente del resultado de `auth.signOut` | F-12 |
| **GA-13** | Habilitar reintento donde la operación lo permita | `retryable` deja de ser `false` en todo el gate; el botón «Reintentar» aparece donde corresponde | F-13 |
| **GA-14** | Confirmar B5 o cambiar el destino post-login | `/ahora` responde, o el destino es una superficie certificada | F-14 |

**Restricciones para Agent 1:** no tocar `src/contracts/`, no inventar capacidades, no crear datos de ejemplo, no cablear `BrandAvatar`, no usar `VITE_LOCAL_VISUAL_QA` como sustituto de backend real en la evidencia.

---

# 9 · Checklist de aceptación final

## 9.1 Pre-vuelo (se verifica antes de ejecutar un solo paso)

| # | Comprobación | Falla si |
|---|---|---|
| **AC-P1** | Cada operación de los 22 `ACC-*` tiene `available: true` **con evidencia propia** en `capabilities.json` | Hay un `true` sin evidencia o certificado «por grupo» |
| **AC-P2** | `remoteCertification: true` | Sigue `false` |
| **AC-P3** | `app.getRules` certificado | Sin reglas, ninguna lista monta |
| **AC-P4** | Los cuatro documentos legales tienen texto aprobado | `/legal/*` sigue mostrando «Texto vigente en preparación» |
| **AC-P5** | Las superficies `HIDDEN_UNTIL_READY` están fuera de nav, landing y Ahora | Cualquiera sigue visible |
| **AC-P6** | `VITE_LOCAL_VISUAL_QA` **no** está activo en el entorno de aceptación | La evidencia se produce con identidad ficticia |
| **AC-P7** | `vercel.json` de `approved` existe y sirve rutas profundas | Recargar `/chat/salas/:id` da 404 |

## 9.2 Ejecución

- Las **22 filas** de §6 se ejecutan en orden, con identidad real (dos cuentas: A y B, para J12–J18).
- Cada fila produce: `pass | fail`, captura, y el mensaje de error literal si falla.
- El resultado se emite como `results.json` + `SHA256SUMS.txt` + capturas, con `verdict` único.
- **Un solo `fail` invalida el switch.** No hay «pasa con observaciones» en un blocker.

## 9.3 Lista de lo que no puede ocurrir en la aceptación

1. Que un paso pase mostrando el copy correcto pero sin permitir avanzar.
2. Que la evidencia incluya capturas con el badge «QA VISUAL LOCAL».
3. Que un `ACC-*` se marque como no aplicable.
4. Que se acepte «Muy pronto disponible» en cualquier superficie anunciada al público.
5. Que el logout de `ACC-22` deje cualquier canal `realtime.*` abierto.
6. Que una promesa de la landing (`Chat`, `OPIN`, `Personas`, `Salas en vivo`, `Esencias`) lleve a un estado que no sea `VISIBLE_AND_FUNCTIONAL`.

## 9.4 Secuencia obligatoria

`PUBLIC_SWITCH_LAST_STEP`: backend P0 certificado → frontend conectado → **este contrato ejecutado y en PASS** → SEO/redirects (ver `V2_V1_TO_V2_SEO_REDIRECT_PRESERVATION_AUDIT_R1.md`) → switch público.

---

# 10 · Veredicto y límites

`V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_READY`

**Catorce bloqueantes, ocho P1 y tres cosméticos**, cada uno con evidencia en código y con un `ACC-*` que lo detecta. El contrato está listo para que Agent 1 trabaje contra él y para que Agent 3 lo ejecute como aceptación final.

**Límites declarados:**

- Todo el comportamiento descrito es el de `approved` en `f2d9d7d1`, leído en código. **Nada se ejecutó en navegador**: no hay capturas propias en este gate.
- El árbol **se estaba editando durante la auditoría**: `routes/index.tsx`, `crear-cuenta.tsx`, `entrar.tsx` y `recuperar.tsx` cambiaron entre las 13:54 y las 13:57 (cabeceras SEO; ninguna copia visible). `capabilities.json` no cambia desde el 22 de octubre. Si el árbol sigue moviéndose, hay que re-verificar antes de ejecutar el smoke.
- Con `available: true` en 0 de 102, **el journey no es recorrible hoy**; lo que aquí se especifica es el contrato, no una verificación.
- Los textos `[PROPUESTO]` son copy contractual, no copy implementado.
- La clasificación de revisión (lectura + escritura del chat, secuencia de 14 pasos) se apoya en `V2_PUBLIC_LAUNCH_EXECUTION_ROADMAP_R1.md` §7 y en las decisiones `D-LAUNCH-01..05`. **Nota:** ese documento, en su §6.4, todavía lista «locales y FAQ» como abierto; quedó superado por `D-LAUNCH-05 = SPANISH_GENERAL_FIRST` y por el mapa SEO ya cerrado. Este contrato aplica la decisión vigente, no la sección obsoleta.
