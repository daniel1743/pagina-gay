# V2 — Especificación de producto: OPIN histórico, OPIN V2, Esencias y superficies ocultas

**Gate:** `V2_PRODUCT_OPIN_LEGACY_ESENCIAS_AND_HIDDEN_SURFACES_SPEC_R1`
**Rol:** Agente 3 Naranja — Producto / UX / Copy / Auditoría
**Fecha:** 2026-10-29
**Modo:** solo lectura sobre datos y frontend. Sin SQL, sin mutación de backend, sin Production, sin deploy, sin mutación de Firebase, sin activar OPIN ni Esencias.

---

## 0. Estado físico y autoridad

| Dato | Valor |
|---|---|
| Ruta física del repo | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| Branch | `integrar-cambios` |
| HEAD | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` (`f2d9d7d1`) |
| Fecha del commit | 2026-10-25 00:01:11 -0300 |
| Frontend canónico V2 | `v2-integration/approved` |
| Versionado de `v2-integration` | **0 archivos rastreados por Git** (`git ls-files v2-integration` = 0) |
| Frontend legacy | `src/` en la raíz del repo (V1, no es la autoridad V2) |

**Advertencia de autoridad:** todo lo que este documento diga sobre UI V2 se refiere a `v2-integration/approved`. La raíz `src/` es V1 y no se usa como fuente de verdad de producto V2. `v2-integration/approved` no está versionado: no existe copia en Git ni posibilidad de recuperación desde historial. Cualquier cambio futuro debe preservarse por fuera de Git (patch + tar + SHA-256), como ya se hizo en `v2-integration/preserved/`.

**Cambios realizados en este gate:** únicamente estos cuatro documentos en la raíz. No se tocó `v2-integration/approved`, no se ejecutó SQL, no se accedió a Production, no se mutó Firebase.

---

## 1. Veredictos

| Materia | Veredicto | Condición |
|---|---|---|
| OPIN histórico | `OPIN_LEGACY_PRODUCT_SPEC_READY_FOR_BACKEND_PREFLIGHT` | La evidencia alcanza para iniciar el preflight de backend. El preflight debe producir el censo de admisibilidad y congelar el corpus antes de cualquier importación. Quedan 5 decisiones del owner (§7). |
| Esencias | `ESENCIAS_PRODUCT_CONTRACT_READY_FOR_BACKEND_DESIGN` | Contrato de producto definido. No existe contrato backend: las 12 operaciones de `src/proposals/essences.ts` son propuesta de presentación, no operaciones aprobadas. |
| Registro de superficies ocultas | `HIDDEN_SURFACES_REGISTRY_RECONCILED` | 17 superficies inventariadas y reconciliadas contra código, contrato y auditorías previas. Ver `V2_HIDDEN_SURFACES_MASTER_REGISTRY_R1.md`. |

**Semántica de los veredictos:** «READY_FOR_BACKEND_PREFLIGHT» significa que el producto está suficientemente especificado para que backend haga un preflight de solo lectura y devuelva un censo y un plan. **No** significa que se pueda importar, activar ni escribir nada. «READY_FOR_BACKEND_DESIGN» significa que backend puede diseñar el contrato; no que exista implementación.

---

## 2. Objetivo A — OPIN histórico

### 2.1 Definición de producto

**OPIN histórico es el contenido auténtico publicado en la versión anterior de Chactivo, conservado dentro de OPIN V2 como archivo, no como experiencia anónima activa.**

Es:

- texto original de OPIN V1, conservado sin reescritura;
- comentarios originales asociados a ese texto, conservados como archivo;
- una representación de autoría de archivo, estable y honesta;
- contenido que puede recibir **actividad nueva** de usuarios reales de V2 (comentarios, reacciones, likes, favoritos), almacenada en Supabase.

No es:

- un tablón anónimo todavía abierto;
- una recuperación de cuentas ni de identidades;
- una invitación a publicar de forma anónima en V2;
- una reconstrucción de quién dijo qué;
- una copia navegable de Firebase;
- una importación de métricas, likes o reacciones históricas presentadas como si fueran de V2.

### 2.2 Reglas del owner y su traducción a producto

| # | Regla | Traducción a producto |
|---|---|---|
| 1 | V2 no acepta anonimato como experiencia activa | Ningún composer, comentario ni perfil V2 permite publicar como anónimo o invitado. El anonimato histórico existe solo como **atribución de archivo**, nunca como opción disponible. |
| 2 | Ningún avatar legacy gris puede aparecer en V2 | Se prohíbe el fallback gris/silueta genérica para autores históricos. Se usa una representación de archivo ilustrada y de marca (§2.5 y doc 2). |
| 3 | Si existe foto válida y reutilizable, puede conservarse bajo reglas de privacidad | Por defecto **no** se reutilizan fotos históricas. Solo se conserva una foto si el owner autoriza el caso y existe base de privacidad. Hoy no hay autorización ni base verificada. |
| 4 | Si no existe, asignar representación humana LEGACY de Chactivo | Se asigna una representación ilustrada, estilizada, no fotográfica, estable por autor. |
| 5 | No fingir que esa representación es la foto real | Alt text «Representación de archivo», nunca «Foto de». Sin efecto de retrato realista. |
| 6 | Mismo `legacy_author_id` = misma representación en todo OPIN/comentarios | La variante visual se deriva de forma determinista del ID opaco y se persiste. Nunca aleatoria por render. |
| 7 | `canOpenProfile=false`, `canRequestPrivateChat=false`, `canStartPrivateChat=false` | El nombre no es enlace. No hay CTA de perfil, mensaje, seguimiento ni invitación a chat. |
| 8 | El contenido histórico puede recibir comentarios/reacciones nuevos de usuarios V2 | `canComment`/`canReact`/`canLike` no se apagan por ser histórico. Se apagan solo por moderación o cierre explícito. |
| 9 | La actividad nueva vive en Supabase | Ninguna interacción nueva se escribe en Firebase. Firebase queda como fuente congelada de solo lectura. |
| 10 | La cuenta histórica no se vincula automáticamente a una cuenta Supabase | No hay matching por UID, nombre, email ni foto. La vinculación es un flujo futuro, fuera de alcance. |
| 11 | Recuperación futura de autoría = futuro / fuera de alcance | El modelo deja el campo preparado, pero no se implementa ni se promete en UI. |

### 2.3 Evidencia del corpus

Fuente primaria: `_auditoria_opin_firebase_supabase/AUDITORIA_OPIN.md`, `VERIFICACIONES_1_7.md`, `dump_opin_posts.json`, `dump_opin_comments.json` y el snapshot en vivo `ch01_dryrun/live_opin_posts.json` / `live_opin_comments.json`.

| Métrica | Dump congelado | Snapshot en vivo (`ch01_dryrun`) |
|---|---:|---:|
| Posts | 262 | 264 |
| Comentarios | 455 | 462 |
| Total documentos | 717 | 726 |
| Ventana `createdAt` de posts | 2026-01-13 → 2026-10-08 | 2026-01-13 → 2026-10-16 |
| Ventana `createdAt` de comentarios | — | 2026-01-30 → 2026-10-10 |
| Autores únicos en posts | 213 | — |
| Autores únicos en comentarios | 167 | — |
| UIDs distintos en el corpus | 307 (según decisión D-MIG) | — |
| Posts con `username = "Anónimo"` | 251 / 262 | — |
| Nombres de usuario distintos en posts | 10 | — |
| Autor con más posts | 15 | — |
| Autores con 1 post | 191 | — |
| Posts con `isSeeded = true` | 8 (campo presente en 11) | — |
| Posts con `imageUrl` no vacío | 0 (campo presente en 10) | — |
| Posts con patrón telefónico | 25 | — |
| Comentarios con patrón telefónico | 3 | — |
| Comentarios huérfanos (post inexistente) | 18 | — |
| Posts caducados | 234 | — |
| Avatares de posts | 259 vacíos, 3 SVG data URI | — |
| Avatares de comentarios | 371 DiceBear, 55 Cloudinary, 25 SVG data URI, 4 vacíos | — |
| Referencias `likedBy` | 77 referencias a 40 UIDs | — |
| Mapas de reacciones | 85 | — |

**Hechos que cambian el diseño:**

1. **La autoría histórica es, en la práctica, anónima.** 251 de 262 posts usan el literal «Anónimo» y solo hay 10 nombres distintos para 213 IDs. No se pueden fabricar 213 cuentas ni 213 biografías.
2. **Hay 18 comentarios huérfanos.** No se pueden mostrar colgando de un post inexistente. Deben excluirse o reasignarse solo con evidencia; por defecto se excluyen del archivo visible y se contabilizan.
3. **Hay 8 posts sembrados.** No son contenido auténtico de usuario. Se excluyen del archivo público salvo que el owner decida lo contrario con etiqueta explícita; la opción por defecto es excluirlos.
4. **Hay datos de contacto en 25 posts y 3 comentarios.** Deben redactarse antes de mostrarse. No se redacta Firebase: se redacta la copia importada.
5. **No hay media en posts.** El campo `imageUrl` existe en 10 documentos y está vacío en todos. La media histórica de OPIN no es un problema de producto; no hay nada que importar.
6. **Hay 55 fotos de perfil reales en comentarios (Cloudinary).** Son el único caso donde la regla 3 podría aplicar. Por privacidad, el valor por defecto es no reutilizarlas. Si el owner autoriza, se hace caso por caso y con representación que no sugiera cuenta activa.
7. **Las métricas de V1 no son importables como métricas de V2.** Los contadores actuales de Supabase (39.227 vistas, 888 likes, 385 comentarios) fueron zerados por el trigger `protect_opin_server_metrics`; los likes históricos no tienen tabla de origen. No se inventan.
8. **El corpus no está congelado de forma inmutable.** Hay deriva 262→264 y 455→462. Cualquier importación debe partir de un manifiesto con hash y de un corte declarado.

### 2.4 Admisibilidad de contenido

Antes de mostrar un post histórico debe pasar un censo de admisibilidad. El censo es trabajo de preflight, no de este gate. Las clases son:

| Clase | Definición | Acción |
|---|---|---|
| `A — admisible` | Texto auténtico, sin datos de contacto, sin riesgo evidente. | Se muestra tal cual, con atribución histórica. |
| `B — admisible con redacción` | Texto auténtico con teléfono, red social, URL de contacto u otro dato personal. | Se muestra la copia redactada; se conserva el original solo en el almacenamiento seguro de archivo, fuera de la UI. |
| `C — no admisible` | Sembrado, spam, contenido ilegal, doxxing, amenaza, contenido sexual con menores, dato sensible de tercero. | No se muestra. Se conserva la referencia y el motivo para auditoría. |
| `D — revisión manual` | Caso dudoso: solicitud explícita, conflicto, contenido sensible no ilegal. | Decide moderación con criterio documentado. Sin decisión, no se publica. |

**Reglas del censo:**

- El censo se hace sobre la copia congelada, nunca sobre Firebase en vivo.
- Cada exclusión debe tener motivo y quedar contabilizada. No se borra nada en silencio.
- La redacción es determinista y auditable; no se reescribe el texto más allá del dato retirado.
- Un post excluido no aparece en el feed ni por enlace directo. Devuelve el estado de archivo no disponible, sin filtrar el contenido.
- Los posts sembrados se excluyen por defecto. Si el owner quisiera mostrarlos, irían marcados como «Contenido de ejemplo de la versión anterior», nunca como autoría real.

### 2.5 Identidad histórica

Modelo propuesto (detalle visual en `V2_OPIN_LEGACY_AUTHOR_PRESENTATION_SPEC_R1.md`):

- **`legacy_author_id`**: UUID opaco generado aleatoriamente en servidor. **Nunca** derivado del UID de Firebase (`uuid_v5(uid)` está prohibido por decisión ya tomada).
- **`display_name_snapshot`**: el nombre tal como se publicó. Si es «Anónimo» o está vacío, se muestra «Anónimo».
- **`attribution`**: `historical_snapshot`.
- **`author_profile_id`**: `null`.
- **`canOpenAuthorProfile` / `canRequestPrivateChat` / `canStartPrivateChat`**: `false` siempre.
- **Representación**: variante ilustrada de archivo, estable por `legacy_author_id`, persistida como `legacy_avatar_variant`.
- **Clase de presentación**: `anonymous_archive` para los autores cuyo nombre es «Anónimo» o vacío; `named_archive` para los 10 nombres restantes. Varios IDs pueden compartir la misma variante visual anónima; lo que no puede pasar es que un mismo ID cambie de representación.

La capa de presentación no muestra UIDs, no muestra el ID opaco, no muestra el nombre de la colección de origen y no permite inferir identidad.

### 2.6 Actividad nueva sobre contenido histórico

| Elemento | Regla |
|---|---|
| Comentario nuevo | Se escribe en Supabase, asociado a una referencia opaca al post histórico. Autor = usuario V2 real, con su perfil y su representación canónica. |
| Respuesta a comentario histórico | Se permite; el comentario histórico es el padre. No se notifica al autor histórico (no tiene cuenta). |
| Respuesta a comentario nuevo | Notifica al autor V2 del comentario respondido, según reglas de notificación. |
| Reacción / like / favorito | Se escribe en Supabase. Nunca se escribe en Firebase. |
| Texto histórico | Inmutable. No se edita ni se borra desde V2. |
| Comentario histórico | Inmutable y de solo lectura. No se puede editar ni responder *como* él. |
| Contadores | Se separan: `currentCount` (actividad V2) y `historicalCount` (solo si fue importado y verificado). Si no está verificado, el contador histórico no se muestra: no se inventa ni se estima. |
| Cierre | Moderación puede cerrar la discusión de un post histórico (`discussionState = closed`) sin tocar el archivo. |
| Visibilidad | Moderación puede ocultar un post histórico en V2 (`hidden_in_v2`) sin borrar el original ni la copia de archivo. |

**Consecuencia de producto:** el post histórico se comporta como un post V2 normal en lo que respecta a actividad nueva, salvo que su autoría es de archivo, su texto es inmutable y no hay destinatario de notificación del lado histórico. Esto **contradice** los fixtures actuales, que ponen `discussionState: historical ? 'closed' : 'open'` y `canComment: !historical` (`src/qa/fixtures.ts:75-76`, `src/review/fixtures.ts:71-72`). Esos fixtures deben corregirse antes de certificar la superficie. Se registra como defecto de contrato, no como decisión pendiente.

### 2.7 Caducidad

- El contenido histórico **no caduca**. `expires_at` de V1 no se aplica al archivo.
- **Decisión aprobada `D-OPIN-LEG-05 = B`:** el OPIN V2 nuevo se cierra/archiva a los 30 días, sigue visible como cerrado y el autor puede renovarlo. No hay borrado automático. El histórico queda explícitamente fuera de esa regla.

### 2.8 Superficies y estados

| Superficie | Estado histórico |
|---|---|
| Feed OPIN | Modo «Todo» mezcla cronológicamente live + histórico; modo «Histórico» solo archivo. Cada tarjeta histórica lleva marca de archivo. |
| Detalle de post | Texto, autor de archivo, comentarios históricos y comentarios nuevos en hilos separados visualmente por origen, no por color solamente. |
| Composer | No permite publicar como histórico ni anónimo. Si se llega desde un post histórico, el composer es el normal de V2. |
| Perfil de autor | No existe ruta. Solo ficha explicativa de autor histórico (doc 2). |
| Perfil propio | «Mis OPIN» no incluye contenido histórico: no pertenece al usuario V2. |
| Búsqueda / enlaces | Un enlace a post histórico funciona; un enlace a perfil histórico no existe y no debe generarse. |
| Notificaciones | No se generan notificaciones hacia autores históricos. |

### 2.9 Copy base (es-CL)

| Pieza | Texto |
|---|---|
| Marca de post | «Publicación histórica» |
| Marca compacta de comentario | «Archivo» |
| Ficha de autor | «Cuenta de la versión anterior» |
| Explicación | «Este contenido se publicó en la versión anterior de Chactivo. La cuenta no existe en Chactivo V2: no se puede abrir, seguir ni escribirle.» |
| Actividad nueva | «Puedes comentar y reaccionar. El texto original no se modifica.» |
| Sin comentarios históricos | «Esta publicación no tiene comentarios guardados.» |
| Post no disponible | «Esta publicación histórica no está disponible.» |
| Error de carga | «No pudimos cargar el archivo. Inténtalo de nuevo.» |
| Alt de representación | «Representación de archivo del autor» |

Reglas de copy: nunca «usuario verificado», «miembro desde», «en línea», «última conexión», «foto de perfil» para la ilustración, ni «cuenta recuperada». La palabra «archivo» debe aparecer al menos una vez por superficie para que la atribución no dependa solo de un icono.

### 2.10 Accesibilidad

- La marca de archivo es texto + icono; nunca solo color.
- Contraste AA en todo texto, incluida la marca y la fecha.
- La ilustración es decorativa cuando el nombre y la marca están presentes (`alt=""`); si aparece sola, lleva alt descriptivo.
- La ficha de autor se abre con botón de 44×44 px, `aria-expanded`, foco devuelto al cerrar, `role="dialog"`, `aria-labelledby`, cierre con Escape.
- El orden de lectura es: nombre → estado de archivo → fecha → texto.
- No hay movimiento ni animación de entrada; se respeta `prefers-reduced-motion`.
- Los enlaces de salida del estado vacío son enlaces reales, no botones simulados.

### 2.11 Riesgos de producto

| Riesgo | Mitigación |
|---|---|
| Que el archivo parezca un tablón anónimo activo | Marca de archivo persistente, copy explícito, composer sin opción anónima. |
| Que la representación parezca una cuenta real | Ilustración estilizada, sin presencia, sin perfil, sin CTA social, alt «representación». |
| Que se filtren UIDs o teléfonos | Mapa servidor-only, redacción en importación, prohibición de exponer `userId`/`profileId`, revisión de payloads. |
| Que se inventen métricas | `historicalCount` solo si está verificado; si no, se omite. |
| Que un post histórico se trate como live y se edite | Texto inmutable en contrato y en backend; sin operación de edición histórica. |
| Que se notifique a un autor inexistente | Sin notificaciones hacia autores históricos; solo entre usuarios V2. |
| Que el archivo crezca con contenido sembrado | Exclusión por defecto de `isSeeded`. |

---

## 3. Objetivo B — OPIN V2 nuevo

### 3.1 Definición

OPIN V2 es un tablón de intenciones **identificadas** para personas adultas: qué busca alguien ahora, en un contexto y una ciudad, con una conversación pública y una salida a chat privado sujeta a permisos. No es un foro anónimo y no acepta invitados.

### 3.2 Modelo de contenido

| Campo | Regla de producto | Estado en contrato |
|---|---|---|
| Autor | Cuenta V2 real, sin anonimato ni invitado. | `AuthorVM` con `attribution: canonical`. |
| Texto | Obligatorio, 1–500 caracteres (provisional hasta `app.getRules`). | `opinBody` en reglas, no certificado. |
| Título | Fuera de P0: el contrato usa `content`, no `title`. | No existe en `OpinPostVM`. |
| Tipo/categoría | Fuera de P0: no hay `type` en el contrato ni en la tabla. | Bloqueante B3 previo. |
| Ciudad / contexto | Presente en el modelo de datos V1; no está en `OpinPostVM`. | Decisión de producto: P0 sin ciudad o añadir campo. |
| Media | Fuera de P0. No hay media en el contrato de OPIN. | No implementar. |
| Enlaces/contacto | Prohibidos en el texto: teléfono, redes, URL de contacto. | Validación de composer + moderación. |
| Caducidad | Abierta (`D-MIG-04 / O6`). | No prometer. |
| Estado | `live` / `closed` / `expired` / `removed` / `hidden`. | `discussionState` cubre discusión, no ciclo de vida completo. |

### 3.3 Acciones de producto

| Acción | Operación existente | Regla |
|---|---|---|
| Publicar | `opin.create` | Solo cuenta identificada, adulta, con onboarding completo. |
| Editar | `opin.update` | Solo autor; deja `editedAt`; no reescribe historial. |
| Eliminar | `opin.remove` | Soft delete; no borra comentarios de terceros. |
| Comentar | `opin.addComment` | Autor identificado; sin edición de comentarios en P0. |
| Responder | `opin.reply` | Notifica al autor del comentario respondido. |
| Like | `opin.setLike` | Idempotente; no notifica en cada toggle. |
| Reacción | `opin.setReaction` | Conjunto de reacciones desde reglas; una por usuario y post. |
| Favorito | `opin.setFavorite` | Privado; no genera notificación al autor. |
| Compartir | `opin.shareIntent` | Intención de compartir; no publica por sí sola. |
| Reportar | `safety.report` | Categorías desde reglas; acuse al reportante. |
| Cerrar discusión | `opin.setState` | Autor o moderación, según política. |
| Eliminar comentario | `opin.removeComment` | Autor del comentario o moderación. |
| Tiempo real | `realtime.opin` | Solo si está certificado; si no, refresco manual. |

### 3.4 Moderación

**Modelo:** pre-chequeo automático + revisión humana + decisión apelable.

- **Pre-chequeo:** contacto, spam, amenaza, contenido ilegal, suplantación. No bloquea por palabras aisladas cuando el contexto es legítimo; deriva a revisión.
- **Cola de moderación:** cada reporte entra con categoría, contexto, autor, historial y estado. Sin exposición de datos privados.
- **Acciones:** ocultar, cerrar discusión, eliminar, advertir, suspender, escalar. Toda acción deja registro con actor, motivo, fecha y resultado.
- **Resultado al usuario:** el reportante recibe acuse y, cuando la política lo permita, el desenlace. El autor recibe aviso de la acción y puede apelar.
- **Separación de funciones:** moderación no puede usar OPIN para vigilar chats privados; no tiene acceso a conversaciones privadas. Supervisor audita, no impersona.
- **Histórico:** moderar un post histórico no muta Firebase; oculta o cierra en V2.

**Bloqueante:** no existen operaciones de moderación en `ports.ts`, ni `staff_memberships` en la base. Sin autoridad de staff no hay moderación real. El panel V1 no es portable.

### 3.5 Supervisor

- Rol dentro de `staff_memberships`, con permisos explícitos y auditados.
- Puede ver la cola, reasignar, revertir una acción y consultar el registro.
- No puede leer chats privados, no puede suplantar cuentas, no puede cambiar roles sin segundo actor.
- Toda acción sensible requiere motivo y queda en registro inmutable.
- **Estado:** bloqueado por `staff_memberships` inexistente y por el cierre P0 del panel admin (62 requisitos).

### 3.6 Notificaciones

Eventos ya nombrados en el contrato: `opin_comment`, `opin_reply`, `opin_reaction`.

Reglas:

- Una acción = una notificación. No se duplica por realtime + refresh.
- No se notifica al autor por su propia acción.
- Like y favorito no generan notificación en P0; reacción sí, si el owner lo confirma.
- Respuesta a comentario histórico: sin notificación al histórico; sí al autor V2 si responde a un comentario nuevo.
- Agrupación: máx. una notificación por post y ventana, con contador; el detalle vive en la bandeja.
- Preferencias por categoría; el usuario puede apagar sin perder el evento.

### 3.7 Relación con el histórico

- Mismo feed, mismo detalle, mismos actions; distinta atribución.
- Filtro «Histórico» separado del live.
- Los contadores se muestran separados y nunca se suman sin etiqueta.
- Los comentarios históricos y nuevos conviven, pero el origen es visible por texto, no solo por color.
- Un usuario V2 no puede «reclamar» un post histórico desde la UI.

### 3.8 Reglas que deben existir antes de desbloquear OPIN

1. Corpus histórico congelado con manifiesto y hash; corte declarado.
2. Censo de admisibilidad A/B/C/D con motivos y recuentos.
3. Mapa de autoría server-side con UUID aleatorio; prohibido derivar del UID.
4. Importación de posts y comentarios históricos como solo lectura.
5. Corrección del trigger que zeró métricas (B2) antes de confiar en contadores.
6. `opin.historical` implementado y certificado, no solo declarado.
7. Las 15 operaciones `opin.*` + `realtime.opin` certificadas.
8. `app.getRules` certificado con límites, reacciones y categorías de reporte.
9. `safety.report` certificado con acuse y desenlace.
10. Notificaciones de OPIN certificadas con la regla una acción = una notificación.
11. Moderación y Supervisor con `staff_memberships` y registro de auditoría.
12. Documentos legales completos y aceptación de normas en onboarding.
13. Invariantes de contrato corregidos: histórico con `authorProfileId=null` y tres capacidades en `false`; actividad nueva permitida.
14. Presentación de autor histórico certificada (doc 2).
15. Revisión de privacidad del corpus: UIDs, teléfonos, fotos de terceros, posts sembrados.

Nada de esto se implementa en este gate.

---

## 4. Objetivo C — Esencias

### 4.1 Definición

**Esencias es la superficie de pensamientos, emociones, vivencias e intereses: lo que alguien está viviendo, no lo que está solicitando.**

No es una superficie de solicitud sexual explícita. Una Esencia puede hablar de sexualidad como experiencia, duda o conversación; no puede ser una búsqueda de pareja sexual ni un anuncio de contacto.

### 4.2 Frontera con OPIN

| Superficie | Pregunta que responde | Ejemplo válido | Ejemplo inválido |
|---|---|---|---|
| OPIN | «¿Qué busco ahora?» | «Busco conversar con alguien de Santiago esta semana.» | «Busco activo ahora.» (solicitud explícita; además sin contexto) |
| Esencias | «¿Qué estoy viviendo / pensando / sintiendo?» | «Quiero hablar sobre cómo vivo mi sexualidad después de salir del closet.» | «Busco sexo.» (pertenece a otra superficie; no es una Esencia) |

La frontera no se decide por una palabra aislada. «Sexo», «activo», «pasivo», «ahora» pueden aparecer en una Esencia legítima sobre experiencia. Lo que se modera es la **intención de solicitud**, no el vocabulario.

### 4.3 Modelo de contenido

| Elemento | Regla |
|---|---|
| Autor | Cuenta V2 real; sin anonimato ni invitado. |
| Tipo | `esencia` (vivencia/pensamiento) o `tema` (pregunta abierta para conversar). Propuesta actual, no contrato. |
| Texto | 3–500 caracteres (propuesta; el composer actual no impone máximo). |
| Media | Fuera de P0. |
| Enlaces/contacto | Prohibidos. |
| Caducidad | **Decisión abierta.** V1 usaba 7 días para «Estuve aquí»; V2 no tiene expiración. No se hereda la caducidad de V1 sin decisión. |
| Ranking | Ver §4.5. |
| Reacciones | Like y respuesta; repost/share propuesto. Sin monetización interna. |

### 4.4 Moderación por intención y contexto

Proceso:

1. **Clasificación contextual** del texto completo, no de palabras sueltas.
2. **Señales**: solicitud de contacto, urgencia sexual, precio, edad, ubicación explícita, enlaces, teléfono, imágenes.
3. **Resultado**:
   - `allow` — Esencia legítima.
   - `redirect` — La intención pertenece a OPIN: se rechaza en Esencias y se ofrece el composer de OPIN si está disponible. Si OPIN no está abierto, se rechaza con explicación y sin callejón sin salida.
   - `review` — Caso dudoso; decide moderación.
   - `block` — Contenido ilegal, menores, amenaza, doxxing.
4. **Apelación** con revisión humana y registro.
5. **Falsos positivos**: la palabra «sexo» no bloquea por sí sola. La decisión se explica al usuario sin revelar reglas que permitan evadir la moderación.

Guía de ejemplos para moderación (no es una lista de palabras prohibidas):

| Texto | Resultado | Motivo |
|---|---|---|
| «Quiero hablar sobre cómo vivo mi sexualidad.» | `allow` | Vivencia, no solicitud. |
| «Hoy me sentí invisible en una fiesta y necesito contarlo.» | `allow` | Emoción. |
| «Busco activo ahora, zona centro.» | `redirect` / `block` en Esencias | Solicitud explícita; corresponde a OPIN, no a Esencias. |
| «Busco sexo esta noche.» | `redirect` / `block` en Esencias | Solicitud; no es vivencia. |
| «¿Cómo hablan de sexualidad con sus familias?» | `allow` | Pregunta/tema. |
| «Tengo 16 y busco…» | `block` + escalamiento | Menor; política de edad. |

### 4.5 Ranking

Orden propuesto, en capas:

1. **Seguidos/favoritos** — señales explícitas del usuario.
2. **Recientes** — cronológico como base y fallback.
3. **Descubrimiento** — contenido de personas fuera de la red directa, con diversidad y sin repetir autores.
4. **Afinidad** — solo a partir de intereses declarados y follows, **nunca** infiriendo orientación sexual ni datos sensibles.

Reglas:

- Sin monetización dentro del feed.
- Sin boosts pagados ni ranking por engagement oculto.
- La afinidad debe ser explicable («porque sigues este tema») y apagable.
- No se usa la orientación sexual inferida para ordenar, recomendar ni anunciar.
- Patrocinios futuros: solo bloques separados, identificados y no invasivos; fuera del feed orgánico. Fuera de alcance hoy.
- Mercado Pago: fuera de alcance de este gate y de Esencias.

### 4.6 Estados de producto

| Estado | Comportamiento |
|---|---|
| Feed vacío | Explica qué es una Esencia y ofrece escribir la primera. |
| Composer | Tipo, texto, contador, reglas visibles, sin media. |
| Publicado | Aparece en feed y detalle; autor puede eliminar. |
| Rechazado por moderación | Explica el motivo y la vía de apelación; si corresponde, redirige a OPIN. |
| En revisión | No se muestra públicamente; el autor ve «En revisión». |
| Oculto por moderación | No se muestra; el autor recibe aviso. |
| Error de carga | Estado honesto con reintento; sin contenido inventado. |

### 4.7 Contrato backend requerido (diseño, no implementación)

Las 12 operaciones de `src/proposals/essences.ts` son una propuesta de presentación. Para backend se necesita un contrato `essence.*` con:

- `essence.list` (modos: following, recent, discovery, affinity; cursor).
- `essence.get`.
- `essence.create` (tipo, texto, validación).
- `essence.reply`.
- `essence.setLike`.
- `essence.repost` / `essence.removeRepost`.
- `essence.save` / `essence.unsave`.
- `essence.report`.
- `essence.remove` (propia) y `essence.moderate` (staff).
- `essence.subscribe` / realtime si se certifica.
- Reglas: `essenceBody`, tipos permitidos, categorías de reporte, límites de tasa.
- Notificaciones: `essence_reply`, `essence_like`, `essence_repost` ya están nombradas en el contrato de modelos, pero no certificadas.

### 4.8 Decisiones de Esencias: aprobadas

| ID | Decisión aprobada | Efecto |
|---|---|---|
| `D-ES-01` | **B:** dos tipos, **Esencia** y **Tema**, sin categorías. | Contrato con enum de dos valores; sin taxonomía. |
| `D-ES-02` | **B:** longitud 3–500 caracteres. | Reglas, composer y validación de servidor. |
| `D-ES-03` | **C:** Tema permanente; Esencia 30 días visible y luego solo autora/autor; borrado por el autor en cualquier momento. | Caducidad diferenciada por tipo; sin borrado automático. |
| `D-ES-04` | **B:** save en P0; repost diferido. | Sin operación ni notificación de repost. |
| `D-ES-05` | **B para P0:** afinidad solo con señales explícitas y explicables, diversidad y opt-out; sin ML ni inferencias sensibles. | Ranking transparente; arquitectura preparada para futuro, no implementada. |
| `D-ES-06` | **B:** moderación contextual por intención, revisión humana, apelación y redirect a OPIN cuando corresponda. | Resultados `allow`, `redirect`, `review`, `block`. |

Cerradas por el owner el 2026-10-29; ver `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1.md`.

---

## 5. Objetivo D — Registro maestro de superficies ocultas

El inventario completo, con estado, evidencia, dependencia y siguiente acción, está en:

`V2_HIDDEN_SURFACES_MASTER_REGISTRY_R1.md`

Resumen por estado (17 superficies):

| Estado | N.º | Superficies |
|---|---:|---|
| `OCULTO` | 2 | OPIN, Esencias |
| `BLOQUEADO` | 8 | Foto blur/reveal, Soporte, Cookies/preferencias, Admin/Staff, Reacciones, Cuenta eliminada, Edad/intereses, Legal/ajustes |
| `READY_FOR_REVIEW` | 1 | Presencia / Disponibles ahora |
| `OWNER_DECISION` | 1 | Relaciones |
| `NO_VUELVE` | 1 | `/sistema` (y el panel admin V1 dentro de Admin/Staff) |
| `DESPUÉS` | 4 | Novedades, PWA/install, Sesiones, Comentarios recibidos |

**No se elimina ninguna superficie.** El registro es de reconciliación, no de borrado.

---

## 6. Evidencia encontrada sobre auditorías OPIN anteriores (Entregable 4)

### 6.1 Auditorías y documentos primarios

| Documento | Qué establece | Fecha / estado |
|---|---|---|
| `_auditoria_opin_firebase_supabase/AUDITORIA_OPIN.md` | Corpus 262 posts + 455 comentarios = 717 docs; lectura pública `allow read: if true`; inventario de campos; hallazgos de privacidad; `likedBy` con 77 refs / 40 UIDs; 3 comentarios con teléfonos; comentarios en colección raíz; no se necesita Blaze. | 2026-10-08; dump congelado. |
| `_auditoria_opin_firebase_supabase/VERIFICACIONES_1_7.md` | Políticas desplegadas usan `intention`, `is_active`, `is_stable`; el SQL del repo está obsoleto (`status`, `deleted_at`, `content`); columnas reales de `opin_posts` y `opin_comments`; `profiles.age` no existe y rompe el feed; bloqueantes B1–B4; 18 huérfanos; trigger `protect_opin_server_metrics` zerando contadores. | 2026-10-08. |
| `_auditoria_opin_firebase_supabase/dump_opin_posts.json` | 262 posts; 213 autores; 251 «Anónimo»; 8 sembrados; 0 media; 25 teléfonos; ventana 2026-01-13 → 2026-10-08. | Dump congelado. |
| `_auditoria_opin_firebase_supabase/dump_opin_comments.json` | 455 comentarios; 167 autores; 371 DiceBear, 55 Cloudinary, 25 SVG, 4 vacíos; 18 huérfanos; 3 teléfonos. **Contiene los 3 teléfonos: no subir a Git ni compartir.** | Dump congelado. |
| `_auditoria_opin_firebase_supabase/ch01_dryrun/live_opin_posts.json` | 264 posts; ventana hasta 2026-10-16; deriva respecto del congelado. | Snapshot en vivo posterior. |
| `_auditoria_opin_firebase_supabase/ch01_dryrun/live_opin_comments.json` | 462 comentarios; ventana hasta 2026-10-10; deriva respecto del congelado. | Snapshot en vivo posterior. |
| `REDISENO_OPIN_NAVBAR.md` | Rediseño del navbar de OPIN V1; 4 vistas + 11 categorías; límite 500; sin ventana de 60 días; archivos y diffs. | 2026-10-08. |

### 6.2 Decisiones y auditorías de migración

| Documento | Qué establece |
|---|---|
| `CHACTIVO_V1_TO_V2_CRITICAL_OWNER_DECISIONS_R1.md` | UIDs de Firebase públicos en el corpus (307 autores; 40 en `likedBy`); `auth_identity_links` con UUID aleatorio, nunca derivado del UID; merge prohibido por defecto; `D-MIG-04 / O6` sobre caducidad de OPIN abierta. |
| `CHACTIVO_V1_TO_V2_MIGRATION_MATRIX_R1.md` | Matriz de migración V1→V2; rutas y estados de OPIN. |
| `CHACTIVO_V1_TO_V2_RISK_MAP_R1.md` | Riesgos de migración, incluidos identidad y contenido histórico. |
| `CHACTIVO_CH01_FIREBASE_LEGACY_ISOLATION_AUDIT.md` | Aislamiento de Firebase legacy; lectura y límites operativos. |
| `CHACTIVO_V1_BACKEND_ARCHAEOLOGY_AND_PORTABILITY_AUDIT_R1.md` | Firebase como backend por defecto en V1; portabilidad de capacidades. |

### 6.3 Auditorías de producto y pérdida de funcionalidad

| Documento | Qué establece sobre OPIN/Esencias |
|---|---|
| `CHACTIVO_V1_FORGOTTEN_FEATURES_AUDIT_R1.md` | F-07 Esencias V1 era un mensaje de presencia «Estuve aquí» de 7 días, `DEAD_CODE`, sin ruta; V2 lo reemplazó por un feed de texto sin caducidad. F-01 foro anónimo existe, completo por dentro y desconectado por fuera. |
| `CHACTIVO_V1_FORGOTTEN_FEATURES_AUDIT_INDEX_R1.md` | Índice de las 26 fichas; referencia cruzada de OPIN y Esencias. |
| `CHACTIVO_V1_FORGOTTEN_UX_FEATURES_AUDIT_R1.md` | Funciones de UX perdidas; Esencias y OPIN en la lista. |
| `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1.md` | OPIN `HIDDEN + UNLINKED + BACKEND_GATED`; Esencias `HIDDEN + UNLINKED` con cero contrato; Presencia `BACKEND_GATED`; C17–C24; `RECOVERABLE_FROM_GIT = 0`. |
| `V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1.md` | F18 cookies, F19 PWA, F20 admin, F21 `/sistema`, F22 «Relaciones» reemplazada por «Reacciones», F27 soporte, F28 Esencias. |

### 6.4 Contrato, UI y aceptación V2

| Documento | Qué establece |
|---|---|
| `v2-integration/approved/src/contracts/models.ts` | `PhotoPresentation` solo `none | blurred`; `AuthorVM` con `attribution`, `authorProfileId`, tres capacidades; `OpinPostVM.isHistorical`, `displayState`, `canComment`; `OpinCommentVM.isHistorical`; `CountSummary.historicalCount`. |
| `v2-integration/approved/src/contracts/runtime.ts` | Valida `historical_snapshot` con `authorProfileId=null` y tres capacidades `false`; **hueco**: histórico con `profileId` no nulo pasa la validación. `isPhotoPresentation` no admite representación legacy. |
| `v2-integration/approved/src/contracts/ports.ts` | 15 operaciones `opin.*`; `realtime.opin` se declara aparte en `capabilities.json`. Sin moderación, supervisor, admin, sesiones, borrado de cuenta, intereses ni `essence.*`. |
| `v2-integration/approved/src/contracts/capabilities.json` | `opin.*` = `AVAILABLE_AFTER_BOUNDED_FIX false`; `opin.reply` y `opin.historical` = `NOT_IMPLEMENTED_YET`; `presence.*` y `photo.*` = `NOT_IMPLEMENTED_YET`; `adminPrototype` = `NOT_NEEDED_V2`. |
| `v2-integration/approved/src/v2/availability.ts` | `requiredCapabilities('opin.list', {mode:'historical'}) => ['opin.historical']`; evaluación fail-closed. |
| `v2-integration/approved/src/components/v2/views.tsx:47-58` | `historical = attribution === 'historical_snapshot'`; nombre sin enlace si histórico; badge «Publicación histórica». |
| `v2-integration/approved/src/components/v2/OpinActions.tsx` | Acciones completas: like, reacción, favorito, update, remove, setState, shareIntent, reply, removeComment, report; todas con `useCapability` + flag de entidad. |
| `v2-integration/approved/src/routes/_app/opin/*` | Tres rutas `HiddenSurface`: «OPIN todavía no está abierto.» Sin formulario. |
| `v2-integration/approved/src/routes/_app/esencias/*` | Dos rutas `HiddenSurface`: «Esencias todavía no está abierta.» |
| `v2-integration/approved/src/proposals/essences.ts` | 12 operaciones propuestas; tipos `EssenceType = 'essence' | 'topic'`; adaptador de producción siempre `BACKEND_NOT_READY`; comentario explícito: no es contrato aprobado. |
| `v2-integration/approved/src/components/v2/Essences.tsx` | Composer, tarjeta, reply, like, repost, save, share, report, remove; sin consumidor en rutas (oculto). |
| `v2-integration/approved/src/qa/fixtures.ts:75-76` y `src/review/fixtures.ts:71-72` | Histórico con `discussionState='closed'` y `canComment=false`: **contradice la regla 8 del owner**. |
| `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1.md` | 8 rutas ocultas con paneles honestos y salidas; `/ahora` sin OPIN/Esencias; perfil con tabs deshabilitados; una corrección en `PreservedPage.tsx` para `/opin` de `/global`. |
| `V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_R1.md` | 14 bloqueantes; OPIN `HIDDEN_UNTIL_READY`; Esencias cero `essence.*`; F-11 anuncia superficies ocultas; F-21 affordances deshabilitadas. |
| `V2_PUBLIC_LAUNCH_P0_COPY_PACK_R1.md` | `CP-HID-01` con el copy canónico de OPIN; `CP-LAND-02` sin OPIN ni «intereses afines»; regla: si OPIN se certifica antes del switch, se reincorpora con su propio texto; si no, no se menciona. |
| `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md` | 36 filas, 28 pendientes; bloqueantes de OPIN y superficies. |
| `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1.md` | Legales vacíos; dos normas en conflicto; aceptación solo edad+política; `LX-02` prohíbe describir OPIN mientras esté oculto. |
| `V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1.md` | 10 decisiones; 8 antes de redactar; 2 antes del switch. |
| `V2_P0_EXISTING_QA_FUNCTIONAL_CERTIFICATION_R1.md` | 148/149 PASS; `PRESENCE_QA_CERTIFIED=YES` (17/17); `FULL_PHOTO_BLUR_REVEAL_PASS=NO`; `PHOTO_BLUR_REVEAL_READY_FOR_FRONTEND_CERTIFICATION=NO`; `C06_BLOCKED_MISSING_PRODUCER`. |
| `V2_ADMIN_PANEL_V1_TO_V2_CAPABILITY_AUDIT_R1.md` / `V2_ADMIN_PANEL_P0_POLICY_CLOSURE_R1.md` | Panel V1 no portable; `staff_memberships` es la autoridad canónica y no existe; bloquea todo el P0 admin. |

### 6.5 Huecos de evidencia que este gate no cierra

- No se releyó Firebase en vivo en este gate. El conteo más reciente es el snapshot `ch01_dryrun` (264/462), no una lectura de hoy.
- No existe censo de admisibilidad A/B/C/D: cuántos posts caen en cada clase es desconocido.
- No existe manifiesto con hash del corpus congelado.
- No existe mapa de autoría `legacy_author_id`.
- No existe tabla de likes históricos; B4 sigue abierto.
- No existe `staff_memberships`; moderación y Supervisor siguen bloqueados.
- No existe contrato `essence.*`; solo propuesta de presentación.

Estos huecos no impiden el preflight; impiden la importación.

---

## 7. Decisiones del owner: aprobadas

Aprobadas el 2026-10-29. Ninguna queda pendiente. Fuente vigente: `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1.md`.

| ID | Decisión aprobada | Efecto |
|---|---|---|
| `D-OPIN-LEG-01` | **C:** representación legacy por defecto; foto histórica solo con autorización, consentimiento, rehosting y etiqueta. | Sin avatares grises; determinismo por `legacy_author_id`. |
| `D-OPIN-LEG-02` | **C:** excluir los 8 sembrados del archivo público y conservar copia interna auditada. | Archivo solo con contenido auténtico. |
| `D-OPIN-LEG-03` | **A:** comentarios, replies, like, reacciones, favorito y reporte; sin follow; notificaciones solo V2. | Actividad nueva completa sobre histórico. |
| `D-OPIN-LEG-04` | **A+B:** recuperar solo con evidencia; el resto en cuarentena no visible. | Ningún huérfano visible sin relación. |
| `D-OPIN-LEG-05` | **B:** cierre/archivo a los 30 días, renovable; sin borrado. | Vigencia honesta; histórico nunca caduca. |
| `D-OPIN-LEG-PII-01` | **C:** ocultar el teléfono conservando el resto, con revisión manual. | Sin PII visible; original restringido. |
| `D-OPIN-LEG-CUTOFF-01` | **B:** export único en `2026-10-17T00:00:00Z` con manifiesto SHA-256. | Import reproducible; sin dependencia runtime de Firebase. |
| `D-ES-01` | **B:** Esencia y Tema, sin categorías. | Enum de dos tipos. |
| `D-ES-02` | **B:** 3–500 caracteres. | Validación y contador. |
| `D-ES-03` | **C:** Tema permanente; Esencia 30 días visible y luego solo autor. | Caducidad por tipo; sin borrado automático. |
| `D-ES-04` | **B:** save en P0; repost después. | Sin repost en P0. |
| `D-ES-05` | **B para P0:** afinidad explícita, explicable, diversidad y opt-out; sin ML. | Sin inferencias sensibles. |
| `D-ES-06` | **B:** moderación contextual + humana + apelación + redirect. | `allow`, `redirect`, `review`, `block`. |

---

## 8. Lo que este documento no hace

- No implementa nada.
- No crea tablas, funciones, políticas ni migraciones.
- No escribe en Supabase ni en Firebase.
- No activa OPIN ni Esencias.
- No modifica `v2-integration/approved`.
- No certifica ninguna capacidad.
- No declara que el contenido histórico sea admisible: solo define cómo decidirlo.

**Fin del documento.**
