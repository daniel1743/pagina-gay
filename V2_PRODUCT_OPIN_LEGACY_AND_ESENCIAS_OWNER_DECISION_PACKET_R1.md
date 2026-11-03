# V2 — Paquete de decisiones del owner: OPIN histórico y Esencias

**Gate:** `V2_PRODUCT_OPIN_LEGACY_AND_ESENCIAS_OWNER_DECISION_PACKET_R1`
**Rol:** Agente 3 Naranja — Producto / UX / Copy / Decision Support
**Fecha:** 2026-10-29
**Base aceptada:** `V2_PRODUCT_OPIN_LEGACY_ESENCIAS_AND_HIDDEN_SURFACES_SPEC_R1`, `V2_OPIN_LEGACY_AUTHOR_PRESENTATION_SPEC_R1`, `V2_HIDDEN_SURFACES_MASTER_REGISTRY_R1`.
**Modo:** solo lectura. Sin SQL, sin backend mutation, sin Production, sin Firebase mutation, sin deploy, sin activar OPIN ni Esencias.

**Estado:** revisado y aprobado por el owner el 2026-10-29. Todas las recomendaciones quedaron `OWNER_APPROVED`. Este documento se conserva como registro histórico del proceso; la fuente vigente es `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1.md`.

---

## 1. Cómo leer este paquete

Cada decisión tiene:

- **Situación real medida** — solo datos ya aceptados; no se reauditó.
- **Opciones A/B/C** — con ventaja (`+`) y riesgo (`−`) dentro de la misma celda.
- **Recomendación del agente** — una sola, con motivo.
- **Impacto frontend / backend** — qué cambia en cada capa.
- **¿Bloquea lanzamiento?** — se distingue entre bloquear la superficie y bloquear el switch público.
- **Decisión exacta** — la pregunta que el owner debe responder.

Ninguna opción reproduce teléfonos, UIDs ni datos personales.

---

## 2. Orden de cierre recomendado

1. **Corte del corpus** (`D-OPIN-LEG-CUTOFF-01`) y **PII** (`D-OPIN-LEG-PII-01`): sin ellos no hay censo ni importación segura.
2. **Fotos** (`D-OPIN-LEG-01`) y **sembrados** (`D-OPIN-LEG-02`): definen qué entra y cómo se ve.
3. **Huérfanos** (`D-OPIN-LEG-04`): completa el censo.
4. **Actividad nueva** (`D-OPIN-LEG-03`) y **caducidad** (`D-OPIN-LEG-05`): definen el comportamiento de la superficie.
5. **Esencias** en orden `D-ES-01 → D-ES-02 → D-ES-03 → D-ES-04 → D-ES-05 → D-ES-06`: el tipo condiciona longitud, caducidad y ranking.

---

# A. OPIN histórico

## D-OPIN-LEG-01 — Fotos y avatares históricos

**Situación medida:** 259 de 262 posts no tienen avatar; 3 usan SVG embebido. En comentarios: 371 avatares DiceBear, 55 fotos Cloudinary, 25 SVG y 4 vacíos. Los posts no tienen media (`imageUrl` vacío en los 10 documentos que declaran el campo). Regla ya fijada: **cero avatares grises en V2**.

| Campo | Contenido |
|---|---|
| **Opción A** | Representación legacy estilizada para todos; no se reutiliza ninguna foto. `+` Privacidad y consistencia totales; cero dependencia externa; cumple reglas 2, 4, 5 y 6. `−` No usa la regla 3 aunque exista una foto válida; se pierde reconocibilidad en 55 comentarios. |
| **Opción B** | Reutilizar todas las fotos Cloudinary válidas y usar representación legacy para el resto. `+` Reconoce a quien tenía foto; menos trabajo de ilustración. `−` 55 fotos de personas reales sin consentimiento verificado para V2; hotlinks externos; puede parecer cuenta activa; no resuelve los 371 DiceBear. |
| **Opción C** | Representación legacy por defecto para todos; excepción solo con autorización documentada del owner y base de privacidad, rehosting y etiqueta de archivo. Variante persistida por `legacy_author_id`. `+` Respeta reglas 2–6; permite la excepción de la regla 3 sin convertirla en norma; determinismo y privacidad. `−` Carga operativa de autorizar caso por caso; look heterogéneo si hay excepciones. |
| **Recomendación** | **C.** Es la única que cumple las seis reglas a la vez: por defecto no finge fotos, y si el owner quiere conservar una foto válida, lo hace con consentimiento, sin hotlink y con etiqueta. |
| **Impacto frontend** | Nuevo `PhotoPresentation.kind = 'legacy_archive'` con `variant` y `variantSet`; estado excepcional `archival_photo` con badge «Foto de la versión anterior»; sin perfil, follow ni chat; alt «Representación de archivo» o «Foto de la versión anterior», nunca «Foto de perfil». |
| **Impacto backend** | Persistir `legacy_avatar_variant` y `variant_set`; guardar `photo_source` (`legacy_illustration` / `authorized_archival_photo`); registro de autorización; rehosting si hay foto; nunca exponer UID ni hotlink. |
| **¿Bloquea lanzamiento?** | **Sí para activar OPIN histórico.** No bloquea el switch público mientras OPIN siga oculto. |
| **Decisión exacta** | ¿Apruebas **C** (representación legacy por defecto, excepción solo autorizada) o eliges A o B? Si eliges C: ¿quién autoriza las excepciones y qué evidencia de consentimiento se exige? |

---

## D-OPIN-LEG-02 — 8 posts sembrados

**Situación medida:** 8 posts tienen `isSeeded = true` (el campo aparece en 11 documentos; 3 son `false`). No son contenido auténtico de usuario. El corpus total es patrimonio del producto; excluirlos del archivo público no implica borrar el corpus.

| Campo | Contenido |
|---|---|
| **Opción A** | Importar y marcar como «Contenido de ejemplo de la versión anterior». `+` Conserva todo; transparencia. `−` Mezcla contenido no auténtico con patrimonio real; el usuario puede leerlo como testimonio; complica la moderación y las métricas. |
| **Opción B** | Importar sin marcar. `+` Cero trabajo de etiquetado. `−` Engaña al usuario; viola la definición de «contenido auténtico»; inaceptable para el archivo. |
| **Opción C** | Excluir del archivo público; conservar una copia interna no visible con motivo `seeded` para auditoría. `+` El archivo queda limpio y honesto; no se destruye nada; el censo puede explicar la exclusión. `−` Ocho posts no se ven; si el owner los quería como ejemplo, hay que crear contenido nuevo. |
| **Recomendación** | **C.** «Histórico» significa auténtico. Un post sembrado no cumple esa condición y no debe ocupar el mismo espacio que el contenido real. |
| **Impacto frontend** | No aparecen tarjetas, no suman al feed ni a contadores. Si el owner eligiera A, badge visible «Contenido de ejemplo» y filtro excluyente. |
| **Impacto backend** | Filtro de importación por `isSeeded`; tabla/ledger de exclusiones con motivo; copia interna sin exposición pública. |
| **¿Bloquea lanzamiento?** | **Sí para activar OPIN histórico.** No bloquea el switch si OPIN sigue oculto. |
| **Decisión exacta** | ¿Apruebas **C** (excluir del archivo público y conservar copia interna) o prefieres A o B? |

---

## D-OPIN-LEG-03 — Actividad nueva sobre contenido histórico

**Situación medida:** el contrato ya tiene `canComment`, `canReact`, `canLike`, `canFavorite`, `opin.addComment`, `opin.reply`, `opin.setLike`, `opin.setReaction`, `opin.setFavorite`, `safety.report` y notificaciones `opin_comment` / `opin_reply` / `opin_reaction`. Los fixtures actuales ponen `discussionState='closed'` y `canComment=false` en histórico, lo que **contradice la regla 8 del owner** y debe corregirse. La actividad nueva debe vivir en Supabase y pertenecer a usuarios V2 reales.

| Campo | Contenido |
|---|---|
| **Opción A** | Actividad completa: comentarios, replies, like, reacciones, favorito/guardado y reporte. Sin follow al autor histórico (no existe perfil). Notificaciones solo entre usuarios V2. `+` Cumple la regla 8; el archivo se siente vivo sin fingir cuentas; permite conversación real. `−` Requiere moderación activa y reglas de notificación claras; más superficie de abuso. |
| **Opción B** | Solo reacciones, like y reporte; sin comentarios nuevos. `+` Menor riesgo de abuso y moderación. `−` Incumple la regla 8 en su parte de comentarios; el archivo queda medio muerto. |
| **Opción C** | Solo lectura: nada nuevo. `+` Máxima seguridad. `−` Incumple la regla 8; contradice el producto aceptado. |
| **Recomendación** | **A**, con matriz explícita y sin notificaciones al autor histórico. |
| **Matriz exacta recomendada** | **Comentarios:** sí, de usuarios V2. **Replies:** sí; responder a un comentario histórico se permite, pero no notifica al histórico; responder a un comentario nuevo notifica al autor V2. **Like:** sí. **Reacciones:** sí, según reglas. **Reporte:** sí, sobre post o comentario. **Favorito/guardado:** sí, a nivel de post; no equivale a follow. **Follow:** no; no hay perfil de autor histórico. **Notificaciones:** solo a usuarios V2; nunca a autores históricos; una acción = una notificación. |
| **Impacto frontend** | Composer habilitado en posts históricos admisibles; contadores separados `currentCount` / `historicalCount`; etiquetas «Comentarios de la versión anterior» y «Comentarios nuevos»; sin CTA de perfil ni follow. |
| **Impacto backend** | Referencia opaca al post histórico; escrituras solo en Supabase; sin mutación de Firebase; reglas de notificación que excluyan autores históricos; moderación con cierre/ocultamiento sin borrar el archivo. |
| **¿Bloquea lanzamiento?** | **Sí para activar OPIN histórico.** No bloquea el switch si OPIN sigue oculto. |
| **Decisión exacta** | ¿Apruebas la matriz **A** completa (comentarios, replies, like, reacciones, favorito y reporte; sin follow; notificaciones solo V2) o limitas alguna acción? |

---

## D-OPIN-LEG-04 — 18 comentarios huérfanos

**Situación medida:** 18 comentarios referencian un `postId` que no existe en el corpus de 262/264 posts. 142 posts sí tienen comentarios. No se puede mostrar un comentario colgando de una publicación inexistente sin inventar una relación.

| Campo | Contenido |
|---|---|
| **Opción A** | Recuperar la relación solo cuando sea demostrable (el post existe en otro snapshot/colección, coincide autor y ventana temporal, o hay referencia explícita) y adjuntarlo. `+` Conserva contenido auténtico con su contexto real. `−` Requiere evidencia caso por caso; riesgo de atribución errónea. |
| **Opción B** | Importar como huérfano no visible, en cuarentena, con el `postId` original y el motivo. `+` No se destruye nada; el censo queda completo; auditable. `−` No se muestra al usuario; requiere almacenamiento y explicación interna. |
| **Opción C** | Excluir por completo. `+` Simple. `−` Pierde 18 comentarios que podrían ser auténticos; no hay forma de revisarlos después. |
| **Recomendación** | **A+B híbrido:** recuperar y adjuntar solo los que tengan relación demostrable; el resto, cuarentena no visible. Nunca mostrar un huérfano suelto ni borrarlo en silencio. |
| **Impacto frontend** | Ninguno para los no recuperados: no se muestran, no suman contadores, no generan enlaces. Los recuperados se ven bajo su post con la marca de archivo normal. |
| **Impacto backend** | Tabla/ledger de cuarentena con `legacy_comment_ref`, `post_ref`, motivo y evidencia; criterio de recuperación documentado; reporte de cuántos se recuperaron y cuántos quedaron en cuarentena. |
| **¿Bloquea lanzamiento?** | **No** bloquea el switch. Sí debe cerrarse antes de certificar el censo del archivo. |
| **Decisión exacta** | ¿Apruebas el híbrido **A+B** (recuperar solo con evidencia; el resto en cuarentena no visible) o prefieres B puro o C? |

---

## D-OPIN-LEG-05 — Caducidad / permanencia de OPIN nuevo

**Situación medida:** V1 tenía intención activa y caducidad; V2 no tiene decisión (`D-MIG-04 / O6`). El OPIN histórico **no caduca**: es patrimonio y queda fuera de esta decisión. Esta decisión aplica solo a OPIN nuevo.

| Campo | Contenido |
|---|---|
| **Opción A** | Permanente: el post queda activo hasta que el autor lo cierre o lo elimine. `+` Simple; sin jobs; sin sorpresas. `−` «Busco ahora» de hace meses sigue pareciendo vigente; más riesgo de contacto fuera de contexto y de contenido obsoleto. |
| **Opción B** | Archivar/cerrar por antigüedad: tras una ventana (propuesta: 30 días, configurable en reglas), el post pasa a `closed`/archivado, sigue visible como histórico reciente y el autor puede renovarlo. `+` Coherente con «ahora»; reduce vigencia engañosa; conserva el contenido; renovable. `−` Requiere job, estados y copy; el autor puede percibir que «desaparece». |
| **Opción C** | Borrar por antigüedad tras la ventana. `+` Reduce datos. `−` Destruye contenido del usuario; complica legales y soporte; no recomendado. |
| **Recomendación** | **B**, con ventana inicial de 30 días y renovación por el autor. No se elimina nada; solo se cierra la vigencia. |
| **Impacto frontend** | Estado «Cerrado» o «Archivado», fecha de cierre, botón «Renovar» para el autor, filtros que separan vigente de cerrado; copy que no prometa eternidad. |
| **Impacto backend** | `expires_at`/`closed_at` o job programado; regla `opinTtlDays` en `app.getRules`; transición idempotente; sin borrado automático. |
| **¿Bloquea lanzamiento?** | **Sí para activar OPIN live.** No bloquea el switch si OPIN sigue oculto. |
| **Decisión exacta** | ¿Apruebas **B** (cierre/archivado tras 30 días, renovable) o eliges A o C? Si eliges B, ¿la ventana es 30 días u otra? |

---

# B. Privacidad del corpus histórico

## D-OPIN-LEG-PII-01 — Contacto telefónico en contenido histórico

**Situación medida:** 25 posts y 3 comentarios contienen patrones compatibles con teléfono. Los autores legacy ya no pueden editar esos textos. No se reproduce ningún número en este informe. Los datos están en los dumps; el dump de comentarios ya estaba marcado como sensible y no debe subirse a Git ni compartirse.

| Campo | Contenido |
|---|---|
| **Opción A** | Mostrar el texto literal. `+` Cero trabajo. `−` Expone datos personales de terceros y de los propios autores; riesgo de acoso, contacto no consentido y reclamo legal. No recomendada. |
| **Opción B** | Redacción parcial (por ejemplo, ocultar solo algunos dígitos). `+` Conserva algo del formato. `−` Un teléfono parcialmente visible sigue siendo identificable o reconstruible; falsa sensación de seguridad. |
| **Opción C** | Ocultar el teléfono conservando el resto del texto, con marcador visible, y revisión manual de los casos ambiguos (C+D). `+` Protege PII; conserva el contenido y el contexto; auditable; el usuario entiende que se retiró un dato. `−` Requiere detección y revisión; puede haber falsos positivos. |
| **Recomendación** | **C**, con revisión manual de los casos dudosos. El original se conserva solo en el archivo seguro, fuera de la UI y fuera de logs. Nunca se muestra el número ni se ofrece un tooltip para revelarlo. |
| **Impacto frontend** | Marcador «[contacto removido]» o equivalente; sin hover, sin copiar, sin enlace; el resto del texto se mantiene; el copy no promete que el original esté disponible. |
| **Impacto backend** | Redacción en la importación, no en el render; registro de qué se redactó y por qué; original en almacenamiento restringido; prohibición de PII en logs, analytics y payloads; revisión manual documentada. |
| **¿Bloquea lanzamiento?** | **Sí para activar OPIN histórico.** No bloquea el switch si OPIN sigue oculto. |
| **Decisión exacta** | ¿Apruebas **C** (ocultar el teléfono conservando el resto + revisión manual) o eliges A o B? Si eliges C, ¿el marcador debe decir «contacto removido» u otro texto? |

---

# C. Corte del corpus

## D-OPIN-LEG-CUTOFF-01 — Método de corte definitivo antes del import

**Situación medida:** dump congelado = 262 posts / 455 comentarios. Snapshot en vivo = 264 posts / 462 comentarios. Los posts vivos llegan hasta `2026-10-16T12:10:45.684Z`; los comentarios, hasta `2026-10-10T23:58:19.708Z`. Hay deriva: si se importa «lo que haya» el resultado no es reproducible.

| Campo | Contenido |
|---|---|
| **Opción A** | Usar el dump congelado del 2026-10-08 (262/455). `+` Ya existe; no requiere nueva lectura; es el corpus auditado. `−` Pierde 2 posts y 7 comentarios posteriores; el corte no cubre lo más reciente; puede quedar obsoleto si se usa como «todo el archivo». |
| **Opción B** | Declarar un instante de corte UTC posterior al último documento observado (recomendado: `2026-10-17T00:00:00Z`), hacer **una** exportación de solo lectura, y producir un manifiesto con: timestamp, conteos de posts/comentarios, IDs, hash por documento y SHA-256 del manifiesto. Importar solo desde ese manifiesto; Firebase deja de ser dependencia permanente. `+` Reproducible, verificable, completo hasta el corte, sin dependencia runtime. `−` Requiere una lectura más y disciplina de manifiesto. |
| **Opción C** | Sincronización viva continua contra Firebase. `+` Siempre «al día». `−` Dependencia permanente; imposible certificar un corpus estable; riesgo de mutación y de exponer PII en cada lectura; no recomendada. |
| **Recomendación** | **B.** Un solo corte, un solo manifiesto, un solo import. Después del manifiesto, Firebase queda como fuente histórica de solo lectura y no como dependencia de V2. |
| **Impacto frontend** | Los conteos y etiquetas se fijan al manifiesto; no se muestra «en vivo» ni «actualizado ahora»; el archivo no cambia entre builds. |
| **Impacto backend** | Script de exportación de solo lectura; manifiesto con conteos, IDs y SHA-256; verificación de hash antes de importar; ledger de documentos incluidos/excluidos; retiro de credenciales de runtime tras el import. |
| **¿Bloquea lanzamiento?** | **Sí para activar OPIN histórico.** No bloquea el switch si OPIN sigue oculto. |
| **Decisión exacta** | ¿Apruebas **B** con corte en `2026-10-17T00:00:00Z` (o el instante UTC que fijes) y manifiesto SHA-256? ¿O prefieres A o C? |

---

# D. Esencias

**Regla ya aprobada:** Esencias = pensamientos, emociones, vivencias, intereses y lo que una persona está viviendo. **No** es una superficie de búsqueda sexual explícita.

## D-ES-01 — Tipos y categorías

**Situación medida:** `src/proposals/essences.ts` propone `EssenceType = 'essence' | 'topic'`. No hay contrato backend ni categorías aprobadas. La UI propuesta muestra «Esencia» y «Tema Esencia».

| Campo | Contenido |
|---|---|
| **Opción A** | Un solo tipo, sin categorías. `+` Máxima simplicidad; menos fricción y menos moderación taxonómica. `−` No distingue una vivencia de una pregunta abierta; el feed y el ranking pierden una señal útil. |
| **Opción B** | Dos tipos: **Esencia** (vivencia/pensamiento) y **Tema** (pregunta abierta para conversar), sin categorías. `+` Distingue intención sin encasillar; ayuda a moderar y ordenar; sigue siendo simple. `−` Obliga a elegir tipo al publicar; puede haber casos frontera. |
| **Opción C** | Dos tipos + categorías/etiquetas (relaciones, salud, cultura, etc.). `+` Descubrimiento más rico. `−` Taxonomía que envejece; riesgo de estereotipar; más moderación y más decisiones de producto. |
| **Recomendación** | **B.** Dos tipos, cero categorías en P0. La diferencia esencial/tema es suficiente para el producto y evita una taxonomía que habría que mantener. |
| **Impacto frontend** | Selector de tipo en el composer; chip de tipo en la tarjeta; filtro por tipo; copy que explica la diferencia con un ejemplo. |
| **Impacto backend** | Enum `essence_type`; validación; índice de feed por tipo; sin tabla de categorías en P0. |
| **¿Bloquea lanzamiento?** | **Sí para diseñar/activar Esencias.** No bloquea el switch si Esencias sigue oculta. |
| **Decisión exacta** | ¿Apruebas **B** (Esencia + Tema, sin categorías) o eliges A o C? |

---

## D-ES-02 — Longitud mínima y máxima

**Situación medida:** la propuesta usa 3–500 caracteres; el composer actual no impone máximo y no hay reglas certificadas.

| Campo | Contenido |
|---|---|
| **Opción A** | 1–280 caracteres. `+` Muy ágil; móvil primero; menos texto para moderar. `−` Muy corto para una vivencia; favorece frases sueltas y solicitudes encubiertas. |
| **Opción B** | 3–500 caracteres. `+` Coincide con la propuesta aceptada; permite desarrollar una vivencia; límite manejable. `−` 500 puede quedarse corto para temas largos; 3 permite contenido vacío de sentido. |
| **Opción C** | 10–1000 caracteres. `+` Más espacio para contexto, lo que ayuda a moderar por intención. `−` Feed más pesado; más carga de lectura; puede parecer un blog. |
| **Recomendación** | **B**, con mínimo 3 y máximo 500, y contador visible. Si el owner quiere favorecer contexto para moderación, C es defendible; no se recomienda A. |
| **Impacto frontend** | Contador, bloqueo al superar el máximo, mensaje de mínimo; sin media. |
| **Impacto backend** | `essenceBody` en reglas; validación servidor; límite de tasa independiente. |
| **¿Bloquea lanzamiento?** | **Sí para Esencias.** No bloquea el switch si sigue oculta. |
| **Decisión exacta** | ¿Apruebas **B** (3–500) o eliges A (1–280) o C (10–1000)? |

---

## D-ES-03 — Caducidad

**Situación medida:** V1 usaba 7 días para «Estuve aquí»; V2 no tiene caducidad definida; la propuesta no la especifica.

| Campo | Contenido |
|---|---|
| **Opción A** | Permanente para todo. `+` Memoria comunitaria; simple; sin jobs. `−` Contenido emocional antiguo queda expuesto para siempre; más riesgo de contexto fuera de tiempo; el autor puede arrepentirse. |
| **Opción B** | Temporal uniforme: 30 días visibles y luego archivo privado o borrado. `+` Frescura y privacidad; coherente con «lo que está viviendo». `−` Pierde conversaciones valiosas; el usuario puede sentir que su contenido desaparece. |
| **Opción C** | Configurable por tipo: **Tema** permanente; **Esencia** 30 días visible, luego solo autora/autor, con borrado en cualquier momento. `+` Diferencia lo conversacional de lo personal; protege privacidad sin perder temas. `−` Más complejo; requiere dos políticas y copy claro. |
| **Recomendación** | **C**, condicionada a que `D-ES-01` elija dos tipos. Si el owner prefiere una sola política, **B** es la segunda mejor. |
| **Impacto frontend** | Etiqueta de vigencia, fecha de expiración, aviso antes de archivar, control para borrar; el autor ve su archivo privado. |
| **Impacto backend** | TTL por tipo; job idempotente; reglas de acceso al archivo privado; sin borrado automático sin decisión. |
| **¿Bloquea lanzamiento?** | **Sí para Esencias.** No bloquea el switch si sigue oculta. |
| **Decisión exacta** | ¿Apruebas **C** (Tema permanente; Esencia 30 días visible y luego solo autora/autor) o eliges A o B? |

---

## D-ES-04 — Repost y save en P0

**Situación medida:** la propuesta incluye `repostEssence`, `removeRepost`, `saveEssence`, `unsaveEssence` y notificación `essence_repost`. No hay contrato backend.

| Campo | Contenido |
|---|---|
| **Opción A** | Repost y save en P0. `+` Máxima circulación y utilidad. `−` Repost amplifica contenido sin contexto y multiplica moderación; notificaciones y atribución más complejas. |
| **Opción B** | Solo save en P0; repost diferido. `+` Save es privado, bajo riesgo y útil; reduce superficie de abuso; el repost puede diseñarse después con atribución y moderación. `−` Menos viralidad inicial. |
| **Opción C** | Ninguno en P0. `+` Mínima complejidad. `−` Pierde una función básica de utilidad personal; el feed se siente incompleto. |
| **Recomendación** | **B.** Save ahora, repost después. |
| **Impacto frontend** | Botón «Guardar» y lista de guardados; sin botón de repost; sin notificación de repost. |
| **Impacto backend** | Tabla de saves; sin tabla de reposts en P0; notificaciones solo `essence_reply` y `essence_like` si se aprueban. |
| **¿Bloquea lanzamiento?** | **Sí para Esencias.** No bloquea el switch si sigue oculta. |
| **Decisión exacta** | ¿Apruebas **B** (save sí, repost después) o eliges A o C? |

---

## D-ES-05 — Definición de afinidad

**Situación medida:** el ranking propuesto tiene follows/favoritos, recientes, descubrimiento y afinidad. No hay definición de afinidad ni contrato. El riesgo es encerrar al usuario en una burbuja o inferir orientación sexual, que es un dato sensible.

| Campo | Contenido |
|---|---|
| **Opción A** | Sin afinidad: solo follows/favoritos, recientes y descubrimiento. `+` Simple, explicable, sin inferencias sensibles; menos burbuja. `−` Menos personalización; el descubrimiento depende de reglas generales. |
| **Opción B** | Afinidad solo con señales explícitas (follows, temas guardados, intereses declarados), explicable («porque sigues este tema»), con cuota de diversidad y opt-out. Nunca infiere orientación sexual ni usa dwell time. `+` Personalización honesta; control del usuario; reduce burbuja. `−` Requiere servicio de ranking, explicación y auditoría. |
| **Opción C** | Afinidad conductual/ML con señales implícitas. `+` Potencial de relevancia. `−` Caja negra; riesgo de inferir datos sensibles; burbuja; difícil de explicar y de cumplir en privacidad. No recomendada. |
| **Recomendación** | **B**, con límites explícitos: solo señales declaradas, explicación visible, cuota de descubrimiento, opt-out y prohibición de inferir orientación. |
| **Impacto frontend** | «Por qué veo esto», control para apagar afinidad, mezcla con descubrimiento; sin etiquetas sensibles. |
| **Impacto backend** | Servicio de ranking con señales permitidas; exclusión de datos sensibles; cuota de diversidad; logs de explicación; sin modelo opaco en P0. |
| **¿Bloquea lanzamiento?** | **Sí para Esencias.** No bloquea el switch si sigue oculta. |
| **Decisión exacta** | ¿Apruebas **B** (afinidad solo con señales explícitas y control) o eliges A o C? |

---

## D-ES-06 — Moderación: expresión legítima vs solicitud explícita

**Situación medida:** la regla de producto ya está aprobada, pero no hay criterio operativo ni contrato. Una lista de palabras prohibidas fallaría: «sexo», «activo» o «ahora» pueden aparecer en una vivencia legítima.

| Campo | Contenido |
|---|---|
| **Opción A** | Lista de palabras prohibidas. `+` Rápida y barata. `−` Falsos positivos y negativos; castiga la expresión legítima; se evade con sinónimos; no distingue intención. No recomendada. |
| **Opción B** | Clasificación contextual por intención + revisión humana + apelación + redirección a OPIN cuando corresponda. `+` Distingue vivencia de solicitud; escala con revisión; deja rastro; permite explicar al usuario. `−` Requiere cola, moderación y criterios; costo operativo. |
| **Opción C** | Revisión humana de todo. `+` Máxima calidad. `−` No escala; latencia; el feed se vuelve impredecible. |
| **Recomendación** | **B**, con cuatro resultados: `allow` (vivencia legítima), `redirect` (solicitud que pertenece a OPIN), `review` (duda), `block` (ilegal, menores, amenaza, doxxing). Ejemplos: «Quiero hablar sobre cómo vivo mi sexualidad» = allow; «Busco activo ahora» = redirect/reject en Esencias; «Busco sexo» = redirect/reject. |
| **Impacto frontend** | Copy de rechazo que explica y no humilla; oferta de ir a OPIN si está disponible; apelación; estado «En revisión». |
| **Impacto backend** | Clasificador contextual, cola de moderación, registro de decisiones, apelación, reglas por intención y no por palabra aislada; sin bloquear por vocabulario legítimo. |
| **¿Bloquea lanzamiento?** | **Sí para Esencias.** No bloquea el switch si sigue oculta. |
| **Decisión exacta** | ¿Apruebas **B** (clasificación contextual + revisión humana + apelación + redirect) o eliges A o C? |

---

## 3. Tabla final de decisiones

| DECISION_ID | QUESTION | OPTION_A | OPTION_B | OPTION_C | AGENT_RECOMMENDATION | OWNER_DECISION = OWNER_APPROVED |
|---|---|---|---|---|---|---|
| `D-OPIN-LEG-01` | ¿Cómo se tratan fotos y avatares históricos? | Representación legacy para todos; no reutilizar fotos. | Reutilizar todas las fotos Cloudinary válidas + legacy para el resto. | Legacy por defecto; excepción solo con autorización, consentimiento y etiqueta de archivo. | **C** | OWNER_APPROVED |
| `D-OPIN-LEG-02` | ¿Qué se hace con los 8 posts sembrados? | Importar y marcar como contenido de ejemplo. | Importar sin marcar. | Excluir del archivo público y conservar copia interna auditada. | **C** | OWNER_APPROVED |
| `D-OPIN-LEG-03` | ¿Qué actividad nueva se permite sobre histórico? | Completa: comentarios, replies, like, reacciones, favorito y reporte; sin follow; notificaciones solo V2. | Solo reacciones, like y reporte; sin comentarios. | Solo lectura. | **A** | OWNER_APPROVED |
| `D-OPIN-LEG-04` | ¿Qué se hace con los 18 comentarios huérfanos? | Recuperar solo con relación demostrable. | Importar en cuarentena no visible. | Excluir por completo. | **A+B híbrido** | OWNER_APPROVED |
| `D-OPIN-LEG-05` | ¿Caduca el OPIN nuevo? | Permanente hasta cierre/eliminación del autor. | Cierre/archivado por antigüedad (30 días propuestos), renovable. | Borrado por antigüedad. | **B** | OWNER_APPROVED |
| `D-OPIN-LEG-PII-01` | ¿Cómo se tratan los teléfonos históricos? | Mostrar literal. | Redacción parcial. | Ocultar el teléfono conservando el resto + revisión manual. | **C** | OWNER_APPROVED |
| `D-OPIN-LEG-CUTOFF-01` | ¿Cuál es el corte definitivo del corpus? | Usar dump congelado 2026-10-08 (262/455). | Nuevo export de solo lectura en corte UTC declarado + manifiesto SHA-256; sin dependencia runtime. | Sincronización viva continua con Firebase. | **B** (`2026-10-17T00:00:00Z`) | OWNER_APPROVED |
| `D-ES-01` | ¿Qué tipos/categorías tiene una Esencia? | Un tipo, sin categorías. | Dos tipos: Esencia y Tema, sin categorías. | Dos tipos + categorías/etiquetas. | **B** | OWNER_APPROVED |
| `D-ES-02` | ¿Qué longitud mínima/máxima? | 1–280. | 3–500. | 10–1000. | **B** | OWNER_APPROVED |
| `D-ES-03` | ¿Caducan las Esencias? | Permanente para todo. | Temporal uniforme: 30 días y luego archivo privado/borrado. | Configurable por tipo: Tema permanente; Esencia 30 días visible y luego solo autor/a. | **C** (o B si se elige un solo tipo) | OWNER_APPROVED |
| `D-ES-04` | ¿Repost y save en P0? | Repost y save. | Solo save; repost después. | Ninguno. | **B** | OWNER_APPROVED |
| `D-ES-05` | ¿Cómo se define la afinidad? | Sin afinidad; follows, recientes y descubrimiento. | Afinidad solo con señales explícitas, explicable, diversidad y opt-out. | Afinidad conductual/ML con señales implícitas. | **B** | OWNER_APPROVED |
| `D-ES-06` | ¿Cómo se distingue expresión legítima de solicitud explícita? | Lista de palabras prohibidas. | Clasificación contextual + revisión humana + apelación + redirect a OPIN. | Revisión humana de todo. | **B** | OWNER_APPROVED |

---

## 4. Veredicto

`V2_OPIN_ESENCIAS_OWNER_DECISION_PACKET_READY`

**Estado:** aprobado por el owner el 2026-10-29; cada fila quedó en `OWNER_APPROVED`. Sigue sin autorizar SQL, importación, activación, deploy ni mutación de Firebase. La fuente vigente es `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1.md`.

**Fin del documento.**
