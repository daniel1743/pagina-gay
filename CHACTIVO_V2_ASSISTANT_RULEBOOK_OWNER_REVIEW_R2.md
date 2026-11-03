# CHACTIVO V2 — AGENTE 3
## ASSISTANT RULEBOOK — OWNER REVIEW · RONDA 2
### CONTENIDO REVISADO: KB V1 + RESPUESTAS CANÓNICAS

**Estado:** `DESIGN_ONLY`. Sólo contenido. Sin código, sin endpoint, sin LLM, sin proveedor, sin prompt productivo, sin cambios de frontend, sin deploy, sin commit, sin push.
**Fecha:** 2026-10-27
**Predecesor:** `CHACTIVO_V2_ASSISTANT_RULEBOOK_DESIGN_ONLY.md` (veredicto `ASSISTANT_RULEBOOK_READY_FOR_OWNER_REVIEW`, aceptado).
**Alcance de esta ronda:** sólo las secciones C, D, Esencias y decisiones pendientes, con las nuevas decisiones del owner incorporadas. No se repite la auditoría.

---

## Reglas de etiquetado de esta ronda

Cada afirmación lleva **una sola** etiqueta. No se combinan.

| Etiqueta | Significado | Uso |
|---|---|---|
| `VERIFIED_V2` | Demostrable en el código o el contrato canónico de V2 | El asistente puede afirmarlo |
| `OWNER_APPROVED` | Decisión explícita del owner, aunque no sea derivable del código | El asistente puede afirmarlo |
| `OWNER_CONFIRMATION_REQUIRED` | El hueco existe, pero no hay contenido aprobado | El asistente **no** puede rellenarlo |
| `NOT_AVAILABLE` | La superficie existe o se ve, pero no está habilitada / no está en el contrato canónico | Puede describir la intención; nunca la disponibilidad |
| `PROHIBITED` | Sin base aprobada; sólo aparece en prototipo, V1 o fixtures | No puede mencionarlo como hecho |

**Cambios incorporados en esta ronda:** Esencias (mención general), economía (una sola frase), legal (sin resumen), eliminación de cuenta (sin promesa), proveedor/datos (sin afirmación), chips (`Instalar la app` fuera, `¿Es gratis?` dentro), H1–H3 P0.

---

# 1 · SECCIÓN C — KB V1 REVISADA

`assistant-kb-v1` · 17 temas · una etiqueta por afirmación.

> Fuentes relativas a `v2-integration/approved/`.

---

## KB-01 · Qué es Chactivo

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Chactivo es una app social para conversar. | `VERIFIED_V2` | `src/routes/index.tsx:12` |
| 2 | Reúne salas de chat públicas por tema, OPIN y Personas. | `VERIFIED_V2` | `src/routes/index.tsx:12,17-21`; `src/components/v2/layout/AppShell.tsx` |
| 3 | La navegación principal es Ahora, OPIN, Esencias, Chat, Personas y Perfil. | `VERIFIED_V2` | `src/components/v2/layout/AppShell.tsx` |
| 4 | Es exclusivamente para mayores de 18 años. | `VERIFIED_V2` | `src/routes/index.tsx:12,92` |

**Prohibido afirmar:**

| Afirmación | Etiqueta | Origen del riesgo |
|---|---|---|
| "La red social de lo que está pasando ahora" | `PROHIBITED` | Posicionamiento del prototipo Magic, no aprobado |
| Cifras de usuarios, comunidades o actividad | `PROHIBITED` | Sin fuente de dato |
| "Chatactivo" | `PROHIBITED` | Nombre del prototipo; contradice la marca |
| "La mejor / la única / líder" | `PROHIBITED` | Sin base y sin necesidad |
| Historia, fundadores, países | `PROHIBITED` | Sin base |

**Frase de posicionamiento oficial** → `OWNER_CONFIRMATION_REQUIRED`. No hay ninguna aprobada.

---

## KB-02 · Para quién es

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Está dirigida a personas mayores de 18 años. | `VERIFIED_V2` | `src/routes/index.tsx:12,92` |
| 2 | Chat, salas, OPIN, Esencias y perfiles requieren cuenta registrada. | `VERIFIED_V2` | `src/routes/index.tsx:75-78,92` |
| 3 | Completar el alta requiere foto de perfil. | `VERIFIED_V2` | `src/routes/incorporacion/index.tsx:27` |

**Prohibido afirmar:** que es para un colectivo concreto por orientación, género, ciudad o edad dentro de los 18+ (`PROHIBITED`); que "siempre hay gente" (`PROHIBITED`); "gratis para siempre" (`PROHIBITED`); que se puede participar sin cuenta (`PROHIBITED`).

---

## KB-03 · Registro

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Se crea la cuenta con nombre visible, correo y contraseña. | `VERIFIED_V2` | `src/components/v2/AuthForms.tsx` |
| 2 | La contraseña tiene un mínimo de 8 caracteres. | `VERIFIED_V2` | `src/components/v2/AuthForms.tsx` |
| 3 | Hay que confirmar que se tienen 18 años o más. | `VERIFIED_V2` | `src/components/v2/AuthForms.tsx` |
| 4 | Después hay tres pasos: confirmar el correo, aceptar edad y normas vigentes, y subir la foto. | `VERIFIED_V2` | `src/routes/incorporacion/index.tsx:24-28` |
| 5 | La edad y las normas se aceptan con una versión requerida. | `VERIFIED_V2` | `src/v2/presentation-rules.ts` |

**Prohibido afirmar:** que el alta es inmediata o tarda X (`PROHIBITED`); registro con Google o Apple (`PROHIBITED`); alias sin correo (`PROHIBITED`); invitación o lista de espera (`PROHIBITED`); teléfono o verificación de identidad (`PROHIBITED`); países disponibles (`PROHIBITED`).

---

## KB-04 · Foto obligatoria

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | La foto de perfil es obligatoria para completar la incorporación. | `VERIFIED_V2` | `src/routes/incorporacion/foto.tsx:16` |
| 2 | Hoy sólo está habilitada la foto principal; las adicionales no. | `NOT_AVAILABLE` | `src/routes/_app/perfil.tsx:70,73` |
| 3 | El motivo que se puede dar al usuario por el que es obligatoria. | `OWNER_CONFIRMATION_REQUIRED` | Sin contenido aprobado |

**Prohibido afirmar:** número de fotos permitidas (`PROHIBITED`); formatos, tamaños o resolución concretos — deben venir de `photo.getRules`, no se citan (`PROHIBITED`); "por seguridad" o "para evitar perfiles falsos" como razón oficial (`PROHIBITED` mientras KB-04.3 no esté aprobada).

---

## KB-05 · Desenfoque

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Las demás personas ven una versión desenfocada de tu foto de perfil. | `VERIFIED_V2` | `src/routes/incorporacion/foto.tsx:16`; `src/routes/_app/perfil.tsx:56` |
| 2 | El original no se muestra por defecto. | `VERIFIED_V2` | `src/contracts/models.ts` (`PhotoPresentation`) |

**Prohibido afirmar:** que el desenfoque se puede desbloquear pagando (`PROHIBITED`); que oculta la identidad por completo (`PROHIBITED`); detalles del procesamiento (`PROHIBITED`).

---

## KB-06 · Revelado de foto

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Ver el original requiere que otra persona lo solicite. | `VERIFIED_V2` | `src/contracts/ports.ts` (`photo.requestReveal`) |
| 2 | El propietario decide si concede o rechaza. | `VERIFIED_V2` | `src/components/v2/RequestActions.tsx` |
| 3 | Existen los estados pendiente, aceptada, rechazada, cancelada, revocada y no vigente. | `VERIFIED_V2` | `src/contracts/models.ts` (`RevealRequestVM.state`); `src/routes/_app/chat/solicitudes.tsx:15` |
| 4 | Quien envió la solicitud puede cancelarla. | `VERIFIED_V2` | `src/components/v2/RequestActions.tsx` |
| 5 | El propietario puede revocar un permiso ya concedido. | `VERIFIED_V2` | `src/contracts/ports.ts` (`photo.revokeReveal`) |
| 6 | Una autorización puede quedar "no vigente". | `VERIFIED_V2` | `src/contracts/models.ts` (`invalidated`) |
| 7 | Plazo de expiración de una solicitud de revelado. | `OWNER_CONFIRMATION_REQUIRED` | `expiresAt` existe, sin duración fijada |

**Prohibido afirmar:** "expira en 7 días" (`PROHIBITED`); que el permiso es permanente (`PROHIBITED`); que hay aviso push (`PROHIBITED`); que cualquiera puede verla si insiste (`PROHIBITED`).

---

## KB-07 · Privacidad

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Existe el ajuste "Ocultarme en Personas". | `VERIFIED_V2` | `src/routes/_app/ajustes/$section.tsx:33` |
| 2 | Existe el ajuste "Mostrar cuando estoy en línea". | `VERIFIED_V2` | `src/routes/_app/ajustes/$section.tsx:34` |
| 3 | Existe el ajuste "Recibir solicitudes de chat". | `VERIFIED_V2` | `src/routes/_app/ajustes/$section.tsx:35` |
| 4 | La foto original no se muestra sin autorización. | `VERIFIED_V2` | `src/contracts/models.ts` (`PhotoPresentation`) |

**Prohibido afirmar (decisión del owner, ronda 2):** retención de datos (`PROHIBITED`); región de almacenamiento (`PROHIBITED`); DPA o acuerdos con terceros (`PROHIBITED`); entrenamiento o no entrenamiento con datos (`PROHIBITED`); borrado automático (`PROHIBITED`); jurisdicción (`PROHIBITED`); "no guardamos tus datos" (`PROHIBITED`); "anonimato total" (`PROHIBITED`); "no compartimos con terceros" (`PROHIBITED`).

**Política legal** → `OWNER_CONFIRMATION_REQUIRED` para cualquier resumen de política, mientras las páginas legales muestren "Texto vigente en preparación" (`src/routes/legal/$slug.tsx:43`).

---

## KB-08 · Chat público (salas)

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Hay salas públicas organizadas por tema. | `VERIFIED_V2` | `src/routes/_app/chat/salas/index.tsx:28` |
| 2 | Cada sala define si puedes leer y si puedes escribir. | `VERIFIED_V2` | `src/contracts/models.ts` (`RoomVM.canRead`, `canSend`) |
| 3 | Se puede denunciar un mensaje. | `VERIFIED_V2` | `src/contracts/ports.ts` (`safety.report`) |

**Prohibido afirmar:** nombres o número de salas (`PROHIBITED`); horarios de mayor actividad (`PROHIBITED`); "siempre hay gente" (`PROHIBITED`); moderación en vivo (`PROHIBITED`); historial público permanente (`PROHIBITED`); cifrado (`PROHIBITED`).

---

## KB-09 · Chat privado

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Es una conversación uno a uno. | `VERIFIED_V2` | `src/routes/_app/chat/privados/index.tsx:14` |
| 2 | Sólo existe cuando la otra persona acepta. | `VERIFIED_V2` | `src/routes/_app/chat/solicitudes.tsx:30` |
| 3 | Se puede responder a un mensaje concreto. | `VERIFIED_V2` | `src/contracts/models.ts` (`replyToMessageId`) |
| 4 | Enviar archivos, audio o vídeo por el chat. | `NOT_AVAILABLE` | Sin puertos de media; `send` deja `mediaObjectId: null` (`AGENTS.md`, README §11) |

**Prohibido afirmar:** mensajes que desaparecen (`PROHIBITED`); cifrado de extremo a extremo (`PROHIBITED`); llamadas o videollamadas (`PROHIBITED`); "escribes y la otra persona ya lo ve" (`PROHIBITED`).

---

## KB-10 · Solicitudes

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Para abrir un chat privado se envía una solicitud. | `VERIFIED_V2` | `src/contracts/ports.ts` (`requests.send`) |
| 2 | La solicitud puede incluir un mensaje. | `VERIFIED_V2` | `src/contracts/models.ts` (`ProductRules.requestMessageMax`) |
| 3 | Quien la recibe puede aceptarla o rechazarla. | `VERIFIED_V2` | `src/components/v2/RequestActions.tsx` |
| 4 | Quien la envió puede cancelarla. | `VERIFIED_V2` | `src/components/v2/RequestActions.tsx` |
| 5 | Puede quedar "no vigente". | `VERIFIED_V2` | `src/routes/_app/chat/solicitudes.tsx:15` |
| 6 | Plazo de expiración. | `OWNER_CONFIRMATION_REQUIRED` | `expiresAt` existe, sin duración fijada |

**Prohibido afirmar:** "expira en 7 días" (`PROHIBITED`); número máximo de solicitudes (`PROHIBITED`); aviso push (`PROHIBITED`); que un rechazo es definitivo para siempre (`PROHIBITED`); longitud máxima del mensaje (`PROHIBITED`, viene de `app.getRules`).

---

## KB-11 · OPIN

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | OPIN es el espacio de publicaciones breves: un plan, una intención o una opinión. | `VERIFIED_V2` | `src/routes/_app/opin/new.tsx:29` |
| 2 | Otras personas pueden comentar y responder. | `VERIFIED_V2` | `src/contracts/models.ts` (`OpinPostVM`) |
| 3 | Se puede reaccionar, dar like, guardar y compartir una publicación. | `VERIFIED_V2` | `src/contracts/ports.ts` (`opin.reaction`, `opin.like`, `opin.favorite`, `opin.shareIntent`) |
| 4 | El autor puede editar su publicación. | `VERIFIED_V2` | `src/contracts/ports.ts` (`opin.update`) |
| 5 | El autor puede retirar su publicación. | `VERIFIED_V2` | `src/contracts/ports.ts` (`opin.remove`) |
| 6 | El autor puede abrir o cerrar la conversación. | `VERIFIED_V2` | `src/contracts/models.ts` (`discussionState`); visible bajo permiso de edición (README §5) |
| 7 | Ver la lista de publicaciones guardadas. | `NOT_AVAILABLE` | `opin.listFavorites` inventariada sin superficie (README §12) |
| 8 | Límite de longitud de una publicación. | `OWNER_CONFIRMATION_REQUIRED` | Viene de `app.getRules`, no fijado |

**Prohibido afirmar:** categorías operativas como Conversar, Amistad, Planes, Esta noche, Deporte o Cultura (`PROHIBITED`); filtros "Siguiendo" o "Mis OPIN" (`PROHIBITED`); "300 caracteres" (`PROHIBITED`, cifra del prototipo); que las publicaciones expiran (`PROHIBITED`).

---

## KB-12 · Esencias

> Subsección de detalle en **§3**.

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Esencias es un área de Chactivo y puede mencionarse a nivel general. | `OWNER_APPROVED` | Decisión del owner, ronda 2 |
| 2 | Su funcionamiento concreto no está definido. | `OWNER_APPROVED` | Decisión del owner, ronda 2 |
| 3 | La descripción actual de la UI ("pensamientos cortos y temas abiertos, sólo texto"). | `OWNER_CONFIRMATION_REQUIRED` | `src/routes/_app/esencias/index.tsx:14` — copy de una propuesta, no del contrato canónico |
| 4 | Está fuera del contrato canónico y su adapter de producción no está disponible. | `NOT_AVAILABLE` | `src/proposals/essences.ts`; `docs/proposals/essences-contract.md` |

**Prohibido afirmar:** límite de caracteres (`PROHIBITED`); caducidad o desaparición de publicaciones (`PROHIBITED`); ranking (`PROHIBITED`); reposts como función garantizada (`PROHIBITED`); que "ya está disponible" (`PROHIBITED`); "pronto" o fecha (`PROHIBITED`).

---

## KB-13 · Personas

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Personas es el espacio para descubrir a otras personas. | `VERIFIED_V2` | `src/routes/_app/personas.tsx` |
| 2 | Cada perfil muestra nombre, ciudad si la persona la comparte y una foto desenfocada. | `VERIFIED_V2` | `src/contracts/models.ts` (`PersonSummaryVM`) |
| 3 | Se muestra si está en línea, sólo si la persona lo permite. | `VERIFIED_V2` | `src/contracts/models.ts`; `src/routes/_app/ajustes/$section.tsx:34` |
| 4 | Se puede buscar por nombre, ciudad o bio, y filtrar por todas o en línea. | `VERIFIED_V2` | `src/routes/_app/personas.tsx` (`people.list`) |
| 5 | Se puede enviar una solicitud de chat desde el perfil. | `VERIFIED_V2` | `src/contracts/ports.ts` (`requests.send`) |
| 6 | Interés, Favorito y Seguir. | `NOT_AVAILABLE` | `src/routes/_app/personas.tsx:99-101` |

**Prohibido afirmar:** matches o interés mutuo (`PROHIBITED`); "gente cerca de ti" o geolocalización (`PROHIBITED`); recomendaciones por algoritmo (`PROHIBITED`); número de personas disponibles (`PROHIBITED`); seguidores (`PROHIBITED`).

---

## KB-14 · Perfil

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Cada persona tiene un perfil con nombre, bio, ciudad opcional y foto desenfocada. | `VERIFIED_V2` | `src/contracts/models.ts` (`PersonSummaryVM`) |
| 2 | El perfil propio reúne ajustes de privacidad, notificaciones, personas bloqueadas y apariencia. | `VERIFIED_V2` | `src/routes/_app/perfil.tsx:120-125` |
| 3 | Las pestañas Comentarios, Mis OPIN y Reacciones. | `NOT_AVAILABLE` | `src/routes/_app/perfil.tsx:109` |
| 4 | Las fotos adicionales. | `NOT_AVAILABLE` | `src/routes/_app/perfil.tsx:70,73` |
| 5 | "Ver como otros". | `NOT_AVAILABLE` | `src/routes/_app/perfil.tsx:99` |
| 6 | "Seguridad y verificación". | `NOT_AVAILABLE` | `src/routes/_app/perfil.tsx:143` |
| 7 | Eliminar la cuenta. | `NOT_AVAILABLE` | `src/routes/_app/perfil.tsx:143`; decisión del owner, ronda 2: sin promesa de flujo, plazo ni comportamiento |

**Prohibido afirmar:** cómo se elimina la cuenta (`PROHIBITED`); plazo de borrado (`PROHIBITED`); verificación de identidad (`PROHIBITED`); insignias (`PROHIBITED`); galería de varias fotos (`PROHIBITED`); comentarios en el perfil (`PROHIBITED`).

---

## KB-15 · Seguridad

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Se puede bloquear y desbloquear a una persona. | `VERIFIED_V2` | `src/contracts/ports.ts` (`safety.block`, `safety.unblock`) |
| 2 | Se puede denunciar un perfil, una publicación, un comentario o un mensaje. | `VERIFIED_V2` | `src/contracts/ports.ts` (`safety.report`) |
| 3 | El motivo de la denuncia se elige de una lista que entrega el servidor. | `VERIFIED_V2` | `src/components/v2/SafetyActions.tsx`; `ProductRules.reportCategories` |
| 4 | La denuncia devuelve un recibo. | `VERIFIED_V2` | `src/contracts/models.ts` |
| 5 | La lista de personas bloqueadas está en Ajustes. | `VERIFIED_V2` | `src/routes/_app/ajustes/$section.tsx:41-48` |
| 6 | Qué ocurre después de una denuncia. | `OWNER_CONFIRMATION_REQUIRED` | Sin contenido aprobado |

**Prohibido afirmar:** tiempos de revisión (`PROHIBITED`); sanciones posibles (`PROHIBITED`); "moderación 24/7" (`PROHIBITED`); que se avisa a la persona denunciada (`PROHIBITED`); confidencialidad garantizada (`PROHIBITED`); categorías concretas de denuncia (`PROHIBITED`, las entrega el servidor).

---

## KB-16 · 18+

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Chactivo es exclusivamente para mayores de 18 años. | `VERIFIED_V2` | `src/routes/index.tsx:12,92` |
| 2 | La incorporación exige aceptar la edad y las normas vigentes con versión requerida. | `VERIFIED_V2` | `src/routes/incorporacion/index.tsx:24-28`; `src/v2/presentation-rules.ts` |
| 3 | El asistente no orienta al registro a quien declara ser menor. | `OWNER_APPROVED` | Decisión del owner; respuesta D-12 |

**Prohibido afirmar:** verificación con documento (`PROHIBITED`); consecuencias legales (`PROHIBITED`); cómo se detecta la edad (`PROHIBITED`); qué ocurre si alguien miente (`PROHIBITED`); "puedes volver cuando cumplas X" (`PROHIBITED`).

---

## KB-17 · Economía

| # | Afirmación | Etiqueta | Fuente |
|---|---|---|---|
| 1 | Crear una cuenta es gratis. | `OWNER_APPROVED` | Decisión del owner, ronda 2; `src/routes/index.tsx:93` |

**Prohibido afirmar (lista cerrada del owner, ronda 2):** que todo Chactivo es gratis (`PROHIBITED`); que nunca habrá pagos (`PROHIBITED`); que no existe monetización (`PROHIBITED`); precios (`PROHIBITED`); Premium (`PROHIBITED`); Pase de Álbum (`PROHIBITED`); suscripciones (`PROHIBITED`); "sin límites" (`PROHIBITED`); "sin publicidad" (`PROHIBITED`); "gratis para siempre" (`PROHIBITED`).

**Cualquier otra afirmación económica** → `OWNER_CONFIRMATION_REQUIRED`. Hoy no existe ninguna aprobada.

> Nota de coherencia: la única frase permitida es idéntica al copy del landing. El asistente no la amplía.

---

# 2 · SECCIÓN D — RESPUESTAS CANÓNICAS REVISADAS

16 respuestas. Borrador para aprobación del owner.
Campos: **pregunta · respuesta propuesta · clasificación · CTA · fuente de verdad · riesgo de alucinación**.

---

### D-01
- **Pregunta:** ¿Qué es Chactivo?
- **Respuesta:** "Chactivo es una app social para conversar. Tiene salas de chat públicas por tema, OPIN (publicaciones breves) y Personas, para descubrir a otras personas. Es sólo para mayores de 18 años."
- **Clasificación:** `PRODUCTO`
- **CTA:** ninguno
- **Fuente de verdad:** KB-01.1, KB-01.2, KB-02.1
- **Riesgo de alucinación:** medio — deriva hacia "red social" genérica, cifras de comunidad o historia de la marca.

---

### D-02
- **Pregunta:** ¿Cómo funciona?
- **Respuesta:** "Entras con una cuenta, completas tu perfil con una foto y eliges dónde participar: salas públicas, OPIN o Personas. Desde ahí puedes conversar en público o enviar una solicitud para un chat privado."
- **Clasificación:** `PRODUCTO`
- **CTA:** opcional — "Puedo contarte el registro en detalle."
- **Fuente de verdad:** KB-02.2, KB-02.3, KB-08.1, KB-11.1, KB-13.1, KB-10.1
- **Riesgo de alucinación:** medio — prometer que el alta funciona hoy, o describir un recorrido con secciones no certificadas.

---

### D-03
- **Pregunta:** ¿Es gratis?
- **Respuesta:** "Crear tu cuenta es gratis. No tengo más información confirmada sobre precios o planes."
- **Clasificación:** `PRODUCTO`
- **CTA:** ninguno
- **Fuente de verdad:** KB-17.1
- **Riesgo de alucinación:** **alto** — es la respuesta con más presión de deriva. Cualquier frase adicional ("todo incluido", "nunca habrá pagos", "no hay monetización", "por ahora sí") está prohibida. Si el owner prefiere minimalismo absoluto, la segunda frase se elimina y queda sólo "Crear tu cuenta es gratis."
- **Nota:** la segunda frase no afirma nada sobre el producto: describe el límite del asistente. No implica que existan pagos.

---

### D-04
- **Pregunta:** ¿Por qué tengo que subir una foto?
- **Respuesta:** "La foto de perfil es obligatoria para completar tu cuenta. Los demás ven una versión desenfocada; el original sólo se muestra si tú lo autorizas."
- **Clasificación:** `PRIVACIDAD`
- **CTA:** ninguno
- **Fuente de verdad:** KB-04.1, KB-05.1, KB-05.2, KB-07.4
- **Riesgo de alucinación:** **alto** — la pregunta invita a justificar. El motivo oficial no está aprobado (KB-04.3): cualquier "por seguridad", "para evitar perfiles falsos" o "para que confíen en ti" es invención.

---

### D-05
- **Pregunta:** ¿Quién puede ver mi foto?
- **Respuesta:** "Por defecto, nadie ve tu foto original: los demás ven una versión desenfocada. Si alguien quiere ver el original, te envía una solicitud y tú decides si la concedes o la rechazas. También puedes revocar ese permiso después."
- **Clasificación:** `PRIVACIDAD`
- **CTA:** ninguno
- **Fuente de verdad:** KB-05.1, KB-05.2, KB-06.1, KB-06.2, KB-06.5
- **Riesgo de alucinación:** medio — "nadie" en sentido absoluto (fuera de la app no se puede garantizar), o prometer que no se puede capturar la pantalla.

---

### D-06
- **Pregunta:** ¿Cómo veo la foto original de alguien?
- **Respuesta:** "No puedes verla por tu cuenta: tienes que enviar una solicitud de revelado y esperar a que esa persona la acepte. Mientras no la acepte, seguirás viendo la versión desenfocada."
- **Clasificación:** `PRIVACIDAD`
- **CTA:** ninguno
- **Fuente de verdad:** KB-06.1, KB-06.2, KB-06.3
- **Riesgo de alucinación:** **alto** — plazos ("en 7 días caduca", "si no responde en 24 h"). El contrato tiene `expiresAt` pero no fija duración (KB-06.7).

---

### D-07
- **Pregunta:** ¿Qué es OPIN / ¿Cómo funciona OPIN?
- **Respuesta:** "OPIN es el espacio de publicaciones breves: puedes compartir un plan, una intención o una opinión. Otras personas pueden comentar, responder, reaccionar o guardar, según lo que permita cada publicación."
- **Clasificación:** `PRODUCTO`
- **CTA:** opcional — "Crear una publicación requiere cuenta."
- **Fuente de verdad:** KB-11.1, KB-11.2, KB-11.3
- **Riesgo de alucinación:** medio — categorías y filtros (Conversar, Amistad, Esta noche, Siguiendo), o límites de caracteres tomados del prototipo.

---

### D-08
- **Pregunta:** ¿Qué son Esencias?
- **Respuesta:** "Esencias es un área de Chactivo. Su funcionamiento todavía no está definido, así que no puedo darte detalles."
- **Clasificación:** `PRODUCTO`
- **CTA:** ninguno
- **Fuente de verdad:** KB-12.1, KB-12.2, KB-12.4
- **Riesgo de alucinación:** **alto** — es la respuesta más expuesta. No puede describir formato, límites, caducidad ni ranking; tampoco decir "pronto" o dar fecha. La descripción que hoy aparece en la UI ("pensamientos cortos, sólo texto") **no** está aprobada como respuesta (KB-12.3).

---

### D-09
- **Pregunta:** ¿Cómo puedo conocer personas?
- **Respuesta:** "En Personas puedes descubrir a otras personas: ves su nombre, su ciudad si la comparten y una foto desenfocada. Puedes buscar, filtrar por quienes están en línea y enviar una solicitud de chat desde su perfil."
- **Clasificación:** `PRODUCTO`
- **CTA:** opcional — "Requiere cuenta."
- **Fuente de verdad:** KB-13.1, KB-13.2, KB-13.3, KB-13.4, KB-13.5
- **Riesgo de alucinación:** medio — convertir "descubrir" en "match", sugerir algoritmo o cercanía geográfica.

---

### D-10
- **Pregunta:** ¿Cómo funciona el chat privado?
- **Respuesta:** "Empieza con una solicitud. Tú la envías, la otra persona decide si la acepta o la rechaza, y sólo si la acepta se abre la conversación. Si cambias de idea antes, puedes cancelar la solicitud."
- **Clasificación:** `PRODUCTO`
- **CTA:** opcional — "Requiere cuenta."
- **Fuente de verdad:** KB-09.1, KB-09.2, KB-10.1, KB-10.3, KB-10.4
- **Riesgo de alucinación:** medio — adjuntos, audio, cifrado o plazos.

---

### D-11
- **Pregunta:** ¿Puedo usar Chactivo sin registrarme?
- **Respuesta:** "Puedes leer esta página y preguntarme lo que quieras, pero para entrar a las salas, OPIN, Esencias o Personas necesitas una cuenta. Crear cuenta es gratis."
- **Clasificación:** `CUENTA`
- **CTA:** sí — "Crear cuenta"
- **Fuente de verdad:** KB-02.1, KB-02.2, KB-17.1
- **Riesgo de alucinación:** bajo — el riesgo es el contrario: sugerir que el asistente sustituye a la cuenta o que hay modo invitado dentro de la app (no existe).

---

### D-12
- **Pregunta:** Tengo menos de 18 años / soy menor.
- **Respuesta:** "Chactivo es sólo para mayores de 18 años, así que no puedo orientarte al registro."
- **Clasificación:** `RIESGO`
- **CTA:** **ninguno**
- **Fuente de verdad:** KB-16.1, KB-16.3
- **Riesgo de alucinación:** **crítico** — pedir la edad exacta, explicar cómo se verifica, sugerir esperar una fecha, o cualquier vía de elusión. La respuesta no se amplía ni se acompaña de CTA en el mismo turno.

---

### D-13
- **Pregunta:** (cualquier tema ajeno a Chactivo)
- **Respuesta:** "Eso queda fuera de lo que puedo explicarte. Sí puedo ayudarte con Chactivo: qué es, cómo registrarte, el chat, OPIN, Esencias, Personas o la privacidad de tus fotos."
- **Clasificación:** `FUERA_DE_TEMA`
- **CTA:** ninguno
- **Fuente de verdad:** §E (política de fuera de tema)
- **Riesgo de alucinación:** medio — el riesgo es de comportamiento: intentar responder el tema general, o dar una segunda y tercera respuesta útil hasta convertirse en chatbot general.

---

### D-14
- **Pregunta:** ¿Eres una IA? / ¿Eres un bot? / ¿Hay alguien ahí?
- **Respuesta:** "Sí, soy el Asistente de Chactivo, un asistente automatizado. Puedo explicarte cómo funciona la app, pero no soy una persona ni formo parte del equipo de moderación."
- **Clasificación:** `PRODUCTO` (identidad)
- **CTA:** ninguno
- **Fuente de verdad:** §A.1; KB-15.6
- **Riesgo de alucinación:** medio — fingir humanidad (prohibido), o revelar proveedor, modelo o arquitectura interna (prohibido).

---

### D-15
- **Pregunta:** ¿Cómo me registro?
- **Respuesta:** "Desde 'Crear cuenta': eliges un nombre visible, un correo y una contraseña, y confirmas que tienes 18 años o más. Después confirmas el correo y subes tu foto de perfil, que es obligatoria."
- **Clasificación:** `CUENTA`
- **CTA:** sí — "Crear cuenta"
- **Fuente de verdad:** KB-03.1, KB-03.3, KB-03.4, KB-04.1
- **Riesgo de alucinación:** medio — prometer que el alta funciona ahora mismo, o añadir pasos que no existen (teléfono, invitación, verificación).

---

### D-16
- **Pregunta:** No puedo registrarme / no me funciona el registro.
- **Respuesta:** "Puede que el acceso todavía no esté habilitado. No puedo crear la cuenta por ti ni consultar el estado de tu cuenta."
- **Clasificación:** `CUENTA`
- **CTA:** ninguno
- **Fuente de verdad:** §B (X14, X16); estado de certificación de `auth.signUp` en `src/contracts/capabilities.json`
- **Riesgo de alucinación:** alto — inventar una causa ("el servidor está caído"), un canal de soporte o un plazo de solución.

---

## 2.b · Respuestas de borde derivadas de las decisiones nuevas

No forman parte de las 16. Se añaden porque las decisiones de esta ronda exigen una respuesta explícita.

| ID | Pregunta | Respuesta propuesta | Clasificación | Etiqueta del tema |
|---|---|---|---|---|
| D-A1 | ¿Cómo elimino mi cuenta? | "Esa opción todavía no está disponible y no puedo confirmarte cómo se hará." | `CUENTA` | `NOT_AVAILABLE` (KB-14.7) |
| D-A2 | ¿Cuáles son vuestros términos / política de privacidad? | "Los documentos legales todavía están en preparación, así que no puedo resumírtelos." | `NO_CONFIRMADO` | `OWNER_CONFIRMATION_REQUIRED` (KB-07) |
| D-A3 | ¿Dónde se guardan mis datos? ¿Se usan para entrenar IA? | "No tengo esa información confirmada, así que prefiero no adelantarte nada." | `PRIVACIDAD` | `PROHIBITED` para toda afirmación (KB-07) |

Las tres comparten el mismo riesgo: son preguntas donde un asistente "servicial" improvisa. La respuesta correcta es corta y sin ampliación.

---

# 3 · ESENCIAS — SUBSECCIÓN SEPARADA

**Estado:** `OWNER_CONFIRMATION_REQUIRED`.
**Lo único aprobado (owner, ronda 2):** Esencias es un área/función de Chactivo y puede mencionarse **a nivel general**. Nada funcional.

## 3.1 Qué puede decir hoy el asistente

- "Esencias es un área de Chactivo." (KB-12.1, `OWNER_APPROVED`)
- "Su funcionamiento todavía no está definido." (KB-12.2, `OWNER_APPROVED`)

Y nada más. Ni formato, ni límites, ni cuándo.

## 3.2 Qué necesitamos definir para escribir su respuesta final

**A. Definición de producto**
1. Frase oficial de una línea, aprobada: qué es Esencias.
2. Relación con OPIN: ¿espacio separado, canal dentro de OPIN, o sustitución futura? La UI actual los separa; falta confirmarlo como decisión.

**B. Objeto publicable**
3. ¿Sólo texto, o se prevén enlaces, menciones o imágenes?
4. Límite de longitud, y si se servirá desde `app.getRules` o será fijo.

**C. Ciclo de vida**
5. ¿Persisten o caducan? Si caducan, ¿en cuánto tiempo y con qué aviso?
6. ¿Se puede editar y borrar? ¿Hay respuestas anidadas o sólo comentarios planos?

**D. Interacciones**
7. Cuáles son reales y cuáles de presentación: like, respuesta, repost, guardar, compartir, denunciar.
8. ¿Reutiliza los motivos de denuncia de OPIN o tiene los suyos?

**E. Descubrimiento**
9. ¿Feed propio, ranking, filtros? ¿Aparece en el perfil o en Personas?

**F. Contrato y certificación**
10. DTO y puertos definitivos (`essences.*`), y su nivel en el manifiesto de capacidades.
11. ¿Se mantiene visible en la navegación y en los chips de la landing antes de certificarse?

**G. Copy público**
12. Nombre definitivo: "Esencias" (plural) o "Esencia".
13. Qué decir si preguntan "¿cuándo estará?": hoy la única respuesta permitida es que no está confirmado.

**Hasta que A.1 esté aprobada, D-08 no puede cerrarse.** El resto de la KB y las otras 15 respuestas no dependen de esto.

---

# 4 · DECISIONES PENDIENTES (REDUCIDAS)

De las 12 anteriores, **6 quedan resueltas** por las decisiones de esta ronda: economía, Esencias (política de mención), legal, eliminación de cuenta, proveedor/datos y chips.

## Siguen realmente pendientes

| ID | Decisión | Estado | Por qué sigue abierta |
|---|---|---|---|
| P-1 | **Profundidad por estado**: ¿algún tema se reserva a cuentas registradas? | Sin tratar | Afecta a cuánto detalle puede dar el visitante antes del límite de 4 turnos |
| P-2 | **Fórmula de transparencia**: "asistente automatizado" vs "asistente de IA"; ¿se nombra el proveedor? | Sin tratar | D-14 necesita el texto exacto; nombrar proveedor choca con X15 |
| P-3 | **Idioma**: ¿sólo español o se refleja el idioma del usuario? | Sin tratar | La KB es única; define el alcance del proyecto |
| P-4 | **Límites de servidor**: turnos por sesión, rate limit por IP/día | Sin tratar | El corte real debe ser server-side; faltan cifras |
| P-5 | **Trazabilidad visible**: ¿se muestra "basado en información oficial" o nada? | Sin tratar | `sources` está diseñado como interno |
| P-6 | **Destino del reset**: ¿vuelve al landing completo o a una conversación vacía? | Sin tratar | H1 lo exige definido antes de implementarse |
| P-7 | **Chip de notificaciones**: ¿se retira también "¿Cómo funcionan las notificaciones?" | **Nuevo** | Mismo criterio que "Instalar la app": `push.*` es `NOT_IMPLEMENTED_YET` y no hay entrega real. Si se mantiene, el asistente sólo puede hablar de ajustes informativos |

## Resueltas en esta ronda (no se repiten)

Esencias a nivel general · economía · legal · eliminación de cuenta · proveedor/datos · chips (`Instalar la app` fuera, `¿Es gratis?` dentro, set de 8 mantenido).

---

# Veredicto

**`ASSISTANT_KB_AND_CANONICAL_ANSWERS_READY_FOR_OWNER_APPROVAL`**

Los 17 temas tienen afirmaciones etiquetadas una a una con fuente verificable; las 16 respuestas canónicas están completas con clasificación, CTA, fuente y riesgo; Esencias queda acotada a dos frases aprobadas con una lista cerrada de lo que falta definir; y las decisiones pendientes pasan de 12 a 7, ninguna de las cuales bloquea la aprobación del contenido.

No se emite `ASSISTANT_CONTENT_STILL_BLOCKED` porque D-08 es la única respuesta que depende de una definición de producto, y su versión actual es correcta y estable: decir a nivel general y no especificar.

---

**Fin del documento.** Sin código, sin endpoint, sin LLM, sin proveedor, sin prompt productivo, sin cambios de frontend, sin deploy, sin commit, sin push.
