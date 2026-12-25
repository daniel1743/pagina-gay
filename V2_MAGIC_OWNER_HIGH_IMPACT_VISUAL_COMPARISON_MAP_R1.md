# V2_MAGIC_OWNER_HIGH_IMPACT_VISUAL_COMPARISON_MAP_R1

**AGENTE 1 CIAN** · INDEPENDENT VISUAL QA / OWNER REVIEW FACILITATOR · MODO **READ_ONLY VISUAL COMPARISON**
REPO `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` · CANONICAL `v2-integration/approved`
MAGIC AUTHORITY `153402f9-85c7-42cb-8795-d1f302b1e31c.zip` · SHA-256 `c4d20d79…69085fe` (verificado hoy)

---

## §0. Resumen para el owner — 5 superficies, ni una microdelta

Regla vigente: al owner sólo llegan diferencias **HIGH** o **MEDIUM**. Todo lo LOW queda certificado
internamente. C2 (`/soporte`, `/legal/*`) y Privados quedan **FROZEN_100** y no aparecen aquí.

De 14 superficies auditadas salen **5 con delta alto y parte corregible**, más una sexta
(`404`) que se corrige sin bloqueo pero se ve poco.

| # | Superficie | Ruta | Delta | Qué mirar (3 puntos) |
|---|---|---|---|---|
| 1 | **Ahora** | `/ahora` | HIGH | Filas de chat sin vista previa · «Disponibles ahora» sin disponibilidad · faltan Esencias y OPIN |
| 2 | **Perfil** | `/perfil` | HIGH | «Tu álbum» enseña `primary`/`extra-a` · sin edad ni etiquetas · pestañas deshabilitadas |
| 3 | **Notificaciones** | `/notificaciones` | HIGH | Sin avatar del actor · títulos genéricos · sin «…» por fila |
| 4 | **Ajustes / Privacidad** | `/ajustes/privacidad` | HIGH | 3 interruptores sin explicación vs 4 explicados · faltan los 2 grupos de opción · faltan enlaces legales |
| 5 | **Solicitudes** | `/chat/solicitudes` | MEDIUM | Sin chip de vencimiento · sin «…» por fila · falta el mensaje citado (bloqueado) |

Cada bloque de revisión, con capturas Magic/V2 y URL de `/__review`, está en **§4**.
Las capturas están en `_EVIDENCE/TOP1…TOP5/` (`MAGIC_390x844.png`, `MAGIC_1440x900.png`,
`V2_390x844.png`, `V2_1440x900.png`).

---

## §1. Alcance, autoridad y método

- **Autoridad visual:** el ZIP de Magic (`153402f9-…`), extraído en su propio directorio y servido en
  `127.0.0.1:4410`. SHA-256 medido = esperado.
- **V2 real:** `v2-integration/approved` servido en `127.0.0.1:4390` y capturado por el arnés `/__review`
  (router real + `src/review/fixtures.ts`, sin login).
- **Magic:** login demo (correo cualquiera + 8 caracteres), sesión **en memoria**, navegación por
  `history.pushState` + `popstate` para no perderla.
- **Viewports:** sólo `390x844` y `1440x900`, como pide el gate. CDP con
  `Emulation.setDeviceMetricsOverride` y `deviceScaleFactor 1`; nunca `--window-size`.
- **Comparación visual, no de píxeles.** No entra en el mapa nada de 1–2 px, radio, sombra menor,
  tipografía menor, espaciado micro ni desplazamientos de foco.
- **Sin implementación:** no se modificó ningún archivo del árbol canónico. Este gate sólo ordena prioridades.

Capturas: 20 filas de Magic + 24 de V2 en ambos viewports, más la portada de Magic capturada sin sesión
en un perfil de Chrome aparte (con sesión, `/` redirige a `/ahora`).

---

## §2. Cómo se decide qué llega al owner

1. `OWNER_VISIBLE_DELTA` = HIGH / MEDIUM / LOW, juzgado sobre lo que se ve a tamaño real.
2. Una superficie entra al TOP 5 sólo si es HIGH/MEDIUM **y** `VISUAL_CORRECTABLE_NOW = YES`, o si
   existe una **parte grande** corregible y separable de los bloqueos.
3. `BLOCKED_BY_*` describe el resto de la superficie, no cancela la entrada si el punto 2 se cumple.
4. Los artefactos del arnés (`photo=blurred`, número de filas del fixture, nombres inventados) **no**
   son deltas y se listan aparte en §6.

---

## §3. Las 14 superficies

### 3.1 Ahora
- **ROUTE** `/ahora` · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **HIGH**
- **WHY_OWNER_WILL_NOTICE** Es la primera pantalla tras entrar y pierde dos secciones completas.
  Las filas de conversación no muestran el último mensaje, sólo una fecha. El bloque lateral de personas
  muestra nombre y comuna, sin la línea de disponibilidad.
- **BIGGEST_VISIBLE_DIFFERENCES**
  1. Faltan «Esencias» (con «Tu esencia») y «OPIN para ti»; en su lugar V2 pinta «Salas con conversación»
     con tres filas de subtítulo idéntico.
  2. «Continuar donde ibas»: la fila de chat sólo lleva «22 oct»; Magic lleva la vista previa del último
     mensaje y la hora.
  3. Una fila pinta el punto verde de presencia dentro del texto del mensaje; Magic lo pone junto al avatar.
  4. «Disponibles ahora»: nombre + comuna, sin segunda línea («Libre este sábado»).
  5. Contador de no leídos a la derecha de la fila en V2; junto al nombre en Magic.
- **EXPECTED_FILES** `src/routes/_app/ahora.tsx`, `src/components/v2/views.tsx` (`Panel`), `src/components/v2/chat-format.ts`
- **VISUAL_CORRECTABLE_NOW** YES · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** YES
- **Bloqueado:** secciones OPIN/Esencias y línea de disponibilidad (sin campo en el contrato).
  **Corregible:** vista previa del último mensaje (`ConversationVM.lastMessage` existe), formato de hora,
  posición del contador y del punto de presencia.

### 3.2 Personas
- **ROUTE** `/personas` · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **HIGH**
- **WHY_OWNER_WILL_NOTICE** Es el corazón del descubrimiento y las tarjetas llegan sin foto y sin edad.
  La barra de nombre queda en nombre + comuna. Se lee como función a medio construir, no como estilo distinto.
- **BIGGEST_VISIBLE_DIFFERENCES**
  1. Sin fotografías: bloque gris con candado (el arnés sirve `photo=blurred`).
  2. El nombre no lleva edad ni marca de verificación.
  3. Falta la insignia «Interés mutuo» sobre la foto.
  4. La estrella de favorito no tiene estado activo visible.
  5. Sin avatares en los filtros ni en la cabecera.
- **EXPECTED_FILES** `src/routes/_app/personas.tsx`, `src/components/v2/PhotoPresentation.tsx`, `src/contracts/models.ts`
- **VISUAL_CORRECTABLE_NOW** NO · **BLOCKED_BY_DATA** YES · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** NO
- **Bloqueado:** `ProfileVM` no tiene edad, verificación ni interés mutuo. La foto existe en el contrato
  (`PhotoPresentation`), pero el arnés la sirve desenfocada: lo que se ve hoy no es defecto de producto.
  **No hay parte grande corregible separada de los bloqueos** → fuera del TOP 5.

### 3.3 Perfil
- **ROUTE** `/perfil` · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **HIGH**
- **WHY_OWNER_WILL_NOTICE** La identidad propia pierde edad, verificación, disponibilidad y etiquetas.
  Tres pestañas se ven deshabilitadas y se explica dos veces. La tarjeta «Tu álbum» enseña identificadores
  internos en texto.
- **BIGGEST_VISIBLE_DIFFERENCES**
  1. «Tu álbum» renderiza `photo.id` como subtítulo visible: `primary`, `extra-a`, `extra-b`.
  2. Sin edad, verificación, disponibilidad ni etiquetas (Trekking, Café, Diseño, Cine).
  3. Pestañas Comentarios / Mis OPIN / Reacciones deshabilitadas + dos frases de «se habilitarán».
  4. El panel de Ajustes muestra «Pendiente» en Seguridad y en Eliminar cuenta.
  5. La rejilla de fotos se sustituye por una lista de texto.
- **EXPECTED_FILES** `src/routes/_app/perfil.tsx`, `src/components/v2/AlbumPanel.tsx`
- **VISUAL_CORRECTABLE_NOW** YES · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** YES
- **Bloqueado:** edad, verificación, disponibilidad, etiquetas y fotos del álbum. **Corregible:** quitar los
  identificadores internos y dar a la tarjeta del álbum anatomía de foto (miniatura + etiqueta), y el estado
  del panel de Ajustes.

### 3.4 Notificaciones
- **ROUTE** `/notificaciones` · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **HIGH**
- **WHY_OWNER_WILL_NOTICE** Se lee como una lista de texto y no como actividad de personas: sin avatares ni
  nombres de quien hizo cada cosa. Falta el menú de tres puntos. El punto de no leída es un tinte, no una marca.
- **BIGGEST_VISIBLE_DIFFERENCES**
  1. Sin avatar del actor.
  2. Títulos genéricos («Nueva solicitud de chat») frente a los de Magic, escritos con el nombre
     («Diego quiere conversar contigo»).
  3. Sin punto de no leída visible (sólo fondo tenue y texto para lectores de pantalla).
  4. Sin menú «…» por fila, aunque el contrato expone `canRemove` / `canMarkRead`.
  5. V2 añade una tarjeta de permiso del navegador arriba y etiquetas de categoría en mayúsculas por día.
- **EXPECTED_FILES** `src/routes/_app/notificaciones.tsx`, `src/components/v2/notifications/NotificationFeed.tsx`,
  `src/components/v2/notifications/NotificationOptIn.tsx`
- **VISUAL_CORRECTABLE_NOW** YES · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** YES
- **Bloqueado:** avatar y título con nombre del actor (`NotificationVM` no tiene actor; `title`/`body` llegan
  compuestos del servidor). **Corregible:** marca visible de no leída, menú por fila, jerarquía de la fila y
  tratamiento de la tarjeta de permiso.

### 3.5 Ajustes / Privacidad
- **ROUTE** `/ajustes/privacidad` · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **HIGH**
- **WHY_OWNER_WILL_NOTICE** Pasa de dos grupos de opción y cuatro interruptores explicados a tres
  interruptores sin explicación. Faltan dos secciones del menú y los dos enlaces legales del pie.
- **BIGGEST_VISIBLE_DIFFERENCES**
  1. Faltan los grupos «¿Quién puede ver tu perfil?» y «¿Quién puede ver tus fotos adicionales?».
  2. Cuatro interruptores con descripción en Magic; tres sin descripción en V2.
  3. Menú: Privacidad / Notificaciones / Bloqueados / **Seguridad** / **Cuenta** + enlaces legales
     frente a Privacidad / Notificaciones / **Bloqueos** / **Apariencia**.
  4. V2 añade «Apariencia» como sección propia dentro de Ajustes.
  5. Cambia la frase de cabecera («qué relaciones mantienes» frente a «quién puede ponerse en contacto contigo»).
- **EXPECTED_FILES** `src/routes/_app/ajustes/$section.tsx`, `src/contracts/models.ts` (`PreferencesVM`)
- **VISUAL_CORRECTABLE_NOW** YES · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** YES
- **Bloqueado:** los dos grupos de opción y las secciones Seguridad / Cuenta (`PreferencesVM` sólo tiene
  `hiddenFromDiscovery`, `showOnlineStatus`, `allowPrivateRequests` y `theme`). **Corregible:** línea
  descriptiva bajo cada interruptor, fila de enlaces legales y rótulos del menú.

### 3.6 Solicitudes
- **ROUTE** `/chat/solicitudes` · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **MEDIUM**
- **WHY_OWNER_WILL_NOTICE** Cada solicitud pierde el mensaje que la acompañaba y el plazo para responder.
  Lo que en Magic es una petición con contexto, en V2 es una fila de estado.
- **BIGGEST_VISIBLE_DIFFERENCES**
  1. Sin chip de vencimiento («Vence en 7 días» / «Vence en 2 días» en ámbar); sólo un chip gris «Pendiente».
  2. Sin bloque con el mensaje citado.
  3. Sin menú «…» por fila.
  4. El explicador dice «Vencen solas» donde Magic dice «Vencen en 7 días».
  5. Sin avatares (monograma D / V) ni línea de origen («Desde tu OPIN…», «Desde Personas»).
- **EXPECTED_FILES** `src/routes/_app/chat/solicitudes.tsx`, `src/components/v2/RequestsPane.tsx`, `src/contracts/models.ts`
- **VISUAL_CORRECTABLE_NOW** YES · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** YES
- **Bloqueado:** mensaje citado y línea de origen (`PrivateRequestVM` no tiene campo de mensaje ni de procedencia).
  **Corregible:** chip de vencimiento (`expiresAt` existe), menú por fila (`canCancel`) y copia del explicador.

### 3.7 Salas
- **ROUTE** `/chat/salas` · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **MEDIUM**
- **WHY_OWNER_WILL_NOTICE** Ocho salas en Magic con vista previa, hora y presencia; cuatro en V2 con el mismo
  subtítulo repetido. La lista parece vacía de contenido aunque esté llena.
- **BIGGEST_VISIBLE_DIFFERENCES** 1. sin vista previa ni hora por sala; 2. sin punto de presencia;
  3. las cuatro filas comparten «Sala abierta para conversar en vivo.» (description nula en el fixture);
  4. cuatro salas frente a ocho; 5. la columna vacía coincide: «Elige una sala» es idéntico.
- **EXPECTED_FILES** `src/routes/_app/chat/salas/index.tsx`, `src/contracts/models.ts` (`RoomVM`)
- **VISUAL_CORRECTABLE_NOW** NO · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** NO
- **Bloqueado:** `RoomVM` no expone último mensaje, miembros ni actividad: la anatomía de fila de Magic no es
  calculable hoy.

### 3.8 Legal (shell y chrome)
- **ROUTE** `/legal/normas` · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **LOW**
- **WHY_OWNER_WILL_NOTICE** El marco ya se certificó en C2: misma tarjeta de estado, mismo radio, mismo borde,
  misma sombra. Magic publica un borrador completo y V2 un estado honesto: diferencia de producto, no de diseño.
- **BIGGEST_VISIBLE_DIFFERENCES** 1. Magic: cinco documentos + «Política de cookies»; V2: cuatro (D-02 = A);
  2. Magic: artículo sin borde, radio 24, ancho 820; V2: frame de estado con borde y radio 16;
  3. Magic: encabezado público con «Entrar / Crear cuenta»; V2: «Inicio»; 4. Magic: barra inferior de cinco documentos.
- **EXPECTED_FILES** `src/routes/legal/$slug.tsx`
- **VISUAL_CORRECTABLE_NOW** NO · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** NO
- **Bloqueado:** C2 = FROZEN_100 y el texto legal no está aprobado. Nada que corregir aquí.

### 3.9 Soporte (shell)
- **ROUTE** `/soporte` · **MAGIC_REFERENCE_AVAILABLE** **NO** · **OWNER_VISIBLE_DELTA** **LOW**
- **WHY_OWNER_WILL_NOTICE** No hay referencia: Magic no tiene `/soporte` ni `/support`. Sólo es comparable el
  shell de la app, que coincide.
- **BIGGEST_VISIBLE_DIFFERENCES** N/A.
- **EXPECTED_FILES** `src/components/v2/SupportUnavailable.tsx`
- **VISUAL_CORRECTABLE_NOW** NO · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** NO · **SAFE_TO_IMPLEMENT** NO
- C2 = FROZEN_100, certificado en el gate anterior.

### 3.10 FAQ
- **ROUTE** `/faq` · **MAGIC_REFERENCE_AVAILABLE** **NO** · **OWNER_VISIBLE_DELTA** **LOW**
- **WHY_OWNER_WILL_NOTICE** Superficie nueva de V2 sin equivalente en Magic: no hay par que comparar.
- **EXPECTED_FILES** `src/routes/faq.tsx`
- **VISUAL_CORRECTABLE_NOW** NO · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** NO · **SAFE_TO_IMPLEMENT** NO

### 3.11 Landing pública
- **ROUTE** `/` · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **MEDIUM**
- **WHY_OWNER_WILL_NOTICE** Comparte el hero pero cambia la composición: menos accesos, subtítulo más largo y
  el aviso de cuenta nueva que Magic no tiene.
- **BIGGEST_VISIBLE_DIFFERENCES** 1. Magic: cinco accesos en dos filas; V2: dos visibles y una fila con
  desplazamiento; 2. V2 usa cuatro frases de subtítulo donde Magic usa dos; 3. V2 añade «Chactivo es nuevo…»
  y «Sólo para mayores de 18 años»; 4. sin selector de tema en la cabecera de V2; 5. la firma dice «Chactivo»
  (correcto) donde el prototipo dice «Chatactivo».
- **EXPECTED_FILES** la landing vigente (`v2` root route)
- **VISUAL_CORRECTABLE_NOW** NO · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** NO
- **Bloqueado:** los accesos OPIN/Intenciones y el aviso de cuenta nueva son decisiones ya aprobadas
  (paquete de copy P0, SUP-NOLOGIN-01 = A). No se corrigen contra Magic sin reabrir esas decisiones.

### 3.12 Fallback 404 / SSR
- **ROUTE** `/ruta-que-no-existe-xyz` · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **MEDIUM**
- **WHY_OWNER_WILL_NOTICE** En V2 la 404 aparece sin cabecera, sin marca navegable y sin shell. En Magic
  conserva el encabezado público con «Entrar» y «Crear cuenta».
- **BIGGEST_VISIBLE_DIFFERENCES** 1. V2 no pinta ningún `nav`/`header`/`aside` (medido: 0); 2. un «404» de
  48 px como `h1` y el título real en `h2`; 3. Magic: título 32/800 sin numeral; 4. botón «Ir al inicio»
  frente a «Volver al inicio»; 5. Magic conserva tema y accesos de sesión.
- **EXPECTED_FILES** `src/routes/__root.tsx` (`NotFoundComponent`)
- **VISUAL_CORRECTABLE_NOW** YES · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** NO · **SAFE_TO_IMPLEMENT** YES
- Sin bloqueo; penalizado sólo por exposición (se ve cuando un enlace está mal escrito).

### 3.13 Navegación móvil
- **ROUTE** todas · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **MEDIUM**
- **WHY_OWNER_WILL_NOTICE** La barra inferior tiene cuatro destinos en V2 y cinco en Magic: falta OPIN.
  En la cabecera, el círculo de cuenta está vacío.
- **BIGGEST_VISIBLE_DIFFERENCES** 1. Ahora / Chat / Personas / Perfil frente a Ahora / **OPIN** / Chat /
  Personas / Perfil; 2. sin avatar en la cabecera; 3. el contador de no leídos sólo aparece en Chat;
  4. la cabecera móvil no lleva el avatar del menú de cuenta.
- **EXPECTED_FILES** `src/components/v2/layout/*` (AppShell móvil)
- **VISUAL_CORRECTABLE_NOW** NO · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** NO
- **Bloqueado:** el destino OPIN y el avatar dependen de AppShell y del contrato de identidad; el gate excluye AppShell.

### 3.14 Shell de escritorio (cabecera)
- **ROUTE** todas · **MAGIC_REFERENCE_AVAILABLE** YES · **OWNER_VISIBLE_DELTA** **MEDIUM**
- **WHY_OWNER_WILL_NOTICE** Cuatro destinos en V2 y cinco en Magic; el menú de cuenta dice «Mi cuenta» con un
  círculo vacío donde Magic muestra nombre y avatar.
- **BIGGEST_VISIBLE_DIFFERENCES** 1. falta OPIN; 2. sin avatar de usuario en las 12 superficies de la app;
  3. contadores sólo en Chat; 4. altura y orden de la cabecera idénticos.
- **EXPECTED_FILES** `src/components/v2/layout/*` (AppShell escritorio)
- **VISUAL_CORRECTABLE_NOW** NO · **BLOCKED_BY_DATA** NO · **BLOCKED_BY_CONTRACT** YES · **SAFE_TO_IMPLEMENT** NO

**Recuento:** HIGH 5 · MEDIUM 6 · LOW 3 · **total 14**.

---

## §4. Revisión del owner — TOP 5 y sólo TOP 5

Las URLs usan el arnés local `http://127.0.0.1:4390/__review`, verificado **HTTP 200** hoy.
Las capturas son de la misma hora y del mismo entorno.

### TOP_1 · Ahora
- **AREA** Ahora · `/ahora`
- **LOOK_HERE**
  1. «Continuar donde ibas»: las filas de chat muestran `22 oct` donde Magic pone el último mensaje y la hora.
  2. Una fila lleva el punto verde de presencia dentro del texto («● ¿Te tinca el café…»).
  3. Debajo faltan «Esencias» y «OPIN para ti»; V2 pinta «Salas con conversación» con tres subtítulos idénticos.
- **MAGIC_SCREENSHOT** `_EVIDENCE/TOP1/MAGIC_1440x900.png` · `MAGIC_390x844.png`
- **V2_SCREENSHOT** `_EVIDENCE/TOP1/V2_1440x900.png` · `V2_390x844.png`
- **V2_REVIEW_URL** `http://127.0.0.1:4390/__review?embed=1&path=/ahora&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete`

### TOP_2 · Perfil
- **AREA** Perfil · `/perfil`
- **LOOK_HERE**
  1. Baja hasta «Tu álbum»: cada fila muestra `primary`, `extra-a`, `extra-b` como texto visible.
  2. El nombre no lleva edad ni verificación, y no hay línea de disponibilidad ni etiquetas.
  3. «Comentarios», «Mis OPIN» y «Reacciones» están deshabilitadas, con dos frases de «se habilitarán».
- **MAGIC_SCREENSHOT** `_EVIDENCE/TOP2/MAGIC_1440x900.png` · `MAGIC_390x844.png`
- **V2_SCREENSHOT** `_EVIDENCE/TOP2/V2_1440x900.png` · `V2_390x844.png`
- **V2_REVIEW_URL** `http://127.0.0.1:4390/__review?embed=1&path=/perfil&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete`

### TOP_3 · Notificaciones
- **AREA** Notificaciones · `/notificaciones`
- **LOOK_HERE**
  1. Ninguna fila tiene avatar: Magic pone la cara del actor y escribe el título con su nombre.
  2. La no leída se marca sólo con fondo tenue; no hay punto, y el «…» por fila no existe.
  3. Arriba aparece una tarjeta de permiso del navegador que en Magic no compite con la lista.
- **MAGIC_SCREENSHOT** `_EVIDENCE/TOP3/MAGIC_1440x900.png` · `MAGIC_390x844.png`
- **V2_SCREENSHOT** `_EVIDENCE/TOP3/V2_1440x900.png` · `V2_390x844.png`
- **V2_REVIEW_URL** `http://127.0.0.1:4390/__review?embed=1&path=/notificaciones&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete`

### TOP_4 · Ajustes / Privacidad
- **AREA** Ajustes / Privacidad · `/ajustes/privacidad`
- **LOOK_HERE**
  1. Magic abre con dos grupos de opción («¿Quién puede ver tu perfil?»); V2 va directo a los interruptores.
  2. Cada interruptor de Magic lleva una línea explicativa; los tres de V2 no llevan ninguna.
  3. El menú de V2 termina en «Apariencia»: faltan Seguridad, Cuenta y los dos enlaces legales.
- **MAGIC_SCREENSHOT** `_EVIDENCE/TOP4/MAGIC_1440x900.png` · `MAGIC_390x844.png`
- **V2_SCREENSHOT** `_EVIDENCE/TOP4/V2_1440x900.png` · `V2_390x844.png`
- **V2_REVIEW_URL** `http://127.0.0.1:4390/__review?embed=1&path=/ajustes/privacidad&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete`

### TOP_5 · Solicitudes
- **AREA** Solicitudes · `/chat/solicitudes`
- **LOOK_HERE**
  1. Cada solicitud muestra un chip gris «Pendiente»; Magic muestra «Vence en 7 días» (ámbar cuando apura).
  2. No hay menú «…» por fila.
  3. Falta el bloque con el mensaje que acompañó la solicitud — **bloqueado**: el contrato no tiene ese campo.
- **MAGIC_SCREENSHOT** `_EVIDENCE/TOP5/MAGIC_1440x900.png` · `MAGIC_390x844.png`
- **V2_SCREENSHOT** `_EVIDENCE/TOP5/V2_1440x900.png` · `V2_390x844.png`
- **V2_REVIEW_URL** `http://127.0.0.1:4390/__review?embed=1&path=/chat/solicitudes&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete`

---

## §5. Qué quedó fuera del TOP 5 y por qué

| Superficie | Delta | Motivo |
|---|---|---|
| Personas | HIGH | Sin parte grande corregible: foto, edad, verificación e interés mutuo dependen de datos y contrato. |
| Salas | MEDIUM | `RoomVM` no expone último mensaje ni actividad: la anatomía de Magic no es calculable. |
| Fallback 404 | MEDIUM | El más corregible de todos (cero bloqueos) pero el de menor exposición: primero en la cola de correcciones. |
| Landing pública | MEDIUM | Las diferencias vienen de decisiones de copy ya aprobadas (P0 y SUP-NOLOGIN-01 = A). |
| Navegación móvil y shell de escritorio | MEDIUM | AppShell excluido por el gate; el destino OPIN es decisión de producto. |

**Dos observaciones que cruzan todas las superficies** (no se puntúan aparte):
falta el destino **OPIN** en la barra superior y en la barra inferior móvil, y el **avatar de cuenta nunca
se renderiza** (círculo blanco vacío).

---

## §6. Artefactos del arnés que NO son deltas

1. **Fotos:** el arnés captura con `photo=blurred`; los candados de Personas y los círculos vacíos de Perfil
   son ese estado, no el producto en runtime.
2. **Conteos:** 4 de 8 salas, 2 solicitudes, «Tienes 3 conversaciones esperándote» y nombres como Valentina
   o Camila son del fixture.
3. **Descripción repetida de salas:** el fixture trae `description` nula y cae al literal por defecto.
4. **Marca:** «Chactivo» (V2) frente a «Chatactivo» (prototipo). V2 es el nombre correcto; aquí no hay corrección.

---

## §7. Medidas de apoyo

| Superficie | Viewport | Magic `h1` / alto | V2 `h1` / alto |
|---|---|---|---|
| Ahora | 390×844 | Hola, Daniel / 3394 | Hola, Daniel / 1200 |
| Ahora | 1440×900 | Hola, Daniel / 1812 | Hola, Daniel / 900 |
| Perfil | 390×844 | Daniel, 28 / 1599 | Daniel / 2417 |
| Perfil | 1440×900 | Daniel, 28 / 900 | Daniel / 1680 |
| Notificaciones | 390×844 | Notificaciones / 1343 | Notificaciones / 962 |
| Ajustes | 390×844 | Ajustes / 1136 | Ajustes / 844 |
| Solicitudes | 1440×900 | Chat / 900 | Solicitudes / 900 |
| 404 | ambos | Esta página no existe / navs 1 | 404 / navs 0 |

Desbordamiento horizontal: **0** en las 44 capturas (`scrollWidth == innerWidth`).

---

## §8. Integridad

- **CODE_CHANGED = NO** — ningún archivo del árbol canónico fue creado, editado ni borrado; el gate sólo lee
  y captura. Los seis hashes del slice C2 siguen idénticos a los certificados en el gate anterior
  (`StatePanel cdcd2cf6…`, `views faf5d8f2…`, `SupportUnavailable 6e02951f…`, `legal/$slug 6ff2010a…`).
  Los hashes de los 11 archivos citados en este mapa quedan en `comparison-map.json → integrity`.
- **PRODUCTION_CHANGED = NO** · **DEPLOY = NO** · sin SQL, sin backend, sin Supabase, sin tocar
  Perfil, Settings, Solicitudes, C2, Privados, Salas, AppShell.
- Servidor de Magic (`:4410`) detenido al terminar la captura; V2 (`127.0.0.1:4390`) queda **RUNNING** y
  responde **HTTP 200**.

---

## §9. OUTPUT

```
SURFACES_AUDITED = 14
HIGH_VISIBLE = 5
MEDIUM_VISIBLE = 6
LOW_VISIBLE = 3
TOP_1 = Ahora
TOP_2 = Perfil
TOP_3 = Notificaciones
TOP_4 = Ajustes / Privacidad
TOP_5 = Solicitudes
OWNER_REVIEW_SURFACES = 5
LOW_SENT_TO_OWNER = 0
PREVIEW_SERVER_STATUS = RUNNING
CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
VEREDICTO: V2_MAGIC_OWNER_HIGH_IMPACT_VISUAL_COMPARISON_MAP_READY
STOP.
```
